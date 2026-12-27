"use strict";

const path = require("path");
const { stepFile, stepDir } = require("../paths");
const { writeJson, ensureDir } = require("../services/store");
const artifacts = require("./artifacts");
const { validateArtifact } = require("../services/validation");
const { availableInputChars } = require("../services/llm");
const { windowId: makeWindowId, knowledgeId: makeKnowledgeId, safeId } = require("../engine/ids");
const { hashText } = require("../services/store");
const { validationAttempts } = require("../services/retry-policy");

const MAX_KNOWLEDGE_PROPOSITION_CHARS = 140;
const MAX_KNOWLEDGE_NOTE_CHARS = 1200;

const HEADING_START_RE = /^\s*#{1,6}\s+/;
const DISPLAY_MATH_START_RE = /^\s*(?:\$\$|\\\[|\\begin\{(?:equation|align|array|gather|cases|multline)\b)/;
const FOOTNOTE_START_RE = /^\s*(?:<small[\s>]|<span[^>]*(?:page-footnote|page_footnote))/i;
const CONTINUATION_START_RE = /^[a-z0-9,.;:)\]}]/;

function paragraphText(paragraph) {
  return String(paragraph && paragraph.text != null ? paragraph.text : "");
}

function isDisplayMathParagraph(text) {
  return DISPLAY_MATH_START_RE.test(String(text || "").trim());
}

function startsWithHeading(text) {
  return HEADING_START_RE.test(String(text || "").trimStart());
}

function isHeadingOnly(text) {
  const lines = String(text || "").split("\n").map((line) => line.trim()).filter(Boolean);
  return lines.length > 0 && lines.every((line) => HEADING_START_RE.test(line));
}

function endsSentence(text) {
  let tail = String(text || "").trim();
  // A trailing footnote/HTML close tag is not punctuation; inspect its text content.
  tail = tail.replace(/(?:<\/?[a-z][^>]*>)+\s*$/i, "").trim();
  // Inline math is often followed by its closing dollar delimiter; punctuation may sit before it.
  tail = tail.replace(/\$+\s*$/, "").trim();
  tail = tail.replace(/[*_]+$/, "").trim();
  return /[.!?。！？](?:["'”’)\]]*)$/.test(tail);
}

/**
 * Decide whether the gap between two paragraphs is a safe knowledge-window
 * boundary. Unsafe gaps become one semantic atom: lead-in + display formula +
 * "where ..." continuation, enumerations of equations, footnotes, unfinished
 * sentences, etc. Never cut at a size threshold first.
 */
function analyzeParagraphBoundary(previous, next) {
  const prevText = paragraphText(previous).trim();
  const nextText = paragraphText(next).trim();
  if (!prevText || !nextText) return { safe: false, reason: "empty-paragraph" };
  if (startsWithHeading(nextText)) return { safe: true, reason: "section-heading" };
  if (FOOTNOTE_START_RE.test(nextText)) return { safe: false, reason: "footnote-attached-to-previous" };
  if (isDisplayMathParagraph(nextText)) return { safe: false, reason: "display-formula-attached-to-lead-in" };
  if (isHeadingOnly(prevText)) return { safe: false, reason: "heading-attached-to-content" };
  if (isDisplayMathParagraph(prevText)) {
    // After a formula, a capitalized new sentence can start a new unit; a
    // lowercase connector ("where", "with", "and", "on", ...) belongs to it.
    if (CONTINUATION_START_RE.test(nextText)) return { safe: false, reason: "formula-continuation" };
    return { safe: true, reason: "after-complete-formula" };
  }
  if (!endsSentence(prevText)) return { safe: false, reason: "unfinished-sentence-or-lead-in" };
  // Only a clearly new sentence/section may start after completed prose.
  if (CONTINUATION_START_RE.test(nextText)) return { safe: false, reason: "continuation-start" };
  return { safe: true, reason: "complete-sentence" };
}

/** First pass: group paragraphs into indivisible discourse atoms. */
function segmentSemanticAtoms(paragraphs, maxChars) {
  const groups = [];
  let groupStart = 0;
  for (let i = 1; i < paragraphs.length; i++) {
    const boundary = analyzeParagraphBoundary(paragraphs[i - 1], paragraphs[i]);
    if (!boundary.safe) continue;
    groups.push({ start: groupStart, end: i - 1, boundaryAfter: boundary });
    groupStart = i;
  }
  groups.push({ start: groupStart, end: paragraphs.length - 1, boundaryAfter: null });

  const atoms = [];
  const pushAtom = (start, end, extra) => {
    const slice = paragraphs.slice(start, end + 1);
    const charLen = slice.reduce((sum, p) => sum + paragraphText(p).length, 0);
    atoms.push({
      atomIndex: atoms.length,
      paragraphStartIndex: start,
      paragraphEndIndex: end,
      sourceParagraphs: slice,
      charLen,
      startsWithHeading: startsWithHeading(paragraphText(slice[0])),
      oversized: charLen > maxChars,
      ...extra,
    });
  };

  for (const group of groups) {
    let start = group.start;
    let chars = 0;
    for (let i = group.start; i <= group.end; i++) {
      const len = paragraphText(paragraphs[i]).length;
      if (i > start && chars + len > maxChars) {
        // Safety fallback only when a semantic atom itself exceeds the model-safe
        // window cap. Keep the split visible in metadata instead of hiding it.
        pushAtom(start, i - 1, {
          boundaryAfter: { safe: false, reason: "max-window-chars-forced" },
          forcedSplitAfter: true,
          nextBoundaryReasonBefore: "max-window-chars",
        });
        start = i;
        chars = 0;
      }
      chars += len;
    }
    pushAtom(start, group.end, {
      boundaryAfter: group.boundaryAfter,
      forcedSplitAfter: false,
    });
  }
  for (const atom of atoms) {
    let wrapped = 0;
    for (const p of atom.sourceParagraphs) {
      const len = paragraphText(p).length;
      if (len > maxChars) atom.oversized = true;
      wrapped += len;
    }
    if (wrapped !== atom.charLen) atom.charLen = wrapped;
  }
  return atoms;
}

/**
 * Partition a chunk into coherent knowledge windows. The configured interval
 * is a target/guide only: whole discourse atoms are packed until they reach
 * the target (or the max safe cap), so a window may be smaller or larger than
 * the nominal interval to preserve sentence/formula continuity. Sections start
 * a fresh window once the current window has enough content.
 */
function buildWindows(chunk, interval, overlapParagraphs, maxChars) {
  const paragraphs = Array.isArray(chunk.paragraphs) ? chunk.paragraphs : [];
  if (!paragraphs.length) throw new Error(`Chunk has no paragraphs and cannot be knowledge-extracted: ${chunk.chunkId}`);
  const requestedTarget = Math.max(200, Number(interval) || 2000);
  const safeCap = Math.max(200, Number(maxChars) || requestedTarget);
  const effectiveTarget = Math.min(requestedTarget, safeCap);
  const overlapLimit = Math.max(0, Math.floor(Number(overlapParagraphs) || 0));
  // Fast path for callers/tests with cap smaller than the normal target: still
  // enforce the model-safe cap while keeping each paragraph intact.
  const atoms = segmentSemanticAtoms(paragraphs, safeCap);
  const atomByParagraph = new Array(paragraphs.length).fill(0);
  for (const atom of atoms) {
    for (let i = atom.paragraphStartIndex; i <= atom.paragraphEndIndex; i++) atomByParagraph[i] = atom.atomIndex;
  }
  const headingCutThreshold = Math.max(200, Math.floor(effectiveTarget * 0.5));
  const windows = [];
  let startAtom = 0;
  let guard = 0;
  while (startAtom < atoms.length && guard++ < 100000) {
    let endAtom = startAtom;
    let chars = 0;
    let endReason = "chunk-end";
    while (endAtom < atoms.length) {
      const atom = atoms[endAtom];
      if (endAtom > startAtom && atom.startsWithHeading && chars >= headingCutThreshold) {
        endReason = "section-heading";
        break;
      }
      if (endAtom > startAtom && chars + atom.charLen > safeCap) {
        endReason = "max-window-chars";
        break;
      }
      // The configured interval is a guide, not a hard cut. If adding the next
      // whole atom would cross the target, stop before it when the current
      // semantic boundary is already closer to the target than the overshoot.
      if (endAtom > startAtom && chars < effectiveTarget && chars + atom.charLen >= effectiveTarget) {
        const stopDistance = effectiveTarget - chars;
        const overshootDistance = chars + atom.charLen - effectiveTarget;
        if (chars >= Math.max(1, Math.floor(effectiveTarget * 0.5)) && stopDistance <= overshootDistance) {
          endReason = "balanced-semantic-boundary-before-target";
          break;
        }
      }
      chars += atom.charLen;
      endAtom++;
      if (chars >= effectiveTarget) {
        endReason = endAtom >= atoms.length ? "chunk-end" : "target-reached-at-semantic-boundary";
        break;
      }
    }
    if (endAtom === startAtom) {
      // Only possible if an indivisible paragraph/atom alone exceeds safeCap.
      chars = atoms[startAtom].charLen;
      endAtom = startAtom + 1;
      endReason = endAtom >= atoms.length ? "chunk-end" : "oversized-atom";
    }
    const selectedAtoms = atoms.slice(startAtom, endAtom);
    const firstAtom = selectedAtoms[0];
    const lastAtom = selectedAtoms[selectedAtoms.length - 1];
    const paragraphStartIndex = firstAtom.paragraphStartIndex;
    const paragraphEndIndex = lastAtom.paragraphEndIndex;
    const slice = paragraphs.slice(paragraphStartIndex, paragraphEndIndex + 1);
    const dynamicChars = slice.reduce((sum, p) => sum + paragraphText(p).length, 0);
    const index = windows.length;
    const quota = Math.max(1, Math.ceil(dynamicChars / requestedTarget));
    windows.push({
      windowId: makeWindowId(chunk.chunkId, index),
      chunkId: chunk.chunkId,
      bookId: chunk.bookId,
      order: index + 1,
      paragraphStartIndex,
      paragraphEndIndex,
      sourceParagraphs: slice,
      text: slice.map((p) => paragraphText(p)).join("\n\n"),
      startOffset: slice[0].startOffset,
      endOffset: slice[slice.length - 1].endOffset,
      charLen: dynamicChars,
      paragraphCount: slice.length,
      configuredInterval: Number(interval) || null,
      effectiveTarget,
      maxChars: safeCap,
      oversized: selectedAtoms.some((atom) => atom.oversized),
      overlapParagraphs: overlapLimit,
      effectiveOverlapParagraphs: 0,
      quota,
      dynamicWindow: true,
      boundaryStartReason: startAtom === 0 ? "chunk-start" : (firstAtom.startsWithHeading ? "section-heading" : "semantic-atom-boundary"),
      boundaryEndReason: endReason,
      semanticBoundaryAfter: endAtom >= atoms.length ? "chunk-end" : (atoms[endAtom - 1].boundaryAfter?.reason || "semantic-atom-boundary"),
      semanticSegmentation: {
        strategy: "semantic-atoms-v1",
        atomStartIndex: firstAtom.atomIndex,
        atomEndIndex: lastAtom.atomIndex,
        atomCount: selectedAtoms.length,
        targetChars: effectiveTarget,
        selectedChars: dynamicChars,
        dynamicAdjustmentChars: dynamicChars - effectiveTarget,
        atoms: selectedAtoms.map((atom) => ({
          atomIndex: atom.atomIndex,
          paragraphStartIndex: atom.paragraphStartIndex,
          paragraphEndIndex: atom.paragraphEndIndex,
          charLen: atom.charLen,
          startsWithHeading: atom.startsWithHeading,
          forcedSplitAfter: Boolean(atom.forcedSplitAfter),
          boundaryAfter: atom.boundaryAfter || null,
        })),
      },
    });
    if (endAtom >= atoms.length) break;
    let nextAtom = endAtom;
    if (overlapLimit > 0) {
      const wantedStartParagraph = Math.max(paragraphStartIndex + 1, paragraphEndIndex - overlapLimit + 1);
      const snapped = atomByParagraph[wantedStartParagraph] ?? endAtom;
      nextAtom = snapped > startAtom && snapped < endAtom ? snapped : endAtom;
    }
    // Record exact overlap from the selected next start, not the configured value.
    windows[windows.length - 1].effectiveOverlapParagraphs = Math.max(
      0,
      paragraphEndIndex - atoms[nextAtom].paragraphStartIndex + 1
    );
    startAtom = nextAtom;
  }
  return windows;
}

function normalizeEvidenceText(text) {
  return String(text || "").replace(/\s+/g, " ").trim();
}

/**
 * Expand a matched paragraph span (inclusive indexes) to complete semantic
 * atoms. This keeps a cited sentence together with its lead-in, display
 * formula, "where ..." explanation and other attached continuation paragraphs
 * even when those paragraphs were not themselves quoted as evidence.
 */
function expandSpanToSemanticAtoms(paragraphs, firstIndex, lastIndex) {
  if (!Array.isArray(paragraphs) || !paragraphs.length) return [];
  const atoms = segmentSemanticAtoms(paragraphs, Number.MAX_SAFE_INTEGER);
  let first = firstIndex;
  let last = lastIndex;
  for (const atom of atoms) {
    const containsFirst = firstIndex >= atom.paragraphStartIndex && firstIndex <= atom.paragraphEndIndex;
    const containsLast = lastIndex >= atom.paragraphStartIndex && lastIndex <= atom.paragraphEndIndex;
    if (containsFirst) first = Math.min(first, atom.paragraphStartIndex);
    if (containsLast) last = Math.max(last, atom.paragraphEndIndex);
  }
  return paragraphs.slice(first, last + 1);
}

function sourceParagraphsFor(knowledge, window) {
  const quotes = (knowledge.sourceEvidence || []).map(normalizeEvidenceText).filter(Boolean);
  if (quotes.length) {
    const matched = window.sourceParagraphs
      .map((paragraph, index) => {
        const text = normalizeEvidenceText(paragraph.text);
        return quotes.some((quote) => text.includes(quote)) ? index : -1;
      })
      .filter((index) => index >= 0);
    if (matched.length) {
      // Keep the contiguous span between the first and last cited paragraph and
      // expand it to complete semantic atoms, so intermediate formulas or
      // trailing "where ..." explanations are never dropped from QA context.
      const first = Math.min(...matched);
      const last = Math.max(...matched);
      return expandSpanToSemanticAtoms(window.sourceParagraphs, first, last);
    }
  }
  return window.sourceParagraphs;
}

function knowledgeRecordFromPoint({ point, index, attempt, window, chunk, extra }) {
  const paragraphSource = sourceParagraphsFor(point, window);
  return {
    knowledgeId: makeKnowledgeId(`${window.windowId}::a${attempt}`, index),
    bookId: chunk.bookId,
    chunkId: chunk.chunkId,
    windowId: window.windowId,
    chunkTitle: chunk.title || null,
    attempt,
    order: index + 1,
    proposition: point.proposition,
    knowledgeText: point.proposition,
    note: point.note || null,
    noteTitle: point.noteTitle || null,
    passageSummary: point.passageSummary || null,
    learnings: Array.isArray(point.learnings) ? point.learnings : null,
    learningObjective: point.learningObjective || null,
    noteVersion: point.noteVersion || null,
    keyConcepts: Array.isArray(point.keyConcepts) ? point.keyConcepts : null,
    extractionStyle: point.extractionStyle || "propositions",
    knowledgeType: point.knowledgeType,
    scientificSignificance: point.scientificSignificance,
    generalizability: point.generalizability,
    quantitativeStatus: point.quantitativeStatus,
    independentValue: point.independentValue,
    sourceEvidence: point.sourceEvidence || [],
    evidenceStatus: point.evidenceStatus || ((point.sourceEvidence || []).length ? "verified" : "unresolved"),
    keyEntities: point.keyEntities || [],
    keyVariables: point.keyVariables || [],
    keyProcesses: point.keyProcesses || [],
    sourceParagraphs: paragraphSource.map((p) => ({
      paragraphId: p.paragraphId,
      text: p.text,
      startOffset: p.startOffset,
      endOffset: p.endOffset,
    })),
    sourceCoverage: {
      windowId: window.windowId,
      windowCharLen: window.charLen,
      sourceParagraphIds: paragraphSource.map((p) => p.paragraphId),
      windowStartOffset: window.startOffset,
      windowEndOffset: window.endOffset,
    },
    status: "pending",
    businessStatus: "generated",
    valueCheck: null,
    formatCheck: null,
    ...extra,
  };
}

function valueJudgePayload(points) {
  return JSON.stringify(
    points.map((p, i) => ({
      node_id: p.knowledgeId,
      proposition: p.proposition,
      knowledge_type: p.knowledgeType,
      scientific_significance: p.scientificSignificance,
      generalizability: p.generalizability,
      quantitative_status: p.quantitativeStatus,
      independent_value: p.independentValue,
      seq: i + 1,
    })),
    null,
    1
  );
}

async function extractFromWindow(ctx, window, chunk, attempt, feedback) {
  const quota = Math.max(1, Number(window.quota) || Math.ceil(window.charLen / (Number(ctx.config.knowledge?.knowledgePointInterval) || 2000)));
  let prompt = ctx.prompts.knowledgeExtraction({ text: window.text, quota, style: ctx.config.knowledge?.extractionStyle || "" });
  if (feedback) {
    prompt += `\n\n## Previous attempt feedback\n${feedback}\nRegenerate a complete inventory for this window, correcting those issues while preserving complete source evidence.\n`;
  }
  const raw = await ctx.llm.call({
    role: "knowledgeGeneration",
    prompt,
    meta: {
      artifact: "knowledge-window",
      windowId: window.windowId,
      chunkId: window.chunkId,
      attempt,
    },
  });
  const parsed = ctx.prompts.extractJson(raw);
  if (!parsed || typeof parsed !== "object") throw new Error("knowledge extraction returned invalid JSON");
  const inventory = ctx.prompts.mdKnowledge.normalizeInventory(parsed, {
    text: window.text,
    log: (line) => ctx.logger.debug(line),
  });
  return {
    records: inventory.points.map((point, i) => knowledgeRecordFromPoint({ point, index: i, attempt, window, chunk })),
    pointIds: inventory.points.map((point) => point.id),
    mathTargets: Array.isArray(inventory.mathTargets) ? inventory.mathTargets : [],
  };
}

async function judgeKnowledgeValues(ctx, window, records, attempt) {
  if (!records.length) return [];
  if (ctx.config.knowledge?.extractionStyle === "reading_notes") {
    return records.map((record) => ({
      ...record,
      valueCheck: {
        disposition: "eligible",
        keep: true,
        reason: "reading-note experiment: source-grounded learning notes retained without questionability gating",
        attempt,
      },
      status: "pending",
      businessStatus: "validating",
    }));
  }
  if (ctx.config.knowledge?.valueCheck === false) {
    return records.map((record) => ({
      ...record,
      valueCheck: {
        disposition: "eligible",
        keep: true,
        reason: "knowledge value check disabled by configuration",
        attempt,
      },
      status: "pending",
      businessStatus: "validating",
    }));
  }
  const prompt = ctx.prompts.knowledgeValue({
    contextText: window.text,
    inventory: valueJudgePayload(records),
  });
  const raw = await ctx.llm.call({
    role: "knowledgeValueJudge",
    prompt,
    meta: {
      artifact: "knowledge-value",
      windowId: window.windowId,
      attempt,
    },
  });
  const parsed = ctx.prompts.extractJson(raw);
  const assessments = parsed && Array.isArray(parsed.assessments) ? parsed.assessments : null;
  if (!assessments) throw new Error("knowledge value judgment returned no assessments array");
  const byId = new Map(assessments.map((a) => [String(a.node_id || a.nodeId || ""), a]));
  return records.map((record) => {
    const a = byId.get(record.knowledgeId);
    const disposition = a && ["eligible", "conditional", "exclude"].includes(String(a.disposition))
      ? String(a.disposition)
      : "conditional";
    return {
      ...record,
      valueCheck: {
        disposition,
        keep: disposition !== "exclude",
        reason: a ? String(a.reason || "") : "missing assessment; treated as conditional",
        attempt,
      },
      status: disposition === "exclude" ? "rejected" : "pending",
      businessStatus: disposition === "exclude" ? "rejected" : "validating",
    };
  });
}

async function validateKnowledgeFormat(ctx, record) {
  const isNote = record.extractionStyle === "reading_notes" || /^这段话讲了/.test(String(record.proposition || ""));
  const isConceptNote = isNote && (record.noteVersion === "concept-notes-v2" || record.noteTitle || Array.isArray(record.learnings));
  const llmChecks =
    isNote || ctx.config.knowledge?.formatCheck === false
      ? []
      : [
          {
            role: "knowledgeFormatJudge",
            prompt: (input, context) =>
              context.prompts.newPrompt("knowledge-format", { payload: JSON.stringify(input, null, 1) }),
          },
        ];
  const result = await validateArtifact(
    "knowledge-point",
    record,
    ctx,
    {
      attempt: record.attempt,
      llmChecks,
    }
  );
  const text = String(record.proposition || "");
  const noteIssues = [];
  if (isNote) {
    const title = String(record.noteTitle || "").trim();
    const summary = String(record.passageSummary || "").trim();
    const learnings = Array.isArray(record.learnings) ? record.learnings.map((x) => String(x || "").trim()).filter(Boolean) : [];
    if (isConceptNote) {
      if (!title || title.length > 60) noteIssues.push("concept reading note requires a non-empty title (max 60 chars)");
      if (!summary || summary.length < 20 || summary.length > 300) {
        noteIssues.push(`concept reading note passage_summary must be a holistic 1-2 sentence summary (20-300 chars); got ${summary.length}`);
      }
      if (learnings.length < 2 || learnings.length > 5) noteIssues.push(`concept reading note learnings must contain 2-5 concise points; got ${learnings.length}`);
      for (const l of learnings) {
        if (l.length < 5 || l.length > 100) noteIssues.push(`learning point length ${l.length} outside 5-100 chars: ${l.slice(0, 40)}`);
      }
      if (!Array.isArray(record.sourceEvidence) || !record.sourceEvidence.length) {
        noteIssues.push("reading note requires at least one verbatim source_evidence quotation from the window");
      }
    } else {
      if (!/^这段话讲了.+。我应该从这段文字中掌握.+知识。$/.test(text)) {
        noteIssues.push("reading note must follow exactly: 这段话讲了……。我应该从这段文字中掌握……知识。");
      }
      if (!Array.isArray(record.sourceEvidence) || !record.sourceEvidence.length) {
        noteIssues.push("reading note requires at least one verbatim source_evidence quotation from the window");
      }
    }
    if (text.length > MAX_KNOWLEDGE_NOTE_CHARS) {
      noteIssues.push(`reading note too long (${text.length} chars > ${MAX_KNOWLEDGE_NOTE_CHARS}); keep one coherent study note, not a full section rewrite`);
    }
  }
  const tooLong = !isNote && text.length > MAX_KNOWLEDGE_PROPOSITION_CHARS;
  const checked = {
    ...result,
    passed: result.passed && !tooLong && noteIssues.length === 0,
    issues: [
      ...(result.issues || []),
      ...noteIssues,
      ...(tooLong
        ? [`proposition too long (${text.length} chars > ${MAX_KNOWLEDGE_PROPOSITION_CHARS}); keep only the key claim in one concise sentence`]
        : []),
    ],
  };
  return {
    ...record,
    formatCheck: checked,
    status: checked.passed ? "accepted" : record.valueCheck && record.valueCheck.keep ? "invalid" : "rejected",
    businessStatus: checked.passed ? "accepted" : "invalid",
  };
}

async function knowledgeChunk(task, ctx) {
  const book = ctx.bookSpace(task.bookId);
  const chunkIdValue = task.payload.chunkId;
  const chunks = artifacts.readChunks(book, ctx.runId);
  const chunk = chunks.find((c) => c.chunkId === chunkIdValue);
  if (!chunk) throw new Error(`Chunk not found in Step 3 titles: ${chunkIdValue}`);
  if (chunk.previewOnly === true || chunk.processable === false) throw new Error(`Chunk ${chunkIdValue} is preview-only and must not be processed.`);
  const logger = ctx.logger.withStage("step04-knowledge");
  // A knowledge rerun replaces this chunk's prior accepted knowledge, derived math targets and questions.
  const supersededAt = new Date().toISOString();
  for (const previous of artifacts.readKnowledge(book, ctx.runId)) {
    if (previous.chunkId !== chunkIdValue || previous.status !== "accepted") continue;
    artifacts.append(book, ctx.runId, "knowledge", {
      ...previous,
      status: "rejected",
      businessStatus: "superseded-by-rerun",
      supersededBy: task.id,
      supersededAt,
    });
  }
  for (const previous of artifacts.readMathTargets(book, ctx.runId)) {
    if (previous.chunkId !== chunkIdValue || previous.status !== "active") continue;
    artifacts.append(book, ctx.runId, "mathTarget", {
      ...previous,
      status: "superseded",
      supersededBy: task.id,
      supersededAt,
    });
  }
  for (const previous of artifacts.readQuestions(book, ctx.runId)) {
    if (previous.questionType === "cross" || previous.chunkId !== chunkIdValue || previous.status !== "accepted") continue;
    artifacts.append(book, ctx.runId, "question", {
      ...previous,
      status: "rejected",
      businessStatus: "superseded-by-rerun",
      supersededBy: task.id,
      supersededAt,
    });
  }
  const interval = Math.max(200, Number(ctx.config.knowledge?.knowledgePointInterval) || 2000);
  const overlap = Math.max(0, Number(ctx.config.knowledge?.windowOverlapParagraphs) || 0);
  const model = ctx.resolver.getRoleModel("knowledgeGeneration");
  const safeChars = Math.max(
    1000,
    availableInputChars(model, ctx.textDefaults) - 4000
  );
  const maxChars = Number(ctx.config.knowledge?.maxWindowChars) || safeChars;
  if (interval > maxChars) {
    logger.warn(
      `knowledgePointInterval=${interval} exceeds model-safe window ${maxChars}; using ${maxChars}-character windows and recording the effective target`
    );
  }
  const windows = buildWindows(chunk, interval, overlap, maxChars);
  const attemptsMax = validationAttempts(ctx, "knowledge");
  const knowledgeRows = [];
  const windowRows = [];
  let allCovered = true;

  const mathTargetIds = [];
  for (const window of windows) {
    let accepted = [];
    let allRecords = [];
    const attemptExtractions = [];
    let lastFeedback = "";
    let covered = false;
    let attemptsRun = 0;
    let bestAccepted = [];
    let bestRecords = [];
    let bestScore = -Infinity;
    for (let attempt = 1; attempt <= attemptsMax; attempt++) {
      attemptsRun = attempt;
      let records;
      try {
        const extraction = await extractFromWindow(ctx, window, chunk, attempt, lastFeedback);
        records = extraction.records;
        attemptExtractions.push({ attempt, pointIds: extraction.pointIds, records, mathTargets: extraction.mathTargets });
      } catch (error) {
        lastFeedback = `Extraction failed: ${error.message}`;
        windowRows.push({
          windowId: window.windowId,
          chunkId: chunk.chunkId,
          bookId: chunk.bookId,
          attempt,
          status: "failed",
          error: error.message,
        });
        if (attempt === attemptsMax) break;
        continue;
      }
      let valued;
      try {
        valued = await judgeKnowledgeValues(ctx, window, records, attempt);
      } catch (error) {
        lastFeedback = `Value judgement failed: ${error.message}`;
        windowRows.push({
          windowId: window.windowId,
          chunkId: chunk.chunkId,
          bookId: chunk.bookId,
          attempt,
          status: "failed",
          error: error.message,
        });
        if (attempt === attemptsMax) break;
        continue;
      }
      const withFormat = [];
      for (const record of valued) {
        if (record.valueCheck?.keep) withFormat.push(await validateKnowledgeFormat(ctx, record));
        else withFormat.push(record);
      }
      const attemptAccepted = [];
      const acceptedByHash = new Map();
      const newlyAccepted = withFormat.filter((r) => r.status === "accepted");
      for (const r of newlyAccepted) {
        const h = hashText(r.proposition);
        if (!acceptedByHash.has(h)) {
          attemptAccepted.push(r);
          acceptedByHash.set(h, r.knowledgeId);
        } else if (acceptedByHash.get(h) !== r.knowledgeId) {
          r.status = "duplicate";
          r.businessStatus = "duplicate";
          r.duplicateOf = acceptedByHash.get(h);
        }
      }
      const valuableFormatFailures = withFormat.filter(
        (r) => r.status === "invalid" || (r.valueCheck?.keep && !r.formatCheck?.passed)
      );
      // A retry regenerates the whole window inventory. Keep only the best single
      // attempt instead of unioning accepted points from different attempts (which
      // would retain near-duplicates from an earlier complete inventory).
      const score = attemptAccepted.length * 100 - valuableFormatFailures.length * 5 - withFormat.filter((r) => r.status === "invalid").length;
      if (attemptAccepted.length && score > bestScore) {
        bestScore = score;
        bestAccepted = attemptAccepted;
        bestRecords = withFormat;
      }
      // Coverage is satisfied when at least one accepted knowledge point exists.
      // Valuable format failures still trigger a retry with their error feedback,
      // up to the configured limit; after the limit they remain invalid/needs_review.
      if (attemptAccepted.length > 0 && valuableFormatFailures.length === 0) {
        covered = true;
        break;
      }
      if (attemptAccepted.length > 0 && valuableFormatFailures.length > 0) {
        lastFeedback = `Some valuable knowledge points failed format validation: ${valuableFormatFailures
          .flatMap((r) => r.formatCheck?.issues || [])
          .slice(0, 12)
          .join("; ")}`;
      } else if (attemptAccepted.length === 0) {
        lastFeedback = `No retained knowledge point. Rejected/invalid reasons: ${withFormat
          .flatMap((r) => [
            r.valueCheck?.reason,
            ...(r.formatCheck?.issues || []),
          ])
          .filter(Boolean)
          .slice(0, 12)
          .join("; ")}`;
      }
      if (attempt === attemptsMax) break;
    }
    accepted = bestAccepted;
    allRecords = bestRecords;
    if (accepted.length > 0) covered = true;
    // Persist math targets from the accepted extraction attempt(s), linked to accepted knowledge IDs.
    const acceptedIdSet = new Set(accepted.map((r) => r.knowledgeId));
    const seenTargets = new Set();
    for (const extraction of attemptExtractions) {
      const localToAccepted = new Map();
      extraction.pointIds.forEach((localId, index) => {
        const candidate = extraction.records[index];
        if (candidate && acceptedIdSet.has(candidate.knowledgeId)) localToAccepted.set(localId, candidate.knowledgeId);
      });
      for (const target of extraction.mathTargets) {
        const mathTargetId = `${window.windowId}::${target.id}`;
        if (seenTargets.has(mathTargetId)) continue;
        const linkedIds = (target.linkedPoints || []).map((localId) => localToAccepted.get(localId)).filter(Boolean);
        const anchors = [...(target.sourceEvidence || []), ...(target.equations || [])]
          .map(normalizeEvidenceText)
          .filter(Boolean);
        const targetParagraphIndexes = window.sourceParagraphs
          .map((p, index) => {
            const text = normalizeEvidenceText(p.text);
            return anchors.some((anchor) => text.includes(anchor)) ? index : -1;
          })
          .filter((index) => index >= 0);
        const targetParagraphs = targetParagraphIndexes.length
          ? expandSpanToSemanticAtoms(
              window.sourceParagraphs,
              Math.min(...targetParagraphIndexes),
              Math.max(...targetParagraphIndexes)
            )
          : window.sourceParagraphs.filter((p) => {
              const text = normalizeEvidenceText(p.text);
              return anchors.some((anchor) => text.includes(anchor));
            });
        let linkedKnowledgeId = linkedIds[0] || null;
        if (!linkedKnowledgeId) {
          const byParagraph = accepted.find((record) =>
            (record.sourceParagraphs || []).some((p) => targetParagraphs.some((tp) => tp.paragraphId === p.paragraphId))
          );
          linkedKnowledgeId = byParagraph ? byParagraph.knowledgeId : accepted[0] ? accepted[0].knowledgeId : null;
        }
        if (!linkedKnowledgeId) continue;
        seenTargets.add(mathTargetId);
        mathTargetIds.push(mathTargetId);
        artifacts.append(book, ctx.runId, "mathTarget", {
          mathTargetId,
          rawId: target.id,
          bookId: chunk.bookId,
          chunkId: chunk.chunkId,
          windowId: window.windowId,
          chunkTitle: chunk.title || null,
          order: mathTargetIds.length,
          type: target.type,
          statement: target.statement,
          equations: target.equations || [],
          variables: target.variables || [],
          assumptions: target.assumptions || [],
          derivationSteps: target.derivationSteps || [],
          applicability: target.applicability || "",
          sourceEvidence: target.sourceEvidence || [],
          linkedKnowledgeId,
          linkedKnowledgeIds: [...new Set([linkedKnowledgeId, ...linkedIds])].filter((id) => acceptedIdSet.has(id)),
          sourceParagraphs: targetParagraphs.map((p) => ({
            paragraphId: p.paragraphId,
            text: p.text,
            startOffset: p.startOffset,
            endOffset: p.endOffset,
          })),
          status: "active",
          createdAt: supersededAt,
        });
      }
    }
    const finalRecords = allRecords;
    // For each record we append the latest attempt with its final state. Accepted records from
    // earlier attempts are retained (not overwritten) because their ids carry the attempt.
    knowledgeRows.push(...finalRecords);
    for (const record of finalRecords) artifacts.append(book, ctx.runId, "knowledge", record);
    if (!covered) allCovered = false;
    windowRows.push({
      windowId: window.windowId,
      chunkId: chunk.chunkId,
      bookId: chunk.bookId,
      order: window.order,
      charLen: window.charLen,
      paragraphCount: window.paragraphCount,
      startOffset: window.startOffset,
      endOffset: window.endOffset,
      sourceParagraphIds: window.sourceParagraphs.map((p) => p.paragraphId),
      configuredInterval: interval,
      effectiveTarget: window.effectiveTarget,
      maxChars,
      overlapParagraphs: overlap,
      effectiveOverlapParagraphs: window.effectiveOverlapParagraphs,
      oversized: window.oversized,
      dynamicWindow: window.dynamicWindow,
      quota: window.quota,
      boundaryStartReason: window.boundaryStartReason,
      boundaryEndReason: window.boundaryEndReason,
      semanticBoundaryAfter: window.semanticBoundaryAfter,
      segmentationStrategy: window.semanticSegmentation.strategy,
      semanticAtomCount: window.semanticSegmentation.atomCount,
      dynamicAdjustmentChars: window.semanticSegmentation.dynamicAdjustmentChars,
      attempts: attemptsRun,
      acceptedKnowledgeIds: accepted.map((r) => r.knowledgeId),
      acceptedCount: accepted.length,
      status: covered ? "covered" : "uncovered",
      lastFeedback: covered ? "" : lastFeedback,
    });
    artifacts.append(book, ctx.runId, "knowledgeWindows", windowRows[windowRows.length - 1]);
  }

  const coverageFile = path.join(
    stepDir(book, "knowledgeQuestions", ctx.runId),
    "window-coverage",
    `${safeId(chunk.chunkId)}.json`
  );
  ensureDir(path.dirname(coverageFile));
  writeJson(coverageFile, {
    bookId: book.id,
    chunkId: chunk.chunkId,
    runId: ctx.runId,
    windows: windows.length,
    accepted: knowledgeRows.filter((r) => r.status === "accepted").length,
    rejected: knowledgeRows.filter((r) => r.status === "rejected").length,
    invalid: knowledgeRows.filter((r) => r.status === "invalid").length,
    allCovered,
    partitioning: {
      strategy: "semantic-atoms-v1",
      configuredInterval: interval,
      effectiveTargetChars: windows[0]?.effectiveTarget || null,
      windowCharLengths: windows.map((w) => w.charLen),
      windowQuotas: windows.map((w) => w.quota),
      dynamicAdjustedWindows: windows.filter((w) => w.charLen !== w.effectiveTarget).length,
      windowBoundaryReasons: windows.map((w) => ({ windowId: w.windowId, start: w.boundaryStartReason, end: w.boundaryEndReason, after: w.semanticBoundaryAfter })),
    },
    windowsFile: path.join(stepFile(book, "knowledgeQuestions", ctx.runId, "knowledge-windows.jsonl")),
  });

  if (ctx.outputs?.overview) ctx.outputs.overview.refreshBook(book.id);
  if (ctx.outputs?.stats) {
    ctx.outputs.stats.refreshSpace(book.id);
    ctx.outputs.stats.refreshOverall();
  }
  if (!allCovered && ctx.config.knowledge?.strictCoverage !== false) {
    throw new Error(
      `Coverage gap: one or more knowledge windows in ${chunk.chunkId} have no accepted knowledge point after ${attemptsMax} attempts. See ${coverageFile}.`
    );
  }
  const accepted = knowledgeRows.filter((r) => r.status === "accepted");
  logger.success(`knowledge coverage complete: ${accepted.length} accepted points across ${windows.length} windows`);
  return {
    stats: { windows: windows.length, accepted: accepted.length, mathTargets: mathTargetIds.length },
    acceptedIds: accepted.map((r) => r.knowledgeId),
    mathTargetIds,
  };
}

module.exports = { knowledgeChunk, buildWindows, segmentSemanticAtoms, analyzeParagraphBoundary, expandSpanToSemanticAtoms, MAX_KNOWLEDGE_PROPOSITION_CHARS, MAX_KNOWLEDGE_NOTE_CHARS, sourceParagraphsFor };

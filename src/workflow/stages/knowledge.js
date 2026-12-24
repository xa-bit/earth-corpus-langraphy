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

function buildWindows(chunk, interval, overlapParagraphs, maxChars) {
  const paragraphs = Array.isArray(chunk.paragraphs) ? chunk.paragraphs : [];
  if (!paragraphs.length) throw new Error(`Chunk has no paragraphs and cannot be knowledge-extracted: ${chunk.chunkId}`);
  const effectiveTarget = Math.min(Math.max(200, Number(interval) || 2000), maxChars);
  const windows = [];
  let start = 0;
  let guard = 0;
  while (start < paragraphs.length && guard++ < 100000) {
    let end = start;
    let chars = 0;
    while (end < paragraphs.length) {
      const nextChars = String(paragraphs[end].text || "").length;
      if (end > start && chars + nextChars > maxChars) break;
      chars += nextChars;
      end++;
      if (chars >= effectiveTarget) break;
    }
    if (end === start) end = Math.min(paragraphs.length, start + 1);
    const slice = paragraphs.slice(start, end);
    const index = windows.length;
    windows.push({
      windowId: makeWindowId(chunk.chunkId, index),
      chunkId: chunk.chunkId,
      bookId: chunk.bookId,
      order: index + 1,
      paragraphStartIndex: start,
      paragraphEndIndex: end - 1,
      sourceParagraphs: slice,
      text: slice.map((p) => p.text).join("\n\n"),
      startOffset: slice[0].startOffset,
      endOffset: slice[slice.length - 1].endOffset,
      charLen: slice.reduce((sum, p) => sum + String(p.text || "").length, 0),
      paragraphCount: slice.length,
      configuredInterval: Number(interval) || null,
      effectiveTarget,
      maxChars,
      oversized: slice.some((p) => String(p.text || "").length > maxChars),
      overlapParagraphs: Math.max(0, Number(overlapParagraphs) || 0),
    });
    if (end >= paragraphs.length) break;
    const overlap = Math.min(Math.max(0, Number(overlapParagraphs) || 0), end - start - 1);
    const nextStart = end - overlap;
    start = nextStart > start ? nextStart : end;
  }
  return windows;
}

function normalizeEvidenceText(text) {
  return String(text || "").replace(/\s+/g, " ").trim();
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
      // Keep the contiguous span between the first and last cited paragraph so
      // intermediate formulas/explanation are never silently dropped from QA context.
      const first = Math.min(...matched);
      const last = Math.max(...matched);
      return window.sourceParagraphs.slice(first, last + 1);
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
  const quota = Math.max(1, Math.ceil(window.charLen / (Number(ctx.config.knowledge?.knowledgePointInterval) || 2000)));
  let prompt = ctx.prompts.knowledgeExtraction({ text: window.text, quota });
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
  const llmChecks =
    ctx.config.knowledge?.formatCheck === false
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
  const tooLong = String(record.proposition || "").length > MAX_KNOWLEDGE_PROPOSITION_CHARS;
  const checked = {
    ...result,
    passed: result.passed && !tooLong,
    issues: [
      ...(result.issues || []),
      ...(tooLong
        ? [`proposition too long (${String(record.proposition || "").length} chars > ${MAX_KNOWLEDGE_PROPOSITION_CHARS}); keep only the key claim in one concise sentence`]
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
          ? window.sourceParagraphs.slice(Math.min(...targetParagraphIndexes), Math.max(...targetParagraphIndexes) + 1)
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
      oversized: window.oversized,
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

module.exports = { knowledgeChunk, buildWindows, MAX_KNOWLEDGE_PROPOSITION_CHARS, sourceParagraphsFor };

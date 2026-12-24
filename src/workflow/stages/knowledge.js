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
    const matched = window.sourceParagraphs.filter((p) => {
      const text = normalizeEvidenceText(p.text);
      return quotes.some((q) => text.includes(q));
    });
    if (matched.length) return matched;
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
  return inventory.points.map((point, i) => knowledgeRecordFromPoint({ point, index: i, attempt, window, chunk }));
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
  return {
    ...record,
    formatCheck: result,
    status: result.passed ? "accepted" : record.valueCheck && record.valueCheck.keep ? "invalid" : "rejected",
    businessStatus: result.passed ? "accepted" : "invalid",
  };
}

async function knowledgeChunk(task, ctx) {
  const book = ctx.bookSpace(task.bookId);
  const chunkIdValue = task.payload.chunkId;
  const chunks = artifacts.readChunks(book, ctx.runId);
  const chunk = chunks.find((c) => c.chunkId === chunkIdValue);
  if (!chunk) throw new Error(`Chunk not found in Step 3 titles: ${chunkIdValue}`);
  const logger = ctx.logger.withStage("step04-knowledge");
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

  for (const window of windows) {
    let accepted = [];
  let allRecords = [];
    let lastFeedback = "";
    let covered = false;
    let attemptsRun = 0;
    const acceptedByHash = new Map();
    for (let attempt = 1; attempt <= attemptsMax; attempt++) {
      attemptsRun = attempt;
      let records;
      try {
        records = await extractFromWindow(ctx, window, chunk, attempt, lastFeedback);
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
      allRecords = allRecords.concat(withFormat);
      const newlyAccepted = withFormat.filter((r) => r.status === "accepted");
      if (newlyAccepted.length) {
        for (const r of newlyAccepted) {
          const h = hashText(r.proposition);
          if (!acceptedByHash.has(h)) {
            accepted.push(r);
            acceptedByHash.set(h, r.knowledgeId);
          } else if (acceptedByHash.get(h) !== r.knowledgeId) {
            r.status = "duplicate";
            r.businessStatus = "duplicate";
            r.duplicateOf = acceptedByHash.get(h);
          }
        }
      }
      const valuableFormatFailures = withFormat.filter(
        (r) => r.status === "invalid" || (r.valueCheck?.keep && !r.formatCheck?.passed)
      );
      // Coverage is satisfied when at least one accepted knowledge point exists.
      // Valuable format failures still trigger a retry with their error feedback,
      // up to the configured limit; after the limit they remain invalid/needs_review.
      if (accepted.length > 0 && valuableFormatFailures.length === 0) {
        covered = true;
        break;
      }
      if (accepted.length > 0 && valuableFormatFailures.length > 0) {
        lastFeedback = `Some valuable knowledge points failed format validation: ${valuableFormatFailures
          .flatMap((r) => r.formatCheck?.issues || [])
          .slice(0, 12)
          .join("; ")}`;
      } else if (accepted.length === 0) {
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
    if (accepted.length > 0) covered = true;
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
    stats: { windows: windows.length, accepted: accepted.length },
    acceptedIds: accepted.map((r) => r.knowledgeId),
  };
}

module.exports = { knowledgeChunk, buildWindows };

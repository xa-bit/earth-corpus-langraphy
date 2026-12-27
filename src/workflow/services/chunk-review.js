"use strict";

/**
 * Read-only review index for a structural chunking proposal. It never runs
 * model tasks or mutates the run; the human reviewer inspects every chunk and
 * only then decides whether to start processing.
 */

const fs = require("fs");
const path = require("path");
const { runsDir } = require("../workspace");
const { readJson, readJsonl } = require("./store");

function readIf(file, fallback = null) {
  try {
    return fs.existsSync(file) ? readJson(file, fallback) : fallback;
  } catch {
    return fallback;
  }
}

function listRunDirs(outputRoot) {
  const dir = runsDir(outputRoot);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
}

function runInfo(outputRoot, runId) {
  const dir = path.join(runsDir(outputRoot), runId);
  const manifest = readIf(path.join(dir, "manifest.json"), null);
  const state = readIf(path.join(dir, "run-state.json"), {});
  if (!manifest) return null;
  return {
    runId,
    manifest,
    state,
    status: state.status || "unknown",
    updatedAt: state.updatedAt || manifest.createdAt || "",
    isReview: manifest.previewOnlyRun === true || state.status === "chunk_review",
  };
}

function getChunkReview({ outputRoot, runId = "", bookId = "" } = {}) {
  const root = path.resolve(String(outputRoot || ""));
  const allRuns = listRunDirs(root).map((id) => runInfo(root, id)).filter(Boolean);
  const reviewRuns = allRuns.filter((r) => r.isReview).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const requested = runId ? allRuns.find((r) => r.runId === runId) : null;
  const run = requested || reviewRuns[0] || allRuns.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))[0] || null;
  if (!run) {
    return {
      outputRoot: root,
      available: false,
      runs: [],
      runId: null,
      runStatus: null,
      books: [],
      bookId: null,
      summary: null,
      chunks: [],
      manifest: null,
    };
  }
  const books = (run.manifest.books || []).map((b) => ({ bookId: String(b.bookId), outputDir: b.outputDir || "" }));
  const chosen = (bookId && books.find((b) => b.bookId === bookId)) || books[0] || null;
  const base = {
    outputRoot: root,
    available: Boolean(chosen),
    runId: run.runId,
    runStatus: run.status,
    isPreviewOnlyRun: run.isReview,
    updatedAt: run.updatedAt,
    runs: reviewRuns.map((r) => ({ runId: r.runId, status: r.status, updatedAt: r.updatedAt })),
    books,
    bookId: chosen ? chosen.bookId : null,
    chunks: [],
    summary: null,
    manifest: null,
    settings: run.manifest.chunk || null,
  };
  if (!chosen) return base;
  const outDir = chosen.outputDir || path.join(root, chosen.bookId, "earth corpus graphy");
  const step2 = path.join(outDir, "step 02-chunking", run.runId);
  const step3 = path.join(outDir, "step 03-titles", run.runId);
  let chunks = readJsonl(path.join(step3, "chunks.jsonl"));
  if (!chunks.length) chunks = readJsonl(path.join(step2, "chunks-raw.jsonl"));
  const manifest = readIf(path.join(step2, "chunk-manifest.json"), null);
  const innerDir = path.join(outDir, "previews", "inner-segments", run.runId);
  const sectionLogicRows = readJsonl(path.join(outDir, "step 04-knowledge-questions", run.runId, "section-logic.jsonl"));
  const sectionQuestionRows = readJsonl(path.join(outDir, "step 04-knowledge-questions", run.runId, "section-questions.jsonl"));
  const sectionLogicByChunk = new Map(sectionLogicRows.map((row) => [String(row.chunkId), row]));
  const sectionQuestionsByChunk = new Map();
  for (const row of sectionQuestionRows) {
    const key = String(row.chunkId);
    if (!sectionQuestionsByChunk.has(key)) sectionQuestionsByChunk.set(key, []);
    sectionQuestionsByChunk.get(key).push(row);
  }
  const mapped = chunks.map((c) => {
    let innerSegmentCount = 0;
    let innerExperiment = false;
    try {
      const innerFile = path.join(innerDir, `${String(c.chunkId).replace(/[\\/:*?"<>|\s]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 160) || "unknown"}.json`);
      if (fs.existsSync(innerFile)) {
        const inner = readIf(innerFile, null);
        innerSegmentCount = Array.isArray(inner?.segments) ? inner.segments.length : 0;
        innerExperiment = innerSegmentCount > 0;
      }
    } catch { /* preview-only experiment is optional */ }
    const chars = Number(c.charLen || (c.content || "").length || 0);
    const previewOnly = c.previewOnly === true || c.processable === false;
    const skipCounts = c.skipCounts || {};
    const skipMembersCount = Array.isArray(c.skipMembers) ? c.skipMembers.length : 0;
    const warnings = [];
    if (!previewOnly && chars > 16000) warnings.push(`Long section: ${chars} chars exceeds the old maxChunkSize 15,371 and the 16,000-char narrative window cap. Kept as one chunk per section; review before processing.`);
    if (previewOnly) warnings.push("Preview only — excluded from every model task.");
    return {
      chunkId: c.chunkId,
      order: Number(c.order || 0),
      title: c.title || `Chunk ${c.order}`,
      chapterPath: Array.isArray(c.chapterPath) ? c.chapterPath : [],
      sectionPath: Array.isArray(c.sectionPath) ? c.sectionPath : [],
      sectionKey: c.sectionKey || "",
      chars,
      paragraphCount: Array.isArray(c.paragraphs) ? c.paragraphs.length : 0,
      processable: !previewOnly,
      previewOnly,
      skipReason: c.skipReason || (previewOnly ? "preview_only" : null),
      skipReasons: Array.isArray(c.skipReasons) ? c.skipReasons : [],
      skipCounts,
      skipMembersCount,
      mergedSections: Array.isArray(c.mergedSections) ? c.mergedSections : [],
      promotedShortSection: c.promotedShortSection === true,
      innerSegmentCount,
      innerExperiment,
      hasSectionLogic: sectionLogicByChunk.has(String(c.chunkId)),
      sectionQuestionCount: (sectionQuestionsByChunk.get(String(c.chunkId)) || []).length,
      sectionLogicTitle: sectionLogicByChunk.get(String(c.chunkId))?.chain?.chainTitle || "",
      answersGenerated: 0,
      thinkingGenerated: 0,
      warnings,
      sourceStartOffset: c.sourceStartOffset ?? null,
      sourceEndOffset: c.sourceEndOffset ?? null,
    };
  });
  const processable = mapped.filter((c) => c.processable);
  const previewOnlyChunks = mapped.filter((c) => c.previewOnly);
  const previewOnly = previewOnlyChunks[0] || null;
  const lens = processable.map((c) => c.chars).sort((a, b) => a - b);
  const median = lens.length ? (lens.length % 2 ? lens[(lens.length - 1) / 2] : Math.round((lens[lens.length / 2 - 1] + lens[lens.length / 2]) / 2)) : 0;
  const mergedFormula = mapped.flatMap((c) => (c.mergedSections || []).map((m) => ({ ...m, mergedIntoChunkId: c.chunkId, mergedIntoTitle: c.title, mergedIntoSection: c.sectionKey })));
  const formulaMerge = {
    enabled: manifest?.settings?.shortSectionFormulaMerge !== false && manifest?.stats?.shortSectionFormulaMerge !== false,
    mergedCount: mergedFormula.length,
    merged: mergedFormula,
  };
  const summary = {
    totalChunks: mapped.length,
    processableChunks: processable.length,
    previewOnlyChunks: previewOnlyChunks.length,
    processableChars: lens.reduce((a, b) => a + b, 0),
    previewOnlyOriginalChars: previewOnly ? previewOnly.chars : 0,
    processableMin: lens[0] || 0,
    processableMedian: median,
    processableMax: lens[lens.length - 1] || 0,
    longSectionsOver16000: processable.filter((c) => c.chars > 16000).length,
    longSectionsOver20000: processable.filter((c) => c.chars > 20000).length,
    skipCounts: previewOnly ? previewOnly.skipCounts : {},
    skipMembersCount: previewOnly ? previewOnly.skipMembersCount : 0,
    formulaMerge,
    innerSegmentedChunks: mapped.filter((c) => c.innerExperiment).length,
    sectionLogicChains: mapped.filter((c) => c.hasSectionLogic).length,
    sectionQuestions: mapped.reduce((n, c) => n + (c.sectionQuestionCount || 0), 0),
    answersGenerated: 0,
    thinkingGenerated: 0,
  };
  const innerExperiment = run.manifest.innerSegmentationExperiment || null;
  const focusChunkId = run.manifest.focusChunkId || innerExperiment?.chunkId || "";
  const logicQuestionsGeneration = run.manifest.logicQuestionsGeneration || run.manifest.sectionLogicQuestions || null;
  return {
    ...base,
    available: true,
    bookId: chosen.bookId,
    chunks: mapped,
    summary,
    manifest,
    focusChunkId,
    innerSegmentationExperiment: innerExperiment,
    logicQuestionsGeneration,
    generationStatus: logicQuestionsGeneration ? (logicQuestionsGeneration.failures ? "partial" : "completed") : null,
    threshold: manifest?.settings?.skipBelowChars ?? manifest?.stats?.skipBelowChars ?? 1000,
  };
}

module.exports = { getChunkReview };

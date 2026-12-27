"use strict";

const fs = require("fs");
const path = require("path");
const { stepDir, stepFile } = require("../paths");
const { ensureDir, readJsonl, writeJsonlAtomic, writeJson, readJson, hashFile, hashText } = require("../services/store");
const artifacts = require("./artifacts");
const { chunkId, pairKey, pairScope } = require("../engine/ids");
const { TASK_IDS } = require("../engine/task-types");
const { cleanFile } = require("../../core/markdown/service");
const mdChunkState = require("../../core/chunking/server/state.js");
const mdChunkPipeline = require("../../core/chunking/server/pipeline.js");
const { extractNonProseResources, writeResourcesJsonl } = require("../services/resource-store");
const { buildSectionChunks } = require("../services/section-chunker");

function lineStarts(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\n") starts.push(i + 1);
  }
  return starts;
}

function locateChunk(sourceText, content, sourceRange, starts) {
  const raw = String(content || "");
  const trimmed = raw.trim();
  const startLine = sourceRange && Number(sourceRange.startLine);
  const endLine = sourceRange && Number(sourceRange.endLine);
  let lineStart = Number.isFinite(startLine) && startLine > 0 ? starts[startLine - 1] ?? null : null;
  let lineEnd = Number.isFinite(endLine) && endLine > 0 ? starts[endLine] ?? sourceText.length : null;
  if (lineStart != null && lineEnd != null && lineEnd >= lineStart) {
    const slice = sourceText.slice(lineStart, lineEnd);
    const idx = trimmed ? slice.indexOf(trimmed) : -1;
    if (idx >= 0) {
      return {
        start: lineStart + idx,
        end: lineStart + idx + trimmed.length,
        text: trimmed,
        mapping: "line-range+content-match",
      };
    }
  }
  const direct = trimmed ? sourceText.indexOf(trimmed) : -1;
  if (direct >= 0) {
    return { start: direct, end: direct + trimmed.length, text: trimmed, mapping: "direct-content-match" };
  }
  if (lineStart != null && lineEnd != null) {
    return { start: lineStart, end: lineEnd, text: sourceText.slice(lineStart, lineEnd), mapping: "line-range-fallback" };
  }
  return { start: 0, end: raw.length, text: raw, mapping: "origin-fallback" };
}

/**
 * Paragraph blocks with complete Markdown paragraphs. A block consisting only
 * of heading lines is attached to the following block so knowledge extraction
 * windows do not start with an isolated heading.
 */
function splitParagraphs(content, chunkStartOffset, chunkIdValue) {
  const text = String(content || "");
  const blocks = [];
  const re = /(?:^|\n)([^\n](?:[\s\S]*?))(?=\n\s*\n|$)/g;
  // Simpler and more predictable blank-line splitter:
  const rawParts = text.split(/\n{2,}/);
  let cursor = 0;
  const withOffsets = [];
  for (const part of rawParts) {
    const idx = text.indexOf(part, cursor);
    const start = idx >= 0 ? idx : cursor;
    const end = start + part.length;
    withOffsets.push({ text: part, start, end });
    cursor = end;
  }
  const merged = [];
  const onlyHeadings = (block) =>
    block.text
      .split(/\n/)
      .filter((line) => line.trim())
      .every((line) => /^\s{0,3}#{1,6}\s+/.test(line));
  let i = 0;
  while (i < withOffsets.length) {
    let end = i;
    if (onlyHeadings(withOffsets[i])) {
      while (end < withOffsets.length - 1 && onlyHeadings(withOffsets[end])) end++;
    }
    const first = withOffsets[i];
    const last = withOffsets[end];
    merged.push({
      text: text.slice(first.start, last.end),
      start: first.start,
      end: last.end,
    });
    i = end + 1;
  }
  return merged.map((block, index) => ({
    paragraphId: `${chunkIdValue}::p${index + 1}`,
    order: index + 1,
    text: block.text,
    startOffset: chunkStartOffset + block.start,
    endOffset: chunkStartOffset + block.end,
    relativeStartOffset: block.start,
    relativeEndOffset: block.end,
  }));
}

function coverageOf(totalText, chunks) {
  const intervals = chunks
    .map((c) => ({ start: Math.max(0, c.sourceStartOffset), end: Math.min(totalText.length, c.sourceEndOffset) }))
    .filter((x) => Number.isFinite(x.start) && Number.isFinite(x.end) && x.end > x.start)
    .sort((a, b) => a.start - b.start);
  const merged = [];
  for (const interval of intervals) {
    const last = merged[merged.length - 1];
    if (last && interval.start <= last.end) last.end = Math.max(last.end, interval.end);
    else merged.push({ ...interval });
  }
  const gaps = [];
  let cursor = 0;
  for (const interval of merged) {
    if (interval.start > cursor) {
      gaps.push({ startOffset: cursor, endOffset: interval.start, chars: interval.start - cursor, head: totalText.slice(cursor, Math.min(interval.start, cursor + 160)) });
    }
    cursor = Math.max(cursor, interval.end);
  }
  if (cursor < totalText.length) {
    gaps.push({ startOffset: cursor, endOffset: totalText.length, chars: totalText.length - cursor, head: totalText.slice(cursor, Math.min(totalText.length, cursor + 160)) });
  }
  const covered = merged.reduce((n, x) => n + (x.end - x.start), 0);
  return {
    totalChars: totalText.length,
    coveredChars: covered,
    coverageRatio: totalText.length ? Math.round((covered / totalText.length) * 1000) / 1000 : 0,
    intervals: merged,
    gaps,
    gapRule:
      "Regions not covered by any md-chunks chunk are retained in the cleaned Markdown and recorded here; they typically correspond to front matter, back matter, references, document-level resources, or unsupported layouts.",
  };
}

function titleFromChunk(chunk) {
  const chapterPath = chunk.chapterPath || [];
  const headings = [...new Set((chunk.headingPath || []).filter((h) => h && !chapterPath.includes(h)))];
  const chapter = chapterPath.length ? chapterPath.join(" — ") : chunk.documentTitle || chunk.bookId || "Untitled chapter";
  let title = chapter;
  if (headings.length === 1) title = `${chapter} — Section ${headings[0]}`;
  else if (headings.length > 1) title = `${chapter} — Sections ${headings[0]}–${headings[headings.length - 1]}`;
  return {
    title,
    titlePath: [...chapterPath, ...headings],
    titleBasis: "chapter-heading",
  };
}

async function cleanBook(task, ctx) {
  const book = ctx.bookSpace(task.bookId);
  const step = stepDir(book, 1, ctx.runId);
  const logger = ctx.logger.withStage("step01-clean");
  const inputHash = hashFile(book.inputPath);
  const inputStem = path.basename(book.inputPath).replace(/\.md$/i, "");
  const cleanedDir = path.join(step, `${inputStem}-cleaned`);
  const cleanedPath = path.join(cleanedDir, `${inputStem}-processed.md`);
  const cleanResult = cleanFile({
    inputPath: book.inputPath,
    outDir: step,
    mode: ctx.config.clean?.mode || "conservative",
    options: ctx.config.clean?.options || {},
    log: (line) => logger.info(String(line)),
  });
  if (!fs.existsSync(cleanedPath)) throw new Error(`md-clean did not produce cleaned Markdown: ${cleanedPath}`);
  const changesPath = cleanResult.changesJsonPath;
  const validation = cleanResult.validation;
  if (validation && validation.ok === false) {
    throw new Error(`md-clean fidelity validation failed: ${changesPath}`);
  }
  // Separate figure captions, table captions and table bodies from prose before
  // chunking. Captions/tables must not split an otherwise continuous paragraph
  // (e.g. a formula explanation interrupted by "Figure 5-5 ...").
  const extracted = extractNonProseResources(fs.readFileSync(cleanedPath, "utf8"));
  fs.writeFileSync(cleanedPath, extracted.prose, "utf8");
  const resourcesPath = path.join(cleanedDir, `${inputStem}-resources.jsonl`);
  writeResourcesJsonl(resourcesPath, extracted.resources);
  const clean = {
    bookId: book.id,
    inputPath: book.inputPath,
    inputHash,
    cleanedPath,
    cleanedHash: hashFile(cleanedPath),
    cleanerVersion: "md-clean-factual@2.0.0 (standalone migration)",
    validation,
    resourcesPath,
    resourceStats: extracted.stats,
    resourceCount: extracted.resources.length,
    proseOnly: true,
    createdAt: new Date().toISOString(),
  };
  writeJson(path.join(step, "clean.json"), clean);
  logger.success(
    `cleaned ${book.inputPath} → ${cleanedPath} (prose only; extracted ${extracted.stats.figures} figure captions, ${extracted.stats.tables} tables → ${path.basename(resourcesPath)})`
  );
  return {
    artifacts: { cleanedMarkdown: cleanedPath, resources: resourcesPath },
    stats: { chars: fs.statSync(cleanedPath).size, validationOk: validation ? validation.ok : null, resources: extracted.resources.length, ...extracted.stats },
  };
}

function isPreviewOnlyChunk(chunk) {
  return Boolean(chunk && (chunk.previewOnly === true || chunk.processable === false));
}

async function chunkBook(task, ctx) {
  const book = ctx.bookSpace(task.bookId);
  const step = stepDir(book, 2, ctx.runId);
  const logger = ctx.logger.withStage("step02-chunking");
  const cleanPath = path.join(stepDir(book, 1, ctx.runId), "clean.json");
  const clean = readJson(cleanPath, null);
  if (!clean) throw new Error(`Missing clean.json for ${book.id}; run Step 1 first.`);
  const splitMode = String(ctx.config.chunk?.splitMode || "length").toLowerCase();
  if (["section", "sections", "structural"].includes(splitMode)) {
    const skipBelowChars = Math.max(1, Number(ctx.config.chunk?.skipBelowChars ?? ctx.config.chunk?.skipShortBelow ?? 1000) || 1000);
    const result = buildSectionChunks({ bookId: book.id, cleanedPath: clean.cleanedPath, skipBelowChars });
    const chunks = result.chunks;
    writeJsonlAtomic(path.join(step, "chunks-raw.jsonl"), chunks);
    writeJson(path.join(step, "coverage.json"), result.coverage);
    const manifest = {
      bookId: book.id,
      runId: ctx.runId,
      inputPath: clean.cleanedPath,
      cleanedHash: clean.cleanedHash,
      chunker: "section-chunker#buildSectionChunks",
      chunkerVersion: "section-chunker@1.0.0 (structural section-first preview)",
      settings: {
        splitMode: "section",
        skipBelowChars,
        chunkSizeUnit: "characters",
        note: "One chunk per unique numbered section (N.M, A.x, B.x, C.x). Chapter intro joins the first section. Sections shorter than skipBelowChars, all exercise blocks, and front/back matter are grouped into exactly one preview-only chunk (processable=false) which is never dispatched to model tasks.",
      },
      chunkCount: chunks.length,
      processableCount: result.processableChunks.length,
      previewOnlyCount: chunks.filter(isPreviewOnlyChunk).length,
      stats: result.stats,
      coverageFile: path.join(step, "coverage.json"),
      createdAt: new Date().toISOString(),
    };
    writeJson(path.join(step, "chunk-manifest.json"), manifest);
    logger.success(`produced ${result.processableChunks.length} section chunks + ${manifest.previewOnlyCount} preview-only chunk (${Math.round(result.coverage.coverageRatio * 100)}% source span coverage)`);
    return {
      artifacts: { chunksRaw: path.join(step, "chunks-raw.jsonl") },
      stats: { chunks: chunks.length, processableChunks: result.processableChunks.length, previewOnlyChunks: manifest.previewOnlyCount, coverageRatio: result.coverage.coverageRatio },
    };
  }
  const legacyOut = ensureDir(path.join(step, "legacy-md-chunks"));
  const settings = mdChunkState.sanitizeSettings(
    ctx.config.chunk?.taskConfig ? { taskConfig: ctx.config.chunk.taskConfig } : mdChunkState.DEFAULT_SETTINGS
  );
  const min = Number(ctx.config.chunk?.minChunkSize) || Number(settings.taskConfig.textSplitMinLength) || 1500;
  const max = Math.max(min, Number(ctx.config.chunk?.maxChunkSize) || Number(settings.taskConfig.textSplitMaxLength) || 4500);
  settings.taskConfig.textSplitMinLength = min;
  settings.taskConfig.textSplitMaxLength = max;
  settings.taskConfig.knowledgeExtraction.enabled = false;
  settings.taskConfig.semanticEnrichment.enabled = false;
  settings.force = true;
  settings.chunkLimit = 0;
  const result = await mdChunkPipeline.processDocument({
    inputPath: clean.cleanedPath,
    outDir: legacyOut,
    settings,
    stem: book.id,
    log: (line) => logger.info(String(line)),
    stop: { stopped: false },
  });
  const rawRows = readJsonl(result.paths.chunks);
  if (!rawRows.length) throw new Error(`Chapter-aware chunker returned zero chunks for ${book.id}`);
  const sourceText = fs.readFileSync(clean.cleanedPath, "utf8");
  const starts = lineStarts(sourceText);
  const chunks = rawRows
    .slice()
    .sort((a, b) => Number(a.index) - Number(b.index))
    .map((row) => {
      const order = Number(row.index);
      const id = chunkId(book.id, order);
      const loc = locateChunk(sourceText, row.content, row.sourceRange, starts);
      const chapterPath = Array.isArray(row.chapterPath) ? row.chapterPath : [];
      const headings = Array.isArray(row.headings) ? row.headings : [];
      const headingPath = [...new Set([...chapterPath, ...headings, ...(Array.isArray(row.sectionPath) ? row.sectionPath : [])])];
      const paragraphs = splitParagraphs(row.content || loc.text, loc.start, id);
      return {
        chunkId: id,
        bookId: book.id,
        order,
        documentTitle: row.documentTitle || book.id,
        chapterPath,
        sectionPath: Array.isArray(row.sectionPath) ? row.sectionPath : [],
        headings,
        headingPath,
        title: "",
        titlePath: [],
        titleBasis: null,
        sourceText: loc.text,
        sourceStartOffset: loc.start,
        sourceEndOffset: loc.end,
        sourceRange: row.sourceRange || null,
        sourceMapping: loc.mapping,
        content: row.content,
        contentHash: hashText(row.content || ""),
        charLen: String(row.content || "").length,
        paragraphs,
        role: row.role || null,
        premise: row.premise || null,
        premiseRefs: row.premiseRefs || null,
        symbolRefs: row.symbolRefs || null,
        unresolvedRefs: row.unresolvedRefs || null,
      };
    });
  writeJsonlAtomic(path.join(step, "chunks-raw.jsonl"), chunks);
  const coverage = coverageOf(sourceText, chunks);
  writeJson(path.join(step, "coverage.json"), coverage);
  const manifest = {
    bookId: book.id,
    runId: ctx.runId,
    inputPath: clean.cleanedPath,
    cleanedHash: clean.cleanedHash,
    chunker: "md-chunks-factual/server/pipeline#processDocument",
    chunkerVersion: "md-chunks-factual@1.0.0 (standalone migration)",
    settings: {
      targetChunkSize: Number(ctx.config.chunk?.targetChunkSize) || null,
      minChunkSize: min,
      maxChunkSize: max,
      chunkSizeUnit: "characters",
      note: "md-chunks-factual currently drives actual splits by min/max textSplit lengths; targetChunkSize is recorded as a design guide.",
    },
    chunkCount: chunks.length,
    coverageFile: path.join(step, "coverage.json"),
    legacyOutput: legacyOut,
    createdAt: new Date().toISOString(),
  };
  writeJson(path.join(step, "chunk-manifest.json"), manifest);
  logger.success(`produced ${chunks.length} chapter-aware chunks (${coverage.coverageRatio * 100}% of cleaned text covered)`);
  return { artifacts: { chunksRaw: path.join(step, "chunks-raw.jsonl") }, stats: { chunks: chunks.length, coverageRatio: coverage.coverageRatio } };
}

async function titleBook(task, ctx) {
  const book = ctx.bookSpace(task.bookId);
  const step2 = stepDir(book, 2, ctx.runId);
  const step3 = stepDir(book, 3, ctx.runId);
  const logger = ctx.logger.withStage("step03-titles");
  const chunks = artifacts.readLatest(book, ctx.runId, "chunksRaw", "chunkId");
  if (!chunks.length) {
    const rawFile = path.join(step2, "chunks-raw.jsonl");
    if (!fs.existsSync(rawFile)) throw new Error(`Missing chunks-raw.jsonl for ${book.id}`);
    var rawChunks = readJsonl(rawFile);
  } else {
    var rawChunks = chunks;
  }
  const titled = rawChunks.map((chunk) => {
    if (isPreviewOnlyChunk(chunk)) {
      return {
        ...chunk,
        title: chunk.title || "Preview only — excluded from processing",
        titlePath: chunk.titlePath || ["Preview only — excluded from processing"],
        titleBasis: chunk.titleBasis || "preview-only-bucket",
      };
    }
    const t = titleFromChunk(chunk);
    return { ...chunk, title: t.title, titlePath: t.titlePath, titleBasis: t.titleBasis };
  });
  writeJsonlAtomic(path.join(step3, "chunks.jsonl"), titled);
  writeJson(path.join(step3, "titles.json"), {
    bookId: book.id,
    runId: ctx.runId,
    titles: titled.map((c) => ({ chunkId: c.chunkId, order: c.order, title: c.title, titlePath: c.titlePath, chapterPath: c.chapterPath, titleBasis: c.titleBasis })),
  });
  logger.success(`assigned titles to ${titled.length} chunks`);

  if (ctx.config.logicFirst?.enabled === true) {
    const frameworkTask = {
      id: TASK_IDS.frameworkBook(book.id),
      type: "frameworkBook",
      bookId: book.id,
      spaceId: book.id,
      payload: { bookId: book.id },
      deps: [task.id],
    };
    ctx.tasks.add(frameworkTask);
    return { artifacts: { chunks: path.join(step3, "chunks.jsonl") }, stats: { chunks: titled.length, logicFirst: true }, frameworkTaskId: frameworkTask.id };
  }

  const newTasks = [];
  const processableTitled = titled.filter((chunk) => !isPreviewOnlyChunk(chunk));
  for (const chunk of processableTitled) {
    const kTaskId = TASK_IDS.knowledgeChunk(chunk.chunkId);
    const qTaskId = TASK_IDS.questionChunk(chunk.chunkId);
    newTasks.push({
      id: kTaskId,
      type: "knowledgeChunk",
      bookId: book.id,
      spaceId: book.id,
      payload: { chunkId: chunk.chunkId, bookId: book.id },
      deps: [task.id],
    });
    newTasks.push({
      id: qTaskId,
      type: "questionChunk",
      bookId: book.id,
      spaceId: book.id,
      payload: { chunkId: chunk.chunkId, bookId: book.id },
      deps: [kTaskId],
    });
  }
  const questionTaskIds = processableTitled.map((c) => TASK_IDS.questionChunk(c.chunkId));
  newTasks.push({
    id: TASK_IDS.basicDedupBook(book.id),
    type: "basicDedupBook",
    bookId: book.id,
    spaceId: book.id,
    payload: { bookId: book.id },
    deps: questionTaskIds,
    depPolicy: "all_terminal",
  });
  ctx.tasks.addMany(newTasks);
  if (ctx.outputs?.overview) ctx.outputs.overview.refreshBook(book.id);
  return { artifacts: { chunks: path.join(step3, "chunks.jsonl") }, stats: { chunks: titled.length } };
}

async function pairInit(task, ctx) {
  if (ctx.config.logicFirst?.enabled === true) {
    ctx.logger.withStage("step05-pairing").info("cross-chunk branch is disabled in logic-first single-chunk mode");
    return { stats: { totalPairs: 0, newPairTasks: 0, chunks: 0, disabled: true, reason: "logic-first" } };
  }
  const allChunks = [];
  const spaces = ctx.books;
  for (const space of spaces) {
    for (const chunk of artifacts.readChunks(space, ctx.runId)) {
      if (isPreviewOnlyChunk(chunk)) continue;
      allChunks.push({ ...chunk, spaceId: space.id });
    }
  }
  const crossCfg = ctx.config.cross || {};
  if (crossCfg.enabled === false) {
    ctx.logger.withStage("step05-pairing").info("cross-chunk branch disabled by configuration");
    return { stats: { totalPairs: 0, newPairTasks: 0, chunks: allChunks.length, disabled: true } };
  }
  const byBook = new Map();
  for (const chunk of allChunks) byBook.set(chunk.bookId, (byBook.get(chunk.bookId) || 0) + 1);
  const sameBookPairs = [...byBook.values()].reduce((sum, n) => sum + (n * (n - 1)) / 2, 0);
  const totalAllPairs = (allChunks.length * (allChunks.length - 1)) / 2;
  const sameBook = crossCfg.sameBook !== false;
  const crossBook = crossCfg.crossBook !== false;
  const pairCount = (sameBook ? sameBookPairs : 0) + (crossBook ? totalAllPairs - sameBookPairs : 0);
  const maxPairs = Number(ctx.config.pairing?.maxPairs) || 0;
  if (maxPairs > 0 && pairCount > maxPairs) {
    throw new Error(
      `Pair count ${pairCount} exceeds pairing.maxPairs=${maxPairs}. Refusing to silently truncate; increase maxPairs or set it to 0 for exhaustive pairing.`
    );
  }
  const existing = new Set();
  for (const space of ctx.spaces) {
    for (const p of artifacts.readPairs(space, ctx.runId)) existing.add(p.pairId);
  }
  const titleScreen = crossCfg.titleScreen !== false && ctx.config.pairing?.titleOnly !== false;
  const pairTasks = [];
  const recordsBySpace = new Map();
  for (let i = 0; i < allChunks.length; i++) {
    for (let j = i + 1; j < allChunks.length; j++) {
      const a = allChunks[i];
      const b = allChunks[j];
      const isSameBook = a.bookId === b.bookId;
      if (isSameBook && !sameBook) continue;
      if (!isSameBook && !crossBook) continue;
      const pairId = pairKey(a.chunkId, b.chunkId);
      if (existing.has(pairId)) continue;
      existing.add(pairId);
      const spaceId = pairScope(a, b);
      const parentSpace = ctx.space(spaceId);
      const record = {
        pairId,
        scope: spaceId === "cross-book" ? "cross_document" : "within_document",
        bookIds: [a.bookId, b.bookId],
        chunkAId: a.chunkId,
        chunkBId: b.chunkId,
        titleA: a.title,
        titleB: b.title,
      };
      if (!recordsBySpace.has(spaceId)) recordsBySpace.set(spaceId, []);
      recordsBySpace.get(spaceId).push(record);
      if (titleScreen) {
        pairTasks.push({
          id: TASK_IDS.pairScreen(pairId),
          type: "pairScreen",
          bookId: a.bookId === b.bookId ? a.bookId : null,
          spaceId,
          payload: { pairId, chunkAId: a.chunkId, chunkBId: b.chunkId, spaceId, bookIds: [a.bookId, b.bookId] },
          deps: [task.id],
        });
      } else {
        pairTasks.push({
          id: TASK_IDS.pairRelation(pairId),
          type: "pairRelation",
          bookId: a.bookId === b.bookId ? a.bookId : null,
          spaceId,
          payload: { pairId, chunkAId: a.chunkId, chunkBId: b.chunkId, spaceId, bookIds: [a.bookId, b.bookId] },
          deps: [task.id, TASK_IDS.knowledgeChunk(a.chunkId), TASK_IDS.knowledgeChunk(b.chunkId)],
          depPolicy: "all_success",
        });
      }
    }
  }
  for (const [spaceId, records] of recordsBySpace) {
    const space = ctx.space(spaceId);
    artifacts.appendMany(space, ctx.runId, "pairs", records);
  }
  ctx.tasks.addMany(pairTasks);
  ctx.logger
    .withStage("step05-pairing")
    .info(`created ${pairTasks.length} pair tasks (total ${pairCount} allowed pairs across ${allChunks.length} chunks; titleScreen=${titleScreen})`);
  return { stats: { totalPairs: pairCount, newPairTasks: pairTasks.length, chunks: allChunks.length, titleScreen } };
}

module.exports = {
  isPreviewOnlyChunk,
  cleanBook,
  chunkBook,
  titleBook,
  pairInit,
  titleFromChunk,
  loc: { lineStarts, locateChunk, splitParagraphs, coverageOf },
};

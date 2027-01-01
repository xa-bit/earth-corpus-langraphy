#!/usr/bin/env node
"use strict";

/**
 * Next-stage experiment: split a section chunk into inner semantic blocks with
 * the existing knowledge-window splitter (buildWindows), without calling any
 * LLM. Results are written as preview-only experiment artifacts under
 * previews/inner-segments/<runId>/ and displayed as alternating-highlight
 * blocks in Local Stage Preview / Chunk Review. They do not modify chunks,
 * questions, eval data or task state.
 *
 * Example:
 *   node scripts/plan-inner-segments.js \
 *     --output-root=/Users/xsc/d/try/book \
 *     --book="Introduction to Geophysical Fluid Dynamics" \
 *     --run-id=section-chunks-review-v1 \
 *     --section=15.4
 */

const fs = require("fs");
const path = require("path");
const { buildInnerSegments } = require("../src/workflow/services/inner-segmenter");
const { writeChunkPreviews } = require("../src/workflow/services/chunk-preview");
const { readJson, readJsonl, writeJson, writeJsonlAtomic, safeFilename } = require("../src/workflow/services/store");
const { runsDir, runDir } = require("../src/workflow/workspace");

function arg(name, fallback = "") {
  const prefix = `--${name}=`;
  const hit = process.argv.find((x) => x.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}
function fail(message) { console.error(`ERROR: ${message}`); process.exit(1); }

const outputRoot = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const bookId = arg("book", "Introduction to Geophysical Fluid Dynamics");
const runId = arg("run-id", "section-chunks-review-v1");
const sectionArg = arg("section", "15.4");
const allSections = process.argv.includes("--all");
const focusSectionArg = arg("focus", allSections ? "15.4" : "");
const interval = Math.max(200, Number(arg("interval", "1800")) || 1800);
const maxChars = Math.max(interval, Number(arg("max-chars", "3600")) || 3600);
const minBlockChars = Math.max(0, Number(arg("min-block-chars", "900")) || 900);
const overlap = 0;
const contextOverlapChars = Math.max(0, Number(arg("context-overlap-chars", "240")) || 0);

const runDirPath = runDir(outputRoot, runId);
const manifestFile = path.join(runDirPath, "manifest.json");
const manifest = readJson(manifestFile, null);
if (!manifest) fail(`Run manifest not found: ${manifestFile}`);
const bookSpace = (manifest.books || []).find((b) => String(b.bookId) === bookId) || (manifest.books || [])[0];
if (!bookSpace || !bookSpace.outputDir) fail(`No book output directory in run manifest for ${bookId}`);
const outputDir = bookSpace.outputDir;
const step3 = path.join(outputDir, "step 03-titles", runId);
let chunks = readJsonl(path.join(step3, "chunks.jsonl"));
if (!chunks.length) chunks = readJsonl(path.join(outputDir, "step 02-chunking", runId, "chunks-raw.jsonl"));
if (!chunks.length) fail(`No chunks found for review run ${runId} in ${outputDir}`);

const wanted = new Set(String(sectionArg).split(",").map((x) => x.trim()).filter(Boolean));
const targets = chunks.filter((c) => c.processable !== false && c.previewOnly !== true && (allSections || wanted.has(String(c.sectionKey)) || wanted.has(String((c.sectionPath || [])[0] || ""))));
if (!targets.length) fail(`No processable chunk matched ${allSections ? "--all" : sectionArg}`);

const innerDir = path.join(outputDir, "previews", "inner-segments", runId);
fs.mkdirSync(innerDir, { recursive: true });
const now = new Date().toISOString();
const summaries = [];
for (const chunk of targets) {
  const inner = buildInnerSegments(chunk, { maxChars, interval, minBlockChars, contextOverlapChars });
  const segments = inner.segments.map((w, i) => ({
    index: i + 1,
    id: `B${i + 1}`,
    heading: w.heading || "",
    reason: w.reason || "",
    paragraphStart: Number(w.paragraphStart || 1),
    paragraphEnd: Number(w.paragraphEnd || 1),
    paragraphCount: Number(w.paragraphCount || 0),
    chars: Number(w.chars || w.text.length),
    coreChars: w.coreChars === undefined ? undefined : Number(w.coreChars),
    coreParagraphStart: w.coreParagraphStart === undefined ? undefined : Number(w.coreParagraphStart),
    coreParagraphEnd: w.coreParagraphEnd === undefined ? undefined : Number(w.coreParagraphEnd),
    overlap: w.overlap || undefined,
    startOffset: w.paragraphs?.[0]?.startOffset,
    endOffset: w.paragraphs?.[w.paragraphs.length - 1]?.endOffset,
    text: w.text,
  }));
  const record = {
    schema: "inner-segments-experiment-v1",
    runId,
    bookId,
    chunkId: chunk.chunkId,
    order: chunk.order,
    sectionKey: chunk.sectionKey || "",
    sectionTitle: (chunk.sectionPath || [])[0] || chunk.title || "",
    chapterPath: chunk.chapterPath || [],
    chunkChars: Number(chunk.charLen || (chunk.content || "").length),
    paragraphCount: Array.isArray(chunk.paragraphs) ? chunk.paragraphs.length : 0,
    generatedAt: now,
    previewOnlyExperiment: true,
    processed: false,
    method: inner.method,
    config: { ...inner.config, interval, overlap, maxChars, minBlockChars, contextOverlapChars, note: "Sub-subsection-aware medium inner segmentation: blocks never straddle internal N.M.K headings (15.4.1 → 2 blocks, 15.4.2 → 3, 15.4.3 → 3, 15.4.4 → 1); a sub-subsection shorter than minBlockChars (900) may merge into the previous block. Within each sub-subsection: buildWindows (~1800 target, 3600 max) + look-back/label/trailing-continuation/short-block boundary repair. Boundary context overlap: a display-math-starting block repeats the previous block's short trailing lead-in (≤ contextOverlapChars; default 240); the same text may appear in both adjacent blocks, while coreText/coreChars preserve the disjoint blocks. No LLM call. Alternating palette is presentation-only." },
    stats: inner.stats,
    segments,
  };
  const file = path.join(innerDir, `${safeFilename(chunk.chunkId)}.json`);
  writeJson(file, record);
  summaries.push({ chunkId: chunk.chunkId, order: chunk.order, sectionKey: chunk.sectionKey, title: record.sectionTitle, method: inner.method, interval, maxChars, minBlockChars, contextOverlapChars, blocks: segments.length, chars: record.chunkChars, minBlock: Math.min(...segments.map((x) => x.chars)), maxBlock: Math.max(...segments.map((x) => x.chars)), file });
}

// Regenerate the HTML preview(s) for the experimental chunk(s).
const previews = [];
for (const target of targets) {
  previews.push(...writeChunkPreviews({ book: { bookId, outputDir }, runId, chunkId: target.chunkId }));
}

// Point Local Stage Preview at the experiment by default, and record it on
// the review manifest without changing run status or creating tasks.
const primary = (focusSectionArg && targets.find((c) => String(c.sectionKey) === focusSectionArg)) || targets[0];
const previousExperiment = manifest.innerSegmentationExperiment || null;
let otherSummaries = [];
if (!allSections) {
  for (const fname of fs.readdirSync(innerDir).filter((f) => f.endsWith(".json"))) {
    const rec = readJson(path.join(innerDir, fname), null);
    if (!rec || summaries.some((s) => String(s.chunkId) === String(rec.chunkId))) continue;
    const segs = Array.isArray(rec.segments) ? rec.segments : [];
    otherSummaries.push({
      chunkId: rec.chunkId, order: rec.order, sectionKey: rec.sectionKey || "", title: rec.sectionTitle || "",
      method: rec.method || "", blocks: segs.length, chars: rec.chunkChars || 0,
      minBlock: segs.length ? Math.min(...segs.map((x) => x.chars || 0)) : 0,
      maxBlock: segs.length ? Math.max(...segs.map((x) => x.chars || 0)) : 0,
      file: path.join(innerDir, fname),
    });
  }
}
const mergedSummaries = allSections ? summaries : [...otherSummaries, ...summaries];
manifest.focusChunkId = primary.chunkId;
manifest.innerSegmentationExperiment = {
  status: "passed-preview",
  sectionKey: primary.sectionKey || "",
  sectionTitle: (primary.sectionPath || [])[0] || primary.title || "",
  chunkId: primary.chunkId,
  chunkOrder: primary.order,
  config: { strategy: "subsubsection-aware-medium-window", interval, overlap, maxChars, minBlockChars, contextOverlapChars },
  trialScope: allSections ? "all-sections" : summaries.map((x) => x.sectionKey),
  mixedStrategies: !allSections && Array.isArray(previousExperiment?.chunks) ? true : false,
  chunks: mergedSummaries,
  files: mergedSummaries.map((x) => x.file ? path.relative(outputDir, x.file) : `previews/inner-segments/${runId}/${safeFilename(x.chunkId)}.json`),
  generatedAt: now,
  note: allSections
    ? "Sub-subsection-aware medium inner segmentation (15.4: 2+3+3+1 = 9 blocks; no block crosses a 15.4.x boundary). Preview-only; no LLM call for segmentation."
    : `Trial re-cut for ${summaries.map((x) => x.sectionKey).join(", ")} with subsubsection-aware-medium-window (${summaries.map((x) => x.blocks).join(", ")} blocks, no block crosses a sub-subsection boundary); other sections keep their previous inner artifacts until approved. Preview-only; no LLM call for segmentation.`,
};
writeJson(path.join(runDirPath, "inner-segments-experiment.json"), {
  runId,
  generatedAt: now,
  config: { strategy: "subsubsection-aware-medium-window", interval, overlap, maxChars, minBlockChars, contextOverlapChars },
  chunks: summaries,
  previews,
  focusChunkId: primary.chunkId,
  processed: false,
});
writeJson(manifestFile, manifest);
console.log(JSON.stringify({
  runId,
  outputDir,
  interval,
  overlap,
  maxChars,
  minBlockChars,
  experiment: summaries,
  focusChunkId: primary.chunkId,
  previews,
  processed: false,
}, null, 2));

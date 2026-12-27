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
const interval = Math.max(200, Number(arg("interval", "2000")) || 2000);
const maxChars = Math.max(interval, Number(arg("max-chars", "16000")) || 16000);
const overlap = 0;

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
  const inner = buildInnerSegments(chunk, { maxChars, interval });
  const segments = inner.segments.map((w, i) => ({
    index: i + 1,
    id: `B${i + 1}`,
    heading: w.heading || "",
    reason: w.reason || "",
    paragraphStart: Number(w.paragraphStart || 1),
    paragraphEnd: Number(w.paragraphEnd || 1),
    paragraphCount: Number(w.paragraphCount || 0),
    chars: Number(w.chars || w.text.length),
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
    config: { ...inner.config, interval, overlap, maxChars, note: "Smart inner segmentation: leading internal sub-subsections are kept atomic and packed whole up to maxChars (old chunk splitter lesson); sections without internal headings use semantic windows with sentence-level look-back / formula continuity boundary repair. No LLM call. Alternating palette is presentation-only." },
    stats: inner.stats,
    segments,
  };
  const file = path.join(innerDir, `${safeFilename(chunk.chunkId)}.json`);
  writeJson(file, record);
  summaries.push({ chunkId: chunk.chunkId, order: chunk.order, sectionKey: chunk.sectionKey, title: record.sectionTitle, blocks: segments.length, chars: record.chunkChars, minBlock: Math.min(...segments.map((x) => x.chars)), maxBlock: Math.max(...segments.map((x) => x.chars)), file });
}

// Regenerate the HTML preview(s) for the experimental chunk(s).
const previews = [];
for (const target of targets) {
  previews.push(...writeChunkPreviews({ book: { bookId, outputDir }, runId, chunkId: target.chunkId }));
}

// Point Local Stage Preview at the experiment by default, and record it on
// the review manifest without changing run status or creating tasks.
const primary = (focusSectionArg && targets.find((c) => String(c.sectionKey) === focusSectionArg)) || targets[0];
manifest.focusChunkId = primary.chunkId;
manifest.innerSegmentationExperiment = {
  status: "passed-preview",
  sectionKey: primary.sectionKey || "",
  sectionTitle: (primary.sectionPath || [])[0] || primary.title || "",
  chunkId: primary.chunkId,
  chunkOrder: primary.order,
  config: { strategy: "smart-inner-segmenter (subsubsection-atomic-pack / buildWindows+smart-boundary)", interval, overlap, maxChars },
  chunks: summaries.length,
  files: summaries.map((x) => path.relative(outputDir, x.file)),
  generatedAt: now,
  note: "Preview-only inner segmentation experiment. Alternating highlight blocks are shown in Local Stage Preview; no narrative logic, knowledge, questions, answers, thinking or evaluation were generated.",
};
writeJson(manifestFile, manifest);
writeJson(path.join(runDirPath, "inner-segments-experiment.json"), {
  runId,
  generatedAt: now,
  config: { strategy: "buildWindows", interval, overlap, maxChars },
  chunks: summaries,
  previews,
  focusChunkId: primary.chunkId,
  processed: false,
});

console.log(JSON.stringify({
  runId,
  outputDir,
  interval,
  overlap,
  maxChars,
  experiment: summaries,
  focusChunkId: primary.chunkId,
  previews,
  processed: false,
}, null, 2));

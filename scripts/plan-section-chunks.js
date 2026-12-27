#!/usr/bin/env node
"use strict";

/**
 * Build a REVIEW-ONLY structural chunking proposal without running any LLM or
 * workflow task. It creates a separate preview workspace under the book folder
 * (so the canonical earth corpus graphy outputs and old preview files are not
 * overwritten), writes step 01/02/03 artifacts for Local Stage Preview, emits
 * one HTML preview per chunk, and marks the run `chunk_review` / awaiting human
 * approval. No knowledge, question, answer, thinking or evaluation task runs.
 *
 * Usage:
 *   node scripts/plan-section-chunks.js \
 *     --output-root=/Users/xsc/d/try/book \
 *     --book="Introduction to Geophysical Fluid Dynamics" \
 *     --run-id=section-chunks-review-v1 \
 *     --clean-run=intro-gfd-resources \
 *     --skip-below=1000
 */

const fs = require("fs");
const path = require("path");
const { buildSectionChunks } = require("../src/workflow/services/section-chunker");
const { writeChunkPreviews } = require("../src/workflow/services/chunk-preview");
const { titleFromChunk } = require("../src/workflow/stages/prep");
const { writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const { runsDir, runDir } = require("../src/workflow/workspace");

function arg(name, fallback = "") {
  const prefix = `--${name}=`;
  const hit = process.argv.find((x) => x.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}
function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

const compact = (x) => String(x).replace(/\s+/g, " ").trim();
const outputRoot = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const bookId = arg("book", "Introduction to Geophysical Fluid Dynamics");
const runId = arg("run-id", "section-chunks-review-v1");
const cleanRun = arg("clean-run", "intro-gfd-resources");
const skipBelowChars = Math.max(1, Number(arg("skip-below", "1000")) || 1000);
const formulaMergeArg = arg("short-formula-merge", "1").toLowerCase();
const shortSectionFormulaMerge = !["0", "false", "off", "no"].includes(formulaMergeArg);
const bookDir = path.join(outputRoot, bookId);
if (!fs.existsSync(bookDir)) fail(`Book folder not found: ${bookDir}`);

const srcStep1 = path.join(bookDir, "earth corpus graphy", "step 01-clean", cleanRun);
const srcCleanFile = path.join(srcStep1, "clean.json");
if (!fs.existsSync(srcCleanFile)) fail(`Clean checklist not found: ${srcCleanFile}`);
const srcClean = JSON.parse(fs.readFileSync(srcCleanFile, "utf8"));
const reviewOutputDir = path.join(bookDir, "earth corpus graphy-section-review");
const step1 = path.join(reviewOutputDir, "step 01-clean", runId);
const step2 = path.join(reviewOutputDir, "step 02-chunking", runId);
const step3 = path.join(reviewOutputDir, "step 03-titles", runId);
for (const dir of [step1, step2, step3]) fs.mkdirSync(dir, { recursive: true });

// Copy the already validated clean artifacts so the review run is self-contained.
fs.cpSync(srcStep1, step1, { recursive: true });
const cleanFile = path.join(step1, "clean.json");
const clean = JSON.parse(fs.readFileSync(cleanFile, "utf8"));
const cleanMd = path.join(step1, path.relative(srcStep1, srcClean.cleanedPath));
if (!fs.existsSync(cleanMd)) fail(`Copied cleaned Markdown not found: ${cleanMd}`);
clean.cleanedPath = cleanMd;
clean.previewOnlyCopy = true;
clean.sourceCleanRun = cleanRun;
writeJson(cleanFile, clean);

const sourceText = fs.readFileSync(cleanMd, "utf8");
const result = buildSectionChunks({ bookId, cleanedPath: cleanMd, sourceText, skipBelowChars, shortSectionFormulaMerge });
if (!result.chunks.length) fail("Section chunker produced zero chunks");

// Attach the same titles titleBook would assign; keep the preview-only title.
const titled = result.chunks.map((chunk) => {
  if (chunk.previewOnly || chunk.processable === false) {
    return { ...chunk, title: chunk.title || "Preview only — excluded from processing", titlePath: chunk.titlePath || [], titleBasis: "preview-only-bucket" };
  }
  const t = titleFromChunk(chunk);
  return { ...chunk, title: t.title, titlePath: t.titlePath, titleBasis: t.titleBasis };
});

writeJsonlAtomic(path.join(step2, "chunks-raw.jsonl"), titled);
writeJsonlAtomic(path.join(step3, "chunks.jsonl"), titled);
writeJson(path.join(step3, "titles.json"), {
  bookId,
  runId,
  previewOnly: true,
  titles: titled.map((c) => ({ chunkId: c.chunkId, order: c.order, title: c.title, titlePath: c.titlePath, chapterPath: c.chapterPath, titleBasis: c.titleBasis, processable: c.processable !== false, previewOnly: c.previewOnly === true })),
});

const reviewDir = runDir(outputRoot, runId);
fs.mkdirSync(reviewDir, { recursive: true });
let srcManifest = null;
try { srcManifest = JSON.parse(fs.readFileSync(runDir(outputRoot, cleanRun).replace(new RegExp(`${cleanRun}$`), cleanRun) + "/manifest.json", "utf8")); } catch {}
// runDir(outputRoot, cleanRun) is already the clean run directory.
if (!srcManifest) {
  try { srcManifest = JSON.parse(fs.readFileSync(path.join(runsDir(outputRoot), cleanRun, "manifest.json"), "utf8")); } catch {}
}
const now = new Date().toISOString();
const manifest = {
  ...(srcManifest || {}),
  schemaVersion: srcManifest?.schemaVersion || 1,
  tool: srcManifest?.tool || "earth-corpus-langraphy",
  workflow: srcManifest?.workflow || "workflow",
  runId,
  createdAt: now,
  mode: "chunk-review",
  previewOnlyRun: true,
  reviewStatus: "awaiting-human-review",
  stopAfter: "chunking",
  outputRoot,
  runDir: reviewDir,
  bookReviewDir: reviewOutputDir,
  sourceCleanRun: cleanRun,
  books: [{
    bookId,
    inputPath: srcManifest?.books?.[0]?.inputPath || path.join(bookDir, `${bookId}.md`),
    bookDir,
    outputDir: reviewOutputDir,
  }],
  chunk: {
    ...(srcManifest?.chunk || {}),
    splitMode: "section",
    skipBelowChars,
    shortSectionFormulaMerge,
    targetChunkSize: null,
    minChunkSize: null,
    maxChunkSize: null,
    sectionPolicy: "one chunk per unique numbered section (N.M and appendix A.x/B.x/C.x); chapter intro joins first section; <1000-char sections, all exercises, front/back matter go to one preview-only chunk",
    stats: result.stats,
    reviewRunId: runId,
  },
  tasks: [],
  note: "Review-only structural chunking proposal. No LLM calls, knowledge, questions, answers, thinking or evaluation have been run. Approve the layout before starting a real processing run.",
};
writeJson(path.join(reviewDir, "manifest.json"), manifest);
writeJson(path.join(reviewDir, "run-state.json"), {
  runId,
  status: "chunk_review",
  phase: "awaiting-human-review",
  createdAt: now,
  updatedAt: now,
  previewOnlyRun: true,
  awaitingHumanReview: true,
  tasksTotal: 0,
  tasksCompleted: 0,
});
writeJson(path.join(reviewDir, "tasks.json"), { runId, tasks: [] });

const chunkManifest = {
  bookId,
  runId,
  inputPath: cleanMd,
  cleanedHash: clean.cleanedHash,
  chunker: "section-chunker#buildSectionChunks",
  chunkerVersion: "section-chunker@1.0.0 (structural section-first preview)",
  settings: {
    splitMode: "section",
    skipBelowChars,
    shortSectionFormulaMerge,
    chunkSizeUnit: "characters",
    note: "One chunk per unique numbered section (N.M, A.x, B.x, C.x). Chapter intro joins the first section. Sections shorter than skipBelowChars, all exercise blocks, and front/back matter are grouped into exactly one preview-only chunk (processable=false), which is never dispatched to model tasks. With shortSectionFormulaMerge, formula-bearing short sections merge into the nearest preceding processable section of the same chapter/appendix instead of the skip bucket.",
  },
  chunkCount: titled.length,
  processableCount: titled.filter((c) => c.processable !== false).length,
  previewOnlyCount: titled.filter((c) => c.previewOnly === true).length,
  stats: result.stats,
  coverageFile: path.join(step2, "coverage.json"),
  legacyOutput: null,
  reviewOutputDir,
  createdAt: now,
};
writeJson(path.join(step2, "chunk-manifest.json"), chunkManifest);
writeJson(path.join(step2, "coverage.json"), result.coverage);
writeJson(path.join(reviewDir, "chunk-review.json"), {
  runId,
  bookId,
  createdAt: now,
  reviewStatus: "awaiting-human-review",
  outputDir: reviewOutputDir,
  stats: result.stats,
  chunkCount: titled.length,
});

const previews = writeChunkPreviews({ book: { bookId, outputDir: reviewOutputDir }, runId });
writeJson(path.join(reviewDir, "preview-manifest.json"), { runId, createdAt: now, previewDir: path.join(reviewOutputDir, "previews", "chunks"), files: previews });

console.log(JSON.stringify({
  runId,
  bookId,
  reviewOutputDir,
  runDir: reviewDir,
  chunks: titled.length,
  processable: chunkManifest.processableCount,
  previewOnly: chunkManifest.previewOnlyCount,
  previews: previews.length,
  stats: result.stats,
}, null, 2));

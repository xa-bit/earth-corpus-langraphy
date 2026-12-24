"use strict";

const fs = require("fs");
const path = require("path");
const artifacts = require("../stages/artifacts");
const { readJson } = require("./store");

const REVIEW_FILE = "review.md";

function oneLine(value) {
  return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
}

function clip(value, limit = 6000) {
  const text = String(value == null ? "" : value);
  return text.length > limit ? `${text.slice(0, limit)}\n… (truncated; see the JSONL artifact for the full text)` : text;
}

function mdLink(label, fromDir, file) {
  if (!file || !fs.existsSync(file)) return "";
  const rel = path.relative(fromDir, file).split(path.sep).join("/");
  return `[${label}](<${rel}>)`;
}

function basenameStem(inputPath) {
  return path.basename(String(inputPath || "")).replace(/\.md$/i, "");
}

function findFirst(dir, suffix) {
  try {
    return fs
      .readdirSync(dir)
      .filter((name) => name.endsWith(suffix))
      .map((name) => path.join(dir, name))
      .find((file) => fs.statSync(file).isFile()) || null;
  } catch {
    return null;
  }
}

function byKey(rows, key) {
  return new Map(rows.map((row) => [String(row[key]), row]));
}

function buildBookReview({ book, runId }) {
  const outputDir = book.outputDir;
  const chunks = artifacts.readChunks(book, runId);
  const knowledge = artifacts.readKnowledge(book, runId);
  const questions = artifacts.readQuestions(book, runId);
  const answers = artifacts.readAnswers(book, runId);
  const thinking = artifacts.readThinking(book, runId);
  const finalQA = artifacts.readFinalQA(book, runId);
  const stats = readJson(path.join(outputDir, "statistics", "statistics.json"), null);

  const acceptedKnowledge = knowledge.filter((row) => row.status === "accepted");
  const acceptedQuestions = questions.filter((row) => ["accepted", "completed"].includes(row.status));
  const acceptedAnswers = answers.filter((row) => row.status === "accepted");
  const acceptedThinking = thinking.filter((row) => row.status === "accepted");
  const acceptedFinal = finalQA.filter((row) => ["accepted", "completed"].includes(row.status));
  const answerByQuestion = byKey(acceptedAnswers, "questionId");
  const thinkingByQuestion = byKey(acceptedThinking, "questionId");
  const finalByQuestion = byKey(acceptedFinal, "questionId");

  const knowledgeByChunk = new Map();
  for (const row of acceptedKnowledge) {
    const key = String(row.chunkId || "");
    if (!knowledgeByChunk.has(key)) knowledgeByChunk.set(key, []);
    knowledgeByChunk.get(key).push(row);
  }
  const questionsByChunk = new Map();
  for (const row of acceptedQuestions) {
    const key = String(row.chunkId || "");
    if (!questionsByChunk.has(key)) questionsByChunk.set(key, []);
    questionsByChunk.get(key).push(row);
  }
  const activeChunks = chunks.filter(
    (chunk) => knowledgeByChunk.has(String(chunk.chunkId)) || questionsByChunk.has(String(chunk.chunkId))
  );

  const cleanFile = path.join(outputDir, "step 01-clean", runId, "clean.json");
  const clean = readJson(cleanFile, null);
  const cleanDir = clean && clean.cleanedPath ? path.dirname(clean.cleanedPath) : null;
  const cleanStem = clean ? basenameStem(clean.inputPath || book.inputPath) : "";
  const cleanChanges = cleanDir ? path.join(cleanDir, `${cleanStem}-changes.md`) : null;
  const cleanProcessed = clean && clean.cleanedPath ? clean.cleanedPath : null;
  const chunkMd = findFirst(
    path.join(outputDir, "step 02-chunking", runId, "legacy-md-chunks"),
    "-chunks.md"
  );
  const overview = path.join(outputDir, "overview.md");
  const crossOverview = path.join(outputDir, "overview-cross-chunks.md");
  const statsJson = path.join(outputDir, "statistics", "statistics.json");

  const lines = [];
  lines.push(`# ${book.bookId} — Artifact Review`);
  lines.push("");
  lines.push(`- Run: \`${runId}\``);
  lines.push(`- Generated: ${new Date().toISOString()}`);
  lines.push(`- Input: \`${book.inputPath || ""}\``);
  lines.push(`- Output: \`${outputDir}\``);
  lines.push(`- Full pair/QA overview: ${mdLink("overview.md", outputDir, overview) || "—"}`);
  lines.push("");
  lines.push("## Snapshot");
  lines.push("");
  lines.push("| Stage | Result |");
  lines.push("|---|---:|");
  lines.push(`| Cleaned text | ${clean && clean.cleanedPath ? fs.statSync(clean.cleanedPath).size.toLocaleString() + " chars" : "not run"} |`);
  lines.push(`| Chunks / titles | ${chunks.length} |`);
  lines.push(`| Accepted knowledge points | ${acceptedKnowledge.length} |`);
  lines.push(`| Accepted questions | ${acceptedQuestions.length} |`);
  lines.push(`| Accepted answers | ${acceptedAnswers.length} |`);
  lines.push(`| Accepted thinking | ${acceptedThinking.length} |`);
  lines.push(`| Final QA | ${acceptedFinal.length} |`);
  if (stats && stats.dataGeneration) {
    lines.push("");
    lines.push("Run statistics: " + [
      `chunks ${stats.dataGeneration.chunks ?? 0}`,
      `knowledge accepted ${stats.dataGeneration.knowledgeAccepted ?? 0}`,
      `questions accepted ${stats.dataGeneration.questionsAccepted ?? 0}`,
      `answers ${stats.dataGeneration.answers ?? 0}`,
      `thinking ${stats.dataGeneration.thinking ?? 0}`,
      `final QA ${stats.dataGeneration.finalQA ?? 0}`,
    ].join(" · "));
  }
  lines.push("");
  lines.push("## Source and artifact links");
  lines.push("");
  for (const [label, file] of [
    ["Clean change report", cleanChanges],
    ["Clean processed Markdown", cleanProcessed],
    ["Chunk report (human-readable)", chunkMd],
    ["Overview (knowledge / QA)", overview],
    ["Cross-chunk overview", crossOverview],
    ["Statistics JSON", statsJson],
  ]) {
    if (file && fs.existsSync(file)) lines.push(`- ${mdLink(label, outputDir, file)}`);
  }
  lines.push("");
  lines.push("## Review material by chunk");
  lines.push("");
  if (!activeChunks.length) {
    lines.push("No accepted knowledge or questions yet. Run `knowledgeChunk` / `questionChunk` for a chunk first.");
    lines.push("");
  }
  for (const chunk of activeChunks) {
    const krows = knowledgeByChunk.get(String(chunk.chunkId)) || [];
    const qrows = questionsByChunk.get(String(chunk.chunkId)) || [];
    lines.push(`### #${chunk.order} — ${oneLine(chunk.title || "(untitled)")}`);
    lines.push("");
    lines.push(`- chunkId: \`${chunk.chunkId}\``);
    lines.push(`- chars: ${chunk.charLen ?? String(chunk.content || "").length} · paragraphCount: ${(chunk.paragraphs || []).length}`);
    lines.push(`- path: ${oneLine([...(chunk.chapterPath || []), ...(chunk.titlePath || [])].filter(Boolean).join(" → ")) || "—"}`);
    lines.push("");
    if (krows.length) {
      lines.push(`**Knowledge (${krows.length})**`);
      lines.push("");
      krows.forEach((row, index) => {
        lines.push(`${index + 1}. ${oneLine(row.proposition || row.knowledgeText || "")}`);
        const meta = [row.knowledgeType, row.status].filter(Boolean).join(" · ");
        if (meta) lines.push(`   - ${meta}`);
        if (row.scientificSignificance) lines.push(`   - significance: ${oneLine(row.scientificSignificance)}`);
      });
      lines.push("");
    }
    if (qrows.length) {
      lines.push(`**Questions (${qrows.length})**`);
      lines.push("");
      qrows.forEach((row, index) => {
        lines.push(`${index + 1}. **${oneLine(row.question || "")}**`);
        lines.push(`   - type: ${row.questionType || "?"} · status: ${row.status || "?"} · id: \`${row.questionId || ""}\``);
        if (row.counterexample) lines.push(`   - counterexample: ${oneLine(row.counterexample.falsePremise || row.counterexample.flawType || "")}`);
        const answer = answerByQuestion.get(String(row.questionId));
        if (answer) {
          lines.push("   - answer:");
          lines.push("");
          lines.push("     > " + clip(oneLine(answer.answer || ""), 6000).replace(/\n/g, "\n     > "));
          lines.push("");
        }
        const t = thinkingByQuestion.get(String(row.questionId));
        if (t) {
          lines.push("   - thinking:");
          lines.push("");
          lines.push("     > " + clip(oneLine(t.thinking || ""), 6000).replace(/\n/g, "\n     > "));
          lines.push("");
        }
        const f = finalByQuestion.get(String(row.questionId));
        if (f) lines.push(`   - finalQA: ${oneLine(f.status || "present")}`);
      });
      lines.push("");
    }
  }
  lines.push("## Chunk index");
  lines.push("");
  for (const chunk of chunks) {
    lines.push(`- #${chunk.order} — ${oneLine(chunk.title || "(untitled)")} · ${chunk.charLen ?? String(chunk.content || "").length} chars`);
  }
  lines.push("");
  return lines.join("\n");
}

function writeBookReview({ book, runId }) {
  if (!book || !book.outputDir) return null;
  fs.mkdirSync(book.outputDir, { recursive: true });
  const file = path.join(book.outputDir, REVIEW_FILE);
  const markdown = buildBookReview({ book, runId });
  fs.writeFileSync(file, markdown, "utf8");
  return file;
}

function listReviewDocuments({ book, runId }) {
  const base = book.outputDir;
  const docs = [];
  const add = (id, label, file, kind = "review") => {
    if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) return;
    docs.push({
      id,
      label,
      kind,
      file: path.relative(base, file).split(path.sep).join("/"),
      name: path.basename(file),
      size: fs.statSync(file).size,
      updatedAt: fs.statSync(file).mtime.toISOString(),
    });
  };
  add("review", "Artifact Review (review.md)", path.join(base, REVIEW_FILE), "generated");
  add("overview", "Knowledge / QA overview", path.join(base, "overview.md"));
  add("overview-cross", "Cross-chunk overview", path.join(base, "overview-cross-chunks.md"));
  let clean = null;
  try {
    clean = readJson(path.join(base, "step 01-clean", runId, "clean.json"), null);
  } catch {
    clean = null;
  }
  if (clean && clean.cleanedPath) {
    const dir = path.dirname(clean.cleanedPath);
    const stem = basenameStem(clean.inputPath || book.inputPath);
    add("clean-changes", "Clean change report", path.join(dir, `${stem}-changes.md`));
    add("clean-processed", "Clean processed Markdown", clean.cleanedPath, "artifact");
  }
  add("chunks-report", "Chunk report (human-readable)", findFirst(path.join(base, "step 02-chunking", runId, "legacy-md-chunks"), "-chunks.md"), "artifact");
  return docs;
}

module.exports = { REVIEW_FILE, buildBookReview, writeBookReview, listReviewDocuments };

/**
 * State for the Web Artifact Preview page. It uses the same default-book
 * selection as Local Stage Preview and ensures review.md reflects the latest
 * run artifacts.
 */
function getLocalReview({ outputRoot, bookId = "" } = {}) {
  const { getLocalPreview } = require("./local-preview");
  const { loadManifest } = require("./run-artifacts");
  const preview = getLocalPreview({ outputRoot, bookId });
  if (!preview.book) return { outputRoot, books: preview.books, book: null, review: null, docs: [] };
  const chosen = preview.book;
  if (!chosen.runId) {
    return {
      outputRoot,
      books: preview.books,
      book: { bookId: chosen.bookId, runId: null, runStatus: null, updatedAt: null },
      review: null,
      docs: [],
    };
  }
  const manifest = loadManifest(outputRoot, chosen.runId);
  const book = (manifest.books || []).find((b) => String(b.bookId) === String(chosen.bookId));
  if (!book) throw new Error(`Book not found in manifest: ${chosen.bookId}`);
  const file = writeBookReview({ book, runId: chosen.runId });
  const docs = listReviewDocuments({ book, runId: chosen.runId });
  return {
    outputRoot,
    books: preview.books,
    book: {
      bookId: chosen.bookId,
      runId: chosen.runId,
      runStatus: chosen.runStatus,
      updatedAt: chosen.updatedAt,
      outputDir: chosen.outputDir,
    },
    review: file
      ? { file, relative: path.relative(book.outputDir, file).split(path.sep).join("/"), size: fs.statSync(file).size, updatedAt: fs.statSync(file).mtime.toISOString() }
      : null,
    docs,
  };
}

module.exports.getLocalReview = getLocalReview;

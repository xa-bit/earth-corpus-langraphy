"use strict";

const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, latestBy } = require("../../workflow/services/store");
const { stepFile } = require("../../workflow/paths");
const { runDir: workspaceRunDir, overallStatisticsPath } = require("../workspace");

const VALUE_LIMIT = 100;

function safeJson(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function loadManifest(outputRoot, runId) {
  const runDir = workspaceRunDir(outputRoot, runId);
  const file = path.join(runDir, "manifest.json");
  const manifest = safeJson(file);
  if (!manifest) throw new Error(`Run manifest not found: ${file}`);
  return manifest;
}

function spacesOf(manifest) {
  const spaces = (manifest.books || []).map((book) => ({
    id: book.bookId,
    kind: "book",
    inputPath: book.inputPath,
    bookDir: book.bookDir,
    outputDir: book.outputDir,
  }));
  if (manifest.crossBook && manifest.crossBook.outputDir) {
    spaces.push({
      id: "cross-book",
      kind: "cross",
      outputDir: manifest.crossBook.outputDir,
    });
  }
  return spaces;
}

function artifactFile(manifest, runId, space, artifactId) {
  if (artifactId === "chunks") return stepFile(space, "titles", runId, "chunks.jsonl");
  if (artifactId === "knowledge") return stepFile(space, "knowledgeQuestions", runId, "knowledge.jsonl");
  if (artifactId === "questions") return stepFile(space, "knowledgeQuestions", runId, "questions.jsonl");
  if (artifactId === "cross-questions") return stepFile(space, "crossChunks", runId, "cross-questions.jsonl");
  if (artifactId === "answers") return stepFile(space, "answer", runId, "answers.jsonl");
  if (artifactId === "thinking") return stepFile(space, "thinking", runId, "thinking.jsonl");
  if (artifactId === "finalQA") return stepFile(space, "finalStatistics", runId, "final-qa.jsonl");
  if (artifactId === "cross-knowledge") return stepFile(space, "crossChunks", runId, "cross-knowledge.jsonl");
  if (artifactId === "pair-relations") return stepFile(space, "crossChunks", runId, "pair-relations.jsonl");
  if (artifactId === "pairs") return stepFile(space, "crossChunks", runId, "pairs.jsonl");
  return null;
}

function readRows(file, keyField) {
  if (!fs.existsSync(file)) return [];
  const rows = readJsonl(file);
  if (!keyField) return rows;
  const keyFn = typeof keyField === "function" ? keyField : (row) => row[keyField];
  return latestBy(rows, keyFn);
}

function countFileRows(file) {
  if (!fs.existsSync(file)) return 0;
  return fs
    .readFileSync(file, "utf8")
    .split(/\r?\n/)
    .filter((line) => line.trim()).length;
}

function artifactSummary(manifest, runId, security) {
  const spaces = spacesOf(manifest);
  const types = [
    ["chunks", "chunks", "chunkId"],
    ["knowledge", "knowledge", "knowledgeId"],
    ["questions", "questions", "questionId"],
    ["cross-questions", "cross-questions", "questionId"],
    ["answers", "answers", "questionId"],
    ["thinking", "thinking", "questionId"],
    ["finalQA", "finalQA", "questionId"],
  ];
  const summary = {
    runId,
    books: (manifest.books || []).map((b) => b.bookId),
    artifacts: [],
  };
  for (const space of spaces) {
    for (const [id, artifactId, key] of types) {
      const file = artifactFile(manifest, runId, space, artifactId);
      if (!file) continue;
      if (security) security.assertAllowed(file, "artifact path");
      if (!fs.existsSync(file)) continue;
      summary.artifacts.push({
        id: `${space.id}:${id}`,
        type: id,
        artifactId,
        spaceId: space.id,
        count: readRows(file, key).length,
        file: path.basename(file),
        updatedAt: fs.statSync(file).mtime.toISOString(),
      });
    }
  }
  return summary;
}

function enrichQuestions(rows, allQuestions) {
  const map = new Map(allQuestions.map((q) => [q.questionId, q]));
  return rows.map((row) => {
    const q = map.get(row.questionId) || null;
    return { ...row, question: row.question || (q && q.question) || "", questionRecord: q };
  });
}

function filterRows(rows, query) {
  let out = rows;
  if (query.bookId) out = out.filter((r) => r.bookId === query.bookId || (Array.isArray(r.bookIds) && r.bookIds.includes(query.bookId)));
  if (query.spaceId) out = out.filter((r) => (r.canonicalSpaceId || r.spaceId || r.bookId) === query.spaceId);
  if (query.chunkId) {
    const chunkId = String(query.chunkId);
    out = out.filter((r) => [r.chunkId, r.chunkAId, r.chunkBId, r.chunkIdA, r.chunkIdB].includes(chunkId));
  }
  if (query.type) out = out.filter((r) => (r.questionType || r.type) === query.type);
  if (query.status) out = out.filter((r) => r.status === query.status);
  if (query.q) {
    const needle = String(query.q).toLowerCase();
    out = out.filter((r) =>
      ["question", "proposition", "answer", "thinking", "knowledgeId", "questionId", "chunkId"].some((key) =>
        String(r[key] || "").toLowerCase().includes(needle)
      )
    );
  }
  return out;
}

function summaryRow(artifact, row) {
  if (artifact !== "chunks") return row;
  return {
    chunkId: row.chunkId,
    bookId: row.bookId,
    canonicalSpaceId: row.canonicalSpaceId,
    _spaceId: row._spaceId,
    order: row.order,
    title: row.title || "",
    titlePath: row.titlePath || [],
    chapterPath: row.chapterPath || [],
    sectionPath: row.sectionPath || [],
    headings: row.headings || [],
    titleBasis: row.titleBasis || null,
    role: row.role || null,
    sourceRange: row.sourceRange || null,
    charLen: row.charLen ?? String(row.content || "").length,
    paragraphCount: Array.isArray(row.paragraphs) ? row.paragraphs.length : null,
    contentPreview: String(row.content || row.text || "").slice(0, 360),
  };
}

function getArtifactRows(manifest, runId, artifact, query = {}, security) {
  const spaces = spacesOf(manifest);
  const keyMap = {
    chunks: "chunkId",
    knowledge: "knowledgeId",
    questions: "questionId",
    answers: "questionId",
    thinking: "questionId",
    finalQA: "questionId",
    "cross-questions": "questionId",
    "cross-knowledge": "crossKnowledgeId",
    "pair-relations": "pairId",
    pairs: "pairId",
  };
  if (!keyMap[artifact]) throw new Error(`Unknown artifact: ${artifact}`);
  let rows = [];
  for (const space of spaces) {
    const file = artifactFile(manifest, runId, space, artifact);
    if (!file) continue;
    if (security) security.assertAllowed(file, "artifact path");
    const part = readRows(file, keyMap[artifact]).map((row) => ({
      ...row,
      bookId: row.bookId || (space.kind === "book" ? space.id : row.bookId),
      canonicalSpaceId: row.canonicalSpaceId || space.id,
      _spaceId: space.id,
    }));
    rows = rows.concat(part);
    if (artifact === "questions") {
      const crossFile = artifactFile(manifest, runId, space, "cross-questions");
      if (crossFile) {
        if (security) security.assertAllowed(crossFile, "artifact path");
        rows = rows.concat(
          readRows(crossFile, keyMap[artifact]).map((row) => ({
            ...row,
            bookId: row.bookId || (space.kind === "book" ? space.id : row.bookId),
            canonicalSpaceId: row.canonicalSpaceId || space.id,
            _spaceId: space.id,
          }))
        );
      }
    }
  }
  rows = filterRows(rows, query);
  if (artifact === "answers" || artifact === "thinking") {
    const questions = [];
    for (const space of spaces) {
      const file = artifactFile(manifest, runId, space, "questions");
      if (file && fs.existsSync(file)) questions.push(...readRows(file, "questionId"));
      const cross = artifactFile(manifest, runId, space, "cross-questions");
      if (cross && fs.existsSync(cross)) questions.push(...readRows(cross, "questionId"));
    }
    rows = enrichQuestions(rows, questions);
  }
  if (query.view === "summary") rows = rows.map((row) => summaryRow(artifact, row));
  const limit = Math.min(500, Math.max(1, Number(query.limit) || VALUE_LIMIT));
  const offset = Math.max(0, Number(query.offset) || 0);
  return { total: rows.length, limit, offset, rows: rows.slice(offset, offset + limit) };
}

function overviewFilePath(manifest, bookId, cross, security) {
  const spaces = spacesOf(manifest);
  const space = spaces.find((s) => s.id === bookId);
  if (!space) throw new Error(`Book not found in run manifest: ${bookId}`);
  const base = path.join(space.outputDir, cross ? "overview-cross-chunks.md" : "overview.md");
  if (security) security.assertAllowed(base, "overview path");
  if (!fs.existsSync(base)) throw new Error(`Overview not found: ${base}`);
  return base;
}

function getOverview(manifest, runId, bookId, cross, security) {
  const file = overviewFilePath(manifest, bookId, cross, security);
  const markdown = fs.readFileSync(file, "utf8");
  return { bookId, kind: cross ? "cross" : "normal", markdown, file };
}

function getStatistics(manifest, runId, security) {
  const spaces = spacesOf(manifest);
  const books = {};
  let cross = null;
  for (const space of spaces) {
    const file = path.join(space.outputDir, "statistics", "statistics.json");
    if (security) security.assertAllowed(file, "statistics path");
    if (!fs.existsSync(file)) continue;
    const stats = safeJson(file);
    if (space.kind === "cross") cross = stats;
    else books[space.id] = stats;
  }
  const overallFile = overallStatisticsPath(manifest.outputRoot || "", "json");
  let overall = null;
  if (manifest.outputRoot) {
    if (security) security.assertAllowed(overallFile, "overall statistics path");
    overall = fs.existsSync(overallFile) ? safeJson(overallFile) : null;
  }
  return { books, cross, overall };
}

function getChartFile(manifest, runId, bookId, name, security) {
  if (!/^[A-Za-z0-9._-]+\.svg$/i.test(name)) throw new Error("Invalid chart name.");
  const spaces = spacesOf(manifest);
  const space = spaces.find((s) => s.id === bookId);
  if (!space) throw new Error(`Book not found in run manifest: ${bookId}`);
  const file = path.join(space.outputDir, "statistics", name);
  if (security) security.assertAllowed(file, "chart path");
  if (!fs.existsSync(file)) throw new Error(`Chart not found: ${name}`);
  return file;
}

module.exports = {
  loadManifest,
  spacesOf,
  artifactSummary,
  getArtifactRows,
  getOverview,
  getStatistics,
  getChartFile,
  overviewFilePath,
};

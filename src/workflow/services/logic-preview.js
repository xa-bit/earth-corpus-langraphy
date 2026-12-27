"use strict";

const fs = require("fs");
const path = require("path");
const { readJson, readJsonl } = require("./store");
const { listLocalBooks, listRunRecords } = require("./local-preview");

function artifactFile(outputDir, stepDirName, runId, filename) {
  return path.join(outputDir, stepDirName, runId, filename);
}

function readJsonlIfExists(file) {
  return fs.existsSync(file) ? readJsonl(file) : [];
}

function defaultOutputDir(book, root) {
  const base = book.bookDir || (book.inputPath ? path.dirname(book.inputPath) : path.join(root, book.bookId));
  return path.join(path.resolve(base), "earth corpus graphy");
}

function safeOutputDir(candidate, fallback, root) {
  const resolvedRoot = path.resolve(root);
  const resolved = path.resolve(String(candidate || fallback));
  if (resolved !== resolvedRoot && !resolved.startsWith(resolvedRoot + path.sep)) {
    throw new Error(`Book output directory is outside outputRoot: ${resolved}`);
  }
  return resolved;
}

function publicChapter(chapter) {
  const mergedRole = String(
    chapter.role ||
    (chapter.purpose && chapter.contribution ? `${chapter.purpose}；${chapter.contribution}` : chapter.purpose || chapter.contribution || "")
  ).trim();
  const sectionLogic = Array.isArray(chapter.sectionLogic)
    ? chapter.sectionLogic.map((s) => (typeof s === "string" ? { section: "", logic: s } : { section: String(s.section || ""), logic: String(s.logic || "") })).filter((s) => s.logic)
    : [];
  return {
    chapter: String(chapter.chapter || ""),
    role: mergedRole,
    sectionLogic,
    chunkCount: Array.isArray(chapter.chunkIds) ? chapter.chunkIds.length : 0,
  };
}

function runSummaryForBook(run, manifestBook, root) {
  const outputDir = safeOutputDir(manifestBook.outputDir, defaultOutputDir(manifestBook, root), root);
  const frameworkFile = artifactFile(outputDir, "step 03-titles", run.runId, "book-framework.jsonl");
  const frameworkRows = readJsonlIfExists(frameworkFile);
  const accepted = frameworkRows.filter((row) => row.status === "accepted");
  const latest = accepted.at(-1) || null;
  return {
    runId: run.runId,
    status: run.status,
    updatedAt: run.updatedAt,
    hasFramework: Boolean(latest) || fs.existsSync(artifactFile(outputDir, "step 03-titles", run.runId, "book-framework.json")),
    chapterCount: Array.isArray(latest?.chapterFramework) ? latest.chapterFramework.length : 0,
    chaptersWithRole: Array.isArray(latest?.chapterFramework) ? latest.chapterFramework.filter((c) => c.role || c.purpose).length : 0,
  };
}

/**
 * Book-level pre-understanding preview: book purpose, global logic steps and
 * per-chapter merged role + section logic. Chunk-level narrative logic lives in
 * Local Stage Preview (`getLocalPreview`), not here.
 */
function getLogicFirstPreview({ outputRoot, bookId = "", runId = "" } = {}) {
  const root = path.resolve(String(outputRoot || ""));
  const runs = listRunRecords(root);
  const localBooks = listLocalBooks(root);
  const booksById = new Map();
  const registerBook = (book) => {
    const id = String(book.bookId || "");
    if (!id) return;
    if (!booksById.has(id)) booksById.set(id, { bookId: id, inputPath: book.inputPath || "", bookDir: book.bookDir || "" });
    const entry = booksById.get(id);
    if (!entry.inputPath && book.inputPath) entry.inputPath = book.inputPath;
    if (!entry.bookDir && book.bookDir) entry.bookDir = book.bookDir;
  };
  for (const book of localBooks) registerBook(book);
  for (const run of runs) {
    for (const book of run.manifest.books || []) registerBook(book);
  }

  const bookSummaries = [];
  for (const book of booksById.values()) {
    const options = [];
    for (const run of runs) {
      const manifestBook = (run.manifest.books || []).find((item) => String(item.bookId) === String(book.bookId));
      if (!manifestBook) continue;
      try {
        options.push(runSummaryForBook(run, { ...book, ...manifestBook }, root));
      } catch {
        // Skip manifests pointing outside outputRoot instead of breaking other books.
      }
    }
    options.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
    const preferred = options.find((item) => item.hasFramework) || options[0] || null;
    bookSummaries.push({ bookId: book.bookId, runs: options, latestRunId: preferred ? preferred.runId : null });
  }
  bookSummaries.sort((a, b) => {
    const aDate = a.runs.find((item) => item.runId === a.latestRunId)?.updatedAt || "";
    const bDate = b.runs.find((item) => item.runId === b.latestRunId)?.updatedAt || "";
    return String(bDate).localeCompare(String(aDate)) || a.bookId.localeCompare(b.bookId);
  });

  const chosen = (bookId && bookSummaries.find((item) => item.bookId === String(bookId))) || bookSummaries[0] || null;
  if (!chosen) return { outputRoot: root, books: [], book: null };

  const selectedRunOption =
    (runId && chosen.runs.find((item) => item.runId === String(runId))) ||
    (chosen.latestRunId && chosen.runs.find((item) => item.runId === chosen.latestRunId)) ||
    chosen.runs[0] ||
    null;
  const selectedRunId = selectedRunOption ? selectedRunOption.runId : "";
  const selectedRunRecord = selectedRunId ? runs.find((item) => item.runId === selectedRunId) : null;
  const manifestBook = selectedRunRecord
    ? (selectedRunRecord.manifest.books || []).find((item) => String(item.bookId) === String(chosen.bookId))
    : null;
  const fallbackDir = defaultOutputDir({ ...chosen, inputPath: manifestBook?.inputPath, bookDir: manifestBook?.bookDir }, root);
  const outputDir = selectedRunRecord
    ? safeOutputDir(manifestBook?.outputDir, fallbackDir, root)
    : fallbackDir;

  const frameworkFile = selectedRunId ? artifactFile(outputDir, "step 03-titles", selectedRunId, "book-framework.jsonl") : "";
  const acceptedRows = frameworkFile ? readJsonlIfExists(frameworkFile).filter((row) => row.status === "accepted") : [];
  const fallbackJson = selectedRunId ? artifactFile(outputDir, "step 03-titles", selectedRunId, "book-framework.json") : "";
  const raw = acceptedRows.at(-1) || (fallbackJson && fs.existsSync(fallbackJson) ? readJson(fallbackJson, null) : null);
  const framework = raw
    ? {
        schemaVersion: raw.schemaVersion || "",
        evidenceMode: raw.evidenceMode || "",
        bookPurpose: raw.bookPurpose || "",
        readerCapability: raw.readerCapability || "",
        globalLogic: Array.isArray(raw.globalLogic) ? raw.globalLogic : [],
        chapterFramework: (raw.chapterFramework || []).map(publicChapter),
        roleCount: Array.isArray(raw.chunkRoles) ? raw.chunkRoles.length : 0,
      }
    : null;

  return {
    outputRoot: root,
    books: bookSummaries,
    book: {
      bookId: chosen.bookId,
      outputDir,
      runId: selectedRunId || null,
      runStatus: selectedRunOption?.status || null,
      runs: chosen.runs,
      framework,
    },
  };
}

module.exports = { getLogicFirstPreview };

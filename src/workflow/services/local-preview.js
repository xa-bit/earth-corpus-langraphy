"use strict";

const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, latestBy } = require("./store");
const artifacts = require("../stages/artifacts");
const { expandInputSpec } = require("../config");
const { STEP_DEFS } = require("../paths");
const { runDir: workspaceRunDir, runsDir } = require("../workspace");

function readLocalJson(file, fallback = null) {
  return readJson(file, fallback);
}

function listLocalBooks(outputRoot) {
  let files = [];
  try {
    files = expandInputSpec([outputRoot]);
  } catch {
    files = [];
  }
  const seen = new Set();
  const books = [];
  for (const inputPath of files) {
    const bookId = path.basename(inputPath).replace(/\.md$/i, "");
    if (seen.has(bookId)) continue;
    seen.add(bookId);
    books.push({ bookId, inputPath, bookDir: path.dirname(inputPath) });
  }
  return books;
}

function listRunRecords(outputRoot) {
  const dir = runsDir(outputRoot);
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const runDir = path.join(dir, entry.name);
    const manifest = readLocalJson(path.join(runDir, "manifest.json"));
    if (!manifest) continue;
    const state = readLocalJson(path.join(runDir, "run-state.json"), {});
    out.push({
      runId: entry.name,
      runDir,
      manifest,
      status: state.status || "unknown",
      updatedAt: state.updatedAt || manifest.createdAt || "",
    });
  }
  return out.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
}

function chunksFromStep(space, runId, step, file) {
  const p = path.join(space.outputDir, `step ${String(step).padStart(2, "0")}-${step === 1 ? "clean" : step === 2 ? "chunking" : "titles"}`, runId, file);
  if (!fs.existsSync(p)) return [];
  return readJsonl(p);
}

function taskFor(tasks, type, chunkId) {
  return tasks.find((t) => t.type === type && String(t.payload?.chunkId || "") === String(chunkId)) || null;
}

function acceptedRowsForChunk({ tasks, type, chunkId, rows, key, chunkField = "chunkId" }) {
  const task = taskFor(tasks, type, chunkId);
  if (!task || task.status !== "succeeded") return [];
  const accepted = task.result && task.result.acceptedIds;
  if (Array.isArray(accepted)) {
    const ids = new Set(accepted.map(String));
    return rows.filter((row) => ids.has(String(row[key])));
  }
  // Older run ledger entries predate acceptedIds; retain a safe fallback.
  return rows.filter((row) => String(row[chunkField] || "") === String(chunkId));
}

function involvesChunk(row, chunkId) {
  if (!row || !chunkId) return false;
  return [row.chunkId, row.chunkAId, row.chunkBId, row.chunkIdA, row.chunkIdB]
    .filter(Boolean)
    .some((value) => String(value) === String(chunkId));
}

function cleanInfo(space, runId) {
  const clean = readLocalJson(path.join(space.outputDir, "step 01-clean", runId, "clean.json"));
  if (!clean || !clean.cleanedPath || !fs.existsSync(clean.cleanedPath)) {
    return { available: false, previewFile: null, excerpt: "", chars: 0, validationOk: null };
  }
  const stem = path.basename(clean.inputPath || space.inputPath || "").replace(/\.md$/i, "");
  const previewFile = path.join(path.dirname(clean.cleanedPath), `${stem}-preview.html`);
  let excerpt = "";
  try {
    excerpt = fs.readFileSync(clean.cleanedPath, "utf8").slice(0, 12000);
  } catch {
    excerpt = "";
  }
  return {
    available: true,
    previewFile: fs.existsSync(previewFile) ? previewFile : null,
    excerpt,
    chars: fs.statSync(clean.cleanedPath).size,
    validationOk: clean.validation ? clean.validation.ok !== false : null,
    cleanedPath: clean.cleanedPath,
  };
}

function buildStageDefs({ clean, rawChunks, chunks, knowledge, questions, classifications, cross, answers, thinking, validations, finalQA, stats }) {
  const crossCount = Object.values(cross || {}).reduce((n, rows) => n + (Array.isArray(rows) ? rows.length : 0), 0);
  const make = (step, status, count, extra = {}) => {
    const def = STEP_DEFS.find((d) => d.step === step);
    return { step, key: def.key, name: def.name, status, count, ...extra };
  };
  return [
    make(1, clean.available ? "ready" : "pending", clean.available ? 1 : 0),
    make(2, rawChunks.length ? "ready" : "pending", rawChunks.length),
    make(3, chunks.length ? "ready" : "pending", chunks.length),
    make(4, knowledge.length + questions.length ? "ready" : "pending", knowledge.length + questions.length, {
      knowledge: knowledge.length,
      questions: questions.length,
    }),
    make(5, crossCount ? "ready" : "pending", crossCount),
    make(6, classifications.length ? "ready" : "pending", classifications.length),
    make(7, answers.length ? "ready" : "pending", answers.length),
    make(8, thinking.length ? "ready" : "pending", thinking.length),
    make(9, validations.length ? "ready" : "pending", validations.length),
    make(10, finalQA.length ? "ready" : "pending", finalQA.length),
  ];
}

function publicClean(clean) {
  if (!clean) return clean;
  return { ...clean, cleanedPath: undefined };
}

function getLocalPreview({ outputRoot, bookId = "", runId: requestedRunId = "", chunkId = "" } = {}) {
  const root = path.resolve(String(outputRoot || ""));
  const booksRaw = listLocalBooks(root);
  const runs = listRunRecords(root);
  const knownBooks = new Set(booksRaw.map((b) => String(b.bookId)));
  for (const run of runs) {
    for (const b of run.manifest.books || []) {
      if (!b || knownBooks.has(String(b.bookId))) continue;
      const bookId = String(b.bookId);
      knownBooks.add(bookId);
      booksRaw.push({
        bookId,
        inputPath: b.inputPath,
        bookDir: b.bookDir || path.dirname(String(b.inputPath || "")),
      });
    }
  }
  const runsForBook = (id) => runs.filter((candidate) =>
    (candidate.manifest.books || []).some((b) => String(b.bookId) === String(id))
  );
  const books = booksRaw.map((book) => {
    const bookRuns = runsForBook(book.bookId);
    const run = bookRuns[0] || null;
    return {
      bookId: book.bookId,
      inputPath: book.inputPath,
      bookDir: book.bookDir,
      runId: run ? run.runId : null,
      runStatus: run ? run.status : null,
      updatedAt: run ? run.updatedAt : null,
      runs: bookRuns.map((r) => ({ runId: r.runId, status: r.status, updatedAt: r.updatedAt })),
    };
  });
  // Recently used books first; this makes the newly-run GFD book the default.
  books.sort((a, b) => {
    const t = String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
    return t || a.bookId.localeCompare(b.bookId);
  });
  const chosenBook = bookId ? books.find((b) => String(b.bookId) === String(bookId)) : books[0];
  if (!chosenBook) {
    return { outputRoot: root, books, book: null, chunk: null, stages: [] };
  }
  const bookRuns = runsForBook(chosenBook.bookId);
  const run = (requestedRunId && bookRuns.find((candidate) => String(candidate.runId) === String(requestedRunId))) || bookRuns[0] || null;
  const manifestBook = run ? (run.manifest.books || []).find((b) => String(b.bookId) === String(chosenBook.bookId)) : null;
  const outputDir = manifestBook
    ? manifestBook.outputDir
    : path.join(path.dirname(chosenBook.inputPath), "earth corpus graphy");
  const space = {
    id: chosenBook.bookId,
    bookId: chosenBook.bookId,
    kind: "book",
    inputPath: chosenBook.inputPath,
    bookDir: chosenBook.bookDir,
    outputDir,
  };
  if (!run) {
    return {
      outputRoot: root,
      books,
      book: {
        bookId: chosenBook.bookId,
        inputPath: chosenBook.inputPath,
        outputDir,
        runId: null,
        runStatus: null,
        updatedAt: null,
        runs: [],
        clean: publicClean({ available: false, previewFile: null, excerpt: "", chars: 0, validationOk: null }),
        chunks: [],
        stats: null,
      },
      chunk: null,
      stages: buildStageDefs({
        clean: { available: false },
        rawChunks: [],
        chunks: [],
        knowledge: [],
        questions: [],
        classifications: [],
        cross: {},
        answers: [],
        thinking: [],
        validations: [],
        finalQA: [],
        stats: null,
      }),
    };
  }

  const runId = run.runId;
  const rawChunks = chunksFromStep(space, runId, 2, "chunks-raw.jsonl");
  const titledChunks = artifacts.readChunks(space, runId);
  const chunksAll = titledChunks.length ? titledChunks : rawChunks;
  const tasksFile = path.join(workspaceRunDir(root, runId), "tasks.json");
  const tasks = (readLocalJson(tasksFile, { tasks: [] }).tasks || []).slice();
  const allKnowledge = artifacts.readKnowledge(space, runId);
  const allQuestions = artifacts.readQuestions(space, runId);
  const allAnswers = artifacts.readAnswers(space, runId);
  const allThinking = artifacts.readThinking(space, runId);
  const allValidations = artifacts.readMerged(space, runId, "thinkingValidation", "questionId");
  const allFinalQA = artifacts.readFinalQA(space, runId);
  const allPairs = artifacts.readPairs(space, runId);
  const allScreens = artifacts.readPairScreens(space, runId);
  const allRelations = artifacts.readPairRelations(space, runId);
  const allCrossKnowledge = artifacts.readCrossKnowledge(space, runId);
  const allCrossQuestions = artifacts.readMerged(space, runId, "crossQuestion", "questionId");

  const knowledgeByChunk = new Map();
  for (const row of allKnowledge) {
    const key = String(row.chunkId || "");
    if (!knowledgeByChunk.has(key)) knowledgeByChunk.set(key, []);
    knowledgeByChunk.get(key).push(row);
  }
  const questionsByChunk = new Map();
  for (const row of allQuestions) {
    const key = String(row.chunkId || "");
    if (!questionsByChunk.has(key)) questionsByChunk.set(key, []);
    questionsByChunk.get(key).push(row);
  }
  const allChunkLogic = artifacts.readChunkLogic(space, runId);
  const logicByChunk = new Map(allChunkLogic.map((row) => [String(row.chunkId), row]));
  const sectionLogicRows = readJsonl(path.join(outputDir, "step 04-knowledge-questions", runId, "section-logic.jsonl"));
  const sectionQuestionRows = readJsonl(path.join(outputDir, "step 04-knowledge-questions", runId, "section-questions.jsonl"));
  const sectionLogicByChunk = new Map(sectionLogicRows.map((row) => [String(row.chunkId), row]));
  const sectionQuestionsByChunk = new Map();
  for (const row of sectionQuestionRows) {
    const key = String(row.chunkId);
    if (!sectionQuestionsByChunk.has(key)) sectionQuestionsByChunk.set(key, []);
    sectionQuestionsByChunk.get(key).push(row);
  }
  const knowledgeForChunk = (cid) =>
    acceptedRowsForChunk({ tasks, type: "knowledgeChunk", chunkId: cid, rows: knowledgeByChunk.get(String(cid)) || [], key: "knowledgeId" });
  // Logic-first runs create questions from questionFamilyChunk rather than the
  // legacy questionChunk task, so task-acceptedIds filtering must not hide them.
  const questionsForChunk = (cid) => {
    const rows = questionsByChunk.get(String(cid)) || [];
    if (logicByChunk.has(String(cid))) {
      return rows.filter((row) => row.questionType !== "cross" && ["accepted", "completed"].includes(row.status));
    }
    return acceptedRowsForChunk({ tasks, type: "questionChunk", chunkId: cid, rows, key: "questionId" });
  };
  const innerDir = path.join(outputDir, "previews", "inner-segments", runId);
  const chunks = chunksAll.map((chunk) => {
    let innerSegmentCount = 0;
    try {
      const innerFile = path.join(innerDir, `${String(chunk.chunkId).replace(/[\\/:*?"<>|\s]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 160) || "unknown"}.json`);
      if (fs.existsSync(innerFile)) {
        const inner = JSON.parse(fs.readFileSync(innerFile, "utf8"));
        innerSegmentCount = Array.isArray(inner.segments) ? inner.segments.length : 0;
      }
    } catch { /* optional experiment artifact */ }
    return {
    chunkId: chunk.chunkId,
    order: chunk.order,
    title: chunk.title || "",
    charLen: chunk.charLen || (chunk.content || "").length,
    titlePath: chunk.titlePath || [],
    knowledgeCount: knowledgeForChunk(chunk.chunkId).length,
    questionCount: questionsForChunk(chunk.chunkId).length + (sectionQuestionsByChunk.get(String(chunk.chunkId)) || []).length,
    hasChunkLogic: logicByChunk.has(String(chunk.chunkId)),
    hasSectionLogic: sectionLogicByChunk.has(String(chunk.chunkId)),
    sectionQuestionCount: (sectionQuestionsByChunk.get(String(chunk.chunkId)) || []).length,
    processable: chunk.processable !== false,
    previewOnly: chunk.previewOnly === true,
    skipReasons: Array.isArray(chunk.skipReasons) ? chunk.skipReasons : [],
    skipMembersCount: Array.isArray(chunk.skipMembers) ? chunk.skipMembers.length : 0,
    innerSegmentCount,
    };
  });

  // On first open, land on a chunk that already has node results instead of
  // the first (often empty) chunk. A remembered client selection still wins.
  const focusChunkId = String(run?.manifest?.focusChunkId || run?.manifest?.innerSegmentationExperiment?.chunkId || "");
  const preferredChunk = (focusChunkId && chunks.find((chunk) => String(chunk.chunkId) === focusChunkId))
    || chunks.find((chunk) => chunk.knowledgeCount || chunk.hasChunkLogic)
    || chunks[0] || null;
  let selectedChunkId = chunkId ? String(chunkId) : preferredChunk?.chunkId || "";
  if (/^\d+$/.test(selectedChunkId)) selectedChunkId = `${chosenBook.bookId}::c${selectedChunkId}`;
  const selectedChunkRow = chunksAll.find((c) => String(c.chunkId) === selectedChunkId)
    || (preferredChunk ? chunksAll.find((c) => String(c.chunkId) === String(preferredChunk.chunkId)) : null)
    || null;
  const cid = selectedChunkRow ? selectedChunkRow.chunkId : "";
  const knowledge = cid ? knowledgeForChunk(cid) : [];
  const questions = cid ? questionsForChunk(cid) : [];
  const questionIds = new Set(questions.map((q) => String(q.questionId)));
  const answers = allAnswers.filter((a) => questionIds.has(String(a.questionId)));
  const thinking = allThinking.filter((t) => questionIds.has(String(t.questionId)));
  const validations = allValidations.filter((v) => questionIds.has(String(v.questionId)));
  const finalQA = allFinalQA.filter((f) => questionIds.has(String(f.questionId)));
  const classifications = questions.filter((q) => q.classification || q.classificationStatus === "completed");
  const cross = cid
    ? {
        pairs: allPairs.filter((r) => involvesChunk(r, cid)),
        pairScreens: allScreens.filter((r) => involvesChunk(r, cid)),
        pairRelations: allRelations.filter((r) => involvesChunk(r, cid)),
        crossKnowledge: allCrossKnowledge.filter((r) => involvesChunk(r, cid)),
        crossQuestions: allCrossQuestions.filter((r) => involvesChunk(r, cid)),
      }
    : { pairs: [], pairScreens: [], pairRelations: [], crossKnowledge: [], crossQuestions: [] };
  const statsFile = path.join(outputDir, "statistics", "statistics.json");
  const stats = readLocalJson(statsFile, null);
  const clean = cleanInfo(space, runId);

  const selectedLogic = selectedChunkRow ? logicByChunk.get(String(selectedChunkRow.chunkId)) || null : null;
  const narrativeLogic = selectedLogic
    ? {
        logicId: selectedLogic.logicId,
        chunkId: selectedLogic.chunkId,
        chunkTitle: selectedLogic.chunkTitle || selectedChunkRow.title,
        chapter: selectedLogic.chapter || "",
        chapterRole: selectedLogic.chapterRole || "",
        assignedChunkRole: selectedLogic.assignedChunkRole || null,
        mainTheme: selectedLogic.mainTheme || "",
        chunkRoleConfirmed: selectedLogic.chunkRoleConfirmed || selectedLogic.actualChunkTask || "",
        narrativeChain: Array.isArray(selectedLogic.narrativeChain) ? selectedLogic.narrativeChain : [],
        narrativeFeatures: Array.isArray(selectedLogic.narrativeFeatures) ? selectedLogic.narrativeFeatures : [],
        segmentation: selectedLogic.segmentation || null,
        segmentMap: (selectedLogic.segmentMap || []).map((seg) => {
          const ids = new Set(seg.paragraphIds || (seg.startParagraphId ? [seg.startParagraphId] : []));
          const textBody = (selectedChunkRow.paragraphs || [])
            .filter((p) => ids.has(p.paragraphId))
            .sort((a, b) => Number(a.order) - Number(b.order))
            .map((p) => p.text || "")
            .join("\n\n");
          return { ...seg, text: textBody };
        }),
        raw: selectedLogic,
      }
    : null;

  const sectionLogic = selectedChunkRow ? sectionLogicByChunk.get(String(selectedChunkRow.chunkId)) || null : null;
  const sectionQuestions = selectedChunkRow ? sectionQuestionsByChunk.get(String(selectedChunkRow.chunkId)) || [] : [];
  const chunk = selectedChunkRow
    ? {
        ...selectedChunkRow,
        narrativeLogic,
        sectionLogic,
        sectionQuestions,
        knowledge,
        questions,
        classifications,
        answers,
        thinking,
        validations,
        finalQA,
        cross,
      }
    : null;

  return {
    outputRoot: root,
    books,
    book: {
      bookId: chosenBook.bookId,
      inputPath: chosenBook.inputPath,
      outputDir,
      runId,
      runStatus: run.status,
      updatedAt: run.updatedAt,
      runs: chosenBook.runs || [],
      clean: publicClean(clean),
      rawChunkCount: rawChunks.length,
      chunks,
      stats,
    },
    chunk,
    stages: buildStageDefs({
      clean,
      rawChunks,
      chunks: chunksAll,
      knowledge,
      questions,
      classifications,
      cross,
      answers,
      thinking,
      validations,
      finalQA,
      stats,
    }),
  };
}

function getCleanPreviewFile({ outputRoot, bookId }) {
  const root = path.resolve(String(outputRoot || ""));
  const runs = listRunRecords(root);
  const run = runs.find((candidate) =>
    (candidate.manifest.books || []).some((b) => String(b.bookId) === String(bookId))
  );
  if (!run) return null;
  const book = (run.manifest.books || []).find((b) => String(b.bookId) === String(bookId));
  if (!book) return null;
  const clean = readLocalJson(path.join(book.outputDir, "step 01-clean", run.runId, "clean.json"));
  if (!clean || !clean.cleanedPath) return null;
  const stem = path.basename(clean.inputPath || book.inputPath || "").replace(/\.md$/i, "");
  const file = path.join(path.dirname(clean.cleanedPath), `${stem}-preview.html`);
  return fs.existsSync(file) ? file : null;
}

module.exports = { getLocalPreview, getCleanPreviewFile, listLocalBooks, listRunRecords };

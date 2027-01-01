"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const artifacts = require("../stages/artifacts");
const { sourceTextForQuestion } = require("../stages/qa");
const { listLocalBooks, listRunRecords } = require("./local-preview");
const { getRawModel, getDefaultModel, getRawModels } = require("./config-store");
const { createPromptService } = require("./prompts");
const { loadPromptOverrides } = require("./prompt-registry");
const { chatCompletion } = require("../../core/answers/server/llm.js");

const KINDS = ["qa", "counterexample", "trueFalse", "singleChoice", "multiChoice"];
const OBJECTIVE = new Set(["trueFalse", "singleChoice", "multiChoice"]);
const active = new Map();

// Wrong-answer review board renders question / correct answer / model answer
// server-side with the same Markdown + KaTeX→MathML pipeline as artifact pages.
let evalRichRenderer = null;
function renderEvalRich(value) {
  const src = text(value);
  if (!src) return "";
  try {
    if (!evalRichRenderer) evalRichRenderer = require("../../web/server/markdown").renderMarkdownWithMath;
    return evalRichRenderer(src);
  } catch {
    return "";
  }
}

// Remove the options block that generated question texts append after the stem
// (new Chapter 15 rows and legacy rows both embed options in `question`).
function evalQuestionStem(question, options) {
  const src = String(question || "");
  const opts = Array.isArray(options) ? options : [];
  if (!src || !opts.length) return src;
  const firstText = text(opts[0] && opts[0].text);
  if (!firstText) return src;
  const idx = src.lastIndexOf(firstText);
  if (idx <= 0) return src;
  let cut = idx;
  const before = src.slice(0, cut);
  const marker = before.match(/\n\s*[A-E][.)]\s*$/);
  if (marker) cut = before.length - marker[0].length;
  return src.slice(0, cut).replace(/\s+$/, "");
}

// Derive the correct option letters from a reference answer string. Handles
// legacy ("Correct option: B", "Correct options: A, B, C") and Chapter 15
// ("Answer: B. …", "Answer: A, C. …") formats.
function evalCorrectOptionLabels(kind, referenceAnswer) {
  if (kind !== "singleChoice" && kind !== "multiChoice") return [];
  const s = text(referenceAnswer);
  const m = s.match(/\b(?:Correct options?|Answer)\s*[:：-]?\s*([A-E](?:\s*(?:,|，|、|\/|and|&)\s*[A-E])*)/i);
  if (!m) return [];
  return [...new Set((m[1].toUpperCase().match(/[A-E]/g) || []))].sort();
}

function text(value) {
  return String(value == null ? "" : value).trim();
}
function readJson(file, fallback = null) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; }
}
function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line));
}
function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(value, null, 2) + "\n", "utf8");
  fs.renameSync(temp, file);
}
function appendJsonl(file, row) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, JSON.stringify(row) + "\n", "utf8");
}
function bookSpace(outputRoot, bookId) {
  const book = listLocalBooks(outputRoot).find((row) => row.bookId === bookId);
  if (!book) throw new Error(`Book not found under outputRoot: ${bookId}`);
  return { id: book.bookId, bookId: book.bookId, inputPath: book.inputPath, outputDir: path.join(book.bookDir, "earth corpus graphy") };
}
function normalizeChunkId(value, bookId) {
  const raw = text(value);
  if (!raw) return "";
  return /^\d+$/.test(raw) ? `${bookId}::c${Number(raw)}` : raw;
}
function availableRuns(outputRoot, bookId) {
  return listRunRecords(outputRoot)
    .filter((run) => !bookId || (run.manifest.books || []).some((book) => book.bookId === bookId))
    .map((run) => ({ runId: run.runId, status: run.status, updatedAt: run.updatedAt }));
}

function collectEvaluationQuestions({
  outputRoot,
  bookId,
  runId,
  chunkIds = [],
  kinds = KINDS,
  questionIds = [],
  limit = 0,
  segmentOnly = true,
} = {}) {
  const root = path.resolve(text(outputRoot));
  if (!bookId) {
    const books = listLocalBooks(root).map((book) => ({ ...book, runs: availableRuns(root, book.bookId) }));
    return { outputRoot: root, books, bookId: "", runId: "", questions: [], total: 0, missingAnswers: 0 };
  }
  const space = bookSpace(root, bookId);
  const runs = availableRuns(root, bookId);
  const selectedRun = text(runId) || runs[0]?.runId || "";
  if (!selectedRun) throw new Error(`No runs found for ${bookId}`);
  const wantedKinds = new Set((Array.isArray(kinds) && kinds.length ? kinds : KINDS).map(text).filter(Boolean));
  const wantedQuestions = new Set((Array.isArray(questionIds) ? questionIds : []).map(text).filter(Boolean));
  const wantedChunks = new Set((Array.isArray(chunkIds) ? chunkIds : String(chunkIds || "").split(","))
    .map((id) => normalizeChunkId(id, bookId)).filter(Boolean));
  const answerMap = new Map(artifacts.readAnswers(space, selectedRun).filter((row) => row.status === "accepted").map((row) => [row.questionId, row]));
  let missingAnswers = 0;
  let questions = artifacts.readQuestions(space, selectedRun)
    .filter((question) => ["accepted", "completed"].includes(question.status))
    .filter((question) => !segmentOnly || question.generationType === "segment_assessment")
    .filter((question) => KINDS.includes(question.assessmentKind))
    .filter((question) => !wantedKinds.size || wantedKinds.has(question.assessmentKind))
    .filter((question) => !wantedChunks.size || wantedChunks.has(question.chunkId))
    .filter((question) => !wantedQuestions.size || wantedQuestions.has(question.questionId))
    .sort((a, b) => Number(a.chunkIndex || 0) - Number(b.chunkIndex || 0) || String(a.questionId).localeCompare(String(b.questionId)));
  const complete = [];
  for (const question of questions) {
    const reference = answerMap.get(question.questionId);
    if (!reference || !text(reference.answer)) { missingAnswers++; continue; }
    complete.push({ question, reference });
  }
  questions = Number(limit) > 0 ? complete.slice(0, Number(limit)) : complete;
  return {
    outputRoot: root,
    bookId,
    runId: selectedRun,
    runs,
    books: listLocalBooks(root).map((book) => ({ ...book, runs: availableRuns(root, book.bookId) })),
    total: questions.length,
    missingAnswers,
    questions: questions.map(({ question, reference }) => ({
      questionId: question.questionId,
      chunkId: question.chunkId,
      chunkOrder: question.chunkIndex,
      chunkTitle: question.chunkTitle || "",
      segmentId: question.segmentId || "",
      kind: question.assessmentKind,
      question: question.question,
      options: question.assessmentMeta?.options || [],
      referenceAnswer: reference.answer,
      sectionKey: question.sectionKey || "",
      sectionTitle: question.sectionTitle || "",
      notation: question.notation || "",
    })),
    _complete: questions,
  };
}

function answerPrompt(question, answerMode) {
  const directives = {
    qa: "Give a concise but complete scientific answer with the decisive derivation, conditions and conclusion.",
    // Counterexamples must be answered under exactly the same contract as normal QA.
    // Only the judge receives the hidden annotation; revealing it here would bias scores.
    counterexample: "Give a concise but complete scientific answer with the decisive derivation, conditions and conclusion.",
    trueFalse: "Reply with exactly one word: 'True' or 'False'. Do not explain or justify your answer.",
    singleChoice: "Start with exactly 'Answer: X' using one option letter. Do not explain or justify your answer.",
    multiChoice: "Start with exactly 'Answer: A, C' style option letters (all and only the correct options). Do not explain or justify your answer.",
  }[question.assessmentKind] || "Answer the question precisely.";
  const source = answerMode === "source" ? `\n\n# Source context\n${sourceTextForQuestion(question)}` : "";
  return `${directives}\n\n# Question\n${question.question}${source}`;
}

function parseObjectiveKey(kind, answer) {
  const value = text(answer);
  if (kind === "trueFalse") {
    const match = value.match(/^\s*(?:answer\s*[:\-]\s*)?(true|false|正确|错误|对|错)(?=\s|[.。!！:：]|$)/i);
    if (!match) return null;
    return /^(true|正确|对)$/i.test(match[1]);
  }
  const labelled = value.match(/(?:answer|correct(?:\s+options?)?|答案|选项)\s*[:\-]?\s*([A-E](?:\s*(?:,|、|\/|and)\s*[A-E])*)/i);
  const initial = value.match(/^\s*([A-E](?:\s*(?:,|、|\/)\s*[A-E])*)(?:\s|[.):\-]|$)/);
  const raw = labelled?.[1] || initial?.[1];
  if (!raw) return null;
  const keys = [...new Set(raw.toUpperCase().match(/[A-E]/g) || [])].sort();
  if (kind === "singleChoice") return keys.length === 1 ? keys[0] : null;
  return keys.length ? keys : null;
}
function expectedObjectiveKey(question) {
  const meta = question.assessmentMeta || {};
  if (question.assessmentKind === "trueFalse") return typeof meta.expectedAnswer === "boolean" ? meta.expectedAnswer : null;
  if (question.assessmentKind === "singleChoice") return text(meta.correctOption).toUpperCase() || null;
  if (question.assessmentKind === "multiChoice") return (meta.correctOptions || []).map((key) => text(key).toUpperCase()).sort();
  return null;
}
function keysEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}
function normalizeWrongReasonText(raw, prompts) {
  let value = text(raw);
  if (!value) return "";
  try {
    const obj = prompts.extractJson(value);
    if (obj && typeof obj === "object" && !Array.isArray(obj)) {
      const picked = text(obj.reason || obj.summary || obj.wrong_reason || obj.explanation || "");
      if (picked) value = picked;
    }
  } catch { /* plain-text fallback */ }
  value = value.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").replace(/^["']|["']$/g, "").replace(/\s+/g, " ").trim();
  if (value.startsWith("{") && value.endsWith("}")) {
    try { const obj = JSON.parse(value); value = text(obj.reason || obj.summary || obj.wrong_reason || obj.explanation || value); } catch { /* keep */ }
  }
  return value.slice(0, 700);
}

function normalizeJudge(raw) {
  const score = Number(raw.score);
  if (![0, 0.5, 1].includes(score)) throw new Error(`evaluation judge returned invalid score: ${raw.score}`);
  return {
    score,
    verdict: score === 1 ? "correct" : score === 0.5 ? "partial" : "wrong",
    reason: text(raw.reason) || "No judge reason supplied.",
    detectedPremise: typeof raw.detected_premise === "boolean" ? raw.detected_premise : null,
    gradingMethod: "llm-judge",
  };
}

async function evaluateOne({ question, reference, modelKey, modelCfg, judgeKey, judgeCfg, temperature, answerMode, judgeTemperature = 0, answerMaxTokens = 4096, prompts }) {
  const started = Date.now();
  let answerUsage = null;
  let modelAnswer = "";
  try {
    modelAnswer = await chatCompletion(
      { ...modelCfg, temperature, maxTokens: answerMaxTokens },
      answerPrompt(question, answerMode),
      { timeoutMs: Number(modelCfg.timeoutMs) || 600000, retries: 1, onUsage: (usage) => { answerUsage = usage; } }
    );
  } catch (error) {
    return {
      modelKey,
      modelId: modelCfg.modelId || modelCfg.modelName,
      questionId: question.questionId,
      chunkId: question.chunkId,
      chunkOrder: question.chunkIndex,
      chunkTitle: question.chunkTitle || "",
      segmentId: question.segmentId || "",
      kind: question.assessmentKind,
      question: question.question,
      referenceAnswer: reference.answer,
      modelAnswer: "",
      score: 0,
      verdict: "wrong",
      reason: `作答连接／生成失败：${error.message}`,
      detectedPremise: null,
      gradingMethod: "not-run",
      errorStage: "answer",
      error: error.message,
      latencyMs: Date.now() - started,
      answerUsage,
      judgeUsage: null,
      createdAt: new Date().toISOString(),
    };
  }

  let grade = null;
  let judgeUsage = null;
  let gradingError = null;
  const expected = expectedObjectiveKey(question);
  const actual = OBJECTIVE.has(question.assessmentKind) ? parseObjectiveKey(question.assessmentKind, modelAnswer) : null;
  if (OBJECTIVE.has(question.assessmentKind) && expected != null && actual != null) {
    const correct = keysEqual(actual, expected);
    grade = {
      score: correct ? 1 : 0,
      verdict: correct ? "correct" : "wrong",
      reason: `客观键精确比对：模型 ${JSON.stringify(actual)}；参考 ${JSON.stringify(expected)}。`,
      detectedPremise: null,
      gradingMethod: "deterministic-key",
    };
  } else {
    try {
      const payload = {
        kind: question.assessmentKind,
        question: question.question,
        reference_answer: reference.answer,
        expected_key: expected,
        counterexample_annotation: question.assessmentKind === "counterexample" ? question.counterexample : null,
        model_answer: modelAnswer,
      };
      const judged = await chatCompletion(
        { ...judgeCfg, temperature: judgeTemperature, maxTokens: 2048 },
        prompts.newPrompt("eval-judge", { payload: JSON.stringify(payload, null, 1) }),
        { timeoutMs: Number(judgeCfg.timeoutMs) || 600000, retries: 1, onUsage: (usage) => { judgeUsage = usage; } }
      );
      grade = normalizeJudge(prompts.extractJson(judged) || {});
    } catch (error) {
      gradingError = error.message;
      grade = { score: 0, verdict: "wrong", reason: `评判失败：${error.message}`, detectedPremise: null, gradingMethod: "judge-error" };
    }
  }
  // Eval-stage reason: only for wrong objective answers, after the
  // deterministic key comparison (never part of the answering prompt).
  // Design intent: never tell the model it was wrong and never reveal the key;
  // neutrally extract the decision process behind the recorded answer.
  let wrongReason = "";
  let wrongReasonError = null;
  let row_wrongReasonSource = null;
  if (OBJECTIVE.has(question.assessmentKind) && grade && grade.verdict === "wrong") {
    try {
      const reasonPayload = {
        kind: question.assessmentKind,
        question: question.question,
        options: question.assessmentMeta?.options || [],
        model_answer: modelAnswer,
        parsed_answer: actual,
      };
      const rawReason = await chatCompletion(
        { ...modelCfg, temperature: 0.2, maxTokens: 700 },
        prompts.newPrompt("wrong-answer-reason", { payload: JSON.stringify(reasonPayload, null, 1) }),
        { timeoutMs: 180000, retries: 1 }
      );
      wrongReason = normalizeWrongReasonText(rawReason, prompts);
      if (wrongReason) row_wrongReasonSource = "wrong-answer-reason-v2";
    } catch (error) {
      wrongReasonError = error.message;
    }
  }
  return {
    modelKey,
    modelId: modelCfg.modelId || modelCfg.modelName,
    judgeModelKey: grade.gradingMethod === "llm-judge" || grade.gradingMethod === "judge-error" ? judgeKey : null,
    questionId: question.questionId,
    chunkId: question.chunkId,
    chunkOrder: question.chunkIndex,
    chunkTitle: question.chunkTitle || "",
    segmentId: question.segmentId || "",
    kind: question.assessmentKind,
    question: question.question,
    referenceAnswer: reference.answer,
    modelAnswer,
    ...grade,
    wrongReason,
    wrongReasonSource: row_wrongReasonSource,
    wrongReasonError,
    errorStage: gradingError ? "judge" : null,
    error: gradingError,
    latencyMs: Date.now() - started,
    answerUsage,
    judgeUsage,
    createdAt: new Date().toISOString(),
  };
}

function summarize(results, config = {}) {
  const byModel = {};
  const byKind = {};
  for (const modelKey of config.models || []) {
    byModel[modelKey] = { modelKey, total: 0, correct: 0, partial: 0, wrong: 0, errors: 0, score: 0, averageScore: null, totalLatencyMs: 0 };
  }
  for (const row of results) {
    const bucket = byModel[row.modelKey] || (byModel[row.modelKey] = { modelKey: row.modelKey, total: 0, correct: 0, partial: 0, wrong: 0, errors: 0, score: 0, averageScore: null, totalLatencyMs: 0 });
    const kindKey = `${row.modelKey}::${row.kind}`;
    const kind = byKind[kindKey] || (byKind[kindKey] = { modelKey: row.modelKey, kind: row.kind, total: 0, correct: 0, partial: 0, wrong: 0, score: 0, averageScore: null });
    for (const target of [bucket, kind]) {
      target.total++;
      target[row.verdict] = (target[row.verdict] || 0) + 1;
      target.score += Number(row.score) || 0;
    }
    if (row.errorStage) bucket.errors++;
    bucket.totalLatencyMs += Number(row.latencyMs) || 0;
  }
  for (const bucket of Object.values(byModel)) bucket.averageScore = bucket.total ? Math.round(bucket.score / bucket.total * 1000) / 10 : null;
  for (const bucket of Object.values(byKind)) bucket.averageScore = bucket.total ? Math.round(bucket.score / bucket.total * 1000) / 10 : null;
  const total = results.length;
  const score = results.reduce((sum, row) => sum + (Number(row.score) || 0), 0);
  return {
    status: config.status || "running",
    totalExpected: (config.questionIds?.length || 0) * (config.models?.length || 0),
    completed: total,
    pending: Math.max(0, (config.questionIds?.length || 0) * (config.models?.length || 0) - total),
    overall: { total, score, averageScore: total ? Math.round(score / total * 1000) / 10 : null },
    byModel: Object.values(byModel),
    byKind: Object.values(byKind),
  };
}

function evaluationDir(space, evalId) {
  return path.join(space.outputDir, "evaluations", evalId);
}
function getEvaluationRun({ outputRoot, bookId, evalId, model = "", verdict = "", kind = "", chunkId = "", wrongOnly = false, query = "" } = {}) {
  const space = bookSpace(path.resolve(outputRoot), bookId);
  const dir = evaluationDir(space, evalId);
  const config = readJson(path.join(dir, "config.json"));
  if (!config) throw new Error(`Evaluation run not found: ${evalId}`);
  let results = readJsonl(path.join(dir, "results.jsonl"));
  const totalResults = results.length;
  results = results.filter((row) => !model || row.modelKey === model)
    .filter((row) => !verdict || row.verdict === verdict)
    .filter((row) => !kind || row.kind === kind)
    .filter((row) => !chunkId || row.chunkId === normalizeChunkId(chunkId, bookId))
    .filter((row) => !wrongOnly || row.verdict !== "correct")
    .filter((row) => !query || `${row.question}\n${row.modelAnswer}\n${row.reason}`.toLowerCase().includes(text(query).toLowerCase()));
  const summary = summarize(readJsonl(path.join(dir, "results.jsonl")), config);
  return { config: { ...config, status: config.status }, summary, totalResults, filteredResults: results.length, results };
}
function listEvaluationRuns({ outputRoot, bookId } = {}) {
  if (!bookId) return [];
  const space = bookSpace(path.resolve(outputRoot), bookId);
  const root = path.join(space.outputDir, "evaluations");
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => {
    const dir = path.join(root, entry.name);
    const config = readJson(path.join(dir, "config.json"), { evalId: entry.name, status: "unknown" });
    return { ...config, summary: summarize(readJsonl(path.join(dir, "results.jsonl")), config) };
  }).sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
}

/**
 * Build the latest-result dashboard across books, question kinds and models.
 *
 * Historical eval runs remain immutable audit records on disk, but the UI must
 * not present them as separate result batches. For each (questionId, modelKey)
 * pair we keep the result from the newest evaluation run / result timestamp;
 * missing pairs stay absent so the UI renders them as unfilled cells.
 */
function getEvaluationDashboard({ outputRoot, bookIds = [], kinds = [] } = {}) {
  const root = path.resolve(text(outputRoot));
  const baseBooks = listLocalBooks(root);
  const wantedKinds = new Set((Array.isArray(kinds) && kinds.length ? kinds : KINDS).map(text).filter((k) => KINDS.includes(k)));
  const wantedBooks = new Set((Array.isArray(bookIds) ? bookIds : String(bookIds || "").split(",")).map(text).filter(Boolean));
  const catalog = [];
  const bookMeta = new Map();

  const allowedModelKeys = new Set(Object.keys(getRawModels()));
  for (const book of baseBooks) {
    const runs = availableRuns(root, book.bookId);
    const space = bookSpace(root, book.bookId);
    const evalRuns = listEvaluationRuns({ outputRoot: root, bookId: book.bookId });
    // A run may declare itself the active, current-question-set evaluation.
    // When present, Model Eval shows ONLY that round's question set/results:
    // old questions generated for the same chunks (and older segment-form
    // questions) are discarded from the dashboard, and results from models no
    // longer in the configured registry are hidden.
    // A tiny same-version "supplement" that was mistakenly tagged current-question-set
    // (e.g. a 2-question repair re-eval) must not hide the full current question set.
    const scopedCandidates = [...evalRuns]
      .filter((run) => run.evaluationScope === "current-question-set" && Array.isArray(run.questionIds) && run.questionIds.length)
      .sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
    let scopedRun = scopedCandidates.at(-1) || null;
    if (scopedRun) {
      const maxCount = Math.max(...scopedCandidates.map((r) => r.questionIds.length));
      const threshold = Math.max(2, Math.ceil(maxCount * 0.5));
      const latestIsTiny = scopedRun.questionIds.length < threshold;
      const biggerSameVersion = scopedCandidates.some((r) => r !== scopedRun && r.questionSetVersion && r.questionSetVersion === scopedRun.questionSetVersion && r.questionIds.length >= scopedRun.questionIds.length * 2);
      if (latestIsTiny && biggerSameVersion) {
        scopedRun = scopedCandidates.filter((r) => r.questionIds.length >= threshold).at(-1) || scopedRun;
      }
    }
    const hasChains = (runId) => fs.existsSync(
      path.join(space.outputDir, "step 04-knowledge-questions", runId, "segment-chains.jsonl")
    );
    // Prefer the newest run that actually produced narrative segment logic.
    // For older/legacy seeds, fall back to runs only when evaluations already
    // exist for the book or no narrative run is present.
    const ordered = [...runs.filter((run) => hasChains(run.runId)), ...runs.filter((run) => !hasChains(run.runId))];
    let sourceRun = "";
    let questions = [];
    if (scopedRun) {
      const sdir = evaluationDir(space, scopedRun.evalId);
      const scfg = readJson(path.join(sdir, "config.json"), {});
      const srows = readJsonl(path.join(sdir, "results.jsonl"));
      const scopeIds = new Set(scopedRun.questionIds.map(String));
      const qmap = new Map();
      for (const row of srows) {
        if (!scopeIds.has(String(row.questionId)) || !allowedModelKeys.has(row.modelKey) || !KINDS.includes(row.kind)) continue;
        if (!qmap.has(String(row.questionId))) {
          qmap.set(String(row.questionId), {
            bookId: book.bookId,
            questionId: row.questionId,
            runId: scfg.runId || scopedRun.runId || "",
            sourceRun: scfg.runId || scopedRun.runId || "",
            chunkId: row.chunkId || "",
            chunkOrder: row.chunkOrder ?? 0,
            chunkTitle: row.chunkTitle || "",
            segmentId: row.segmentId || (row.blockIndex != null ? `block ${row.blockIndex}` : ""),
            kind: row.kind,
            sectionKey: row.sectionKey || "",
            sectionTitle: row.sectionTitle || "",
            chapter: String(row.sectionKey || "").split(".")[0],
            question: row.question,
            options: Array.isArray(row.options) ? row.options : [],
            referenceAnswer: row.referenceAnswer || "",
            notation: row.notation || "",
            round: scfg.generationType || "",
          });
        }
      }
      questions = [...qmap.values()];
      sourceRun = scfg.runId || scopedRun.runId || "";
    }
    if (!scopedRun) for (const run of ordered) {
      if (!hasChains(run.runId) && evalRuns.length === 0 && !runs.some((r) => hasChains(r.runId))) {
        // Legacy books without segment runs have no evaluable five-form set.
        continue;
      }
      const selection = collectEvaluationQuestions({ outputRoot: root, bookId: book.bookId, runId: run.runId });
      if (selection.total) {
        sourceRun = run.runId;
        questions = selection.questions;
        break;
      }
    }
    if (!scopedRun && !sourceRun && runs.length && (evalRuns.length || runs.some((r) => hasChains(r.runId)))) {
      // Try all remaining runs (legacy/no segment-chains seeds).
      for (const run of runs) {
        const selection = collectEvaluationQuestions({ outputRoot: root, bookId: book.bookId, runId: run.runId });
        if (selection.total) {
          sourceRun = run.runId;
          questions = selection.questions;
          break;
        }
      }
    }
    if (!questions.length && !evalRuns.length) continue;
    const counts = {};
    for (const kind of KINDS) counts[kind] = questions.filter((q) => q.kind === kind).length;
    const evalRunsShown = scopedRun ? [scopedRun] : evalRuns;
    const meta = {
      bookId: book.bookId,
      sourceRun,
      total: questions.length,
      counts,
      questions,
      scope: scopedRun ? {
        evaluationScope: "current-question-set",
        evalId: scopedRun.evalId,
        questionSetVersion: scopedRun.questionSetVersion || null,
        questionIds: scopedRun.questionIds.map(String),
        questionCount: scopedRun.questionIds.length,
      } : null,
      evalRuns: evalRunsShown.map((run) => ({
        evalId: run.evalId,
        runId: run.runId,
        status: run.status,
        createdAt: run.createdAt || null,
        completedAt: run.completedAt || null,
        models: run.models || [],
      })),
    };
    catalog.push(meta);
    bookMeta.set(book.bookId, meta);
  }

  const selectedIds = wantedBooks.size
    ? catalog.filter((meta) => wantedBooks.has(meta.bookId)).map((meta) => meta.bookId)
    : catalog.map((meta) => meta.bookId);
  const questionMap = new Map();
  const latest = {};
  const richCache = new Map();
  const rich = (value) => {
    const src = text(value);
    if (!src) return "";
    if (!richCache.has(src)) richCache.set(src, renderEvalRich(src));
    return richCache.get(src);
  };
  for (const meta of catalog) {
    for (const q of meta.questions || []) {
      if (!q.notationHtml) q.notationHtml = rich(q.notation || "");
    }
  }
  for (const bookId of selectedIds) {
    const meta = bookMeta.get(bookId);
    if (!meta) continue;
    for (const q of meta.questions) {
      if (!wantedKinds.has(q.kind)) continue;
      const row = { ...q, bookId, sourceRun: meta.sourceRun };
      questionMap.set(row.questionId, row);
    }
    // Load every historical run in ascending creation order; later runs
    // overwrite only the (question, model) cells they actually contain.
    const space = bookSpace(root, bookId);
    const evalRuns = [...meta.evalRuns].sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
    for (const evalRun of evalRuns) {
      const dir = evaluationDir(space, evalRun.evalId);
      const cfg = readJson(path.join(dir, "config.json"), {});
      const rows = readJsonl(path.join(dir, "results.jsonl"));
      for (const row of rows) {
        if (!wantedKinds.has(row.kind)) continue;
        if (meta.scope) {
          if (!meta.scope.questionIds.includes(String(row.questionId))) continue;
          if (!allowedModelKeys.has(row.modelKey)) continue;
        }
        if (!questionMap.has(row.questionId)) {
          const synthetic = {
            bookId,
            questionId: row.questionId,
            runId: cfg.runId || evalRun.runId,
            sourceRun: meta.sourceRun || cfg.runId || "",
            chunkId: row.chunkId || "",
            chunkOrder: row.chunkOrder ?? 0,
            chunkTitle: row.chunkTitle || "",
            segmentId: row.segmentId || "",
            kind: row.kind,
            sectionKey: row.sectionKey || "",
            sectionTitle: row.sectionTitle || "",
            chapter: String(row.sectionKey || "").split(".")[0],
            question: row.question,
            options: [],
            referenceAnswer: row.referenceAnswer || "",
            notation: row.notation || "",
            synthetic: true,
          };
          questionMap.set(row.questionId, synthetic);
        }
        latest[row.questionId] = latest[row.questionId] || {};
        const sourceQuestion = questionMap.get(row.questionId) || {};
        const richOptions = (Array.isArray(row.options) && row.options.length ? row.options : (sourceQuestion.options || []));
        let richFields = {};
        if (row.verdict) {
          const fullQuestion = row.question || sourceQuestion.question || "";
          const stem = evalQuestionStem(fullQuestion, richOptions);
          const correctLabels = evalCorrectOptionLabels(row.kind, row.referenceAnswer || "");
          let modelPayload = null;
          try { const p = JSON.parse(row.modelAnswer || ""); if (p && typeof p === "object") modelPayload = p; } catch { /* legacy plain answer */ }
          const rawOptionTruth = (row.optionTruth && typeof row.optionTruth === "object" && Object.keys(row.optionTruth).length ? row.optionTruth : null) || (modelPayload && (modelPayload.option_truth || modelPayload.optionTruth)) || null;
          const optionTruthHtml = rawOptionTruth && typeof rawOptionTruth === "object"
            ? Object.keys(rawOptionTruth).filter((k) => /^[A-D]$/i.test(k)).sort().map((label) => {
                const entry = rawOptionTruth[label] || {};
                return {
                  label: label.toUpperCase(),
                  truth: entry.truth === true || String(entry.truth).toLowerCase() === "true",
                  reasonHtml: rich(entry.reason || ""),
                };
              })
            : [];
          const tfReasoning = row.kind === "trueFalse" ? (modelPayload && (modelPayload.reasoning || modelPayload.reason) ? String(modelPayload.reasoning || modelPayload.reason) : "") : "";
          richFields = {
            questionHtml: rich(fullQuestion),
            stemHtml: rich(stem),
            referenceAnswerHtml: rich(row.referenceAnswer || ""),
            modelAnswerHtml: rich(row.modelAnswer || ""),
            modelChoiceHtml: rich(row.modelAnswer || ""),
            modelReasoningHtml: rich(tfReasoning),
            optionTruthHtml,
            wrongReasonHtml: rich(row.wrongReason || row.modelReason || ""),
            correctOptionLabels: correctLabels,
            optionHtml: richOptions.map((o) => ({
              label: text(o && o.label),
              html: rich(o && o.text),
              correct: correctLabels.includes(text(o && o.label).toUpperCase()),
            })),
          };
        }
        latest[row.questionId][row.modelKey] = {
          ...row,
          ...richFields,
          sectionKey: row.sectionKey || sourceQuestion.sectionKey || "",
          sectionTitle: row.sectionTitle || sourceQuestion.sectionTitle || "",
          chapter: String(row.sectionKey || sourceQuestion.sectionKey || "").split(".")[0],
          notation: row.notation || sourceQuestion.notation || "",
          notationHtml: rich(row.notation || sourceQuestion.notation || ""),
          bookId,
          evalId: evalRun.evalId,
          runId: cfg.runId || evalRun.runId,
          modelId: row.modelId || row.modelKey,
        };
      }
    }
  }

  const kindOrder = new Map(KINDS.map((kind, index) => [kind, index]));
  const bookOrder = new Map(catalog.map((meta, index) => [meta.bookId, index]));
  const questions = [...questionMap.values()]
    .filter((q) => wantedKinds.has(q.kind))
    .sort((a, b) =>
      (bookOrder.get(a.bookId) ?? 999) - (bookOrder.get(b.bookId) ?? 999) ||
      Number(a.chunkOrder || 0) - Number(b.chunkOrder || 0) ||
      String(a.chunkId || "").localeCompare(String(b.chunkId || ""), undefined, { numeric: true }) ||
      String(a.segmentId || "").localeCompare(String(b.segmentId || ""), undefined, { numeric: true }) ||
      (kindOrder.get(a.kind) ?? 99) - (kindOrder.get(b.kind) ?? 99) ||
      String(a.questionId || "").localeCompare(String(b.questionId || ""))
    );
  const modelsWithResults = [...new Set(Object.values(latest).flatMap((cells) => Object.keys(cells)))].sort();
  return {
    outputRoot: root,
    generatedAt: new Date().toISOString(),
    kinds: KINDS,
    books: catalog.map(({ questions: _q, ...meta }) => meta),
    selectedBooks: selectedIds,
    selectedKinds: [...wantedKinds],
    questions,
    latest,
    modelsWithResults,
    evaluationRunCount: selectedIds.reduce((sum, id) => sum + (bookMeta.get(id)?.evalRuns.length || 0), 0),
  };
}

async function executeEvaluation(evalId, space, selection, options, modelResolver) {
  const dir = evaluationDir(space, evalId);
  const config = readJson(path.join(dir, "config.json"));
  const controller = active.get(evalId);
  const prompts = createPromptService({ promptOverrides: loadPromptOverrides() });
  try {
    for (const modelKey of config.models) {
      if (controller?.cancelled) break;
      const modelCfg = modelResolver(modelKey);
      if (!modelCfg) throw new Error(`Model not found: ${modelKey}`);
      const judgeCfg = modelResolver(config.judgeModel);
      if (!judgeCfg) throw new Error(`Judge model not found: ${config.judgeModel}`);
      let nextIndex = 0;
      const worker = async () => {
        while (!controller?.cancelled) {
          const index = nextIndex++;
          if (index >= selection._complete.length) return;
          const { question, reference } = selection._complete[index];
          const result = await evaluateOne({
            question, reference, modelKey, modelCfg, judgeKey: config.judgeModel, judgeCfg,
            temperature: config.temperature, judgeTemperature: config.judgeTemperature,
            answerMode: config.answerMode, answerMaxTokens: config.answerMaxTokens, prompts,
          });
          appendJsonl(path.join(dir, "results.jsonl"), result);
          if (options.onResult) await options.onResult(result);
        }
      };
      const workerCount = Math.min(config.concurrency, selection._complete.length);
      await Promise.all(Array.from({ length: workerCount }, () => worker()));
    }
    config.status = controller?.cancelled ? "cancelled" : "completed";
    config.completedAt = new Date().toISOString();
    writeJson(path.join(dir, "config.json"), config);
    writeJson(path.join(dir, "summary.json"), summarize(readJsonl(path.join(dir, "results.jsonl")), config));
    return config;
  } catch (error) {
    config.status = "failed";
    config.error = error.message;
    config.completedAt = new Date().toISOString();
    writeJson(path.join(dir, "config.json"), config);
    writeJson(path.join(dir, "summary.json"), summarize(readJsonl(path.join(dir, "results.jsonl")), config));
    return config;
  } finally {
    active.delete(evalId);
  }
}

async function runEvaluation(options = {}) {
  const outputRoot = path.resolve(text(options.outputRoot));
  const space = bookSpace(outputRoot, options.bookId);
  const selection = collectEvaluationQuestions({ ...options, outputRoot, bookId: options.bookId });
  if (!selection._complete.length) throw new Error("No accepted questions with accepted reference answers match the selection.");
  const modelResolver = options.modelResolver || getRawModel;
  const models = [...new Set((options.models || []).map(text).filter(Boolean))];
  if (!models.length) throw new Error("Select at least one model to evaluate.");
  for (const key of models) if (!modelResolver(key)) throw new Error(`Model not found: ${key}`);
  const judgeModel = text(options.judgeModel) || getDefaultModel() || models[0];
  if (!modelResolver(judgeModel)) throw new Error(`Judge model not found: ${judgeModel}`);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..*/, "").replace("T", "-");
  const evalId = text(options.evalId) || `eval-${stamp}-${crypto.randomBytes(3).toString("hex")}`;
  const dir = evaluationDir(space, evalId);
  if (fs.existsSync(dir)) throw new Error(`Evaluation run already exists: ${evalId}`);
  const temperature = Number(options.temperature ?? 0.2);
  if (!Number.isFinite(temperature) || temperature < 0 || temperature > 2) throw new Error("Temperature must be between 0 and 2.");
  const config = {
    evalId,
    schemaVersion: "model-evaluation-v1",
    status: "running",
    outputRoot,
    bookId: options.bookId,
    runId: selection.runId,
    questionIds: selection._complete.map(({ question }) => question.questionId),
    models,
    judgeModel,
    answerFormat: "answer-only for objective items: T/F word or option letters; no reason requested while answering",
    wrongReasonStage: { stage: "eval", when: "objective verdict === wrong only", prompt: "wrong-answer-reason", model: "same answering model", summary: "1-2 sentences / <=70 words", contract: "neutral decision-process extraction; the model is never told its verdict and never sees the key" },
    judgmentDisplay: "backend-only; objective-key comparison is stored in row.reason and not rendered in Model Eval",
    temperature,
    judgeTemperature: Number(options.judgeTemperature ?? 0),
    answerMode: options.answerMode === "closed-book" ? "closed-book" : "source",
    answerMaxTokens: Math.max(256, Number(options.answerMaxTokens) || 4096),
    concurrency: Math.min(6, Math.max(1, Math.floor(Number(options.concurrency) || 3))),
    createdAt: new Date().toISOString(),
    completedAt: null,
  };
  writeJson(path.join(dir, "config.json"), config);
  writeJson(path.join(dir, "selection.json"), {
    evalId,
    questions: selection._complete.map(({ question, reference }) => ({ question, referenceAnswer: reference.answer })),
  });
  active.set(evalId, { cancelled: false });
  if (options.wait === false) {
    setImmediate(() => { void executeEvaluation(evalId, space, selection, options, modelResolver); });
    return config;
  }
  await executeEvaluation(evalId, space, selection, options, modelResolver);
  return getEvaluationRun({ outputRoot, bookId: options.bookId, evalId });
}
function cancelEvaluation(evalId) {
  const controller = active.get(evalId);
  if (!controller) return false;
  controller.cancelled = true;
  return true;
}

module.exports = {
  KINDS,
  collectEvaluationQuestions,
  runEvaluation,
  getEvaluationRun,
  getEvaluationDashboard,
  listEvaluationRuns,
  cancelEvaluation,
  summarize,
  answerPrompt,
  parseObjectiveKey,
  expectedObjectiveKey,
  evaluateOne,
  evalCorrectOptionLabels,
  evalQuestionStem,
};

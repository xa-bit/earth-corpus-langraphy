#!/usr/bin/env node
"use strict";
// Refresh manifest.json / run-state.json benchmark records from the actual
// active evaluation artifacts (results, DS analysis, Qwen review, double-check).
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson } = require("../src/workflow/services/store");
const arg = (n, d = "") => { const p = process.argv.find((x) => x.startsWith(`--${n}=`)); return p ? p.slice(n.length + 3) : d; };
const ROOT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const RUN = arg("run-id", "section-chunks-review-v2");
const EVAL = arg("eval-id", "");
const KEY = arg("record-key", "ch2_6Benchmark");
const DS_REPORT = arg("report-ds", "docs/ch2-6-ds-error-analysis.md");
const QWEN_REPORT = arg("report-qwen", "docs/ch2-6-qwen-wrong-answer-review.md");
const SCOPE = arg("scope-label", "");
const runDir = path.join(ROOT, "earth corpus graphy", "runs", RUN);
const evalDir = path.join(ROOT, "Introduction to Geophysical Fluid Dynamics", "earth corpus graphy", "evaluations", EVAL);
const cfg = readJson(path.join(evalDir, "config.json"), null);
if (!cfg) throw new Error("eval config missing: " + evalDir);
const rows = readJsonl(path.join(evalDir, "results.jsonl"));
const summary = readJson(path.join(evalDir, "summary.json"), {});
const ds = readJson(path.join(evalDir, "ds-error-analysis-summary.json"), {});
const qwen = readJson(path.join(evalDir, "qwen-wrong-answer-review-summary.json"), {});
const dc = readJson(path.join(evalDir, "double-check-wrong-answers-summary.json"), {});
const allCell = readJson(path.join(evalDir, "all-cell-check-summary.json"), {});
const modelKeys = (cfg.models || []).map((m) => m.key);
const firstModel = modelKeys[0];
const qids = [...new Set(rows.filter((r) => r.modelKey === firstModel).map((r) => r.questionId))];
const byChapter = {};
for (const r of rows.filter((r) => r.modelKey === firstModel)) { const ch = String(r.sectionKey || "").split(".")[0]; byChapter[ch] = (byChapter[ch] || 0) + 1; }
const models = {};
for (const m of modelKeys) {
  const rs = rows.filter((r) => r.modelKey === m);
  const correct = rs.filter((r) => r.verdict === "correct").length;
  const wrong = rs.filter((r) => r.verdict === "wrong").length;
  const errors = rs.filter((r) => r.verdict === "error").length;
  const scored = rs.filter((r) => r.verdict !== "error");
  models[m] = { accuracy: scored.length ? Math.round((rs.reduce((s, r) => s + (Number(r.score) || 0), 0) / scored.length) * 1000) / 10 : null, correct, wrong, errors, total: rs.length };
}
const rec = {
  runId: RUN, evalId: EVAL, status: "active", scopeLabel: SCOPE || undefined,
  scopeChapters: cfg.chapters || [...new Set(qids.map((id) => { const r = rows.find((x) => x.questionId === id); return Number(String(r?.sectionKey || "").split(".")[0]); }))].filter(Number.isFinite).sort((a, b) => a - b),
  excludedChapters: cfg.excludedChapters || [1], excludedChapterTitle: "Introduction",
  excludedQuestionIds: cfg.excludedQuestionIds || [], excludedQuestionReasons: cfg.excludedQuestionReasons || {},
  questionSetVersion: cfg.questionSetVersion || "block-qa-v2",
  objectiveQuestions: qids.length, objectiveByChapter: byChapter, models,
  dsAnalysis: {
    totalNonCorrect: ds.totalNonCorrect, analyzed: ds.analyzed, byFault: ds.byFault, byCategory: ds.byCategory,
    questionIds: ds.questionIds || [], staleCount: ds.staleCount || 0, staleQuestionIds: ds.staleQuestionIds || [],
    conflictCount: ds.conflictCount || 0, reasonAnswerInconsistencyCount: ds.reasonAnswerInconsistencyCount || 0,
  },
  qwenReview: { totalQwenWrong: qwen.totalQwenWrong, confirmedLlmErrors: qwen.confirmedLlmErrors, allLlmErrors: qwen.allLlmErrors, unconfirmed: qwen.unconfirmed || 0 },
  precisionGate: { scanned: Number(arg("precision-scanned", String(qids.length))), flagged: Number(arg("precision-flagged", "0")) },
  sourceScaffoldingGate: arg("source-gate", ""),
  reports: { ds: DS_REPORT, qwen: QWEN_REPORT },
  doubleCheck: dc && dc.schemaVersion ? dc : undefined,
  allCellCheck: allCell && allCell.schemaVersion ? allCell : undefined,
  completedAt: summary.completedAt || cfg.completedAt || new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};
if (rec.sourceScaffoldingGate === "") delete rec.sourceScaffoldingGate;
const mPath = path.join(runDir, "manifest.json");
const sPath = path.join(runDir, "run-state.json");
const manifest = readJson(mPath, {}) || {};
manifest[KEY] = rec;
const active = rec;
manifest.chapter1415BlockEval = {
  ...(manifest.chapter1415BlockEval || {}), evalId: EVAL, questionCount: qids.length,
  models: Object.fromEntries(Object.entries(models).map(([k, v]) => [k, { accuracy: v.accuracy, errors: v.errors }])),
  dsWrongCount: ds.totalNonCorrect, dsAttribution: ds.byFault, questionDefectIds: ds.questionIds || [], staleQuestionIds: ds.staleQuestionIds || [],
  qwenWrongCount: qwen.totalQwenWrong, qwenAllLlmErrors: qwen.allLlmErrors,
  completedAt: rec.completedAt, report: DS_REPORT,
  dsPostAnalysis: { schemaVersion: ds.schemaVersion, generatedAt: ds.generatedAt, method: ds.method },
};
manifest.reviewStatus = "chapter14-15-block-qa-evaluated";
writeJson(mPath, manifest);
const rs = readJson(sPath, {}) || {};
rs[KEY] = rec;
rs.chapter1415BlockEval = manifest.chapter1415BlockEval;
rs.updatedAt = new Date().toISOString();
writeJson(sPath, rs);
console.log(JSON.stringify({ recordKey: KEY, evalId: EVAL, objectiveQuestions: rec.objectiveQuestions, byChapter, models, ds: rec.dsAnalysis.byFault, qwen: rec.qwenReview, allCellCheck: allCell && allCell.schemaVersion ? { finalByModel: allCell.byModel, cells: allCell.cells, questions: allCell.questions } : undefined, doubleCheck: dc ? { wrongQuestions: dc.totalWrongQuestions, wrongCells: dc.totalWrongCells, finalWrongCells: dc.sameModelFinalWrongCells, bothFinalWrongQuestions: dc.bothModelsFinalWrongQuestions } : null }, null, 2));

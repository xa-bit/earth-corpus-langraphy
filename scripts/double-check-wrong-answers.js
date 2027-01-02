#!/usr/bin/env node
"use strict";
// Wrong-answer double insurance — standalone entry point.
// Retests both selected models on every question that was wrong for at least one
// model, then records double-wrong / one-wrong-one-correct / flip classifications.
const fs = require("fs");
const path = require("path");
const { readJson, writeJson } = require("../src/workflow/services/store");
const { runWrongAnswerDoubleCheck } = require("./evaluate-block-round");
const arg = (n, d = "") => { const hit = process.argv.find((x) => x.startsWith(`--${n}=`)); return hit ? hit.slice(n.length + 3) : d; };
(async () => {
  const outputRoot = arg("output-root", "/Users/xsc/d/try/book");
  const bookId = arg("book", "Introduction to Geophysical Fluid Dynamics");
  const evalId = arg("eval-id", "section-ch2-6-benchmark-eval-v2");
  const temperature = Number(arg("temperature", "0"));
  const concurrency = Number(arg("concurrency", "4")) || 4;
  const summary = await runWrongAnswerDoubleCheck({ outputRoot, bookId, evalId, temperature, concurrency });
  // Update manifest / run-state (non-destructive).
  const evalDir = path.join(outputRoot, bookId, "earth corpus graphy", "evaluations", evalId);
  const cfg = readJson(path.join(evalDir, "config.json"), {}) || {};
  const runDir = path.join(outputRoot, "earth corpus graphy", "runs", cfg.runId || "section-chunks-review-v2");
  const rec = { schemaVersion: summary.schemaVersion, generatedAt: summary.generatedAt, temperature: summary.temperature, totalWrongQuestions: summary.totalWrongQuestions, totalWrongCells: summary.totalWrongCells, sameModelDoubleWrongCells: summary.sameModelDoubleWrongCells, flippedCells: summary.flippedCells, classification: summary.questions, byModel: summary.byModel, report: "docs/double-check-wrong-answers-2027-01-02.md" };
  try {
    const mp = path.join(runDir, "manifest.json"); const m = readJson(mp, null);
    if (m) { m.doubleCheckWrongAnswers = rec; if (m.ch2_6Benchmark) m.ch2_6Benchmark.doubleCheck = rec; if (m.chapter1415BlockEval) m.chapter1415BlockEval.doubleCheck = rec; m.updatedAt = summary.generatedAt; writeJson(mp, m); }
    const sp = path.join(runDir, "run-state.json"); const st = readJson(sp, null);
    if (st) { st.doubleCheckWrongAnswers = rec; st.updatedAt = summary.generatedAt; writeJson(sp, st); }
  } catch (e) { console.error("manifest update failed:", e.message); }
  console.log(JSON.stringify({ ok: true, evalId, temperature, totalWrongQuestions: summary.totalWrongQuestions, totalWrongCells: summary.totalWrongCells, byModel: summary.byModel, classification: summary.questions, sameModelDoubleWrongCells: summary.sameModelDoubleWrongCells, flippedCells: summary.flippedCells, processReviewQuestionIds: summary.processReviewQuestionIds, crossModelMixedCount: summary.crossModelMixedQuestionIds.length, doubleWrongCount: summary.doubleWrongQuestionIds.length }, null, 2));
})().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

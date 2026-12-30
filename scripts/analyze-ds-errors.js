#!/usr/bin/env node
"use strict";
// Formal DS wrong-answer post-analysis CLI (multi-step: snapshot check → blind question audit → independent DS answer audit → deterministic verdict).
const { runDsErrorAnalysis } = require("../src/workflow/services/ds-error-analysis");
const { runQwenWrongAnswerReview } = require("../src/workflow/services/qwen-wrong-answer-review");

function arg(name, fallback = "") {
  const eq = process.argv.find((x) => x.startsWith(`--${name}=`));
  if (eq) return eq.slice(name.length + 3);
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : fallback;
}
const has = (name) => process.argv.includes(`--${name}`);

(async () => {
  const outputRoot = arg("output-root", "/Users/xsc/d/try/book");
  const bookId = arg("book", "Introduction to Geophysical Fluid Dynamics");
  const evalId = arg("eval-id", "");
  if (!evalId) throw new Error("--eval-id is required");
  const t0 = Date.now();
  const { summary } = await runDsErrorAnalysis({
    outputRoot, bookId, evalId,
    modelKey: arg("model", "deepseek-v4.1-flash"),
    concurrency: Number(arg("concurrency", "4")) || 4,
    force: has("force"),
    questionIds: arg("question-ids", "") ? arg("question-ids").split(",").map((x) => x.trim()).filter(Boolean) : undefined,
  });
  const out = { ok: true, evalId, seconds: Math.round((Date.now() - t0) / 1000), summary: {
    schemaVersion: summary.schemaVersion, totalNonCorrect: summary.totalNonCorrect, analyzed: summary.analyzed,
    byFault: summary.byFault, staleCount: summary.staleCount, staleQuestionIds: summary.staleQuestionIds,
    questionIds: summary.questionIds, needsManualReview: summary.needsManualReview,
  } };
  // Staged flow: Qwen confirmation is downstream of a clean DS pass.
  if (has("with-qwen")) {
    try {
      const q = await runQwenWrongAnswerReview({ outputRoot, bookId, evalId, modelKey: arg("qwen-model", "qwen4"), concurrency: Number(arg("concurrency", "4")) || 4, force: has("force") });
      out.qwenReview = { schemaVersion: q.summary.schemaVersion, totalQwenWrong: q.summary.totalQwenWrong, confirmedLlmErrors: q.summary.confirmedLlmErrors, unconfirmed: q.summary.unconfirmed, allLlmErrors: q.summary.allLlmErrors, unresolvedIds: q.summary.unresolvedIds };
    } catch (e) {
      if (e.code === "DS_GATE_BLOCKED") { out.qwenReview = { blocked: true, code: e.code, blockers: e.blockers || [], message: String(e.message || e) }; process.exitCode = 2; }
      else throw e;
    }
  }
  console.log(JSON.stringify(out, null, 2));
})().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

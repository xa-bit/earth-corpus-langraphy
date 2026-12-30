#!/usr/bin/env node
"use strict";
// Stage-2 wrong-answer confirmation: only runs when the DS wrong-answer pass is clean.
const { runQwenWrongAnswerReview } = require("../src/workflow/services/qwen-wrong-answer-review");
function arg(name, fallback = "") {
  const eq = process.argv.find((x) => x.startsWith(`--${name}=`));
  if (eq) return eq.slice(name.length + 3);
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : fallback;
}
const has = (name) => process.argv.includes(`--${name}`);
(async () => {
  const evalId = arg("eval-id", "");
  if (!evalId) throw new Error("--eval-id is required");
  const t0 = Date.now();
  try {
    const { summary } = await runQwenWrongAnswerReview({
      outputRoot: arg("output-root", "/Users/xsc/d/try/book"),
      bookId: arg("book", "Introduction to Geophysical Fluid Dynamics"),
      evalId, modelKey: arg("model", "qwen4"), auditorModel: arg("auditor-model", "deepseek-v4.1-flash"),
      concurrency: Number(arg("concurrency", "4")) || 4,
      force: has("force"),
      questionIds: arg("question-ids", "") ? arg("question-ids").split(",").map((x) => x.trim()).filter(Boolean) : undefined,
    });
    console.log(JSON.stringify({ ok: true, evalId, seconds: Math.round((Date.now() - t0) / 1000), summary: {
      schemaVersion: summary.schemaVersion, gate: summary.gate, totalQwenWrong: summary.totalQwenWrong,
      confirmedLlmErrors: summary.confirmedLlmErrors, reusedFromDsCleanAudit: summary.reusedFromDsCleanAudit,
      independentlyReviewed: summary.independentlyReviewed, unconfirmed: summary.unconfirmed, allLlmErrors: summary.allLlmErrors,
      unresolvedIds: summary.unresolvedIds,
    } }, null, 2));
    if (!summary.allLlmErrors) process.exitCode = 3;
  } catch (e) {
    if (e.code === "DS_GATE_BLOCKED") {
      console.error(JSON.stringify({ ok: false, stage: "qwen-wrong-answer-confirmation", blocked: true, code: e.code, blockers: e.blockers || [], message: String(e.message || e) }, null, 2));
      process.exit(2);
    }
    throw e;
  }
})().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

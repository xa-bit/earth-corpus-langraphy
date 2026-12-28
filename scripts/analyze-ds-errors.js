#!/usr/bin/env node
"use strict";
// Formal DS wrong-answer post-analysis CLI (multi-step: snapshot check → blind question audit → independent DS answer audit → deterministic verdict).
const { runDsErrorAnalysis } = require("../src/workflow/services/ds-error-analysis");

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
  console.log(JSON.stringify({ ok: true, evalId, seconds: Math.round((Date.now() - t0) / 1000), summary: {
    schemaVersion: summary.schemaVersion, totalNonCorrect: summary.totalNonCorrect, analyzed: summary.analyzed,
    byFault: summary.byFault, staleCount: summary.staleCount, staleQuestionIds: summary.staleQuestionIds,
    questionIds: summary.questionIds, needsManualReview: summary.needsManualReview,
  } }, null, 2));
})().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

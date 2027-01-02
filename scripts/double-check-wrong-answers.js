#!/usr/bin/env node
"use strict";
// Wrong-answer double insurance — standalone entry point.
// Pass 2 retests every selected model on every question that was wrong for at
// least one model (frozen result-row snapshot, temperature 0).  Pass 3 runs
// only on cells where original and retest disagree (correct<->wrong, or retest
// error); the third-round verdict is final.  Transient LLM errors get bounded
// extra retries with backoff and otherwise stay in the separate `error` bucket.
const path = require("path");
const { readJson } = require("../src/workflow/services/store");
const { runWrongAnswerDoubleCheck, updateRunManifestDoubleCheck, TRANSIENT_RETRY_POLICY } = require("./evaluate-block-round");
const arg = (n, d = "") => { const hit = process.argv.find((x) => x.startsWith(`--${n}=`)); return hit ? hit.slice(n.length + 3) : d; };
const num = (n, d) => { const v = Number(arg(n, String(d))); return Number.isFinite(v) ? v : d; };
(async () => {
  const outputRoot = arg("output-root", "/Users/xsc/d/try/book");
  const bookId = arg("book", "Introduction to Geophysical Fluid Dynamics");
  const evalId = arg("eval-id", "section-ch2-6-benchmark-eval-v2");
  const temperature = num("temperature", 0);
  const concurrency = num("concurrency", 4) || 4;
  const summary = await runWrongAnswerDoubleCheck({
    outputRoot, bookId, evalId, temperature, concurrency,
    retries: num("generic-retries", TRANSIENT_RETRY_POLICY.retries),
    transientRetries: num("transient-retries", TRANSIENT_RETRY_POLICY.transientRetries),
    retryBaseDelayMs: num("retry-base-ms", TRANSIENT_RETRY_POLICY.retryBaseDelayMs),
    maxRetryDelayMs: num("retry-max-delay-ms", TRANSIENT_RETRY_POLICY.maxRetryDelayMs),
    timeoutMs: num("timeout-ms", 240000),
  });
  // Update manifest / run-state (non-destructive; also refreshes nested benchmark doubleCheck views).
  const evalDir = path.join(outputRoot, bookId, "earth corpus graphy", "evaluations", evalId);
  const cfg = readJson(path.join(evalDir, "config.json"), {}) || {};
  const runDir = path.join(outputRoot, "earth corpus graphy", "runs", cfg.runId || "section-chunks-review-v2");
  let recordUpdated = false;
  try {
    updateRunManifestDoubleCheck({ runDir, summary });
    recordUpdated = true;
  } catch (e) { console.error("manifest update failed:", e.message); }
  console.log(JSON.stringify({
    ok: true, evalId, temperature, recordUpdated,
    retryPolicy: summary.retryPolicy,
    retryStats: summary.retryStats ? { secondPass: summary.retryStats.secondPass, thirdPass: summary.retryStats.thirdPass, retryEventCount: summary.retryStats.retryEvents.length } : null,
    totalWrongQuestions: summary.totalWrongQuestions,
    totalWrongCells: summary.totalWrongCells,
    retestedCells: summary.retestedCells,
    thirdRoundCells: summary.thirdRoundCells,
    thirdRoundQuestions: summary.thirdRoundQuestions,
    sameModelDoubleWrongCells: summary.sameModelDoubleWrongCells,
    sameModelFinalWrongCells: summary.sameModelFinalWrongCells,
    sameModelFinalWrongAgreementCells: summary.sameModelFinalWrongAgreementCells,
    sameModelFinalWrongThirdRoundCells: summary.sameModelFinalWrongThirdRoundCells,
    overturnedCells: summary.overturnedCells,
    overturnedQuestions: summary.overturnedQuestions,
    newlyWrongCells: summary.newlyWrongCells,
    newlyWrongQuestions: summary.newlyWrongQuestions,
    bothModelsFinalWrongQuestions: summary.bothModelsFinalWrongQuestions,
    bothModelsFinalWrongCells: summary.bothModelsFinalWrongCells,
    bothModelsDoubleWrongQuestions: summary.bothModelsDoubleWrongQuestions,
    crossModelMixedQuestions: summary.crossModelMixedQuestions,
    errorCells: summary.errorCells,
    errorQuestions: summary.errorQuestions,
    thirdRoundVerdictCounts: summary.thirdRoundVerdictCounts,
    thirdRoundAlteredVerdictCells: summary.thirdRoundAlteredVerdictCells,
    thirdRoundValidFlipCells: summary.thirdRoundValidFlipCells,
    thirdRoundRestoredOriginalCells: summary.thirdRoundRestoredOriginalCells,
    byModel: summary.byModel,
    classification: summary.questions,
    processReviewQuestionIds: summary.processReviewQuestionIds,
    crossModelMixedQuestionIds: summary.crossModelMixedQuestionIds,
    bothModelsFinalWrongQuestionIds: summary.bothModelsFinalWrongQuestionIds,
    errorQuestionIds: summary.errorQuestionIds,
  }, null, 2));
})().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const root = path.resolve(__dirname, "..", "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const { dsGate } = require("../../src/workflow/services/qwen-wrong-answer-review");

test("DS clean gate blocks on question/both/stale/unclassified and allows arbitrated model conflicts", () => {
  const cleanSummary = { byFault: { model: 10, question: 0, both: 0, unclassified: 0 }, staleCount: 0, auditIncompleteCount: 0, questionIds: [] };
  const flaggedModel = [{ fault: "model", needs_manual_review: true }];
  assert.equal(dsGate(cleanSummary, flaggedModel).clean, true);
  assert.equal(dsGate(cleanSummary, flaggedModel).flaggedArbitrated, 1);
  assert.equal(dsGate({ ...cleanSummary, byFault: { ...cleanSummary.byFault, question: 1 } }, []).clean, false);
  assert.equal(dsGate({ ...cleanSummary, byFault: { ...cleanSummary.byFault, both: 1 } }, []).clean, false);
  assert.equal(dsGate({ ...cleanSummary, byFault: { ...cleanSummary.byFault, unclassified: 1 } }, []).clean, false);
  assert.equal(dsGate({ ...cleanSummary, staleCount: 1 }, []).clean, false);
  assert.equal(dsGate({ ...cleanSummary, auditIncompleteCount: 1 }, []).clean, false);
  assert.equal(dsGate(null, []).clean, false);
  const nonModelManual = [{ fault: "model", needs_manual_review: true }, { fault: "question", needs_manual_review: true }];
  assert.equal(dsGate(cleanSummary, nonModelManual).clean, false);
  assert.equal(dsGate(cleanSummary, [], { dsErrorCount: 1 }).clean, false);
  assert.equal(dsGate(cleanSummary, [], { dsErrorCount: 0 }).clean, true);
});

test("Qwen stage prompt enforces independent confirmation and returns question/key defects to DS loop", () => {
  const p = read("config/prompts/qwen-wrong-answer-confirm.md");
  for (const phrase of ["DS pass is clean", "Solve from scratch", "llm_error_confirmed", "item_valid:false", "key_correct:false", "question_defect", "key_defect", "parsed_model_answer", "exact-set"]) {
    assert.ok(p.includes(phrase), `qwen confirm prompt missing: ${phrase}`);
  }
});

test("DS→Qwen flow is wired into service, CLIs, evaluation, API and Model Eval UI", () => {
  const svc = read("src/workflow/services/qwen-wrong-answer-review.js");
  for (const phrase of ["runQwenWrongAnswerReview", "DS_GATE_BLOCKED", "qwen-wrong-answer-confirm", "reusedFromDsCleanAudit", "allLlmErrors"]) assert.ok(svc.includes(phrase), `service missing: ${phrase}`);
  assert.ok(read("scripts/analyze-qwen-wrong-answers.js").includes("runQwenWrongAnswerReview"));
  assert.ok(read("scripts/analyze-ds-errors.js").includes("--with-qwen") || read("scripts/analyze-ds-errors.js").includes('"with-qwen"'));
  const evalScript = read("scripts/evaluate-block-round.js");
  for (const phrase of ["runQwenWrongAnswerReview", "DS_GATE_BLOCKED", "qwen-review"]) assert.ok(evalScript.includes(phrase), `eval script missing: ${phrase}`);
  const api = read("src/web/server/api.js");
  for (const phrase of ["getQwenWrongAnswerReview", 'body.stage === "qwen"', "qwenReview"]) assert.ok(api.includes(phrase), `api missing: ${phrase}`);
  const app = read("src/web/public/app.js");
  for (const phrase of ["DS first → Qwen confirmation", "evalQwenReview", "Qwen stage locked", "Qwen stage pending"]) assert.ok(app.includes(phrase), `app missing: ${phrase}`);
  // Merge/eval tooling used to add Chapters 1–3 to the same current-scope eval.
  assert.ok(read("scripts/merge-evals.js").includes("current-question-set"));
  assert.ok(read("scripts/merge-evals.js").includes("ds-post-analysis-cache"));
  assert.ok(read("scripts/merge-supplement-rows.js").includes("replaced"));
  assert.ok(read("scripts/repair-ch1-3-ds-adjudications.js").includes("c5::qb1::base1::mc"));
  assert.ok(read("src/workflow/services/qwen-wrong-answer-review.js").includes("dsErrorCount"));
});

"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { combineVerdict } = require("../../src/workflow/services/ds-error-analysis");

const qa = { question_valid: true, answer_key_correct: true, defects: [], confidence: "high", reason: "valid" };
const aa = { model_answer_status: "incorrect", confidence: "high", reasoning_consistent: true };
const base = { critic: null, criticAttempted: false, arbitrationAttempted: true, needArb: true };

test("DS combine: arbitration says DS 'correct' but its own correct_answer differs from the parsed answer → model error, not question", () => {
  const arbitration = {
    correct_answer: ["A", "B", "C"], corrected_key: ["A", "B", "C"], ds_answer_status: "correct",
    question_valid: true, question_defect: "", confidence: "high", reason: "A, B, C true",
  };
  const v = combineVerdict(qa, aa, [], null, arbitration, {
    ...base, modelAnswer: ["A", "C"], expectedKey: ["A", "B", "C"], kind: "multiChoice", auditConflicts: [],
  });
  assert.equal(v.ds_answer_status, "incorrect", "recomputed from correct_answer vs parsed DS answer");
  assert.equal(v.fault, "model");
  assert.equal(v.question_material_defect, false);
  assert.equal(v.answer_key_correct, true);
  assert.deepEqual(v.corrected_key, ["A", "B", "C"]);
});

test("DS combine: arbitration key correction (true → false) is a question/key defect, not a phantom grading mismatch", () => {
  const arbitration = {
    correct_answer: false, corrected_key: false, ds_answer_status: "correct",
    question_valid: true, question_defect: "", confidence: "high", reason: "literal statement is false",
  };
  const v = combineVerdict(qa, aa, [], null, arbitration, {
    ...base, modelAnswer: false, expectedKey: true, kind: "trueFalse",
    auditConflicts: ["arbitration corrected key false differs from evaluated key true"],
  });
  assert.equal(v.ds_answer_status, "correct");
  assert.equal(v.fault, "question");
  assert.equal(v.subtype, "key_or_question_defect");
  assert.equal(v.question_material_defect, true);
  assert.equal(v.answer_key_correct, false);
  assert.equal(v.corrected_key, false);
  assert.equal(v.needs_manual_review, true, "key correction conflict stays reviewable");
});

test("DS combine: unchanged correct key + DS wrong → model error", () => {
  const arbitration = {
    correct_answer: true, corrected_key: true, ds_answer_status: "correct",
    question_valid: true, question_defect: "", confidence: "high", reason: "true",
  };
  const v = combineVerdict(qa, aa, [], null, arbitration, {
    ...base, modelAnswer: false, expectedKey: true, kind: "trueFalse", auditConflicts: [],
  });
  assert.equal(v.ds_answer_status, "incorrect");
  assert.equal(v.fault, "model");
  assert.equal(v.question_material_defect, false);
});

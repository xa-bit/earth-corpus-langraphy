const test = require("node:test");
const assert = require("node:assert/strict");
const { snapshotQuestionFromRow, answerPrompt, scoreAnswer, expectedKey } = require("../../scripts/evaluate-block-round");

test("double-check snapshot rebuilds TF prompt/key from the frozen result row, not current source", () => {
  const row = {
    questionId: "book::c1::q1::tf", kind: "trueFalse",
    question: "Determine whether the following statement is true or false: The frozen notation says $U$ is the absolute velocity.",
    options: [], assumptions: ["Frozen assumption."], notation: "**Notation**\n- $U$ — absolute velocity\n\n**Assumptions**\n- Frozen assumption.", referenceAnswer: "True.",
    expectedKey: true,
  };
  const q = snapshotQuestionFromRow(row);
  assert.equal(q.statement, "The frozen notation says $U$ is the absolute velocity.");
  assert.equal(q.expectedAnswer, true);
  const prompt = answerPrompt(q);
  assert.match(prompt, /The frozen notation says \$U\$ is the absolute velocity\./);
  assert.match(prompt, /\$U\$ — absolute velocity/);
  assert.match(prompt, /Frozen assumption\./);
  assert.equal(scoreAnswer(q, true).verdict, "correct");
  assert.equal(scoreAnswer(q, false).verdict, "wrong");
});

test("double-check snapshot keeps the original key and notation for choice items", () => {
  const row = {
    questionId: "book::c1::q2::mc", kind: "multiChoice", question: "Choose correct statements.",
    options: [{ label: "A", text: "a" }, { label: "B", text: "b" }, { label: "C", text: "c" }, { label: "D", text: "d" }],
    assumptions: [], notation: "old notation snapshot", referenceAnswer: "Answer: A, C. because...", expectedKey: ["A", "C"],
  };
  const q = snapshotQuestionFromRow(row);
  assert.deepEqual(expectedKey(q), ["A", "C"]);
  assert.equal(q.notation, "old notation snapshot");
  assert.match(answerPrompt(q), /old notation snapshot/);
  assert.equal(scoreAnswer(q, ["A", "C"]).verdict, "correct");
  assert.equal(scoreAnswer(q, ["C"]).verdict, "wrong");
});

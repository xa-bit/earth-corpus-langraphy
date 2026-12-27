"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { startMockLlmServer } = require("./helpers/mock-llm-server");
const { createWorkspace } = require("./helpers/workspace");
const artifacts = require("../../src/workflow/stages/artifacts");
const {
  collectEvaluationQuestions,
  runEvaluation,
  getEvaluationRun,
  getEvaluationDashboard,
  listEvaluationRuns,
  answerPrompt,
  parseObjectiveKey,
  evalCorrectOptionLabels,
  evalQuestionStem,
} = require("../../src/workflow/services/evaluation");

function seedAssessment(book, runId) {
  const forms = [
    ["qa", "How does modal amplification determine stability?", {}, "The amplification magnitude must not exceed one."],
    ["counterexample", "A scheme permits amplification magnitude 2. Analyze its long-time behavior.", { falsePremise: "Magnitude 2 is stable", expectedCorrection: "Magnitude must not exceed one" }, "The premise is false; the mode grows without bound."],
    ["trueFalse", "True or false: stability permits amplification magnitude 2.", { expectedAnswer: false, rationale: "It grows." }, "False. It grows."],
    ["singleChoice", "Select one: which condition is stable?\n\nA. Magnitude 1\nB. Magnitude 2\nC. Magnitude 3\nD. No bound", { correctOption: "A", options: [{ label: "A", text: "Magnitude 1" }] }, "Correct option: A."],
    ["multiChoice", "Select all: which magnitudes are stable?\n\nA. 0\nB. 1\nC. 2\nD. 3", { correctOptions: ["A", "B"], options: [{ label: "A", text: "0" }] }, "Correct options: A, B."],
  ];
  for (const [kind, question, extra, answer] of forms) {
    const questionId = `Book A::c47::S1::${kind}`;
    const record = {
      questionId, id: questionId, bookId: "Book A", canonicalBookId: "Book A", chunkId: "Book A::c47", chunkIndex: 47,
      chunkTitle: "Numerical stability", segmentId: "S1", assessmentKind: kind, generationType: "segment_assessment",
      questionType: "single", status: "accepted", question, assessmentMeta: { kind, ...extra },
      counterexample: kind === "counterexample" ? extra : null,
      logicContext: "Segment logic chain: bound every mode.",
      sourceParagraphs: [{ paragraphId: "p1", order: 1, text: "Every resolved mode must have amplification magnitude at most one." }],
    };
    artifacts.append(book, runId, "question", record);
    artifacts.append(book, runId, "answer", { questionId, id: questionId, status: "accepted", answer });
  }
}

test("model evaluation scores five forms, keeps counterexample annotations out of answers, and filters mistakes", async (t) => {
  const mock = await startMockLlmServer({
    customRespond(prompt, system, fallback) {
      if (prompt.includes("Start with exactly 'True' or 'False'")) return "False. Amplification above one grows.";
      if (prompt.includes("Start with exactly 'Answer: X'")) return "Answer: A. Unit amplification is stable.";
      if (prompt.includes("Start with exactly 'Answer: A, C'")) return "Answer: A, B. Both are at most one.";
      if (!prompt.includes("Model Evaluation Judge") && prompt.includes("A scheme permits amplification magnitude 2")) return "MOCK_WRONG: magnitude 2 is acceptable.";
      if (prompt.includes("Give a concise but complete scientific answer")) return "Every mode must have amplification magnitude at most one; otherwise repeated steps grow.";
      return fallback(prompt, system);
    },
  });
  t.after(() => mock.close());
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-model-eval-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const ws = createWorkspace(root);
  fs.writeFileSync(path.join(ws.outputRoot, "Book A", "Book A.md"), "# Book A\n", "utf8");
  const book = { id: "Book A", bookId: "Book A", outputDir: path.join(ws.outputRoot, "Book A", "earth corpus graphy") };
  seedAssessment(book, "segments-v1");

  const collected = collectEvaluationQuestions({ outputRoot: ws.outputRoot, bookId: "Book A", runId: "segments-v1" });
  assert.equal(collected.total, 5);
  const ce = artifacts.readQuestions(book, "segments-v1").find((q) => q.assessmentKind === "counterexample");
  assert.ok(!answerPrompt(ce, "source").includes("Magnitude 2 is stable"), "hidden annotation never enters answer prompt");
  const normal = artifacts.readQuestions(book, "segments-v1").find((q) => q.assessmentKind === "qa");
  assert.equal(
    answerPrompt(ce, "source").split("\n\n# Question")[0],
    answerPrompt(normal, "source").split("\n\n# Question")[0],
    "counterexample and normal QA use identical answering directives"
  );

  assert.equal(parseObjectiveKey("trueFalse", "False. It grows."), false);
  assert.equal(parseObjectiveKey("singleChoice", "Answer: A. Because…"), "A");
  assert.deepEqual(parseObjectiveKey("multiChoice", "Answer: A, B. Because…"), ["A", "B"]);
  assert.deepEqual(evalCorrectOptionLabels("singleChoice", "Correct option: B — because …"), ["B"]);
  assert.deepEqual(evalCorrectOptionLabels("multiChoice", "Correct options: A, B, C\n\nA is correct"), ["A", "B", "C"]);
  assert.deepEqual(evalCorrectOptionLabels("multiChoice", "Answer: A, C. A is correct"), ["A", "C"]);
  assert.deepEqual(evalCorrectOptionLabels("trueFalse", "True. Because…"), []);
  assert.equal(
    evalQuestionStem("Which relation holds?\n\nA. one\nB. two", [{ label: "A", text: "one" }, { label: "B", text: "two" }]),
    "Which relation holds?"
  );

  const modelResolver = () => ({ endpoint: mock.url, modelId: "mock-eval", apiKey: "mock", timeoutMs: 30000 });
  const result = await runEvaluation({
    outputRoot: ws.outputRoot, bookId: "Book A", runId: "segments-v1", models: ["mock-eval"], judgeModel: "mock-judge",
    temperature: 0.3, answerMode: "source", modelResolver, wait: true,
  });
  assert.equal(result.config.status, "completed");
  assert.equal(result.results.length, 5);
  assert.equal(result.summary.byModel[0].correct, 4);
  assert.equal(result.summary.byModel[0].wrong, 1);
  assert.equal(result.summary.byModel[0].averageScore, 80);
  assert.ok(result.results.some((row) => row.gradingMethod === "deterministic-key"));
  assert.ok(result.results.some((row) => row.gradingMethod === "llm-judge"));
  const ceResult = result.results.find((row) => row.kind === "counterexample");
  assert.equal(ceResult.score, 0);
  assert.equal(ceResult.detectedPremise, false);

  const richDash = getEvaluationDashboard({ outputRoot: ws.outputRoot, bookIds: ["Book A"] });
  const richRows = Object.values(richDash.latest).flatMap((cells) => Object.values(cells));
  const richWrong = richRows.find((row) => row.verdict !== "correct");
  assert.ok(richWrong && richWrong.questionHtml && richWrong.referenceAnswerHtml && richWrong.modelAnswerHtml, "wrong rows get rendered MathML HTML for the wrong-answer board");
  assert.ok(!richRows.find((row) => row.verdict === "correct").questionHtml, "correct rows stay lightweight (no rendered HTML)");
  const mistakes = getEvaluationRun({ outputRoot: ws.outputRoot, bookId: "Book A", evalId: result.config.evalId, wrongOnly: true });
  assert.equal(mistakes.results.length, 1);
  assert.equal(mistakes.results[0].kind, "counterexample");
  assert.equal(listEvaluationRuns({ outputRoot: ws.outputRoot, bookId: "Book A" }).length, 1);

  // Dashboard merges the latest result per (question, model) across runs and
  // keeps unfilled pairs absent instead of listing runs as result batches.
  const firstEvalId = result.config.evalId;
  const firstDash = getEvaluationDashboard({ outputRoot: ws.outputRoot, bookIds: ["Book A"], kinds: ["qa"] });
  assert.equal(firstDash.books.length, 1);
  assert.equal(firstDash.books[0].bookId, "Book A");
  assert.equal(firstDash.questions.length, 1);
  assert.equal(firstDash.latest[firstDash.questions[0].questionId]["mock-eval"].evalId, firstEvalId);
  const second = await runEvaluation({
    outputRoot: ws.outputRoot, bookId: "Book A", runId: "segments-v1", models: ["mock-eval"], judgeModel: "mock-judge",
    temperature: 0.3, answerMode: "source", modelResolver, wait: true, evalId: "latest-eval-override",
  });
  assert.equal(second.config.evalId, "latest-eval-override");
  const secondDash = getEvaluationDashboard({ outputRoot: ws.outputRoot, bookIds: ["Book A"], kinds: ["singleChoice"] });
  assert.equal(secondDash.evaluationRunCount, 2);
  assert.equal(secondDash.questions.length, 1, "only the selected kind is returned");
  assert.equal(secondDash.questions[0].kind, "singleChoice");
  assert.equal(secondDash.latest[secondDash.questions[0].questionId]["mock-eval"].evalId, "latest-eval-override");
  assert.equal(secondDash.latest[secondDash.questions[0].questionId]["some-unrun-model"], undefined);
});

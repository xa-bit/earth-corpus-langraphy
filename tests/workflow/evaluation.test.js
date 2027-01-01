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
      if (prompt.includes("decision process you actually used")) return JSON.stringify({ reason: "Decision process: applied the amplification-stability rule and picked the option matching it." });
      if (prompt.includes("correct_answer") || prompt.includes("marked **wrong**") || prompt.includes("was marked")) return "LEAK: prompt reveals the verdict or the key";
      if (prompt.includes("Reply with exactly one word: 'True' or 'False'")) return "True";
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
  const tfQuestion = artifacts.readQuestions(book, "segments-v1").find((q) => q.assessmentKind === "trueFalse");
  const tfPrompt = answerPrompt(tfQuestion, "closed-book");
  assert.ok(tfPrompt.includes("Do not explain or justify"), "true/false prompt asks for a choice only");
  assert.ok(!tfPrompt.includes('"reason"') && !tfPrompt.includes("justification"), "true/false prompt does not request an explanation");
  const scPrompt = answerPrompt(artifacts.readQuestions(book, "segments-v1").find((q) => q.assessmentKind === "singleChoice"), "closed-book");
  const mcPrompt = answerPrompt(artifacts.readQuestions(book, "segments-v1").find((q) => q.assessmentKind === "multiChoice"), "closed-book");
  for (const [label, prompt] of [["single-choice", scPrompt], ["multi-choice", mcPrompt]]) {
    assert.ok(prompt.includes("Do not explain or justify"), `${label} prompt asks for a choice only`);
    assert.ok(!prompt.includes('"reason"') && !prompt.includes("justification") && !prompt.includes("briefly justify"), `${label} prompt does not request a reason`);
  }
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
  assert.equal(result.summary.byModel[0].correct, 3);
  assert.equal(result.summary.byModel[0].wrong, 2);
  assert.equal(result.summary.byModel[0].averageScore, 60);
  assert.ok(result.results.some((row) => row.gradingMethod === "deterministic-key"));
  const tfWrong = result.results.find((row) => row.kind === "trueFalse");
  assert.equal(tfWrong.verdict, "wrong");
  assert.match(tfWrong.reason, /模型 true；参考 false|model true vs key false/, "backend judgment stores only the short key comparison");
  assert.ok(tfWrong.reason.length < 120, "backend judgment stays short");
  assert.ok(!tfWrong.reason.includes("Model reasoning"), "backend judgment does not concatenate model reasoning");
  assert.equal(tfWrong.wrongReason, "Decision process: applied the amplification-stability rule and picked the option matching it.", "wrong objective row gets the eval-stage decision-process record");
  assert.equal(tfWrong.wrongReasonSource, "wrong-answer-reason-v2");
  const reasonCall = tfWrong.wrongReason; // marker: prompt must not contain verdict/key leak sentinel
  assert.ok(!String(reasonCall).startsWith("LEAK"), "reason stage prompt must not reveal the verdict or the key");
  for (const row of result.results.filter((r) => r.verdict === "correct").filter((r) => ["trueFalse", "singleChoice", "multiChoice"].includes(r.kind))) {
    assert.equal(row.wrongReason, "", "correct objective rows do not get a reason");
  }
  assert.ok(result.results.some((row) => row.gradingMethod === "llm-judge"));
  const ceResult = result.results.find((row) => row.kind === "counterexample");
  assert.equal(ceResult.score, 0);
  assert.equal(ceResult.detectedPremise, false);

  const richDash = getEvaluationDashboard({ outputRoot: ws.outputRoot, bookIds: ["Book A"] });
  const richRows = Object.values(richDash.latest).flatMap((cells) => Object.values(cells));
  const richWrong = richRows.find((row) => row.verdict !== "correct");
  assert.ok(richWrong && richWrong.questionHtml && richWrong.referenceAnswerHtml && richWrong.modelAnswerHtml, "wrong rows get rendered MathML HTML for the wrong-answer board");
  const richCorrect = richRows.find((row) => row.verdict === "correct" && ["trueFalse", "singleChoice", "multiChoice"].includes(row.kind));
  assert.ok(richCorrect && richCorrect.questionHtml && richCorrect.stemHtml, "all objective rows carry rendered question HTML for the Benchmark viewer");
  const mistakes = getEvaluationRun({ outputRoot: ws.outputRoot, bookId: "Book A", evalId: result.config.evalId, wrongOnly: true });
  assert.equal(mistakes.results.length, 2);
  assert.ok(mistakes.results.some((row) => row.kind === "counterexample"));
  assert.ok(mistakes.results.some((row) => row.kind === "trueFalse" && row.wrongReason));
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

test("dashboard scopes to a current-question-set eval run and hides old question rows/models", async (t) => {
  const mock = await startMockLlmServer({
    customRespond(prompt, system, fallback) {
      if (prompt.includes("Reply with exactly one word: 'True' or 'False'")) return "False";
      if (prompt.includes("Start with exactly 'Answer: X'")) return "Answer: A. Unit amplification is stable.";
      return fallback(prompt, system);
    },
  });
  t.after(() => mock.close());
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-scope-eval-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const ws = createWorkspace(root);
  fs.writeFileSync(path.join(ws.outputRoot, "Book A", "Book A.md"), "# Book A\n", "utf8");
  const book = { id: "Book A", bookId: "Book A", outputDir: path.join(ws.outputRoot, "Book A", "earth corpus graphy") };
  seedAssessment(book, "segments-v1");
  const modelResolver = () => ({ endpoint: mock.url, modelId: "mock", apiKey: "mock", timeoutMs: 30000 });
  const result = await runEvaluation({
    outputRoot: ws.outputRoot, bookId: "Book A", runId: "segments-v1", models: ["deepseek-v4.1-flash"], judgeModel: "mock-judge",
    temperature: 0.3, answerMode: "source", modelResolver, wait: true, evalId: "scoped-eval",
  });
  const evalDir = path.join(book.outputDir, "evaluations", "scoped-eval");
  const cfgPath = path.join(evalDir, "config.json");
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
  const ids = cfg.questionIds.filter((id) => /::(trueFalse|singleChoice)$/.test(id));
  assert.equal(ids.length, 2);
  Object.assign(cfg, { evaluationScope: "current-question-set", questionSetVersion: "scope-test-v1", questionIds: ids });
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
  // A result from a model no longer in the configured registry must be hidden.
  fs.appendFileSync(path.join(evalDir, "results.jsonl"), JSON.stringify({ modelKey: "removed-free-model", questionId: ids[0], kind: "trueFalse", verdict: "wrong", score: 0, question: "old", referenceAnswer: "True", modelAnswer: "x" }) + "\n");

  const dash = getEvaluationDashboard({ outputRoot: ws.outputRoot, bookIds: ["Book A"], kinds: ["trueFalse", "singleChoice"] });
  assert.equal(dash.questions.length, 2, "only the scoped questionIds are exposed");
  assert.equal(dash.books[0].total, 2);
  assert.deepEqual(dash.books[0].counts.trueFalse, 1);
  assert.deepEqual(dash.books[0].counts.singleChoice, 1);
  assert.equal(dash.books[0].scope.evalId, "scoped-eval");
  assert.equal(dash.evaluationRunCount, 1, "historical runs are not merged while a current scope exists");
  assert.ok(dash.modelsWithResults.includes("deepseek-v4.1-flash"));
  assert.ok(!dash.modelsWithResults.includes("removed-free-model"), "removed models are filtered out");
  assert.equal(dash.latest[ids[0]]["removed-free-model"], undefined);
  assert.equal(dash.latest[ids[0]]["deepseek-v4.1-flash"].evalId, "scoped-eval");
  assert.equal(dash.questions.some((q) => q.questionId.endsWith("::multiChoice")), false, "old non-scoped questions are excluded");

  // A tiny newer same-version "current-question-set" run (e.g. a 1-question repair
  // re-eval mistakenly tagged as current) must not hijack the dashboard scope.
  const tinyDir = path.join(book.outputDir, "evaluations", "scoped-tiny");
  fs.mkdirSync(tinyDir, { recursive: true });
  fs.writeFileSync(path.join(tinyDir, "config.json"), JSON.stringify({
    evalId: "scoped-tiny", status: "completed", createdAt: new Date(Date.now() + 60000).toISOString(),
    evaluationScope: "current-question-set", questionSetVersion: "scope-test-v1",
    questionIds: [ids[0]], kinds: ["trueFalse", "singleChoice"], models: [{ key: "deepseek-v4.1-flash" }],
  }, null, 2));
  fs.writeFileSync(path.join(tinyDir, "results.jsonl"), JSON.stringify({
    modelKey: "deepseek-v4.1-flash", questionId: ids[0], kind: "trueFalse", verdict: "correct", score: 1,
    question: "tiny", referenceAnswer: "", createdAt: new Date().toISOString(),
  }) + "\n");
  const guarded = getEvaluationDashboard({ outputRoot: ws.outputRoot, bookIds: ["Book A"], kinds: ["trueFalse", "singleChoice"] });
  assert.equal(guarded.books[0].scope.evalId, "scoped-eval", "tiny newer same-version scoped run is ignored");
  assert.equal(guarded.questions.length, 2, "full scoped question set is retained");
});

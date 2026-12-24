"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { startMockLlmServer } = require("./helpers/mock-llm-server");
const { createWorkspace, mockConfig } = require("./helpers/workspace");
const { runWorkflow } = require("../../src/workflow/engine/engine");
const { EDGE_SPECS } = require("../../src/workflow/engine/workflow-graph");
const { projectRuntimeDependencyGraph } = require("../../src/workflow/services/dependency-graph");

function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, "utf8")
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));
}

function latestById(rows, key) {
  const map = new Map();
  for (const row of rows) map.set(String(row[key]), row);
  return [...map.values()];
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

test("mock end-to-end two-book workflow exercises all branches, sources, overviews and statistics", async (t) => {
  const prompts = [];
  const mock = await startMockLlmServer({
    customRespond: (prompt, system, baseRespond) => {
      prompts.push(prompt);
      return baseRespond(prompt, system);
    },
  });
  t.after(() => mock.close());
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-e2e-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const ws = createWorkspace(root);
  const config = mockConfig({
    mockUrl: mock.url,
    outputRoot: ws.outputRoot,
    inputFiles: ws.inputFiles,
    runId: "e2e-run",
  });
  const result = await runWorkflow({ cliOptions: {}, userConfig: config, quiet: true });
  assert.equal(result.exitCode, 0, JSON.stringify(result.summary.errors || [], null, 2));
  assert.equal(result.status, "completed");
  assert.equal(result.invocation.status, "completed");

  const runDir = path.join(ws.outputRoot, "earth corpus graphy", "runs", "e2e-run");
  const tasks = readJson(path.join(runDir, "tasks.json")).tasks;
  const byType = {};
  for (const task of tasks) byType[task.type] = (byType[task.type] || 0) + 1;
  const chunkCount = byType.knowledgeChunk;
  assert.ok(chunkCount >= 3, `expected at least 3 chunks, got ${chunkCount}`);
  assert.equal(byType.pairScreen, (chunkCount * (chunkCount - 1)) / 2, "pairing must be exhaustive C(N,2)");
  assert.equal(byType.pairRelation, byType.pairScreen, "mock screen retains every pair");
  assert.equal(byType.basicDedupBook, 2);
  assert.ok(byType.questionChunk === chunkCount);
  assert.ok(byType.crossSynthesis >= 1);
  assert.ok(byType.crossQuestion >= 1);
  assert.ok(byType.classifyQuestion > 0);
  assert.ok(byType.answerQuestion > 0);
  assert.ok(byType.thinkingQuestion > 0);
  assert.ok(byType.finalStatsQuestion > 0);
  const runtimeGraph = projectRuntimeDependencyGraph(tasks);
  assert.equal(runtimeGraph.nodes.length, tasks.length);
  assert.ok(runtimeGraph.edges.length > 0);
  const runtimeNodeTypes = new Map(runtimeGraph.nodes.map((node) => [node.id, node.type]));
  const declaredTypeEdges = new Set(EDGE_SPECS.map((edge) => `${edge.from}->${edge.to}`));
  for (const edge of runtimeGraph.edges) {
    const pair = `${runtimeNodeTypes.get(edge.from)}->${runtimeNodeTypes.get(edge.to)}`;
    assert.ok(declaredTypeEdges.has(pair), `runtime task dependency ${pair} must be declared in EDGE_SPECS`);
  }

  // Cross-book pairing exists and pair relations wait for both chunk knowledge tasks.
  const pairScreens = tasks.filter((task) => task.type === "pairScreen");
  const crossBookPairs = pairScreens.filter((task) => task.payload.spaceId === "cross-book");
  assert.ok(crossBookPairs.length >= 1, "cross-book pairs must be scheduled");
  const pairRelations = tasks.filter((task) => task.type === "pairRelation");
  for (const relation of pairRelations) {
    const expectedDeps = [
      `knowledge:${relation.payload.chunkAId}`,
      `knowledge:${relation.payload.chunkBId}`,
      `pairScreen:${relation.payload.pairId}`,
    ].sort();
    assert.deepEqual(relation.deps.slice().sort(), expectedDeps, "5-2 must depend on both chunks' knowledge tasks");
  }
  const pairInit = tasks.find((task) => task.type === "pairInit");
  assert.equal(pairInit.depPolicy, "all_terminal");

  const bookAOut = path.join(ws.outputRoot, "Book A", "earth corpus graphy");
  const bookBOut = path.join(ws.outputRoot, "Book B", "earth corpus graphy");
  const crossOut = path.join(ws.outputRoot, "earth corpus graphy", "cross-book");
  const finalA = latestById(readJsonl(path.join(bookAOut, "step 10-final-statistics", "e2e-run", "final-qa.jsonl")), "questionId");
  const finalB = latestById(readJsonl(path.join(bookBOut, "step 10-final-statistics", "e2e-run", "final-qa.jsonl")), "questionId");
  const finalCross = latestById(readJsonl(path.join(crossOut, "step 10-final-statistics", "e2e-run", "final-qa.jsonl")), "questionId");
  assert.ok(finalA.length > 0);
  assert.ok(finalB.length > 0);
  assert.ok(finalCross.length > 0);
  for (const row of [...finalA, ...finalB, ...finalCross]) {
    assert.ok(row.question && row.answer, "final QA must contain question and answer");
    assert.match(row.thinking, /^<think>[\s\S]*<\/think>$/, "thinking must have exactly one outer think block");
    assert.ok(row.answer_pipeline && row.answer_pipeline.stage_4, "q-a four-stage pipeline output must be retained");
    assert.ok(row.thinkingPlan && row.thinkingValidation, "qa-r stage artifacts must be retained");
    assert.ok(Array.isArray(row.classification.subjects));
    assert.ok(row.classification.subjects.length <= 2);
    for (const subject of row.classification.subjects) {
      assert.ok((subject.l2s || []).length <= 2);
    }
    assert.ok(row.lengthStats && row.lengthStats.answerChars > 0 && row.lengthStats.thinkingChars > 0);
    assert.ok(row.sourceParagraphs && row.sourceParagraphs.length > 0, "source paragraphs must survive to final QA");
  }
  for (const row of finalCross) {
    assert.equal(row.canonicalSpaceId, "cross-book");
    assert.equal(row.bookIds.length, 2);
    assert.equal(row.questionType, "cross");
    assert.ok(row.chunkAId && row.chunkBId);
    assert.ok(row.sourceParagraphsA.length > 0 && row.sourceParagraphsB.length > 0);
  }
  const finalCounterexamples = finalA.filter((row) => row.counterexample);
  assert.ok(finalCounterexamples.length > 0, "counterexample questions must reach final QA");
  for (const row of finalCounterexamples) {
    assert.ok(row.counterexampleEvaluation, "final QA must carry the answer detection evaluation");
    assert.equal(row.counterexampleEvaluation.detectedInAnswer, true);
    assert.equal(row.counterexampleEvaluation.detectedAtStage2, true);
  }
  const answerGenerationPrompts = prompts.filter(
    (p) =>
      p.includes("question-oriented scientific information extraction") ||
      p.includes("scientific knowledge enhancement and validation") ||
      p.includes("conservative technical correction audit") ||
      p.includes("Produce a complete, scientifically accurate, self-contained answer")
  );
  assert.ok(answerGenerationPrompts.length > 0);
  for (const p of answerGenerationPrompts) {
    assert.equal(
      /counterexample|false_premise|expected_correction/i.test(p),
      false,
      "the answerer must not be told that the question is a counterexample"
    );
  }
  assert.ok(
    prompts.some((p) => p.includes("Counterexample Answer Detection Judge")),
    "counterexample answers must receive a post-answer detection judgment"
  );

  // Accepted question types include both single-chunk strategies and cross questions.
  const questionsA = latestById(
    readJsonl(path.join(bookAOut, "step 04-knowledge-questions", "e2e-run", "questions.jsonl")),
    "questionId"
  ).filter((q) => q.status === "accepted");
  assert.ok(questionsA.some((q) => q.questionType === "basic"));
  assert.ok(questionsA.some((q) => q.questionType === "single"));
  assert.ok(finalCross.some((q) => q.questionType === "cross"));
  const counterexamples = questionsA.filter((q) => q.counterexample);
  assert.ok(counterexamples.length > 0, "counterexample Single questions must be generated");
  for (const q of counterexamples) {
    assert.equal(q.generationType, "individual_counterexample");
    assert.ok(q.counterexample.falsePremise);
    assert.ok(q.counterexample.whyFalse);
    assert.ok(q.counterexample.expectedCorrection);
    assert.equal(/counterexample|false premise|spot the error|trick question|wrong|incorrect|flawed/i.test(q.question), false);
  }

  // Basic dedup is restricted to Basic questions.
  const dedup = readJson(path.join(bookAOut, "step 04-knowledge-questions", "e2e-run", "basic-dedup.json"));
  assert.ok(dedup.totalBasic > 0);
  const basicIds = new Set(
    questionsA.filter((q) => q.questionType === "basic").map((q) => q.questionId)
  );
  for (const drop of dedup.droppedInfo || []) {
    if (drop.droppedId) assert.ok(basicIds.has(drop.droppedId), "dedup must only touch Basic questions");
  }

  // Overviews: two-column normal view, three-column cross view, source + formula + traceability.
  const bookOverview = fs.readFileSync(path.join(bookAOut, "overview.md"), "utf8");
  const crossOverview = fs.readFileSync(path.join(bookAOut, "overview-cross-chunks.md"), "utf8");
  assert.match(bookOverview, /width:50%/);
  assert.match(bookOverview, /<math/);
  assert.match(bookOverview, /Knowledge point/);
  assert.match(bookOverview, /Counterexample annotation \(internal\)/);
  assert.match(bookOverview, /Answer detection:/);
  assert.match(bookOverview, /<!-- chunk:/);
  assert.match(crossOverview, /width:33%/);
  assert.match(crossOverview, /Chunk A source/);
  assert.match(crossOverview, /Chunk B source/);
  assert.match(crossOverview, /Cross-chunk knowledge/);
  assert.match(crossOverview, /<!-- pair:/);
  assert.ok(fs.existsSync(path.join(bookBOut, "overview-cross-chunks.md")));
  // Cross-book records appear in both participating books' cross overviews.
  assert.match(crossOverview, /cross-book canonical record/);

  // Statistics: per-book, cross-book and overall, with charts.
  const statsA = readJson(path.join(bookAOut, "statistics", "statistics.json"));
  const statsB = readJson(path.join(bookBOut, "statistics", "statistics.json"));
  const statsCross = readJson(path.join(crossOut, "statistics", "statistics.json"));
  const overall = readJson(path.join(ws.outputRoot, "earth corpus graphy", "overall-statistics.json"));
  assert.equal(statsA.dataGeneration.finalQA, finalA.length);
  assert.equal(statsB.dataGeneration.finalQA, finalB.length);
  assert.equal(statsCross.dataGeneration.finalQA, finalCross.length);
  assert.equal(statsA.classification.finalTaggedQuestions, finalA.length);
  assert.equal(statsCross.classification.finalTaggedQuestions, finalCross.length);
  assert.equal(
    overall.dataGeneration.finalQA,
    finalA.length + finalB.length + finalCross.length,
    "cross-book QA must be counted once overall, not once per book"
  );
  assert.equal(
    overall.classification.finalTaggedQuestions,
    finalA.length + finalB.length + finalCross.length
  );
  assert.equal(statsA.relatedCrossBook.finalQA, finalCross.filter((r) => r.bookIds.includes("Book A")).length);
  assert.equal(statsB.relatedCrossBook.finalQA, finalCross.filter((r) => r.bookIds.includes("Book B")).length);
  assert.ok(statsA.dataGeneration.counterexampleQuestions > 0);
  assert.ok(statsA.dataGeneration.counterexampleAnswersDetected > 0);
  for (const dir of [bookAOut, bookBOut, crossOut]) {
    for (const file of ["question-classification.svg", "question-length.svg", "answer-length.svg", "thinking-length.svg"]) {
      assert.ok(fs.existsSync(path.join(dir, "statistics", file)), `missing chart ${file} under ${dir}`);
    }
  }
  assert.ok(fs.existsSync(path.join(ws.outputRoot, "earth corpus graphy", "overall-statistics.svg")));
  const overallMd = fs.readFileSync(path.join(ws.outputRoot, "earth corpus graphy", "overall-statistics.md"), "utf8");
  assert.match(overallMd, /Total final QA/);
  assert.match(overallMd, /Book A Statistics/);
  assert.match(overallMd, /Book B Statistics/);
  assert.match(overallMd, /Cross-book QA is stored once/);

  // Core run state JSON remains path-based rather than embedding large text.
  const runState = readJson(path.join(runDir, "run-state.json"));
  assert.equal(runState.status, "completed");
  assert.ok(runState.artifactPaths && runState.artifactPaths.runStateFile);
  assert.ok(!JSON.stringify(runState).includes("Mock scientific knowledge derived"), "run state must not contain corpus text");
});

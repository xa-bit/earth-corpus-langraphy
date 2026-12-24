"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { startMockLlmServer } = require("./helpers/mock-llm-server");
const { createWorkspace, mockConfig } = require("./helpers/workspace");
const { runWorkflow } = require("../../src/workflow/engine/engine");

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function readJsonl(file) {
  return fs
    .readFileSync(file, "utf8")
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));
}

function latestBy(rows, key) {
  const map = new Map();
  for (const row of rows) map.set(String(row[key]), row);
  return [...map.values()];
}

test("stage, task, resume and artifact-override modes operate on an existing run", async (t) => {
  const mock = await startMockLlmServer();
  t.after(() => mock.close());
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-modes-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const ws = createWorkspace(root);
  const config = mockConfig({
    mockUrl: mock.url,
    outputRoot: ws.outputRoot,
    inputFiles: ws.inputFiles,
    runId: "modes-run",
  });
  const full = await runWorkflow({ cliOptions: {}, userConfig: config, quiet: true });
  assert.equal(full.exitCode, 0, JSON.stringify(full.summary.errors || [], null, 2));
  assert.equal(full.status, "completed");

  const runDir = path.join(ws.outputRoot, "earth corpus graphy", "runs", "modes-run");
  const tasksFile = path.join(runDir, "tasks.json");
  const taskSnapshot = () => readJson(tasksFile).tasks;
  const taskById = (id) => taskSnapshot().find((task) => task.id === id);

  const sharedConfig = { models: config.models, modelAssignments: config.modelAssignments };
  const stage = await runWorkflow({
    cliOptions: {
      mode: "stage",
      runId: "modes-run",
      outputRoot: ws.outputRoot,
      fromStep: 7,
      toStep: 9,
    },
    userConfig: sharedConfig,
    quiet: true,
  });
  assert.equal(stage.exitCode, 0, JSON.stringify(stage.summary.errors || [], null, 2));
  assert.equal(stage.status, "partial");
  assert.equal(stage.invocation.status, "completed");
  const afterStage = taskSnapshot();
  assert.ok(afterStage.filter((task) => task.type === "answerQuestion").every((task) => task.status === "succeeded"));
  assert.ok(afterStage.filter((task) => task.type === "thinkingQuestion").every((task) => task.status === "succeeded"));
  assert.ok(afterStage.filter((task) => task.type === "finalStatsQuestion").every((task) => task.status === "pending"));
  assert.ok(afterStage.filter((task) => task.type === "classifyQuestion").every((task) => task.status === "succeeded"));

  // Resume without re-supplying input: run metadata is restored from manifest.json.
  const resume = await runWorkflow({
    cliOptions: { mode: "resume", runId: "modes-run", outputRoot: ws.outputRoot },
    userConfig: sharedConfig,
    quiet: true,
  });
  assert.equal(resume.exitCode, 0, JSON.stringify(resume.summary.errors || [], null, 2));
  assert.equal(resume.status, "completed");
  assert.ok(taskSnapshot().every((task) => task.status === "succeeded"));

  // Task mode: re-run exactly one answer task; descendants become pending, others stay succeeded.
  const answerTask = taskSnapshot().find((task) => task.type === "answerQuestion");
  assert.ok(answerTask);
  const taskRun = await runWorkflow({
    cliOptions: {
      mode: "task",
      runId: "modes-run",
      outputRoot: ws.outputRoot,
      node: "answerQuestion",
      taskIds: [answerTask.id],
    },
    userConfig: sharedConfig,
    quiet: true,
  });
  assert.equal(taskRun.exitCode, 0, JSON.stringify(taskRun.summary.errors || [], null, 2));
  assert.equal(taskRun.status, "partial");
  assert.equal(taskRun.invocation.status, "completed");
  assert.equal(taskById(answerTask.id).status, "succeeded");
  assert.ok(taskSnapshot().filter((task) => task.type === "thinkingQuestion").some((task) => task.status === "pending"));
  assert.ok(taskSnapshot().filter((task) => task.type === "finalStatsQuestion").some((task) => task.status === "pending"));

  const resumeAgain = await runWorkflow({
    cliOptions: { mode: "resume", runId: "modes-run", outputRoot: ws.outputRoot },
    userConfig: sharedConfig,
    quiet: true,
  });
  assert.equal(resumeAgain.exitCode, 0, JSON.stringify(resumeAgain.summary.errors || [], null, 2));
  assert.equal(resumeAgain.status, "completed");

  // Artifact override: edit one accepted knowledge point, let only related downstream tasks rerun.
  const bookAOut = path.join(ws.outputRoot, "Book A", "earth corpus graphy");
  const knowledgeFile = path.join(bookAOut, "step 04-knowledge-questions", "modes-run", "knowledge.jsonl");
  const knowledge = latestBy(readJsonl(knowledgeFile), "knowledgeId").filter((k) => k.status === "accepted");
  assert.ok(knowledge.length > 0);
  const chosen = knowledge[0];
  const edited = { ...chosen, proposition: `MANUAL OVERRIDE: ${chosen.proposition}` };
  const overrideFile = path.join(root, "edited-knowledge.jsonl");
  fs.writeFileSync(overrideFile, JSON.stringify(edited) + "\n", "utf8");

  const beforeOverride = taskSnapshot();
  const affectedChunk = chosen.chunkId;
  const knowledgeTaskBefore = beforeOverride.find((task) => task.id === `knowledge:${affectedChunk}`);
  const questionTaskBefore = beforeOverride.find((task) => task.id === `question:${affectedChunk}`);
  const unrelatedQuestionTask = beforeOverride.find(
    (task) => task.type === "questionChunk" && task.payload.chunkId !== affectedChunk
  );

  const overridden = await runWorkflow({
    cliOptions: {
      mode: "resume",
      runId: "modes-run",
      outputRoot: ws.outputRoot,
      artifactOverrides: { knowledge: overrideFile },
    },
    userConfig: sharedConfig,
    quiet: true,
  });
  assert.equal(overridden.exitCode, 0, JSON.stringify(overridden.summary.errors || [], null, 2));
  assert.equal(overridden.status, "completed");
  const afterOverride = taskSnapshot();
  assert.equal(afterOverride.find((task) => task.id === `knowledge:${affectedChunk}`).attempts, knowledgeTaskBefore.attempts);
  assert.ok(
    afterOverride.find((task) => task.id === `question:${affectedChunk}`).updatedAt > questionTaskBefore.updatedAt,
    "the affected question task must have been reset and rerun"
  );
  if (unrelatedQuestionTask) {
    assert.equal(
      afterOverride.find((task) => task.id === unrelatedQuestionTask.id).attempts,
      unrelatedQuestionTask.attempts
    );
  }
  const overview = fs.readFileSync(path.join(bookAOut, "overview.md"), "utf8");
  assert.match(overview, /MANUAL OVERRIDE/);
  const finalRows = latestBy(
    readJsonl(path.join(bookAOut, "step 10-final-statistics", "modes-run", "final-qa.jsonl")),
    "questionId"
  );
  assert.ok(finalRows.every((row) => row.status === "completed"));
  assert.ok(finalRows.some((row) => JSON.stringify(row).includes("MANUAL OVERRIDE")));
});

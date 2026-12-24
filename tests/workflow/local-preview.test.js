"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { startMockLlmServer } = require("./helpers/mock-llm-server");
const { createWorkspace, mockConfig, BOOK_A, BOOK_B } = require("./helpers/workspace");
const { runWorkflow } = require("../../src/workflow/engine/engine");
const { getLocalPreview } = require("../../src/workflow/services/local-preview");

test("local stage preview shows placeholders, all-stage data and is independent per chunk", async (t) => {
  const mock = await startMockLlmServer();
  t.after(() => mock.close());
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-local-preview-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const ws = createWorkspace(root);

  // The real try/book layout has the original Markdown under each book folder.
  fs.writeFileSync(path.join(ws.outputRoot, "Book A", "Book A.md"), BOOK_A, "utf8");
  fs.writeFileSync(path.join(ws.outputRoot, "Book B", "Book B.md"), BOOK_B, "utf8");

  const before = getLocalPreview({ outputRoot: ws.outputRoot, bookId: "Book A" });
  assert.equal(before.books.length, 2);
  assert.equal(before.book.runId, null);
  assert.ok(before.stages.every((stage) => stage.status === "pending"));
  assert.equal(before.chunk, null);

  const config = mockConfig({
    mockUrl: mock.url,
    outputRoot: ws.outputRoot,
    inputFiles: ws.inputFiles,
    runId: "preview-run",
  });
  const full = await runWorkflow({ cliOptions: {}, userConfig: config, quiet: true });
  assert.equal(full.exitCode, 0, JSON.stringify(full.summary.errors || [], null, 2));

  const preview = getLocalPreview({ outputRoot: ws.outputRoot, bookId: "Book A" });
  assert.equal(preview.book.runId, "preview-run");
  assert.ok(preview.book.chunks.length > 1);
  assert.ok(preview.chunk);
  assert.ok(preview.chunk.knowledge.length > 0);
  assert.ok(preview.chunk.questions.length > 0);
  assert.ok(preview.chunk.answers.length > 0);
  assert.ok(preview.chunk.thinking.length > 0);

  const tasksFile = path.join(ws.outputRoot, "earth corpus graphy", "runs", "preview-run", "tasks.json");
  const taskRows = () => JSON.parse(fs.readFileSync(tasksFile, "utf8")).tasks;
  const chunkId = preview.chunk.chunkId;
  const otherChunkTask = taskRows().find(
    (task) => task.type === "knowledgeChunk" && task.bookId === "Book A" && task.payload.chunkId !== chunkId
  );
  assert.ok(otherChunkTask);
  const otherBefore = { status: otherChunkTask.status, result: otherChunkTask.result };

  const scoped = await runWorkflow({
    cliOptions: {
      mode: "task",
      runId: "preview-run",
      outputRoot: ws.outputRoot,
      node: "knowledgeChunk",
      bookId: "Book A",
      chunkId: "1",
    },
    userConfig: { models: config.models, modelAssignments: config.modelAssignments },
    quiet: true,
  });
  assert.equal(scoped.exitCode, 0, JSON.stringify(scoped.summary.errors || [], null, 2));
  const afterTask = taskRows().find((task) => task.type === "knowledgeChunk" && task.payload.chunkId === "Book A::c1");
  assert.equal(afterTask.status, "succeeded");
  const otherAfter = taskRows().find((task) => task.id === otherChunkTask.id);
  assert.equal(otherAfter.status, otherBefore.status);
  assert.equal(otherAfter.result.acceptedIds.length, otherBefore.result.acceptedIds.length);
  const after = getLocalPreview({ outputRoot: ws.outputRoot, bookId: "Book A", chunkId: "1" });
  assert.equal(after.chunk.chunkId, "Book A::c1");
  assert.equal(after.chunk.knowledge.length, afterTask.result.acceptedIds.length);

  const singleOnly = await runWorkflow({
    cliOptions: {
      mode: "task",
      runId: "preview-run",
      outputRoot: ws.outputRoot,
      node: "questionChunk",
      bookId: "Book A",
      chunkId: "1",
    },
    userConfig: {
      models: config.models,
      modelAssignments: config.modelAssignments,
      question: { basic: false, single: true, counterexample: false, maxQuestionsPerChunk: 1 },
    },
    quiet: true,
  });
  assert.equal(singleOnly.exitCode, 0, JSON.stringify(singleOnly.summary.errors || [], null, 2));
  const afterSingle = getLocalPreview({ outputRoot: ws.outputRoot, bookId: "Book A", chunkId: "1" });
  assert.equal(afterSingle.chunk.questions.length, 1);
  assert.equal(afterSingle.chunk.questions[0].questionType, "single");
});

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
const { loadManifest, getArtifactRows } = require("../../src/workflow/services/run-artifacts");
const { getLocalReview } = require("../../src/workflow/services/book-review");
const { writeChunkPreviews, chunkPreviewFile } = require("../../src/workflow/services/chunk-preview");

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
  const reviewFile = path.join(ws.outputRoot, "Book A", "earth corpus graphy", "review.md");
  assert.ok(fs.existsSync(reviewFile), "run finalization should write review.md");
  assert.match(fs.readFileSync(reviewFile, "utf8"), /Artifact Review/);
  const reviewState = getLocalReview({ outputRoot: ws.outputRoot, bookId: "Book A" });
  assert.ok(reviewState.review && reviewState.docs.some((doc) => doc.id === "review"));

  const preview = getLocalPreview({ outputRoot: ws.outputRoot, bookId: "Book A" });
  assert.equal(preview.book.runId, "preview-run");
  assert.ok(preview.book.chunks.length > 1);
  assert.ok(preview.chunk);
  assert.ok(preview.chunk.knowledge.length > 0);
  assert.ok(preview.chunk.questions.length > 0);
  assert.ok(preview.chunk.answers.length > 0);
  assert.ok(preview.chunk.thinking.length > 0);

  // Artifacts chunks use summary rows first, then one full detail on demand.
  const manifest = loadManifest(ws.outputRoot, "preview-run");
  const bookSpace = manifest.books.find((b) => b.bookId === "Book A");
  const autoPreview = chunkPreviewFile(bookSpace, preview.chunk.chunkId);
  assert.ok(fs.existsSync(autoPreview), "run finalization should write per-chunk preview files");
  const previewHtml = fs.readFileSync(autoPreview, "utf8");
  assert.match(previewHtml, /Chunk 内问题/);
  assert.match(previewHtml, /跨 chunk 问题/);
  assert.match(previewHtml, /原文/);
  assert.match(previewHtml, /Answer/);
  assert.match(previewHtml, /Thinking/);
  assert.equal(
    fs.readdirSync(path.dirname(autoPreview)).filter((name) => name.endsWith(".html")).length,
    preview.book.chunks.length
  );
  const chunkSummary = getArtifactRows(manifest, "preview-run", "chunks", { view: "summary", limit: 500 });
  assert.ok(chunkSummary.rows.length > 1);
  assert.equal(Object.hasOwn(chunkSummary.rows[0], "content"), false);
  assert.ok(chunkSummary.rows[0].contentPreview);
  const chunkDetail = getArtifactRows(manifest, "preview-run", "chunks", {
    chunkId: preview.chunk.chunkId,
    limit: 1,
  });
  assert.equal(chunkDetail.rows.length, 1);
  assert.equal(chunkDetail.rows[0].chunkId, preview.chunk.chunkId);
  assert.ok(chunkDetail.rows[0].content);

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

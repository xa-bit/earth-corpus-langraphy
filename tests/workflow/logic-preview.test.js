"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { getLogicFirstPreview } = require("../../src/workflow/services/logic-preview");
const { getLocalPreview } = require("../../src/workflow/services/local-preview");
const { createWebServer } = require("../../src/web/server/index");
const { createWorkflowService } = require("../../src/workflow/service/workflow-service");

const PIPELINE_ROOT = path.resolve(__dirname, "..", "..");

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2), "utf8");
}

function writeJsonl(file, rows) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, rows.map((row) => JSON.stringify(row)).join("\n") + "\n", "utf8");
}

function makeChunk(chunkId, order, title, count) {
  return {
    chunkId,
    order,
    title,
    charLen: count * 100,
    paragraphs: Array.from({ length: count }, (_, index) => ({
      paragraphId: `${chunkId}::p${index + 1}`,
      order: index + 1,
      text: `Paragraph ${index + 1} of ${title}`,
    })),
  };
}

function writeLogicArtifacts(outputDir, runId, chunks, logicChunkIds) {
  const titlesDir = path.join(outputDir, "step 03-titles", runId);
  const qaDir = path.join(outputDir, "step 04-knowledge-questions", runId);
  writeJsonl(path.join(titlesDir, "chunks.jsonl"), chunks);
  writeJsonl(
    path.join(titlesDir, "book-framework.jsonl"),
    [{
      frameworkId: "framework-1",
      bookId: "Book A",
      runId,
      schemaVersion: "book-framework-v3-narrative",
      status: "accepted",
      bookPurpose: "Teach numerical diffusion.",
      readerCapability: "Calculus",
      globalLogic: ["第一步：扩散\\n目的是理解扩散；为了目的，需要讲解输运；因此，第5章讲述扩散。"],
      chapterFramework: [{
        chapter: "Ch 5",
        role: "为了讲清楚扩散输运，本章将介绍数值格式与稳定性。",
        sectionLogic: [{ section: "5.4 Numerical stability analysis", logic: "先引入方法，再推导稳定性限制。" }],
        chunkIds: chunks.map((c) => c.chunkId),
      }],
      chunkRoles: chunks.map((c) => ({
        chunkId: c.chunkId, order: c.order, title: c.title, chapter: "Ch 5",
        roleInChapter: `Role ${c.order}`, roleInBook: `Book role ${c.order}`, mainThread: `Thread ${c.order}`,
      })),
    }]
  );
  writeJsonl(
    path.join(qaDir, "chunk-logic.jsonl"),
    chunks.filter((c) => logicChunkIds.includes(c.chunkId)).map((c) => ({
      logicId: `logic-${c.order}`,
      chunkId: c.chunkId,
      chunkTitle: c.title,
      status: "accepted",
      schemaVersion: "chunk-narrative-logic-v1",
      chunkRoleConfirmed: `Actual role ${c.order}`,
      chapterRole: "为了讲清楚扩散输运，本章将介绍数值格式与稳定性。",
      mainTheme: `Main theme ${c.order}`,
      assignedChunkRole: { mainThread: `Thread ${c.order}` },
      narrativeChain: ["Step 1: setup", "Step 2: derive", "Step 3: criterion"],
      segmentMap: [{
        segmentId: "S1",
        startParagraphId: c.paragraphs[0].paragraphId,
        endParagraphId: c.paragraphs[c.paragraphs.length - 1].paragraphId,
        startOrder: 1,
        endOrder: c.paragraphs.length,
        paragraphIds: c.paragraphs.map((p) => p.paragraphId),
        role: "Introduce and derive the criterion",
        summary: "Summarizes the whole segment",
        transition: "Leads to next chunk",
      }],
      narrativeFeatures: ["Derivation follows definition"],
    }))
  );
  const tasksFile = path.join(path.dirname(path.dirname(outputDir)), "earth corpus graphy", "runs", runId, "tasks.json");
  const existing = fs.existsSync(tasksFile) ? JSON.parse(fs.readFileSync(tasksFile, "utf8")) : { tasks: [] };
  for (const c of chunks) {
    existing.tasks.push({ id: `lc-${c.chunkId}`, type: "logicChunk", payload: { chunkId: c.chunkId }, status: "succeeded", result: {} });
  }
  writeJson(tasksFile, existing);
}

test("logic preview returns book/chapter logic only; Local Stage serves chunk narrative logic", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-logic-preview-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const outputRoot = path.join(root, "output");
  const bookDir = path.join(outputRoot, "Book A");
  const outputDir = path.join(bookDir, "earth corpus graphy");
  fs.mkdirSync(bookDir, { recursive: true });
  fs.writeFileSync(path.join(outputRoot, "Book A.md"), "# Book A\n\nText\n", "utf8");

  const chunks = [
    makeChunk("Book A::c47", 47, "5.3 One-dimensional numerical scheme", 3),
    makeChunk("Book A::c48", 48, "5.4 Numerical stability analysis", 2),
  ];
  writeLogicArtifacts(outputDir, "logic-run", chunks, ["Book A::c47", "Book A::c48"]);

  const legacyManifest = {
    createdAt: "2026-12-24T00:00:00.000Z",
    books: [{ bookId: "Book A", inputPath: path.join(outputRoot, "Book A.md"), bookDir, outputDir }],
  };
  writeJsonl(path.join(outputDir, "step 03-titles", "legacy-run", "chunks.jsonl"), chunks);
  writeJson(path.join(outputRoot, "earth corpus graphy", "runs", "legacy-run", "manifest.json"), legacyManifest);
  writeJson(path.join(outputRoot, "earth corpus graphy", "runs", "legacy-run", "run-state.json"), { status: "completed", updatedAt: "2026-12-24T01:00:00.000Z" });

  const logicManifest = {
    createdAt: "2026-12-23T00:00:00.000Z",
    books: [{ bookId: "Book A", inputPath: path.join(outputRoot, "Book A.md"), bookDir, outputDir }],
  };
  writeJson(path.join(outputRoot, "earth corpus graphy", "runs", "logic-run", "manifest.json"), logicManifest);
  writeJson(path.join(outputRoot, "earth corpus graphy", "runs", "logic-run", "run-state.json"), { status: "completed", updatedAt: "2026-12-23T01:00:00.000Z" });

  // Logic Understanding service: book framework and chapters only, never chunk logic.
  const preview = getLogicFirstPreview({ outputRoot });
  assert.equal(preview.book.runId, "logic-run");
  assert.equal(preview.book.framework.roleCount, 2);
  assert.equal(preview.book.framework.chapterFramework[0].role, "为了讲清楚扩散输运，本章将介绍数值格式与稳定性。");
  assert.equal(preview.book.framework.chapterFramework[0].sectionLogic.length, 1);
  assert.equal(preview.book.framework.chapterFramework[0].chunkCount, 2);
  assert.equal(preview.logic, undefined);
  assert.equal(preview.chunks, undefined);
  assert.equal(preview.sourceParagraphs, undefined);

  const legacyPreview = getLogicFirstPreview({ outputRoot, runId: "legacy-run" });
  assert.equal(legacyPreview.book.runId, "legacy-run");
  assert.equal(legacyPreview.book.framework, null);

  // Local Stage service: explicit runId selection + narrativeLogic with source text.
  const localLogic = getLocalPreview({ outputRoot, runId: "logic-run", bookId: "Book A", chunkId: "Book A::c48" });
  assert.equal(localLogic.book.runId, "logic-run");
  assert.equal(localLogic.book.runs.length, 2);
  assert.equal(localLogic.chunk.chunkId, "Book A::c48");
  assert.ok(localLogic.chunk.narrativeLogic);
  assert.equal(localLogic.chunk.narrativeLogic.mainTheme, "Main theme 48");
  assert.equal(localLogic.chunk.narrativeLogic.segmentMap.length, 1);
  assert.equal(localLogic.chunk.narrativeLogic.segmentMap[0].startParagraphId, "Book A::c48::p1");
  assert.ok(localLogic.chunk.narrativeLogic.segmentMap[0].text.includes("Paragraph 2 of"));

  const localLegacy = getLocalPreview({ outputRoot, runId: "legacy-run", bookId: "Book A", chunkId: "Book A::c48" });
  assert.equal(localLegacy.book.runId, "legacy-run");
  assert.equal(localLegacy.chunk.narrativeLogic, null);

  // Reject manifests pointing outside outputRoot without breaking other books.
  const outsideDir = path.join(root, "outside");
  writeLogicArtifacts(outsideDir, "escape-run", chunks, []);
  writeJson(path.join(outputRoot, "earth corpus graphy", "runs", "escape-run", "manifest.json"), {
    createdAt: "2026-12-25T00:00:00.000Z",
    books: [{ bookId: "Escape Book", inputPath: path.join(outputRoot, "Escape.md"), bookDir: path.join(root, "outside-book"), outputDir: outsideDir }],
  });
  const escapePreview = getLogicFirstPreview({ outputRoot, bookId: "Escape Book" });
  assert.equal(escapePreview.book.framework, null);
  const safePreview = getLogicFirstPreview({ outputRoot });
  assert.equal(safePreview.book.bookId, "Book A");
});

test("logic preview HTTP endpoint returns payload and rejects disallowed root", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-logic-preview-http-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const outputRoot = path.join(root, "output");
  const bookDir = path.join(outputRoot, "Book A");
  const outputDir = path.join(bookDir, "earth corpus graphy");
  const chunks = [makeChunk("Book A::c48", 48, "5.4 Numerical stability analysis", 2)];
  writeLogicArtifacts(outputDir, "logic-run", chunks, ["Book A::c48"]);
  writeJson(path.join(outputRoot, "earth corpus graphy", "runs", "logic-run", "manifest.json"), {
    createdAt: "2026-12-25T00:00:00.000Z",
    books: [{ bookId: "Book A", inputPath: path.join(outputRoot, "Book A.md"), bookDir, outputDir }],
  });
  writeJson(path.join(outputRoot, "earth corpus graphy", "runs", "logic-run", "run-state.json"), { status: "completed", updatedAt: "2026-12-25T01:00:00.000Z" });

  const dataDir = path.join(root, "web-data");
  fs.mkdirSync(dataDir, { recursive: true });
  const service = createWorkflowService({ dataDir });
  const webSettings = {
    host: "127.0.0.1",
    port: 0,
    token: "",
    maxBodyBytes: 1048576,
    allowedRoots: [root],
    repoRoot: PIPELINE_ROOT,
    loopback: true,
    help: false,
  };
  const { server } = createWebServer({ webSettings, service, dataDir });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;

  const res = await fetch(`${base}/api/logic-preview?outputRoot=${encodeURIComponent(outputRoot)}&chunk=48`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.book.runId, "logic-run");
  assert.equal(body.book.framework.chapterFramework[0].sectionLogic[0].section, "5.4 Numerical stability analysis");
  assert.equal(body.logic, undefined);

  const forbidden = await fetch(`${base}/api/logic-preview?outputRoot=${encodeURIComponent(os.tmpdir())}`);
  assert.ok([400, 403].includes(forbidden.status));
});

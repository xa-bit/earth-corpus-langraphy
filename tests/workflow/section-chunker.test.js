"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { buildSectionChunks } = require("../../src/workflow/services/section-chunker");
const { chunkBook, titleBook, isPreviewOnlyChunk } = require("../../src/workflow/stages/prep");
const { previewHtml } = require("../../src/workflow/services/chunk-preview");
const { stepDir } = require("../../src/workflow/paths");
const { readJsonl, readJson, writeJson } = require("../../src/workflow/services/store");

const P = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. ".repeat(25);
function sectionMarkdown() {
  return [
    "# Test Book",
    "",
    "Front matter that must never be processed. Contents listing and preface.",
    "",
    "## Chapter 1",
    "## 1 First Steps",
    "Chapter one introduction attached to the first section.",
    "",
    "### 1.1 Large Section",
    P,
    "",
    "### 1.2 Tiny Section",
    "Too short to be treated as professional instruction.",
    "",
    "### 1.3 Another Large Section",
    P,
    "",
    "### 1.3. ANOTHER LARGE SECTION",
    "Duplicate heading text stays inside the first 1.3 span.",
    "",
    "### Analytical Problems",
    "Exercise 1.1: compute the result for the first chapter.",
    "",
    "### Numerical Exercises",
    "Exercise 1.2: run the numerical check.",
    "",
    "## Chapter 2",
    "## 2 Second Steps",
    "Chapter two introduction.",
    "",
    "### 2.1 Two Large Section",
    P,
    "",
    "### 2.2 Another Tiny",
    "Tiny.",
    "",
    "## Appendix A. Useful Formulae",
    "### A.1 Tiny Appendix Section",
    "Very short appendix note.",
    "",
    "### A.2 Large Appendix Section",
    P,
    "",
    "## REFERENCES",
    "Reference entry one. Reference entry two.",
  ].join("\n");
}

test("section chunker emits one chunk per unique numbered section and one preview-only bucket", () => {
  const sourceText = sectionMarkdown();
  const result = buildSectionChunks({ bookId: "Test Book", sourceText, skipBelowChars: 1000 });
  const processable = result.processableChunks;
  assert.equal(processable.length, 4, "1.1, 1.3, 2.1, A.2 (and no duplicates/exercises/short sections)");
  assert.deepEqual(processable.map((c) => c.title), [
    "1.1 Large Section",
    "1.3 Another Large Section",
    "2.1 Two Large Section",
    "A.2 Large Appendix Section",
  ].slice(0, processable.length));
  assert.equal(processable.filter((c) => c.title.startsWith("1.3")).length, 1, "duplicate heading is not a second chunk");
  assert.ok(processable.every((c) => c.charLen >= 1000 && c.processable === true && c.previewOnly === false));
  assert.ok(processable.every((c) => sourceText.slice(c.sourceStartOffset, c.sourceEndOffset) === c.content), "source offsets round-trip to content");
  assert.match(processable[0].content, /^## Chapter 1[\s\S]*Chapter one introduction/, "chapter intro joins the first section chunk");
  assert.match(processable[1].content, /Duplicate heading text stays inside the first 1\.3 span/);

  const previewOnly = result.chunks.filter(isPreviewOnlyChunk);
  assert.equal(previewOnly.length, 1, "all skipped material is grouped into exactly one preview-only chunk");
  const skip = previewOnly[0];
  assert.equal(skip.processable, false);
  assert.equal(skip.previewOnly, true);
  assert.equal(skip.order, result.chunks.length, "preview-only bucket is appended after processable chunks");
  assert.deepEqual(skip.skipReasons.sort(), ["back-matter", "exercise", "front-matter", "short-section"].sort());
  assert.equal(skip.skipCounts["short-section"], 3, "1.2, 2.2, A.1");
  assert.equal(skip.skipCounts.exercise, 2, "Analytical Problems + Numerical Exercises");
  assert.equal(skip.skipCounts["front-matter"], 1);
  assert.equal(skip.skipCounts["back-matter"], 1);
  assert.equal(skip.skipMembers.length, 7);
  assert.ok(skip.skipMembers.some((m) => m.title.startsWith("1.2 Tiny Section") && m.chars < 1000));
  assert.ok(skip.skipMembers.some((m) => m.reason === "exercise" && /Exercise 1\.1/.test(m.text)));
  assert.ok(skip.skipMembers.some((m) => m.reason === "back-matter" && /Reference entry/.test(m.text)));
  assert.equal(skip.skipMembers.some((m) => /1\.1 Large Section/.test(m.title)), false);
  for (const c of processable) {
    assert.equal(c.content.includes("Exercise 1.1"), false, "exercise text is not left inside a processable section");
    assert.equal(c.content.includes("Front matter that must never be processed"), false, "front matter is removed from processable chunks");
  }
  assert.equal(result.stats.totalChunks, 5);
  assert.equal(result.stats.processableChunks, 4);
  assert.equal(result.stats.previewOnlyChunks, 1);
  assert.equal(result.coverage.gaps.every((g) => sourceText.slice(g.startOffset, g.endOffset).trim() === ""), true, "only whitespace may sit between covered spans");
  assert.equal(result.coverage.coveredChars + result.coverage.gaps.reduce((n, g) => n + g.chars, 0), sourceText.length);
});

test("threshold is strict: exactly 1000-character sections stay processable, 999-character sections go to preview-only", () => {
  const prefix = "## Chapter 1\n## 1 One\n### 1.1 Exact\n";
  const exactContent = `${prefix}${"a".repeat(1000 - prefix.length)}`;
  const shortContent = `${exactContent}\n\n### 1.2 Short\n${"b".repeat(999 - "### 1.2 Short\n".length)}`;
  const rExact = buildSectionChunks({ bookId: "B", sourceText: exactContent, skipBelowChars: 1000 });
  assert.equal(rExact.processableChunks.length, 1);
  assert.equal(rExact.processableChunks[0].charLen, 1000);
  const rShort = buildSectionChunks({ bookId: "B", sourceText: shortContent, skipBelowChars: 1000 });
  assert.equal(rShort.processableChunks.length, 1);
  assert.equal(rShort.previewOnlyChunk.skipCounts["short-section"], 1);
  assert.equal(rShort.previewOnlyChunk.skipMembers.find((m) => m.reason === "short-section").chars, 999);
  assert.equal(shortContent.length > 1000, true);
});

test("chunkBook section mode writes the proposal and titleBook never dispatches the preview-only chunk", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-section-chunker-"));
  try {
    const book = {
      id: "Book A",
      bookId: "Book A",
      outputDir: path.join(root, "Book A", "earth corpus graphy"),
      bookDir: path.join(root, "Book A"),
      inputPath: path.join(root, "Book A", "Book A.md"),
    };
    fs.mkdirSync(book.bookDir, { recursive: true });
    fs.writeFileSync(book.inputPath, "# Book A\n", "utf8");
    const cleanDir = stepDir(book, 1, "section-run");
    const cleanedPath = path.join(cleanDir, "Book A-processed.md");
    fs.writeFileSync(cleanedPath, sectionMarkdown(), "utf8");
    writeJson(path.join(cleanDir, "clean.json"), { bookId: "Book A", inputPath: book.inputPath, cleanedPath, cleanedHash: "test", proseOnly: true });

    const logs = [];
    const logger = { withStage: () => ({ info: () => {}, success: (m) => logs.push(m), warn: () => {} }) };
    const ctx = {
      runId: "section-run",
      config: { chunk: { splitMode: "section", skipBelowChars: 1000 }, logicFirst: { enabled: false } },
      bookSpace: () => book,
      logger,
    };
    await chunkBook({ bookId: "Book A" }, ctx);
    const step2 = stepDir(book, 2, "section-run");
    const chunks = readJsonl(path.join(step2, "chunks-raw.jsonl"));
    assert.equal(chunks.length, 5);
    assert.equal(chunks.filter((c) => c.previewOnly).length, 1);
    assert.equal(chunks.filter((c) => isPreviewOnlyChunk(c)).length, 1);
    const manifest = readJson(path.join(step2, "chunk-manifest.json"), null);
    assert.equal(manifest.settings.splitMode, "section");
    assert.equal(manifest.settings.skipBelowChars, 1000);
    assert.equal(manifest.processableCount, 4);
    assert.equal(manifest.previewOnlyCount, 1);
    assert.match(logs.join(" "), /4 section chunks \+ 1 preview-only chunk/);

    const added = [];
    ctx.tasks = { add: (t) => added.push(t), addMany: (ts) => added.push(...ts) };
    ctx.outputs = null;
    await titleBook({ id: "title-book", bookId: "Book A" }, ctx);
    const skipChunk = chunks.find(isPreviewOnlyChunk);
    assert.ok(added.length > 0);
    assert.equal(added.some((t) => t.payload?.chunkId === skipChunk.chunkId), false, "no task may target the preview-only chunk");
    assert.equal(added.filter((t) => t.type === "knowledgeChunk").length, 4);
    assert.equal(added.filter((t) => t.type === "questionChunk").length, 4);
    const titled = readJsonl(path.join(stepDir(book, 3, "section-run"), "chunks.jsonl"));
    const titleSkip = titled.find(isPreviewOnlyChunk);
    assert.equal(titleSkip.title, "Preview only — short sections, exercises & front/back matter");
    assert.match((titled.find((c) => (c.sectionPath || [])[0] === "1.1 Large Section") || {}).title, /Section 1\.1 Large Section/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("review previews: preview-only bucket and source-only section pages are distinct and readable", () => {
  const result = buildSectionChunks({ bookId: "Test Book", sourceText: sectionMarkdown(), skipBelowChars: 1000 });
  const skip = result.previewOnlyChunk;
  const skipHtml = previewHtml({
    book: { bookId: "Test Book" },
    runId: "review-run",
    chunk: skip,
    chunksById: new Map([[skip.chunkId, skip]]),
    withinKnowledge: [],
    crossKnowledge: [],
    withinQuestions: [],
    crossQuestions: [],
    answerByQuestion: new Map(),
    thinkingByQuestion: new Map(),
    knowledgeById: new Map(),
  });
  assert.match(skipHtml, /不处理 Chunk/);
  assert.match(skipHtml, /只供人工预览检查，不会进入任何模型处理流程/);
  assert.match(skipHtml, /data-skip-reason="exercise"/);
  assert.equal((skipHtml.match(/class="skip-member"/g) || []).length, 7);
  assert.equal(skipHtml.includes("alignment-table"), false);

  const normal = result.processableChunks[0];
  const sourceHtml = previewHtml({
    book: { bookId: "Test Book" },
    runId: "review-run",
    chunk: normal,
    chunksById: new Map([[normal.chunkId, normal]]),
    withinKnowledge: [],
    crossKnowledge: [],
    withinQuestions: [],
    crossQuestions: [],
    answerByQuestion: new Map(),
    thinkingByQuestion: new Map(),
    knowledgeById: new Map(),
  });
  assert.match(sourceHtml, /Awaiting Human Review/);
  assert.match(sourceHtml, /尚未运行/);
  assert.match(sourceHtml, /1\.1 Large Section/);
  assert.match(sourceHtml, /review-document/);
  assert.equal(sourceHtml.includes("class=\"skip-member\""), false);
});

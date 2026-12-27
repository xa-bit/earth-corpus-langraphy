"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { buildSectionChunks, containsFormula } = require("../../src/workflow/services/section-chunker");
const { chunkBook, titleBook, isPreviewOnlyChunk } = require("../../src/workflow/stages/prep");
const { previewHtml } = require("../../src/workflow/services/chunk-preview");
const { buildWindows } = require("../../src/workflow/stages/knowledge");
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

test("formula scan merges formula-bearing short sections into the preceding processed section; setting can disable it", () => {
  const md = [
    "# Formula Book",
    "## Chapter 1",
    "## 1 One",
    "### 1.1 Long Section",
    P,
    "### 1.2 Short With Formula",
    "The balance is $q = -D \\frac{dc}{dx}$ in one dimension.",
    "### 1.3 Short Without Formula",
    "Text only, no mathematics at all.",
    "### Analytical Problems",
    "Exercise: derive $x = y^2$ for the exercise.",
    "## Chapter 2",
    "### 2.1 Short Formula At Chapter Start",
    "Only $z = y^2$ appears here.",
    "### 2.2 Long Second Section",
    P,
  ].join("\n\n");
  assert.equal(containsFormula("Only text here."), false);
  assert.equal(containsFormula("Use $q = -D \\frac{dc}{dx}$."), true);
  assert.equal(containsFormula("$$\\begin{array}{l} a=b \\end{array}$$"), true);
  assert.equal(containsFormula("$$ a = b $$"), true);

  const on = buildSectionChunks({ bookId: "Formula Book", sourceText: md, skipBelowChars: 1000, shortSectionFormulaMerge: true });
  const processedOn = on.processableChunks;
  assert.equal(processedOn.length, 3, "1.1 (with 1.2 merged), 2.1 (promoted; no earlier processed section), 2.2");
  const oneOne = processedOn.find((c) => c.sectionKey === "1.1");
  assert.equal(oneOne.mergedSections.length, 1);
  assert.equal(oneOne.mergedSections[0].sectionKey, "1.2");
  assert.match(oneOne.content, /### 1\.2 Short With Formula[\s\S]*q = -D \\frac\{dc\}\{dx\}/, "formula short section text is appended to the previous processed section");
  assert.equal(oneOne.content.indexOf("### 1.1 Long Section") < oneOne.content.indexOf("### 1.2 Short With Formula"), true);
  assert.equal(oneOne.charLen, oneOne.content.length);
  assert.equal(on.formulaMerged.length, 1);
  assert.equal(on.formulaMerged[0].mergedInto, "1.1");
  assert.equal(on.formulaMerged[0].sectionKey, "1.2");
  const promoted = processedOn.find((c) => c.sectionKey === "2.1");
  assert.equal(promoted.promotedShortSection, true);
  assert.equal(promoted.charLen < 1000, true, "formula short section with no preceding processed section is promoted rather than dropped");
  assert.equal(on.skippedMembers.filter((m) => m.reason === "short-section").map((m) => m.title).some((t) => /1\.3 Short Without Formula/.test(t)), true);
  assert.equal(on.skippedMembers.some((m) => /1\.2 Short With Formula/.test(m.title)), false);
  assert.equal(on.skippedMembers.filter((m) => m.reason === "exercise").length, 1, "exercise formula stays in the exercise/preview-only bucket");
  assert.equal(on.coverage.gaps.every((g) => md.slice(g.startOffset, g.endOffset).trim() === ""), true);
  assert.equal(on.stats.formulaMergedSections, 1);
  assert.equal(on.stats.shortSectionsSkipped, 1);
  assert.equal(on.stats.shortSectionFormulaMerge, true);
  assert.equal(on.previewOnlyChunk.formulaMerge.mergedCount, 1);

  const off = buildSectionChunks({ bookId: "Formula Book", sourceText: md, skipBelowChars: 1000, shortSectionFormulaMerge: false });
  assert.deepEqual(off.processableChunks.map((c) => c.sectionKey).filter((k) => k === "1.2" || k === "2.1"), []);
  assert.equal(off.formulaMerged.length, 0);
  assert.equal(off.skippedMembers.filter((m) => m.reason === "short-section").length, 3);
  assert.equal(off.previewOnlyChunk.formulaMerge.enabled, false);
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


test("inner segmentation preview renders alternating highlight blocks and formula-merge notes", () => {
  const innerMd = ["## Chapter 1", "## 1 One", "### 1.1 Long Section", [P, P, P, P].join("\n\n")].join("\n\n");
  const innerResult = buildSectionChunks({ bookId: "Inner Book", sourceText: innerMd, skipBelowChars: 1000 });
  const chunk = innerResult.processableChunks[0];
  const windows = buildWindows(chunk, 2000, 0, 16000);
  assert.ok(windows.length >= 2, "long section splits into multiple inner windows");
  const innerData = {
    config: { strategy: "buildWindows", interval: 2000, overlap: 0, maxChars: 16000 },
    segments: windows.map((w, i) => ({
      index: i + 1,
      paragraphStart: w.sourceParagraphs[0].order,
      paragraphEnd: w.sourceParagraphs[w.sourceParagraphs.length - 1].order,
      paragraphCount: w.paragraphCount,
      chars: w.charLen,
      text: w.text,
    })),
  };
  const render = (ch, extra = {}) => previewHtml({
    book: { bookId: "Inner Book" },
    runId: "inner-run",
    chunk: ch,
    chunksById: new Map([[ch.chunkId, ch]]),
    withinKnowledge: [],
    crossKnowledge: [],
    withinQuestions: [],
    crossQuestions: [],
    answerByQuestion: new Map(),
    thinkingByQuestion: new Map(),
    knowledgeById: new Map(),
    ...extra,
  });
  const html = render(chunk, { innerData });
  assert.match(html, /Inner Segmentation Experiment/);
  assert.equal((html.match(/class="inner-block"/g) || []).length, windows.length);
  assert.equal((html.match(/data-inner-block="/g) || []).length, windows.length);
  assert.match(html, /class="inner-block-body source-piece"/);
  assert.match(html, /切分块 01/);
  assert.match(html, /buildWindows/);
  assert.match(html, /交替高亮/);
  assert.equal(html.includes("inner-block\""), true);
  const blockHtml = html.slice(html.indexOf('class="inner-block"'), html.indexOf("</main>"));
  const bgs = [...blockHtml.matchAll(/--block-bg:(#[0-9A-Fa-f]{6})/g)].map((m) => m[1]);
  assert.ok(bgs.length >= 2 && bgs[0] !== bgs[1], "adjacent inner blocks use alternating palette colors");
  assert.match(html, /class="review-badge blue">小节内切分实验/);
  assert.equal(html.includes("alignment-table"), false);

  // Formula-bearing short section merged back; target preview and skip bucket explain it.
  const fmMd = ["## Chapter 1", "## 1 One", "### 1.1 Long Section", P, "### 1.2 Short Formula", "Balance $q = -D x$ here.", "### 1.3 Tiny Text", "Tiny."].join("\n\n");
  const fm = buildSectionChunks({ bookId: "Formula Book", sourceText: fmMd, skipBelowChars: 1000, shortSectionFormulaMerge: true });
  const target = fm.processableChunks.find((c) => c.sectionKey === "1.1");
  assert.equal(target.mergedSections[0].sectionKey, "1.2");
  const targetHtml = render(target);
  assert.match(targetHtml, /公式短小节已合并入本节/);
  assert.match(targetHtml, /1\.2 Short Formula/);
  const skipHtml = render(fm.previewOnlyChunk);
  assert.match(skipHtml, /公式扫描：开启/);
  assert.match(skipHtml, /1\.2→1\.1/);
  assert.match(skipHtml, /1\.3 Tiny Text/);
});

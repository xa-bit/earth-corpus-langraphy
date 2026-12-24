"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const fs = require("fs");
const ROOT = path.resolve(__dirname, "..", "..");

const { buildWindows } = require("../../src/workflow/stages/knowledge");
const { titleFromChunk, loc } = require("../../src/workflow/stages/prep");
const { validateClassification, countSentences } = require("../../src/workflow/stages/qa");

test("windows never split paragraphs and cover every paragraph", () => {
  const paragraphs = ["A", "B", "C", "D", "E"].map((letter, i) => ({
    paragraphId: `c1::p${i + 1}`,
    text: `${letter} is a complete scientific sentence about the system. ${"supporting detail ".repeat(4)}It ends here.`,
    startOffset: i * 120,
    endOffset: (i + 1) * 120,
  }));
  const chunk = { chunkId: "c1", bookId: "b1", paragraphs };
  const windows = buildWindows(chunk, 150, 0, 1000);
  assert.ok(windows.length >= 3);
  const covered = new Set();
  for (const w of windows) {
    assert.ok(w.sourceParagraphs.length >= 1);
    for (const p of w.sourceParagraphs) {
      covered.add(p.paragraphId);
      assert.ok(p.text.length > 0);
    }
    assert.equal(w.text, w.sourceParagraphs.map((p) => p.text).join("\n\n"));
    assert.ok(w.charLen >= 100);
  }
  assert.equal(covered.size, paragraphs.length);
  const overlapWindows = buildWindows(chunk, 250, 1, 1000);
  assert.ok(overlapWindows.some((w, i) => i > 0 && w.paragraphStartIndex <= overlapWindows[i - 1].paragraphEndIndex));
});

test("dynamic knowledge windows never cut lead-in + formula + continuation atoms", () => {
  const texts = [
    "Opening paragraph explains the system and its boundaries. " + "It gives enough context for a complete unit. ".repeat(3) + "End.",
    "The net flux is obtained from cell exchange as follows:",
    "$$\nq = c _ {1} u - c _ {2} u = - u \\Delta c\n$$",
    "where $\\Delta c$ is the concentration difference and $u$ is the eddy velocity.",
    "When considering the variation over larger scales, we may approximate the previous equation to",
    "$$\nq = - D \\frac {d c}{d x}\n$$",
    "where $h$ is the domain thickness and $D$ is the turbulent diffusivity.",
  ];
  const paragraphs = texts.map((text, i) => ({ paragraphId: `c1::p${i + 1}`, text, startOffset: i * 100, endOffset: (i + 1) * 100 }));
  const windows = buildWindows({ chunkId: "c1", bookId: "b1", paragraphs }, 150, 0, 5000);
  const idsOf = (w) => w.sourceParagraphs.map((p) => p.paragraphId.split("::").pop());
  assert.deepEqual(windows.map(idsOf), [
    ["p1"],
    ["p2", "p3", "p4"],
    ["p5", "p6", "p7"],
  ], "semantic atoms stay together while window sizes dynamically adapt around the target");
  assert.ok(windows.every((w) => w.dynamicWindow && w.semanticSegmentation && w.semanticSegmentation.atomCount >= 1));
  for (const w of windows) {
    const last = w.sourceParagraphs[w.sourceParagraphs.length - 1].text.trim();
    assert.ok(!/[:：]$/.test(last), `window must not end on a lead-in colon: ${last}`);
    assert.ok(!/\bto$/.test(last), `window must not end on a dangling lead-in: ${last}`);
    assert.ok(!/^\s*\$\$/.test(w.sourceParagraphs[0].text), "window must not start with an orphan display formula");
  }
  assert.notEqual(windows[1].charLen, 150, "window length is adjusted rather than hard-cut at the configured interval");
});

test("paragraph boundary analysis keeps unfinished sentences and formula continuations together", () => {
  const { analyzeParagraphBoundary } = require("../../src/workflow/stages/knowledge");
  const p = (text) => ({ text });
  assert.equal(analyzeParagraphBoundary(p("Introduce the result as follows:"), p("$$x = 1$$")).safe, false);
  assert.equal(analyzeParagraphBoundary(p("$$x = 1$$"), p("where x is the state.")).safe, false);
  assert.equal(analyzeParagraphBoundary(p("we may approximate the previous equation to"), p("$$y = 2$$")).safe, false);
  assert.equal(analyzeParagraphBoundary(p("New section heading"), p("### 5.3 Next section")).safe, true);
  assert.equal(analyzeParagraphBoundary(p("A complete sentence."), p("The next sentence starts here.")).safe, true);
});

test("chunk titles are derived deterministically from chapter headings", () => {
  const base = {
    chunkId: "b::c1",
    bookId: "b",
    documentTitle: "Book",
    chapterPath: ["Chapter 3"],
    headingPath: ["Chapter 3", "3.1 Surface Circulation"],
  };
  assert.equal(titleFromChunk(base).title, "Chapter 3 — Section 3.1 Surface Circulation");
  assert.equal(
    titleFromChunk({ ...base, headingPath: ["Chapter 3", "3.1 Surface", "3.2 Deep"] }).title,
    "Chapter 3 — Sections 3.1 Surface–3.2 Deep"
  );
  assert.equal(titleFromChunk({ ...base, headingPath: ["Chapter 3"] }).title, "Chapter 3");
});

test("heading-only blocks are attached to the following paragraph", () => {
  const content = "## Chapter 1\n\n### 1.1 Section\n\nBody paragraph one.\n\n### 1.2 Section\n\nBody paragraph two.";
  const paragraphs = loc.splitParagraphs(content, 0, "c1");
  assert.equal(paragraphs.length, 2);
  assert.match(paragraphs[0].text, /^## Chapter 1/);
  assert.match(paragraphs[0].text, /Body paragraph one\.$/);
  assert.match(paragraphs[1].text, /^### 1.2 Section/);
  assert.match(paragraphs[1].text, /Body paragraph two\.$/);
});

test("classification validator enforces two-label caps and taxonomy membership", () => {
  const taxonomy = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "taxonomy", "taxonomy-mainstream.json"), "utf8"));
  const contentTypes = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "taxonomy", "content-types.json"), "utf8"));
  const ctx = {
    taxonomy,
    contentTypes,
    config: { taxonomy: { maxTopLevelSubjects: 2, maxSecondLevelSubjects: 2 } },
    prompts: { qaStatsTaxonomy: { fallbackLabelOf: () => "Other" } },
  };
  const s1 = taxonomy.tree[0];
  const s2 = taxonomy.tree[1];
  const s3 = taxonomy.tree[2];
  const raw = {
    subjects: [
      { l1: s1.label, l2s: s1.children.slice(0, 2).map((c) => c.label) },
      { l1: "Not A Real L1", l2s: ["Not A Real L2"] },
      { l1: s2.label, l2s: s2.children.slice(0, 2).map((c) => c.label) },
      { l1: s3.label, l2s: [] },
    ],
    contentType: contentTypes.types[0].label,
    confidence: 0.9,
  };
  const out = validateClassification(raw, ctx);
  assert.equal(out.subjects.length, 2);
  assert.equal(out.subjects[0].l1, s1.label);
  assert.ok(out.subjects[0].l2s.length <= 2);
  assert.equal(out.subjects[1].l1, s2.label);
  assert.equal(out.contentType, contentTypes.types[0].label);

  const fallback = validateClassification({ subjects: [{ l1: "bogus", l2s: [] }] }, ctx);
  assert.equal(fallback.subjects.length, 1);
  assert.equal(fallback.subjects[0].l1, "Other");
});

test("sentence counting handles decimals and common abbreviations", () => {
  const n = countSentences("The value is 3.14. It is stable, e.g. in seawater. Does it change?");
  assert.equal(n, 3);
});

"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const fs = require("fs");
const ROOT = path.resolve(__dirname, "..", "..");
const WORKSPACE = path.resolve(ROOT, "..");

const { buildWindows } = require("../../src/workflow/stages/knowledge");
const { titleFromChunk, loc } = require("../../src/workflow/stages/prep");
const { validateClassification, countSentences } = require("../../src/workflow/stages/qa");

test("windows never split paragraphs and cover every paragraph", () => {
  const paragraphs = [
    { paragraphId: "c1::p1", text: "A".repeat(100), startOffset: 0, endOffset: 100 },
    { paragraphId: "c1::p2", text: "B".repeat(100), startOffset: 100, endOffset: 200 },
    { paragraphId: "c1::p3", text: "C".repeat(100), startOffset: 200, endOffset: 300 },
    { paragraphId: "c1::p4", text: "D".repeat(100), startOffset: 300, endOffset: 400 },
    { paragraphId: "c1::p5", text: "E".repeat(100), startOffset: 400, endOffset: 500 },
  ];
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
  const taxonomy = JSON.parse(fs.readFileSync(path.join(WORKSPACE, "qa-stats", "presets", "taxonomy-mainstream.json"), "utf8"));
  const contentTypes = JSON.parse(fs.readFileSync(path.join(WORKSPACE, "qa-stats", "presets", "content-types.json"), "utf8"));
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

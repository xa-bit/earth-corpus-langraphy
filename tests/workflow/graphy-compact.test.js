"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { buildSvg, buildPage, NODES } = require("../../scripts/render-compact-graphy");

const TITLES = [
  "Input Manifest", "Section Chunks", "Section Chain", "Chain Audit", "Block Logic",
  "Format Check", "Question Set", "Quality Audit", "Lean Gate", "Closed-Book Eval",
  "Wrong-Answer Analysis", "Answer Audit", "Arbitration", "Fault Attribution", "Model-Error Report",
  "Textbook Errors", "Item Repair", "Re-Audit & Eval", "Generation Guard", "Final Reports",
];
const CHECKS = ["Chain Audit", "Format Check", "Quality Audit", "Lean Gate", "Answer Audit", "Arbitration"];

test("compact graphy image: 20 compact rounded boxes incl. checks, only node names inside", () => {
  const svg = buildSvg();
  assert.match(svg, /viewBox="0 0 1000 1000"/, "square canvas");
  assert.equal((svg.match(/class="node-box"/g) || []).length, 20, "20 rounded node boxes");
  for (const title of TITLES) assert.ok(svg.includes(`<title>${title}</title>`), `missing node: ${title}`);
  assert.equal(new Set(NODES.map((n) => n.name)).size, 20);
  // name-only: the image contains one text element per node with font-size 26, no detail/number/legend text
  assert.equal((svg.match(/<text /g) || []).length, 20, "one text element per node");
  assert.equal((svg.match(/font-size="26"/g) || []).length, 20, "all text is the node-name size");
  for (const forbidden of ["Main flow", "Repair / re-audit", "Source-error", "Scroll to zoom", "known_source_errors", "books · runs"]) {
    assert.equal(svg.includes(forbidden), false, `image should not contain: ${forbidden}`);
  }
  // compact content-fitted boxes: no large empty 186px squares any more
  assert.equal((svg.match(/width="186"/g) || []).length, 0, "no 186px square nodes");
  for (const n of NODES) {
    const node = require("../../scripts/render-compact-graphy").NODES.find((x) => x.id === n.id);
    assert.ok(node.w <= 142 && node.w >= 80 && node.h <= 117 && node.h >= 80, `${n.name} should be content-fitted`);
  }
  for (const check of CHECKS) assert.ok(svg.includes(`<title>${check}</title>`), `quality/format check node present: ${check}`);
  assert.equal(/[\u4e00-\u9fff]/.test(svg), false, "SVG is English-only");
});

test("compact graphy: explanation table is OUTSIDE the image and covers all 20 nodes + arrows", () => {
  const html = buildPage();
  const svgEnd = html.indexOf("</svg>");
  const tablePos = html.indexOf("<table");
  const legendPos = html.indexOf("data-arrow-key");
  assert.ok(svgEnd > 0 && tablePos > svgEnd, "table must come after the image");
  assert.ok(legendPos > svgEnd, "arrow key must be outside the image");
  assert.equal((html.match(/data-node-row=/g) || []).length, 20, "20 explanation rows");
  for (const title of TITLES) assert.ok(html.includes(title), `table explains: ${title}`);
  for (const check of CHECKS) assert.ok(html.includes(`data-node-row="${check === "Chain Audit" ? "chainaudit" : check === "Format Check" ? "formatcheck" : check === "Quality Audit" ? "quality" : check === "Lean Gate" ? "lean" : check === "Answer Audit" ? "answeraudit" : check === "Arbitration" ? "arbitration" : ""}"`), `table has check row: ${check}`);
  assert.ok(html.includes("Solid · main flow") && html.includes("Dashed · repair / re-audit loop") && html.includes("Dotted · source-error correction"), "arrow legend");
  assert.ok(html.includes("data-zoomable") && html.includes('data-zoom-act="in"') && html.includes('data-zoom-act="out"') && html.includes('data-zoom-act="reset"'), "zoom controls");
  assert.equal(/[\u4e00-\u9fff]/.test(html), false, "page is English-only");
});

test("compact graphy: three arrow types and committed output matches generator", () => {
  const svg = buildSvg();
  assert.ok(svg.includes('marker id="arrowMain"') && svg.includes('marker id="arrowDash"') && svg.includes('marker id="arrowDot"'));
  assert.ok((svg.match(/marker-end="url\(#arrow/g) || []).length >= 15, "arrows present");
  const file = path.join(__dirname, "..", "..", "src", "web", "public", "graphy", "output", "workflow-compact.html");
  assert.equal(fs.readFileSync(file, "utf8"), buildPage(), "run node scripts/render-compact-graphy.js after editing");
});

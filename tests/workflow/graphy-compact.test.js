"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { buildSvg, buildPage } = require("../../scripts/render-compact-graphy");

const TITLES = [
  "Input Manifest", "Section Chunks", "Section Chain", "Block Logic",
  "Question Set", "Quality Audit", "Lean Gate", "Closed-Book Eval",
  "Wrong-Answer Analysis", "Fault Attribution", "Textbook Errors", "Item Repair",
  "Model-Error Report", "Final Reports", "Generation Guard", "Re-Audit & Eval",
];

test("compact graphy: 16 near-square nodes, all detailed steps, English-only", () => {
  const svg = buildSvg();
  assert.match(svg, /viewBox="0 0 1000 1000"/, "square canvas");
  assert.equal((svg.match(/width="186" height="186"/g) || []).length, 16, "16 square step boxes");
  for (const title of TITLES) assert.ok(svg.includes(`>${title}</text>`), `missing node: ${title}`);
  assert.equal((svg.match(/font-size="12\.3"|font-size="11"/g) || []).length >= 16, true, "every node has a detail line");
  for (let i = 1; i <= 16; i++) assert.ok(svg.includes(`>${String(i).padStart(2, "0")}</text>`), `missing step number ${i}`);
  assert.equal(/[\u4e00-\u9fff]/.test(svg), false, "SVG is English-only");
});

test("compact graphy: three arrow types, legend and zoom controls", () => {
  const svg = buildSvg();
  assert.ok(svg.includes('marker id="arrowMain"'), "main arrow marker");
  assert.ok(svg.includes('marker id="arrowDash"'), "dashed repair marker");
  assert.ok(svg.includes('marker id="arrowDot"'), "dotted source-error marker");
  assert.ok(svg.includes("Main flow") && svg.includes("Repair / re-audit loop") && svg.includes("Source-error correction"), "legend labels");
  assert.ok((svg.match(/marker-end="url\(#arrow/g) || []).length >= 20, "arrows present");
  const html = buildPage();
  assert.ok(html.includes("data-zoomable") && html.includes('data-zoom-act="in"') && html.includes('data-zoom-act="out"') && html.includes('data-zoom-act="reset"'), "zoom controls");
  assert.equal(/[\u4e00-\u9fff]/.test(html), false, "page is English-only");
});

test("compact graphy: committed output matches generator", () => {
  const file = path.join(__dirname, "..", "..", "src", "web", "public", "graphy", "output", "workflow-compact.html");
  assert.equal(fs.readFileSync(file, "utf8"), buildPage(), "run node scripts/render-compact-graphy.js after editing");
});

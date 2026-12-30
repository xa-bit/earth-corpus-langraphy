#!/usr/bin/env node
"use strict";

/**
 * Compact workflow graphy — name-only square-ish nodes + explanation table.
 *
 *   node scripts/render-compact-graphy.js
 *
 * Produces src/web/public/graphy/output/workflow-compact.html:
 * - 16 content-fitted rounded boxes (near-square where the name allows),
 *   each showing ONLY the node name (no step numbers, no small detail text);
 * - typed arrows inside the image (solid main flow / dashed repair loop /
 *   dotted source-error correction);
 * - OUTSIDE the image, directly below it: an arrow key and a table that
 *   explains every node and its outgoing links;
 * - square canvas with zoom (+/-/reset), wheel zoom and drag-pan;
 * - English-only.
 */

const fs = require("fs");
const path = require("path");

const OUT = path.join(__dirname, "..", "src", "web", "public", "graphy", "output", "workflow-compact.html");

const W = 1000;
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif";
const FONT_SIZE = 26;
const LINE_H = 31;
const PAD_X = 14;
const PAD_Y = 12;
const COL_X = [110, 305, 500, 695, 890];
const ROW_Y = [150, 383, 617, 850];

const NODES = [
  // row 0 — left to right
  { id: "manifest", step: 1, col: 0, row: 0, lines: ["Input", "Manifest"], color: "#17304F", soft: "#F8FAFD", stroke: "#B9C9DA",
    desc: "Loads the book, run and configuration manifest.", connects: "Section Chunks" },
  { id: "chunks", step: 2, col: 1, row: 0, lines: ["Section", "Chunks"], color: "#0F766E", soft: "#F5FBF9", stroke: "#A9D8CD",
    desc: "Splits the chapter into numbered sections and inner blocks.", connects: "Section Chain" },
  { id: "chain", step: 3, col: 2, row: 0, lines: ["Section", "Chain"], color: "#0F766E", soft: "#F5FBF9", stroke: "#A9D8CD",
    desc: "Derives the section reasoning steps, conditions and logic.", connects: "Chain Audit" },
  { id: "chainaudit", step: 4, col: 3, row: 0, lines: ["Chain", "Audit"], color: "#B45309", soft: "#FFFCF5", stroke: "#E3C98F",
    desc: "Quality check: audits every section-chain step against the exact source; failures trigger chain repair.", connects: "Block Logic" },
  { id: "blocklogic", step: 5, col: 4, row: 0, lines: ["Block", "Logic"], color: "#0F766E", soft: "#F5FBF9", stroke: "#A9D8CD",
    desc: "Builds each block's small chain and step mapping.", connects: "Format Check" },
  // row 1 — right to left
  { id: "formatcheck", step: 6, col: 4, row: 1, lines: ["Format", "Check"], color: "#B45309", soft: "#FFFCF5", stroke: "#E3C98F",
    desc: "Format check: deterministic schema, hint, source-scaffolding and evidence-quote validators on chain, block logic and question sets.", connects: "Question Set" },
  { id: "questions", step: 7, col: 3, row: 1, lines: ["Question", "Set"], color: "#2563A9", soft: "#F5F9FE", stroke: "#AFC8E6",
    desc: "Generates QA, true/false, single-choice and multi-choice items (one trap QA per block).", connects: "Quality Audit" },
  { id: "quality", step: 8, col: 2, row: 1, lines: ["Quality", "Audit"], color: "#B45309", soft: "#FFFCF5", stroke: "#E3C98F",
    desc: "Quality check: source-grounded question audit plus adversarial critic.", connects: "Lean Gate" },
  { id: "lean", step: 9, col: 1, row: 1, lines: ["Lean", "Gate"], color: "#4B3FA8", soft: "#F8F7FF", stroke: "#C5BDEB",
    desc: "Quality check: Lean-kernel math audit plus the trap checklist.", connects: "Closed-Book Eval" },
  { id: "eval", step: 10, col: 0, row: 1, lines: ["Closed-", "Book", "Eval"], color: "#4B3FA8", soft: "#F8F7FF", stroke: "#C5BDEB",
    desc: "Runs DeepSeek and Qwen4 closed-book answers.", connects: "Wrong-Answer Analysis" },
  // row 2 — left to right
  { id: "analysis", step: 11, col: 0, row: 2, lines: ["Wrong-", "Answer", "Analysis"], color: "#9A3412", soft: "#FEF9F7", stroke: "#E3C3BC",
    desc: "Collects wrong answers and the model's recorded reasoning.", connects: "Answer Audit" },
  { id: "answeraudit", step: 12, col: 1, row: 2, lines: ["Answer", "Audit"], color: "#B45309", soft: "#FFFCF5", stroke: "#E3C98F",
    desc: "Quality check: independently solves the item and compares the exact parsed answer; records mathematical vs mapping errors.", connects: "Arbitration" },
  { id: "arbitration", step: 13, col: 2, row: 2, lines: ["Arbi-", "tration"], color: "#B45309", soft: "#FFFCF5", stroke: "#E3C98F",
    desc: "Quality check: tie-breaks disputed items where audits or keys conflict.", connects: "Fault Attribution" },
  { id: "attribute", step: 14, col: 3, row: 2, lines: ["Fault", "Attribu-", "tion"], color: "#9A3412", soft: "#FEF9F7", stroke: "#E3C3BC",
    desc: "Classifies each wrong answer as model, question or both.", connects: "Model-Error Report; Textbook Errors" },
  { id: "modelerr", step: 15, col: 4, row: 2, lines: ["Model-", "Error", "Report"], color: "#9A3412", soft: "#FEF9F7", stroke: "#E3C3BC",
    desc: "Records capability-only errors for review.", connects: "Final Reports" },
  // row 3 — left to right
  { id: "srcerr", step: 16, col: 0, row: 3, lines: ["Textbook", "Errors"], color: "#B42318", soft: "#FFF8F7", stroke: "#EABFBA",
    desc: "Registers the wrong source span and the corrected fact.", connects: "Item Repair; Generation Guard" },
  { id: "repair", step: 17, col: 1, row: 3, lines: ["Item", "Repair"], color: "#1E7A54", soft: "#F5FBF7", stroke: "#AFD6C2",
    desc: "Corrects affected items; the objective fact wins over the source.", connects: "Re-Audit & Eval" },
  { id: "reaudit", step: 18, col: 2, row: 3, lines: ["Re-", "Audit", "& Eval"], color: "#1E7A54", soft: "#F5FBF7", stroke: "#AFD6C2",
    desc: "Re-runs quality checks, Lean gate and evaluation after repair.", connects: "Question Set (repair loop); Final Reports" },
  { id: "guard", step: 19, col: 3, row: 3, lines: ["Genera-", "tion", "Guard"], color: "#1E7A54", soft: "#F5FBF7", stroke: "#AFD6C2",
    desc: "Injects known_source_errors into prompts and cache keys.", connects: "Question Set (guard loop)" },
  { id: "reports", step: 20, col: 4, row: 3, lines: ["Final", "Reports"], color: "#9A3412", soft: "#FEF9F7", stroke: "#E3C3BC",
    desc: "Updates docs, the summary and the web views.", connects: "— (terminal)" },
];

const NAMES = {
  manifest: "Input Manifest", chunks: "Section Chunks", chain: "Section Chain", chainaudit: "Chain Audit",
  blocklogic: "Block Logic", formatcheck: "Format Check", questions: "Question Set", quality: "Quality Audit",
  lean: "Lean Gate", eval: "Closed-Book Eval", analysis: "Wrong-Answer Analysis", answeraudit: "Answer Audit",
  arbitration: "Arbitration", attribute: "Fault Attribution", modelerr: "Model-Error Report",
  srcerr: "Textbook Errors", repair: "Item Repair", reaudit: "Re-Audit & Eval", guard: "Generation Guard",
  reports: "Final Reports",
};
for (const n of NODES) n.name = NAMES[n.id];

function measure(n) {
  const maxLen = Math.max(...n.lines.map((l) => l.length));
  const w = Math.max(86, Math.round(maxLen * 14.2 + 2 * PAD_X));
  const h = Math.round(n.lines.length * LINE_H + 2 * PAD_Y);
  const cx = COL_X[n.col], cy = ROW_Y[n.row];
  return Object.assign(n, { w, h, cx, cy, left: cx - w / 2, right: cx + w / 2, top: cy - h / 2, bottom: cy + h / 2 });
}
const G = Object.fromEntries(NODES.map((n) => [n.id, measure(n)]));
const g = (id) => G[id];

function box(n) {
  const lineYs = n.lines.map((_, i) => n.cy + 9 + (i - (n.lines.length - 1) / 2) * LINE_H);
  const tspans = n.lines.map((line, i) => `<tspan x="${n.cx}" y="${lineYs[i].toFixed(1)}">${line}</tspan>`).join("");
  return `<g aria-label="${n.name || n.lines.join(" ")}">
    <title>${n.name || n.lines.join(" ")}</title>
    <rect class="node-box" x="${n.left.toFixed(1)}" y="${n.top.toFixed(1)}" width="${n.w}" height="${n.h}" rx="22" ry="22" fill="${n.soft}" stroke="${n.stroke}" stroke-width="1.8" filter="url(#softShadow)"/>
    <text x="${n.cx}" text-anchor="middle" font-family="${FONT}" font-size="${FONT_SIZE}" font-weight="650" fill="${n.color}">${tspans}</text>
  </g>`;
}

function arrowPath(d, type) {
  const stroke = type === "dash" ? "#B45309" : type === "dot" ? "#B42318" : "#64748B";
  const dash = type === "dash" ? 'stroke-dasharray="9 7"' : type === "dot" ? 'stroke-dasharray="2.5 6"' : "";
  const marker = type === "dash" ? "arrowDash" : type === "dot" ? "arrowDot" : "arrowMain";
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" ${dash} marker-end="url(#${marker})"/>`;
}

function buildSvg() {
  const parts = [];
  const right = [["manifest", "chunks"], ["chunks", "chain"], ["chain", "chainaudit"], ["chainaudit", "blocklogic"],
    ["analysis", "answeraudit"], ["answeraudit", "arbitration"], ["arbitration", "attribute"], ["attribute", "modelerr"]];
  for (const [a, b] of right) parts.push(arrowPath(`M ${(g(a).right + 5).toFixed(1)} ${g(a).cy} L ${(g(b).left - 8).toFixed(1)} ${g(b).cy}`, "main"));
  const left = [["formatcheck", "questions"], ["questions", "quality"], ["quality", "lean"], ["lean", "eval"]];
  for (const [a, b] of left) parts.push(arrowPath(`M ${(g(a).left - 5).toFixed(1)} ${g(a).cy} L ${(g(b).right + 8).toFixed(1)} ${g(b).cy}`, "main"));
  for (const [a, b] of [["blocklogic", "formatcheck"], ["eval", "analysis"]]) {
    parts.push(arrowPath(`M ${g(a).cx} ${(g(a).bottom + 5).toFixed(1)} L ${g(b).cx} ${(g(b).top - 8).toFixed(1)}`, "main"));
  }
  // source-error branch: fault attribution -> textbook errors through the row gap
  parts.push(arrowPath(`M ${g("attribute").cx} ${(g("attribute").bottom + 5).toFixed(1)} L ${g("attribute").cx} 733.5 L ${g("srcerr").cx} 733.5 L ${g("srcerr").cx} ${(g("srcerr").top - 8).toFixed(1)}`, "dot"));
  // textbook errors -> item repair
  parts.push(arrowPath(`M ${(g("srcerr").right + 5).toFixed(1)} ${g("srcerr").cy} L ${(g("repair").left - 8).toFixed(1)} ${g("repair").cy}`, "dot"));
  // item repair -> re-audit & eval (dashed repair loop)
  parts.push(arrowPath(`M ${(g("repair").right + 5).toFixed(1)} ${g("repair").cy} L ${(g("reaudit").left - 8).toFixed(1)} ${g("reaudit").cy}`, "dash"));
  // textbook errors -> generation guard (dotted, below the row)
  parts.push(arrowPath(`M ${g("srcerr").cx} ${(g("srcerr").bottom + 5).toFixed(1)} L ${g("srcerr").cx} 938 L ${g("guard").cx} 938 L ${g("guard").cx} ${(g("guard").bottom + 5).toFixed(1)}`, "dot"));
  // generation guard -> question set (dotted, channel between columns 3 and 4)
  parts.push(arrowPath(`M ${(g("guard").right + 5).toFixed(1)} ${g("guard").cy} L 792 ${g("guard").cy} L 792 ${g("questions").cy} L ${(g("questions").right + 8).toFixed(1)} ${g("questions").cy}`, "dot"));
  // re-audit & eval -> question set (dashed, channel between columns 2 and 3)
  parts.push(arrowPath(`M ${(g("reaudit").right + 5).toFixed(1)} ${g("reaudit").cy} L 598 ${g("reaudit").cy} L 598 ${g("questions").cy} L ${(g("questions").left - 8).toFixed(1)} ${g("questions").cy}`, "dash"));
  // re-audit & eval -> final reports (dashed, below the row)
  parts.push(arrowPath(`M ${g("reaudit").cx} ${(g("reaudit").bottom + 5).toFixed(1)} L ${g("reaudit").cx} 955 L ${g("reports").cx} 955 L ${g("reports").cx} ${(g("reports").bottom + 5).toFixed(1)}`, "dash"));
  // model-error report -> final reports (solid)
  parts.push(arrowPath(`M ${g("modelerr").cx} ${(g("modelerr").bottom + 5).toFixed(1)} L ${g("reports").cx} ${(g("reports").top - 8).toFixed(1)}`, "main"));

  for (const n of NODES) parts.push(box(g(n.id)));

  return `<svg id="compact-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" role="img" aria-label="Workflow steps: 20 named nodes including quality and format checks and typed arrows; see the table below the image for details">
  <defs>
    <filter id="softShadow" x="-15%" y="-15%" width="130%" height="135%"><feDropShadow dx="0" dy="2" stdDeviation="2.4" flood-color="#17304F" flood-opacity="0.10"/></filter>
    <marker id="arrowMain" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" viewBox="0 0 10 10" refX="8.2" refY="5" orient="auto"><path d="M0.5,0.8 L9.4,5 L0.5,9.2 z" fill="#64748B"/></marker>
    <marker id="arrowDash" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" viewBox="0 0 10 10" refX="8.2" refY="5" orient="auto"><path d="M0.5,0.8 L9.4,5 L0.5,9.2 z" fill="#B45309"/></marker>
    <marker id="arrowDot" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" viewBox="0 0 10 10" refX="8.2" refY="5" orient="auto"><path d="M0.5,0.8 L9.4,5 L0.5,9.2 z" fill="#B42318"/></marker>
  </defs>
  <rect x="0" y="0" width="${W}" height="${W}" fill="#FFFFFF"/>
  ${parts.join("\n  ")}
</svg>`;
}

const ZOOM_SCRIPT = `<script data-texerr-zoom="1">
(function () {
  document.querySelectorAll("[data-zoomable]").forEach(function (wrap) {
    var svg = wrap.querySelector("svg");
    if (!svg) return;
    var scale = 1, tx = 0, ty = 0, dragging = false, sx = 0, sy = 0, bx = 0, by = 0;
    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
    function apply() {
      svg.style.transformOrigin = "0 0";
      svg.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + scale + ")";
      wrap.classList.toggle("zoomed", scale !== 1 || tx !== 0 || ty !== 0);
    }
    function zoomAt(cx, cy, factor) {
      var r = wrap.getBoundingClientRect();
      var px = cx - r.left, py = cy - r.top;
      var ns = clamp(scale * factor, 0.5, 6);
      var k = ns / scale;
      tx = px - (px - tx) * k; ty = py - (py - ty) * k; scale = ns;
      if (scale === 1) { tx = 0; ty = 0; }
      apply();
    }
    wrap.addEventListener("wheel", function (e) {
      e.preventDefault();
      var factor = Math.exp(-e.deltaY * 0.0016);
      zoomAt(e.clientX, e.clientY, factor);
    }, { passive: false });
    wrap.addEventListener("pointerdown", function (e) {
      if (e.target.closest("[data-zoom-ui]")) return;
      dragging = true; sx = e.clientX; sy = e.clientY; bx = tx; by = ty;
      wrap.style.cursor = "grabbing";
      wrap.setPointerCapture(e.pointerId);
    });
    wrap.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      tx = bx + (e.clientX - sx); ty = by + (e.clientY - sy); apply();
    });
    ["pointerup", "pointercancel"].forEach(function (t) {
      wrap.addEventListener(t, function () { dragging = false; wrap.style.cursor = ""; });
    });
    wrap.querySelectorAll("[data-zoom-ui] button").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var act = btn.getAttribute("data-zoom-act");
        var r = wrap.getBoundingClientRect();
        if (act === "in") zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1.25);
        else if (act === "out") zoomAt(r.left + r.width / 2, r.top + r.height / 2, 0.8);
        else { scale = 1; tx = 0; ty = 0; apply(); }
      });
    });
    apply();
  });
})();
</script>`;

function nodeTable() {
  const rows = NODES.map((n) => `<tr data-node-row="${n.id}">
      <td class="num">${String(n.step).padStart(2, "0")}</td>
      <td class="node"><span class="dot" style="background:${n.color}"></span>${n.name}</td>
      <td>${n.desc}</td>
      <td class="conn">${n.connects}</td>
    </tr>`).join("\n    ");
  return `<section class="explain" aria-label="Diagram explanation">
  <div class="legend" data-arrow-key>
    <span class="legend-item"><span class="sample solid"></span>Solid · main flow</span>
    <span class="legend-item"><span class="sample dash"></span>Dashed · repair / re-audit loop</span>
    <span class="legend-item"><span class="sample dot"></span>Dotted · source-error correction</span>
  </div>
  <table>
    <caption>Workflow nodes and how to read the diagram</caption>
    <thead><tr><th>#</th><th>Node</th><th>What it does</th><th>Connects to</th></tr></thead>
    <tbody>
    ${rows}
    </tbody>
  </table>
</section>`;
}

function buildPage() {
  const svg = buildSvg();
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Workflow · Detailed Compact Steps</title>
<style>
:root { --ink:#122033; --muted:#667085; --line:#DCE5EE; --soft:#F4F7FB; }
* { box-sizing: border-box; }
html, body { margin: 0; min-height: 100%; background: var(--soft); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; }
body { overflow-x: hidden; }
header { background: #fff; border-bottom: 1px solid var(--line); padding: 12px 22px 10px; }
.eyebrow { font-size: 10px; font-weight: 700; letter-spacing: .14em; color: #7D8A9B; text-transform: uppercase; }
h1 { margin: 2px 0 0; font-size: 20px; letter-spacing: -.01em; }
.subtitle { margin: 2px 0 0; color: var(--muted); font-size: 12px; }
main { display: flex; flex-direction: column; align-items: center; gap: 18px; padding: 16px 24px 40px; }
.zoom-wrap { position: relative; width: min(82vh, 94vw); max-width: 990px; aspect-ratio: 1 / 1; background: #fff; border: 1px solid var(--line); border-radius: 20px; box-shadow: 0 12px 34px rgba(23,48,79,.09); overflow: hidden; touch-action: none; flex: 0 0 auto; }
.zoom-wrap svg { display: block; width: 100%; height: 100%; will-change: transform; }
.zoom-wrap.zoomed { cursor: grab; }
[data-zoom-ui] { position: absolute; top: 10px; right: 10px; z-index: 5; display: flex; gap: 6px; }
[data-zoom-ui] button { width: 34px; height: 34px; border-radius: 10px; border: 1px solid var(--line); background: rgba(255,255,255,.92); color: var(--ink); font-size: 16px; font-weight: 700; cursor: pointer; box-shadow: 0 2px 8px rgba(23,48,79,.08); }
[data-zoom-ui] button:hover { background: #EEF5FC; }
.zoom-hint { position: absolute; left: 14px; top: 12px; z-index: 5; font-size: 11px; color: var(--muted); background: rgba(255,255,255,.88); border-radius: 8px; padding: 3px 8px; }
.explain { width: min(96vw, 1160px); background: #fff; border: 1px solid var(--line); border-radius: 16px; box-shadow: 0 8px 24px rgba(23,48,79,.05); padding: 16px 20px 18px; }
.legend { display: flex; flex-wrap: wrap; gap: 10px 26px; align-items: center; padding-bottom: 12px; border-bottom: 1px solid var(--line); font-size: 12.5px; color: #334155; }
.legend-item { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
.sample { display: inline-block; width: 42px; height: 0; border-top: 3px solid #64748B; position: relative; }
.sample::after { content: ""; position: absolute; right: -1px; top: -6.5px; border-left: 8px solid #64748B; border-top: 5px solid transparent; border-bottom: 5px solid transparent; }
.sample.dash { border-top-color: #B45309; border-top-style: dashed; }
.sample.dash::after { border-left-color: #B45309; }
.sample.dot { border-top-color: #B42318; border-top-style: dotted; }
.sample.dot::after { border-left-color: #B42318; }
table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; line-height: 1.5; }
caption { caption-side: top; text-align: left; font-size: 15px; font-weight: 700; padding: 4px 0 8px; color: var(--ink); }
th { text-align: left; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: #64748B; padding: 7px 10px; border-bottom: 1px solid var(--line); font-weight: 700; }
td { padding: 8px 10px; border-bottom: 1px solid #EEF2F6; vertical-align: top; }
tbody tr:nth-child(even) td { background: #FAFCFE; }
tbody tr:last-child td { border-bottom: 0; }
td.num { width: 38px; color: #64748B; font-variant-numeric: tabular-nums; font-weight: 600; }
td.node { width: 220px; font-weight: 650; color: var(--ink); white-space: nowrap; }
td.node .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 8px; vertical-align: 1px; }
td.conn { width: 250px; color: #475569; }
@media(max-width: 760px) { td.node, td.conn { white-space: normal; width: auto; } .explain { padding: 12px; } }
</style>
</head>
<body>
<header>
  <div class="eyebrow">Workflow Graph · Compact Steps</div>
  <h1>Workflow Steps · Detailed Compact View</h1>
  <p class="subtitle">20 near-square rounded nodes (including every quality and format check) · each box contains only the node name · the table below the image explains every step and arrow type · scroll to zoom, drag to pan</p>
</header>
<main>
  <div class="zoom-wrap" data-zoomable>
    <div class="zoom-hint">Scroll to zoom · drag to pan</div>
    <div data-zoom-ui>
      <button type="button" data-zoom-act="in" aria-label="Zoom in">+</button>
      <button type="button" data-zoom-act="out" aria-label="Zoom out">&minus;</button>
      <button type="button" data-zoom-act="reset" aria-label="Reset zoom">&#8634;</button>
    </div>
    ${svg}
  </div>
  ${nodeTable()}
</main>
${ZOOM_SCRIPT}
</body>
</html>
`;
}

function main() {
  const html = buildPage();
  fs.writeFileSync(OUT, html, "utf8");
  console.log(`Wrote ${OUT} (${html.length.toLocaleString()} chars)`);
}

if (require.main === module) main();
module.exports = { buildPage, buildSvg, ZOOM_SCRIPT, NODES };

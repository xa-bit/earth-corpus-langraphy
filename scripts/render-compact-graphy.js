#!/usr/bin/env node
"use strict";

/**
 * Compact workflow graphy — detailed English steps view.
 *
 *   node scripts/render-compact-graphy.js
 *
 * Produces src/web/public/graphy/output/workflow-compact.html:
 * - 14 rounded step nodes, each with a title and a one-line detail;
 * - three arrow types: solid = main flow, dashed = repair loop,
 *   dotted = source-error guard; legend bottom-left;
 * - whole diagram in a square canvas; zoom (+/-/reset), wheel zoom at
 *   cursor and drag-pan; the page is English-only.
 */

const fs = require("fs");
const path = require("path");

const OUT = path.join(__dirname, "..", "src", "web", "public", "graphy", "output", "workflow-compact.html");

const W = 1000; // square canvas
const BW = 416, BH = 82, RX = 18;
const COL_L = 64, COL_R = 520;
const ROWS = [92, 214, 336, 458, 580, 702, 824];

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif";

const NODES = [
  // left column: top -> bottom
  { id: "manifest", x: COL_L, y: ROWS[0], title: "Input Manifest", detail: "books · runs · config", color: "#17304F", soft: "#F8FAFD", stroke: "#B9C9DA" },
  { id: "chunks", x: COL_L, y: ROWS[1], title: "Section Chunks", detail: "section keys + inner blocks", color: "#0F766E", soft: "#F5FBF9", stroke: "#A9D8CD" },
  { id: "chain", x: COL_L, y: ROWS[2], title: "Section Chain", detail: "reasoning steps + conditions", color: "#0F766E", soft: "#F5FBF9", stroke: "#A9D8CD" },
  { id: "blocklogic", x: COL_L, y: ROWS[3], title: "Block Logic", detail: "small chain + step map", color: "#0F766E", soft: "#F5FBF9", stroke: "#A9D8CD" },
  { id: "questions", x: COL_L, y: ROWS[4], title: "Question Set", detail: "QA · TF · SC · MC", color: "#2563A9", soft: "#F5F9FE", stroke: "#AFC8E6" },
  { id: "quality", x: COL_L, y: ROWS[5], title: "Quality Audit", detail: "source + blind review", color: "#B45309", soft: "#FFFCF5", stroke: "#E3C98F" },
  { id: "lean", x: COL_L, y: ROWS[6], title: "Lean Gate", detail: "kernel + trap checks", color: "#4B3FA8", soft: "#F8F7FF", stroke: "#C5BDEB" },
  // right column: bottom -> top flow
  { id: "eval", x: COL_R, y: ROWS[6], title: "Closed-Book Eval", detail: "DS + Qwen4 answers", color: "#4B3FA8", soft: "#F8F7FF", stroke: "#C5BDEB" },
  { id: "analysis", x: COL_R, y: ROWS[5], title: "Wrong-Answer Analysis", detail: "reasoning + arbitration", color: "#9A3412", soft: "#FEF9F7", stroke: "#E3C3BC" },
  { id: "attribute", x: COL_R, y: ROWS[4], title: "Fault Attribution", detail: "model / question / both", color: "#9A3412", soft: "#FEF9F7", stroke: "#E3C3BC" },
  { id: "srcerr", x: COL_R, y: ROWS[3], title: "Textbook Errors", detail: "source span registry", color: "#B42318", soft: "#FFF8F7", stroke: "#EABFBA" },
  { id: "repair", x: COL_R, y: ROWS[2], title: "Item Repair", detail: "corrected fact first", color: "#1E7A54", soft: "#F5FBF7", stroke: "#AFD6C2" },
  { id: "reaudit", x: COL_R, y: ROWS[1], title: "Re-Audit & Eval", detail: "quality · Lean · answers", color: "#1E7A54", soft: "#F5FBF7", stroke: "#AFD6C2" },
  { id: "guard", x: COL_R, y: ROWS[0], title: "Generation Guard", detail: "known_source_errors", color: "#1E7A54", soft: "#F5FBF7", stroke: "#AFD6C2" },
];
const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));

function box(n, idx) {
  const y = n.y;
  return `<g>
    <rect x="${n.x}" y="${y - BH / 2}" width="${BW}" height="${BH}" rx="${RX}" ry="${RX}" fill="${n.soft}" stroke="${n.stroke}" stroke-width="1.6"/>
    <rect x="${n.x}" y="${y - BH / 2}" width="7" height="${BH}" rx="3.5" fill="${n.color}"/>
    <text x="${n.x + BW - 16}" y="${y - BH / 2 + 18}" text-anchor="end" font-family="${FONT}" font-size="11" font-weight="700" fill="#94A3B8">${String(idx + 1).padStart(2, "0")}</text>
    <text x="${n.x + BW / 2}" y="${y - 2}" text-anchor="middle" font-family="${FONT}" font-size="19" font-weight="650" fill="${n.color}">${n.title}</text>
    <text x="${n.x + BW / 2}" y="${y + 21}" text-anchor="middle" font-family="${FONT}" font-size="12.5" fill="#526174">${n.detail}</text>
  </g>`;
}

function arrowPath(d, type) {
  const stroke = type === "dash" ? "#B45309" : type === "dot" ? "#B42318" : "#64748B";
  const dash = type === "dash" ? 'stroke-dasharray="9 7"' : type === "dot" ? 'stroke-dasharray="2.5 6"' : "";
  const marker = type === "dash" ? "arrowDash" : type === "dot" ? "arrowDot" : "arrowMain";
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round" ${dash} marker-end="url(#${marker})"/>`;
}

function buildSvg() {
  const parts = [];
  const down = [["manifest", "chunks"], ["chunks", "chain"], ["chain", "blocklogic"], ["blocklogic", "questions"], ["questions", "quality"], ["quality", "lean"]];
  for (const [a, b] of down) {
    const A = byId[a], B = byId[b];
    parts.push(arrowPath(`M ${A.x + BW / 2} ${A.y + BH / 2 + 4} L ${B.x + BW / 2} ${B.y - BH / 2 - 6}`, "main"));
  }
  // cross: Lean Gate -> Closed-Book Eval
  parts.push(arrowPath(`M ${COL_L + BW + 4} ${ROWS[6]} L ${COL_R - 6} ${ROWS[6]}`, "main"));
  // right column upward main flow: eval -> analysis -> attribution
  const up = [["eval", "analysis"], ["analysis", "attribute"]];
  for (const [a, b] of up) {
    const A = byId[a], B = byId[b];
    parts.push(arrowPath(`M ${A.x + BW / 2} ${A.y - BH / 2 - 4} L ${B.x + BW / 2} ${B.y + BH / 2 + 6}`, "main"));
  }
  // source-error branch: attribution -> textbook errors -> item repair -> re-audit
  for (const [a, b, type] of [["attribute", "srcerr", "dot"], ["srcerr", "repair", "dot"], ["repair", "reaudit", "dash"]]) {
    const A = byId[a], B = byId[b];
    parts.push(arrowPath(`M ${A.x + BW / 2} ${A.y - BH / 2 - 4} L ${B.x + BW / 2} ${B.y + BH / 2 + 6}`, type));
  }
  // guard connection: textbook errors -> generation guard (right margin)
  parts.push(arrowPath(`M ${COL_R + BW} ${ROWS[3]} L 966 ${ROWS[3]} L 966 ${ROWS[0]} L ${COL_R + BW + 6} ${ROWS[0]}`, "dot"));
  // repair loop: re-audit -> quality audit (channel between columns)
  parts.push(arrowPath(`M ${COL_R} ${ROWS[1]} L 500 ${ROWS[1]} L 500 ${ROWS[5]} L ${COL_L + BW + 6} ${ROWS[5]}`, "dash"));
  // guard injection: generation guard -> question set (top/left margin)
  parts.push(arrowPath(`M ${COL_R} ${ROWS[0]} L 504 ${ROWS[0]} L 504 30 L 32 30 L 32 ${ROWS[4]} L ${COL_L - 6} ${ROWS[4]}`, "dot"));

  for (let i = 0; i < NODES.length; i++) parts.push(box(NODES[i], i));

  // legend bottom-left
  const ly = 904;
  const legend = [
    { type: "main", label: "Main flow" },
    { type: "dash", label: "Repair / re-audit loop" },
    { type: "dot", label: "Source-error correction" },
  ];
  const legendSvg = legend.map((l, i) => {
    const y = ly + i * 28;
    return `${arrowPath(`M 64 ${y} L 122 ${y}`, l.type)}<text x="136" y="${y + 5}" font-family="${FONT}" font-size="14.5" fill="#334155">${l.label}</text>`;
  }).join("\n  ");
  return `<svg id="compact-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" role="img" aria-label="Compact workflow: 14 detailed steps and typed arrows">
  <defs>
    <marker id="arrowMain" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" viewBox="0 0 10 10" refX="8.2" refY="5" orient="auto"><path d="M0.5,0.8 L9.4,5 L0.5,9.2 z" fill="#64748B"/></marker>
    <marker id="arrowDash" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" viewBox="0 0 10 10" refX="8.2" refY="5" orient="auto"><path d="M0.5,0.8 L9.4,5 L0.5,9.2 z" fill="#B45309"/></marker>
    <marker id="arrowDot" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" viewBox="0 0 10 10" refX="8.2" refY="5" orient="auto"><path d="M0.5,0.8 L9.4,5 L0.5,9.2 z" fill="#B42318"/></marker>
  </defs>
  <rect x="0" y="0" width="${W}" height="${W}" fill="#FFFFFF"/>
  ${parts.join("\n  ")}
  ${legendSvg}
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
html, body { margin: 0; height: 100%; background: var(--soft); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; }
body { display: flex; flex-direction: column; overflow: hidden; }
header { flex: 0 0 auto; background: #fff; border-bottom: 1px solid var(--line); padding: 12px 22px 10px; }
.eyebrow { font-size: 10px; font-weight: 700; letter-spacing: .14em; color: #7D8A9B; text-transform: uppercase; }
h1 { margin: 2px 0 0; font-size: 20px; letter-spacing: -.01em; }
.subtitle { margin: 2px 0 0; color: var(--muted); font-size: 12px; }
main { flex: 1 1 auto; min-height: 0; display: flex; align-items: center; justify-content: center; padding: 14px; }
.zoom-wrap { position: relative; width: min(92vh, 92vw); max-width: 1040px; aspect-ratio: 1 / 1; background: #fff; border: 1px solid var(--line); border-radius: 16px; box-shadow: 0 10px 30px rgba(23,48,79,.08); overflow: hidden; touch-action: none; }
.zoom-wrap svg { display: block; width: 100%; height: 100%; will-change: transform; }
.zoom-wrap.zoomed { cursor: grab; }
[data-zoom-ui] { position: absolute; top: 10px; right: 10px; z-index: 5; display: flex; gap: 6px; }
[data-zoom-ui] button { width: 34px; height: 34px; border-radius: 10px; border: 1px solid var(--line); background: rgba(255,255,255,.92); color: var(--ink); font-size: 16px; font-weight: 700; cursor: pointer; box-shadow: 0 2px 8px rgba(23,48,79,.08); }
[data-zoom-ui] button:hover { background: #EEF5FC; }
.zoom-hint { position: absolute; right: 14px; bottom: 12px; z-index: 5; font-size: 11px; color: var(--muted); background: rgba(255,255,255,.88); border-radius: 8px; padding: 3px 8px; }
</style>
</head>
<body>
<header>
  <div class="eyebrow">Workflow Graph · Compact Steps</div>
  <h1>Workflow Steps · Detailed Compact View</h1>
  <p class="subtitle">14 step nodes · rounded boxes with one-line detail · three arrow types (solid main flow / dashed repair loop / dotted source-error guard) · legend bottom-left · scroll to zoom, drag to pan</p>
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
module.exports = { buildPage, buildSvg, ZOOM_SCRIPT };

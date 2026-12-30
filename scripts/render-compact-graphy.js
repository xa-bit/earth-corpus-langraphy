#!/usr/bin/env node
"use strict";

/**
 * Compact workflow graphy — detailed English steps view.
 *
 *   node scripts/render-compact-graphy.js
 *
 * Produces src/web/public/graphy/output/workflow-compact.html:
 * - 16 near-square rounded step nodes (4 × 4 grid), each with a step
 *   number, a title and a one-line detail;
 * - three arrow types: solid = main flow, dashed = repair / re-audit loop,
 *   dotted = source-error correction; legend at the bottom;
 * - square canvas; zoom (+/-/reset), wheel zoom at cursor and drag-pan;
 * - the whole page is English-only.
 */

const fs = require("fs");
const path = require("path");

const OUT = path.join(__dirname, "..", "src", "web", "public", "graphy", "output", "workflow-compact.html");

const W = 1000; // square canvas
const BW = 186, BH = 186, RX = 26;
const X = [89, 301, 513, 725];
const Y = [89, 301, 513, 725];

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif";

const NODES = [
  // row 0 — left to right
  { id: "manifest", x: X[0], y: Y[0], step: 1, title: "Input Manifest", detail: "books · runs · config", color: "#17304F", soft: "#F8FAFD", stroke: "#B9C9DA" },
  { id: "chunks", x: X[1], y: Y[0], step: 2, title: "Section Chunks", detail: "section keys + inner blocks", color: "#0F766E", soft: "#F5FBF9", stroke: "#A9D8CD" },
  { id: "chain", x: X[2], y: Y[0], step: 3, title: "Section Chain", detail: "reasoning steps + conditions", color: "#0F766E", soft: "#F5FBF9", stroke: "#A9D8CD" },
  { id: "blocklogic", x: X[3], y: Y[0], step: 4, title: "Block Logic", detail: "small chain + step map", color: "#0F766E", soft: "#F5FBF9", stroke: "#A9D8CD" },
  // row 1 — right to left
  { id: "questions", x: X[3], y: Y[1], step: 5, title: "Question Set", detail: "QA · TF · SC · MC", color: "#2563A9", soft: "#F5F9FE", stroke: "#AFC8E6" },
  { id: "quality", x: X[2], y: Y[1], step: 6, title: "Quality Audit", detail: "source + blind review", color: "#B45309", soft: "#FFFCF5", stroke: "#E3C98F" },
  { id: "lean", x: X[1], y: Y[1], step: 7, title: "Lean Gate", detail: "kernel + trap checks", color: "#4B3FA8", soft: "#F8F7FF", stroke: "#C5BDEB" },
  { id: "eval", x: X[0], y: Y[1], step: 8, title: "Closed-Book Eval", detail: "DS + Qwen4 answers", color: "#4B3FA8", soft: "#F8F7FF", stroke: "#C5BDEB" },
  // row 2 — left to right
  { id: "analysis", x: X[0], y: Y[2], step: 9, title: "Wrong-Answer Analysis", detail: "reasoning + arbitration", color: "#9A3412", soft: "#FEF9F7", stroke: "#E3C3BC" },
  { id: "attribute", x: X[1], y: Y[2], step: 10, title: "Fault Attribution", detail: "model / question / both", color: "#9A3412", soft: "#FEF9F7", stroke: "#E3C3BC" },
  { id: "srcerr", x: X[2], y: Y[2], step: 11, title: "Textbook Errors", detail: "source span registry", color: "#B42318", soft: "#FFF8F7", stroke: "#EABFBA" },
  { id: "repair", x: X[3], y: Y[2], step: 12, title: "Item Repair", detail: "corrected fact first", color: "#1E7A54", soft: "#F5FBF7", stroke: "#AFD6C2" },
  // row 3 — left to right
  { id: "modelerr", x: X[0], y: Y[3], step: 13, title: "Model-Error Report", detail: "capability findings", color: "#9A3412", soft: "#FEF9F7", stroke: "#E3C3BC" },
  { id: "reports", x: X[1], y: Y[3], step: 14, title: "Final Reports", detail: "docs · summary · UI", color: "#9A3412", soft: "#FEF9F7", stroke: "#E3C3BC" },
  { id: "guard", x: X[2], y: Y[3], step: 15, title: "Generation Guard", detail: "known_source_errors", color: "#1E7A54", soft: "#F5FBF7", stroke: "#AFD6C2" },
  { id: "reaudit", x: X[3], y: Y[3], step: 16, title: "Re-Audit & Eval", detail: "quality · Lean · answers", color: "#1E7A54", soft: "#F5FBF7", stroke: "#AFD6C2" },
];
const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));

function box(n) {
  const y = n.y;
  const titleSize = n.title.length > 19 ? 14.5 : n.title.length > 16 ? 16 : 18;
  const detailSize = n.detail.length > 25 ? 11 : 12.3;
  return `<g>
    <rect x="${n.x}" y="${y}" width="${BW}" height="${BH}" rx="${RX}" ry="${RX}" fill="${n.soft}" stroke="${n.stroke}" stroke-width="1.6" filter="url(#softShadow)"/>
    <rect x="${n.x}" y="${y + 22}" width="6" height="${BH - 44}" rx="3" fill="${n.color}" opacity="0.92"/>
    <rect x="${n.x + 16}" y="${y + 15}" width="36" height="22" rx="11" fill="#FFFFFF" stroke="${n.stroke}" stroke-width="1"/>
    <text x="${n.x + 34}" y="${y + 30.5}" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="700" fill="${n.color}">${String(n.step).padStart(2, "0")}</text>
    <text x="${n.x + BW / 2}" y="${y + 103}" text-anchor="middle" font-family="${FONT}" font-size="${titleSize}" font-weight="650" fill="${n.color}">${n.title}</text>
    <text x="${n.x + BW / 2}" y="${y + 129}" text-anchor="middle" font-family="${FONT}" font-size="${detailSize}" fill="#526174">${n.detail}</text>
  </g>`;
}

function arrowPath(d, type) {
  const stroke = type === "dash" ? "#B45309" : type === "dot" ? "#B42318" : "#64748B";
  const dash = type === "dash" ? 'stroke-dasharray="9 7"' : type === "dot" ? 'stroke-dasharray="2.5 6"' : "";
  const marker = type === "dash" ? "arrowDash" : type === "dot" ? "arrowDot" : "arrowMain";
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" ${dash} marker-end="url(#${marker})"/>`;
}

function buildSvg() {
  const parts = [];
  const c = (id) => byId[id];
  const cx = (id) => c(id).x + BW / 2;
  const cy = (id) => c(id).y + BH / 2;
  // main snake: row 0 L→R, row 1 R→L, row 2 L→R
  const hRight = [["manifest", "chunks"], ["chunks", "chain"], ["chain", "blocklogic"], ["analysis", "attribute"], ["attribute", "srcerr"], ["srcerr", "repair"], ["modelerr", "reports"]];
  for (const [a, b] of hRight) {
    parts.push(arrowPath(`M ${c(a).x + BW + 4} ${cy(a)} L ${c(b).x - 5} ${cy(b)}`, "main"));
  }
  const hLeft = [["questions", "quality"], ["quality", "lean"], ["lean", "eval"]];
  for (const [a, b] of hLeft) {
    parts.push(arrowPath(`M ${c(a).x - 4} ${cy(a)} L ${c(b).x + BW + 5} ${cy(b)}`, "main"));
  }
  // row transfers
  for (const [a, b] of [["blocklogic", "questions"], ["eval", "analysis"]]) {
    parts.push(arrowPath(`M ${cx(a)} ${c(a).y + BH + 4} L ${cx(b)} ${c(b).y - 5}`, "main"));
  }
  // model-error branch: fault attribution -> model-error report (down through the row gap, solid)
  parts.push(arrowPath(`M ${cx("attribute")} ${c("attribute").y + BH + 4} L ${cx("attribute")} 712 L ${cx("modelerr")} 712 L ${cx("modelerr")} ${c("modelerr").y - 5}`, "main"));
  // source-error branch: attribution -> textbook errors
  parts.push(arrowPath(`M ${c("attribute").x + BW + 4} ${cy("attribute")} L ${c("srcerr").x - 5} ${cy("srcerr")}`, "dot"));
  // textbook errors -> item repair
  parts.push(arrowPath(`M ${c("srcerr").x + BW + 4} ${cy("srcerr")} L ${c("repair").x - 5} ${cy("repair")}`, "dot"));
  // textbook errors -> generation guard (down)
  parts.push(arrowPath(`M ${cx("srcerr")} ${c("srcerr").y + BH + 4} L ${cx("guard")} ${c("guard").y - 5}`, "dot"));
  // textbook errors -> final reports (short diagonal, dotted)
  parts.push(arrowPath(`M ${c("srcerr").x + 22} ${c("srcerr").y + BH + 2} L ${c("reports").x + BW - 22} ${c("reports").y - 4}`, "dot"));
  // item repair -> re-audit & eval (down, dashed)
  parts.push(arrowPath(`M ${cx("repair")} ${c("repair").y + BH + 4} L ${cx("reaudit")} ${c("reaudit").y - 5}`, "dash"));
  // generation guard -> question set (channel between cols 2 and 3, dotted)
  parts.push(arrowPath(`M ${c("guard").x + BW + 4} ${cy("guard")} L 712 ${cy("guard")} L 712 ${cy("questions")} L ${c("questions").x - 5} ${cy("questions")}`, "dot"));
  // re-audit & eval -> question set (right margin, dashed loop)
  parts.push(arrowPath(`M ${c("reaudit").x + BW + 4} ${cy("reaudit")} L 966 ${cy("reaudit")} L 966 ${cy("questions")} L ${c("questions").x + BW + 5} ${cy("questions")}`, "dash"));

  for (const n of NODES) parts.push(box(n));

  // legend along the bottom-left
  const ly = 966;
  const legend = [
    { x: 89, type: "main", label: "Main flow" },
    { x: 322, type: "dash", label: "Repair / re-audit loop" },
    { x: 648, type: "dot", label: "Source-error correction" },
  ];
  const legendSvg = legend.map((l) => `${arrowPath(`M ${l.x} ${ly} L ${l.x + 48} ${ly}`, l.type)}<text x="${l.x + 58}" y="${ly + 5}" font-family="${FONT}" font-size="14" fill="#334155">${l.label}</text>`).join("\n  ");
  return `<svg id="compact-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" role="img" aria-label="Compact workflow: 16 detailed near-square steps and typed arrows">
  <defs>
    <filter id="softShadow" x="-12%" y="-12%" width="124%" height="130%"><feDropShadow dx="0" dy="2" stdDeviation="2.6" flood-color="#17304F" flood-opacity="0.10"/></filter>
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
.zoom-wrap { position: relative; width: min(92vh, 92vw); max-width: 1040px; aspect-ratio: 1 / 1; background: #fff; border: 1px solid var(--line); border-radius: 20px; box-shadow: 0 12px 34px rgba(23,48,79,.09); overflow: hidden; touch-action: none; }
.zoom-wrap svg { display: block; width: 100%; height: 100%; will-change: transform; }
.zoom-wrap.zoomed { cursor: grab; }
[data-zoom-ui] { position: absolute; top: 10px; right: 10px; z-index: 5; display: flex; gap: 6px; }
[data-zoom-ui] button { width: 34px; height: 34px; border-radius: 10px; border: 1px solid var(--line); background: rgba(255,255,255,.92); color: var(--ink); font-size: 16px; font-weight: 700; cursor: pointer; box-shadow: 0 2px 8px rgba(23,48,79,.08); }
[data-zoom-ui] button:hover { background: #EEF5FC; }
.zoom-hint { position: absolute; left: 14px; top: 12px; z-index: 5; font-size: 11px; color: var(--muted); background: rgba(255,255,255,.88); border-radius: 8px; padding: 3px 8px; }
</style>
</head>
<body>
<header>
  <div class="eyebrow">Workflow Graph · Compact Steps</div>
  <h1>Workflow Steps · Detailed Compact View</h1>
  <p class="subtitle">16 step nodes · near-square rounded boxes with one-line detail · three arrow types (solid main flow / dashed repair loop / dotted source-error correction) · legend bottom · scroll to zoom, drag to pan</p>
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

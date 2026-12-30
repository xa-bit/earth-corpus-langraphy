#!/usr/bin/env node
"use strict";

/**
 * Compact workflow graphy — steps-only view.
 *
 *   node scripts/render-compact-graphy.js
 *
 * Produces src/web/public/graphy/output/workflow-compact.html:
 * - rounded rectangles only (≤3 words per box) + arrows, nothing else;
 * - three arrow types (solid main flow / dashed repair loop / dotted
 *   source-error fix) with a legend in the bottom-left corner;
 * - the whole diagram is confined to a square area and offers zoom
 *   (+/−/reset buttons, wheel-zoom at cursor, drag-pan).
 * Chinese labels are authored directly (not routed through localize-graphy).
 */

const fs = require("fs");
const path = require("path");

const OUT = path.join(__dirname, "..", "src", "web", "public", "graphy", "output", "workflow-compact.html");

const W = 1000; // square canvas
const BW = 300, BH = 78, RX = 18;
const COL_L = 90, COL_R = 610; // box left edges
const ROWS = [110, 270, 430, 590, 750];

const NODES = [
  { id: "frame", x: COL_L, y: ROWS[0], label: "框架构建", color: "#17304F", soft: "#F8FAFD", stroke: "#B9C9DA" },
  { id: "chain", x: COL_L, y: ROWS[1], label: "逻辑链提取", color: "#0F766E", soft: "#F5FBF9", stroke: "#A9D8CD" },
  { id: "blocks", x: COL_L, y: ROWS[2], label: "内切分块", color: "#0F766E", soft: "#F5FBF9", stroke: "#A9D8CD" },
  { id: "compose", x: COL_L, y: ROWS[3], label: "题目生成", color: "#2563A9", soft: "#F5F9FE", stroke: "#AFC8E6" },
  { id: "lean", x: COL_L, y: ROWS[4], label: "Lean 门禁", color: "#4B3FA8", soft: "#F8F7FF", stroke: "#C5BDEB" },
  { id: "audit", x: COL_R, y: ROWS[4], label: "质量审计", color: "#B45309", soft: "#FFFCF5", stroke: "#E3C98F" },
  { id: "eval", x: COL_R, y: ROWS[3], label: "闭卷评测", color: "#4B3FA8", soft: "#F8F7FF", stroke: "#C5BDEB" },
  { id: "attr", x: COL_R, y: ROWS[2], label: "错误归因", color: "#9A3412", soft: "#FEF9F7", stroke: "#E3C3BC" },
  { id: "srcerr", x: COL_R, y: ROWS[1], label: "原文错误", color: "#B42318", soft: "#FFF8F7", stroke: "#EABFBA" },
  { id: "repair", x: COL_R, y: ROWS[0], label: "题目修复", color: "#1E7A54", soft: "#F5FBF7", stroke: "#AFD6C2" },
];
const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));

function box(n) {
  return `<g>
    <rect x="${n.x}" y="${n.y - BH / 2}" width="${BW}" height="${BH}" rx="${RX}" ry="${RX}" fill="${n.soft}" stroke="${n.stroke}" stroke-width="1.6"/>
    <rect x="${n.x}" y="${n.y - BH / 2}" width="7" height="${BH}" rx="3.5" fill="${n.color}"/>
    <text x="${n.x + BW / 2}" y="${n.y + 8}" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif" font-size="24" font-weight="600" fill="${n.color}">${n.label}</text>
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
  // left column: top -> bottom main flow
  for (let i = 0; i < 4; i++) {
    const a = NODES[i], b = NODES[i + 1];
    parts.push(arrowPath(`M ${a.x + BW / 2} ${a.y + BH / 2 + 3} L ${b.x + BW / 2} ${b.y - BH / 2 - 7}`, "main"));
  }
  // cross: lean gate -> quality audit
  parts.push(arrowPath(`M ${COL_L + BW + 7} ${ROWS[4]} L ${COL_R - 8} ${ROWS[4]}`, "main"));
  // right column: audit -> eval -> attr -> srcerr (upward)
  const up = [["audit", "eval"], ["eval", "attr"], ["attr", "srcerr"]];
  for (const [a, b] of up) {
    const type = a === "attr" ? "dot" : "main";
    parts.push(arrowPath(`M ${COL_R + BW / 2} ${byId[a].y - BH / 2 - 3} L ${COL_R + BW / 2} ${byId[b].y + BH / 2 + 7}`, type));
  }
  // dashed repair loop: audit (right margin up) -> repair; repair (channel down) -> compose
  parts.push(arrowPath(`M ${COL_R + BW + 3} ${ROWS[4]} L 955 ${ROWS[4]} L 955 ${ROWS[0]} L ${COL_R + BW + 7} ${ROWS[0]}`, "dash"));
  parts.push(arrowPath(`M ${COL_R} ${ROWS[0]} L 530 ${ROWS[0]} L 530 ${ROWS[3]} L ${COL_L + BW + 7} ${ROWS[3]}`, "dash"));
  // nodes
  for (const n of NODES) parts.push(box(n));
  // legend (bottom-left corner)
  const ly = 850;
  const legend = [
    { type: "main", label: "主流程" },
    { type: "dash", label: "修复循环" },
    { type: "dot", label: "原文错误修正" },
  ];
  const legendSvg = legend.map((l, i) => {
    const y = ly + i * 34;
    const line = arrowPath(`M 70 ${y} L 150 ${y}`, l.type).replace('marker-end="url(#arrowMain)"', "").replace('marker-end="url(#arrowDash)"', "").replace('marker-end="url(#arrowDot)"', "");
    return `${line}<text x="166" y="${y + 6}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif" font-size="17" fill="#334155">${l.label}</text>`;
  }).join("\n  ");
  return `<svg id="compact-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" role="img" aria-label="Compact workflow: rounded steps and arrows">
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
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Workflow · 简洁步骤视图</title>
<style>
:root { --ink:#122033; --muted:#667085; --line:#DCE5EE; --soft:#F4F7FB; }
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: var(--soft); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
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
.zoom-hint { position: absolute; left: 14px; top: 12px; z-index: 5; font-size: 11px; color: var(--muted); background: rgba(255,255,255,.85); border-radius: 8px; padding: 3px 8px; }
</style>
</head>
<body>
<header>
  <div class="eyebrow">Workflow Graph · 简洁版</div>
  <h1>流程步骤图 · 仅步骤与箭头</h1>
  <p class="subtitle">每框 ≤3 词 · 三种箭头(实线主流程 / 虚线修复循环 / 点线原文错误修正)· 图例见左下 · 滚轮缩放 / 拖拽平移</p>
</header>
<main>
  <div class="zoom-wrap" data-zoomable>
    <div class="zoom-hint">滚轮缩放 · 拖拽平移</div>
    <div data-zoom-ui>
      <button type="button" data-zoom-act="in" aria-label="放大">＋</button>
      <button type="button" data-zoom-act="out" aria-label="缩小">－</button>
      <button type="button" data-zoom-act="reset" aria-label="重置">⟲</button>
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

#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { pathToFileURL } = require("url");

const W = 1600;
const H = 1420;
const parts = [];

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function rect(x, y, w, h, fill, stroke, radius = 16, extra = "") {
  parts.push(
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="1.4"${extra}/>`
  );
}

function text(x, y, value, { size = 14, weight = 400, fill = "#101828", anchor = "middle", cls = "" } = {}) {
  parts.push(
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Arial, 'PingFang SC', 'Microsoft YaHei', sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}"${cls ? ` class="${cls}"` : ""}>${esc(value)}</text>`
  );
}

function box(x, y, w, h, title, subtitle, palette) {
  rect(x, y, w, h, palette.fill, palette.stroke, 14);
  if (subtitle) {
    text(x + w / 2, y + h / 2 - 4, title, { size: palette.titleSize || 14, weight: 700, fill: palette.title });
    text(x + w / 2, y + h / 2 + 16, subtitle, { size: palette.subSize || 11.5, fill: palette.sub || "#475467" });
  } else {
    text(x + w / 2, y + h / 2 + 5, title, { size: palette.titleSize || 13.5, weight: 700, fill: palette.title });
  }
}

function panel(x, y, w, h, title, palette) {
  rect(x, y, w, h, "#ffffff", palette.stroke, 20, ' filter="url(#shadow)"');
  parts.push(`<rect x="${x + 18}" y="${y + 18}" width="6" height="${h - 36}" rx="3" fill="${palette.accent}"/>`);
  text(x + 34, y + 40, title, { size: 17, weight: 700, fill: palette.title, anchor: "start" });
}

function arrow(x1, y1, x2, y2, { dashed = false, label = null, labelX, labelY, color = "#667085" } = {}) {
  parts.push(
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2"${dashed ? ' stroke-dasharray="7 6"' : ""} marker-end="url(#arrow)"/>`
  );
  if (label) {
    text(labelX === undefined ? (x1 + x2) / 2 : labelX, labelY === undefined ? (y1 + y2) / 2 - 8 : labelY, label, {
      size: 11.5,
      fill: "#475467",
    });
  }
}

function arrowPath(d, { dashed = false, color = "#667085" } = {}) {
  parts.push(
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="2"${dashed ? ' stroke-dasharray="7 6"' : ""} marker-end="url(#arrow)"/>`
  );
}

parts.push(`<?xml version="1.0" encoding="UTF-8"?>`);
parts.push(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc">`
);
parts.push(`<title id="title">earth-corpus-langraphy scheduler v2 workflow</title>`);
parts.push(
  `<desc id="desc">Nonlinear scientific corpus workflow: markdown cleaning, chapter-aware chunking, titles, single-chunk knowledge and questions, exhaustive title-only cross-chunk pairing, cross knowledge and questions, per-question classification, answers and thinking, final statistics and three overview outputs, all scheduled through a dependency-aware task store.</desc>`
);
parts.push(`<defs>
  <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M 0 0 L 10 5 L 0 10 z" fill="#667085"/>
  </marker>
  <filter id="shadow" x="-10%" y="-10%" width="120%" height="130%">
    <feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#101828" flood-opacity="0.10"/>
  </filter>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="#f7f9fd"/>
    <stop offset="100%" stop-color="#eef4fb"/>
  </linearGradient>
</defs>`);
parts.push(`<rect width="${W}" height="${H}" fill="url(#bg)"/>`);

text(W / 2, 46, "earth-corpus-langraphy · 非线性科学语料工作流 (scheduler v2)", { size: 30, weight: 700 });
text(
  W / 2,
  78,
  "LangGraph.js coordinator + TaskStore · dependency-aware parallel branches · per-pair knowledge wait · resumable and overrideable",
  { size: 14.5, fill: "#475467" }
);

const palettePrep = { fill: "#f2f4f7", stroke: "#d0d5dd", title: "#101828", sub: "#475467" };
const paletteStep4 = { fill: "#ffffff", stroke: "#84adff", title: "#175cd3", sub: "#475467" };
const paletteStep5 = { fill: "#ffffff", stroke: "#b692f6", title: "#6941c6", sub: "#475467" };
const paletteQA = { fill: "#ecfdf3", stroke: "#75e0a7", title: "#067647", sub: "#475467" };

// Input and scheduler header.
rect(50, 120, 410, 74, "#eef4ff", "#b2ccff", 16);
text(255, 150, "Converted Markdown books", { size: 15, weight: 700, fill: "#175cd3" });
text(255, 172, "one Book = one source file; chapters, sections, paragraphs", { size: 11.5, fill: "#475467" });

rect(500, 120, 520, 74, "#101828", "#101828", 16);
text(760, 150, "Coordinator (LangGraph state machine)", { size: 15, weight: 700, fill: "#ffffff" });
text(760, 172, "TaskStore: ready queue · deps · all_terminal waits · retries · resume", { size: 11, fill: "#d0d5dd" });

rect(1050, 120, 500, 74, "#344054", "#344054", 16);
text(1300, 150, "Worker pool", { size: 15, weight: 700, fill: "#ffffff" });
text(1300, 172, "prep · knowledge · question · cross · qa workers", { size: 11.5, fill: "#e4e7ec" });

arrow(460, 157, 500, 157);
arrow(1020, 157, 1050, 157);

// Coordination bus to the preparation tasks.
parts.push(`<line x1="760" y1="194" x2="760" y2="220" stroke="#667085" stroke-width="2" stroke-dasharray="7 6"/>`);
parts.push(`<line x1="230" y1="220" x2="1050" y2="220" stroke="#667085" stroke-width="2" stroke-dasharray="7 6"/>`);
arrow(230, 220, 230, 250);
arrow(640, 220, 640, 250);
arrow(1050, 220, 1050, 250);
text(1420, 216, "tasks are dispatched by readiness, not by a global round barrier", { size: 11, fill: "#667085" });

// Preparation.
box(50, 250, 360, 78, "1 · Markdown cleaning", "bundled Markdown core (conservative)", palettePrep);
box(460, 250, 360, 78, "2 · Chapter-aware chunking", "bundled chapter-aware chunker: chapters, sections, paragraphs", palettePrep);
box(870, 250, 360, 78, "3 · Deterministic title assignment", "chapter + section path; no LLM", palettePrep);
arrow(410, 289, 460, 289);
arrow(820, 289, 870, 289);

// Title output reaches both branches.
arrowPath("M 1050 328 L 1050 354 L 410 354 L 410 390");
arrowPath("M 1050 354 L 1175 354 L 1175 390");
text(760, 345, "knowledge, questions, Basic dedup and all-pair screening are created as related tasks", { size: 11, fill: "#667085" });

// Step 4 panel.
panel(50, 390, 720, 450, "Step 4 · Single-chunk branch (windowed, per chunk)", { stroke: "#d1e0ff", accent: "#2e90fa", title: "#175cd3" });
const step4 = [
  "4-1 · Windowed knowledge extraction",
  "4-2 · Knowledge value judgment",
  "4-3 · Knowledge format + source-evidence check",
  "4-4 · Basic + Single question generation",
  "4-5 · Question value judgment",
  "4-6 · Question format + leakage check",
  "4-7 · Basic-only deduplication",
];
step4.forEach((label, i) => {
  const y = 430 + i * 49;
  box(74, y, 672, 40, label, null, paletteStep4);
  if (i < step4.length - 1) arrow(410, y + 40, 410, y + 49);
});
text(410, 818, "Single accepted questions enter 6 and 7 immediately; Basic questions wait for 4-7.", { size: 11.5, fill: "#475467" });

// Step 5 panel.
panel(800, 390, 750, 450, "Step 5 · Cross-chunk branch (all pairs, per-pair local wait)", { stroke: "#e9d7fe", accent: "#7a5af8", title: "#6941c6" });
const step5 = [
  "5-1 · Exhaustive title-only pairing across all chunks and books",
  "5-2 · Title-only pair screening (no similarity pre-filter)",
  "5-2 · Wait for BOTH chunks' knowledge tasks (A + B)",
  "5-3 · Cross-chunk relation + variable analysis",
  "5-4 · Cross-chunk knowledge synthesis",
  "5-5 · Cross knowledge value + format checks",
  "5-6 · Cross-chunk question generation",
  "5-7 · Value + necessity + format checks",
];
step5.forEach((label, i) => {
  const y = 430 + i * 43;
  box(824, y, 702, 36, label, null, paletteStep5);
  if (i < step5.length - 1) arrow(1175, y + 36, 1175, y + 43);
});
text(1175, 782, "No similarity pref-filter. C(N,2) pairs. A pair never waits for unrelated chunks.", { size: 11.5, fill: "#475467" });
text(1175, 802, "pairInit waits for all titles; pairRelation waits only for its two knowledge tasks.", { size: 11.5, fill: "#475467" });

// Accepted questions fan out to per-question tasks.
parts.push(`<line x1="410" y1="840" x2="410" y2="872" stroke="#667085" stroke-width="2"/>`);
parts.push(`<line x1="1175" y1="840" x2="1175" y2="872" stroke="#667085" stroke-width="2"/>`);
parts.push(`<line x1="180" y1="872" x2="1175" y2="872" stroke="#667085" stroke-width="2"/>`);
arrow(180, 872, 180, 910);
arrow(490, 872, 490, 910);
text(800, 864, "accepted Single, kept Basic and accepted Cross questions fan out per question", { size: 11.5, fill: "#475467" });

// Step 6-10 row.
box(40, 910, 280, 84, "6 · Classification", "max 2 L1 + max 2 L2; basic question statistics", paletteQA);
box(350, 910, 280, 84, "7 · Answer generation", "per question; four-stage q-a pipeline", paletteQA);
box(660, 910, 280, 84, "8 · Thinking generation", "per QA; prepare → generate", paletteQA);
box(970, 910, 280, 84, "9 · Thinking format check", "qa-r validate; authoritative tag check", paletteQA);
box(1280, 910, 280, 84, "10 · Final QA length statistics", "waits for classification (6) + final QA (9)", paletteQA);
arrow(630, 952, 660, 952);
arrow(940, 952, 970, 952);
arrow(1250, 952, 1280, 952);
text(800, 1018, "6 is a parallel branch into 10; 7 → 8 → 9 → 10 is the answer-to-final chain.", { size: 11.5, fill: "#475467" });

// Outputs.
rect(50, 1060, 1500, 150, "#fffaeb", "#fedf89", 20, ' filter="url(#shadow)"');
parts.push(`<rect x="68" y="1078" width="6" height="114" rx="3" fill="#f79009"/>`);
text(84, 1100, "Outputs (all generated from canonical artifacts; cross-book QA is stored once in the cross-book space)", { size: 17, weight: 700, fill: "#b54708", anchor: "start" });
text(84, 1130, "overview.md", { size: 13, weight: 700, fill: "#101828", anchor: "start" });
text(84, 1150, "2 columns: source text ↔ knowledge / questions / answers / thinking", { size: 11.5, fill: "#475467", anchor: "start" });
text(450, 1130, "overview-cross-chunks.md", { size: 13, weight: 700, fill: "#101828", anchor: "start" });
text(450, 1150, "3 columns: chunk A ↔ chunk B ↔ cross knowledge / questions / answers / thinking", { size: 11.5, fill: "#475467", anchor: "start" });
text(900, 1130, "statistics/*.json + *.svg", { size: 13, weight: 700, fill: "#101828", anchor: "start" });
text(900, 1150, "per-book statistics, 4 SVG charts, overall statistics", { size: 11.5, fill: "#475467", anchor: "start" });
text(1260, 1130, "final-qa.jsonl", { size: 13, weight: 700, fill: "#101828", anchor: "start" });
text(1260, 1150, "answer + thinking + classification + lengthStats + provenance", { size: 11.5, fill: "#475467", anchor: "start" });
text(84, 1180, "All overviews preserve source paragraphs and math; missing downstream fields are omitted, not shown as empty placeholder cards.", { size: 11.5, fill: "#475467", anchor: "start" });
arrow(1420, 994, 1420, 1060);

// Runtime features.
rect(50, 1235, 1500, 130, "#f8f9fc", "#cbd5e1", 20);
text(84, 1265, "Runtime and reuse", { size: 17, weight: 700, fill: "#101828", anchor: "start" });
text(84, 1295, "Modes: full · stage · task / node · resume · inspect", { size: 12.5, fill: "#344054", anchor: "start" });
text(84, 1318, "Recovery: file-backed TaskStore, run lock, task attempts, pending/failed/blocked reset, manifest restore", { size: 12.5, fill: "#344054", anchor: "start" });
text(84, 1341, "Artifact override: chunks · knowledge · questions · answers; only related downstream tasks and records are invalidated", { size: 12.5, fill: "#344054", anchor: "start" });
text(800, 1295, "Models: local registry + per-role assignment + fallbacks; API keys come from env or local write-only storage", { size: 12.5, fill: "#344054", anchor: "start" });
text(800, 1318, "Config: prompts, taxonomy, chunking, knowledge interval, model roles, book/cross-book paths", { size: 12.5, fill: "#344054", anchor: "start" });
text(800, 1341, "Checks: llm cache keyed by model/prompt/task attempt; validation calls bypass cache so retries are real", { size: 12.5, fill: "#344054", anchor: "start" });

text(
  W / 2,
  1395,
  "CLI, Web and LangGraph Studio share the scheduler; npm start opens Web, npm run studio opens Studio, npm run cli runs the CLI.",
  { size: 12, fill: "#667085" }
);
parts.push(`</svg>`);

const target = path.resolve(__dirname, "..", "docs", "workflow.svg");
fs.writeFileSync(target, parts.join("\n") + "\n", "utf8");
console.log(`wrote ${target}`);

if (!process.argv.includes("--svg-only")) {
  const candidates = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  const chrome = candidates.find((candidate) => fs.existsSync(candidate));
  if (chrome) {
    const png = path.resolve(__dirname, "..", "docs", "workflow.png");
    const result = spawnSync(
      chrome,
      [
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--force-device-scale-factor=1",
        `--screenshot=${png}`,
        `--window-size=${W},${H}`,
        pathToFileURL(target).href,
      ],
      { stdio: "ignore" }
    );
    if (result.status === 0) console.log(`wrote ${png}`);
    else console.warn("Chrome was found but PNG rendering failed; the SVG is still up to date.");
  } else {
    console.warn("No Chrome/Chromium binary found; wrote SVG only. Set CHROME_PATH to render a PNG.");
  }
}

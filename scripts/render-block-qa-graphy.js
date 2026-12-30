#!/usr/bin/env node
"use strict";

/**
 * Build the English graphy views for the Chapter 14–15 block-based QA round:
 *   src/web/public/graphy/output/workflow-block-qa.html  (standalone current page)
 *   src/web/public/graphy/output/workflow.html           (tabbed selector, block QA default)
 *
 * The page is authored here because the imported upstream graphy snapshot only
 * covers the older narrative and legacy routes. Run:
 *   node scripts/render-block-qa-graphy.js
 *   node scripts/render-block-qa-graphy.js --check
 *
 * The diagram is hand-laid-out inline SVG with fixed card geometry, so it does
 * not need the legacy auto-shrink fitter: the <svg> carries
 * data-graphy-en-fit="native" and scripts/localize-graphy.js therefore leaves
 * it untouched. Playwright verification checks label bounds and page overflow.
 */

const fs = require("fs");
const path = require("path");
const { localizeHtml } = require("./localize-graphy");
const { ZOOM_SCRIPT } = require("./render-compact-graphy");

const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "src", "web", "public", "graphy", "output");
const BLOCK_FILE = path.join(OUT_DIR, "workflow-block-qa.html");
const SELECTOR_FILE = path.join(OUT_DIR, "workflow.html");
const UPDATED = "2026-12-27";

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";

const C = {
  ink: "#122033",
  ink2: "#334155",
  muted: "#667085",
  faint: "#7D8A9B",
  line: "#DCE5EE",
  navy: "#17304F",
  blue: "#2563A9",
  teal: "#0F766E",
  green: "#1E7A54",
  amber: "#B45309",
  amberDark: "#8A4A0A",
  indigo: "#4B3FA8",
  rose: "#9A3412",
  roseDark: "#8F2F22",
  red: "#B42318",
  flow: "#64748B",
};

const STAGE = {
  frame: { color: "#17304F", soft: "#F8FAFD", stroke: "#D6E0EA", card: "#C9D6E4", tagBg: "#EEF4FA" },
  logic: { color: "#0F766E", soft: "#F5FBF9", stroke: "#CDE4DF", card: "#B7D9D2", tagBg: "#E7F6F2" },
  compose: { color: "#2563A9", soft: "#F5F9FE", stroke: "#CBD9EB", card: "#B7CCE6", tagBg: "#E8F1FC" },
  verify: { color: "#B45309", soft: "#FFFCF5", stroke: "#E8D3A5", card: "#E9C98F", tagBg: "#FFF3DC" },
  evaluate: { color: "#4B3FA8", soft: "#F8F7FF", stroke: "#D4CEEE", card: "#C5BDEB", tagBg: "#EFECFF" },
  attribute: { color: "#9A3412", soft: "#FEF9F7", stroke: "#EAD3CE", card: "#E3C3BC", tagBg: "#FCEFE9" },
};

const TYPE = {
  trap: { color: "#B45309", soft: "#FFF5E6", border: "#EBCB9A", code: "T" },
  tf: { color: "#1E7A54", soft: "#ECF9F2", border: "#B7DFCC", code: "TF" },
  sc: { color: "#6D28D9", soft: "#F3EFFF", border: "#CFC4F0", code: "SC" },
  mc: { color: "#2563A9", soft: "#EEF5FD", border: "#B7CFE9", code: "MC" },
};

const L = {
  frame: { x: 20, y: 20, w: 468, h: 514 },
  logic: { x: 506, y: 20, w: 468, h: 514 },
  compose: { x: 992, y: 20, w: 468, h: 514 },
  verify: { x: 20, y: 574, w: 1440, h: 146 },
  evaluate: { x: 20, y: 744, w: 711, h: 324 },
  attribute: { x: 749, y: 744, w: 711, h: 324 },
};
const W = 1480;
const H = 1088;

/* ------------------------------------------------------------------ */
/* SVG helpers                                                         */
/* ------------------------------------------------------------------ */

function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function text(x, y, value, opts = {}) {
  const {
    size = 12.5,
    weight = 400,
    fill = C.ink2,
    anchor = "start",
    ls = 0,
    family = FONT,
    opacity = null,
  } = opts;
  const attrs = [
    `x="${x}"`,
    `y="${y}"`,
    `font-family="${family}"`,
    `font-size="${size}"`,
    `font-weight="${weight}"`,
    `fill="${fill}"`,
    anchor !== "start" ? `text-anchor="${anchor}"` : "",
    ls ? `letter-spacing="${ls}"` : "",
    opacity != null ? `opacity="${opacity}"` : "",
  ].filter(Boolean).join(" ");
  return `<text ${attrs}>${esc(value)}</text>`;
}

function rect(x, y, w, h, opts = {}) {
  const { fill = "#fff", stroke = "none", sw = 1, rx = 12, dash = null, extra = "" } = opts;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"${stroke !== "none" ? ` stroke="${stroke}" stroke-width="${sw}"` : ""}${dash ? ` stroke-dasharray="${dash}"` : ""}${extra ? ` ${extra}` : ""}/>`;
}

function vArrow(x, y1, y2, opts = {}) {
  return flowPath(`M ${x} ${y1} L ${x} ${y2}`, opts);
}

function hArrow(x1, x2, y, opts = {}) {
  return flowPath(`M ${x1} ${y} L ${x2} ${y}`, opts);
}

function flowPath(d, opts = {}) {
  const { color = C.flow, dash = null, width = 2.2, marker = null } = opts;
  const mk = marker || (color === C.amber ? "arrowAmber" : "arrow");
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ""} marker-end="url(#${mk})"/>`;
}

function tagWidth(label, size = 10.2) {
  let w = 0;
  for (const ch of label) {
    if (ch === " ") w += 0.34 * size;
    else if (ch === "·" || ch === "×" || ch === "–" || ch === "→") w += 0.52 * size;
    else if (/[A-Z0-9]/.test(ch)) w += 0.68 * size;
    else if (/[ilI1.,:;'|!]/.test(ch)) w += 0.34 * size;
    else w += 0.58 * size;
  }
  return Math.ceil(w + label.length * 0.32 + 18);
}

function tag(xRight, yTop, label, opts = {}) {
  const { color = C.muted, bg = "#F8FAFC", border = "#DCE5EE", size = 10.2 } = opts;
  const w = tagWidth(label, size);
  return `<g><rect x="${xRight - w}" y="${yTop}" width="${w}" height="19" rx="9.5" fill="${bg}" stroke="${border}" stroke-width="1"/>${text(xRight - w / 2, yTop + 13.1, label, { size, weight: 700, fill: color, anchor: "middle", ls: 0.35 })}</g>`;
}

function checkBadge(cx, cy) {
  return `<circle cx="${cx}" cy="${cy}" r="8" fill="#E7F6EE" stroke="#9ED8BC" stroke-width="1.3"/><path d="M ${cx - 3.5} ${cy} l 2.5 2.5 l 4.6 -5" fill="none" stroke="#1E7A54" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function lane(L, st) {
  return `<rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" rx="20" fill="${st.soft}" stroke="${st.stroke}" stroke-width="1.4" filter="url(#laneShadow)"/>`;
}

function stageHeader(L, num, title, sub, st) {
  const x = L.x;
  const y = L.y;
  return [
    `<circle cx="${x + 30}" cy="${y + 30}" r="13" fill="${st.color}"/>`,
    text(x + 30, y + 34.6, num, { size: 12.2, weight: 700, fill: "#fff", anchor: "middle" }),
    text(x + 52, y + 27, title, { size: 13.4, weight: 700, fill: st.color, ls: 1.35 }),
    text(x + 52, y + 46, sub, { size: 11.8, fill: C.muted }),
  ].join("");
}

function statCell(cx, value, label, fill = C.navy) {
  return [
    text(cx, 491, value, { size: 14.2, weight: 700, fill, anchor: "middle", family: FONT }),
    text(cx, 505, label, { size: 9.3, weight: 700, fill: C.faint, anchor: "middle", ls: 0.7 }),
  ].join("");
}

function circleTag(cx, cy, code, bg) {
  return [
    `<rect x="${cx - 13}" y="${cy - 13}" width="26" height="26" rx="7" fill="${bg}"/>`,
    text(cx, cy + 4.3, code, { size: code.length > 1 ? 9.1 : 11.8, weight: 700, fill: "#fff", anchor: "middle" }),
  ].join("");
}

/* ------------------------------------------------------------------ */
/* SVG diagram                                                         */
/* ------------------------------------------------------------------ */

function frameLane() {
  const st = STAGE.frame;
  const x = L.frame.x;
  const out = [];
  out.push(lane(L.frame, st));
  out.push(stageHeader(L.frame, "01", "FRAME & CHUNK", "Whole book → numbered sections", st));

  // Input
  out.push(rect(42, 88, 424, 76, { stroke: st.card }));
  out.push(text(58, 114, "Cleaned source & headings", { size: 15.5, weight: 700, fill: C.ink }));
  out.push(tag(450, 102, "INPUT", { color: st.color, bg: st.tagBg, border: st.card }));
  out.push(text(58, 136, "Markdown book + deterministic heading tree", { size: 12.5 }));
  out.push(text(58, 154, "Whole-book directory · Chapters 14–15 in focus", { size: 12.5 }));
  out.push(vArrow(260, 166, 186));

  // Framework
  out.push(rect(42, 188, 424, 124, { stroke: st.card }));
  out.push(text(58, 214, "Whole-book framework", { size: 15.5, weight: 700, fill: C.ink }));
  out.push(tag(450, 202, "ONCE PER BOOK", { color: st.color, bg: st.tagBg, border: st.card }));
  out.push(text(58, 238, "Book purpose and global logic"));
  out.push(text(58, 256, "Chapter roles and section map"));
  out.push(text(58, 274, "What each numbered section must deliver"));
  out.push(text(58, 294, "The frame every section chain inherits", { size: 11.8, fill: C.muted }));
  out.push(vArrow(260, 314, 334));

  // Numbered section chunks
  out.push(rect(42, 336, 424, 124, { stroke: st.card }));
  out.push(text(58, 362, "Numbered section chunks", { size: 15.5, weight: 700, fill: C.ink }));
  out.push(tag(450, 350, "155 CHUNKS", { color: st.color, bg: st.tagBg, border: st.card }));
  out.push(text(58, 386, "One chunk per numbered section (e.g. 15.4)", { size: 12.3 }));
  out.push(text(58, 404, "Identity = the section path, not a sliding window", { size: 12.3 }));
  out.push(text(58, 422, "No length packing; preview-only exercises stay out", { size: 12.3 }));
  out.push(text(58, 444, "Chapters 14–15 · 12 sections · 75 inner blocks", { size: 11.8, fill: C.muted }));

  // Scope strip
  out.push(rect(42, 474, 424, 40, { fill: "#EEF4FB", stroke: "#D5E1EF", rx: 10 }));
  out.push(statCell(108, "155", "SECTION CHUNKS"));
  out.push(statCell(248, "12", "SECTIONS IN SCOPE"));
  out.push(statCell(388, "75", "INNER BLOCKS"));
  out.push(`<line x1="180" y1="483" x2="180" y2="505" stroke="#D5E1EF" stroke-width="1"/>`);
  out.push(`<line x1="320" y1="483" x2="320" y2="505" stroke="#D5E1EF" stroke-width="1"/>`);

  return out.join("\n");
}

function logicLane() {
  const st = STAGE.logic;
  const out = [];
  out.push(lane(L.logic, st));
  out.push(stageHeader(L.logic, "02", "LOGIC & BLOCKS", "One chunk chain → many inner blocks", st));

  // Section chain
  out.push(rect(528, 88, 424, 166, { stroke: st.card }));
  out.push(text(544, 114, "Section chain", { size: 15.5, weight: 700, fill: C.ink }));
  out.push(tag(936, 102, "SOURCE-AUDITED", { color: st.color, bg: st.tagBg, border: st.card }));
  out.push(text(544, 140, "Chunk-level logic chain: setup → mechanism → result", { size: 12.3 }));
  out.push(text(544, 158, "One chain per numbered section chunk", { size: 12.3 }));
  out.push(text(544, 176, "Shown once at the top of the chunk preview —", { size: 12.4, weight: 600, fill: st.color }));
  out.push(text(544, 194, "not repeated inside block panels", { size: 12.4, weight: 600, fill: st.color }));
  out.push(text(544, 214, "Source-audited; revise and re-audit on failure", { size: 11.8, fill: C.muted }));
  out.push(vArrow(740, 254, 278));

  // Inner blocks
  out.push(rect(528, 280, 424, 238, { stroke: st.card }));
  out.push(text(544, 306, "Inner blocks", { size: 15.5, weight: 700, fill: C.ink }));
  out.push(tag(936, 294, "SUB-SUBSECTION-AWARE", { color: st.color, bg: st.tagBg, border: st.card }));
  out.push(text(544, 326, "Each block gets a chunk-chain part and its own small chain", { size: 12.1 }));

  // Block 01 mini card
  out.push(rect(542, 336, 396, 68, { fill: "#FBFFFE", stroke: "#C5E2DC", rx: 10 }));
  out.push(`<rect x="542" y="346" width="3" height="48" rx="1.5" fill="${st.color}"/>`);
  out.push(text(556, 356, "Block 01", { size: 13, weight: 700, fill: C.ink }));
  out.push(text(556, 375, "Assigned chunk-chain part: steps 1–2", { size: 12 }));
  out.push(text(556, 392, "Block small chain: 2–4 local steps → local result", { size: 12 }));

  // Block 02 mini card
  out.push(rect(542, 412, 396, 68, { fill: "#FBFFFE", stroke: "#C5E2DC", rx: 10 }));
  out.push(`<rect x="542" y="422" width="3" height="48" rx="1.5" fill="${st.color}"/>`);
  out.push(text(556, 432, "Block 02", { size: 13, weight: 700, fill: C.ink }));
  out.push(text(556, 451, "Assigned chunk-chain part: steps 3–4", { size: 12 }));
  out.push(text(556, 468, "Block small chain: its own local reasoning", { size: 12 }));

  out.push(text(544, 500, "Each block = assigned chain part + block small chain.", { size: 11.6, fill: C.muted }));
  return out.join("\n");
}

function composeLane() {
  const st = STAGE.compose;
  const out = [];
  out.push(lane(L.compose, st));
  out.push(stageHeader(L.compose, "03", "COMPOSE", "1 base QA → 4 derived forms per block", st));

  // Base QA
  out.push(rect(1014, 88, 424, 142, { stroke: st.card }));
  out.push(text(1030, 114, "Base QA", { size: 15.5, weight: 700, fill: C.ink }));
  out.push(tag(1422, 102, "1 × BLOCK", { color: st.color, bg: st.tagBg, border: st.card }));
  out.push(text(1030, 140, "Question form — a real question, not a claim", { size: 12.4 }));
  out.push(text(1030, 158, "Covers every step of the block small chain", { size: 12.4 }));
  out.push(text(1030, 176, "Reference answer + explicit assumptions", { size: 12.4 }));
  out.push(text(1030, 194, "Sets the knowledge point for four derived forms", { size: 12.4 }));
  out.push(text(1030, 212, "Anchors the block's five-question family", { size: 11.8, fill: C.muted }));

  // Tree
  out.push(flowPath("M 1226 230 L 1226 240 L 1026 240 L 1026 429", { width: 2 }));
  const cyList = [273, 325, 377, 429];
  for (const cy of cyList) {
    out.push(flowPath(`M 1026 ${cy} L 1044 ${cy}`, { width: 2, marker: "arrowSmall" }));
    out.push(`<circle cx="1026" cy="${cy}" r="2.6" fill="${C.flow}"/>`);
  }

  const derived = [
    { key: "trap", y: 250, title: "Trap QA", desc: "Statement form · one explicit false premise · same knowledge point" },
    { key: "tf", y: 302, title: "True / False", desc: "Declarative claim · one expected true/false answer" },
    { key: "sc", y: 354, title: "Single choice", desc: "A–D options · exactly one correct" },
    { key: "mc", y: 406, title: "Multiple choice", desc: "A–D options · exactly two correct" },
  ];
  for (const d of derived) {
    const ty = TYPE[d.key];
    out.push(rect(1046, d.y, 392, 46, { fill: "#fff", stroke: ty.border, rx: 10 }));
    out.push(circleTag(1071, d.y + 23, ty.code, ty.color));
    out.push(text(1094, d.y + 20, d.title, { size: 13.4, weight: 700, fill: C.ink }));
    out.push(text(1094, d.y + 36, d.desc, { size: 11.4, fill: C.muted }));
  }

  out.push(text(1014, 480, "Derived forms test the same knowledge point as the base QA.", { size: 11.6, fill: C.muted }));
  out.push(rect(1014, 490, 424, 32, { fill: "#EEF4FB", stroke: "#D5E1EF", rx: 10 }));
  out.push(text(1030, 511, "Per block · 5 questions: 1 base QA + 4 derived forms", { size: 11.8, weight: 600, fill: C.navy }));
  return out.join("\n");
}

function verifyBand() {
  const st = STAGE.verify;
  const out = [];
  out.push(rect(20, 574, 1440, 146, { fill: st.soft, stroke: st.stroke, rx: 20, sw: 1.4, extra: 'filter="url(#laneShadow)"' }));
  out.push(`<rect x="20" y="594" width="5" height="106" rx="2.5" fill="#D9A24A"/>`);
  out.push(`<circle cx="56" cy="606" r="13" fill="${st.color}"/>`);
  out.push(text(56, 610.6, "04", { size: 12.2, weight: 700, fill: "#fff", anchor: "middle" }));
  out.push(text(78, 603, "VERIFY", { size: 13.4, weight: 700, fill: C.amberDark, ls: 1.35 }));
  out.push(text(78, 624, "Source & assumption gates", { size: 11.8, fill: "#7A5326" }));
  out.push(text(78, 642, "Revise on failure; re-audit before eval", { size: 11.4, fill: C.muted }));

  // Gate A
  out.push(rect(344, 590, 540, 112, { fill: "#fff", stroke: st.card, rx: 12 }));
  out.push(text(362, 612, "Gate A · Section-chain & block-logic audit", { size: 14, weight: 700, fill: "#7C3D08" }));
  out.push(text(362, 634, "Every section-chain step is checked against the chunk's exact source text.", { size: 11.9 }));
  out.push(text(362, 652, "Each block's assigned chain part and small chain must trace back to its source.", { size: 11.9 }));
  out.push(text(362, 670, "Every chain step is assigned to at least one block; missing or invented links fail.", { size: 11.9 }));
  out.push(text(362, 688, "Verdict: ok / needs_fix → revise, repair and re-audit.", { size: 11.9, weight: 600, fill: "#7C3D08" }));

  // Gate B
  out.push(rect(900, 590, 540, 112, { fill: "#fff", stroke: st.card, rx: 12 }));
  out.push(text(918, 612, "Gate B · Source & assumption verification", { size: 14, weight: 700, fill: "#7C3D08" }));
  out.push(text(918, 634, "Base QA covers the whole small chain and stays in question form.", { size: 11.9 }));
  out.push(text(918, 652, "Trap QA: one explicit false premise, no hints; derived forms share the point.", { size: 11.9 }));
  out.push(text(918, 670, "Keys, options, rationales, verbatim quotes and stated assumptions are checked.", { size: 11.9 }));
  out.push(text(918, 688, "On failure the block's question set is regenerated; up to five attempts.", { size: 11.9, weight: 600, fill: "#7C3D08" }));

  return out.join("\n");
}

function evaluateLane() {
  const st = STAGE.evaluate;
  const out = [];
  out.push(lane(L.evaluate, st));
  out.push(stageHeader(L.evaluate, "05", "EVALUATE", "Closed-book · judgement & choice only by default", st));

  // Scope card
  out.push(rect(42, 802, 330, 172, { stroke: st.card }));
  out.push(text(58, 828, "Default evaluation scope", { size: 15.2, weight: 700, fill: C.ink }));
  out.push(tag(356, 816, "DEFAULT", { color: st.color, bg: st.tagBg, border: st.card }));
  out.push(text(58, 852, "Closed-book — no source text is shown.", { size: 12.2 }));
  out.push(checkBadge(67, 878));
  out.push(text(82, 882.5, "True / False", { size: 12.8, weight: 600, fill: C.ink }));
  out.push(checkBadge(67, 902));
  out.push(text(82, 906.5, "Single choice", { size: 12.8, weight: 600, fill: C.ink }));
  out.push(checkBadge(67, 926));
  out.push(text(82, 930.5, "Multiple choice", { size: 12.8, weight: 600, fill: C.ink }));
  out.push(`<line x1="58" y1="944" x2="356" y2="944" stroke="#E8E6F5" stroke-width="1"/>`);
  out.push(text(58, 960, "225 current items · old question sets discarded.", { size: 11.2, fill: C.muted }));

  // Scoring card
  out.push(rect(42, 986, 330, 62, { stroke: st.card }));
  out.push(text(58, 1008, "Scoring", { size: 13.2, weight: 700, fill: C.ink }));
  out.push(text(58, 1024, "Objective answers are matched to the answer key.", { size: 11.3 }));
  out.push(text(58, 1040, "Wrong answers feed attribution.", { size: 11.3 }));

  // Models card
  out.push(rect(386, 802, 345, 246, { stroke: st.card }));
  out.push(text(402, 828, "Models under evaluation", { size: 15.2, weight: 700, fill: C.ink }));
  out.push(tag(676, 816, "7 CONFIGURED", { color: st.color, bg: st.tagBg, border: st.card }));
  const models = [
    ["DeepSeek V4.1 Flash", "OpenCode Go gateway · full 225", "#4B3FA8"],
    ["Qwen4 35B-A3B", "local vLLM tunnel · full 225", "#B45309"],
    ["Qwen3.5-9B", "LM Studio · full 225", "#9A3412"],
    ["Hy4.1 Flash", "OpenCode CLI · restored · full 225", "#2563A9"],
    ["Beam Contributor", "Go free contributor · 403 / 0 results", "#0F766E"],
    ["Iceman Contributor Free", "Go free contributor · 403 / 0 results", "#0F766E"],
    ["DeepSeek Flash", "official API · 0 results", "#64748B"],
  ];
  models.forEach((m, i) => {
    const top = 836 + i * 21;
    out.push(`<circle cx="409" cy="${top + 10}" r="3.2" fill="${m[2]}"/>`);
    out.push(text(420, top + 11, m[0], { size: 11.9, weight: 600, fill: C.ink }));
    out.push(text(420, top + 22, m[1], { size: 10.0, fill: C.muted }));
  });
  out.push(text(402, 1002, "Free roster = Beam Contributor + Iceman Contributor Free only.", { size: 10.0, fill: C.muted }));
  out.push(text(402, 1016, "Hy4.1 Flash restored as a normal CLI model (full 225). Both free", { size: 10.0, fill: C.muted }));
  out.push(text(402, 1030, "contributors are Go-only, 403-disabled → 0 results; old sets excluded.", { size: 10.0, fill: C.muted }));

  return out.join("\n");
}

function attributeLane() {
  const st = STAGE.attribute;
  const out = [];
  out.push(lane(L.attribute, st));
  out.push(stageHeader(L.attribute, "06", "ATTRIBUTE", "Wrong answers → fault → English report", st));

  // Card A: analysis
  out.push(rect(771, 802, 202, 190, { stroke: st.card }));
  out.push(tag(957, 814, "DEEPSEEK", { color: st.color, bg: st.tagBg, border: st.card }));
  out.push(text(787, 852, "DeepSeek wrong-answer", { size: 13.2, weight: 700, fill: C.ink }));
  out.push(text(787, 870, "analysis", { size: 13.2, weight: 700, fill: C.ink }));
  out.push(text(787, 892, "Every non-correct answer", { size: 11.9 }));
  out.push(text(787, 910, "Question + key + model answer", { size: 11.9 }));
  out.push(text(787, 928, "Source evidence attached", { size: 11.9 }));
  out.push(text(787, 948, "Feeds the English report", { size: 11.4, fill: C.muted }));
  out.push(text(787, 966, "Runs after scoring", { size: 11.4, fill: C.muted }));

  // Card B: fault classes
  out.push(rect(991, 802, 214, 190, { stroke: st.card }));
  out.push(text(1007, 828, "Fault classification", { size: 13.2, weight: 700, fill: C.ink }));
  const faults = [
    ["model", "reasoning, sign or reading", C.red],
    ["question", "stem, key or assumption", C.amber],
    ["both", "question and model", C.indigo],
    ["unclassified", "not resolved", C.faint],
  ];
  faults.forEach((f, i) => {
    const top = 840 + i * 34;
    out.push(`<circle cx="1012" cy="${top + 9}" r="3.6" fill="${f[2]}"/>`);
    out.push(text(1023, top + 13, f[0], { size: 12.2, weight: 600, fill: C.ink }));
    out.push(text(1023, top + 27, f[1], { size: 10.6, fill: C.muted }));
  });

  // Card C: report
  out.push(rect(1223, 802, 209, 190, { stroke: st.card }));
  out.push(tag(1416, 814, "ENGLISH", { color: st.color, bg: st.tagBg, border: st.card }));
  out.push(text(1239, 852, "English wrong-answer", { size: 13.2, weight: 700, fill: C.ink }));
  out.push(text(1239, 870, "report", { size: 13.2, weight: 700, fill: C.ink }));
  out.push(text(1239, 892, "Per model and question type", { size: 11.9 }));
  out.push(text(1239, 910, "Fault verdict + confidence", { size: 11.9 }));
  out.push(text(1239, 928, "Evidence and short diagnosis", { size: 11.9 }));
  out.push(text(1239, 948, "Saved with the evaluation run", { size: 11.4, fill: C.muted }));
  out.push(text(1239, 966, "Open the wrong-answer board", { size: 11.1, fill: C.muted }));

  // Arrows between the three cards
  out.push(hArrow(975, 989, 897));
  out.push(hArrow(1207, 1221, 897));

  // Footer strip: report artifact
  out.push(rect(771, 1004, 661, 44, { fill: "#fff", stroke: st.card, rx: 10 }));
  out.push(text(787, 1021, "REPORT ARTIFACT", { size: 9.6, weight: 700, fill: C.faint, ls: 0.8 }));
  out.push(text(787, 1038, "docs/chapter14-15-ds-error-analysis.md", { size: 11.3, fill: C.ink2, family: MONO }));
  out.push(text(1416, 1025, "Question vs model", { size: 10.8, weight: 700, fill: C.roseDark, anchor: "end" }));
  out.push(text(1416, 1039, "English-only report", { size: 10.2, fill: C.muted, anchor: "end" }));

  return out.join("\n");
}

function connectors() {
  const out = [];
  // Row 1 stage flow (left to right)
  out.push(hArrow(490, 504, 300));
  out.push(hArrow(976, 990, 300));

  // Lanes 02 and 03 feed the verification gates
  out.push(vArrow(740, 536, 572));
  out.push(vArrow(1226, 536, 572));

  // Revision loops (dashed amber, pointing back up into the logic / compose lanes)
  out.push(flowPath("M 920 572 L 920 538", { color: C.amber, dash: "4 5", width: 2 }));
  out.push(text(929, 560, "revise", { size: 10.2, weight: 600, fill: C.amber }));
  out.push(flowPath("M 1408 572 L 1408 538", { color: C.amber, dash: "4 5", width: 2 }));
  out.push(text(1417, 560, "revise", { size: 10.2, weight: 600, fill: C.amber }));

  // Verification gates feed evaluation
  out.push(vArrow(375, 722, 742));

  // Evaluation feeds attribution
  out.push(hArrow(733, 747, 900));
  return out.join("\n");
}

function buildSvg() {
  const title = "Chapter 14–15 block-based QA workflow: whole-book framework → numbered section chunks → source-audited section chain → inner blocks with assigned chain parts and small chains → one base QA per block → trap QA, true/false, single choice and multiple choice derived from the same base QA → verification gates → closed-book objective model evaluation → English DeepSeek wrong-answer attribution report.";
  const desc = "Six colour-coded stages in two rows with a full-width verification band between them. Stage 01 frames the book and creates 155 numbered section chunks. Stage 02 builds one source-audited section chain per chunk and splits the chunk into sub-subsection-aware inner blocks, each with an assigned part of the chunk chain and its own small chain. Stage 03 turns each block's whole small chain into one base QA, then four derived forms: trap QA, true/false, single choice and multiple choice, all on the same knowledge point. Stage 04 audits chain and block logic against source and verifies source and assumptions for the question set, with a revise loop. Stage 05 evaluates closed-book, defaulting to true/false, single choice and multiple choice only, across DeepSeek V4.1 Flash, Hy4.1 Flash, OpenCode free CLI models, local Qwen4 and LM Studio Qwen3.5-9B. Stage 06 runs DeepSeek wrong-answer analysis and writes an English fault-attribution report that separates model faults from question faults.";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="diagram-title diagram-desc" data-graphy-en-fit="native">
<title id="diagram-title">${esc(title)}</title>
<desc id="diagram-desc">${esc(desc)}</desc>
<defs>
  <filter id="laneShadow" x="-4%" y="-4%" width="108%" height="112%">
    <feDropShadow dx="0" dy="7" stdDeviation="10" flood-color="#17304F" flood-opacity="0.075"/>
  </filter>
  <marker id="arrow" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" viewBox="0 0 10 10" refX="7.6" refY="5" orient="auto"><path d="M 0 0 L 10 5 L 0 10 Z" fill="${C.flow}"/></marker>
  <marker id="arrowSmall" markerUnits="userSpaceOnUse" markerWidth="7" markerHeight="7" viewBox="0 0 10 10" refX="7.6" refY="5" orient="auto"><path d="M 0 0 L 10 5 L 0 10 Z" fill="${C.flow}"/></marker>
  <marker id="arrowAmber" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" viewBox="0 0 10 10" refX="7.6" refY="5" orient="auto"><path d="M 0 0 L 10 5 L 0 10 Z" fill="${C.amber}"/></marker>
</defs>
<g>
${frameLane()}
${logicLane()}
${composeLane()}
${verifyBand()}
${evaluateLane()}
${attributeLane()}
${connectors()}
</g>
</svg>`;
}

/* ------------------------------------------------------------------ */
/* New page: Chapter 14–15 block-based QA                              */
/* ------------------------------------------------------------------ */

const BLOCK_CSS = `
:root {
  --ink:#122033; --ink2:#334155; --muted:#667085; --faint:#7D8A9B; --line:#DCE5EE;
  --navy:#17304F; --blue:#2563A9; --teal:#0F766E; --green:#1E7A54; --amber:#B45309;
  --indigo:#4B3FA8; --rose:#9A3412; --paper:#fff; --soft:#F4F7FB;
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0; color: var(--ink); line-height: 1.55;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  background:
    radial-gradient(1100px 520px at 90% -8%, rgba(37,99,169,.09), transparent 62%),
    radial-gradient(900px 460px at 0% 0%, rgba(15,118,110,.07), transparent 58%),
    #f3f6fa;
  -webkit-font-smoothing: antialiased;
}
a { color: #1D4ED8; text-underline-offset: 2px; }
a:hover { color: #0B3B9E; }
.skip-link { position: absolute; left: -999px; top: 0; background: #fff; color: var(--navy); padding: 10px 16px; z-index: 20; border-radius: 0 0 10px 0; }
.skip-link:focus { left: 0; }

/* ---- hero ---- */
.hero { position: relative; overflow: hidden; color: #e9f1fa; background: linear-gradient(132deg, #0e2035 0%, #17304f 48%, #1d3d62 100%); border-bottom: 1px solid rgba(255,255,255,.08); }
.hero::before { content: ""; position: absolute; inset: 0; pointer-events: none;
  background-image: linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px);
  background-size: 46px 46px; mask-image: linear-gradient(180deg, #000 0%, transparent 92%); -webkit-mask-image: linear-gradient(180deg, #000 0%, transparent 92%);
}
.hero::after { content: ""; position: absolute; right: -150px; top: -220px; width: 620px; height: 620px; border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle, rgba(88,170,255,.26), rgba(88,170,255,0) 66%);
}
.hero-inner { position: relative; z-index: 1; max-width: 1520px; margin: 0 auto; padding: 30px 28px 28px; }
.hero-top { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
.eyebrow { font-size: 10.5px; font-weight: 800; letter-spacing: .17em; color: #9fc3e8; text-transform: uppercase; }
.hero-pill { display: inline-flex; align-items: center; gap: 8px; border: 1px solid rgba(160,205,255,.34); background: rgba(255,255,255,.07); color: #dcebff; border-radius: 999px; padding: 5px 12px; font-size: 11px; font-weight: 650; letter-spacing: .01em; }
.hero-pill .pulse { width: 7px; height: 7px; border-radius: 50%; background: #6ee7b7; box-shadow: 0 0 0 3px rgba(110,231,183,.18); }
.hero-grid { display: grid; grid-template-columns: minmax(0, 1fr) 470px; gap: 38px; align-items: end; margin-top: 18px; }
h1 { font-family: Georgia, "Times New Roman", serif; font-weight: 700; font-size: clamp(34px, 3.25vw, 48px); line-height: 1.07; letter-spacing: -.022em; margin: 0 0 14px; color: #fff; }
h1 em { font-weight: 400; font-style: italic; color: #a9d4ff; }
.hero-lead { margin: 0 0 18px; max-width: 920px; font-size: 14.5px; line-height: 1.68; color: #c6d6e8; }
.hero-lead strong { color: #fff; font-weight: 650; }
.hero-actions { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
.btn { display: inline-flex; align-items: center; gap: 7px; border-radius: 9px; padding: 8px 13px; font-size: 12.5px; font-weight: 650; text-decoration: none; border: 1px solid transparent; cursor: pointer; line-height: 1.2; white-space: nowrap; }
.btn.primary { background: #fff; color: #12263f; }
.btn.primary:hover { background: #eaf3ff; color: #12263f; }
.btn.ghost { border-color: rgba(255,255,255,.26); background: rgba(255,255,255,.06); color: #e9f1fa; font-family: inherit; }
.btn.ghost:hover { background: rgba(255,255,255,.13); color: #fff; }
.hero-facts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.fact { border: 1px solid rgba(255,255,255,.14); background: rgba(255,255,255,.055); border-radius: 12px; padding: 9px 12px 10px; min-height: 68px; }
.fact b { display: block; font-family: Georgia, "Times New Roman", serif; font-size: 21px; line-height: 1.12; font-weight: 700; color: #fff; letter-spacing: -.01em; }
.fact span { display: block; margin-top: 3px; font-size: 10.1px; line-height: 1.38; color: #a9bdd3; }

/* ---- page body ---- */
.page-main { max-width: 1520px; margin: 0 auto; padding: 28px 28px 70px; }
.section { margin-top: 34px; }
.section:first-child { margin-top: 0; }
.section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 26px; margin: 0 4px 16px; flex-wrap: wrap; }
.kicker { display: inline-flex; align-items: center; gap: 8px; font-size: 10px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; color: #7D8A9B; }
.kicker::before { content: ""; width: 22px; height: 2px; border-radius: 2px; background: #B45309; }
h2 { font-family: Georgia, "Times New Roman", serif; font-size: clamp(26px, 2.35vw, 32px); line-height: 1.14; letter-spacing: -.018em; margin: 6px 0 0; color: var(--ink); }
.section-lead { margin: 0; max-width: 760px; color: #5b6b7f; font-size: 13.4px; line-height: 1.62; }
.panel-kicker { display: block; font-size: 9.8px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: #8A97A6; margin-bottom: 5px; }

/* ---- pipeline diagram card ---- */
.diagram-card { background: #fff; border: 1px solid #dbe4ee; border-radius: 24px; padding: 16px 16px 12px; box-shadow: 0 20px 54px rgba(23,48,79,.09); }
.diagram-card svg { display: block; width: 100%; height: auto; }
.legend { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 22px; margin: 13px 5px 0; font-size: 11.6px; color: #56657a; }
.legend-item { display: inline-flex; align-items: center; gap: 7px; }
.legend-line { display: inline-block; width: 28px; height: 0; border-top: 2px solid #64748B; }
.legend-line.dashed { border-top: 2px dashed #B45309; }
.legend-gate { display: inline-block; width: 24px; height: 13px; border-radius: 4px; border: 1px solid #E8D3A5; background: #FFF7E8; }
.legend-chip { display: inline-flex; align-items: center; height: 18px; padding: 0 7px; border-radius: 9px; background: #EEF4FB; border: 1px solid #D5E1EF; color: #17304F; font-size: 9.6px; font-weight: 700; letter-spacing: .03em; }
.legend-tail { margin-left: auto; color: #8492a3; font-size: 10.6px; }

/* ---- two column panels ---- */
.two-col { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, .92fr); gap: 16px; align-items: stretch; }
.panel { background: #fff; border: 1px solid #dbe4ee; border-radius: 18px; padding: 20px 22px; box-shadow: 0 10px 30px rgba(23,48,79,.055); }
.panel h3 { margin: 0 0 8px; font-family: Georgia, "Times New Roman", serif; font-size: 21px; line-height: 1.22; letter-spacing: -.01em; color: var(--ink); }
.panel p { margin: 0 0 10px; color: #4f6076; font-size: 12.8px; }
.panel p:last-child { margin-bottom: 0; }
.panel-sub { color: #5b6b7f; }
.panel-rule { height: 1px; background: #EEF2F7; margin: 13px 0; }
.panel-note { font-size: 11.7px !important; color: #66758a !important; line-height: 1.55; }
.tick-list { list-style: none; margin: 0 0 14px; padding: 0; display: grid; gap: 10px; }
.tick-list li { position: relative; padding-left: 24px; font-size: 12.8px; line-height: 1.56; color: #46576d; }
.tick-list li::before { content: ""; position: absolute; left: 1px; top: 4px; width: 12px; height: 12px; border-radius: 50%; background: #E7F6EE; border: 1px solid #9ED8BC; }
.tick-list li::after { content: ""; position: absolute; left: 4.5px; top: 7px; width: 5px; height: 2.6px; border-left: 1.5px solid #1E7A54; border-bottom: 1.5px solid #1E7A54; transform: rotate(-45deg); }
.tick-list b { color: var(--ink); font-weight: 650; }
.callout { background: #FFFBF2; border: 1px solid #F0DDB8; border-left: 3px solid #D99A3D; border-radius: 10px; padding: 11px 13px; font-size: 12.2px; line-height: 1.58; color: #6b4a20; }
.callout b { color: #7C3D08; }

/* ---- mock preview ---- */
.mock-panel { background: linear-gradient(180deg, #fbfdff 0%, #f4f8fc 100%); }
.mock-shell { border: 1px solid #D5E0EB; border-radius: 16px; background: #fff; padding: 14px 14px 10px; box-shadow: 0 6px 18px rgba(23,48,79,.055); }
.mock-topline { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding-bottom: 10px; border-bottom: 1px solid #EDF1F6; }
.mock-no { display: inline-flex; align-items: center; justify-content: center; background: #17304F; color: #fff; font-size: 11px; font-weight: 700; border-radius: 6px; padding: 2px 7px; margin-right: 5px; letter-spacing: .02em; }
.mock-title { font-family: Georgia, "Times New Roman", serif; font-size: 17px; font-weight: 700; color: var(--ink); }
.mock-pill { font-size: 9.6px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: #0B5F59; background: #E7F6F2; border: 1px solid #B7D9D2; border-radius: 999px; padding: 3px 9px; white-space: nowrap; }
.mock-chain { margin-top: 11px; border: 1px solid #B7D9D2; background: linear-gradient(180deg, #f4fbf9, #eef8f5); border-radius: 12px; padding: 10px 12px 11px; }
.mock-label { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 8px; }
.mock-label b { font-size: 11.4px; font-weight: 750; color: #0B5F59; letter-spacing: .02em; }
.mock-label span { font-size: 9.6px; font-weight: 700; letter-spacing: .06em; color: #0F766E; text-transform: uppercase; }
.mock-steps { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; }
.mock-steps span { font-size: 10.6px; font-weight: 600; color: #14532d; background: #fff; border: 1px solid #B7D9D2; border-radius: 6px; padding: 3px 7px; white-space: nowrap; }
.mock-steps i { font-style: normal; font-size: 10px; color: #6a9b93; }
.mock-block { margin-top: 8px; border: 1px solid #D5E0EB; border-radius: 11px; padding: 8px 11px 9px; background: #fff; }
.mock-block-head { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.mock-block-head b { font-size: 12.4px; font-weight: 700; color: var(--ink); }
.mock-part { font-size: 10.8px; font-weight: 700; color: #1D4ED8; background: #EEF4FF; border: 1px solid #C7DAFB; border-radius: 6px; padding: 2px 7px; }
.mock-small { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; margin-top: 5px; font-size: 11.2px; color: #46576d; }
.mock-small b { font-size: 9.8px; font-weight: 750; letter-spacing: .04em; text-transform: uppercase; color: #0F766E; }
.mock-qa { display: inline-block; margin-top: 6px; font-size: 9.8px; font-weight: 700; color: #1D4ED8; background: #F1F6FF; border-radius: 6px; padding: 2px 7px; }
.mock-caption { margin-top: 8px; text-align: right; font-size: 9.6px; color: #8A97A6; }

/* ---- question family ---- */
.family-grid { display: grid; grid-template-columns: 1.12fr repeat(4, minmax(0, 1fr)); gap: 12px; }
.family-card { background: #fff; border: 1px solid #dbe4ee; border-radius: 16px; padding: 16px 15px 14px; box-shadow: 0 8px 24px rgba(23,48,79,.045); position: relative; overflow: hidden; }
.family-card::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: #B45309; }
.family-card.base::before { background: #2563A9; }
.family-card.trap::before { background: #B45309; }
.family-card.tf::before { background: #1E7A54; }
.family-card.sc::before { background: #6D28D9; }
.family-card.mc::before { background: #2563A9; }
.family-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.type-tile { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 30px; border-radius: 8px; color: #fff; font-size: 10.2px; font-weight: 750; letter-spacing: .02em; }
.type-tile.base { background: #2563A9; }
.type-tile.trap { background: #B45309; }
.type-tile.tf { background: #1E7A54; }
.type-tile.sc { background: #6D28D9; }
.type-tile.mc { background: #2563A9; }
.family-meta { font-size: 9.6px; font-weight: 750; letter-spacing: .06em; text-transform: uppercase; color: #7D8A9B; text-align: right; }
.family-card h3 { margin: 0 0 5px; font-family: Georgia, "Times New Roman", serif; font-size: 19.5px; line-height: 1.16; letter-spacing: -.01em; color: var(--ink); }
.family-one { margin: 0 0 9px; font-size: 11.8px; line-height: 1.5; color: #56657a; min-height: 54px; }
.family-card.base .family-one { min-height: 54px; }
.family-card ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 5px; }
.family-card li { position: relative; padding-left: 12px; font-size: 11.3px; line-height: 1.5; color: #46576d; }
.family-card li::before { content: ""; position: absolute; left: 1px; top: 6px; width: 4px; height: 4px; border-radius: 50%; background: #B9C5D3; }
.family-foot { margin: 11px 5px 0; display: flex; align-items: center; gap: 8px 14px; flex-wrap: wrap; font-size: 11.8px; color: #56657a; }
.family-foot b { color: var(--ink); }
.family-foot .muted { color: #8A97A6; font-size: 10.8px; }

/* ---- evaluation ---- */
.eval-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; align-items: stretch; }
.eval-grid .panel { padding: 18px 20px 17px; }
.eval-grid .panel h3 { font-size: 20px; }
.scope-list { list-style: none; margin: 10px 0 0; padding: 0; display: grid; gap: 7px; }
.scope-list li { display: flex; align-items: center; gap: 8px; font-size: 12.4px; font-weight: 600; color: var(--ink); border: 1px solid #DFE7F0; border-radius: 9px; padding: 6px 9px; background: #FBFDFF; }
.scope-check { display: inline-flex; align-items: center; justify-content: center; width: 17px; height: 17px; border-radius: 50%; background: #E7F6EE; border: 1px solid #9ED8BC; color: #1E7A54; font-size: 10px; font-weight: 800; flex: 0 0 auto; }
.tag-mini { margin-left: auto; font-size: 9.3px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: #66758a; background: #F1F5F9; border-radius: 5px; padding: 2px 6px; white-space: nowrap; }
.model-list { list-style: none; margin: 9px 0 11px; padding: 0; display: grid; gap: 0; }
.model-list li { display: flex; flex-direction: column; gap: 0; padding: 5px 0 5px 14px; position: relative; border-bottom: 1px solid #F0F3F7; }
.model-list li:last-child { border-bottom: 0; }
.model-list li::before { content: ""; position: absolute; left: 2px; top: 11px; width: 5px; height: 5px; border-radius: 50%; background: #4B3FA8; }
.model-list b { font-size: 12.2px; font-weight: 650; color: var(--ink); line-height: 1.35; }
.model-list span { font-size: 10.6px; color: #78869a; line-height: 1.38; }
.callout.warm { background: #FFFBF2; border-color: #F0DDB8; border-left-color: #D99A3D; color: #6b4a20; font-size: 11.3px; padding: 9px 11px; }
.fault-list { list-style: none; margin: 10px 0 12px; padding: 0; display: grid; gap: 9px; }
.fault-list li { display: flex; gap: 9px; align-items: flex-start; }
.fault-dot { width: 9px; height: 9px; border-radius: 50%; margin-top: 5px; flex: 0 0 auto; }
.fault-dot.model { background: #B42318; }
.fault-dot.question { background: #B45309; }
.fault-dot.both { background: #4B3FA8; }
.fault-dot.uncertain { background: #98A2B3; }
.fault-list b { display: block; font-size: 12.3px; font-weight: 650; color: var(--ink); line-height: 1.3; }
.fault-list span { display: block; font-size: 11.2px; color: #66758a; line-height: 1.42; }
.report-banner { margin-top: 14px; display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, .75fr); gap: 24px; align-items: center; background: linear-gradient(120deg, #fffaf6, #fff 56%, #f7f9ff); border: 1px solid #EAD9D1; border-radius: 18px; padding: 18px 22px; box-shadow: 0 10px 30px rgba(23,48,79,.045); }
.report-copy h3 { margin: 0 0 6px; font-family: Georgia, "Times New Roman", serif; font-size: 21px; letter-spacing: -.01em; color: var(--ink); }
.report-copy p { margin: 0; font-size: 12.5px; line-height: 1.6; color: #56657a; max-width: 780px; }
.report-lang { display: inline-block; vertical-align: middle; margin-left: 6px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 9.4px; font-weight: 750; letter-spacing: .07em; text-transform: uppercase; color: #8F2F22; background: #FCEFE9; border: 1px solid #E3C3BC; border-radius: 999px; padding: 2px 8px; }
.report-file { display: flex; flex-direction: column; gap: 5px; border-left: 1px solid #EAD9D1; padding-left: 20px; }
.report-file > span:first-child { font-size: 9.6px; font-weight: 750; letter-spacing: .09em; text-transform: uppercase; color: #8A97A6; }
.report-file code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.2px; color: #334155; background: #fff; border: 1px solid #E4E9EF; border-radius: 6px; padding: 4px 7px; display: inline-block; word-break: break-all; }
.report-meta { font-size: 10.2px; line-height: 1.55; color: #8492a3; }
.report-meta code { font-size: 9.8px; padding: 1px 4px; border-radius: 4px; border-color: #E9EDF2; }

/* ---- what changed ---- */
.changed-grid { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, .7fr); gap: 16px; align-items: start; }
.compare-wrap { background: #fff; border: 1px solid #dbe4ee; border-radius: 18px; overflow: hidden; box-shadow: 0 10px 30px rgba(23,48,79,.055); }
table.compare { width: 100%; border-collapse: collapse; font-size: 11.8px; line-height: 1.52; }
table.compare th { text-align: left; vertical-align: bottom; font-size: 9.8px; font-weight: 750; letter-spacing: .07em; text-transform: uppercase; color: #7D8A9B; background: #F8FAFC; padding: 11px 14px 9px; border-bottom: 1px solid #E5EBF2; }
table.compare th.new { color: #0B5F59; }
table.compare td { padding: 10px 14px; border-bottom: 1px solid #EEF2F7; vertical-align: top; color: #46576d; }
table.compare tr:last-child td { border-bottom: 0; }
table.compare td:first-child { color: var(--ink); font-weight: 650; white-space: nowrap; width: 104px; }
table.compare td.new { background: #F6FCFA; color: #1f3d38; }
table.compare td.old { color: #78869a; }
.history-rail { display: flex; flex-direction: column; gap: 12px; }
.history-card { display: block; text-decoration: none; color: inherit; background: #fff; border: 1px solid #dbe4ee; border-radius: 14px; padding: 13px 15px; box-shadow: 0 6px 18px rgba(23,48,79,.04); transition: border-color .16s ease, box-shadow .16s ease, transform .16s ease; }
.history-card:hover { border-color: #B7CCE6; box-shadow: 0 10px 24px rgba(23,48,79,.08); transform: translateY(-1px); }
.history-card .h-tag { display: inline-block; font-size: 9.2px; font-weight: 750; letter-spacing: .08em; text-transform: uppercase; color: #7D8A9B; margin-bottom: 4px; }
.history-card h3 { margin: 0 0 4px; font-family: Georgia, "Times New Roman", serif; font-size: 17.5px; line-height: 1.22; color: var(--ink); }
.history-card p { margin: 0 0 6px; font-size: 11.3px; line-height: 1.5; color: #66758a; }
.history-card .h-link { font-size: 10.8px; font-weight: 700; color: #1D4ED8; }
.changed-note { margin: 11px 5px 0; font-size: 11.4px; color: #78869a; }

/* ---- artifacts ---- */
.artifact-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.artifact-card { background: #fff; border: 1px solid #dbe4ee; border-radius: 14px; padding: 14px 16px 13px; box-shadow: 0 6px 18px rgba(23,48,79,.04); }
.artifact-card .a-kicker { display: block; font-size: 9.4px; font-weight: 750; letter-spacing: .08em; text-transform: uppercase; color: #8A97A6; margin-bottom: 5px; }
.artifact-card code { display: inline-block; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 10.8px; line-height: 1.5; color: #17304F; background: #F4F8FC; border: 1px solid #E4EBF2; border-radius: 6px; padding: 3px 6px; margin-bottom: 7px; word-break: break-word; }
.artifact-card p { margin: 0; font-size: 11.4px; line-height: 1.55; color: #5b6b7f; }

/* ---- footer ---- */
.page-foot { max-width: 1520px; margin: 0 auto; padding: 0 28px 40px; }
.foot-inner { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; border-top: 1px solid #DDE5EE; padding-top: 16px; font-size: 10.8px; color: #8492a3; }
.foot-inner b { color: #56657a; font-weight: 650; }
.foot-links { display: flex; gap: 14px; flex-wrap: wrap; }
.foot-links a { color: #56657a; text-decoration: none; }
.foot-links a:hover { color: #17304F; text-decoration: underline; }

/* ---- responsive ---- */
@media (max-width: 1360px) {
  .diagram-card { overflow-x: auto; }
  .diagram-card svg { min-width: 1260px; }
}
@media (max-width: 1220px) {
  .hero-grid { grid-template-columns: 1fr; gap: 22px; }
  .hero-facts { max-width: 640px; }
  .family-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .family-card.base { grid-column: span 1; }
  .changed-grid { grid-template-columns: 1fr; }
  .history-rail { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 980px) {
  .two-col { grid-template-columns: 1fr; }
  .eval-grid { grid-template-columns: 1fr; }
  .report-banner { grid-template-columns: 1fr; }
  .report-file { border-left: 0; padding-left: 0; border-top: 1px solid #EAD9D1; padding-top: 12px; }
  .artifact-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .history-rail { grid-template-columns: 1fr; }
}
@media (max-width: 780px) {
  .hero-inner { padding: 24px 18px 22px; }
  .page-main { padding: 22px 16px 52px; }
  .page-foot { padding: 0 16px 32px; }
  .hero-facts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .family-grid { grid-template-columns: 1fr 1fr; }
  .artifact-grid { grid-template-columns: 1fr; }
  .diagram-card { padding: 10px 8px 8px; border-radius: 18px; overflow-x: auto; }
  .legend-tail { margin-left: 0; width: 100%; }
}
@media print {
  body { background: #fff; }
  .hero { background: #fff !important; color: #122033; border-bottom: 1px solid #DCE5EE; }
  .hero::before, .hero::after { display: none; }
  .eyebrow, .hero-pill, .hero-lead, .hero-lead strong { color: #334155; }
  h1 { color: #122033; }
  h1 em { color: #1D4ED8; }
  .hero-actions, .skip-link { display: none; }
  .btn.ghost { color: #334155; border-color: #CBD5E1; background: #fff; }
  .fact { border-color: #DCE5EE; background: #F8FAFC; }
  .fact b { color: #17304F; }
  .fact span { color: #667085; }
  .diagram-card, .panel, .family-card, .compare-wrap, .artifact-card, .report-banner, .history-card { box-shadow: none; }
  .section { break-inside: avoid; }
  a { color: inherit; text-decoration: none; }
}
`;

function blockPageBody(svg) {
  const frame = `<div class="mock-shell" role="group" aria-label="Schematic preview: the section chain appears once at the top of the chunk; below it, each block panel shows its assigned chunk-chain part and its own small chain.">
  <div class="mock-topline">
    <div><span class="mock-no">15.4</span><span class="mock-title">Coastal upwelling</span></div>
    <span class="mock-pill">Section chunk</span>
  </div>
  <div class="mock-chain">
    <div class="mock-label"><b>Section chain</b><span>shown once · top of chunk</span></div>
    <div class="mock-steps"><span>Step 1</span><i>→</i><span>Step 2</span><i>→</i><span>Step 3</span><i>→</i><span>…</span><i>→</i><span>Step N</span></div>
  </div>
  <div class="mock-block">
    <div class="mock-block-head"><b>Block 01</b><span class="mock-part">Assigned chain part · steps 1–2</span></div>
    <div class="mock-small"><b>Block small chain</b><span>local step → local step → local result</span></div>
    <div class="mock-qa">1 base QA + 4 derived forms</div>
  </div>
  <div class="mock-block">
    <div class="mock-block-head"><b>Block 02</b><span class="mock-part">Assigned chain part · steps 3–4</span></div>
    <div class="mock-small"><b>Block small chain</b><span>local step → local step → local result</span></div>
    <div class="mock-qa">1 base QA + 4 derived forms</div>
  </div>
  <div class="mock-caption">Schematic layout only — not real section chain text.</div>
</div>`;

  return `<a class="skip-link" href="#pipeline">Skip to the pipeline</a>
<header class="hero">
  <div class="hero-inner">
    <div class="hero-top">
      <span class="eyebrow">Workflow Graph · Current round · Chapter 14–15</span>
      <span class="hero-pill"><span class="pulse" aria-hidden="true"></span>Current default · Block-based QA</span>
    </div>
    <div class="hero-grid">
      <div class="hero-copy">
        <h1>Block-based QA: <em>from section chain to fault verdict.</em></h1>
        <p class="hero-lead">The Chapter 14–15 block-based QA round rebuilds the question pipeline around <strong>numbered section chunks</strong>, <strong>inner blocks</strong> and <strong>one base QA per block</strong>. A section chain is shown once at the top of its chunk; each block panel then carries only its assigned part of that chain plus its own small chain. One base QA seeds four derived forms on the same knowledge point, and closed-book model evaluation defaults to judgement and choice questions.</p>
        <div class="hero-actions">
          <a class="btn primary" href="#pipeline">View the pipeline <span aria-hidden="true">↓</span></a>
          <a class="btn ghost" href="workflow.html">Graph selector</a>
          <a class="btn ghost" href="workflow-block-qa.png">PNG</a>
          <button class="btn ghost" type="button" onclick="window.print()">Print / PDF</button>
        </div>
      </div>
      <div class="hero-facts" aria-label="Round at a glance">
        <div class="fact"><b>155</b><span>numbered section chunks in the book index</span></div>
        <div class="fact"><b>12</b><span>sections in this round · Chapters 14–15</span></div>
        <div class="fact"><b>75</b><span>inner blocks in scope</span></div>
        <div class="fact"><b>1 + 4</b><span>base QA + derived forms per block</span></div>
        <div class="fact"><b>7</b><span>configured models · 4 full results</span></div>
        <div class="fact"><b>EN</b><span>wrong-answer attribution report</span></div>
      </div>
    </div>
  </div>
</header>
<main class="page-main">
  <section class="section" id="pipeline">
    <div class="section-head">
      <div>
        <span class="kicker">The current pipeline</span>
        <h2>One section chain, many blocks, one question family each</h2>
      </div>
      <p class="section-lead">Read left to right: frame the book, derive the logic, compose each block's question family, pass the verification gates, evaluate closed-book, then attribute every DeepSeek miss. The block-based route is the current default; the old graphs sit under Historical routes.</p>
    </div>
    <div class="diagram-card" data-zoomable style="position:relative;overflow:hidden">
      <div data-zoom-ui style="position:absolute;top:10px;right:10px;z-index:5;display:flex;gap:6px">
        <button type="button" data-zoom-act="in" aria-label="Zoom in" style="width:34px;height:34px;border-radius:10px;border:1px solid #C9D5E4;background:rgba(255,255,255,.94);font-size:16px;font-weight:700;cursor:pointer;color:#17304F">+</button>
        <button type="button" data-zoom-act="out" aria-label="Zoom out" style="width:34px;height:34px;border-radius:10px;border:1px solid #C9D5E4;background:rgba(255,255,255,.94);font-size:16px;font-weight:700;cursor:pointer;color:#17304F">&minus;</button>
        <button type="button" data-zoom-act="reset" aria-label="Reset zoom" style="width:34px;height:34px;border-radius:10px;border:1px solid #C9D5E4;background:rgba(255,255,255,.94);font-size:15px;font-weight:700;cursor:pointer;color:#17304F">&circlearrowleft;</button>
      </div>
      ${svg}
    </div>
    <div class="legend" aria-label="Diagram legend">
      <span class="legend-item"><span class="legend-line" aria-hidden="true"></span>Main flow</span>
      <span class="legend-item"><span class="legend-line dashed" aria-hidden="true"></span>Revise / re-audit loop</span>
      <span class="legend-item"><span class="legend-gate" aria-hidden="true"></span>Verification gate before evaluation</span>
      <span class="legend-item"><span class="legend-chip">1 ×</span>counts are per unit named on the card</span>
      <span class="legend-item legend-tail">Hand-laid-out SVG · all labels are text · verified at 1400–1600 px</span>
    </div>
  </section>

  <section class="section" id="preview">
    <div class="section-head">
      <div>
        <span class="kicker">Display contract</span>
        <h2>One chunk chain, shown once</h2>
      </div>
      <p class="section-lead">The section chain is shared chunk context, not block-level boilerplate. Chunk Review and Local Stage Preview both render it once at the top of the chunk; every block panel then shows its assigned part and its own small chain.</p>
    </div>
    <div class="two-col">
      <div class="panel mock-panel">
        <span class="panel-kicker">Chunk Review · Local Stage Preview</span>
        ${frame}
      </div>
      <div class="panel note-panel">
        <span class="panel-kicker">Block panel anatomy</span>
        <h3>What each block shows — and what it does not</h3>
        <ul class="tick-list">
          <li><b>Chunk chain once.</b> The section chain sits at the top of the chunk and is not repeated in block panels.</li>
          <li><b>Assigned part first.</b> The block panel opens with the chunk-chain steps this block owns.</li>
          <li><b>Small chain next.</b> Then comes the block's own 2–4 step logic chain, local result and conditions.</li>
          <li><b>Question family per block.</b> One base QA covers the whole small chain; four derived forms share its knowledge point.</li>
        </ul>
        <div class="callout"><b>The chain above the block is the chunk's, not the block's.</b> A block panel reads: assigned chain part → block small chain → its five questions.</div>
      </div>
    </div>
  </section>

  <section class="section" id="family">
    <div class="section-head">
      <div>
        <span class="kicker">Question family</span>
        <h2>One base QA, four derived forms</h2>
      </div>
      <p class="section-lead">Each inner block produces exactly one question family. The base QA is the anchor; the derived items come from it, not from the section chain at large, and stay on the same knowledge point.</p>
    </div>
    <div class="family-grid">
      <article class="family-card base">
        <div class="family-top"><span class="type-tile base">QA</span><span class="family-meta">1 per block · anchor</span></div>
        <h3>Base QA</h3>
        <p class="family-one">Open question in question form. It covers the block's whole small chain and sets the knowledge point.</p>
        <ul>
          <li>Real question, not a declarative claim</li>
          <li>Covers every step of the block small chain</li>
          <li>Reference answer, explicit assumptions, verbatim evidence</li>
          <li>Anchors the point for all four derived forms</li>
        </ul>
      </article>
      <article class="family-card trap">
        <div class="family-top"><span class="type-tile trap">T</span><span class="family-meta">1 per base QA</span></div>
        <h3>Trap QA</h3>
        <p class="family-one">Statement form. One explicit false premise built into the public text.</p>
        <ul>
          <li>Statement form only (no question-form traps in the flow)</li>
          <li>Exactly one explicit false premise — no hint language</li>
          <li>Reference answer names the flaw and the correction</li>
          <li>Same knowledge point as its base QA</li>
        </ul>
      </article>
      <article class="family-card tf">
        <div class="family-top"><span class="type-tile tf">TF</span><span class="family-meta">1 per base QA</span></div>
        <h3>True / False</h3>
        <p class="family-one">A substantive declarative claim; the model answers only True or False (no explanation).</p>
        <ul>
          <li>Declarative claim; no “true or false?” prompt inside it</li>
          <li>Answer-only: choose True / False; internal rationale stays in the key</li>
          <li>Same knowledge point as its base QA</li>
        </ul>
      </article>
      <article class="family-card sc">
        <div class="family-top"><span class="type-tile sc">SC</span><span class="family-meta">1 per base QA</span></div>
        <h3>Single choice</h3>
        <p class="family-one">A self-contained stem with four options and exactly one correct choice.</p>
        <ul>
          <li>Stem + options A–D</li>
          <li>Exactly one correct option</li>
          <li>Plausible conceptual distractors; rationale explains each</li>
        </ul>
      </article>
      <article class="family-card mc">
        <div class="family-top"><span class="type-tile mc">MC</span><span class="family-meta">1 per base QA</span></div>
        <h3>Multiple choice</h3>
        <p class="family-one">A self-contained stem with four options and exactly two correct choices.</p>
        <ul>
          <li>Stem + options A–D</li>
          <li>Exactly two correct options</li>
          <li>Same knowledge point as its base QA</li>
        </ul>
      </article>
    </div>
    <div class="family-foot"><span>One of each derived form per base QA → <b>5 questions per block</b>.</span><span class="muted">Base, trap and derived items are source-grounded and assumption-checked before evaluation.</span></div>
  </section>

  <section class="section" id="evaluation">
    <div class="section-head">
      <div>
        <span class="kicker">Evaluation &amp; attribution</span>
        <h2>Closed-book, judgement and choice by default</h2>
      </div>
      <p class="section-lead">The default evaluation filter excludes open-ended forms: it runs true/false, single choice and multiple choice only. DeepSeek's wrong answers then enter a separate English wrong-answer analysis that separates a model miss from a question fault.</p>
    </div>
    <div class="eval-grid">
      <div class="panel">
        <span class="panel-kicker">Default mode</span>
        <h3>Evaluation scope</h3>
        <p class="panel-sub">Closed-book: models answer without seeing the source text.</p>
        <ul class="scope-list">
          <li><span class="scope-check" aria-hidden="true">✓</span><span>True / False</span><span class="tag-mini">key match</span></li>
          <li><span class="scope-check" aria-hidden="true">✓</span><span>Single choice</span><span class="tag-mini">key match</span></li>
          <li><span class="scope-check" aria-hidden="true">✓</span><span>Multiple choice</span><span class="tag-mini">exact set</span></li>
        </ul>
        <div class="panel-rule"></div>
        <p class="panel-note">Base QA and Trap QA stay outside this evaluation set: the block-round eval selects judgement and choice items only.</p>
        <p class="panel-note"><b>Current scope:</b> 225 judgement/choice items from the Chapter 14–15 round only; earlier question sets for the same chunks are excluded. With several models checked, only questions tested by <b>every</b> selected model are counted and shown.</p>
        <p class="panel-note">Objective answers are scored by key match: true/false is answer-only (no explanation); multiple choice is exact-set (missing or extra selections are wrong; no partial credit). Wrong answers feed attribution.</p>
      </div>
      <div class="panel">
        <span class="panel-kicker">Current model roster</span>
        <h3>Models under evaluation</h3>
        <ul class="model-list">
          <li><b>DeepSeek V4.1 Flash</b><span>OpenCode Go gateway · full 225</span></li>
          <li><b>Qwen4 35B-A3B</b><span>local vLLM tunnel · full 225</span></li>
          <li><b>Qwen3.5-9B</b><span>LM Studio · full 225</span></li>
          <li><b>Hy4.1 Flash</b><span>OpenCode CLI · restored as normal model · full 225</span></li>
          <li><b>Beam Contributor</b><span>Go free contributor (501B) · access disabled · 0 results</span></li>
          <li><b>Iceman Contributor Free</b><span>Go free contributor (size undisclosed) · access disabled · 0 results</span></li>
          <li><b>DeepSeek Flash</b><span>official API · 0 results</span></li>
        </ul>
        <div class="callout warm"><b>Hy4.1 Flash restored.</b> <b>Hy4.1 Flash</b> is registered again as a normal model via the OpenCode CLI (<code>opencode/hy4-flash-free</code>) and now has full 225-item results. The free roster stays narrowed to <b>Beam Contributor</b> and <b>Iceman Contributor Free</b> only: both are Go-only contributor models and currently return HTTP 403 “Model access is disabled in this workspace” (0 results). Old question sets stay excluded; models failing preflight are recorded, not silently dropped.</div>
      </div>
      <div class="panel">
        <span class="panel-kicker">After scoring</span>
        <h3>Question-vs-model fault</h3>
        <ul class="fault-list">
          <li><span class="fault-dot model" aria-hidden="true"></span><div><b>Model</b><span>Reasoning, sign, reading or output error on a sound item.</span></div></li>
          <li><span class="fault-dot question" aria-hidden="true"></span><div><b>Question</b><span>Missing assumption, ambiguous stem, wrong key or weak option.</span></div></li>
          <li><span class="fault-dot both" aria-hidden="true"></span><div><b>Both</b><span>A real question weakness and an independent model error.</span></div></li>
          <li><span class="fault-dot uncertain" aria-hidden="true"></span><div><b>Unclassified</b><span>Evidence does not resolve a fault class.</span></div></li>
        </ul>
        <p class="panel-note">Attribution re-derives the key from the block source, then checks the literal public question and its stated assumptions.</p>
      </div>
    </div>
    <div class="report-banner">
      <div class="report-copy">
        <span class="panel-kicker">Report</span>
        <h3>DeepSeek wrong-answer analysis <span class="report-lang">English</span></h3>
        <p>Every non-correct DeepSeek answer — wrong or unparsed — is read with its question, answer key, model answer and source evidence. The report assigns <b>model</b>, <b>question</b>, <b>both</b> or <b>unclassified</b>, keeps confidence and a short evidence-based diagnosis, and is written in English for review.</p>
      </div>
      <div class="report-file">
        <span>Output file</span>
        <code>docs/chapter14-15-ds-error-analysis.md</code>
        <span class="report-meta">Run with <code>scripts/evaluate-block-round.js</code> · eval id <code>section-ch14-15-block-qa-eval-v1</code></span>
      </div>
    </div>
  </section>

  <section class="section" id="changed">
    <div class="section-head">
      <div>
        <span class="kicker">What changed vs the old graph</span>
        <h2>From narrative segments to block-based QA</h2>
      </div>
      <p class="section-lead">This graph replaces the previous default, the <b>Logic Chain Prepend and Legacy Routes</b> view and its <b>Logic-chain-first single-question-family workflow</b>. The differences are structural, not cosmetic.</p>
    </div>
    <div class="changed-grid">
      <div class="compare-wrap">
        <table class="compare">
          <thead>
            <tr><th>Phase</th><th>Previous default · narrative logic-first</th><th class="new">Current · Chapter 14–15 block-based QA</th></tr>
          </thead>
          <tbody>
            <tr><td>Logic unit</td><td class="old">One logic chain per narrative segment.</td><td class="new">One source-audited section chain per numbered section chunk, plus one small chain per inner block.</td></tr>
            <tr><td>Chain display</td><td class="old">Chain carried with each narrative segment panel.</td><td class="new">Chunk chain shown once at the top of the chunk; each block panel shows its assigned chain part + its own small chain.</td></tr>
            <tr><td>Question set</td><td class="old">Normal QA, counterexample, true/false, single choice and multiple choice derived separately from the chain.</td><td class="new">One base QA per block, then one of each derived form per base QA: trap QA, true/false, single choice, multiple choice — same knowledge point.</td></tr>
            <tr><td>Coverage</td><td class="old">Mixed chain-level and fact-level questions.</td><td class="new">Base QA covers the block's whole small chain; derived forms test the same knowledge point.</td></tr>
            <tr><td>Verification</td><td class="old">Per-question-family review loops.</td><td class="new">Section-chain source audit; source + assumption verification of the whole five-question set; revise and regenerate on failure.</td></tr>
            <tr><td>Evaluation default</td><td class="old">All five forms scored; open QA and traps judged, objectives keyed.</td><td class="new">Closed-book judgement and choice only: true/false, single choice, multiple choice; key match.</td></tr>
            <tr><td>Failure analysis</td><td class="old">Error attribution for prior objective / narrative rounds.</td><td class="new">English DeepSeek wrong-answer report: model vs question vs both vs unclassified, with confidence and evidence.</td></tr>
          </tbody>
        </table>
      </div>
      <div class="history-rail" aria-label="Historical graphs">
        <a class="history-card" href="workflow-logic-first.html">
          <span class="h-tag">Previous default · historical</span>
          <h3>Logic-chain-first single-question-family workflow</h3>
          <p>Narrative segments, one chain per segment, nine artifacts per segment. Kept for comparison.</p>
          <span class="h-link">Open historical graph →</span>
        </a>
        <a class="history-card" href="workflow-within.html">
          <span class="h-tag">Historical · Route A</span>
          <h3>Within-chunk Basic / Single questions</h3>
          <p>Earlier chunk-local Basic and Single generation route.</p>
          <span class="h-link">Open historical graph →</span>
        </a>
        <a class="history-card" href="workflow-cross.html">
          <span class="h-tag">Historical · Route B</span>
          <h3>Cross-chunk question generation</h3>
          <p>Earlier pair screening, relation analysis and cross-chunk synthesis route.</p>
          <span class="h-link">Open historical graph →</span>
        </a>
      </div>
    </div>
    <p class="changed-note">All three earlier graphs remain reachable from the <a href="workflow.html">graph selector</a> and are labelled historical. The current page is the default shown inside <code>#/workflow/graph</code>.</p>
  </section>

  <section class="section" id="artifacts">
    <div class="section-head">
      <div>
        <span class="kicker">Source of truth</span>
        <h2>Round artifacts and where to find them</h2>
      </div>
      <p class="section-lead">The block round is reproducible from scripts and stored under the section-chunks review run. Paths below are relative to the repository or to <code>earth corpus graphy-section-review</code> as marked.</p>
    </div>
    <div class="artifact-grid">
      <article class="artifact-card">
        <span class="a-kicker">Logic</span>
        <code>block-logic.jsonl</code>
        <p>Per inner block: assigned section-chain step indices, its role in the chunk, and the block small chain with steps, result, conditions and source evidence.</p>
      </article>
      <article class="artifact-card">
        <span class="a-kicker">Question set</span>
        <code>section-questions.jsonl</code>
        <p>Per block: 1 base QA + 4 derived forms (trap QA, true/false, single choice, multiple choice), stored beside the existing section logic under <code>step 04-knowledge-questions/section-chunks-review-v1/</code>.</p>
      </article>
      <article class="artifact-card">
        <span class="a-kicker">Generation script</span>
        <code>scripts/generate-chapter14-15-block-questions.js</code>
        <p>Chain audit and repair → block logic → per-block question family → trap reference answer and reasoning → previews.</p>
      </article>
      <article class="artifact-card">
        <span class="a-kicker">Evaluation script</span>
        <code>scripts/evaluate-block-round.js</code>
        <p>Closed-book objective evaluation, eval id <code>section-ch14-15-block-qa-eval-v1</code>, then the DeepSeek wrong-answer attribution pass.</p>
      </article>
      <article class="artifact-card">
        <span class="a-kicker">Attribution report</span>
        <code>docs/chapter14-15-ds-error-analysis.md</code>
        <p>English wrong-answer analysis: per-item fault class, confidence, evidence, missing assumptions, model error and suggested question fix.</p>
      </article>
      <article class="artifact-card">
        <span class="a-kicker">Round write-up</span>
        <code>docs/chapter14-15-block-qa-round.md</code>
        <p>Design decisions, counts, verification results and limitations of the current block-based QA round.</p>
      </article>
    </div>
  </section>
</main>
<footer class="page-foot">
  <div class="foot-inner">
    <div><b>Workflow Graph · Block-Based QA</b> · current round · static, self-contained, English-only · updated ${UPDATED}</div>
    <div class="foot-links">
      <a href="workflow.html">Graph selector</a>
      <a href="workflow-logic-first.html">Previous default</a>
      <a href="workflow-within.html">Route A</a>
      <a href="workflow-cross.html">Route B</a>
      <a href="#pipeline">Back to pipeline</a>
    </div>
  </div>
</footer>`;
}

function buildBlockPage() {
  const svg = buildSvg();
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Workflow · Chapter 14–15 Block-Based QA · Workflow Graph</title>
<style>${BLOCK_CSS}
.diagram-card.zoomed { cursor: grab; }
.diagram-card svg { will-change: transform; }
</style>
</head>
<body>
${blockPageBody(svg)}
${ZOOM_SCRIPT}
</body>
</html>
`;
  return localizeHtml(html);
}

/* ------------------------------------------------------------------ */
/* Selector page                                                       */
/* ------------------------------------------------------------------ */

const SELECTOR_CSS = `
:root { --ink:#122033; --muted:#667085; --line:#DCE5EE; --navy:#17304F; --soft:#F4F7FB; --teal:#0F766E; }
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: var(--soft); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif; }
body { display: flex; flex-direction: column; overflow: hidden; }
header { flex: 0 0 auto; background: #fff; border-bottom: 1px solid var(--line); padding: 13px 22px 11px; box-shadow: 0 4px 18px rgba(23,48,79,.06); z-index: 2; }
.eyebrow { font-size: 10px; font-weight: 700; letter-spacing: .14em; color: #7D8A9B; text-transform: uppercase; }
.topline { display: flex; justify-content: space-between; align-items: flex-end; gap: 18px; margin-top: 2px; flex-wrap: wrap; }
h1 { margin: 0 0 3px; font-family: Georgia, "Times New Roman", serif; font-size: 25px; letter-spacing: -.01em; line-height: 1.15; }
.subtitle { margin: 0; color: #667085; font-size: 12px; line-height: 1.5; max-width: 980px; }
.subtitle b { color: #46576d; font-weight: 650; }
.open-links { display: flex; gap: 12px; align-items: center; white-space: nowrap; font-size: 11.5px; padding-bottom: 2px; }
.open-links a { color: #526174; font-weight: 600; text-underline-offset: 2px; }
.open-links a:hover { color: #17304F; }
.tabs { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; margin-top: 10px; }
.route-tab { border: 1px solid #C9D5E4; background: #F8FAFC; color: #17304F; border-radius: 999px; padding: 7px 13px; font-weight: 700; font-size: 12px; cursor: pointer; line-height: 1.2; font-family: inherit; }
.route-tab:hover { background: #EEF5FC; }
.route-tab.active { background: #17304F; border-color: #17304F; color: #fff; }
.route-tab .tag { display: inline-block; margin-left: 6px; font-size: 9px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; border-radius: 999px; padding: 2px 6px; background: #E7F6F2; color: #0B5F59; border: 1px solid #B7D9D2; vertical-align: 1px; }
.route-tab.active .tag { background: rgba(255,255,255,.14); color: #d8f5ef; border-color: rgba(255,255,255,.28); }
.route-tab .tag.legacy { background: #F1F5F9; color: #66758a; border-color: #DCE5EE; }
.route-tab.active .tag.legacy { background: rgba(255,255,255,.1); color: #d7e2ef; border-color: rgba(255,255,255,.22); }
main { flex: 1 1 auto; min-height: 0; position: relative; }
.route-panel { position: absolute; inset: 0; }
.route-panel[hidden] { display: none; }
.route-panel iframe { display: block; width: 100%; height: 100%; border: 0; background: #fff; }
@media(max-width: 900px) { h1 { font-size: 21px; } .route-tab { padding: 6px 10px; font-size: 11px; } }
`;

const ROUTES = [
  {
    id: "compact",
    label: "Compact · Detailed Steps",
    tag: "steps",
    legacy: false,
    html: "workflow-compact.html",
    png: "",
    iframeTitle: "Compact workflow · detailed steps and arrows",
    fileName: "workflow-compact",
  },
  {
    id: "block",
    label: "Current · Block-Based QA · Ch 14–15",
    tag: "current",
    legacy: false,
    html: "workflow-block-qa.html",
    png: "workflow-block-qa.png",
    iframeTitle: "Block-Based QA Pipeline · Chapter 14–15",
    fileName: "workflow-block-qa",
  },
  {
    id: "logic",
    label: "Previous · Logic-Chain-First",
    tag: "history",
    legacy: true,
    html: "workflow-logic-first.html",
    png: "workflow-logic-first.png",
    iframeTitle: "Logic-chain-first single-question-family workflow",
    fileName: "workflow-logic-first",
  },
  {
    id: "within",
    label: "Route A · Basic / Single",
    tag: "history",
    legacy: true,
    html: "workflow-within.html",
    png: "workflow-within.png",
    iframeTitle: "Legacy Route A · Within-Chunk Basic / Single Questions",
    fileName: "workflow-within",
  },
  {
    id: "cross",
    label: "Route B · Cross-Chunk",
    tag: "history",
    legacy: true,
    html: "workflow-cross.html",
    png: "workflow-cross.png",
    iframeTitle: "Route B · Cross-Chunk Question Generation",
    fileName: "workflow-cross",
  },
];

function buildSelectorPage() {
  const tabs = ROUTES.map((r, i) => `<button type="button" class="route-tab${i === 0 ? " active" : ""}" data-route="${r.id}" role="tab" aria-selected="${i === 0 ? "true" : "false"}">${esc(r.label)}<span class="tag${r.legacy ? " legacy" : ""}">${esc(r.tag)}</span></button>`).join("\n      ");
  const panels = ROUTES.map((r, i) => `<section class="route-panel" data-route-panel="${r.id}"${i === 0 ? "" : " hidden"}>
      <iframe title="${esc(r.iframeTitle)}" src="${esc(r.html)}"></iframe>
    </section>`).join("\n    ");
  const routesJson = JSON.stringify(ROUTES.map((r) => ({ id: r.id, html: r.html, png: r.png })));
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Workflow Subgraph · Workflow Graph Route Selection</title>
<style>${SELECTOR_CSS}</style>
</head>
<body>
<header>
  <div class="eyebrow">Workflow Graph · Compact detailed steps + block-based QA + historical routes</div>
  <div class="topline">
    <div>
      <h1>Workflow · Compact Detailed Steps + Block-Based QA and Legacy Routes</h1>
      <p class="subtitle">The default tab is the <b>compact detailed steps view</b>: 20 near-square rounded step nodes (name only inside each box, including every quality/format check) and typed arrows on a square canvas with zoom + pan; a table below the image explains every node and arrow type. The <b>Chapter 14&ndash;15 block-based QA round</b> (whole-book framework &rarr; numbered section chunks &rarr; source-audited section cha
    </div>
    <div class="open-links" id="routeOpenLinks"></div>
  </div>
  <div class="tabs" role="tablist" aria-label="Workflow routes">
      ${tabs}
  </div>
</header>
<main>
    ${panels}
</main>
<script>
(() => {
  const routes = ${routesJson};
  const tabs = [...document.querySelectorAll('.route-tab')];
  const panels = [...document.querySelectorAll('[data-route-panel]')];
  const openLinks = document.getElementById('routeOpenLinks');
  function select(id) {
    for (const tab of tabs) {
      const active = tab.dataset.route === id;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    }
    for (const panel of panels) panel.hidden = panel.dataset.routePanel !== id;
    const route = routes.find((r) => r.id === id);
    if (route) {
      const png = route.png ? '<a target="_blank" rel="noopener" href="' + route.png + '">PNG</a>' : '';
      openLinks.innerHTML = '<a target="_blank" rel="noopener" href="' + route.html + '">Open Full Page</a>' + png;
    }
  }
  for (const tab of tabs) tab.addEventListener('click', () => select(tab.dataset.route));
  const initial = new URLSearchParams(location.search).get('route');
  select(routes.some((r) => r.id === initial) ? initial : routes[0].id);
})();
</script>
</body>
</html>
`;
  return localizeHtml(html);
}

/* ------------------------------------------------------------------ */
/* Build / check                                                       */
/* ------------------------------------------------------------------ */

function checkEnglish(name, content) {
  const cjk = content.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || [];
  if (cjk.length) {
    console.error(`${name}: ${cjk.length} CJK character(s) remain: ${[...new Set(cjk)].join("")}`);
    process.exitCode = 1;
  }
}

function main() {
  const check = process.argv.includes("--check");
  const outputs = [
    [BLOCK_FILE, buildBlockPage()],
    [SELECTOR_FILE, buildSelectorPage()],
  ];
  for (const [file, content] of outputs) {
    checkEnglish(path.basename(file), content);
    if (check) {
      const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
      if (current !== content) {
        console.error(`Out of date: ${path.relative(ROOT, file)} (run node scripts/render-block-qa-graphy.js)`);
        process.exitCode = 1;
      } else {
        console.log(`Up to date: ${path.relative(ROOT, file)}`);
      }
    } else {
      fs.writeFileSync(file, content, "utf8");
      console.log(`Wrote ${path.relative(ROOT, file)} (${content.length.toLocaleString()} chars)`);
    }
  }
  if (!check && !process.exitCode) console.log("Graphy block-QA views built. All labels are English.");
}

if (require.main === module) main();

module.exports = { buildSvg, buildBlockPage, buildSelectorPage };

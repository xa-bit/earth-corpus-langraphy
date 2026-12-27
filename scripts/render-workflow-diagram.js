#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { localizeHtml } = require("./localize-graphy");
const { pathToFileURL } = require("url");

const W = 1800;
const H = 1500;
const parts = [];
const esc = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function text(x, y, value, options = {}) {
  const { size = 16, weight = 400, fill = "#172033", anchor = "middle" } = options;
  parts.push(`<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Arial, 'PingFang SC', 'Microsoft YaHei', sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(value)}</text>`);
}
function box(x, y, w, h, title, subtitle, colors = {}) {
  const fill = colors.fill || "#ffffff";
  const stroke = colors.stroke || "#8aa4c8";
  parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`);
  text(x + w / 2, y + (subtitle ? 32 : h / 2 + 6), title, { size: colors.titleSize || 18, weight: 700, fill: colors.title || "#172033" });
  if (subtitle) {
    const lines = Array.isArray(subtitle) ? subtitle : [subtitle];
    lines.forEach((line, index) => text(x + w / 2, y + 58 + index * 22, line, { size: colors.lineSize || 13.5, fill: "#526077" }));
  }
}
function arrow(x1, y1, x2, y2, label = "", dashed = false) {
  parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#64748b" stroke-width="2.4"${dashed ? ' stroke-dasharray="8 6"' : ""} marker-end="url(#arrow)"/>`);
  if (label) text((x1 + x2) / 2, (y1 + y2) / 2 - 10, label, { size: 12.5, fill: "#526077" });
}
function arrowPath(d, label = "", x = 0, y = 0, dashed = false) {
  parts.push(`<path d="${d}" fill="none" stroke="#64748b" stroke-width="2.4"${dashed ? ' stroke-dasharray="8 6"' : ""} marker-end="url(#arrow)"/>`);
  if (label) text(x, y, label, { size: 12.5, fill: "#526077" });
}
function panel(x, y, w, h, title, color) {
  parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="#ffffff" stroke="${color}" stroke-width="2"/>`);
  parts.push(`<rect x="${x + 18}" y="${y + 18}" width="7" height="${h - 36}" rx="3.5" fill="${color}"/>`);
  text(x + 40, y + 42, title, { size: 20, weight: 700, anchor: "start", fill: color });
}

parts.push(`<?xml version="1.0" encoding="UTF-8"?>`);
parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc">`);
parts.push(`<title id="title">逻辑链前置的单问题族工作流（分段逻辑链 → 九项产物 → 模型测评）</title>`);
parts.push(`<desc id="desc">先依据完整目录建立全书与章节框架，再扫描 chunk 原文形成叙事分工；每个起分段独立提取一条逻辑链作为初级产物。由逻辑链生成正常问题和三类客观题，正常问题先完成回答，再结合问题与回答构造隐藏一个错误前提的反例；正常与反例各自生成思考和回答，最终按九项产物展示并可进行多模型测评。</desc>`);
parts.push(`<defs>
  <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#64748b"/></marker>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8fbff"/><stop offset="1" stop-color="#eef4fa"/></linearGradient>
</defs>`);
parts.push(`<rect width="${W}" height="${H}" fill="url(#bg)"/>`);
text(W / 2, 52, "逻辑链前置的单问题族工作流 · 分段初级产物 → 九项产物 → 模型测评", { size: 31, weight: 700 });
text(W / 2, 86, "全书框架 → Chunk 叙事逻辑 → 每起分段一条逻辑链 → 正常问答 → 反例问答 + 判断 / 单选 / 多选 → 多模型打分与错题分析", { size: 16, fill: "#526077" });

panel(45, 115, 1710, 405, "前置理解（logicFirst.enabled=true）", "#2563a9");
box(75, 180, 245, 140, "完整标题清单", ["确定性标题与顺序", "只据目录推断全书结构", "正文假设留待后续验证"], { fill: "#f5f7fa", stroke: "#a7b2c2" });
box(365, 165, 365, 180, "frameworkBook", ["全书目的与目的导向 globalLogic", "章节在全文中的合并作用 role", "章内小章节大概逻辑 sectionLogic", "每个 chunk 的主旋律 mainThread"], { fill: "#edf5ff", stroke: "#6b9bd2", title: "#175a9c" });
box(775, 165, 420, 180, "logicChunk（实地扫描原文）", ["直接沿用全书框架中的 chunk 主旋律", "buildWindows 起分段保持原切分", "提取 Chunk 叙事链与各段叙事分工", "segmentMap 锚定原文 · 段落 100% 覆盖"], { fill: "#eafaf3", stroke: "#4caa7b", title: "#176944" });
box(1240, 155, 475, 85, "默认停点：stopAfter = logicChunk", ["仅生成前置理解，不生成基础问题"], { fill: "#fff4e8", stroke: "#d58c5c", title: "#965021", titleSize: 16 });
box(1240, 255, 475, 85, "继续：stopAfter = finalQA", ["logicChunk 派生 segmentChainsChunk"], { fill: "#edf7f0", stroke: "#4caa7b", title: "#176944", titleSize: 16 });
arrow(320, 250, 365, 250);
arrow(730, 250, 775, 250);
arrowPath("M1195 250 L1215 250 L1215 197 L1240 197");
arrowPath("M1195 250 L1215 250 L1215 297 L1240 297");
box(95, 390, 745, 90, "Logic Understanding（#/workflow/logic-preview）", ["只看全书目的、总体逻辑、章节作用与小节逻辑，不展开 chunk 细节"], { fill: "#ffffff", stroke: "#6b9bd2", titleSize: 15 });
box(960, 390, 745, 90, "Local Stage Preview（#/workflow/local-preview）", ["左原文、右生成信息；叙事分工 → 逻辑链 → 九项产物，交替高亮 / MathML / 占位符"], { fill: "#ffffff", stroke: "#4caa7b", title: "#176944", titleSize: 15 });

panel(45, 545, 1710, 825, "分段生成依赖链（stopAfter=finalQA；21 个静态任务节点中的核心路径）", "#2b8a5c");
box(70, 615, 300, 180, "segmentChainsChunk", ["每个起分段一次写作 + 一次审核", "初级产物：问题 / 3–6 步推理 / 结论", "条件 / 重要性 / 快速自检 / 逐字证据", "segment-chains.jsonl"], { fill: "#eafaf3", stroke: "#4caa7b", title: "#176944", titleSize: 17, lineSize: 12.5 });
box(420, 615, 325, 180, "questionFamilyChunk", ["同一逻辑链分别派生，单次提示词单一职责", "正常 QA + 判断 + 单选 + 多选", "客观题经审核后直接形成答案与解析", "正常 QA 进入四阶段回答"], { fill: "#edf5ff", stroke: "#6b9bd2", title: "#175a9c", titleSize: 17, lineSize: 12.5 });
box(795, 615, 285, 180, "正常回答先行", ["classifyQuestion", "answerQuestion（4 阶段）", "answer-format + 原文泄漏检查", "接受回答后才允许构造反例"], { fill: "#f4f8ff", stroke: "#6b9bd2", title: "#175a9c", titleSize: 17, lineSize: 12.5 });
box(1130, 615, 295, 180, "segmentCounterexampleChunk", ["输入：逻辑链 + 正常问题 + 正常回答", "正常口吻提问，隐藏一个错误前提", "内部标注绝不进入作答模型上下文", "反例再走回答 / 识别评估 / 必要纠正"], { fill: "#fff4e8", stroke: "#d58c5c", title: "#965021", titleSize: 15.5, lineSize: 12 });
box(1475, 615, 250, 180, "Thinking + finalQA", ["正常与反例各自生成思考", "thinking-format 独立检查", "finalStatsQuestion 落盘", "客观题不生成 Thinking"], { fill: "#fff8e8", stroke: "#d9a43b", title: "#8a5a00", titleSize: 16, lineSize: 12 });
arrow(370, 705, 420, 705);
arrow(745, 705, 795, 705);
arrow(1080, 705, 1130, 705);
arrow(1425, 705, 1475, 705);
arrowPath("M582 795 L582 825 L1600 825 L1600 795", "正常与反例均进入思考；客观题仅保留答案解析", 1080, 818, true);

text(900, 855, "每个起分段的九项最终展示产物（五道题，其中正常与反例各带 Thinking / Answer）", { size: 16, weight: 700, fill: "#2b5b45" });
box(75, 875, 525, 125, "正常问题组", ["1 问题 · 2 思考 · 3 回答", "由本段逻辑链提出并依据原文严密作答"], { fill: "#ffffff", stroke: "#4caa7b", title: "#176944" });
box(638, 875, 525, 125, "反例问题组", ["4 问题反例 · 5 反例思考 · 6 反例回答", "不直接问“为什么不对”；作答后逻辑严密地识别并纠正错误前提"], { fill: "#ffffff", stroke: "#d58c5c", title: "#965021", lineSize: 12.5 });
box(1200, 875, 525, 125, "客观题组", ["7 判断题 · 8 单选题 · 9 多选题", "带答案与解析；多选至少两个正确项且至少一个错误项"], { fill: "#ffffff", stroke: "#6b9bd2", title: "#175a9c" });

box(75, 1030, 800, 135, "全产物质量门", ["逻辑链 / 正常题 / 反例 / 判断 / 单选 / 多选：独立写作与审核，证据逐字来自本段原文", "问题自包含与元信息泄漏检查；回答 / 思考 / finalQA 均执行格式与原文泄漏硬检查", "反例回答未识别隐藏前提时，使用独立纠正节点重答并复验"], { fill: "#f4f8ff", stroke: "#6b9bd2", title: "#175a9c", titleSize: 17, lineSize: 12.5 });
box(925, 1030, 800, 135, "Model Eval（#/workflow/eval）", ["按书 / run / chunk / 题型收集并勾选题目；多模型、温度、附原文或闭卷、评判模型", "客观题优先精确比对答案键；QA / 反例由评判模型按 0 / 0.5 / 1 分", "实时进度 / 取消 / 每模型与每题型统计 / 错题筛选 / 题目—参考—模型作答对照"], { fill: "#f4f8ff", stroke: "#6b9bd2", title: "#175a9c", titleSize: 17, lineSize: 12.5 });
arrowPath("M900 1165 L900 1205", "产物进入预览与测评", 900, 1195);

box(100, 1225, 1600, 125, "c47 / c48 真实回归与三模型评分（独立 run：segments-c47-c48-v1）", ["scripts/run-segment-regression.js：复用已验收全书框架，重跑 c47 叙事逻辑，两个 chunk 均从分段逻辑链生成九项产物，不覆盖旧 run", "scripts/run-segment-model-evaluation.js：DeepSeek V4.1 Flash / Hy4 Flash（连接成功才纳入）/ Qwen4 35B（连接成功才纳入）；结果见各回归报告"], { fill: "#edf7f0", stroke: "#4caa7b", title: "#176944", titleSize: 17, lineSize: 13 });
text(W / 2, 1405, "产物：step 04 segment-chains / questions / families · step 07 answers · step 08 thinking · step 10 final-qa · evaluations/<evalId>", { size: 14, fill: "#526077" });
text(W / 2, 1450, "旧 Basic / Single / Cross 流程仍可通过 logicFirst.enabled=false 使用；当前叙事分支不再使用旧的整 chunk 一次出四类题方式。", { size: 14.5, fill: "#526077" });
parts.push(`</svg>`);

const svg = parts.join("\n") + "\n";
const root = path.resolve(__dirname, "..");
const docs = path.join(root, "docs");
const graphyOut = path.join(root, "src", "web", "public", "graphy", "output");
const target = path.join(docs, "workflow.svg");
fs.writeFileSync(target, svg, "utf8");
fs.writeFileSync(path.join(docs, "logic-first-workflow.svg"), svg, "utf8");
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>逻辑链前置的单问题族工作流</title><style>body{margin:0;background:#eef4fa}main{max-width:1800px;margin:auto}svg{width:100%;height:auto;display:block}</style></head><body><main>${svg}</main></body></html>`;
const localizedHtml = localizeHtml(html, { injectSvgFit: true });
fs.writeFileSync(path.join(docs, "logic-first-workflow.html"), localizedHtml, "utf8");
fs.writeFileSync(path.join(graphyOut, "workflow-logic-first.html"), localizedHtml, "utf8");
console.log(`wrote ${target}`);

if (!process.argv.includes("--svg-only")) {
  const candidates = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].filter(Boolean);
  const chrome = candidates.find((candidate) => fs.existsSync(candidate));
  if (!chrome) {
    console.warn("No Chrome/Chromium found; SVG/HTML were written.");
  } else {
    const targets = [path.join(docs, "workflow.png"), path.join(docs, "logic-first-workflow.png"), path.join(graphyOut, "workflow-logic-first.png")];
    for (const png of targets) {
      const result = spawnSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", `--screenshot=${png}`, `--window-size=${W},${H}`, pathToFileURL(target).href], { stdio: "ignore" });
      if (result.status !== 0) throw new Error(`Chrome failed to render ${png}`);
      console.log(`wrote ${png}`);
    }
  }
}

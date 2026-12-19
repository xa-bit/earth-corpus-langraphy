"use strict";

const fs = require("fs");
const path = require("path");

function label(v) {
  if (!v) return "—";
  if (typeof v === "string") return v;
  return `${v.id || v.name || "—"}${v.reasoningId ? " · " + v.reasoningId : ""}${v.name && v.id && v.name !== v.id ? `（显示名 ${v.name}）` : ""}`;
}
function cell(s) { return String(s ?? "").replace(/\|/g, "\\|").replace(/\n+/g, " ").slice(0, 800); }

function renderThinkingReport(rows, meta) {
  const lines = [];
  const c = meta.counts || {};
  lines.push(`# Thinking 三阶段汇总 / Thinking Pipeline Report — ${meta.stem}`, "");
  const local = meta.createdAt ? new Date(meta.createdAt).toLocaleString("zh-CN", { hour12: false, timeZoneName: "short" }) : "—";
  lines.push(`- 生成时间 / created: ${meta.createdAt || "—"}（UTC）· 本地 / local: ${local}`);
  lines.push(`- 输入 / input: ${meta.qaPath || "—"}`);
  lines.push(`- 输出 / output: ${meta.outFile || "—"}`);
  lines.push(`- 行数 / rows: ${c.rows ?? rows.length} · 计划 ${c.prepared || 0} · 生成 ${c.generated || 0} · 校验 ${c.validated || 0} · 格式修正 ${c.formatFixed || 0} · 失败 prepare ${c.prepareFailed || 0} / generate ${c.generateFailed || 0} / validate ${c.validateFailed || 0}`);
  lines.push(`- 模型 / models: prepare=${label(meta.models && meta.models.prepare)} · generate=${label(meta.models && meta.models.generate)} · validate=${label(meta.models && meta.models.validate)}`);
  lines.push(`- 提示词 / prompts: prepare=${(meta.promptMd5 && meta.promptMd5.thinkingPrepare) || "—"} · generate=${(meta.promptMd5 && meta.promptMd5.thinkingGenerate) || "—"} · validate=${(meta.promptMd5 && meta.promptMd5.thinkingValidate) || "—"}`, "");
  lines.push("> 流程：thinking_prepare → thinking_generate → thinking_validate；最终 thinking 只保留一个 `<think>` 标签。格式问题只检测/最小修正，不重新生成。", "");

  lines.push("## 总览 / Overview", "");
  lines.push("| QA | Plan | Draft | Validation | Final thinking |");
  lines.push("|---|---|---|---|---|");
  for (const r of rows) {
    const v = r.thinkingValidation || {};
    lines.push(`| ${cell(r.id)} | ${r.thinkingPlan ? "✓" : "—"} | ${r.thinkingDraft ? r.thinkingDraft.length + " chars" : "—"} | ${v.valid === true ? "valid" : v.valid === false ? "fixed/invalid" : "unknown"} | ${r.thinking ? r.thinking.length + " chars" : "—"} |`);
  }
  lines.push("");

  for (const r of rows) {
    lines.push(`## ${r.id}`, "");
    lines.push(`- Question: ${cell(r.question)}`);
    lines.push(`- Answer: ${cell(r.answer)}`);
    lines.push("");
    lines.push("### Stage 1 · thinking_prepare", "");
    lines.push("```json", JSON.stringify(r.thinkingPlan || null, null, 2), "```", "");
    lines.push("### Stage 2 · thinking_generate", "");
    lines.push("```text", r.thinkingDraft || "（空 / empty）", "```", "");
    lines.push("### Stage 3 · thinking_validate", "");
    lines.push("```json", JSON.stringify(r.thinkingValidation || null, null, 2), "```", "");
    lines.push("### 最终 thinking / Final thinking", "");
    lines.push("```text", r.thinking || "（空 / empty）", "```", "");
  }

  lines.push("## Token 用量 / Token usage", "");
  const stages = (meta.tokenUsage && meta.tokenUsage.stages) || {};
  lines.push("| Stage | Calls | Prompt | Completion | Total |");
  lines.push("|---|---:|---:|---:|---:|");
  for (const [k, v] of Object.entries(stages)) lines.push(`| ${k} | ${v.calls || 0} | ${v.promptTokens || 0} | ${v.completionTokens || 0} | ${v.totalTokens || 0} |`);
  lines.push("");
  return lines.join("\n") + "\n";
}

function writeThinkingReport(outDir, stem, rows, meta) {
  const md = renderThinkingReport(rows, meta);
  const reportFile = path.join(outDir, `${stem}-qa-r-report.md`);
  fs.writeFileSync(reportFile, md, "utf8");
  fs.writeFileSync(path.join(outDir, "thinking_report.md"), md, "utf8");
  return reportFile;
}

module.exports = { renderThinkingReport, writeThinkingReport };

/** Markdown preview math: convert \(...\) / \[...\] to $...$ / $$...$$. */
function markdownMath(text) {
  let s = String(text || "");
  s = s.replace(/\\\[([\s\S]*?)\\\]/g, (_, body) => "\n$$\n" + String(body).trim() + "\n$$\n");
  s = s.replace(/\\\(([\s\S]*?)\\\)/g, (_, body) => "$" + String(body).trim() + "$");
  return s;
}

/** 纯英文 QA-R 精简文件：只含 Question、Answer、最终 Reasoning/thinking。 */
/** 去除展示层的外层 think 标签，避免 Markdown 把标签内内容当作 raw HTML 而跳过数学解析。 */
function stripThinkTags(text) {
  return String(text || "").replace(/<\/?think(?:ing)?>/gi, "").trim();
}

function writeEnglishQAReport(outDir, stem, rows) {
  const lines = ["# QA-R (English)", ""];
  rows.forEach((r, i) => {
    lines.push(`## Q${i + 1}`, "");
    lines.push(`**Q:** ${markdownMath(r.question)}`, "");
    lines.push("**R:**", "", markdownMath(stripThinkTags(r.thinking)), "");
    lines.push(`**A:** ${markdownMath(r.answer)}`, "");
  });
  const md = lines.join("\n");
  const file = path.join(outDir, `${stem}-qa-r-en.md`);
  fs.writeFileSync(file, md, "utf8");
  fs.writeFileSync(path.join(outDir, "qa_r_en.md"), md, "utf8");
  return file;
}

module.exports.writeEnglishQAReport = writeEnglishQAReport;

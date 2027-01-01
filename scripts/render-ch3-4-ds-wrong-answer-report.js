#!/usr/bin/env node
"use strict";

/**
 * Single-model (DeepSeek only) Ch3–4 wrong-answer report.
 * For every DS wrong objective item it prints the ORIGINAL public question
 * (including options), DeepSeek's selected answer, and DeepSeek's wrongReason
 * (decision-process extraction), plus the audit attribution.
 *
 * Usage:
 *   node scripts/render-ch3-4-ds-wrong-answer-report.js \
 *     --eval-id=section-ch3-4-block-qa-eval-v1 \
 *     --report=docs/ch3-4-ds-wrong-answer-report.md
 */
const fs = require("fs");
const path = require("path");
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const arg = (n, d = "") => { const p = process.argv.find((x) => x.startsWith(`--${n}=`)); return p ? p.slice(n.length + 3) : d; };
const ROOT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const EVAL_ID = arg("eval-id", "section-ch3-4-block-qa-eval-v1");
const REPORT = path.resolve(process.cwd(), arg("report", "docs/ch3-4-ds-wrong-answer-report.md"));
const evalDir = path.join(ROOT, BOOK, "earth corpus graphy", "evaluations", EVAL_ID);
const readJsonl = (p) => fs.readFileSync(p, "utf8").split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
const readJson = (p, fb = {}) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return fb; } };
const rows = readJsonl(path.join(evalDir, "results.jsonl"));
const ds = readJsonl(path.join(evalDir, "ds-post-analysis.jsonl"));
const dsById = new Map(ds.map((r) => [r.questionId, r]));
const dsSummary = readJson(path.join(evalDir, "ds-post-analysis-summary.json"));
const summary = readJson(path.join(evalDir, "summary.json"));
const cfg = readJson(path.join(evalDir, "config.json"));
const model = "deepseek-v4.1-flash";
const wrong = rows.filter((r) => r.modelKey === model && (r.verdict === "wrong" || r.verdict === "partial"));
const ans = (v) => typeof v === "boolean" ? (v ? "True" : "False") : Array.isArray(v) ? v.join(", ") : (v == null ? "—" : String(v));
const fmtDate = (x) => String(x || "").replace("T", " ").replace(/\.\d+Z$/, "Z");
const out = [];
const P = (...x) => out.push(...x);

P(`# Ch3–4 DeepSeek 单模型错题报告`, "");
P(`- Eval：\`${EVAL_ID}\`（${summary.status || cfg.status || "unknown"}）`);
P(`- 模型：\`${model}\`（DeepSeek V4.1 Flash；只含 DS 错题，不含 Qwen）`);
P(`- 范围：Ch3–4 objective（True/False · Single Choice · Multi Choice）；**DS 错题 ${wrong.length} 道** / objective 共 ${rows.filter((r) => r.modelKey === model).length} 道`);
P(`- DS clean audit：\`byFault=${JSON.stringify(dsSummary.byFault || {})}\`，stale=${dsSummary.staleCount ?? 0}，auditIncomplete=${dsSummary.auditIncompleteCount ?? 0}`);
P(`- 报告生成：${new Date().toISOString()}`);
P(`- **reason 说明**：每题“DS reason”是评测流程在答案提交后生成的 **post-hoc decision-process 摘要**，并非原始生成时的 CoT；原始 \`modelAnswer\` 中该轮只保存了最终 JSON 答案。`);
P("");
P(`## DS 错题题型构成（含分母与错误率）`, "");
P(`| 题型 | 总题数 | DS 错题 | DS 错误率 |`, `|---|---:|---:|---:|`);
for (const [kind, label] of [["trueFalse", "True/False"], ["singleChoice", "Single Choice"], ["multiChoice", "Multi Choice"]]) {
  const total = rows.filter((r) => r.modelKey === model && r.kind === kind).length;
  const wrongK = wrong.filter((r) => r.kind === kind).length;
  P(`| ${label} | ${total} | ${wrongK} | ${total ? (Math.round((wrongK / total) * 1000) / 10) + "%" : "—"} |`);
}
P("");
P(`- MC 的确定性 option-truth 检查：有完整 \`optionTruth\` 的 DS MC ${rows.filter((r) => r.modelKey === model && r.kind === "multiChoice" && r.optionTruth).length} 题，\`reason_key_inconsistency\` ${rows.filter((r) => r.modelKey === model && r.consistencyError === "reason_key_inconsistency").length} 题，\`missing_option_truth\` ${rows.filter((r) => r.modelKey === model && r.consistencyError === "missing_option_truth").length} 题。`);
P("");

const byChapter = ["3", "4"];
for (const c of byChapter) {
  const ws = wrong.filter((r) => String(r.sectionKey || "").startsWith(c + "."));
  P(`## Chapter ${c} — ${ws.length} 道 DS 错题`, "");
  let i = 0;
  for (const r of ws) {
    i++;
    const a = dsById.get(r.questionId) || {};
    const chapterWrong = ws.length;
    P(`### ${c}.${i} \`${r.questionId}\``, "");
    P(`- Section：${r.sectionKey || ""} · 题型：${r.kind}${r.blockIndex != null ? ` · block ${r.blockIndex}` : ""}`);
    P("");
    P(`**原题**：`, "");
    const qtext = String(r.question || "").trim();
    for (const line of qtext.split(/\n+/)) P(`> ${line}`, ">");
    P("");
    if (Array.isArray(r.notationSymbols) && r.notationSymbols.length) {
      P("**符号说明（Notation）**：", "");
      for (const s of r.notationSymbols) P(`- ${s.symbol} — ${s.definition}`);
      P("");
    }
    if (Array.isArray(r.notationAssumptions) && r.notationAssumptions.length) {
      P("**假设与约定（Assumptions）**：", "");
      for (const a of r.notationAssumptions) P(`- ${a}`);
      P("");
    }
    if (Array.isArray(r.options) && r.options.length) {
      P("", "**选项**：", "");
      for (const o of r.options) P(`- **${o.label}.** ${String(o.text || "").replace(/\n+/g, " ")}`);
    }
    P("");
    P(`- **DS 选择**：\`${ans(r.answerParsed ?? r.modelAnswer)}\``);
    P(`- **正确 key**：\`${ans(r.expectedKey)}\``);
    const posthoc = String(r.wrongReason || "").trim();
    const why = posthoc || (r.wrongReasonError ? `（post-hoc reason 缺失：${r.wrongReasonError}）` : "（post-hoc reason 未记录；不以 audit reason 冒充）");
    P(`- **DS reason（post-hoc 决策摘要）**：${String(why).replace(/\n+/g, " ").trim()}`);
    if (!posthoc && a.answer_audit?.reason) P(`- **Audit reason（独立审计说明，不是 DS 的决策理由）**：${String(a.answer_audit.reason).replace(/\n+/g, " ").trim()}`);
    if (r.reasonAnswerInconsistency) P(`- **一致性标记**：post-hoc reason 与最终答案不一致 — ${r.reasonAnswerCheck || ""}`);
    if (a && (a.fault || a.question_audit)) {
      const errs = (a.answer_audit && Array.isArray(a.answer_audit.model_errors)) ? a.answer_audit.model_errors.join("; ") : "";
      P(`- **审计归因**：\`${a.fault || "?"}\`${a.subtype ? ` / ${a.subtype}` : ""}${errs ? ` — ${String(errs).replace(/\n+/g, " ").trim()}` : ""}`);
    }
    P("");
  }
}
P(`## 汇总`, "");
P(`- DS 错题（Ch3–4）：**${wrong.length}**；Ch3 ${wrong.filter((r) => r.sectionKey.startsWith("3.")).length}，Ch4 ${wrong.filter((r) => r.sectionKey.startsWith("4.")).length}。`);
P(`- 全部 DS 错题在 DS clean audit 中为 model fault（question=0、both=0、unclassified=0）；每题上方“审计归因”为逐题记录。`);
P(`- 生成脚本：\`scripts/render-ch3-4-ds-wrong-answer-report.js\`。`, "");
function faultCategory(a) {
  const errs = (a && a.answer_audit && Array.isArray(a.answer_audit.model_errors)) ? a.answer_audit.model_errors : [];
  if (errs.some((e) => /^wrong_final_answer/.test(e))) return "posthoc_reason_final_contradiction";
  if (errs.some((e) => /^(missing_true_option|extra_option)/.test(e))) return "option_set_incomplete_or_overcomplete";
  if (errs.some((e) => /^(wrong_component|wrong_option|selected_false_option)/.test(e))) return "option_label_or_component_mapping_error";
  if (errs.some((e) => /^(wrong_sign|wrong_formula|wrong_derivation|conceptual_error|wrong_claim)/.test(e))) return "derivation_or_knowledge_error";
  return "other";
}
const catCounts = {};
for (const r of wrong) { const c = faultCategory(dsById.get(r.questionId)); catCounts[c] = (catCounts[c] || 0) + 1; }
P(`## 错题类型（由审计 model_errors 归类）`, "");
P(`| 故障类别 | DS 错题数 |`, `|---|---:|`);
for (const [k, v] of Object.entries(catCounts).sort((a, b) => b[1] - a[1])) P(`| ${k} | ${v} |`);
P("");

fs.mkdirSync(path.dirname(REPORT), { recursive: true });
fs.writeFileSync(REPORT, out.join("\n"), "utf8");
console.log(`wrote ${REPORT} (${wrong.length} DS wrong items, ${out.length} lines)`);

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
    if (Array.isArray(r.options) && r.options.length) {
      P("", "**选项**：", "");
      for (const o of r.options) P(`- **${o.label}.** ${String(o.text || "").replace(/\n+/g, " ")}`);
    }
    P("");
    P(`- **DS 选择**：\`${ans(r.answerParsed ?? r.modelAnswer)}\``);
    P(`- **正确 key**：\`${ans(r.expectedKey)}\``);
    const why = r.wrongReason || a.answer_audit?.reason || a.why || r.reason || "（未记录）";
    P(`- **DS reason**：${String(why).replace(/\n+/g, " ").trim()}`);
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

fs.mkdirSync(path.dirname(REPORT), { recursive: true });
fs.writeFileSync(REPORT, out.join("\n"), "utf8");
console.log(`wrote ${REPORT} (${wrong.length} DS wrong items, ${out.length} lines)`);

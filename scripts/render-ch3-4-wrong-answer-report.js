#!/usr/bin/env node
"use strict";

/**
 * Render a dedicated Markdown report for the Chapters 3–4 objective Model Eval
 * wrong answers (DeepSeek V4.1 Flash + Qwen4) and its DS→Qwen analysis.
 *
 * Inputs (ignored runtime data):
 *   <outputRoot>/<bookDir>/earth corpus graphy/evaluations/<eval-id>/
 *     config.json, summary.json, results.jsonl,
 *     ds-post-analysis.jsonl, ds-post-analysis-summary.json,
 *     qwen-wrong-answer-review.jsonl, qwen-wrong-answer-review-summary.json
 *   optional gate summary:
 *   <outputRoot>/<bookDir>/earth corpus graphy/lean-gate/<gate-id>/lean-verification-summary.json
 *
 * Usage:
 *   node scripts/render-ch3-4-wrong-answer-report.js \
 *     --eval-id=section-ch3-4-block-qa-eval-v1 \
 *     --gate-id=ch3-4-lean-gate-v1 \
 *     --report=docs/ch3-4-wrong-answer-analysis.md
 */
const fs = require("fs");
const path = require("path");

const BOOK = "Introduction to Geophysical Fluid Dynamics";
const arg = (n, d = "") => { const p = process.argv.find((x) => x.startsWith(`--${n}=`)); return p ? p.slice(n.length + 3) : d; };
const ROOT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const EVAL_ID = arg("eval-id", "section-ch3-4-block-qa-eval-v1");
const GATE_ID = arg("gate-id", "ch3-4-lean-gate-v1");
const REPORT = path.resolve(process.cwd(), arg("report", "docs/ch3-4-wrong-answer-analysis.md"));
const bookDir = path.join(ROOT, BOOK);
const evalRoot = path.join(bookDir, "earth corpus graphy", "evaluations", EVAL_ID);
const gateRoot = path.join(bookDir, "earth corpus graphy", "lean-gate", GATE_ID);

const readJson = (p, fb = null) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return fb; } };
const readJsonl = (p) => { try { return fs.readFileSync(p, "utf8").split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const pct = (n, d) => (d ? `${Math.round((n / d) * 1000) / 10}%` : "—");
const esc = (s) => String(s == null ? "" : s).replace(/\|/g, "\\|").replace(/\r?\n/g, " ").replace(/\s+/g, " ").trim();
const clip = (s, n = 240) => { const x = esc(s); return x.length > n ? x.slice(0, n - 1) + "…" : x; };
const ans = (v) => {
  if (typeof v === "boolean") return v ? "True" : "False";
  if (Array.isArray(v)) return v.join(", ");
  if (v == null) return "—";
  return String(v);
};
const chapterOf = (r) => String(r.sectionKey || "").split(".")[0];
const chapters = ["3", "4"];
const chapterName = (c) => `Ch${c}`;
const shortId = (qid) => String(qid || "").split("::").slice(1).join("::");
const fmtDate = (x) => String(x || "").replace("T", " ").replace(/\.\d+Z$/, "Z");

const cfg = readJson(path.join(evalRoot, "config.json"), {});
const summary = readJson(path.join(evalRoot, "summary.json"), {});
const rows = readJsonl(path.join(evalRoot, "results.jsonl")).filter((r) => chapters.includes(chapterOf(r)));
const ds = readJsonl(path.join(evalRoot, "ds-post-analysis.jsonl")).filter((r) => chapters.includes(chapterOf(r)));
const dsSummary = readJson(path.join(evalRoot, "ds-post-analysis-summary.json"), {});
const qwen = readJsonl(path.join(evalRoot, "qwen-wrong-answer-review.jsonl")).filter((r) => chapters.includes(chapterOf(r)));
const qwenSummary = readJson(path.join(evalRoot, "qwen-wrong-answer-review-summary.json"), {});
const dsById = new Map(ds.map((r) => [r.questionId, r]));
const qwenById = new Map(qwen.map((r) => [r.questionId, r]));
const modelKeys = (cfg.models || []).map((m) => m.key);
const dsKey = "deepseek-v4.1-flash", qwenKey = "qwen4";
const gateSummary = readJson(path.join(gateRoot, "lean-verification-summary.json"), null);
const gateRows = readJsonl(path.join(gateRoot, "lean-verification.jsonl")).filter((r) => chapters.includes(chapterOf(r)));

const isWrong = (r) => r && (r.verdict === "wrong" || r.verdict === "partial");
const isError = (r) => !r || r.verdict === "error";
const stat = (rs) => {
  const out = { total: rs.length, correct: 0, wrong: 0, errors: 0, partial: 0 };
  for (const r of rs) {
    if (isError(r)) out.errors++;
    else if (r.verdict === "correct") out.correct++;
    else if (r.verdict === "partial") { out.partial++; out.wrong++; }
    else out.wrong++;
  }
  out.accuracy = out.total - out.errors > 0 ? Math.round((out.correct / (out.total - out.errors)) * 1000) / 10 : null;
  return out;
};
const rowsFor = (model, pred = () => true) => rows.filter((r) => r.modelKey === model && pred(r));
const dsAll = rowsFor(dsKey), qwenAll = rowsFor(qwenKey);
const dsStat = stat(dsAll), qwenStat = stat(qwenAll);


const out = [];
const push = (...xs) => out.push(...xs);
push(`# 第 3–4 章 Model Eval 错题分析报告`, "");
push(`- Eval：\`${EVAL_ID}\`（${summary.status || cfg.status || "unknown"}）`);
push(`- 范围：Ch3–4 当前 block round objective 题（True/False · Single Choice · Multi Choice）`);
push(`- 数据：\`${evalRoot}\``);
push(`- 题量：**${new Set(rows.map((r) => r.questionId)).size}** 道 objective / 共 **${rows.length}** 条 model rows；模型：${modelKeys.map((k) => `\`${k}\``).join("、")}`);
push(`- 报告生成：${new Date().toISOString()}`);
push(`- 前置 Lean gate：\`${GATE_ID}\`${gateSummary ? "（见 §0）" : "（未找到 summary）"}`);
push("");

if (gateSummary) {
  push(`## 0. 新 Lean gate 重跑概况（Ch3–4）`, "");
  push(`- 题目数：**${gateSummary.total}**（Ch3 190 + Ch4 300，包含 base/trap/TF/SC/MC 全部题型；gate 覆盖全部题，不只 objective）`);
  push(`- 状态：${Object.entries(gateSummary.byStatus || {}).map(([k, v]) => `**${k} ${v}**`).join(" · ")}`);
  push(`- gateOk=${gateSummary.gateOk}；gateStatus=\`${gateSummary.gateStatus}\`；coverageComplete=${gateSummary.coverageComplete}`);
  if (gateSummary.requiredHypothesisCoverage) {
    const c = gateSummary.requiredHypothesisCoverage;
    push(`- required-hypothesis coverage：expected ${c.expectedTotal ?? "?"} / missing ${c.missingTotal ?? "?"} / invalidEvidence ${c.invalidEvidenceTotal ?? "?"}`);
  }
  push(`- auditGapItems=${gateSummary.auditGapItems ?? "?"}；semanticGapItems=${gateSummary.semanticGapItems ?? "?"}；failedItems=${gateSummary.failed ?? gateSummary.byStatus?.fail ?? 0}；errorItems=${gateSummary.errors ?? gateSummary.byStatus?.error ?? 0}`);
  const gateFails = gateRows.filter((r) => r.status === "fail");
  if (gateFails.length) {
    push("", `**Gate fail 项（model eval 前未修改题面；这些题仍按当前题面参加 model eval；其 audit fail 原因需在后续修复轮处理）**：`, "");
    for (const r of gateFails) {
      const defects = (r.defects || []).map((d) => `${d.severity}:${d.type}`).join("; ");
      push(`- \`${shortId(r.questionId)}\` — ${defects}`);
    }
  } else {
    push("", "无 gate fail 项。");
  }
  push("");
}

push("## 1. 总览（Model Eval）", "");
push("| 模型 | 题数 | 正确 | 错误 | 准确率 |", "|---|---:|---:|---:|---:|");
for (const [label, s] of [[dsKey, dsStat], [qwenKey, qwenStat]]) push(`| ${label} | ${s.total} | ${s.correct} | ${s.wrong + s.errors} | ${pct(s.correct, s.total - s.errors)} |`);
push("");

push("## 2. 分章节准确率", "");
push("| 章节 | 题数 | DS 正确 | DS 错误 | DS 准确率 | Qwen 正确 | Qwen 错误 | Qwen 准确率 |", "|---|---:|---:|---:|---:|---:|---:|---:|");
for (const c of chapters) {
  const dsC = stat(rowsFor(dsKey, (r) => chapterOf(r) === c));
  const qwC = stat(rowsFor(qwenKey, (r) => chapterOf(r) === c));
  push(`| ${chapterName(c)} | ${dsC.total} | ${dsC.correct} | ${dsC.wrong + dsC.errors} | ${pct(dsC.correct, dsC.total - dsC.errors)} | ${qwC.correct} | ${qwC.wrong + qwC.errors} | ${pct(qwC.correct, qwC.total - qwC.errors)} |`);
}
push("");

push("## 3. 按题型准确率", "");
push("| 题型 | 题数 | DS 正确 | DS 错误 | DS 准确率 | Qwen 正确 | Qwen 错误 | Qwen 准确率 |", "|---|---:|---:|---:|---:|---:|---:|---:|");
const kindLabels = { trueFalse: "True/False", singleChoice: "Single Choice", multiChoice: "Multi Choice" };
for (const kind of ["trueFalse", "singleChoice", "multiChoice"]) {
  const dsK = stat(rowsFor(dsKey, (r) => r.kind === kind));
  const qwK = stat(rowsFor(qwenKey, (r) => r.kind === kind));
  if (!dsK.total) continue;
  push(`| ${kindLabels[kind] || kind} | ${dsK.total} | ${dsK.correct} | ${dsK.wrong + dsK.errors} | ${pct(dsK.correct, dsK.total - dsK.errors)} | ${qwK.correct} | ${qwK.wrong + qwK.errors} | ${pct(qwK.correct, qwK.total - qwK.errors)} |`);
}
push("");

// both wrong overlap
const dsWrongSet = new Set(dsAll.filter(isWrong).map((r) => r.questionId));
const qwenWrongSet = new Set(qwenAll.filter(isWrong).map((r) => r.questionId));
const bothWrong = [...dsWrongSet].filter((id) => qwenWrongSet.has(id));
const onlyDsWrong = [...dsWrongSet].filter((id) => !qwenWrongSet.has(id));
const onlyQwenWrong = [...qwenWrongSet].filter((id) => !dsWrongSet.has(id));
push("## 4. DS 与 Qwen 错题重叠", "");
push(`- DS 错题：**${dsWrongSet.size}**；Qwen 错题：**${qwenWrongSet.size}**`);
push(`- 两者都错：**${bothWrong.length}**；仅 DS 错：**${onlyDsWrong.length}**；仅 Qwen 错：**${onlyQwenWrong.length}**`);
push(`- 两者都对的题：**${new Set(rows.map((r) => r.questionId)).size - dsWrongSet.size - qwenWrongSet.size + bothWrong.length}**`);
push("");

push("## 4b. MC 逐项 truth 与最终答案的一致性（确定性检查）", "");
push("确定性规则：`optionTruth` 中 truth=true 的字母集合必须严格等于最终 `answer`；不相等 → `reason_key_inconsistency`；模型没有给出完整 option_truth → `missing_option_truth`。", "");
push("| 模型 | MC 题数 | 有完整 option_truth | reason_key_inconsistency | missing_option_truth |", "|---|---:|---:|---:|---:|");
for (const m of [dsKey, qwenKey]) {
  const mc = rows.filter((r) => r.modelKey === m && r.kind === "multiChoice");
  push(`| ${m} | ${mc.length} | ${mc.filter((r) => r.optionTruth).length} | ${mc.filter((r) => r.consistencyError === "reason_key_inconsistency").length} | ${mc.filter((r) => r.consistencyError === "missing_option_truth").length} |`);
}
const flagged = rows.filter((r) => r.consistencyError);
if (flagged.length) {
  push("", "**一致性检查命中的条目**：", "");
  for (const r of flagged) {
    const truth = r.optionTruth ? Object.entries(r.optionTruth).map(([k, v]) => `${k}:${v.truth}`).join(", ") : "（无）";
    push(`- \`${shortId(r.questionId)}\` — ${r.modelKey} · ${r.consistencyError} · answer=\`${esc(ans(r.answerParsed))}\` · option_truth={${esc(truth)}} · verdict=${r.verdict}`);
  }
}
push("");

push("## 5. 分小节准确率（Ch3–4）", "");
push("| Section | 题数 | DS 正确/错误 | DS 准确率 | Qwen 正确/错误 | Qwen 准确率 |", "|---|---:|---:|---:|---:|---:|");
const sections = [...new Set(rows.map((r) => r.sectionKey))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
for (const sec of sections) {
  const dsS = stat(rowsFor(dsKey, (r) => r.sectionKey === sec));
  const qwS = stat(rowsFor(qwenKey, (r) => r.sectionKey === sec));
  push(`| ${sec} | ${dsS.total} | ${dsS.correct}/${dsS.wrong + dsS.errors} | ${pct(dsS.correct, dsS.total - dsS.errors)} | ${qwS.correct}/${qwS.wrong + qwS.errors} | ${pct(qwS.correct, qwS.total - qwS.errors)} |`);
}
push("");

push("## 6. Stage 1 — DeepSeek 错题审计（blind question/key audit + DS answer audit）", "");
const byFault = dsSummary.byFault || {};
push(`- DS 非正确回答：**${dsSummary.totalNonCorrect ?? ds.length}**；已分析：**${dsSummary.analyzed ?? ds.length}**`);
push(`- 归因：model **${byFault.model ?? 0}** · question **${byFault.question ?? 0}** · both **${byFault.both ?? 0}** · unclassified **${byFault.unclassified ?? 0}**`);
push(`- stale=${dsSummary.staleCount ?? 0}；auditIncomplete=${dsSummary.auditIncompleteCount ?? 0}；needsManualReview=${Array.isArray(dsSummary.needsManualReview) ? dsSummary.needsManualReview.length : (dsSummary.needsManualReview ?? 0)}；audit conflicts（已仲裁/待看）=${dsSummary.conflictCount ?? 0}`);
push(`- DS clean gate：${((byFault.question || 0) + (byFault.both || 0) + (byFault.unclassified || 0) === 0 && !(dsSummary.staleCount) && !(dsSummary.auditIncompleteCount)) ? "**通过**（所有 DS 错题最终归因 model）" : "**未通过**，见 problems / question IDs"}`);
if ((dsSummary.questionIds || []).length) push(`- question defect IDs：${dsSummary.questionIds.map((x) => `\`${shortId(x)}\``).join("、")}`);
if ((dsSummary.staleQuestionIds || []).length) push(`- stale IDs：${dsSummary.staleQuestionIds.map((x) => `\`${shortId(x)}\``).join("、")}`);
const dsFaultCounts = chapters.map((c) => {
  const a = ds.filter((r) => chapterOf(r) === c);
  const cnt = {}; for (const r of a) cnt[r.fault || "?"] = (cnt[r.fault || "?"] || 0) + 1;
  return `${chapterName(c)}: ${Object.entries(cnt).map(([k, v]) => `${k} ${v}`).join(" / ") || "—"}`;
});
push(`- 分章归因：${dsFaultCounts.join("；")}`);
const dsErrorCats = {};
for (const r of ds) {
  const errs = (r.answer_audit && r.answer_audit.model_errors) || [];
  for (const e of errs) { const m = String(e).match(/^\s*([a-zA-Z_]+)\s*:/); const k = m ? m[1] : "other"; dsErrorCats[k] = (dsErrorCats[k] || 0) + 1; }
}
const topCats = Object.entries(dsErrorCats).sort((a, b) => b[1] - a[1]);
push(`- DS 错误类型（\`answer_audit.model_errors\` 前缀计数，可多标签）：${topCats.length ? topCats.map(([k, v]) => `\`${k}\`×${v}`).join("、") : "—"}`);
function faultCategory(a) {
  const errs = (a && a.answer_audit && Array.isArray(a.answer_audit.model_errors)) ? a.answer_audit.model_errors : [];
  if (errs.some((e) => /^wrong_final_answer/.test(e))) return "posthoc_reason_final_contradiction";
  if (errs.some((e) => /^(missing_true_option|extra_option)/.test(e))) return "option_set_incomplete_or_overcomplete";
  if (errs.some((e) => /^(wrong_component|wrong_option|selected_false_option)/.test(e))) return "option_label_or_component_mapping_error";
  if (errs.some((e) => /^(wrong_sign|wrong_formula|wrong_derivation|conceptual_error|wrong_claim)/.test(e))) return "derivation_or_knowledge_error";
  return "other";
}
const catCounts = {};
for (const r of dsAll.filter(isWrong)) { const a = dsById.get(r.questionId); const c = faultCategory(a); catCounts[c] = (catCounts[c] || 0) + 1; }
push(`- DS 错题按建议的故障类别（由审计 \`model_errors\` 确定性归类）：${Object.entries(catCounts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `\`${k}\`×${v}`).join("、") || "—"}`);
push("");

push("## 7. Stage 2 — Qwen4 错题确认（DS independent confirmation）", "");
push(`- Qwen 错题：**${qwenSummary.totalQwenWrong ?? qwen.length}**；Qwen error：**${qwenSummary.qwenErrorCount ?? 0}**`);
push(`- 确认 LLM error：**${qwenSummary.confirmedLlmErrors ?? "?"}**；复用 DS clean audit：**${qwenSummary.reusedFromDsCleanAudit ?? "?"}**；独立复核：**${qwenSummary.independentlyReviewed ?? "?"}**`);
push(`- 未确认（返回 DS 循环）：**${qwenSummary.unconfirmed ?? "?"}**；allLlmErrors=**${qwenSummary.allLlmErrors}**`);
if (Array.isArray(qwenSummary.unresolvedIds) && qwenSummary.unresolvedIds.length) push(`- unresolved IDs：${qwenSummary.unresolvedIds.map((x) => `\`${shortId(x)}\``).join("、")}`);
const qbas = {}; for (const r of qwen) qbas[r.basis || "?"] = (qbas[r.basis || "?"] || 0) + 1;
push(`- 分章确认：${chapters.map((c) => { const a = qwen.filter((r) => chapterOf(r) === c); return `${chapterName(c)} ${a.filter((r) => r.llm_error_confirmed).length}/${a.length}`; }).join("；")}；basis：${Object.entries(qbas).map(([k, v]) => `${k} ${v}`).join(" / ") || "—"}`);
push("");

push("## 8. 错题明细（DS）", "");
for (const c of chapters) {
  const wrongs = dsAll.filter((r) => chapterOf(r) === c && (isWrong(r) || isError(r)));
  push(`### ${chapterName(c)} — DS 错题 ${wrongs.length} 道`, "");
  if (!wrongs.length) { push("无。", ""); continue; }
  push("| 题目 | 题型 | DS 答案 | 正确 key | 归因/审计 | 错误摘要 |", "|---|---|---|---|---|---|");
  for (const r of wrongs) {
    const a = dsById.get(r.questionId);
    const fault = a ? `${a.fault || "?"}${a.subtype ? `/${a.subtype}` : ""}` : (isError(r) ? "error" : "?");
    const errs = a && a.answer_audit && Array.isArray(a.answer_audit.model_errors) ? a.answer_audit.model_errors.join("; ") : (r.wrongReason || "");
    push(`| \`${shortId(r.questionId)}\` | ${r.kind} | ${esc(ans(r.answerParsed ?? r.modelAnswer))} | ${esc(ans(r.expectedKey))} | ${esc(fault)} | ${clip(errs || a?.why || r.wrongReason || "", 260)} |`);
  }
  push("");
}

push("## 9. 错题明细（Qwen4）", "");
for (const c of chapters) {
  const wrongs = qwenAll.filter((r) => chapterOf(r) === c && (isWrong(r) || isError(r)));
  push(`### ${chapterName(c)} — Qwen4 错题 ${wrongs.length} 道`, "");
  if (!wrongs.length) { push("无。", ""); continue; }
  push("| 题目 | 题型 | Qwen 答案 | 正确 key | 确认/依据 | 原因摘要 |", "|---|---|---|---|---|---|");
  for (const r of wrongs) {
    const a = qwenById.get(r.questionId);
    const basis = a ? `${a.llm_error_confirmed === false ? "NOT CONFIRMED" : "LLM error"}${a.basis ? `/${a.basis}` : ""}${a.issue_type ? ` (${a.issue_type})` : ""}` : (isError(r) ? "error" : "?");
    const reason = a?.reason || a?.suggested_fix || r.wrongReason || "";
    push(`| \`${shortId(r.questionId)}\` | ${r.kind} | ${esc(ans(r.answerParsed ?? r.modelAnswer))} | ${esc(ans(r.expectedKey))} | ${esc(basis)} | ${clip(reason, 260)} |`);
  }
  push("");
}

push("## 10. 说明", "");
push("- DS 错题的 `fault` 由 `ds-error-analysis` 的 blind question/key audit、独立 answer audit、arbitration 决定；`model` 表示题面与 key 经审计成立、错在模型。");
push("- Qwen 错题由 DeepSeek 独立复核；`reusedFromDsCleanAudit` 表示该题已在 DS clean audit 中被判 item valid + key correct。");
push("- 该报告是 Ch3–4 的独立分析，不修改题目/key；若 gate fail 项在 §0 列出，应在后续修复轮处理并复评。");
push("");

fs.mkdirSync(path.dirname(REPORT), { recursive: true });
fs.writeFileSync(REPORT, out.join("\n"), "utf8");
console.log(`wrote ${REPORT} (${out.length} lines)`);

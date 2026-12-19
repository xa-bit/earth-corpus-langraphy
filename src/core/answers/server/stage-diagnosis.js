"use strict";

/**
 * 四阶段归因诊断（Stage Blame Diagnosis）：
 * 当最终答案出现科学性问题时，基于已持久化的 answer_pipeline（Stage 1/2/3 实际输出）
 * 判定失守环节，区分四种假设：
 *   H1 Stage 1 没有提取出原文中的相关/矛盾信息；
 *   H2 Stage 2 没有识别科学问题；
 *   H3 Stage 2 已识别，但 Stage 3 忽略了它；
 *   H4 Stage 3 的生成过程自行添加了不受支持的机制。
 *
 * 诊断方法（确定性规则，无额外 LLM 调用）：
 *   S1 覆盖  —— focus 词表在 Stage 1 命题中的命中情况（0 命中 → H1）
 *   S2 识别  —— hard_error_corrections / question_premise_issues / unresolved_issues /
 *               CORRECTED_HARD_ERROR 增强 是否触及焦点词表（S1 有命中而 S2 无 → H2）
 *   S3 纳入  —— S2 已识别问题的文本内容词在最终答案中的回显率（<0.5 → H3）
 *   S3 新增  —— 答案中出现而 S1∪S2∪question 中不存在的内容词（启发式提示 → H4）
 *
 * focus 词表来自人工评审（每个已知问题类给一组焦点概念，如 Q190:
 * ["nitrate","ammonium","alkalinity"]；Q206: ["denitrification","remineralization","ammonium"]）。
 * 无 focus 词表时仅做结构完整性与 S1→S2 保留链检查，不做归因。
 */

const { latexDelimitersToMarkdown } = require("./util");
const STOPWORDS = new Set([
  "the", "and", "with", "from", "that", "this", "into", "which", "when", "than", "have", "has", "been",
  "also", "its", "their", "between", "because", "however", "therefore", "thus", "such", "these", "those",
  "then", "they", "them", "were", "will", "would", "can", "could", "may", "might", "must", "should",
  "more", "most", "other", "only", "same", "some", "each", "both", "all", "any", "not", "but", "for",
  "are", "was", "were", "his", "her", "its", "our", "your", "one", "two", "three", "per", "via", "use",
  "used", "using", "while", "where", "within", "without", "based", "given", "since", "about", "above",
  "below", "over", "under", "after", "before", "during", "through", "being", "does", "done", "each",
]);

/** 用比正文最长反引号串更长的围栏包裹（与 report.js 同策略） */
function fenced(text) {
  const s2 = String(text == null ? "" : text);
  const longest = (s2.match(/`+/g) || []).reduce((max, run) => Math.max(max, run.length), 0);
  const fence = "`".repeat(Math.max(3, longest + 1));
  return [fence + "text", s2.replace(/\s+$/, ""), fence].join("\n");
}

function contentWords(text) {
  return String(text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w) && !/^\d+$/.test(w));
}

function focusHits(haystackText, focusTerms) {
  const hay = String(haystackText || "").toLowerCase();
  return (focusTerms || []).filter((t) => hay.includes(String(t).toLowerCase()));
}

/** Stage 2 中承载“已识别问题”的字段合集文本 */
function s2IssueText(stage2) {
  if (!stage2 || typeof stage2 !== "object") return "";
  const parts = [];
  for (const c of stage2.hard_error_corrections || []) {
    parts.push(c && (c.original_claim + " " + c.corrected_claim + " " + c.justification));
  }
  for (const p of stage2.question_premise_issues || []) {
    parts.push(p && (p.premise + " " + p.issue + " " + p.scientifically_valid_interpretation));
  }
  for (const u of stage2.unresolved_issues || []) {
    parts.push(u && (u.description + " " + u.reason));
  }
  for (const e of stage2.scientific_enhancements || []) {
    if (e && e.origin === "CORRECTED_HARD_ERROR") parts.push(e.claim + " " + (e.scientific_role || ""));
  }
  return parts.filter(Boolean).join(" ");
}

/** S2 问题内容词（用于 S3 回显率） */
function s2IssueWords(stage2) {
  return [...new Set(contentWords(s2IssueText(stage2)))];
}

/** S2 已识别问题原文记录（逐条，供诊断报告展示） */
function buildS2IssueRecords(stage2) {
  if (!stage2 || typeof stage2 !== "object") return [];
  const records = [];
  for (const c of stage2.hard_error_corrections || []) {
    if (!c) continue;
    records.push({ kind: "hard_error_correction", text: latexDelimitersToMarkdown(`原命题: ${c.original_claim || ""} → 修正: ${c.corrected_claim || ""}（依据: ${c.justification || ""}）`) });
  }
  for (const p of stage2.question_premise_issues || []) {
    if (!p) continue;
    records.push({ kind: "question_premise_issue", text: latexDelimitersToMarkdown(`前提: ${p.premise || ""}｜问题: ${p.issue || ""}｜有效解释: ${p.scientifically_valid_interpretation || ""}`) });
  }
  for (const u of stage2.unresolved_issues || []) {
    if (!u) continue;
    records.push({ kind: "unresolved", text: `${u.description || ""}（原因: ${u.reason || ""}）` });
  }
  for (const e of stage2.scientific_enhancements || []) {
    if (e && e.origin === "CORRECTED_HARD_ERROR") records.push({ kind: "corrected_enhancement", text: e.claim || "" });
  }
  for (const c of stage2.source_science_conflicts || []) {
    if (!c) continue;
    records.push({ kind: "source_science_conflict", text: latexDelimitersToMarkdown(`${c.conflict_type || ""}: ${(c.original_source_claims || []).join(" vs ")}｜评估: ${c.scientific_assessment || ""}｜状态: ${c.resolution_status || ""}`) });
  }
  return records;
}

/**
 * 对单行 QA 做阶段归因诊断。
 * @param {Object} row  -qa.jsonl 行（须含 answer_pipeline；旧记录可缺）
 * @param {string[]} [focusTerms] 人工评审给出的焦点词表
 * @returns {Object} 诊断结果（含 verdict 归因结论）
 */
function diagnoseRow(row, focusTerms = []) {
  const ap = row && row.answer_pipeline;
  const id = (row && row.id) || "";
  if (!ap) {
    return { id, present: { s1: false, s2: false, s3: false, s4: false }, verdict: "旧记录：未用四阶段管线生成，无阶段输出可诊断", focusTerms };
  }
  const st = (k) => ap[k] || null;
  const present = {
    s1: !!(ap.stage_1 && ap.stage_1.output),
    s2: !!(ap.stage_2 && ap.stage_2.output),
    s3: !!(ap.stage_3 && ap.stage_3.output),
    s4: !!(ap.stage_4 && ap.stage_4.output),
  };
  const statuses = {
    s1: (ap.stage_1 || {}).status || null,
    s2: (ap.stage_2 || {}).status || null,
    s3: (ap.stage_3 || {}).status || null,
    s4: (ap.stage_4 || {}).status || null,
  };
  const result = {
    id,
    present,
    statuses,
    focusTerms,
    verdict: "",
    // Stage 3 实际输出与对照材料（供报告内直接检查 H3/H4 判定是否成立）
    stage3Draft: present.s3 ? String(ap.stage_3.output || "") : "",
    finalAnswer: String(row.answer || ""),
    s2IssueRecords: present.s2 ? buildS2IssueRecords(ap.stage_2.output) : [],
  };

  if (!focusTerms.length) {
    result.s1 = { propositions: present.s1 ? ((ap.stage_1.output.source_information || []).length) : 0 };
    result.s2 = { preserved: present.s2 ? ((ap.stage_2.output.preserved_source_information || []).length) : 0 };
    result.verdict = "结构检查通过（未提供 focus 词表，不做归因）";
    return result;
  }

  // S1 覆盖
  const s1Out = ap.stage_1.output;
  const s1Claims = (s1Out.source_information || []).map((e) => e && e.claim).join(" ");
  const s1Hits = focusHits(s1Claims, focusTerms);
  const s1Flagged = (s1Out.potential_mathematical_or_logical_issues || []).length;
  result.s1 = {
    propositions: (s1Out.source_information || []).length,
    focusHits: s1Hits,
    focusMiss: focusTerms.filter((t) => !s1Hits.includes(t)),
    flaggedIssues: s1Flagged,
    sourceLimitations: (s1Out.source_limitations || []).length,
  };

  // S2 识别
  const s2Out = ap.stage_2.output;
  const s2PreservedIds = new Set((s2Out.preserved_source_information || []).map((p) => p && p.source_information_id).filter(Boolean));
  const s1Ids = new Set((s1Out.source_information || []).map((e) => e && e.id).filter(Boolean));
  const droppedS1 = [...s1Ids].filter((id) => !s2PreservedIds.has(id));
  const s2IssueWordsList = s2IssueWords(s2Out);
  const s2Hits = focusHits(s2IssueText(s2Out), focusTerms);
  const corrections = (s2Out.hard_error_corrections || []).length;
  const premiseIssues = (s2Out.question_premise_issues || []).length;
  const unresolved = (s2Out.unresolved_issues || []).length;
  const hardErrorEnhancements = (s2Out.scientific_enhancements || []).filter((e) => e && e.origin === "CORRECTED_HARD_ERROR").length;
  result.s2 = {
    preserved: s2PreservedIds.size,
    droppedS1Ids: droppedS1,
    enhancements: (s2Out.scientific_enhancements || []).length,
    corrections,
    premiseIssues,
    unresolved,
    hardErrorEnhancements,
    focusHits: s2Hits,
    identified: corrections + premiseIssues > 0 ? "identified" : unresolved > 0 || hardErrorEnhancements > 0 ? "flagged_unresolved" : "none",
  };

  // S3 纳入与新增
  const answer = String(row.answer || "");
  const issueWords = s2IssueWordsList;
  const echoed = issueWords.filter((w) => answer.toLowerCase().includes(w));
  const echoScore = issueWords.length ? Number((echoed.length / issueWords.length).toFixed(2)) : null;
  const s1s2Text = JSON.stringify([s1Out, s2Out]) + " " + String(row.question || "");
  const knownWords = new Set(contentWords(s1s2Text));
  const answerWords = [...new Set(contentWords(answer))];
  const answerOnly = answerWords.filter((w) => !knownWords.has(w));
  result.s3 = {
    answerChars: answer.length,
    issueWords: issueWords.length,
    echoed,
    echoScore,
    incorporated: echoScore != null && echoScore >= 0.5,
    answerOnlyTerms: answerOnly.slice(0, 12),
    answerOnlyCount: answerOnly.length,
  };

  // 归因（按假设顺序）
  if (!present.s1 || statuses.s1 !== "completed") result.verdict = "Stage 1 未完成，无输出可诊断（H1 无法排除）";
  else if (present.s2 && statuses.s2 === "skipped") result.verdict = "Stage 2 被跳过（上游失败），链路中断";
  else if (s1Hits.length === 0) result.verdict = "H1 成立：Stage 1 未提取出与焦点问题相关的内容";
  else if (droppedS1.length && droppedS1.length === s1Ids.size) result.verdict = "H2 成立：Stage 2 丢弃了 Stage 1 的全部源命题";
  else if (result.s2.identified === "none") result.verdict = "H2 候选：Stage 2 无问题识别记录——若该题确实存在科学问题则为 Stage 2 未识别；若源本身无科学错误则属正常";
  else if (echoScore != null && echoScore < 0.5) result.verdict = "H3 成立：Stage 2 已识别问题，但 Stage 3 回显率过低（疑似忽略了它）";
  else if (answerOnly.length > answerWords.length * 0.5 && answerOnly.length > 20) {
    result.verdict = "H4 疑似：Stage 3 答案中大量内容词无 Stage 1/2 出处（自行添加不受支持机制，启发式）";
  } else {
    result.verdict = "通过：S1 提取、S2 识别、S3 纳入链路完整（未检出明确失守环节）";
  }
  return result;
}

/** 渲染诊断报告 Markdown */
function renderDiagnosisMd(diagnoses, { stem = "", qaPath = "", focusNote = "" } = {}) {
  const lines = [];
  lines.push(`# 阶段归因诊断 / Stage Blame Diagnosis — ${stem}`, "");
  lines.push(`- 诊断对象 / target: ${qaPath}`);
  lines.push(`- 方法 / method: 基于已持久化的 answer_pipeline（Stage 1/2/3 实际输出）做确定性规则归因；区分 H1(S1 未提取) / H2(S2 未识别) / H3(S3 忽略) / H4(S3 自行添加，启发式)。`);
  if (focusNote) lines.push(`- 焦点词表 / focus terms: ${focusNote}`);
  lines.push(`- 诊断条数 / rows: ${diagnoses.length}`, "");
  for (const d of diagnoses) {
    lines.push(`## ${d.id}`, "");
    lines.push(`**归因结论 / verdict**: ${d.verdict}`, "");
    if (d.focusTerms && d.focusTerms.length) {
      lines.push(`- 焦点词表: ${d.focusTerms.join("、")}`);
    }
    if (d.s1) {
      lines.push(`- S1: 命题 ${d.s1.propositions} 条；焦点命中 ${JSON.stringify(d.s1.focusHits || [])}；潜在问题标记 ${d.s1.flaggedIssues}；来源局限 ${d.s1.sourceLimitations}`);
    }
    if (d.s2) {
      lines.push(`- S2: 保留 ${d.s2.preserved}/${d.s2.preserved + (d.s2.droppedS1Ids || []).length} 条源命题；增强 ${d.s2.enhancements}；修正 ${d.s2.corrections}；前提问题 ${d.s2.premiseIssues}；未解 ${d.s2.unresolved}；焦点命中 ${JSON.stringify(d.s2.focusHits || [])}（识别状态: ${d.s2.identified}）`);
      if (d.s2.droppedS1Ids && d.s2.droppedS1Ids.length) lines.push(`  - ⚠ S2 丢弃的 S1 命题 id: ${d.s2.droppedS1Ids.join(", ")}`);
    }
    if (d.s3) {
      lines.push(`- S3: 答案 ${d.s3.answerChars} 字符；S2 问题内容词回显 ${d.s3.echoed.length}/${d.s3.issueWords}（${(d.s3.echoScore ?? 0) * 100}%）→ ${d.s3.incorporated ? "已纳入" : "纳入不足"}`);
      if (d.s3.answerOnlyTerms.length) lines.push(`  - 仅出现在答案中的内容词（启发式，H4 参考）: ${d.s3.answerOnlyTerms.join("、")}`);
    }
    lines.push(`- 原始阶段输出: -qa.jsonl 同 id 行的 answer_pipeline.stage_1/2/3.output`, "");
    // Stage 3 日志原文（草稿 / 终稿 / S2 已识别问题），供直接检查判定是否成立
    lines.push(`### Stage 3 诊断材料 / Stage 3 review materials`, "");
    if (d.s2IssueRecords && d.s2IssueRecords.length) {
      lines.push(`**S2 已识别问题 / issues identified by Stage 2**`, "");
      for (const rec of d.s2IssueRecords) lines.push(`- [${rec.kind}] ${rec.text}`);
      lines.push("");
    } else {
      lines.push(`**S2 已识别问题 / issues identified by Stage 2**: 无记录`, "");
    }
    lines.push(`**Stage 3 草稿 / draft（answer_pipeline.stage_3.output）**`, "");
    lines.push(latexDelimitersToMarkdown(d.stage3Draft) || "（无草稿 / no draft）", "");
    lines.push(`**Stage 4 终稿 / final answer（canonical answer）**`, "");
    lines.push(latexDelimitersToMarkdown(d.finalAnswer) || "（无答案 / no answer）", "");
  }
  return lines.join("\n") + "\n";
}

module.exports = { diagnoseRow, renderDiagnosisMd, diagnoseRowS2Issues: buildS2IssueRecords, s2IssueWords, contentWords };

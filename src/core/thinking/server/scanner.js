"use strict";

// QA-R 扫描与读取：Q-A 产物 -qa.jsonl → 家族布局回推 -q.jsonl（chunkContent）→ 处理与评审。

const fs = require("fs");
const path = require("path");

const QA_SUFFIX = "-qa.jsonl";

/** 读取 jsonl 为行数组（容忍空行与坏行，坏行跳过并计数） */
function readJsonl(file) {
  const rows = [];
  let bad = 0;
  for (const line of String(fs.readFileSync(file, "utf8")).split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    try {
      rows.push(JSON.parse(t));
    } catch {
      bad++;
    }
  }
  rows.badLines = bad;
  return rows;
}

/**
 * 家族布局回推问题文件（chunkContent 来源）：显式 qFile 优先；否则按候选布局探测：
 *   <qaDir>/../<stem>-q/<stem>-q.jsonl → <qaDir>/<stem>-q/<stem>-q.jsonl →
 *   <qaDir>/<stem>-q.jsonl → <qaDir>/../<stem>-q.jsonl
 * 最后一种覆盖"输出目录=问题目录"导致 -qa 落在 -q 里面的布局。
 * 返回 { path, rows }（找不到时 path 为 null）。
 */
function findQFile(qaPath, qFile) {
  let p = qFile && String(qFile).trim();
  const base = path.basename(qaPath);
  if (!p && base.endsWith(QA_SUFFIX)) {
    const stem = base.slice(0, -QA_SUFFIX.length);
    const qaDir = path.dirname(qaPath);
    const candidates = [
      path.join(path.dirname(qaDir), stem + "-q", stem + "-q.jsonl"),
      path.join(qaDir, stem + "-q", stem + "-q.jsonl"),
      path.join(qaDir, stem + "-q.jsonl"),
      path.join(path.dirname(qaDir), stem + "-q.jsonl"),
    ];
    p = candidates.find((c) => fs.existsSync(c)) || "";
  }
  if (!p || !fs.existsSync(p)) return { path: null, rows: [] };
  return { path: p, rows: readJsonl(p).filter((r) => r && r.id) };
}

/** Q-A 产物行 → QA-R 工作行（保留溯源字段；三阶段产物初始化为空） */
function toWorkRow(qaRow, chunkContent) {
  return {
    id: qaRow.id || "",
    question: qaRow.question || "",
    answer: qaRow.answer || "",
    label: qaRow.label || "",
    gaPair: qaRow.gaPair || "",
    track: qaRow.track || "",
    chunkIndex: Number.isInteger(qaRow.chunkIndex) ? qaRow.chunkIndex : null,
    chunkName: qaRow.chunkName || "",
    answerModel: qaRow.model || "",
    // 三阶段 thinking 产物（计划 → 草稿 → 校验 → 最终 thinking；全量保留，人工对照评审）
    thinkingPlan: qaRow.thinkingPlan || null,
    thinkingDraft: qaRow.thinkingDraft || "",
    thinkingValidation: qaRow.thinkingValidation || null,
    thinking: qaRow.thinking || "",
    // 历史字段（旧双候选流水线产物；续跑合并时透传保留）
    reasoningA: qaRow.reasoningA || "",
    reasoningACorrected: qaRow.reasoningACorrected || "",
    reasoningB: qaRow.reasoningB || "",
    reasoningBCorrected: qaRow.reasoningBCorrected || "",
    reviewA: qaRow.reviewA || null,
    reviewB: qaRow.reviewB || null,
    chosen: typeof qaRow.chosen === "string" ? qaRow.chosen : "", // 人工选留："A" | "B" | ""（未定）
    notes: qaRow.notes || "", // 人工评审备注
    _chunk: String(chunkContent || "").trim(),
    _answerPipeline: qaRow.answer_pipeline && typeof qaRow.answer_pipeline === "object" ? qaRow.answer_pipeline : null, // 上游 Q-A-Factual 各 stage 输出（Stage 1 stage_outputs 来源；落盘前剥离）
    _selfCheck: qaRow.selfCheck || null, // 上游格式自查结果（Stage 1 stage_outputs 来源；落盘前剥离）
  };
}

module.exports = { readJsonl, findQFile, toWorkRow, QA_SUFFIX };

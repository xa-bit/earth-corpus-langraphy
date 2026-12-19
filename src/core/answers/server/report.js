"use strict";

/**
 * 简单实验报告（q-a-factual）：每次运行后写一份 `<stem>-qa-report.md`。
 *
 * 报告只包含：
 *   - 每个 chunk 的正文（来自 -q.jsonl 的 chunkContent）
 *   - 该 chunk 下生成的 QA（问题 + 答案，来自 -qa.jsonl）
 *
 * 不包含候选答案、评审/诊断、引用清单、token 等细节——那些留在 -qa.jsonl、
 * -qa-meta.json 与 -qa-compare.jsonl 中。文件固定命名、每次运行覆盖，便于直接查看
 * 最近一次结果；历史结果可用 scripts/rebuild-report.js 重建。
 *
 * 报告按答案行的 chunkIndex（缺失时回退 chunkName）分组；同一 chunk 的问题答案
 * 保持 -qa.jsonl 中的顺序。chunk 正文优先取该 QA 对应问题行，其次按 chunkIndex /
 * chunkName 从 -q.jsonl 反查。
 */

const fs = require("fs");
const path = require("path");

const { readQJsonl, readQaJsonl, findQPathForAnswers } = require("./scanner");
const { nowIso, latexDelimitersToMarkdown } = require("./util");

const REPORT_SUFFIX = "-qa-report.md";
const LIST_SUFFIX = "-qa-list.md";

/** 报告文件路径：与 -qa.jsonl 同目录 */
function reportPathFor(outDir, stem) {
  return path.join(outDir, stem + REPORT_SUFFIX);
}

/** QA 清单文件路径：与 -qa.jsonl 同目录 */
function listPathFor(outDir, stem) {
  return path.join(outDir, stem + LIST_SUFFIX);
}

/** 用比正文最长反引号串更长的围栏包裹，避免块内容里的代码围栏截断报告 */
function fenced(text) {
  const s = String(text == null ? "" : text);
  const longest = (s.match(/`+/g) || []).reduce((max, run) => Math.max(max, run.length), 0);
  const fence = "`".repeat(Math.max(3, longest + 1));
  return [fence + "text", s.replace(/\s+$/, ""), fence].join("\n");
}

function chunkKeyOf(row) {
  if (row && Number.isInteger(row.chunkIndex)) return "i:" + row.chunkIndex;
  const name = String((row && row.chunkName) || "").trim();
  if (name) return "n:" + name;
  return "id:" + String((row && row.id) || "");
}

/** 按 chunk 归组答案（纯函数，便于自测）：返回 [{chunkIndex, chunkName, chunkContent, qas}] */
function groupByChunk(questions, answers) {
  const qById = new Map();
  const contentByIndex = new Map();
  const contentByName = new Map();
  for (const q of questions) {
    if (!q) continue;
    if (q.id != null) qById.set(String(q.id), q);
    const content = String(q.chunkContent || "");
    if (Number.isInteger(q.chunkIndex) && content.trim() && !contentByIndex.has(q.chunkIndex)) {
      contentByIndex.set(q.chunkIndex, content);
    }
    const name = String(q.chunkName || "").trim();
    if (name && content.trim() && !contentByName.has(name)) contentByName.set(name, content);
  }

  const groups = new Map();
  const order = [];
  for (const a of answers) {
    if (!a) continue;
    const q = qById.get(String(a.id)) || null;
    const chunkIndex = Number.isInteger(a.chunkIndex)
      ? a.chunkIndex
      : q && Number.isInteger(q.chunkIndex)
        ? q.chunkIndex
        : null;
    const chunkName = String(a.chunkName || (q && q.chunkName) || "").trim();
    const key = chunkKeyOf({ id: a.id, chunkIndex, chunkName });

    let group = groups.get(key);
    if (!group) {
      const chunkContent =
        (q && String(q.chunkContent || "")) ||
        (chunkIndex != null ? contentByIndex.get(chunkIndex) : "") ||
        (chunkName ? contentByName.get(chunkName) : "") ||
        "";
      group = { chunkIndex, chunkName, chunkContent, qas: [] };
      groups.set(key, group);
      order.push(group);
    }
    if (!group.chunkContent && q && q.chunkContent) group.chunkContent = String(q.chunkContent);

    group.qas.push({
      id: a.id || "",
      question: a.question || "",
      answer: a.answer || "",
      format: a.selfCheck || null, // 格式自查结果（selfcorrect 写入；未自查为 null）
    });
  }

  // 全部有数字 chunkIndex 时按 chunk 顺序排列；否则保持答案出现顺序（混合布局）
  if (order.length && order.every((g) => Number.isInteger(g.chunkIndex))) {
    order.sort((x, y) => x.chunkIndex - y.chunkIndex);
  }
  return order;
}

/**
 * 组装报告数据。
 * @param {Object} p
 * @param {string} p.stem
 * @param {string} p.qPath   -q.jsonl（可为空：chunk 正文将缺失）
 * @param {string} p.qaPath  -qa.jsonl
 * @param {Object} [p.meta]  -qa-meta.json 内容（取运行时间/模型/partial）
 */
function buildQaReport({ stem, qPath = "", qaPath, meta = null }) {
  const questions = qPath && fs.existsSync(qPath) ? readQJsonl(qPath) : [];
  const answers = readQaJsonl(qaPath);
  if (!answers.length) throw new Error("没有可写入报告的 QA 行: " + qaPath);
  const chunks = groupByChunk(questions, answers);

  const firstAnswer = answers[0] || {};
  const answerModel =
    (meta && meta.models && (meta.models.answer || meta.models.primary)) || firstAnswer.model || "—";
  const createdAt = (meta && meta.createdAt) || nowIso();

  return {
    stem,
    qPath: qPath || "",
    qaPath,
    createdAt,
    reportCreatedAt: nowIso(),
    model: answerModel,
    partial: !!(meta && meta.partial),
    questionCount: questions.length,
    qaCount: answers.length,
    chunks,
  };
}

/** 渲染 Markdown：标题 + 极简元信息 + 每个 chunk / QA */
function renderQaReport(r) {
  const lines = [];
  const localCreated = new Date(r.createdAt).toLocaleString("zh-CN", { hour12: false, timeZoneName: "short" });
  lines.push(`# 简单实验报告 / Simple QA Report — ${r.stem}`, "");
  lines.push(`- 运行时间 / run created: ${r.createdAt}（UTC）· 本地 / local: ${localCreated}`);
  lines.push(`- 报告生成 / report created: ${r.reportCreatedAt}`);
  lines.push(`- 输入 / input: ${r.qPath || "—"}`);
  lines.push(`- QA 文件 / qa: ${r.qaPath}`);
  lines.push(`- 模型 / answer model: ${r.model || "—"}`);
  lines.push(`- 规模 / scale: ${r.chunks.length} 个 chunk · ${r.qaCount} 条 QA（问题文件 ${r.questionCount} 条${r.partial ? " · 部分完成 partial" : ""}）`);
  lines.push("");

  r.chunks.forEach((c, i) => {
    const index = Number.isInteger(c.chunkIndex) ? c.chunkIndex : i + 1;
    const name = c.chunkName || "（未命名 / unnamed）";
    lines.push(`## Chunk ${index} · ${name}（${c.qas.length} QA）`, "");
    lines.push(fenced(c.chunkContent || "（无块内容 / no chunk content）"), "");
    for (const qa of c.qas) {
      const title = qa.id ? qa.id : `QA ${i + 1}`;
      lines.push(`### ${title}`, "");
      lines.push("**Question**", "", latexDelimitersToMarkdown(String(qa.question || "—").trim()), "");
      lines.push("**Answer**", "", latexDelimitersToMarkdown(String(qa.answer || "—").trim()), "");
    }
  });

  return lines.join("\n").replace(/\n+$/, "") + "\n";
}

/**
 * 生成并写入简单实验报告（固定文件名，覆盖旧报告）。
 * @returns {{ path: string, report: Object, markdown: string }}
 */
function writeQaReport({ stem, qPath = "", qaPath, outDir, meta = null }) {
  const report = buildQaReport({ stem, qPath, qaPath, meta });
  const markdown = renderQaReport(report);
  const target = reportPathFor(outDir, stem);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(target, markdown, "utf8");
  return { path: target, report, markdown };
}

/**
 * 由 -qa.jsonl 反查 -q.jsonl：优先读同目录 -qa-meta.json 的 qPath，其次按家族布局尝试，
 * 多候选时取与答案 id 重合最多者。找不到返回 ""（此时报告仍可生成，只是 chunk 正文为空）。
 */
function resolveQPathForQa(qaPath, stem) {
  let answerIds = [];
  try {
    answerIds = readQaJsonl(qaPath).map((a) => a.id).filter(Boolean);
  } catch {
    /* 读取失败时退回普通布局匹配 */
  }
  return findQPathForAnswers(qaPath, stem, answerIds).qPath;
}

// ---------------------------------------------------------------------------
// QA 清单（<stem>-qa-list.md）：每个 QA 的问题、答案、所属 chunk、格式自查判断。
// 不含 chunk 正文（那些在 -qa-report.md / -qa.jsonl）。
// ---------------------------------------------------------------------------

/** 单行格式判断：{level: pass|fail|unchecked, label: 展示文本} */
function formatVerdict(selfCheck) {
  if (!selfCheck || typeof selfCheck !== "object") {
    return { level: "unchecked", label: "— 未检查 / unchecked" };
  }
  if (selfCheck.ok === true) {
    return { level: "pass", label: selfCheck.status === "corrected" ? "✔ 重跑后通过 / corrected" : "✔ 通过 / pass" };
  }
  const status = String(selfCheck.status || "failed");
  const statusZh = {
    question_issue: "问题自身格式问题 / question-only issue",
    still_failed: "重跑后仍未通过 / still failed",
    generation_failed: "重跑失败 / regeneration failed",
    missing_source: "缺问题行 / missing question row",
    stopped: "已中止 / stopped",
  }[status];
  const types = [...new Set((selfCheck.issues || []).map((i) => i && i.type).filter(Boolean))];
  let detail = `${status}${statusZh ? `（${statusZh}）` : ""}`;
  if (types.length) detail += `：${types.join("、")}`;
  else if (selfCheck.error) detail += `：${String(selfCheck.error).slice(0, 80)}`;
  return { level: "fail", label: `✗ ${detail}` };
}

/** 组装清单数据（复用 groupByChunk 的 chunk 归组；answers 须为 -qa.jsonl 原始行，含 selfCheck） */
function buildQaList({ stem, qaPath, meta = null }) {
  const answers = readQaJsonl(qaPath);
  if (!answers.length) throw new Error("没有可写入清单的 QA 行: " + qaPath);
  const chunks = groupByChunk([], answers);
  const verdicts = answers.map((a) => formatVerdict(a.selfCheck));
  const counts = {
    total: answers.length,
    pass: verdicts.filter((v) => v.level === "pass").length,
    fail: verdicts.filter((v) => v.level === "fail").length,
    unchecked: verdicts.filter((v) => v.level === "unchecked").length,
  };
  return {
    stem,
    qaPath,
    createdAt: (meta && meta.createdAt) || nowIso(),
    listCreatedAt: nowIso(),
    chunks,
    counts,
  };
}

/** 单行 question 压成一行文本（去换行，保全文） */
function oneLine(text) {
  return String(text == null ? "" : text).replace(/\s+/g, " ").trim();
}

/** 答案文本 → 引用块（保留分段，每行加 "> " 前缀；空答案给占位说明） */
function answerBlock(text) {
  const t = latexDelimitersToMarkdown(String(text == null ? "" : text)).replace(/\r\n/g, "\n").trim();
  if (!t) return ["  > （无答案 / no answer）"];
  return t.split("\n").map((l) => `  > ${l}`);
}

/** 渲染清单 Markdown：标题 + 格式判断统计 + 每个 chunk 下的 QA（问题 + 答案 + 格式判断） */
function renderQaList(r) {
  const lines = [];
  lines.push(`# QA 清单 / QA List — ${r.stem}`, "");
  lines.push(`- 生成时间 / generated: ${r.listCreatedAt}`);
  lines.push(`- QA 文件 / qa: ${r.qaPath}`);
  lines.push(
    `- 格式自查 / format check: 通过 / pass ${r.counts.pass} · 未检查 / unchecked ${r.counts.unchecked} · 失败 / fail ${r.counts.fail}（共 ${r.counts.total} 条）`
  );
  lines.push(`- 本清单记录每个 QA 的问题、答案、所属 chunk 与格式判断；chunk 正文见 -qa-report.md。`);
  lines.push(`- 未检查 / unchecked = 行上无自查记录（从未被 LLM 审计）；审计通过的行会记录为 ✔ 通过 / pass。`);
  lines.push("");
  for (const c of r.chunks) {
    const index = Number.isInteger(c.chunkIndex) ? c.chunkIndex : "";
    const name = c.chunkName || "（未命名 / unnamed）";
    lines.push(`## Chunk ${index}${index === "" ? "" : " · "}${name}（${c.qas.length} QA）`, "");
    for (const qa of c.qas) {
      const v = formatVerdict(qa.format);
      lines.push(`- [${qa.id || "—"}] ${oneLine(latexDelimitersToMarkdown(qa.question)) || "（无问题文本 / no question）"} — ${v.label}`);
      lines.push(...answerBlock(qa.answer));
    }
    lines.push("");
  }
  return lines.join("\n").replace(/\n+$/, "") + "\n";
}

/**
 * 生成并写入 QA 清单（固定文件名，覆盖旧文件）。
 * @returns {{ path: string, list: Object, markdown: string }}
 */
function writeQaList({ stem, qaPath, outDir, meta = null }) {
  const list = buildQaList({ stem, qaPath, meta });
  const markdown = renderQaList(list);
  fs.mkdirSync(outDir, { recursive: true });
  const target = listPathFor(outDir, stem);
  fs.writeFileSync(target, markdown, "utf8");
  return { path: target, list, markdown };
}

module.exports = {
  REPORT_SUFFIX,
  LIST_SUFFIX,
  reportPathFor,
  listPathFor,
  groupByChunk,
  buildQaReport,
  renderQaReport,
  writeQaReport,
  resolveQPathForQa,
  formatVerdict,
  buildQaList,
  renderQaList,
  writeQaList,
};

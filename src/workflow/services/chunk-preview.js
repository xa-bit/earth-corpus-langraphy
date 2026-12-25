"use strict";

const fs = require("fs");
const path = require("path");
const artifacts = require("../stages/artifacts");
const { safeFilename, readJson } = require("./store");
const { renderMarkdownWithMath } = require("../../web/server/markdown");

/** Same 8-color review palette as wiki-qa overview preview. */
const PALETTE = [
  { bg: "#FFF3B0", fg: "#8A6D00", name: "yellow" },
  { bg: "#D9F2D9", fg: "#1E6B3A", name: "green" },
  { bg: "#D9E8FB", fg: "#1D4F91", name: "blue" },
  { bg: "#F6DCF3", fg: "#8A1F73", name: "purple" },
  { bg: "#FFE3CC", fg: "#A34A00", name: "orange" },
  { bg: "#D6F0F0", fg: "#0E6B6B", name: "teal" },
  { bg: "#F0E6D6", fg: "#7A4A1F", name: "brown" },
  { bg: "#E3E3F0", fg: "#3D3D8F", name: "slate" },
];
const colorOf = (index) => PALETTE[((index % PALETTE.length) + PALETTE.length) % PALETTE.length];

function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function placeholder(label, extraClass = "") {
  return `<div class="placeholder${extraClass ? ` ${extraClass}` : ""}">${esc(label)}</div>`;
}

function badge(value) {
  const text = String(value || "record");
  return `<span class="badge">${esc(text)}</span>`;
}

function sourceHighlightStyle(color) {
  if (!color) return "";
  return `background-color:${color.bg}; box-shadow:0 0 0 2px ${color.bg}, 0 1px 3px rgba(0,0,0,0.08); border-radius:6px;`;
}

function cardHighlightStyle(color) {
  if (!color) return "";
  return `background-color:${color.bg}; box-shadow:0 0 0 2px ${color.bg}, 0 1px 4px rgba(0,0,0,0.10); border-radius:6px;`;
}

function knowledgeCard(row, color, number, kindLabel = "知识点") {
  const id = row.knowledgeId || row.crossKnowledgeId || row.id || "";
  const isConceptNote = Boolean(row.noteTitle || (Array.isArray(row.learnings) && row.learnings.length));
  const noteBody = isConceptNote
    ? `<div class="note-title">${esc(row.noteTitle || "")}</div>
    <div class="note-section"><div class="note-label">这段话讲了什么：</div><div class="note-summary">${renderMarkdownWithMath(row.passageSummary || "")}</div></div>
    <div class="note-section"><div class="note-label">可以学到什么：</div><ul class="note-learnings">${(row.learnings || []).map((item) => `<li>${renderMarkdownWithMath(item)}</li>`).join("")}</ul></div>`
    : `<div class="proposition">${renderMarkdownWithMath(row.proposition || row.knowledgeText || "")}</div>
    ${row.scientificSignificance ? `<div class="meta">${renderMarkdownWithMath(row.scientificSignificance)}</div>` : ""}`;
  return `<article class="knowledge-card${color ? " highlighted" : ""}${isConceptNote ? " concept-note" : ""}"${color ? ` style="${cardHighlightStyle(color)}"` : ""} data-artifact-kind="knowledge">
    <div class="card-head"><span class="kind-label">${esc(isConceptNote ? "阅读笔记" : kindLabel)}${number ? ` K${esc(number)}` : ""}</span>${badge(isConceptNote ? (row.noteVersion || "concept-notes-v2") : (row.knowledgeType || "knowledge"))}${badge(row.status)}<span class="mono tiny id-text">${esc(id)}</span></div>
    ${noteBody}
  </article>`;
}

function questionCard(row, answer, thinking, color, number, kindLabel = "问题") {
  const qid = row.questionId || row.id || "";
  return `<article class="question-card${color ? " highlighted" : ""}"${color ? ` style="${cardHighlightStyle(color)}"` : ""} data-artifact-kind="question">
    <div class="card-head"><span class="kind-label">${esc(kindLabel)}${number ? ` Q${esc(number)}` : ""}</span>${badge(row.questionType || "question")}${row.aspect ? badge(`aspect:${row.aspect}`) : ""}${badge(row.status)}<span class="mono tiny id-text">${esc(qid)}</span></div>
    <div class="question">${renderMarkdownWithMath(row.question || "")}</div>
    ${row.counterexample ? `<div class="meta">Counterexample · ${renderMarkdownWithMath(row.counterexample.falsePremise || row.counterexample.flawType || "")}</div>` : ""}
    <div class="qa-stack">
      <section class="thinking-section"><h4>Thinking</h4>${thinking ? `<div class="thinking">${renderMarkdownWithMath(thinking.thinking || "")}</div>` : placeholder("尚无思考 — 占位", "compact")}</section>
      <section class="answer-section"><h4>Answer</h4>${answer ? `<div class="answer">${renderMarkdownWithMath(answer.answer || "")}</div>` : placeholder("尚无回答 — 占位", "compact")}</section>
    </div>
  </article>`;
}

function mathTargetCard(row, color, number) {
  const id = row.mathTargetId || row.id || "";
  const equations = (Array.isArray(row.equations) ? row.equations : [])
    .map((equation) => `<div class="equation">${renderMarkdownWithMath(equation)}</div>`)
    .join("\n");
  const variables = (Array.isArray(row.variables) ? row.variables : [])
    .filter((variable) => variable && variable.symbol)
    .map((variable) => `${variable.symbol}: ${variable.meaning || ""}`)
    .join("; ");
  return `<article class="math-target-card${color ? " highlighted" : ""}"${color ? ` style="${cardHighlightStyle(color)}"` : ""} data-artifact-kind="math-target">
    <div class="card-head"><span class="kind-label">数学目标 M${esc(number)}</span>${badge(row.type || "math")}${badge(row.status || "active")}<span class="mono tiny id-text">${esc(id)}</span></div>
    <div class="proposition">${renderMarkdownWithMath(row.statement || "")}</div>
    ${equations}
    ${variables ? `<div class="meta">${esc(variables)}</div>` : ""}
  </article>`;
}

/** Paragraph metadata used for source groups, falling back to content blocks if needed. */
function sourceParagraphs(chunk) {
  if (Array.isArray(chunk.paragraphs) && chunk.paragraphs.length) {
    return chunk.paragraphs.map((paragraph, index) => ({
      paragraphId: paragraph.paragraphId || `${chunk.chunkId}::p${paragraph.order || index + 1}`,
      order: paragraph.order || index + 1,
      text: String(paragraph.text == null ? "" : paragraph.text),
    }));
  }
  return String(chunk.content || "")
    .split(/\n{2,}/)
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text, index) => ({ paragraphId: `${chunk.chunkId}::p${index + 1}`, order: index + 1, text }));
}

function collectParagraphIds(value, out = new Set()) {
  if (!value) return out;
  if (typeof value === "string") {
    out.add(value);
    return out;
  }
  if (Array.isArray(value) || value instanceof Set) {
    for (const item of value) collectParagraphIds(item, out);
    return out;
  }
  if (typeof value === "object") {
    if (typeof value.paragraphId === "string" && value.paragraphId) out.add(value.paragraphId);
    if (Array.isArray(value.paragraphIds)) collectParagraphIds(value.paragraphIds, out);
    if (Array.isArray(value.paragraphs)) collectParagraphIds(value.paragraphs, out);
    if (Array.isArray(value.sourceParagraphIds)) collectParagraphIds(value.sourceParagraphIds, out);
  }
  return out;
}

function artifactParagraphIds(row) {
  const ids = new Set();
  collectParagraphIds(row.sourceParagraphs, ids);
  collectParagraphIds(row.sourceParagraphsA, ids);
  collectParagraphIds(row.sourceParagraphsB, ids);
  collectParagraphIds(row.sourceCoverage && row.sourceCoverage.sourceParagraphIds, ids);
  if (Array.isArray(row.sourceContexts)) {
    for (const context of row.sourceContexts) {
      collectParagraphIds(context.paragraphs, ids);
      collectParagraphIds(context.paragraphIds, ids);
      collectParagraphIds(context.sourceParagraphs, ids);
    }
  }
  return ids;
}

function questionKnowledgeId(row) {
  if (row.knowledgeId) return String(row.knowledgeId);
  if (Array.isArray(row.knowledgeTargets)) {
    const hit = row.knowledgeTargets.find((target) => target && target.knowledgeId);
    if (hit) return String(hit.knowledgeId);
  }
  return "";
}

function questionParagraphIds(row, knowledgeById) {
  const ids = artifactParagraphIds(row);
  if (ids.size) return ids;
  const knowledge = knowledgeById.get(questionKnowledgeId(row));
  return knowledge ? artifactParagraphIds(knowledge) : ids;
}

function crossQuestionBelongsTo(row, knowledge) {
  const key = knowledge.crossKnowledgeId || knowledge.knowledgeId || knowledge.id || "";
  if (!key) return false;
  if (row.crossKnowledgeId && String(row.crossKnowledgeId) === String(key)) return true;
  if (row.knowledgeId && String(row.knowledgeId) === String(key)) return true;
  return Array.isArray(row.knowledgeTargets) && row.knowledgeTargets.some((target) => target && String(target.knowledgeId) === String(key));
}

/**
 * A chunk review row is a source group, not a single paragraph repurposed for every
 * artifact. One knowledge point (and all questions generated from it) appears once,
 * beside every source paragraph that knowledge point cites. Paragraphs not cited by
 * any accepted knowledge/question remain visible as source-only rows with placeholders.
 */
function buildReviewRows({ paragraphs, knowledge, questions, mathTargets = [], knowledgeById, mode }) {
  const paragraphsById = new Map(paragraphs.map((paragraph) => [paragraph.paragraphId, paragraph]));
  const orderedParagraphs = (ids) =>
    [...new Set(ids)]
      .map((id) => paragraphsById.get(id))
      .filter(Boolean)
      .sort((a, b) => a.order - b.order);
  const freeMathTargets = mode === "cross" ? [] : mathTargets.filter((mt) => mt && mt.status !== "superseded");
  const assignedTargets = new Set();
  const rows = [];

  for (let index = 0; index < knowledge.length; index++) {
    const kp = knowledge[index];
    const key = String(kp.knowledgeId || kp.crossKnowledgeId || "");
    const rowMathTargets = freeMathTargets.filter((mt) => {
      if (assignedTargets.has(mt)) return false;
      if (mt.linkedKnowledgeId && String(mt.linkedKnowledgeId) === key) return true;
      return (mt.linkedKnowledgeIds || []).some((id) => String(id) === key);
    });
    for (const target of rowMathTargets) assignedTargets.add(target);
    const targetIds = new Set(rowMathTargets.map((target) => target.mathTargetId));
    const ids = [
      ...artifactParagraphIds(kp),
      ...rowMathTargets.flatMap((target) => [...artifactParagraphIds(target)]),
    ].filter((id) => paragraphsById.has(id));
    const attached = [];
    for (const question of questions) {
      if (attached.includes(question)) continue;
      if (question.mathTargetId) {
        if (targetIds.has(question.mathTargetId)) attached.push(question);
        continue;
      }
      const belongs = mode === "cross" ? crossQuestionBelongsTo(question, kp) : questionKnowledgeId(question) === key;
      if (belongs) attached.push(question);
    }
    const paragraphsForRow = orderedParagraphs(ids);
    rows.push({
      kind: "knowledge",
      number: index + 1,
      knowledge: kp,
      mathTargets: rowMathTargets,
      questions: attached,
      paragraphIds: IDsInOrder(paragraphsForRow),
      paragraphs: paragraphsForRow,
      seq: rows.length,
    });
  }

  const attachedSet = new Set(rows.flatMap((row) => row.questions));
  // Standalone math targets not linked to an accepted knowledge point still get their own row.
  for (const target of freeMathTargets) {
    if (assignedTargets.has(target)) continue;
    assignedTargets.add(target);
    const targetQuestions = questions.filter((q) => q.mathTargetId === target.mathTargetId && !attachedSet.has(q));
    for (const q of targetQuestions) attachedSet.add(q);
    const ids = [...artifactParagraphIds(target)].filter((id) => paragraphsById.has(id));
    const paragraphsForRow = orderedParagraphs(ids);
    rows.push({
      kind: "math",
      number: 1,
      knowledge: null,
      mathTargets: [target],
      questions: targetQuestions,
      paragraphIds: IDsInOrder(paragraphsForRow),
      paragraphs: paragraphsForRow,
      seq: rows.length,
    });
  }
  // Questions whose knowledge/math target is not available remain visible with their own source group.
  for (const question of questions) {
    if (attachedSet.has(question)) continue;
    const ids = [...questionParagraphIds(question, knowledgeById)].filter((id) => paragraphsById.has(id));
    const paragraphsForRow = orderedParagraphs(ids);
    rows.push({
      kind: "question",
      number: 1,
      knowledge: null,
      mathTargets: [],
      questions: [question],
      paragraphIds: IDsInOrder(paragraphsForRow),
      paragraphs: paragraphsForRow,
      seq: rows.length,
    });
  }

  const covered = new Set(rows.flatMap((row) => row.paragraphIds));
  for (const paragraph of paragraphs) {
    if (covered.has(paragraph.paragraphId)) continue;
    rows.push({
      kind: "source",
      number: null,
      knowledge: null,
      mathTargets: [],
      questions: [],
      paragraphIds: [paragraph.paragraphId],
      paragraphs: [paragraph],
      seq: rows.length,
    });
  }

  const orderOf = (row) => (row.paragraphs.length ? Math.min(...row.paragraphs.map((paragraph) => paragraph.order)) : Number.MAX_SAFE_INTEGER);
  const orderedRows = rows.sort((a, b) => orderOf(a) - orderOf(b) || a.seq - b.seq);
  // Display K numbers by source order so reviewers see K1, K2, ... down the page.
  let displayKnowledge = 0;
  for (const row of orderedRows) {
    if (row.kind === "knowledge") row.number = ++displayKnowledge;
  }
  return orderedRows;
}

function IDsInOrder(paragraphs) {
  return paragraphs.map((paragraph) => paragraph.paragraphId);
}

function sourceBlock(row, color) {
  const pieces = row.paragraphs
    .map(
      (paragraph) =>
        `<div class="source-paragraph" data-paragraph-id="${esc(paragraph.paragraphId)}">${renderMarkdownWithMath(paragraph.text)}</div>`
    )
    .join("\n");
  const body = pieces || `<em>未定位到当前 chunk 的原文段落 — 占位</em>`;
  const style = color ? sourceHighlightStyle(color) : "";
  return `<div class="source-piece${color ? " highlighted" : ""}"${style ? ` style="${style}"` : ""} data-paragraph-ids="${esc(row.paragraphIds.join(" "))}">${body}</div>`;
}

function renderArtifactStack(row, color, context) {
  const cards = [];
  if (row.knowledge) {
    cards.push(knowledgeCard(row.knowledge, color, row.number, context.knowledgeKind));
  } else if (row.questions.length && !(row.mathTargets || []).length) {
    cards.push(placeholder("未匹配到 accepted 知识点 — 占位", "compact"));
  }
  const targets = row.mathTargets || [];
  const targetIds = new Set(targets.map((target) => target.mathTargetId));
  const baseQuestions = (row.questions || []).filter((question) => !question.mathTargetId || !targetIds.has(question.mathTargetId));
  const targetQuestionsOrdered = targets.flatMap((target) =>
    (row.questions || []).filter((question) => question.mathTargetId === target.mathTargetId)
  );
  // Number questions in the order they are actually rendered (base/general first,
  // then each linked math target's aspect questions beneath its card).
  const questionNumbers = new Map([...baseQuestions, ...targetQuestionsOrdered].map((question, index) => [question, index + 1]));
  for (const question of baseQuestions) {
    const answer = context.answerByQuestion.get(String(question.questionId));
    const thinking = context.thinkingByQuestion.get(String(question.questionId));
    cards.push(questionCard(question, answer, thinking, color, questionNumbers.get(question), context.questionKind));
  }
  if (row.knowledge && !baseQuestions.length && !targets.length) {
    cards.push(placeholder("该知识点尚无生成的问题 — 占位", "compact"));
  }
  targets.forEach((target, targetIndex) => {
    cards.push(mathTargetCard(target, color, targetIndex + 1));
    const targetQuestions = (row.questions || []).filter((question) => question.mathTargetId === target.mathTargetId);
    if (!targetQuestions.length) cards.push(placeholder("该数学目标尚无 aspect 问题 — 占位", "compact"));
    for (const question of targetQuestions) {
      const answer = context.answerByQuestion.get(String(question.questionId));
      const thinking = context.thinkingByQuestion.get(String(question.questionId));
      cards.push(questionCard(question, answer, thinking, color, questionNumbers.get(question), context.questionKind));
    }
  });
  return `<div class="artifact-stack">${cards.join("\n")}</div>`;
}

function renderAlignedTable({ chunk, paragraphs, knowledge, questions, mathTargets = [], answerByQuestion, thinkingByQuestion, knowledgeById, mode }) {
  const rows = buildReviewRows({ paragraphs, knowledge, questions, mathTargets, knowledgeById, mode });
  const context = {
    answerByQuestion,
    thinkingByQuestion,
    knowledgeKind: mode === "cross" ? "跨 chunk 知识点" : "知识点",
    questionKind: mode === "cross" ? "跨 chunk 问题" : "问题",
  };
  let colorIndex = 0;
  const body = rows
    .map((row) => {
      const hasArtifacts = Boolean(row.knowledge || row.questions.length || (row.mathTargets || []).length);
      const color = hasArtifacts ? colorOf(colorIndex++) : null;
      const right = hasArtifacts ? renderArtifactStack(row, color, context) : placeholder("该段落未被任何知识点或数学目标引用 — 占位", "compact");
      const label = row.knowledge
        ? `${row.knowledge.knowledgeId || row.knowledge.crossKnowledgeId || ""}`
        : (row.mathTargets || []).length ? `${row.mathTargets[0].mathTargetId || ""}` : "";
      return (
        `<tr class="aligned-row${hasArtifacts ? " has-artifacts" : ""}${color ? " highlighted-row" : ""}" data-row-kind="${esc(row.kind)}"${label ? ` data-knowledge-id="${esc(label)}"` : ""} data-source-paragraph-ids="${esc(row.paragraphIds.join(" "))}"${color ? ` data-color="${esc(color.bg)}"` : ""}>` +
        `<td class="source-cell">${sourceBlock(row, color)}</td>` +
        `<td class="artifact-cell">${right}</td>` +
        `</tr>`
      );
    })
    .join("\n");
  const columnLabel = mode === "cross" ? "原文段落（当前 chunk）" : "原文段落（知识点的引用原文）";
  const rightLabel = mode === "cross" ? "跨 chunk 知识点 / 问题 · Answer / Thinking" : "知识点 / 问题 · Answer / Thinking";
  return `<div class="alignment-card">
    <table class="alignment-table" data-align-table="${esc(mode)}">
      <colgroup><col style="width:50%;"><col style="width:50%;"></colgroup>
      <thead><tr>
        <th>${columnLabel} <span class="th-count">${paragraphs.length} 段</span></th>
        <th>${rightLabel} <span class="th-count">${knowledge.length} 知识点 · ${questions.length} 问题${mathTargets.length ? ` · ${mathTargets.length} 数学目标` : ""}</span></th>
      </tr></thead>
      <tbody>
${body}
      </tbody>
    </table>
  </div>`;
}

function partnerSourceBlocks(partnerIds, chunksById) {
  return [...partnerIds]
    .map((id) => chunksById.get(id))
    .filter(Boolean)
    .map((partner) => {
      const paragraphRows = sourceParagraphs(partner);
      const paragraphs = paragraphRows
        .map((paragraph) => `<div class="partner-paragraph">${renderMarkdownWithMath(paragraph.text)}</div>`)
        .join("\n");
      return `<details class="partner"><summary>相关 chunk #${esc(partner.order)} — ${esc(partner.title || "(untitled)")}（${paragraphRows.length} 段）</summary><div class="partner-source">${paragraphs}</div></details>`;
    })
    .join("\n");
}

function previewHtml({ book, runId, chunk, chunksById, withinKnowledge, crossKnowledge, withinQuestions, crossQuestions, mathTargets = [], answerByQuestion, thinkingByQuestion, knowledgeById }) {
  const paragraphs = sourceParagraphs(chunk);
  const partnerIds = new Set();
  for (const row of [...crossKnowledge, ...crossQuestions]) {
    for (const id of [row.chunkAId, row.chunkBId]) if (id && id !== chunk.chunkId) partnerIds.add(id);
  }
  const partners = partnerSourceBlocks(partnerIds, chunksById);
  const legend = `<p class="legend">🎨 每个<strong>知识点</strong>与其引用的全部原文段落（含关联数学目标的原文/公式）组成一组：左侧显示这些原文段落，右侧显示该知识点、关联数学目标以及由它们生成的全部问题（Basic + 基础 Single + 数学 aspect Single）。每个知识点只出现一次，同一组左右使用同一交替高亮色、顶部对齐，整页统一滚动，未生成的项保留占位符。</p>`;
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Chunk Preview — ${esc(book.bookId)} #${esc(chunk.order)}</title>
<style>
:root { --ink:#132033; --muted:#667085; --line:#dce5ee; --bg:#f4f7fb; --accent:#2563eb; }
* { box-sizing:border-box; }
body { margin:0; background:var(--bg); color:var(--ink); font:14px/1.55 Inter,"PingFang SC","Microsoft YaHei",Arial,sans-serif; }
header { padding:18px 24px 12px; background:#fff; border-bottom:1px solid var(--line); position:sticky; top:0; z-index:2; }
h1 { margin:0 0 5px; font-size:22px; } h2 { margin:0 0 8px; font-size:18px; } h3 { margin:16px 0 8px; font-size:15px; } h4 { margin:8px 0 4px; font-size:11px; color:var(--muted); text-transform:uppercase; letter-spacing:.05em; }
.meta,.small { color:var(--muted); } .tiny { font-size:11px; } .mono { font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; }
.row { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
.tabs { display:flex; gap:8px; margin-top:14px; } .tabs button { border:1px solid #c9d5e4; background:#fff; border-radius:10px; padding:8px 14px; cursor:pointer; font-weight:600; } .tabs button.active { background:var(--accent); color:#fff; border-color:var(--accent); }
main { padding:16px 24px 48px; max-width:1900px; margin:0 auto; } .panel { display:none; } .panel.active { display:block; }
.legend { margin:0 0 12px; padding:10px 12px; background:#fff; border:1px solid var(--line); border-radius:10px; color:var(--muted); font-size:12px; }
.alignment-card { background:#fff; border:1px solid var(--line); border-radius:14px; overflow:hidden; box-shadow:0 8px 24px rgba(16,24,40,.04); }
.alignment-table { width:100%; border-collapse:collapse; table-layout:fixed; margin:0; }
.alignment-table th { text-align:left; vertical-align:top; font-size:12px; color:#555; font-weight:650; padding:12px 16px; border-bottom:1px solid #c8c8c8; background:#fff; }
.alignment-table th:first-child, .alignment-table td:first-child { border-right:1px solid #c8c8c8; }
.alignment-table td { width:50%; vertical-align:top; padding:12px 16px; overflow-wrap:anywhere; }
.alignment-table tbody tr:last-child td { padding-bottom:20px; }
.source-piece { line-height:1.65; overflow-wrap:anywhere; }
.source-piece.highlighted { padding:9px 11px; }
.source-paragraph > :first-child { margin-top:0; } .source-paragraph > :last-child { margin-bottom:0; }
.source-paragraph + .source-paragraph { border-top:1px dashed rgba(19,32,51,.16); margin-top:9px; padding-top:9px; }
.source-piece p { margin:7px 0; } .source-piece h1 { font-size:22px; } .source-piece h2 { font-size:20px; } .source-piece h3 { font-size:17px; } .source-piece h4 { font-size:15px; }
.source-piece ul, .source-piece ol { margin:8px 0 8px 22px; }
.source-piece code { white-space:pre-wrap; }
.artifact-stack { display:grid; gap:10px; }
.knowledge-card, .question-card, .math-target-card { padding:9px 10px; margin:0; background:#fff; box-shadow:0 1px 4px rgba(0,0,0,.10); border-radius:6px; min-width:0; }
.note-title { font-size:17px; font-weight:750; color:#122033; margin:2px 0 8px; letter-spacing:.01em; }
.note-section { margin-top:7px; }
.note-label { font-size:12.5px; font-weight:750; color:#17304F; margin-bottom:2px; }
.note-summary { font-size:13.5px; line-height:1.62; color:#223047; }
.note-learnings { margin:3px 0 2px 20px; padding:0; }
.note-learnings li { margin:3px 0; font-size:13px; line-height:1.55; }
.knowledge-card > :first-child, .question-card > :first-child, .math-target-card > :first-child { margin-top:0; }
.card-head { display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:4px; }
.kind-label { font-size:11px; color:#667085; font-weight:700; }
.id-text { color:#667085; overflow-wrap:anywhere; }
.proposition, .question { font-weight:650; margin-top:4px; overflow-wrap:anywhere; }
.equation { margin:6px 0; overflow-x:auto; overflow-wrap:anywhere; }
.answer, .thinking { overflow-wrap:anywhere; font-size:13px; }
.proposition p, .question p, .answer p, .thinking p, .meta p { margin:5px 0; }
.badge { border-radius:999px; padding:2px 8px; background:rgba(255,255,255,.55); color:#475467; font-size:11px; }
.qa-stack { display:flex; flex-direction:column; gap:10px; margin-top:8px; } .qa-stack section { min-width:0; padding-top:8px; border-top:1px dashed rgba(19,32,51,.14); } .qa-stack section:first-child { padding-top:0; border-top:0; } .qa-stack h4 { margin-top:0; }
.placeholder { border:1px dashed #cbd5e1; border-radius:8px; color:#7c899b; padding:10px 12px; background:rgba(255,255,255,.55); font-size:13px; }
.placeholder.compact { padding:6px 9px; font-size:12px; }
.katex-display, math[display="block"] { display:block; overflow-x:auto; overflow-y:hidden; margin:10px 0; } .katex, math { font-size:1.03em; }
.partners { margin-top:12px; display:grid; gap:8px; } .partner { background:#fff; border:1px solid var(--line); border-radius:10px; padding:10px 12px; } .partner summary { cursor:pointer; color:var(--accent); font-weight:600; }
.partner-source { margin-top:10px; } .partner-paragraph { padding:8px 10px; border-top:1px solid var(--line); } .partner-paragraph > :first-child { margin-top:0; } .partner-paragraph > :last-child { margin-bottom:0; }
@media(max-width:640px){ header { position:static; padding:14px 16px 10px; } main { padding:12px 12px 32px; } .alignment-table th, .alignment-table td { padding:10px; } }
</style></head>
<body>
<header><h1>${esc(book.bookId)} — Chunk #${esc(chunk.order)}</h1><div class="meta">${esc(chunk.title || "(untitled)")} · ${esc(chunk.chunkId)} · ${esc(chunk.charLen || "")} chars · run ${esc(runId)}</div>
<div class="tabs"><button type="button" data-tab="within" class="active">Chunk 内问题</button><button type="button" data-tab="cross">跨 chunk 问题</button></div></header>
<main>
${legend}
<section class="panel active" data-panel="within">
${renderAlignedTable({ chunk, paragraphs, knowledge: withinKnowledge, questions: withinQuestions, mathTargets, answerByQuestion, thinkingByQuestion, knowledgeById, mode: "within" })}
</section>
<section class="panel" data-panel="cross">
${renderAlignedTable({ chunk, paragraphs, knowledge: crossKnowledge, questions: crossQuestions, answerByQuestion, thinkingByQuestion, knowledgeById, mode: "cross" })}
${partners ? `<div class="partners">${partners}</div>` : ""}
</section>
</main>
<script>
(function(){document.querySelectorAll('[data-tab]').forEach(function(btn){btn.addEventListener('click',function(){document.querySelectorAll('[data-tab]').forEach(function(b){b.classList.toggle('active',b===btn)});document.querySelectorAll('[data-panel]').forEach(function(p){p.classList.toggle('active',p.dataset.panel===btn.dataset.tab)});window.scrollTo({top:0,behavior:'smooth'});});});})();
</script></body></html>`;
}

function involvesChunk(row, chunkId) {
  return [row.chunkId, row.chunkAId, row.chunkBId].filter(Boolean).some((value) => String(value) === String(chunkId));
}

function writeChunkPreviews({ book, runId, chunkId = "" }) {
  if (!book || !book.outputDir) return [];
  const allChunks = artifacts.readChunks(book, runId);
  const chunksById = new Map(allChunks.map((chunk) => [chunk.chunkId, chunk]));
  const targets = chunkId ? allChunks.filter((chunk) => String(chunk.chunkId) === String(chunkId)) : allChunks;
  if (!targets.length) return [];

  const knowledge = artifacts.readKnowledge(book, runId);
  const questions = artifacts.readQuestions(book, runId);
  const answers = artifacts.readAnswers(book, runId);
  const thinking = artifacts.readThinking(book, runId);
  const crossKnowledge = artifacts.readCrossKnowledge(book, runId);
  const mathTargets = artifacts.readMathTargets(book, runId);
  const crossQuestions = questions.filter((row) => row.questionType === "cross");
  const knowledgeById = new Map(knowledge.map((row) => [String(row.knowledgeId), row]));
  const answerByQuestion = new Map(answers.map((row) => [String(row.questionId), row]));
  const thinkingByQuestion = new Map(thinking.map((row) => [String(row.questionId), row]));
  const tasksFile = path.join(path.dirname(path.dirname(book.outputDir)), "earth corpus graphy", "runs", runId, "tasks.json");
  const tasks = readJson(tasksFile, { tasks: [] }).tasks || [];

  function acceptedForTask(type, chunkIdValue, rows, keyField) {
    const task = tasks.find((item) => item.type === type && String(item.payload?.chunkId || "") === String(chunkIdValue));
    if (!task || task.status !== "succeeded") return [];
    const ids = task.result && task.result.acceptedIds;
    if (Array.isArray(ids)) {
      const wanted = new Set(ids.map(String));
      return rows.filter((row) => wanted.has(String(row[keyField])));
    }
    // Older run ledgers predate acceptedIds: keep only final accepted rows.
    return rows.filter((row) => ["accepted", "completed"].includes(row.status));
  }

  const outDir = path.join(book.outputDir, "previews", "chunks");
  fs.mkdirSync(outDir, { recursive: true });
  const files = [];
  for (const chunk of targets) {
    const cid = chunk.chunkId;
    const withinKnowledge = acceptedForTask(
      "knowledgeChunk",
      cid,
      knowledge.filter((row) => row.chunkId === cid),
      "knowledgeId"
    );
    const withinQuestions = acceptedForTask(
      "questionChunk",
      cid,
      questions.filter((row) => row.questionType !== "cross" && row.chunkId === cid),
      "questionId"
    );
    const chunkCrossKnowledge = crossKnowledge.filter((row) => involvesChunk(row, cid) && ["accepted", "completed"].includes(row.status));
    const chunkCrossQuestions = crossQuestions.filter((row) => involvesChunk(row, cid) && ["accepted", "completed"].includes(row.status));
    const html = previewHtml({
      book,
      runId,
      chunk,
      chunksById,
      withinKnowledge,
      crossKnowledge: chunkCrossKnowledge,
      withinQuestions,
      crossQuestions: chunkCrossQuestions,
      mathTargets: mathTargets.filter((target) => target.chunkId === cid && target.status === "active"),
      answerByQuestion,
      thinkingByQuestion,
      knowledgeById,
    });
    const file = path.join(outDir, `${safeFilename(cid)}.html`);
    fs.writeFileSync(file, html, "utf8");
    files.push({ chunkId: cid, order: chunk.order, title: chunk.title || "", file, bytes: Buffer.byteLength(html) });
  }
  return files;
}

function chunkPreviewFile(book, chunkId) {
  return path.join(book.outputDir, "previews", "chunks", `${safeFilename(chunkId)}.html`);
}

module.exports = { writeChunkPreviews, chunkPreviewFile, previewHtml, PALETTE, buildReviewRows };

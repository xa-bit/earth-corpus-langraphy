"use strict";

const fs = require("fs");
const path = require("path");
const artifacts = require("../stages/artifacts");
const { safeFilename, readJson, readJsonl } = require("./store");
const { renderMarkdownWithMath } = require("../../web/server/markdown");
const { questionHash, smallChainHash } = require("./lean-natural");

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

const ASSESSMENT_KIND_LABELS = {
  qa: "1. 问题（QA）",
  counterexample: "4. 问题陷阱题",
  trueFalse: "7. 判断题",
  singleChoice: "8. 单选题",
  multiChoice: "9. 多选题",
  normal: "1. 问题（QA）",
  multipleChoice: "选择题",
};
const ASSESSMENT_KIND_ORDER = { qa: 0, normal: 0, counterexample: 1, trueFalse: 2, singleChoice: 3, multiChoice: 4, multipleChoice: 3 };
const OBJECTIVE_KINDS = new Set(["trueFalse", "singleChoice", "multiChoice"]);

function questionCard(row, answer, thinking, color, number, kindLabel = "问题") {
  const qid = row.questionId || row.id || "";
  const kind = row.assessmentKind || "";
  const assessmentLabel = kind ? ASSESSMENT_KIND_LABELS[kind] || kind : "";
  const resolvedKind = assessmentLabel || kindLabel;
  const meta = row.assessmentMeta || {};
  const isCounterexample = kind === "counterexample" || Boolean(row.counterexample);
  const isObjective = OBJECTIVE_KINDS.has(kind);
  const hasChoiceOptions = ["singleChoice", "multiChoice"].includes(kind) && Array.isArray(meta.options) && meta.options.length;
  const questionBody = hasChoiceOptions
    ? `<div class="question">${renderMarkdownWithMath(meta.stem || row.question || "")}</div>
       <div class="choice-hint">${kind === "multiChoice" ? "多选题：请选择所有正确选项（下方给出答案与解析）" : "单选题：请选择唯一正确选项（下方给出答案与解析）"}</div>
       <div class="choice-options">${meta.options.map((option) => `<div class="choice-option"><span class="choice-option-label">${esc(option.label)}.</span><div class="choice-option-text">${renderMarkdownWithMath(option.text)}</div></div>`).join("")}</div>`
    : `<div class="question">${renderMarkdownWithMath(row.question || "")}</div>`;
  const counterexampleMeta = isCounterexample && row.counterexample
    ? `<details class="ce-meta"><summary>内部陷阱题标注（不提供给作答模型）</summary><div class="meta"><strong>隐藏错误前提：</strong>${renderMarkdownWithMath(row.counterexample.falsePremise || "")}</div><div class="meta"><strong>应为：</strong>${renderMarkdownWithMath(row.counterexample.expectedCorrection || "")}</div>${answer && answer.counterexampleEvaluation ? `<div class="meta"><strong>独立作答是否识别错误：</strong>${answer.counterexampleEvaluation.detectedInAnswer === true ? "已识别" : answer.counterexampleEvaluation.detectedInAnswer === false ? "未识别，已生成纠正回答" : "未评估"}${answer.counterexampleEvaluation.correctiveRepair && answer.counterexampleEvaluation.correctiveRepair.applied ? "；下方为纠正后的陷阱题回答" : ""}</div>` : ""}</details>`
    : "";
  const thinkingHeading = isCounterexample ? "5. 陷阱题的思考 Thinking" : kind === "qa" ? "2. 思考 Thinking" : "Thinking";
  const answerHeading = isCounterexample ? "6. 陷阱题的回答 Answer" : kind === "qa" ? "3. 回答 Answer" : "Answer";
  const qaStack = isObjective
    ? `<div class="qa-stack"><section class="answer-section"><h4>答案与解析（客观题不生成 Thinking）</h4>${answer && answer.answer ? `<div class="answer">${renderMarkdownWithMath(answer.answer)}</div>` : placeholder("尚无答案与解析 — 占位", "compact")}</section></div>`
    : `<div class="qa-stack">
      <section class="thinking-section"><h4>${thinkingHeading}</h4>${thinking && thinking.thinking ? `<div class="thinking">${renderMarkdownWithMath(thinking.thinking)}</div>` : placeholder(isCounterexample ? "尚无陷阱题思考 — 占位" : "尚无思考 — 占位", "compact")}</section>
      <section class="answer-section"><h4>${answerHeading}</h4>${answer && answer.answer ? `<div class="answer">${renderMarkdownWithMath(answer.answer)}</div>` : placeholder(isCounterexample ? "尚无陷阱题回答 — 占位" : "尚无回答 — 占位", "compact")}</section>
    </div>`;
  return `<article class="question-card${color ? " highlighted" : ""}"${color ? ` style="${cardHighlightStyle(color)}"` : ""} data-artifact-kind="question"${kind ? ` data-assessment-kind="${esc(kind)}"` : ""} data-question-id="${esc(qid)}">
    <div class="card-head"><span class="kind-label">${esc(resolvedKind)}${number ? ` Q${esc(number)}` : ""}</span>${badge(row.questionType || "question")}${row.aspect ? badge(`aspect:${row.aspect}`) : ""}${badge(row.status)}<span class="mono tiny id-text">${esc(qid)}</span></div>
    ${questionBody}
    ${counterexampleMeta}
    ${qaStack}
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

function generatedCountOf(html) {
  return (String(html || "").match(/<article\b/g) || []).length;
}

function previewControlsHtml() {
  return `<div class="preview-toolbar" data-preview-toolbar="1">
    <div class="toolbar-copy"><span class="toolbar-dot"></span><span class="toolbar-title">原文优先 · 生成内容默认收起</span><span class="toolbar-hint">先显示原文，每节下方的生成内容默认隐藏；点击任一节右下角的“展开生成内容”查看，或在此一键展开 / 收起。</span></div>
    <div class="toolbar-actions"><button type="button" class="toolbar-btn" data-toggle-all="expand">展开全部</button><button type="button" class="toolbar-btn" data-toggle-all="collapse">收起全部</button></div>
  </div>`;
}

function previewSectionToggle(panelId, count) {
  return `<button type="button" class="section-toggle" data-toggle-section aria-expanded="false" aria-controls="${esc(panelId)}"><span class="toggle-label">展开生成内容</span>${count ? `<span class="toggle-count">${count}</span>` : ""}<span class="toggle-icon" aria-hidden="true">▾</span></button>`;
}

function previewSectionHtml({ index, attrs = "", color = null, sourceHtml = "", generatedHtml = "", meta = "", panelId }) {
  const count = generatedCountOf(generatedHtml);
  const accent = color ? color.fg : "#94a3b8";
  const tint = color ? color.bg : "#f8fafc";
  return `<section class="preview-section${color ? " highlighted-section" : ""}" data-preview-section="${index + 1}"${attrs ? ` ${attrs}` : ""} style="--section-accent:${accent};--section-tint:${tint}">
    <div class="section-source-wrap">
      <div class="section-topline"><span class="section-index">Section ${String(index + 1).padStart(2, "0")}</span><span class="section-meta">${esc(meta)}</span></div>
      ${sourceHtml}
    </div>
    <div class="section-controls">
      <span class="section-hint">${count ? `${count} 项生成内容已收起` : "暂无生成内容"}</span>
      ${previewSectionToggle(panelId, count)}
    </div>
    <div class="section-generated" id="${esc(panelId)}" data-generated-panel hidden>${generatedHtml}</div>
  </section>`;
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
  const sections = rows.map((row, index) => {
    const hasArtifacts = Boolean(row.knowledge || row.questions.length || (row.mathTargets || []).length);
    const color = hasArtifacts ? colorOf(colorIndex++) : null;
    const right = hasArtifacts ? renderArtifactStack(row, color, context) : placeholder("该段落未被任何知识点或数学目标引用 — 占位", "compact");
    const label = row.knowledge
      ? `${row.knowledge.knowledgeId || row.knowledge.crossKnowledgeId || ""}`
      : (row.mathTargets || []).length ? `${row.mathTargets[0].mathTargetId || ""}` : "";
    const meta = row.knowledge
      ? `${mode === "cross" ? "跨 chunk 知识点分组" : "知识点分组"}${label ? ` · ${label}` : ""}`
      : (row.mathTargets || []).length ? `数学目标分组${label ? ` · ${label}` : ""}`
      : row.questions.length ? "问题分组" : "原文段落（未关联生成内容）";
    const attrs = [
      `data-row-kind="${esc(row.kind)}"`,
      label ? `data-knowledge-id="${esc(label)}"` : "",
      `data-source-paragraph-ids="${esc(row.paragraphIds.join(" "))}"`,
      color ? `data-color="${esc(color.bg)}"` : "",
    ].filter(Boolean).join(" ");
    return previewSectionHtml({
      index,
      attrs,
      color,
      sourceHtml: sourceBlock(row, color),
      generatedHtml: right,
      meta,
      panelId: `generated-${mode}-${index + 1}`,
    });
  }).join("\n");
  return `<div class="stacked-preview" data-preview-layout="stacked" data-preview-mode="${esc(mode)}">
    ${previewControlsHtml()}
    <div class="stacked-sections">${sections}</div>
  </div>`;
}

function questionSegmentId(question, segmentMap) {
  const byId = new Map(segmentMap.map((seg) => [String(seg.segmentId), seg]));
  if (question.segmentId && byId.has(String(question.segmentId))) return String(question.segmentId);
  if (Array.isArray(question.segmentIds)) {
    const hit = question.segmentIds.map(String).find((id) => byId.has(id));
    if (hit) return hit;
  }
  const ids = questionParagraphIds(question, new Map());
  let bestId = null;
  let bestScore = 0;
  for (const seg of segmentMap) {
    const segSet = new Set(seg.paragraphIds || []);
    let score = 0;
    for (const id of ids) if (segSet.has(id)) score++;
    if (score > bestScore) {
      bestScore = score;
      bestId = String(seg.segmentId);
    }
  }
  return bestId;
}

function narrativeSegmentCard(seg, color) {
  return `<article class="knowledge-card concept-note highlighted" style="${cardHighlightStyle(color)}" data-artifact-kind="narrative-segment" data-segment-id="${esc(seg.segmentId)}">
    <div class="card-head"><span class="kind-label">起分段 ${esc(seg.segmentId)} · 叙事分工</span>${badge(`p${seg.startOrder}–p${seg.endOrder}`)}${badge(`${(seg.paragraphIds || []).length} 段原文`)}</div>
    <div class="note-section"><div class="note-label">本段叙事作用：</div><div class="note-summary">${renderMarkdownWithMath(seg.role || "—")}</div></div>
    <div class="note-section"><div class="note-label">讲了什么：</div><div class="note-summary">${renderMarkdownWithMath(seg.summary || "—")}</div></div>
    ${seg.transition ? `<div class="note-section"><div class="note-label">承上启下：</div><div class="note-summary">${renderMarkdownWithMath(seg.transition)}</div></div>` : ""}
  </article>`;
}

function segmentChainCard(chain, color) {
  return `<article class="knowledge-card concept-note highlighted segment-chain-card" style="${cardHighlightStyle(color)}" data-artifact-kind="segment-chain" data-segment-id="${esc(chain.segmentId)}">
    <div class="card-head"><span class="kind-label">起分段 ${esc(chain.segmentId)} · 逻辑链（初级产物，后续题目由此繁衍）</span>${badge(chain.title || "logic chain")}</div>
    <div class="note-section"><div class="note-label">解决什么问题：</div><div class="note-summary">${renderMarkdownWithMath(chain.problem || "—")}</div></div>
    <div class="note-section"><div class="note-label">推理链条：</div><ol class="narrative-chain">${(chain.steps || []).map((step) => `<li>${renderMarkdownWithMath(step)}</li>`).join("")}</ol></div>
    <div class="note-section"><div class="note-label">结论：</div><div class="note-summary">${renderMarkdownWithMath(chain.result || "—")}</div></div>
    ${(chain.conditions || []).length ? `<div class="note-section"><div class="note-label">适用条件：</div><div class="note-summary">${renderMarkdownWithMath(chain.conditions.join("；"))}</div></div>` : ""}
    ${chain.quickCheck ? `<div class="note-section"><div class="note-label">快速自检：</div><div class="note-summary">${renderMarkdownWithMath(chain.quickCheck)}</div></div>` : ""}
  </article>`;
}

function buildNarrativeRows({ paragraphs, narrativeLogic, questions }) {
  const paragraphsById = new Map(paragraphs.map((paragraph) => [paragraph.paragraphId, paragraph]));
  const segmentMap = narrativeLogic.segmentMap.slice().sort((a, b) => Number(a.startOrder) - Number(b.startOrder));
  const assignedSegmentByQuestion = new Map();
  for (const question of questions) assignedSegmentByQuestion.set(question, questionSegmentId(question, segmentMap));

  const rows = [];
  for (const seg of segmentMap) {
    const segSet = new Set(seg.paragraphIds || []);
    let segParagraphs = paragraphs.filter((paragraph) => segSet.has(paragraph.paragraphId));
    if (!segParagraphs.length && paragraphsById.has(seg.startParagraphId)) segParagraphs = [paragraphsById.get(seg.startParagraphId)];
    segParagraphs = segParagraphs.slice().sort((a, b) => a.order - b.order);
    const rowQuestions = questions
      .filter((question) => assignedSegmentByQuestion.get(question) === String(seg.segmentId))
      .sort((a, b) => (ASSESSMENT_KIND_ORDER[a.assessmentKind] ?? 9) - (ASSESSMENT_KIND_ORDER[b.assessmentKind] ?? 9));
    rows.push({
      kind: "narrative-segment",
      segment: seg,
      knowledge: null,
      mathTargets: [],
      questions: rowQuestions,
      paragraphIds: segParagraphs.map((paragraph) => paragraph.paragraphId),
      paragraphs: segParagraphs,
      seq: rows.length,
    });
  }

  const attachedQuestions = new Set(rows.flatMap((row) => row.questions));
  for (const question of questions) {
    if (attachedQuestions.has(question)) continue;
    const ids = [...questionParagraphIds(question, new Map())].filter((id) => paragraphsById.has(id));
    const ownParagraphs = orderedParagraphList(ids, paragraphsById);
    rows.push({
      kind: "question",
      segment: null,
      knowledge: null,
      mathTargets: [],
      questions: [question],
      paragraphIds: ownParagraphs.map((paragraph) => paragraph.paragraphId),
      paragraphs: ownParagraphs,
      seq: rows.length,
    });
  }

  const covered = new Set(rows.flatMap((row) => row.paragraphIds));
  for (const paragraph of paragraphs) {
    if (covered.has(paragraph.paragraphId)) continue;
    rows.push({
      kind: "source",
      segment: null,
      knowledge: null,
      mathTargets: [],
      questions: [],
      paragraphIds: [paragraph.paragraphId],
      paragraphs: [paragraph],
      seq: rows.length,
    });
  }

  return rows.sort((a, b) => {
    const orderA = a.paragraphs.length ? Math.min(...a.paragraphs.map((p) => p.order)) : Number.MAX_SAFE_INTEGER;
    const orderB = b.paragraphs.length ? Math.min(...b.paragraphs.map((p) => p.order)) : Number.MAX_SAFE_INTEGER;
    return orderA - orderB || a.seq - b.seq;
  });
}

function orderedParagraphList(ids, paragraphsById) {
  return [...new Set(ids)].map((id) => paragraphsById.get(id)).filter(Boolean).sort((a, b) => a.order - b.order);
}

function renderNarrativeAlignedTable({ paragraphs, narrativeLogic, questions, answerByQuestion, thinkingByQuestion, chainsBySegment = new Map() }) {
  const rows = buildNarrativeRows({ paragraphs, narrativeLogic, questions });
  let colorIndex = 0;
  let questionNumber = 0;
  const sections = rows.map((row, index) => {
    const hasArtifacts = Boolean(row.segment || row.questions.length);
    const color = hasArtifacts ? colorOf(colorIndex++) : null;
    let generatedHtml = "";
    if (row.segment) {
      const cards = [narrativeSegmentCard(row.segment, color)];
      const chain = chainsBySegment.get(String(row.segment.segmentId));
      cards.push(chain ? segmentChainCard(chain, color) : placeholder("本段逻辑链（初级产物）尚未生成 — 占位", "compact"));
      if (row.questions.length) {
        for (const question of row.questions) {
          questionNumber++;
          cards.push(questionCard(question, answerByQuestion.get(String(question.questionId)), thinkingByQuestion.get(String(question.questionId)), color, questionNumber, ASSESSMENT_KIND_LABELS[question.assessmentKind] || "问题"));
        }
      } else {
        cards.push(placeholder("该起分段尚未生成九项产物（1 问题 · 2 思考 · 3 回答 · 4 陷阱题 · 5 陷阱题思考 · 6 陷阱题回答 · 7 判断 · 8 单选 · 9 多选）— 占位", "compact"));
      }
      generatedHtml = `<div class="artifact-stack">${cards.join("\n")}</div>`;
    } else if (row.questions.length) {
      const cards = row.questions.map((question) => questionCard(question, answerByQuestion.get(String(question.questionId)), thinkingByQuestion.get(String(question.questionId)), color, ++questionNumber, ASSESSMENT_KIND_LABELS[question.assessmentKind] || "问题"));
      generatedHtml = `<div class="artifact-stack">${cards.join("\n")}</div>`;
    } else {
      generatedHtml = placeholder("该段落不属于任何起分段 — 占位", "compact");
    }
    const meta = row.segment
      ? `起分段 ${row.segment.segmentId} · ${(row.segment.paragraphIds || []).length} 段原文 · 叙事分工 / 逻辑链 / 问题族`
      : row.questions.length ? "问题分组" : "原文段落（不属于任何起分段）";
    const attrs = [
      `data-row-kind="${esc(row.kind)}"`,
      row.segment ? `data-segment-id="${esc(row.segment.segmentId)}"` : "",
      `data-source-paragraph-ids="${esc(row.paragraphIds.join(" "))}"`,
      color ? `data-color="${esc(color.bg)}"` : "",
    ].filter(Boolean).join(" ");
    return previewSectionHtml({
      index,
      attrs,
      color,
      sourceHtml: sourceBlock(row, color),
      generatedHtml,
      meta,
      panelId: `generated-narrative-${index + 1}`,
    });
  }).join("\n");
  return `<div class="stacked-preview" data-preview-layout="stacked" data-preview-mode="narrative">
    ${previewControlsHtml()}
    <div class="stacked-sections">${sections}</div>
  </div>`;
}

function narrativeSummaryBlock(narrativeLogic) {
  const chain = Array.isArray(narrativeLogic.narrativeChain) ? narrativeLogic.narrativeChain : [];
  const features = Array.isArray(narrativeLogic.narrativeFeatures) ? narrativeLogic.narrativeFeatures : [];
  const mainThread = narrativeLogic.assignedChunkRole && narrativeLogic.assignedChunkRole.mainThread;
  return `<div class="narrative-summary" data-narrative-summary="1">
    <div class="row" style="justify-content:space-between;align-items:center;gap:8px">
      <h3 style="margin:0">Chunk 叙事逻辑与主旋律</h3>
      <span class="badge">${esc(narrativeLogic.chapter || "")}</span>
    </div>
    ${mainThread ? `<div class="meta" style="margin-top:6px"><strong>主旋律（目录框架）：</strong>${renderMarkdownWithMath(mainThread)}</div>` : ""}
    ${narrativeLogic.mainTheme ? `<div class="meta"><strong>核心主题：</strong>${renderMarkdownWithMath(narrativeLogic.mainTheme)}</div>` : ""}
    ${narrativeLogic.chunkRoleConfirmed ? `<div class="meta"><strong>核对原文后的分块作用：</strong>${renderMarkdownWithMath(narrativeLogic.chunkRoleConfirmed)}</div>` : ""}
    ${chain.length ? `<h4 style="margin:10px 0 4px">叙事逻辑链</h4><ol class="narrative-chain">${chain.map((step) => `<li>${renderMarkdownWithMath(step)}</li>`).join("")}</ol>` : ""}
    ${features.length ? `<div class="meta" style="margin-top:6px"><strong>叙事特点：</strong>${features.map((f) => `<span style="margin-right:12px">${renderMarkdownWithMath(f)}</span>`).join("")}</div>` : ""}
  </div>`;
}

function narrativeOverviewHtml(narrativeLogic) {
  return `<section class="preview-overview" data-preview-overview="1">
    <div class="overview-bar">
      <div class="overview-copy"><span class="overview-kicker">Chunk overview</span><span class="overview-title">Chunk 叙事总览</span><span class="overview-count">叙事逻辑链与主旋律</span></div>
      <button type="button" class="section-toggle overview-toggle" data-toggle-overview aria-expanded="false" aria-controls="narrative-overview-panel"><span class="toggle-label">展开叙事总览</span><span class="toggle-icon" aria-hidden="true">▾</span></button>
    </div>
    <div class="overview-panel" id="narrative-overview-panel" data-overview-panel hidden>${narrativeSummaryBlock(narrativeLogic)}</div>
  </section>`;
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

const REVIEW_PAGE_CSS = `
:root { --ink:#122033; --muted:#667085; --line:#dce5ee; --bg:#f4f7fb; --accent:#2563eb; --navy:#17304f; }
* { box-sizing:border-box; }
body { margin:0; background:var(--bg); color:var(--ink); font:14px/1.65 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",Arial,sans-serif; }
.review-shell { max-width:1220px; margin:0 auto; padding:22px 24px 54px; }
.review-eyebrow { font-size:10px; font-weight:750; letter-spacing:.14em; color:#2563eb; text-transform:uppercase; margin-bottom:6px; }
.review-shell h1 { margin:0 0 6px; font-size:25px; line-height:1.25; letter-spacing:-.015em; color:#122033; }
.review-meta { display:flex; flex-wrap:wrap; gap:7px 12px; align-items:center; color:var(--muted); font-size:12px; }
.review-badge { display:inline-flex; align-items:center; gap:5px; padding:3px 10px; border-radius:999px; font-size:11px; font-weight:700; border:1px solid transparent; }
.review-badge.green { background:#ecfdf3; color:#027a48; border-color:#abefc6; }
.review-badge.amber { background:#fffaeb; color:#b54708; border-color:#fedf89; }
.review-badge.blue { background:#eff8ff; color:#175cd3; border-color:#b2ddff; }
.review-badge.gray { background:#f2f4f7; color:#475467; border-color:#e4e7ec; }
.review-badge.red { background:#fef3f2; color:#b42318; border-color:#fecdca; }
.review-banner { margin:14px 0 16px; padding:13px 16px; border-radius:13px; border:1px solid #fedf89; background:linear-gradient(90deg,#fffdf5,#fffaf0); color:#7a4a08; font-size:13px; line-height:1.6; display:flex; gap:11px; align-items:flex-start; }
.review-banner.info { border-color:#b2ddff; background:linear-gradient(90deg,#f5faff,#eff8ff); color:#175cd3; }
.review-banner .banner-icon { flex:0 0 auto; width:22px; height:22px; border-radius:7px; display:inline-flex; align-items:center; justify-content:center; font-size:12px; font-weight:800; background:rgba(255,255,255,.75); border:1px solid currentColor; opacity:.8; }
.review-banner strong { font-weight:750; }
.review-doc-card { background:#fff; border:1px solid var(--line); border-radius:16px; box-shadow:0 8px 26px rgba(16,24,40,.05); overflow:hidden; }
.review-doc-head { display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; padding:11px 16px; border-bottom:1px solid #edf1f6; background:linear-gradient(180deg,#fff,#fbfcfe); }
.review-doc-label { font-size:10px; font-weight:760; letter-spacing:.11em; text-transform:uppercase; color:#7f8fa4; }
.review-doc-meta { font-size:11px; color:#7f8fa4; }
.review-document { padding:20px 24px 26px; line-height:1.7; overflow-wrap:anywhere; }
.review-document h1 { font-size:24px; margin:4px 0 12px; } .review-document h2 { font-size:20px; margin:22px 0 9px; } .review-document h3 { font-size:17px; margin:18px 0 8px; } .review-document h4 { font-size:15px; margin:14px 0 6px; }
.review-document p { margin:8px 0; } .review-document ul, .review-document ol { margin:8px 0 8px 24px; } .review-document blockquote { margin:10px 0; padding:8px 12px; border-left:3px solid #b2ccff; background:#f8fbff; color:#475467; }
.review-document code { white-space:pre-wrap; } .review-document math { font-size:1.03em; }
.review-summary-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(130px,1fr)); gap:10px; margin:14px 0 16px; }
.review-stat { background:#fff; border:1px solid var(--line); border-radius:12px; padding:10px 12px; }
.review-stat b { display:block; font-size:20px; line-height:1.2; color:#122033; } .review-stat span { font-size:10.5px; font-weight:650; color:#7b8aa0; text-transform:uppercase; letter-spacing:.05em; }
.review-toolbar { display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin:12px 0; }
.review-toolbar .hint { color:var(--muted); font-size:12px; }
.review-btn { border:1px solid #d5dfec; background:#fff; border-radius:8px; padding:5px 10px; font:inherit; font-size:11.5px; font-weight:650; color:#344054; cursor:pointer; }
.review-btn:hover { border-color:#84adff; color:#1d4ed8; background:#f5f9ff; }
.review-nav { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:14px; }
.review-nav a { text-decoration:none; border:1px solid #d5dfec; background:#fff; color:#344054; border-radius:999px; padding:3px 9px; font-size:10.5px; font-weight:650; }
.review-nav a:hover { border-color:#84adff; color:#1d4ed8; }
.skip-member { background:#fff; border:1px solid var(--line); border-radius:13px; margin:0 0 10px; box-shadow:0 4px 14px rgba(16,24,40,.035); overflow:hidden; scroll-margin-top:14px; }
.skip-member > summary { cursor:pointer; list-style:none; display:flex; align-items:center; gap:9px; flex-wrap:wrap; padding:11px 14px; font-size:12.5px; }
.skip-member > summary::-webkit-details-marker { display:none; }
.skip-member > summary::before { content:"▸"; color:#98a2b3; font-size:11px; transition:transform .15s; }
.skip-member[open] > summary::before { transform:rotate(90deg); }
.skip-member[open] > summary { border-bottom:1px solid #edf1f6; background:#fbfcfe; }
.skip-title { font-weight:700; color:#223047; flex:1 1 260px; min-width:0; overflow-wrap:anywhere; }
.skip-chars { color:#7f8fa4; font-size:11px; white-space:nowrap; }
.skip-reason { display:inline-flex; align-items:center; border-radius:999px; padding:2px 8px; font-size:10px; font-weight:700; white-space:nowrap; }
.skip-reason.exercise { background:#fffaeb; color:#b54708; border:1px solid #fedf89; }
.skip-reason.short-section { background:#fef3f2; color:#b42318; border:1px solid #fecdca; }
.skip-reason.front-matter, .skip-reason.back-matter { background:#f2f4f7; color:#475467; border:1px solid #e4e7ec; }
.skip-reason.unstructured-chapter, .skip-reason.unstructured-appendix, .skip-reason.empty-section { background:#f4f3ff; color:#5925dc; border:1px solid #d9d6fe; }
.skip-body { padding:12px 16px 16px; background:#fff; font-size:13px; line-height:1.65; overflow-wrap:anywhere; }
.skip-body h1,.skip-body h2,.skip-body h3,.skip-body h4 { margin:10px 0 6px; } .skip-body p { margin:6px 0; } .skip-body ul, .skip-body ol { margin:6px 0 6px 22px; }
@media(max-width:640px){ .review-shell { padding:14px 12px 36px; } .review-document { padding:14px 13px 18px; } }
`;

const INNER_CSS = `
.inner-hero { display:flex; justify-content:space-between; align-items:flex-end; gap:14px; flex-wrap:wrap; }
.inner-script { display:inline-flex; align-items:center; gap:5px; padding:3px 9px; border-radius:999px; background:#eef4ff; color:#175cd3; border:1px solid #c7dcff; font-size:10px; font-weight:700; letter-spacing:.02em; }
.inner-summary-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(120px,1fr)); gap:9px; margin:14px 0; }
.inner-stat { background:#fff; border:1px solid var(--line); border-radius:12px; padding:9px 11px; }
.inner-stat b { display:block; font-size:19px; line-height:1.25; color:#122033; } .inner-stat span { font-size:10px; font-weight:650; color:#7f8fa3; text-transform:uppercase; letter-spacing:.05em; }
.inner-nav { display:flex; flex-wrap:wrap; gap:6px; margin:0 0 14px; }
.inner-nav a { display:inline-flex; align-items:center; gap:6px; text-decoration:none; border:1px solid #d5dfec; background:#fff; color:#344054; border-radius:999px; padding:4px 9px; font-size:10.5px; font-weight:650; }
.inner-nav a:hover { border-color:#84adff; color:#1d4ed8; background:#f5f9ff; }
.inner-nav a .inner-dot { width:7px; height:7px; border-radius:50%; }
.inner-block { border:1px solid var(--line); border-left:4px solid var(--block-accent,#2563eb); border-radius:14px; overflow:hidden; margin:0 0 13px; background:#fff; box-shadow:0 5px 18px rgba(16,24,40,.045); scroll-margin-top:14px; }
.inner-block-head { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; padding:8px 13px 8px 14px; background:var(--block-bg,#f7f9fc); border-bottom:1px dashed rgba(23,48,79,.15); }
.inner-block-no { display:inline-flex; align-items:center; gap:6px; font-size:11px; font-weight:780; letter-spacing:.04em; color:var(--block-fg,#17304f); text-transform:uppercase; }
.inner-block-no small { font-size:9.5px; font-weight:650; opacity:.62; letter-spacing:0; text-transform:none; }
.inner-block-meta { font-size:10.5px; font-weight:600; color:var(--block-fg,#526174); opacity:.82; background:rgba(255,255,255,.52); border-radius:999px; padding:2px 8px; }
.inner-block-body { padding:12px 17px 14px; background:var(--block-bg,#f7f9fc); line-height:1.68; overflow-wrap:anywhere; }
.inner-block-body > :first-child { margin-top:0; } .inner-block-body > :last-child { margin-bottom:0; }
.inner-block-body h1,.inner-block-body h2,.inner-block-body h3,.inner-block-body h4 { color:#122033; } .inner-block-body h3 { font-size:16px; margin:10px 0 4px; } .inner-block-body h4 { font-size:14.5px; margin:8px 0 3px; }
.inner-block-body p { margin:6px 0; } .inner-block-body ul,.inner-block-body ol { margin:6px 0 6px 22px; }
.inner-block-body math { font-size:1.02em; } .inner-block-body code { white-space:pre-wrap; }
.inner-legend { display:flex; gap:7px; flex-wrap:wrap; align-items:center; margin:10px 0 14px; color:#7f8fa3; font-size:10.5px; }
.inner-legend i { display:inline-block; width:10px; height:10px; border-radius:3px; margin-right:3px; vertical-align:middle; }
.inner-legend span { margin-right:8px; }
@media(max-width:640px){ .inner-block-head { padding:7px 10px; } .inner-block-body { padding:10px 12px 12px; } }
`;

function innerSegmentedPreviewHtml({ book, runId, chunk, innerData }) {
  const segments = Array.isArray(innerData?.segments) ? innerData.segments : [];
  const cfg = innerData?.config || {};
  const method = innerData?.method || cfg.strategy || "smart-inner-segmenter";
  const atomic = /subsubsection-atomic-pack/i.test(method);
  const aware = /subsubsection-aware-medium-window/i.test(method);
  const medium = /medium-window/i.test(method);
  const subs = Array.isArray(innerData?.stats?.subsections) ? innerData.stats.subsections : [];
  const subSummary = subs.map((x) => `${String(x.title || "").replace(/^\d+\.\d+\.\d+\s*/, "")} ${x.blocks} 块`).join(" / ");
  const baseMethodNote = aware
    ? `本小节使用<strong>小小节边界优先的中等粒度智能切分</strong>：先在每个 ${esc(subs.length ? subs[0].title.split(" ")[0].split(".").slice(0, 2).join(".") + ".x" : "N.M.K")} 小小节边界切组（<strong>${esc(subSummary)}</strong>），<strong>块组不跨小小节</strong>；仅当某小小节总长 < minBlockChars=${esc(String(cfg.minBlockChars ?? 900))} 时才允许并入前一块。组内用 <code>buildWindows</code>（目标 interval=${esc(String(cfg.interval ?? 1800))}、overlap=${esc(String(cfg.overlap ?? 0))}、maxChars=${esc(String(cfg.maxChars ?? 3600))}）+ 回指句/段落前移、标签回移、尾随续段与短块并回。`
    : medium
    ? `本小节使用<strong>中等粒度智能切分</strong>：<code>buildWindows</code> 语义窗口（目标 interval=${esc(String(cfg.interval ?? 1800))}、overlap=${esc(String(cfg.overlap ?? 0))}、maxChars=${esc(String(cfg.maxChars ?? 3600))}、minBlock=${esc(String(cfg.minBlockChars ?? 900))}）+ 句级边界修复。回指上一块的首句或整段前移（This set of equations… / From the preceding solution… / During … Equation (15.39)…）；尾随续段（Adding to…）与短块并回前块。`
    : atomic
    ? `本小节含内部小标题；切分沿用旧 chunk 切分的“小节整体进块”经验：以 <strong>15.4.x 这类小小节为原子单位</strong>，整块按 maxChars=${esc(String(cfg.maxChars ?? 16000))} 上限贪心装箱，绝不在小小节中间断开（单个小小节超长时才用语义窗口继续切并修复边界）。因此 15.4.1–15.4.3 合并为第 1 块，15.4.4 为第 2 块；“At superinertial…”与“15.4.3 Finite-amplitude upwelling”及“This set of equations…”均与所在小小节的公式同块，不会出现指向上一块的悬空切口。`
    : `本小节没有内部小标题；切分复用 <code>buildWindows</code> 语义窗口（interval=${esc(String(cfg.interval ?? 2000))}、overlap=${esc(String(cfg.overlap ?? 0))}、maxChars=${esc(String(cfg.maxChars ?? 16000))}），并加入句级边界修复：回指上一块的引导句（This set of equations… / During… Equation (15.39)… / At superinertial…）前移，尾随续段（Adding to…）整段前移，保持公式与 where 解释在同一块。`;
  const contextOverlapNote = cfg.contextOverlap && cfg.contextOverlap !== "off"
    ? ` <strong>边界上下文重叠：</strong>以 display math 开头的块会重复上一块末尾的短引导句（≤ ${esc(String(cfg.contextOverlapChars ?? 240))} 字符）；同一段文字可以同时出现在相邻两块中，用于保留“引语 → 公式”的连贯性（coreText/coreChars 仍记录无重叠的原始块）。`
    : "";
  const methodNote = baseMethodNote + contextOverlapNote;
  const lens = segments.map((x) => x.chars || 0);
  const total = lens.reduce((a, b) => a + b, 0);
  const minLen = lens.length ? Math.min(...lens) : 0;
  const maxLen = lens.length ? Math.max(...lens) : 0;
  const avg = lens.length ? Math.round(total / lens.length) : 0;
  const nav = segments.map((seg, i) => {
    const col = PALETTE[i % PALETTE.length];
    return `<a href="#inner-block-${i + 1}"><span class="inner-dot" style="background:${col.bg};border:1px solid ${col.fg}66"></span>${esc(String(seg.index || i + 1).padStart(2, "0"))} · p${esc(String(seg.paragraphStart || ""))}–${esc(String(seg.paragraphEnd || ""))} · ${esc(String(seg.chars || 0))}</a>`;
  }).join("");
  const legend = PALETTE.map((c) => `<span><i style="background:${c.bg};border:1px solid ${c.fg}55"></i>${esc(c.name)}</span>`).join("");
  const blocks = segments.map((seg, i) => {
    const col = PALETTE[i % PALETTE.length];
    const overlap = seg.overlap?.leading;
    const overlapBadge = overlap
      ? `<span class="inner-block-meta" style="color:#7a5a00;background:#fff7d6;border:1px solid #f2d98a;border-radius:99px;padding:1px 7px;margin-left:6px" title="同一段文字允许同时出现在相邻块中">↳ 含上块 p${esc(String(overlap.paragraphOrder || ""))} 末句 · +${esc(String(overlap.chars || 0))} 字符（重叠）</span>`
      : "";
    return `<section class="inner-block" id="inner-block-${i + 1}" data-inner-block="${i + 1}" style="--block-bg:${col.bg};--block-fg:${col.fg};--block-accent:${col.fg}">
      <div class="inner-block-head"><span class="inner-block-no">切分块 ${esc(String(seg.index || i + 1).padStart(2, "0"))} <small>/ ${esc(String(segments.length).padStart(2, "0"))}</small></span><span class="inner-block-meta">p${esc(String(seg.paragraphStart || ""))}–${esc(String(seg.paragraphEnd || ""))} · ${esc(String(seg.paragraphCount || 0))} 段 · ${esc(String(seg.chars || 0))} 字符</span>${overlapBadge}</div>
      <div class="inner-block-body source-piece">${renderMarkdownWithMath(seg.text || "")}</div>
    </section>`;
  }).join("\\n");
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Inner split — ${esc(book.bookId)} #${esc(String(chunk.order || ""))}</title><style>${REVIEW_PAGE_CSS}${INNER_CSS}</style></head>
<body><main class="review-shell">
  <div class="inner-hero"><div><div class="review-eyebrow">Chunk Preview · Inner Segmentation Experiment</div><h1>${esc(book.bookId)} — Chunk #${esc(String(chunk.order || ""))}</h1></div><span class="inner-script">Next stage · 小节内切分</span></div>
  <div class="review-meta"><span class="review-badge blue">小节内切分实验</span><span class="review-badge gray">${esc((chunk.sectionPath || [])[0] || chunk.title || "")}</span><span class="review-badge gray">${esc(chunk.chunkId || "")}</span><span>${segments.length} 个交替高亮切分块</span><span>${esc(String(chunk.charLen || 0))} 字符</span><span>run ${esc(runId || "")}</span></div>
  <div class="review-banner info"><span class="banner-icon">i</span><div><strong>下一阶段实验：小节内智能切分，生成交替高亮的切分块。</strong><br>${methodNote} 颜色循环 8 色，用于区分相邻切分块。${innerData?.processed || innerData?.logicPreview ? "" : "这里只展示切分结果（尚未生成/展示回答与 Thinking）。"}</div></div>
  <div class="inner-summary-grid">
    <div class="inner-stat"><b>${segments.length}</b><span>切分块</span></div>
    <div class="inner-stat"><b>${esc(String(chunk.charLen || total))}</b><span>原文总字符</span></div>
    <div class="inner-stat"><b>${esc(String(avg))}</b><span>平均字符 / 块</span></div>
    <div class="inner-stat"><b>${esc(String(minLen))}–${esc(String(maxLen))}</b><span>最小–最大字符</span></div>
    <div class="inner-stat"><b>${esc(String(chunk.paragraphs?.length || 0))}</b><span>原文段落块</span></div>
  </div>
  <div class="review-toolbar"><div class="hint">点击下方编号跳到对应切分块；${esc((chunk.sectionPath || [])[0] || "")} 的 ${segments.length} 个块按原文顺序排列。</div><div class="row" style="gap:6px"><span class="review-badge gray">Source only · 尚未处理</span></div></div>
  <div class="inner-nav">${nav}</div>
  <div class="inner-legend"><span class="review-doc-label">Block palette</span>${legend}</div>
  ${blocks}
</main></body></html>`;
}

function skipReasonLabel(reason) {
  return {
    "front-matter": "前置页",
    "back-matter": "后置页",
    "exercise": "习题",
    "short-section": "短小节",
    "unstructured-chapter": "未分节章节",
    "unstructured-appendix": "未分节附录",
    "empty-section": "空小节",
  }[reason] || reason || "仅预览";
}

const SECTION_QA_CSS = `
.sec-task { background:#fff; border:1px solid var(--line); border-radius:13px; padding:10px 13px; margin:0 0 12px; box-shadow:0 3px 12px rgba(16,24,40,.035); }
.sec-task-head { display:flex; align-items:center; gap:7px; flex-wrap:wrap; margin-bottom:4px; }
.sec-task-kicker { font-size:9px; font-weight:780; letter-spacing:.12em; text-transform:uppercase; color:#2563eb; }
.sec-task-title { font-size:12px; font-weight:750; color:#17304f; }
.sec-task-body { font-size:11.5px; color:#475467; line-height:1.55; }
.sec-task-body b { color:#344054; }
.sec-task-src { font-size:10px; color:#8a98aa; margin-top:4px; }
.sec-panel { background:#fff; border:1px solid var(--line); border-radius:15px; box-shadow:0 6px 22px rgba(16,24,40,.045); overflow:hidden; margin:0 0 14px; }
.sec-panel-head { display:flex; align-items:center; justify-content:space-between; gap:9px; flex-wrap:wrap; padding:10px 14px; background:linear-gradient(90deg,#f4f9ff,#fff 75%); border-bottom:1px solid #edf1f6; }
.sec-panel-title { font-size:13.5px; font-weight:750; color:#122033; display:flex; align-items:center; gap:7px; }
.sec-panel-title .sec-ico { width:23px; height:23px; border-radius:7px; display:inline-flex; align-items:center; justify-content:center; background:#eaf2ff; color:#175cd3; font-size:11px; font-weight:800; border:1px solid #c7dcff; }
.sec-panel-sub { font-size:10.5px; color:#7f8fa4; }
.sec-chain-body { padding:12px 15px 14px; }
.sec-chain-title { font-size:16px; font-weight:750; color:#122033; margin:0 0 7px; letter-spacing:-.01em; }
.sec-chain-grid { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:10px 16px; }
.sec-field-label { font-size:9.5px; font-weight:760; letter-spacing:.07em; text-transform:uppercase; color:#7f8fa4; margin-bottom:3px; }
.sec-field-text { font-size:12.5px; line-height:1.65; color:#344054; overflow-wrap:anywhere; }
.sec-steps { margin:2px 0 0 19px; padding:0; display:grid; gap:5px; font-size:12.5px; line-height:1.65; color:#344054; }
.sec-steps li { padding-left:2px; } .sec-steps li::marker { color:#2563eb; font-weight:700; }
.sec-conditions { margin:2px 0 0 17px; padding:0; font-size:12px; color:#475467; line-height:1.6; }
.sec-steps p, .sec-field-text p, .sec-conditions p { margin:3px 0; }
.sec-span-2 { grid-column:1 / -1; }
.sec-q-list { padding:12px 14px 14px; display:grid; gap:10px; }
.sec-q-card { border:1px solid #e4ebf3; border-radius:12px; overflow:hidden; background:#fff; box-shadow:0 2px 8px rgba(16,24,40,.03); }
.sec-q-head { display:flex; align-items:center; gap:7px; flex-wrap:wrap; padding:7px 11px; background:#fbfcfe; border-bottom:1px solid #eef2f7; }
.sec-q-num { font-size:10px; font-weight:780; color:#7f8fa4; letter-spacing:.03em; }
.sec-q-type { display:inline-flex; align-items:center; border-radius:999px; padding:2px 8px; font-size:10px; font-weight:750; border:1px solid transparent; }
.sec-q-type.qa { background:#eef4ff; color:#175cd3; border-color:#c7dcff; }
.sec-q-type.counterexample { background:#fff4ed; color:#c4320a; border-color:#f9dbaf; }
.sec-q-type.trueFalse { background:#ecfdf3; color:#027a48; border-color:#abefc6; }
.sec-q-type.singleChoice { background:#f4f3ff; color:#5925dc; border-color:#d9d6fe; }
.sec-q-type.multiChoice { background:#f0f9ff; color:#026aa2; border-color:#b9e6fe; }
.sec-q-note { margin-left:auto; font-size:10px; color:#98a2b3; }
.sec-q-body { padding:10px 12px 11px; font-size:13px; line-height:1.68; color:#1d2939; overflow-wrap:anywhere; }
.sec-q-body p { margin:4px 0; }
.sec-q-notation { margin:8px 0 9px; border:1px solid #d7e5f7; background:#f4f8fd; border-radius:8px; padding:6px 9px; font-size:12px; color:#344054; }
.sec-q-notation summary { cursor:pointer; font-weight:600; color:#1d4f91; }
.sec-q-notation-body { margin-top:4px; line-height:1.62; color:#475467; }
.sec-q-notation-body ul { margin:4px 0 4px 18px; padding:0; }
.sec-q-notation-body p { margin:3px 0; }
.sec-opts { display:grid; gap:5px; margin-top:7px; }
.sec-opt { display:flex; gap:7px; align-items:flex-start; border:1px solid #e7edf5; border-radius:8px; padding:5px 8px; background:#fcfdff; }
.sec-opt-label { flex:0 0 auto; font-weight:750; color:#175cd3; font-size:12px; }
.sec-opt-text { min-width:0; font-size:12.5px; line-height:1.58; color:#293548; }
.sec-opt-text p { margin:0; }
.sec-q-foot { padding:5px 12px 8px; font-size:10px; color:#98a2b3; display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
.sec-source-details { margin-top:14px; border:1px solid var(--line); border-radius:14px; background:#fff; overflow:hidden; }
.sec-source-details > summary { cursor:pointer; padding:10px 13px; font-size:12px; font-weight:750; color:#344054; list-style:none; display:flex; align-items:center; gap:7px; background:linear-gradient(180deg,#fff,#fbfcfe); }
.sec-source-details > summary::-webkit-details-marker { display:none; }
.sec-source-details > summary::before { content:"▸"; color:#7f8fa4; font-size:10px; }
.sec-source-details[open] > summary::before { transform:rotate(90deg); }
.sec-source-details-body { padding:11px 12px 13px; border-top:1px solid #eef2f7; }
.sec-note { font-size:11px; color:#7f8fa4; line-height:1.6; margin:10px 0 0; }
.qa-toolbar { display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin:0 0 11px; padding:9px 12px; background:#fff; border:1px solid var(--line); border-radius:11px; box-shadow:0 2px 9px rgba(16,24,40,.03); }
.qa-toolbar-hint { font-size:11.5px; color:#667085; line-height:1.5; }
.qa-toolbar-hint strong { color:#17304f; }
.qa-block { background:#fff; border:1px solid var(--line); border-left:4px solid var(--section-accent,#94a3b8); border-radius:16px; overflow:hidden; box-shadow:0 6px 20px rgba(16,24,40,.045); margin:0 0 14px; scroll-margin-top:12px; }
.qa-block.is-open { box-shadow:0 12px 30px rgba(16,24,40,.085); }
.qa-block .section-source-wrap { padding:13px 17px 8px 19px; background:linear-gradient(100deg,var(--section-tint,#f8fafc) -40%,#fff 45%); }
.qa-block .section-topline { display:flex; align-items:center; gap:7px 11px; flex-wrap:wrap; margin-bottom:8px; }
.qa-block .section-index { font-size:9.5px; font-weight:780; letter-spacing:.11em; text-transform:uppercase; color:#7f8fa4; }
.qa-block .section-meta { font-size:11px; font-weight:600; color:#526174; }
.qa-block .section-meta strong { color:#17304f; font-weight:750; }
.qa-block .section-range { font-size:10.5px; color:#7f8fa4; }
.qa-block .qa-top-toggle { margin-left:auto; padding:5px 10px; font-size:11px; flex:0 0 auto; }
.qa-block .source-piece.highlighted { padding:10px 12px; }
.qa-block .section-controls { display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; padding:6px 17px 13px 19px; }
.qa-block .section-hint { font-size:11px; color:#8a98aa; }
.qa-block .section-toggle { display:inline-flex; align-items:center; gap:7px; border:1px solid #c9d9ee; background:linear-gradient(#fff,#f7fbff); color:#1d4ed8; border-radius:999px; padding:6px 12px; font:inherit; font-weight:700; font-size:11.5px; cursor:pointer; box-shadow:0 1px 2px rgba(16,24,40,.04); transition:background .16s,border-color .16s,box-shadow .16s; }
.qa-block .section-toggle:hover { border-color:#84adff; background:#eff6ff; box-shadow:0 3px 10px rgba(37,99,235,.10); }
.qa-block .section-toggle .toggle-count { display:inline-flex; align-items:center; justify-content:center; padding:1px 7px; height:18px; border-radius:999px; background:#eaf3ff; color:#1d4ed8; font-size:10px; font-weight:750; }
.qa-block .section-toggle .toggle-icon { font-size:10px; line-height:1; }
.qa-block .section-generated { padding:14px 15px 15px; border-top:1px dashed #d5e0ec; background:linear-gradient(180deg,#fbfdff,#f6f9fd); animation:sectionReveal .22s ease; }
.qa-block .section-generated[hidden] { display:none; }
.qa-inline-task { background:#fff; border:1px solid var(--line); border-radius:12px; padding:9px 12px; margin:0 0 10px; }
.qa-inline-task .sec-task-src { margin-top:4px; }
.qa-block .sec-panel { margin-bottom:10px; box-shadow:0 3px 12px rgba(16,24,40,.035); }
.qa-block .sec-q-list { padding:10px 11px 11px; }
.qa-block .sec-panel:last-of-type { margin-bottom:4px; }
.sec-rel { display:inline-flex; align-items:center; border-radius:999px; padding:2px 7px; font-size:9.5px; font-weight:700; white-space:nowrap; }
.sec-rel.own { background:#ecfdf3; color:#027a48; border:1px solid #abefc6; }
.sec-rel.shared { background:#f5f7fa; color:#667085; border:1px solid #e4eaf2; }
.sec-q-card.is-relevant { border-color:#9edcb4; box-shadow:0 2px 10px rgba(18,183,106,.07); }
.sec-q-card.is-relevant .sec-q-head { background:#f6fef9; }
.sec-overview-panel { border-color:#cfe0ff; box-shadow:0 8px 24px rgba(37,99,235,.07); }
.sec-overview-panel .sec-panel-head { background:linear-gradient(90deg,#eef6ff,#fff 78%); }
.sec-overview-actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.sec-overview-toggle { display:inline-flex; align-items:center; gap:7px; border:1px solid #c9d9ee; background:linear-gradient(#fff,#f7fbff); color:#1d4ed8; border-radius:999px; padding:6px 12px; font:inherit; font-weight:700; font-size:11.5px; line-height:1.4; cursor:pointer; box-shadow:0 1px 2px rgba(16,24,40,.04); transition:background .16s,border-color .16s,box-shadow .16s; }
.sec-overview-toggle:hover { border-color:#84adff; background:#eff6ff; box-shadow:0 3px 10px rgba(37,99,235,.10); }
.sec-overview-toggle .toggle-icon { font-size:10px; line-height:1; }
.sec-overview-body { padding:12px 15px 14px; }
.sec-overview-body[hidden] { display:none; }
.sec-overview-body .qa-inline-task { margin:0 0 11px; background:#fbfcfe; }
.sec-overview-body .sec-chain-body { padding:0; }
.sec-overview-body .qa-inline-task + .sec-chain-body { padding-top:11px; border-top:1px dashed #e4ebf3; }
.sec-block-logic-body { padding:11px 15px 13px; }
.sec-block-role { margin:0 0 9px; }
.sec-block-steps { margin:2px 0 0; padding:0; list-style:none; gap:6px; }
.sec-block-steps li { display:flex; align-items:flex-start; gap:8px; background:#fbfdff; border:1px solid #e7eef7; border-radius:9px; padding:6px 9px; }
.sec-block-steps li::marker { content:""; }
.sec-step-no { flex:0 0 auto; display:inline-flex; align-items:center; border-radius:999px; background:#eef4ff; color:#175cd3; border:1px solid #c7dcff; font-size:10px; font-weight:750; padding:1px 7px; margin-top:2px; white-space:nowrap; }
.sec-step-text { min-width:0; flex:1; }
.sec-step-text p { margin:2px 0; }
.sec-block-logic-missing { margin:0 0 10px; }
.sec-block-logic-missing .placeholder { margin-top:6px; }
.sec-leftover-panel { margin-top:14px; }
@keyframes sectionReveal { from { opacity:0; transform:translateY(-4px); } to { opacity:1; transform:none; } }
@media(max-width:760px){ .sec-chain-grid { grid-template-columns:1fr; } .sec-span-2 { grid-column:auto; } .sec-q-note { width:100%; margin-left:0; } .qa-block .section-range { margin-left:0; width:100%; } .qa-block .section-controls { padding:5px 11px 11px 13px; } .qa-block .section-source-wrap { padding:11px 11px 6px 13px; } .qa-block .section-generated { padding:11px 9px; } .sec-overview-body { padding:11px 9px 12px; } .sec-overview-actions { gap:6px; } .sec-block-logic-body { padding:10px 11px 12px; } }
`;

const LEAN_REVIEW_CSS = `
.sec-lean-panel { margin:11px 15px 0; border:1px solid #cfe0f5; border-left:4px solid #2563eb; border-radius:10px; background:linear-gradient(135deg,#f7fbff,#f4f8ff); padding:10px 13px 11px; }
.sec-lean-panel.lean-partial { border-left-color:#f79009; background:linear-gradient(135deg,#fffdf7,#f9fbff); }
.sec-lean-panel.lean-fail { border-left-color:#d92d20; background:#fff8f7; }
.sec-lean-panel.lean-verified { border-left-color:#12b76a; background:linear-gradient(135deg,#f7fdf9,#f5f9ff); }
.sec-lean-head { display:flex; align-items:center; gap:7px; flex-wrap:wrap; font-size:12px; font-weight:750; color:#17304f; }
.sec-lean-mark { display:inline-flex; align-items:center; justify-content:center; border-radius:6px; background:#17304f; color:#fff; font-size:9px; font-weight:800; letter-spacing:.06em; padding:2px 6px; }
.sec-lean-head .sec-lean-sub { font-weight:500; font-size:10.5px; color:#7b8aa0; }
.sec-lean-nl { margin-top:7px; font-size:12px; line-height:1.65; color:#243b53; }
.sec-lean-steps { margin:7px 0 0; padding:0; list-style:none; display:flex; flex-direction:column; gap:5px; }
.sec-lean-steps li { background:#fff; border:1px solid #e4edf7; border-radius:7px; padding:5px 8px; font-size:11.5px; line-height:1.55; color:#344054; }
.sec-lean-steps b { color:#17304f; }
.sec-lean-step-status { display:inline-block; border-radius:999px; padding:1px 6px; font-size:9.5px; font-weight:700; margin-left:4px; border:1px solid transparent; }
.sec-lean-step-status.ok { background:#ecfdf3; color:#027a48; border-color:#abefc6; }
.sec-lean-step-status.warn { background:#fffaeb; color:#b54708; border-color:#fedf89; }
.sec-lean-step-status.bad { background:#fef3f2; color:#b42318; border-color:#fecdca; }
.sec-lean-extra { margin-top:7px; font-size:11px; color:#526174; line-height:1.6; }
.sec-lean-extra b { color:#344054; }
.sec-lean-meta { margin-top:6px; font-size:10px; color:#8a98aa; }
.sec-q-lean-footrow { display:flex; justify-content:space-between; align-items:flex-end; gap:10px; flex-wrap:wrap; width:100%; }
.sec-q-lean-toggle { flex:0 0 auto; display:inline-flex; align-items:center; gap:5px; border:1px solid #b8d2f5; background:linear-gradient(#fff,#f4f9ff); color:#1d4ed8; border-radius:999px; padding:4px 10px; font:inherit; font-size:10.5px; font-weight:700; cursor:pointer; }
.sec-q-lean-toggle:hover { border-color:#84adff; background:#eff6ff; }
.sec-q-lean-toggle .sec-lean-toggle-icon { font-size:9px; }
.sec-q-lean-body { margin-top:8px; border:1px solid #d7e6f7; border-left:4px solid #2563eb; border-radius:9px; background:linear-gradient(135deg,#f7fbff,#f4f8ff); padding:9px 11px 10px; }
.sec-q-lean-body[hidden] { display:none; }
.sec-qa-artifact-body { border-left-color:#0f766e; background:linear-gradient(135deg,#f7fdfb,#f6fbfa); }
.sec-qa-artifact-head { display:flex; align-items:center; gap:7px; flex-wrap:wrap; font-size:11.5px; font-weight:750; color:#0f3d36; }
.sec-qa-artifact-head span { font-weight:500; font-size:10px; color:#6b7f7a; }
.sec-qa-artifact-label { margin-top:7px; font-size:10px; font-weight:800; letter-spacing:.04em; text-transform:uppercase; color:#0f766e; }
.sec-qa-artifact-text { margin-top:3px; font-size:11.5px; line-height:1.65; color:#243b53; white-space:pre-wrap; }
.sec-qa-artifact-text p { margin:0 0 5px; }
.sec-qa-artifact-toggle { border-color:#a9d8cd; color:#0f5f57; background:linear-gradient(#fff,#f4fbf9); }
.sec-qa-artifact-toggle:hover { border-color:#6fbfb0; background:#ecfaf7; }
.sec-q-foot-actions { display:inline-flex; align-items:center; gap:6px; flex-wrap:wrap; }
.sec-q-lean-body.lean-partial { border-left-color:#f79009; background:linear-gradient(135deg,#fffdf7,#f9fbff); }
.sec-q-lean-body.lean-needs { border-left-color:#7a5af8; background:linear-gradient(135deg,#fbfaff,#f7fbff); }
.sec-q-lean-body.lean-fail { border-left-color:#d92d20; background:#fff8f7; }
.sec-q-lean-body .sec-lean-nl { margin-top:5px; }
.sec-lean-points { margin:7px 0 0; padding-left:16px; display:flex; flex-direction:column; gap:4px; }
.sec-lean-points li { font-size:11.5px; line-height:1.55; color:#344054; }
.sec-lean-points .eq { font-weight:750; color:#175cd3; margin-right:3px; }
.sec-lean-points .pre { display:block; font-size:10.5px; color:#667085; margin-top:1px; }
.sec-lean-points .scope { display:block; font-size:10.5px; color:#667085; margin-top:1px; }
.sec-lean-details { margin-top:6px; font-size:11px; }
.sec-lean-details summary { cursor:pointer; color:#526174; }
.sec-lean-details .sec-lean-reason { margin-top:4px; padding:6px 7px; background:#fff; border:1px solid #e4edf7; border-radius:6px; line-height:1.55; color:#475467; }
@media(max-width:760px){ .sec-lean-panel { margin:9px 9px 0; } }
`;

const SECTION_QUESTION_ORDER = ["qa", "counterexample", "trueFalse", "singleChoice", "multiChoice"];
const SECTION_QUESTION_VARIANT_KIND = {
  base_qa: "qa",
  trap_qa: "counterexample",
  true_false: "trueFalse",
  single_choice: "singleChoice",
  multi_choice: "multiChoice",
  base: "qa",
  trap: "counterexample",
};

/** Display kind for section questions. New block-scoped rows carry both `kind` and `variant`; fall back to variant. */
function sectionQuestionKind(question) {
  if (!question) return "qa";
  const kind = question.kind || question.assessmentKind;
  if (kind) return String(kind);
  return SECTION_QUESTION_VARIANT_KIND[String(question.variant || "")] || "qa";
}

/** 1-based block index for block-scoped questions / block-logic rows; null when absent or invalid. */
function sectionBlockIndex(value) {
  if (value == null || value === "") return null;
  if (typeof value !== "number" && typeof value !== "string") return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 ? number : null;
}

function sectionSortQuestions(questions) {
  return questions.slice().sort((a, b) => {
    if (a.sequence != null && b.sequence != null) return Number(a.sequence) - Number(b.sequence);
    return SECTION_QUESTION_ORDER.indexOf(sectionQuestionKind(a)) - SECTION_QUESTION_ORDER.indexOf(sectionQuestionKind(b));
  });
}

const LEAN_CHAIN_META = {
  verified: ["green", "数学组分已验证", "lean-verified"],
  partial: ["amber", "部分已验证", "lean-partial"],
  needs_formalization: ["purple", "需补形式化", "lean-partial"],
  fail: ["red", "发现数学问题", "lean-fail"],
  error: ["gray", "审核未完成", "lean-fail"],
};
const LEAN_STEP_META = { verified: ["ok", "已验证"], partial: ["warn", "部分"], gap: ["warn", "未验证"], fail: ["bad", "有误"] };
const LEAN_DEFECT_ZH = {
  missing_premise: "前提遗漏", overclaim_derivation: "推导/结论过度", unsupported_claim: "缺少依据",
  unverified_math: "未验证公式", wrong_expression: "表达式有误", key_not_unique: "答案不唯一",
  inconsistent_option: "选项/键不一致", key_correction: "答案键修正", wrong_key: "答案键有误", other: "提示",
};

function leanQuestionPanelHtml(l) {
  if (!l) return "";
  const st = l.status || "pass_with_gaps";
  const cls = st === "pass" ? "" : st === "pass_with_gaps" ? " lean-partial" : st === "needs_lean_formalization" ? " lean-needs" : " lean-fail";
  const badge = st === "pass" ? `<span class="review-badge green">Lean 已验证</span>` : st === "pass_with_gaps" ? `<span class="review-badge amber">部分覆盖</span>` : st === "needs_lean_formalization" ? `<span class="review-badge purple">需 Lean 形式化</span>` : `<span class="review-badge red">Lean 门禁未通过</span>`;
  const points = Array.isArray(l.verified_points) && l.verified_points.length
    ? `<ul class="sec-lean-points">${l.verified_points.map((p) => `<li><span class="eq">(${esc(p.equation)})</span>${esc(p.statement || "")}${Array.isArray(p.preconditions) && p.preconditions.length ? `<span class="pre">前提：${esc(p.preconditions.join("；"))}</span>` : ""}${p.scope ? `<span class="scope">边界：${esc(p.scope)}</span>` : ""}</li>`).join("")}</ul>`
    : "";
  const unv = Array.isArray(l.not_verified) && l.not_verified.length
    ? `<div class="sec-lean-extra"><b>仍未通过 Lean 验证：</b>${esc(l.not_verified.join("、"))}</div>`
    : "";
  const reason = l.audit_reason ? `<details class="sec-lean-details"><summary>审核备注（自然语言）</summary><div class="sec-lean-reason">${esc(l.audit_reason)}</div></details>` : "";
  return `<div class="sec-lean-head"><span class="sec-lean-mark">LEAN</span>${badge}<strong>数学核验 · 自然语言</strong><span class="sec-lean-sub">textbook-lean kernel-verified · 不含 Lean 源码</span></div>
    <div class="sec-lean-nl"><strong>${esc(l.headline || "")}</strong> ${esc(l.natural_language || "")}</div>${points}${unv}${reason}`;
}

function leanSmallChainPanelHtml(l) {
  if (!l) return "";
  const meta = LEAN_CHAIN_META[l.status] || LEAN_CHAIN_META.error;
  const steps = Array.isArray(l.step_reviews) && l.step_reviews.length
    ? `<ol class="sec-lean-steps">${l.step_reviews.map((s) => {
        const sm = LEAN_STEP_META[s.status] || LEAN_STEP_META.partial;
        return `<li><b>步骤 ${Number(s.step_index) + 1}</b> <span class="sec-lean-step-status ${sm[0]}">${sm[1]}</span> ${esc(s.natural_language || s.math_claim || "")}${Array.isArray(s.verified_equations) && s.verified_equations.length ? ` <span class="sec-lean-sub">（Lean 已验：${esc(s.verified_equations.join("、"))}）</span>` : ""}</li>`;
      }).join("")}</ol>`
    : "";
  const unv = Array.isArray(l.used_unverified_equations) && l.used_unverified_equations.length
    ? `<div class="sec-lean-extra"><b>仍未通过 Lean 验证：</b>${esc(l.used_unverified_equations.join("、"))}</div>` : "";
  const missing = Array.isArray(l.missing_preconditions) && l.missing_preconditions.length
    ? `<div class="sec-lean-extra"><b>前提尚需补明：</b>${esc(l.missing_preconditions.join("；"))}</div>` : "";
  const defects = Array.isArray(l.defects) && l.defects.length
    ? `<details class="sec-lean-details"><summary>审核提示（${l.defects.length}）</summary><div class="sec-lean-reason">${l.defects.slice(0, 6).map((d) => `<div>· ${esc(LEAN_DEFECT_ZH[d.type] || d.type || "提示")}：${esc(d.description || "")}${d.fix ? `（建议：${esc(d.fix)}）` : ""}</div>`).join("")}</div></details>` : "";
  return `<div class="sec-lean-panel ${meta[2]}" data-lean-small="1" data-lean-status="${esc(l.status || "")}">
    <div class="sec-lean-head"><span class="sec-lean-mark">LEAN</span><span class="review-badge ${meta[0]}">${esc(meta[1])}</span><strong>本小节小逻辑链数学核验 · 自然语言</strong><span class="sec-lean-sub">textbook-lean kernel-verified · 不含 Lean 源码</span></div>
    <div class="sec-lean-nl">${esc(l.natural_language || "")}</div>${steps}${unv}${missing}${defects}
    <div class="sec-lean-meta">只显示经 Lean 核验的自然语言结论与缺口；不展示 Lean 源码。详见 Lean Verify 报告。</div>
  </div>`;
}

function sectionLogicQuestionsPreviewHtml({ book, runId, chunk, logic, questions = [], innerData = null, trapCounts = null, blockLogic = [], lean = null, qaAnswerByQuestion = null, qaThinkingByQuestion = null }) {
  const chain = logic?.chain || {};
  const task = logic?.task || {};
  const legacy = task.legacyTask || {};
  const sectionTitle = (chunk.sectionPath || [])[0] || chunk.title || "";
  const segs = Array.isArray(innerData?.segments) && innerData.segments.length ? innerData.segments : [{
    index: 1, paragraphStart: 1, paragraphEnd: chunk.paragraphs?.length || 1, paragraphCount: chunk.paragraphs?.length || 0,
    chars: chunk.charLen || 0, text: chunk.content || "", heading: sectionTitle,
  }];
  const order = SECTION_QUESTION_ORDER;
  const typeLabels = { qa: "QA · 正常问题", counterexample: "陷阱题 · Trap question", trueFalse: "判断题 · True / False", singleChoice: "单选题 · Single choice", multiChoice: "多选题 · Multiple choice" };
  const qList = sectionSortQuestions(questions);
  const qTotal = qList.length;
  const trapAnswers = Number(trapCounts?.answers || 0);
  const trapThinking = Number(trapCounts?.thinking || 0);
  const hasTrapArtifacts = trapAnswers > 0 || trapThinking > 0;
  const hasQaArtifacts = Boolean((qaAnswerByQuestion && qaAnswerByQuestion.size) || (qaThinkingByQuestion && qaThinkingByQuestion.size));
  const trapRefNote = hasTrapArtifacts ? `陷阱题参考 Thinking ${trapThinking} · Answer ${trapAnswers}` : "0 回答 / 0 Thinking";
  const shortKindLabels = { qa: "QA", counterexample: "陷阱题", trueFalse: "判断", singleChoice: "单选", multiChoice: "多选" };
  const kindSummary = order.filter((k) => qList.some((q) => sectionQuestionKind(q) === k)).map((k) => shortKindLabels[k]).join(" / ");
  const renderText = (v) => renderMarkdownWithMath(String(v || ""));

  const chainSteps = Array.isArray(chain.reasoningSteps) ? chain.reasoningSteps : [];
  const conditions = Array.isArray(chain.conditions) ? chain.conditions : [];

  // Block-level data: one block-logic row per inner block (keyed by blockIndex)
  // and, for newer runs, block-scoped questions carrying their own `blockIndex`.
  // Everything is mapped through blockIndex rather than array position so a
  // count mismatch between block-logic rows and inner segments stays safe.
  const sortedBlockLogic = (Array.isArray(blockLogic) ? blockLogic : [])
    .filter((row) => row && sectionBlockIndex(row.blockIndex) !== null)
    .slice()
    .sort((a, b) => sectionBlockIndex(a.blockIndex) - sectionBlockIndex(b.blockIndex));
  const blockLogicByIndex = new Map();
  for (const row of sortedBlockLogic) {
    const index = sectionBlockIndex(row.blockIndex);
    if (!blockLogicByIndex.has(index)) blockLogicByIndex.set(index, row);
  }
  const hasBlockLogic = blockLogicByIndex.size > 0;
  const segBlockIndexes = segs.map((seg, i) => sectionBlockIndex(seg?.index) ?? i + 1);
  const segBlockIndexSet = new Set(segBlockIndexes);
  const blockScopedQuestions = qList.some((q) => sectionBlockIndex(q.blockIndex) !== null);
  let matchedBlockLogicCount = 0;
  for (const index of segBlockIndexSet) if (blockLogicByIndex.has(index)) matchedBlockLogicCount++;

  // Legacy assignment (questions without blockIndex, exactly the old behavior):
  // each section question belongs to the inner block that contains the most of
  // its verbatim evidence. Every block shows the shared question family and the
  // block's own evidence questions are marked "本块证据", the rest "整节共用".
  const assignedBlock = new Map();
  if (!blockScopedQuestions) {
    const blockTextNorm = segs.map((seg) => String(seg.text || "").replace(/\s+/g, " ").toLowerCase());
    for (const q of questions) {
      let best = 0;
      let bestScore = -1;
      const quotes = Array.isArray(q.evidenceQuotes) ? q.evidenceQuotes : [];
      segs.forEach((_, i) => {
        let score = 0;
        for (const quote of quotes) {
          const n = String(quote || "").replace(/\s+/g, " ").toLowerCase();
          if (n.length >= 12 && blockTextNorm[i].includes(n)) score += n.length;
        }
        if (score > bestScore) { bestScore = score; best = i; }
      });
      assignedBlock.set(q.questionId, bestScore > 0 ? best : 0);
    }
  }

  // Block-scoped mode: a chunk with any `blockIndex` question renders ONLY each
  // block's own questions inside that block. Rows whose blockIndex is missing or
  // does not match an inner block are surfaced in a top-level leftovers panel.
  const blockQuestionsByIndex = new Map();
  const leftoverQuestions = [];
  if (blockScopedQuestions) {
    for (const q of qList) {
      const index = sectionBlockIndex(q.blockIndex);
      if (index !== null && segBlockIndexSet.has(index)) {
        if (!blockQuestionsByIndex.has(index)) blockQuestionsByIndex.set(index, []);
        blockQuestionsByIndex.get(index).push(q);
      } else {
        leftoverQuestions.push(q);
      }
    }
  }

  const methodStr = innerData?.method || innerData?.config?.strategy || "";
  const subInfo = Array.isArray(innerData?.stats?.subsections) ? innerData.stats.subsections : [];
  const subText = subInfo.map((x) => `${String(x.title || "").split(" ")[0]}→${x.blocks}块`).join("、");
  const methodNote = /subsubsection-aware-medium-window/i.test(methodStr)
    ? `小小节边界优先的中等粒度智能切分：按 ${subText} 分组，块不跨小小节；组内 ~${innerData?.config?.interval || 1800} 字语义窗口 / 上限 ${innerData?.config?.maxChars || 3600} 字 + 回指句/标签/短块修复（仅总长小于 ${innerData?.config?.minBlockChars || 900} 的小小节才并入前块）。`
    : /smart-medium-window/i.test(methodStr)
    ? `中等粒度智能切分：语义窗口 ~${innerData?.config?.interval || 1800} 字 / 上限 ${innerData?.config?.maxChars || 3600} 字 + 回指边界前移、短块并回。`
    : /subsubsection-atomic-pack/i.test(methodStr)
    ? "本小节含内部小标题；以小小节为原子单位整体装箱，不在小小节中间断开。"
    : "本小节无内部小标题；语义窗口 + 句级边界修复（回指首句/尾随续段前移）。";

  const renderQuestionCard = (q, number, { relevant = false, blockScoped = false, relationLabel = "", blockIndex = null } = {}) => {
    const kind = sectionQuestionKind(q);
    const isChoice = kind === "singleChoice" || kind === "multiChoice";
    const options = Array.isArray(q.options) ? q.options.filter((o) => o && typeof o === "object") : [];
    const opts = isChoice && options.length
      ? `<div class="sec-opts">${options.map((o) => `<div class="sec-opt"><span class="sec-opt-label">${esc(o.label)}.</span><div class="sec-opt-text">${renderText(o.text)}</div></div>`).join("")}</div>`
      : "";
    const relationText = relationLabel || (relevant ? "本块证据" : "整节共用");
    const relation = `<span class="sec-rel ${relevant ? "own" : "shared"}">${esc(relationText)}</span>`;
    const attrs = [
      `class="sec-q-card${relevant ? " is-relevant" : ""}"`,
      `data-section-question="${esc(kind)}"`,
      `data-question-id="${esc(q.questionId || "")}"`,
      `data-block-relevant="${relevant ? "1" : "0"}"`,
      blockIndex != null ? `data-block-index="${esc(String(blockIndex))}"` : "",
      q.variant ? `data-question-variant="${esc(String(q.variant))}"` : "",
    ].filter(Boolean).join(" ");
    // Generated reference Answer / Thinking (base QA + trap QA), plus the
    // legacy trap artifacts used when only step 07 / step 08 carry them.
    const qaAnsRow = qaAnswerByQuestion?.get(String(q.questionId)) || null;
    const qaThinkRow = qaThinkingByQuestion?.get(String(q.questionId)) || null;
    const qaAnswerText = String(qaAnsRow?.answer || (q.answerStatus === "generated" ? q.answer : "") || "");
    const qaThinkingText = String(qaThinkRow?.thinking || (q.thinkingStatus === "generated" ? q.thinking : "") || "");
    const hasQaArtifact = Boolean(qaAnswerText || qaThinkingText);
    const qaId = "qa-art-" + questionHash(q).slice(0, 12) + "-" + number;
    const qaToggle = hasQaArtifact
      ? `<button type="button" class="sec-q-lean-toggle sec-qa-artifact-toggle" data-qa-artifact-toggle aria-expanded="false" aria-controls="${esc(qaId)}"><span class="sec-qa-toggle-label">展开 Answer 与 Thinking</span><span class="sec-lean-toggle-icon" aria-hidden="true">▾</span></button>`
      : "";
    const qaArtifactHtml = hasQaArtifact
      ? `<div class="sec-q-lean-body sec-qa-artifact-body" id="${esc(qaId)}" data-qa-artifact-body hidden>
          <div class="sec-qa-artifact-head">参考 Answer + Thinking <span>generated reference · ${esc(qaAnsRow?.model || qaThinkRow?.model || q.model || "")}</span></div>
          ${qaAnswerText ? `<div class="sec-qa-artifact-label">Answer</div><div class="sec-qa-artifact-text">${renderText(qaAnswerText)}</div>` : ""}
          ${qaThinkingText ? `<div class="sec-qa-artifact-label">Thinking</div><div class="sec-qa-artifact-text">${renderText(String(qaThinkingText).replace(/\n(?=\d+[.)]\s)/g, "\n\n"))}</div>` : ""}
        </div>`
      : "";
    const foot = hasQaArtifact
      ? `答案键、评分依据${kind === "counterexample" ? "与内部陷阱题标注" : ""}仅存内部元数据；参考 Answer / Thinking 已生成，点击右下角展开查看。`
      : kind === "counterexample" && hasTrapArtifacts
        ? "陷阱题标注仅存内部元数据；该陷阱题的参考 Thinking / Answer 已生成并保存，题面不展示。"
        : `答案键、评分依据${kind === "counterexample" ? "与内部陷阱题标注" : ""}仅存内部元数据供后续评分；题面不展示答案，也没有模型回答 / Thinking。`;
    const notationHtml = q.notation ? `<details class="sec-q-notation" open><summary>Notation / 符号说明</summary><div class="sec-q-notation-body">${renderText(q.notation)}</div></details>` : "";
    const leanQ = lean?.questionByHash?.get(questionHash(q)) || null;
    const leanId = "lean-q-" + questionHash(q).slice(0, 12) + "-" + number;
    const leanToggle = leanQ ? `<button type="button" class="sec-q-lean-toggle" data-lean-toggle aria-expanded="false" aria-controls="${esc(leanId)}"><span class="sec-lean-toggle-label">展开 Lean 验证</span><span class="sec-lean-toggle-icon" aria-hidden="true">▾</span></button>` : "";
    return `<article ${attrs}>
      <div class="sec-q-head"><span class="sec-q-num">Q${number}</span><span class="sec-q-type ${esc(kind)}">${esc(typeLabels[kind] || kind || "问题")}</span>${relation}<span class="sec-q-note">${hasQaArtifact ? "参考 Answer / Thinking 可展开" : "仅题面 · 不生成回答 / Thinking"}</span></div>
      <div class="sec-q-body">${renderText(q.question || q.stem || "")}${notationHtml}${opts}</div>
      <div class="sec-q-foot"><div class="sec-q-lean-footrow"><span>${foot}</span><span class="sec-q-foot-actions">${qaToggle}${leanToggle}</span></div></div>
      ${qaArtifactHtml}
      ${leanQ ? `<div class="sec-q-lean-body" id="${esc(leanId)}" data-lean-body hidden>${leanQuestionPanelHtml(leanQ)}</div>` : ""}
    </article>`;
  };

  const blockHeadingOf = (row, seg) => String(row?.heading || seg?.heading || "").trim();

  const renderBlockChainSlice = (row, meta) => {
    const rawIndices = Array.isArray(row?.stepIndices) ? row.stepIndices : [];
    const seen = new Set();
    const picked = [];
    for (const raw of rawIndices) {
      const index = Number(raw);
      if (!Number.isInteger(index) || index < 0 || index >= chainSteps.length || seen.has(index)) continue;
      seen.add(index);
      picked.push({ index, text: chainSteps[index] });
    }
    picked.sort((a, b) => a.index - b.index);
    const heading = blockHeadingOf(row, meta.seg);
    const role = String(row?.role || "").trim();
    return `<section class="sec-panel sec-block-chain-panel" data-block-logic-panel="1" data-block-index="${meta.blockIndex}">
      <div class="sec-panel-head">
        <div class="sec-panel-title"><span class="sec-ico">↳</span>本小节负责的整节链部分 <span class="sec-panel-sub">section chain slice · 第 ${esc(String(meta.blockIndex))} / ${segs.length} 块${heading ? ` · ${esc(heading)}` : ""}</span></div>
        <span class="review-badge green">整节链步骤 ${picked.length} / ${chainSteps.length}</span>
      </div>
      <div class="sec-block-logic-body">
        ${role ? `<div class="sec-block-role"><div class="sec-field-label">Role · 本块职责</div><div class="sec-field-text">${renderText(role)}</div></div>` : ""}
        ${picked.length
          ? `<div class="sec-field-label">整节链步骤（仅本块负责的部分）</div><ol class="sec-steps sec-block-steps">${picked.map((step) => `<li data-chain-step-index="${step.index}"><span class="sec-step-no">步骤 ${step.index + 1}</span><div class="sec-step-text">${renderText(step.text)}</div></li>`).join("")}</ol>`
          : placeholder("本块未关联到整节链步骤 — 占位", "compact")}
      </div>
    </section>`;
  };

  const renderSmallChain = (row, meta) => {
    const small = row?.smallChain && typeof row.smallChain === "object" ? row.smallChain : {};
    const smallSteps = Array.isArray(small.steps) ? small.steps : [];
    const smallConditions = Array.isArray(small.conditions) ? small.conditions : [];
    const heading = blockHeadingOf(row, meta.seg);
    const hasSmallChain = Boolean(small.chainTitle || small.problem || smallSteps.length || small.result || smallConditions.length);
    const leanSmall = lean?.smallByHash?.get(smallChainHash(small)) || null;
    return `<section class="sec-panel sec-small-chain-panel" data-small-chain-panel="1" data-block-index="${meta.blockIndex}">
      <div class="sec-panel-head"><div class="sec-panel-title"><span class="sec-ico">S</span>本小节小逻辑链 <span class="sec-panel-sub">block small logic chain · 第 ${esc(String(meta.blockIndex))} 块${heading ? ` · ${esc(heading)}` : ""}</span></div><span class="review-badge blue">本块小链</span></div>
      ${hasSmallChain
        ? `<div class="sec-chain-body">
            <div class="sec-chain-title">${renderText(small.chainTitle || "—")}</div>
            <div class="sec-chain-grid">
              <div class="sec-span-2"><div class="sec-field-label">Problem · 解决的问题</div><div class="sec-field-text">${renderText(small.problem || "—")}</div></div>
              <div class="sec-span-2"><div class="sec-field-label">Reasoning chain · 推理链</div>${smallSteps.length ? `<ol class="sec-steps">${smallSteps.map((step) => `<li>${renderText(step)}</li>`).join("")}</ol>` : `<div class="sec-field-text">—</div>`}</div>
              <div class="sec-span-2"><div class="sec-field-label">Result · 结论</div><div class="sec-field-text">${renderText(small.result || "—")}</div></div>
              <div class="sec-span-2"><div class="sec-field-label">Conditions · 条件 / 适用范围</div>${smallConditions.length ? `<ul class="sec-conditions">${smallConditions.map((item) => `<li>${renderText(item)}</li>`).join("")}</ul>` : `<div class="sec-field-text">—</div>`}</div>
            </div>
          </div>`
        : `<div class="sec-block-logic-body">${placeholder("本小节小逻辑链尚未生成 — 占位", "compact")}</div>`}
      ${hasSmallChain ? leanSmallChainPanelHtml(leanSmall) : ""}
    </section>`;
  };

  // Reused section task + the full section chain: one top-level panel above the
  // inner blocks. It is never repeated inside a block panel.
  const taskHtml = `<div class="qa-inline-task sec-overview-task">
      <div class="sec-task-head"><span class="sec-task-kicker">Reused section task</span><span class="sec-task-title">${esc(legacy.roleInChapter || task.chapterRole || "—")}</span></div>
      <div class="sec-task-body"><b>主线程：</b>${renderText(legacy.mainThread || "—")}${legacy.roleInBook ? `　<b>全书角色：</b>${renderText(legacy.roleInBook)}` : ""}</div>
      <div class="sec-task-src">所属小节：<strong>${esc(sectionTitle)}</strong> · 复用旧 run <span class="mono">${esc(logic?.frameworkSource || "")}</span> · ${esc(legacy.chunkId || "")} · ${esc(legacy.title || "")}${legacy.overlapFractionOfOldChunk != null ? ` · 旧块重叠率 ${esc(String(legacy.overlapFractionOfOldChunk))}` : ""} · 总任务/全书逻辑直接复用，未重跑框架提取。</div>
    </div>`;
  const chainBodyHtml = `<div class="sec-chain-body sec-overview-chain-body" data-section-chain-body="1">
        <div class="sec-chain-title">${renderText(chain.chainTitle || "—")}</div>
        <div class="sec-chain-grid">
          <div class="sec-span-2"><div class="sec-field-label">Problem · 解决的问题</div><div class="sec-field-text">${renderText(chain.problem || "—")}</div></div>
          ${chain.setupTransition ? `<div class="sec-span-2"><div class="sec-field-label">Setup transition · 设置切换 / 适用范围</div><div class="sec-field-text">${renderText(chain.setupTransition)}</div></div>` : ""}
          <div class="sec-span-2"><div class="sec-field-label">Reasoning chain · 推理链</div><ol class="sec-steps">${chainSteps.map((step) => `<li>${renderText(step)}</li>`).join("")}</ol></div>
          <div class="sec-span-2"><div class="sec-field-label">Result · 结论</div><div class="sec-field-text">${renderText(chain.result || "—")}</div></div>
          <div><div class="sec-field-label">Conditions · 条件 / 适用范围</div><ul class="sec-conditions">${conditions.map((x) => `<li>${renderText(x)}</li>`).join("")}</ul></div>
          <div><div class="sec-field-label">Importance · 意义</div><div class="sec-field-text">${renderText(chain.importance || "—")}</div><div class="sec-field-label" style="margin-top:8px">Quick check · 快速自检</div><div class="sec-field-text">${renderText(chain.quickCheck || "—")}</div></div>
        </div>
      </div>`;
  const overviewHtml = `<section class="sec-panel sec-overview-panel" data-section-overview="1" data-section-logic-card="1">
    <div class="sec-panel-head">
      <div class="sec-panel-title"><span class="sec-ico">L</span>整节逻辑链 <span class="sec-panel-sub">section logic chain · 所属 ${esc(sectionTitle)} · 固定在页面顶部，仅展示一次</span></div>
      <div class="sec-overview-actions">
        <span class="review-badge green">整节 1 条 · 本小节共 ${segs.length} 块共用</span>
        <button type="button" class="section-toggle sec-overview-toggle" data-section-chain-toggle aria-expanded="true" aria-controls="section-chain-overview"><span class="toggle-label">收起整节逻辑链</span><span class="toggle-icon" aria-hidden="true">▴</span></button>
      </div>
    </div>
    <div class="sec-overview-body" id="section-chain-overview" data-section-chain-panel>
      ${taskHtml}
      ${chainBodyHtml}
    </div>
  </section>`;

  const secNote = `<p class="sec-note">${hasQaArtifacts ? "参考 Answer / Thinking 已生成（step 07-answer / step 08-thinking）：点击每题右下角 <strong>展开 Answer 与 Thinking</strong> 查看；答案键与陷阱题标注仍在内部元数据，不作为题面展示。模型作答与评测另见 Model Eval。" : hasTrapArtifacts ? "仅展示问题与内部评分说明：基础题用答案键，陷阱题的参考 Thinking / Answer 已生成并存内部元数据（step 07-answer / step 08-thinking），不在题面展示；模型作答与评测另见 Model Eval。" : "仅展示问题与内部评分说明：本阶段没有生成模型回答 / 参考答案 / Thinking；答案键与陷阱题标注为内部元数据，不在题面展示。"}</p>`;

  const blocksHtml = segs.map((seg, i) => {
    const col = PALETTE[i % PALETTE.length];
    const blockIndex = segBlockIndexes[i];
    const logicRow = hasBlockLogic ? blockLogicByIndex.get(blockIndex) || null : null;
    const blockQuestions = blockScopedQuestions ? (blockQuestionsByIndex.get(blockIndex) || []) : [];
    const relQuestions = blockScopedQuestions ? blockQuestions : questions.filter((q) => assignedBlock.get(q.questionId) === i);
    const cards = blockScopedQuestions
      ? blockQuestions.map((q, qi) => renderQuestionCard(q, qi + 1, { relevant: true, blockScoped: true, relationLabel: "本块", blockIndex })).join("\n")
      : qList.map((q, qi) => renderQuestionCard(q, qi + 1, { relevant: assignedBlock.get(q.questionId) === i })).join("\n");
    const questionCount = blockScopedQuestions ? blockQuestions.length : qTotal;
    const heading = logicRow ? blockHeadingOf(logicRow, seg) : "";
    const overlap = seg.overlap?.leading;
    const overlapBadge = overlap
      ? ` · <span style="color:#7a5a00;background:#fff7d6;border:1px solid #f2d98a;border-radius:99px;padding:1px 7px" title="同一段文字允许同时出现在相邻块中">↳ 含上块 p${esc(String(overlap.paragraphOrder || ""))} 末句 · +${esc(String(overlap.chars || 0))} 字符（重叠）</span>`
      : "";
    const blockPanels = [];
    if (hasBlockLogic) {
      if (logicRow) {
        blockPanels.push(renderBlockChainSlice(logicRow, { seg, blockIndex }));
        blockPanels.push(renderSmallChain(logicRow, { seg, blockIndex }));
      } else {
        blockPanels.push(`<div class="qa-inline-task sec-block-logic-missing" data-block-logic-missing="1" data-block-index="${blockIndex}"><div class="sec-task-head"><span class="sec-task-kicker">Block logic</span><span class="sec-task-title">本块 block-logic 数据缺失</span></div><div class="sec-task-body">${placeholder(`未匹配到 blockIndex=${blockIndex} 的 block-logic 数据 — 占位`, "compact")}</div></div>`);
      }
    }
    const questionsPanel = blockScopedQuestions
      ? `<section class="sec-panel" data-section-questions-panel="1">
        <div class="sec-panel-head"><div class="sec-panel-title"><span class="sec-ico">Q</span>本块问题 <span class="sec-panel-sub">${questionCount} items · ${hasTrapArtifacts ? `基础题 + 陷阱题 · ${esc(trapRefNote)}` : "questions only"} · 所属 ${esc(sectionTitle)} · 第 ${esc(String(blockIndex))} 块</span></div><span class="review-badge blue">本块 ${questionCount} 题</span></div>
        <div class="sec-q-list">${cards || placeholder("本块尚无问题 — 占位", "compact")}</div>
      </section>`
      : `<section class="sec-panel" data-section-questions-panel="1">
        <div class="sec-panel-head"><div class="sec-panel-title"><span class="sec-ico">Q</span>由整节逻辑链衍生的问题 <span class="sec-panel-sub">${qTotal} items · ${hasTrapArtifacts ? `基础题 ${qList.filter((q) => q.variant === "base").length} + 陷阱题 ${qList.filter((q) => sectionQuestionKind(q) === "counterexample").length} · ${esc(trapRefNote)}` : "questions only"} · 所属 ${esc(sectionTitle)}</span></div><span class="review-badge blue">本块证据 ${relQuestions.length} 题 · 整节共用 ${qTotal} 题</span></div>
        <div class="sec-q-list">${cards}</div>
      </section>`;
    const hint = blockScopedQuestions
      ? `默认只显示原文 · 本块对应整节链部分 + 小逻辑链 + ${questionCount} 题（已收起）`
      : `默认只显示原文 · 本块问题 ${qTotal} 题（本块证据 ${relQuestions.length} 题已收起）`;
    const toggleCount = blockScopedQuestions
      ? `${hasBlockLogic ? "块内逻辑 · " : ""}问题 ${questionCount}`
      : `问题 ${qTotal}`;
    return `<section class="preview-section qa-block" id="qa-block-${i + 1}" data-qa-block="${i + 1}" data-inner-block="${i + 1}" data-block-index="${blockIndex}" data-section-key="${esc(chunk.sectionKey || "")}" style="--section-accent:${col.fg};--section-tint:${col.bg};">
      <div class="section-source-wrap">
        <div class="section-topline"><span class="section-index">切分块 ${esc(String(i + 1).padStart(2, "0"))} / ${esc(String(segs.length).padStart(2, "0"))}</span><span class="section-meta">所属小节 <strong>${esc(sectionTitle)}</strong> · 小节内切换分块${heading ? ` · ${esc(heading)}` : ""}</span><span class="section-range">p${esc(String(seg.paragraphStart || ""))}–${esc(String(seg.paragraphEnd || ""))} · ${esc(String(seg.paragraphCount || 0))} 段 · ${esc(String(seg.chars || 0))} 字符${overlapBadge}</span><button type="button" class="section-toggle qa-top-toggle" data-qa-toggle data-qa-jump="1" aria-expanded="false" aria-controls="qa-panel-${i + 1}"><span class="toggle-label">展开生成内容</span><span class="toggle-icon" aria-hidden="true">▾</span></button></div>
        <div class="source-piece highlighted" data-block-source="${i + 1}" style="background-color:${col.bg}; box-shadow:0 0 0 2px ${col.bg}; border-radius:6px">${renderText(seg.text || "")}</div>
      </div>
      <div class="section-controls">
        <span class="section-hint">${hint}</span>
        <button type="button" class="section-toggle" data-qa-toggle aria-expanded="false" aria-controls="qa-panel-${i + 1}"><span class="toggle-label">展开生成内容</span><span class="toggle-count">${toggleCount}</span><span class="toggle-icon" aria-hidden="true">▾</span></button>
      </div>
      <div class="section-generated" id="qa-panel-${i + 1}" data-qa-panel hidden>${blockPanels.concat(questionsPanel).join("\n")}${secNote}</div>
    </section>`;
  }).join("\n");

  const leftoversHtml = blockScopedQuestions && leftoverQuestions.length
    ? `<section class="sec-panel sec-leftover-panel" data-section-leftover-questions="1">
        <div class="sec-panel-head"><div class="sec-panel-title"><span class="sec-ico">Q</span>未归属到分块的问题 <span class="sec-panel-sub">${leftoverQuestions.length} items · blockIndex 缺失或未匹配到切分块 · 仅题面</span></div><span class="review-badge amber">未分块 ${leftoverQuestions.length} 题</span></div>
        <div class="sec-q-list">${leftoverQuestions.map((q, qi) => renderQuestionCard(q, qi + 1, { relevant: false, blockScoped: true, relationLabel: "未分块" })).join("\n")}</div>
      </section>`
    : "";

  const leanNote = (hasQaArtifacts ? ` <strong>参考 Answer / Thinking：</strong>每题右下角 <strong>展开 Answer 与 Thinking</strong> 可查看生成的基础题 / 陷阱题参考回答与推理。` : "") + (lean && (lean.questionByHash?.size || lean.smallByHash?.size) ? ` <strong>Lean 数学审阅：</strong>小逻辑链下方显示经 Lean 核验的中文自然语言结论；每题右下角 <strong>展开 Lean 验证</strong> 可查看该题的自然语言核验（不含 Lean 源码）。` : "");
  const introNote = blockScopedQuestions
    ? `默认只显示交替高亮的原文切分块；<strong>整节逻辑链与复用任务固定在页面顶部</strong>（默认展开，可收起，只展示一次）。点击每个切分块右下角的 <strong>展开生成内容</strong>，即可查看<strong>本块负责的整节链部分</strong>、<strong>本小节小逻辑链</strong>与<strong>本块问题</strong>，再次点击收起。${leanNote}`
    : `默认只显示交替高亮的原文切分块；<strong>整节逻辑链与复用任务固定在页面顶部</strong>（默认展开，可收起，只展示一次）。点击每个切分块右下角的 <strong>展开生成内容</strong>，即可查看<strong>所属小节 ${esc(sectionTitle)}</strong> 的问题，再次点击收起。${leanNote}`;
  const scopeNote = blockScopedQuestions
    ? `本页一个 chunk 属于一个小节（${esc(sectionTitle)}）；整节逻辑链固定顶部只展示一次；${segs.length} 个切分块${hasBlockLogic ? `各自展示本块负责的整节链部分与本小节小逻辑链（共 ${matchedBlockLogicCount} 条小逻辑链），并` : ""}只展示各自 blockIndex 对应的本块问题（全小节共 ${qTotal} 题：${esc(kindSummary)}），不再整节共用。`
    : `本页一个 chunk 属于一个小节（${esc(sectionTitle)}）；${segs.length} 个切分块共用这一节的 1 条逻辑链与 ${qTotal} 题（${esc(kindSummary)}；每个切分块均标注所属小节；证据落在本块的题目标 <strong>本块证据</strong>，其余标 <strong>整节共用</strong>）。`;
  const trapBanner = hasQaArtifacts
    ? (blockScopedQuestions
        ? `本小节的参考 Answer / Thinking 已生成（${esc(trapRefNote)}；基础题与陷阱题均可展开查看）；模型作答与评测结果见 Model Eval。`
        : `本小节为 Chapter 15 目标题轮：<strong>基础题与陷阱题均附参考 Answer + Thinking</strong>（可展开查看）；其余小节仍为 questions-only。`)
    : hasTrapArtifacts
      ? (blockScopedQuestions
          ? `本小节的陷阱题参考 Thinking / Answer 已生成并存内部元数据（${esc(trapRefNote)}；不显示在题面）；模型作答与评测结果见 Model Eval。`
          : `本小节为 Chapter 15 目标题轮：<strong>基础题 6 道按答案键、陷阱题 6 道附参考 Thinking + Answer</strong>（3 陈述句 / 3 问句；不显示在题面，存内部元数据）；其余小节仍为 questions-only。`)
      : "<strong>只生成问题</strong>：0 回答、0 Thinking；答案键/陷阱题标注只存内部元数据，不在此展示。";
  const pageNote = blockScopedQuestions
    ? (hasQaArtifacts
        ? "本页展示切分后的原文、整节逻辑链、各块负责的整节链部分与小逻辑链以及题目；参考 Answer / Thinking 已生成，可逐题展开查看；模型作答与评测结果见 Model Eval。"
        : hasTrapArtifacts
          ? "本页展示切分后的原文、整节逻辑链、各块负责的整节链部分与小逻辑链以及题目；基础题按答案键评测，陷阱题附内部参考 Thinking + Answer（已生成，不在题面展示）；模型作答与评测结果见 Model Eval。"
          : "本页只展示切分后的原文、整节逻辑链、块内逻辑与五类问题；本阶段没有生成模型回答、Thinking、统计或测评。答案键 / 陷阱题标注存内部元数据供后续评分阶段使用，不在题面展示。")
    : (hasQaArtifacts
        ? "本页展示切分后的原文、小节逻辑链与题目；参考 Answer / Thinking 已生成，可逐题展开查看；模型作答与评测结果见 Model Eval。"
        : hasTrapArtifacts
          ? "本页展示切分后的原文、小节逻辑链与题目；基础题按答案键评测，陷阱题附内部参考 Thinking + Answer（已生成，不在题面展示）；模型作答与评测结果见 Model Eval。"
          : "本页只展示切分后的原文、小节逻辑链与五类问题；本阶段没有生成模型回答、Thinking、统计或测评。答案键 / 陷阱题标注存内部元数据供后续评分阶段使用，不在题面展示。");

  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Section logic & questions — ${esc(book.bookId)} · ${esc(sectionTitle)}</title><style>${REVIEW_PAGE_CSS}${INNER_CSS}${SECTION_QA_CSS}${LEAN_REVIEW_CSS}</style></head>
<body><main class="review-shell">
  <div class="inner-hero"><div><div class="review-eyebrow">Chunk Preview · Section Logic Chain + Questions Only</div><h1>${esc(book.bookId)} — ${esc(sectionTitle || `Chunk #${chunk.order}`)}</h1></div><span class="inner-script">Questions only · ${hasTrapArtifacts ? `${esc(trapRefNote)}` : "answers 0 · Thinking 0"}</span></div>
  <div class="review-meta"><span class="review-badge blue">逻辑链 + ${qTotal} 题</span><span class="review-badge gray">Chunk #${esc(String(chunk.order || ""))} · ${esc(chunk.chunkId || "")}</span><span>${esc(String(chunk.charLen || 0))} 字符</span><span>${segs.length} 个原文切分块</span><span>整节 1 条逻辑链 · ${qTotal} 题</span>${hasBlockLogic ? `<span>${matchedBlockLogicCount} 条块级小逻辑链</span>` : ""}${blockScopedQuestions ? `<span>每块仅显示本块问题</span>` : ""}<span>run ${esc(runId || "")}</span></div>
  <div class="review-banner info"><span class="banner-icon">i</span><div><strong>原文优先 · 每块右下角展开：</strong>${introNote}<br>${scopeNote} 切分：${esc(methodNote)} 复用已有 <code>book-framework</code> / 旧小节总任务，未重跑全书逻辑链提取。${trapBanner}</div></div>
  <div class="qa-toolbar"><span class="qa-toolbar-hint"><strong>${segs.length}</strong> 个切分块 · <strong>1</strong> 条整节逻辑链 · <strong>${qTotal}</strong> 道问题（${esc(kindSummary)}）· ${blockScopedQuestions ? "每块仅显示本块问题 · " : ""}默认收起，逐块展开检查。</span><div class="row" style="gap:6px"><button type="button" class="review-btn" data-qa-expand-all="1">展开全部生成内容</button><button type="button" class="review-btn" data-qa-collapse-all="1">收起全部</button></div></div>
  ${overviewHtml}
  <div class="qa-blocks" data-section-logic-questions="1">${blocksHtml}</div>
  ${leftoversHtml}
  <p class="sec-note">${pageNote}</p>
</main><script>
(function(){
  function setOpen(btn, open){
    var block=btn.closest("[data-qa-block]"); if(!block) return;
    var panel=block.querySelector("[data-qa-panel]"); if(!panel) return;
    block.classList.toggle("is-open", open); panel.hidden=!open;
    block.querySelectorAll("[data-qa-toggle]").forEach(function(b){
      b.setAttribute("aria-expanded", String(open));
      var label=b.querySelector(".toggle-label"); if(label) label.textContent = open ? "收起生成内容" : "展开生成内容";
      var icon=b.querySelector(".toggle-icon"); if(icon) icon.textContent = open ? "▴" : "▾";
    });
    if(open && btn.hasAttribute("data-qa-jump")){ try{ panel.scrollIntoView({behavior:"smooth", block:"start"});}catch(e){} }
  }
  function setChainOpen(btn, open){
    var panel=document.getElementById(btn.getAttribute("aria-controls")||""); if(!panel) return;
    panel.hidden=!open;
    btn.setAttribute("aria-expanded", String(open));
    var label=btn.querySelector(".toggle-label"); if(label) label.textContent = open ? "收起整节逻辑链" : "展开整节逻辑链";
    var icon=btn.querySelector(".toggle-icon"); if(icon) icon.textContent = open ? "▴" : "▾";
  }
  document.querySelectorAll("[data-qa-toggle]").forEach(function(btn){ btn.addEventListener("click", function(){ setOpen(btn, btn.getAttribute("aria-expanded")!=="true"); }); });
  document.querySelectorAll("[data-section-chain-toggle]").forEach(function(btn){ btn.addEventListener("click", function(){ setChainOpen(btn, btn.getAttribute("aria-expanded")!=="true"); }); });
  document.querySelectorAll("[data-qa-expand-all]").forEach(function(b){ b.addEventListener("click", function(){ document.querySelectorAll("[data-qa-toggle]").forEach(function(btn){ setOpen(btn, true); }); document.querySelectorAll("[data-section-chain-toggle]").forEach(function(btn){ setChainOpen(btn, true); }); }); });
  document.querySelectorAll("[data-qa-collapse-all]").forEach(function(b){ b.addEventListener("click", function(){ document.querySelectorAll("[data-qa-toggle]").forEach(function(btn){ setOpen(btn, false); }); document.querySelectorAll("[data-section-chain-toggle]").forEach(function(btn){ setChainOpen(btn, false); }); }); });
  document.querySelectorAll("[data-qa-artifact-toggle]").forEach(function(btn){ btn.addEventListener("click", function(){ var body=document.getElementById(btn.getAttribute("aria-controls")||""); if(!body) return; var open=body.hidden; body.hidden=!open; btn.setAttribute("aria-expanded", String(open)); var label=btn.querySelector(".sec-qa-toggle-label"); if(label) label.textContent = open ? "收起 Answer 与 Thinking" : "展开 Answer 与 Thinking"; var icon=btn.querySelector(".sec-lean-toggle-icon"); if(icon) icon.textContent = open ? "▴" : "▾"; }); });
  document.querySelectorAll("[data-lean-toggle]").forEach(function(btn){ btn.addEventListener("click", function(){ var body=document.getElementById(btn.getAttribute("aria-controls")||""); if(!body) return; var open=body.hidden; body.hidden=!open; btn.setAttribute("aria-expanded", String(open)); var label=btn.querySelector(".sec-lean-toggle-label"); if(label) label.textContent = open ? "收起 Lean 验证" : "展开 Lean 验证"; var icon=btn.querySelector(".sec-lean-toggle-icon"); if(icon) icon.textContent = open ? "▴" : "▾"; }); });
})();
</script></body></html>`;
}

function previewOnlyChunkHtml({ book, runId, chunk }) {
  const members = Array.isArray(chunk.skipMembers) ? chunk.skipMembers : [];
  const counts = chunk.skipCounts || {};
  const fm = chunk.formulaMerge || {};
  const mergedList = Array.isArray(fm.merged) ? fm.merged.map((m) => `${m.sectionKey}→${m.mergedInto}`).join("、") : "";
  const formulaNote = fm.enabled
    ? `公式扫描：开启 · 已把 ${Number(fm.mergedCount) || 0} 个含公式的短小节合并入前一小节（${mergedList || "无"}），因此它们不在本块；其余短小节（不含公式）${Number(counts["short-section"]) || 0} 个仍在下方。`
    : `公式扫描：关闭 · 所有短小节（含公式）${Number(counts["short-section"]) || 0} 个均留在本块，不合并到前一小节。`;
  const reasonOrder = ["front-matter", "short-section", "exercise", "back-matter", "unstructured-chapter", "unstructured-appendix", "empty-section"];
  const chips = reasonOrder.filter((r) => counts[r]).map((r) => `<span class="review-badge gray">${esc(skipReasonLabel(r))} × ${counts[r]}</span>`).join("");
  const nav = members.map((m, i) => `<a href="#skip-member-${i + 1}">${esc(m.title.length > 58 ? `${m.title.slice(0, 55)}…` : m.title)}</a>`).join("");
  const cards = members.map((m, i) => `<details class="skip-member" id="skip-member-${i + 1}" data-skip-reason="${esc(m.reason)}">
      <summary><span class="skip-reason ${esc(m.reason)}">${esc(skipReasonLabel(m.reason))}</span><span class="skip-title">${esc(m.title)}</span><span class="skip-chars">${esc(String(m.chars))} chars</span></summary>
      <div class="skip-body source-piece">${renderMarkdownWithMath(m.text || "")}</div>
    </details>`).join("\n");
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Preview only — ${esc(book.bookId)}</title><style>${REVIEW_PAGE_CSS}</style></head>
<body><main class="review-shell">
  <div class="review-eyebrow">Chunk Preview · Preview Only</div>
  <h1>${esc(book.bookId)} — 不处理 Chunk</h1>
  <div class="review-meta"><span class="review-badge amber">仅预览 · 不处理</span><span class="review-badge gray">${esc(chunk.chunkId || "")}</span><span>${members.length} 个归集片段</span><span>原始正文 ${esc(String(chunk.charLen || 0))} 字符</span><span>run ${esc(runId || "")}</span></div>
  <div class="review-banner"><span class="banner-icon">!</span><div><strong>此 chunk 只供人工预览检查，不会进入任何模型处理流程。</strong><br>按规则归入本块的内容：小于 1000 字符且未合并的短小节、全部习题部分，以及前置页/目录/前言与后置页/参考文献/索引。知识点提取、叙事逻辑、出题、作答、Thinking 与测评都会跳过本块。<br>${esc(formulaNote)}</div></div>
  <div class="review-summary-grid">
    <div class="review-stat"><b>${members.length}</b><span>归集片段</span></div>
    <div class="review-stat"><b>${esc(String(chunk.charLen || 0))}</b><span>原始字符</span></div>
    <div class="review-stat"><b>${esc(String(counts["short-section"] || 0))}</b><span>短小节</span></div>
    <div class="review-stat"><b>${esc(String(counts.exercise || 0))}</b><span>习题部分</span></div>
    <div class="review-stat"><b>${esc(String((counts["front-matter"] || 0) + (counts["back-matter"] || 0)))}</b><span>前/后置页</span></div>
  </div>
  <div class="review-toolbar"><div class="hint">点击任意片段展开原文检查；共 ${members.length} 个片段，按原文顺序排列。${chips}</div><div class="row" style="gap:6px"><button type="button" class="review-btn" data-skip-expand="1">展开全部</button><button type="button" class="review-btn" data-skip-collapse="1">全部收起</button></div></div>
  <div class="review-nav">${nav}</div>
  ${cards}
</main><script>
(function(){
  document.querySelectorAll("[data-skip-expand]").forEach(function(b){b.addEventListener("click",function(){document.querySelectorAll(".skip-member").forEach(function(d){d.open=true;});});});
  document.querySelectorAll("[data-skip-collapse]").forEach(function(b){b.addEventListener("click",function(){document.querySelectorAll(".skip-member").forEach(function(d){d.open=false;});});});
})();
</script></body></html>`;
}

function sourceOnlyPreviewHtml({ book, runId, chunk }) {
  const paragraphs = Array.isArray(chunk.paragraphs) ? chunk.paragraphs.length : 0;
  const mergedSections = Array.isArray(chunk.mergedSections) ? chunk.mergedSections : [];
  const mergedNote = mergedSections.length
    ? `<div class="review-banner info" style="border-color:#abefc6;background:linear-gradient(90deg,#f3fdf8,#ecfdf3);color:#027a48"><span class="banner-icon">+</span><div><strong>公式短小节已合并入本节：</strong>${esc(mergedSections.map((m) => `${m.sectionKey} ${m.title.replace(/^\d+\.\d+\s*/, "")} (${m.chars} chars)`).join("；"))}。合并依据：短小节公式扫描开启；原文顺序保留在下方。</div></div>`
    : "";
  const long = Number(chunk.charLen || 0) > 16000;
  const warnings = long ? `<div class="review-banner"><span class="banner-icon">!</span><div><strong>长小节提醒：</strong>本块 ${esc(String(chunk.charLen))} 字符，超过旧 maxChunkSize 15,371 与分段安全上限 16,000。已按“每小节一个 chunk”规则保留为单块，不自动拆分；后续如启动处理，叙事分段将在 chunk 内按约 2000 字符切窗，单次叙事逻辑调用会明显更大，请人工确认是否接受或申请内部拆节。</div></div>` : "";
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Chunk Preview — ${esc(book.bookId)} #${esc(String(chunk.order || ""))}</title><style>${REVIEW_PAGE_CSS}</style></head>
<body><main class="review-shell">
  <div class="review-eyebrow">Chunk Preview · Awaiting Human Review</div>
  <h1>${esc(book.bookId)} — Chunk #${esc(String(chunk.order || ""))}</h1>
  <div class="review-meta"><span class="review-badge blue">可处理小节 · 尚未运行</span><span class="review-badge gray">${esc(chunk.chunkId || "")}</span><span>${esc(String(chunk.charLen || 0))} 字符</span><span>${paragraphs} 个段落块</span><span>${esc((chunk.chapterPath || []).join(" · "))}</span><span>run ${esc(runId || "")}</span></div>
  ${warnings}
  ${mergedNote}
  <div class="review-banner info"><span class="banner-icon">i</span><div><strong>这只展示切分后的原文，供人工预览边界与篇幅。</strong><br>当前尚未运行 chunk 级叙事逻辑、知识点、问题、Answer、Thinking 或模型测评；此块在人工确认前保持“待审”状态。章节导语并入本章第一节；本小节的习题已归入“不处理 chunk”。</div></div>
  <div class="review-doc-card">
    <div class="review-doc-head"><span class="review-doc-label">Source text · ${esc((chunk.sectionPath || [])[0] || chunk.title || "")}</span><span class="review-doc-meta">${esc(String(chunk.charLen || 0))} chars · ${esc(paragraphs)} paragraph blocks</span></div>
    <article class="review-document source-piece">${renderMarkdownWithMath(chunk.content || "")}</article>
  </div>
</main></body></html>`;
}

function previewHtml({ book, runId, chunk, chunksById, withinKnowledge, crossKnowledge, withinQuestions, crossQuestions, mathTargets = [], answerByQuestion, thinkingByQuestion, knowledgeById, narrativeLogic = null, chainsBySegment = new Map(), innerData = null, sectionArtifacts = null }) {
  const paragraphs = sourceParagraphs(chunk);
  const hasNarrative = Boolean(narrativeLogic && Array.isArray(narrativeLogic.segmentMap) && narrativeLogic.segmentMap.length);
  if (chunk && (chunk.previewOnly === true || chunk.processable === false)) {
    return previewOnlyChunkHtml({ book, runId, chunk });
  }
  const hasGeneratedContent = hasNarrative
    || (withinKnowledge || []).length > 0
    || (withinQuestions || []).length > 0
    || (crossKnowledge || []).length > 0
    || (crossQuestions || []).length > 0
    || (mathTargets || []).length > 0;
  if (sectionArtifacts && sectionArtifacts.logic) {
    return sectionLogicQuestionsPreviewHtml({ book, runId, chunk, logic: sectionArtifacts.logic, questions: sectionArtifacts.questions || [], innerData, trapCounts: sectionArtifacts.trapCounts || null, blockLogic: sectionArtifacts.blockLogic || [], lean: sectionArtifacts.lean || null, qaAnswerByQuestion: sectionArtifacts.answerByQuestion || null, qaThinkingByQuestion: sectionArtifacts.thinkingByQuestion || null });
  }
  if (!hasGeneratedContent) {
    if (innerData && Array.isArray(innerData.segments) && innerData.segments.length) {
      return innerSegmentedPreviewHtml({ book, runId, chunk, innerData });
    }
    return sourceOnlyPreviewHtml({ book, runId, chunk });
  }
  const partnerIds = new Set();
  for (const row of [...crossKnowledge, ...crossQuestions]) {
    for (const id of [row.chunkAId, row.chunkBId]) if (id && id !== chunk.chunkId) partnerIds.add(id);
  }
  const partners = partnerSourceBlocks(partnerIds, chunksById);
  const legend = hasNarrative
    ? `<p class="legend"><strong>原文优先 · 折叠式阅读</strong>　默认只显示按原知识窗口切分的<strong>起分段落</strong>原文（含 MathML 公式），每一节以交替高亮色标识，先读原文。每节右下角的<strong>展开生成内容</strong>按钮可展开该节对应的<strong>叙事分工</strong>、<strong>逻辑链（初级产物）</strong>，以及由该逻辑链繁衍的九项产物：<strong>1 问题 · 2 思考 · 3 回答 · 4 问题陷阱题 · 5 陷阱题思考 · 6 陷阱题回答 · 7 判断题 · 8 单选题 · 9 多选题</strong>（判断/选择题直接给出答案与解析，不生成 Thinking）。再次点击收起；顶部“Chunk 叙事总览”也可单独展开。</p>`
    : `<p class="legend"><strong>原文优先 · 折叠式阅读</strong>　每个<strong>知识点</strong>与其引用的全部原文段落（含关联数学目标的原文/公式）组成一节：先显示原文段落，生成内容默认收起。点击每节右下角的<strong>展开生成内容</strong>按钮，查看该知识点、关联数学目标以及由它们生成的全部问题（Basic + 基础 Single + 数学 aspect Single）；再次点击收起。每个知识点只出现一次，同一节原文与生成内容使用同一交替高亮色。</p>`;
  const withinContent = hasNarrative
    ? `${narrativeOverviewHtml(narrativeLogic)}\n${renderNarrativeAlignedTable({ paragraphs, narrativeLogic, questions: withinQuestions, answerByQuestion, thinkingByQuestion, chainsBySegment })}`
    : renderAlignedTable({ chunk, paragraphs, knowledge: withinKnowledge, questions: withinQuestions, mathTargets, answerByQuestion, thinkingByQuestion, knowledgeById, mode: "within" });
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
.legend { margin:0 0 12px; padding:11px 14px; background:#fff; border:1px solid var(--line); border-radius:12px; color:var(--muted); font-size:12px; line-height:1.65; }
.preview-toolbar { display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin:0 0 12px; padding:9px 12px; background:#fff; border:1px solid var(--line); border-radius:12px; color:var(--muted); font-size:12px; box-shadow:0 3px 10px rgba(16,24,40,.03); }
.toolbar-copy { display:flex; align-items:center; gap:8px; flex-wrap:wrap; min-width:0; }
.toolbar-dot { width:8px; height:8px; border-radius:50%; background:#2563eb; box-shadow:0 0 0 4px rgba(37,99,235,.10); flex:0 0 auto; }
.toolbar-title { color:#17304F; font-weight:750; }
.toolbar-hint { color:#7b8aa0; }
.toolbar-actions { display:flex; gap:6px; flex:0 0 auto; }
.toolbar-btn { border:1px solid #d5dfec; background:#fff; border-radius:8px; padding:5px 10px; font-size:11.5px; font-weight:650; color:#344054; cursor:pointer; transition:background .15s,border-color .15s,color .15s; }
.toolbar-btn:hover { border-color:#84adff; color:#1d4ed8; background:#f5f9ff; }
.stacked-preview { display:flex; flex-direction:column; }
.stacked-sections { display:flex; flex-direction:column; gap:14px; }
.preview-section { background:#fff; border:1px solid var(--line); border-radius:16px; overflow:hidden; box-shadow:0 6px 20px rgba(16,24,40,.045); transition:box-shadow .18s,border-color .18s; position:relative; }
.preview-section.highlighted-section { border-left:4px solid var(--section-accent,#94a3b8); }
.preview-section.is-open { box-shadow:0 12px 30px rgba(16,24,40,.085); }
.section-source-wrap { padding:14px 18px 8px 20px; background:linear-gradient(100deg,var(--section-tint,#f8fafc) -40%,#fff 42%); }
.section-topline { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px; }
.section-index { font-size:9.5px; font-weight:780; letter-spacing:.11em; text-transform:uppercase; color:#7f8fa4; }
.section-meta { font-size:11px; font-weight:600; color:#667085; }
.section-controls { display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; padding:5px 17px 13px 20px; }
.section-hint { font-size:11px; color:#8a98aa; }
.section-toggle { display:inline-flex; align-items:center; gap:7px; border:1px solid #c9d9ee; background:linear-gradient(#fff,#f7fbff); color:#1d4ed8; border-radius:999px; padding:6px 12px; font-weight:700; font-size:11.5px; cursor:pointer; transition:background .16s,border-color .16s,box-shadow .16s,transform .12s; box-shadow:0 1px 2px rgba(16,24,40,.04); }
.section-toggle:hover { border-color:#84adff; background:#eff6ff; box-shadow:0 3px 10px rgba(37,99,235,.10); }
.section-toggle:active { transform:translateY(1px); }
.section-toggle .toggle-count { display:inline-flex; align-items:center; justify-content:center; min-width:18px; height:18px; padding:0 5px; border-radius:999px; background:#eaf3ff; color:#1d4ed8; font-size:10px; font-weight:750; }
.section-toggle .toggle-icon { font-size:10px; line-height:1; width:10px; text-align:center; }
.section-generated { padding:15px 18px 18px 20px; border-top:1px dashed #d5e0ec; background:linear-gradient(180deg,#fbfdff,#f6f9fd); animation:sectionReveal .22s ease; }
.section-generated[hidden], .overview-panel[hidden] { display:none; }
@keyframes sectionReveal { from { opacity:0; transform:translateY(-4px); } to { opacity:1; transform:none; } }
.preview-overview { background:#fff; border:1px solid var(--line); border-radius:15px; margin:0 0 14px; overflow:hidden; box-shadow:0 6px 20px rgba(16,24,40,.04); }
.overview-bar { display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; padding:11px 15px; background:linear-gradient(90deg,#f4f9ff,#fff 75%); }
.overview-copy { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.overview-kicker { font-size:9px; font-weight:780; letter-spacing:.13em; color:#2563eb; text-transform:uppercase; }
.overview-title { font-size:13.5px; font-weight:750; color:#17304F; }
.overview-count { font-size:11px; color:#7b8aa0; }
.overview-panel .narrative-summary { border:0; box-shadow:none; border-top:1px dashed #d5e0ec; border-radius:0; margin:0; padding:13px 16px 15px; animation:sectionReveal .22s ease; }
.source-piece { line-height:1.65; overflow-wrap:anywhere; }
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
.choice-hint { font-size:12px; color:#475467; margin-top:4px; }
.choice-options { display:grid; gap:6px; margin-top:6px; }
.choice-option { display:flex; align-items:flex-start; gap:6px; background:rgba(255,255,255,.6); border-radius:6px; padding:5px 7px; }
.choice-option-label { font-weight:700; color:#17304F; flex:0 0 auto; }
.choice-option-text { min-width:0; flex:1; font-size:13.5px; line-height:1.5; }
.choice-option-text p { margin:0; }
.narrative-summary { background:#fff; border:1px solid var(--line); border-radius:14px; padding:14px 16px; margin:0 0 14px; box-shadow:0 8px 24px rgba(16,24,40,.04); }
.narrative-summary .meta { font-size:13px; line-height:1.6; margin-top:4px; color:#334155; }
.narrative-summary .meta p { display:inline; margin:0; }
.narrative-chain { margin:4px 0 0; padding-left:22px; display:grid; gap:4px; font-size:13px; line-height:1.6; }
.narrative-chain li p { margin:2px 0; }
.ce-meta { margin-top:8px; border:1px dashed rgba(19,32,51,.25); border-radius:8px; padding:6px 9px; background:rgba(255,255,255,.45); }
.ce-meta summary { cursor:pointer; font-size:12px; color:#7c5a1e; font-weight:650; }
.ce-meta .meta { font-size:12.5px; margin-top:6px; line-height:1.55; }
.segment-chain-card .narrative-chain { margin-top:2px; }
.placeholder { border:1px dashed #cbd5e1; border-radius:8px; color:#7c899b; padding:10px 12px; background:rgba(255,255,255,.55); font-size:13px; }
.placeholder.compact { padding:6px 9px; font-size:12px; }
.katex-display, math[display="block"] { display:block; overflow-x:auto; overflow-y:hidden; margin:10px 0; } .katex, math { font-size:1.03em; }
.partners { margin-top:12px; display:grid; gap:8px; } .partner { background:#fff; border:1px solid var(--line); border-radius:10px; padding:10px 12px; } .partner summary { cursor:pointer; color:var(--accent); font-weight:600; }
.partner-source { margin-top:10px; } .partner-paragraph { padding:8px 10px; border-top:1px solid var(--line); } .partner-paragraph > :first-child { margin-top:0; } .partner-paragraph > :last-child { margin-bottom:0; }
@media(max-width:640px){ header { position:static; padding:14px 16px 10px; } main { padding:12px 12px 32px; } .section-source-wrap { padding:12px 12px 6px 14px; } .section-controls { padding:4px 12px 12px 14px; } .section-generated { padding:12px; } .toolbar-hint { display:none; } }
</style></head>
<body>
<header><h1>${esc(book.bookId)} — Chunk #${esc(chunk.order)}</h1><div class="meta">${esc(chunk.title || "(untitled)")} · ${esc(chunk.chunkId)} · ${esc(chunk.charLen || "")} chars · run ${esc(runId)}</div>
<div class="tabs"><button type="button" data-tab="within" class="active">Chunk 内问题</button><button type="button" data-tab="cross">跨 chunk 问题</button></div></header>
<main>
${legend}
<section class="panel active" data-panel="within">
${withinContent}
</section>
<section class="panel" data-panel="cross">
${renderAlignedTable({ chunk, paragraphs, knowledge: crossKnowledge, questions: crossQuestions, answerByQuestion, thinkingByQuestion, knowledgeById, mode: "cross" })}
${partners ? `<div class="partners">${partners}</div>` : ""}
</section>
</main>
<script>
(function(){
  function setOpen(button, open) {
    var section = button.closest('.preview-section');
    var panel = section && section.querySelector('[data-generated-panel]');
    if (!section || !panel) return;
    section.classList.toggle('is-open', open);
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    button.querySelector('.toggle-label').textContent = open ? '收起生成内容' : '展开生成内容';
    button.querySelector('.toggle-icon').textContent = open ? '▴' : '▾';
  }
  function setOverview(button, open) {
    var section = button.closest('.preview-overview');
    var panel = section && section.querySelector('[data-overview-panel]');
    if (!section || !panel) return;
    section.classList.toggle('is-open', open);
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    button.querySelector('.toggle-label').textContent = open ? '收起叙事总览' : '展开叙事总览';
    button.querySelector('.toggle-icon').textContent = open ? '▴' : '▾';
  }
  document.querySelectorAll('[data-toggle-section]').forEach(function(button){
    button.addEventListener('click', function(){
      setOpen(button, button.getAttribute('aria-expanded') !== 'true');
    });
  });
  document.querySelectorAll('[data-toggle-overview]').forEach(function(button){
    button.addEventListener('click', function(){
      setOverview(button, button.getAttribute('aria-expanded') !== 'true');
    });
  });
  document.querySelectorAll('[data-toggle-all]').forEach(function(button){
    button.addEventListener('click', function(){
      var panel = button.closest('[data-panel]') || document;
      var open = button.dataset.toggleAll === 'expand';
      panel.querySelectorAll('[data-toggle-section]').forEach(function(toggle){ setOpen(toggle, open); });
      if (open) panel.querySelectorAll('[data-toggle-overview]').forEach(function(toggle){ setOverview(toggle, true); });
    });
  });
  document.querySelectorAll('[data-tab]').forEach(function(btn){
    btn.addEventListener('click', function(){
      document.querySelectorAll('[data-tab]').forEach(function(b){ b.classList.toggle('active', b === btn); });
      document.querySelectorAll('[data-panel]').forEach(function(p){ p.classList.toggle('active', p.dataset.panel === btn.dataset.tab); });
      window.scrollTo({top:0, behavior:'smooth'});
    });
  });
})();
</script></body></html>`;
}

function involvesChunk(row, chunkId) {
  return [row.chunkId, row.chunkAId, row.chunkBId].filter(Boolean).some((value) => String(value) === String(chunkId));
}

/** Read natural-language Lean review artifacts published under <bookDir>/earth corpus graphy/lean-gate/<gate>/.
 *  Reviews join by content hash (question text/options/key; small-chain content), never by id alone,
 *  so pilot reviews can never leak onto different main-v5 text. */
function readLeanReviewArtifacts(book) {
  const out = { questionByHash: new Map(), smallByHash: new Map(), gates: [] };
  if (!book || !book.outputDir) return out;
  const gateRoot = path.join(path.dirname(book.outputDir), "earth corpus graphy", "lean-gate");
  if (!fs.existsSync(gateRoot)) return out;
  for (const name of fs.readdirSync(gateRoot)) {
    const dir = path.join(gateRoot, name);
    if (!fs.statSync(dir).isDirectory()) continue;
    const nlFile = path.join(dir, "lean-natural-language.jsonl");
    const scFile = path.join(dir, "small-chain-verification.jsonl");
    if (!fs.existsSync(nlFile) && !fs.existsSync(scFile)) continue;
    if (fs.existsSync(nlFile)) for (const r of readJsonl(nlFile)) if (r && r.itemHash) out.questionByHash.set(r.itemHash, { ...r, gateId: name });
    if (fs.existsSync(scFile)) for (const r of readJsonl(scFile)) if (r && r.chainHash) out.smallByHash.set(r.chainHash, { ...r, gateId: name });
    out.gates.push(name);
  }
  return out;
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
  const answerByQuestion = new Map(answers.filter((row) => ["accepted", "completed"].includes(row.status)).map((row) => [String(row.questionId), row]));
  const thinkingByQuestion = new Map(thinking.filter((row) => ["accepted", "completed"].includes(row.status)).map((row) => [String(row.questionId), row]));
  const chunkLogicRows = typeof artifacts.readChunkLogic === "function" ? artifacts.readChunkLogic(book, runId) : [];
  const logicByChunk = new Map((Array.isArray(chunkLogicRows) ? chunkLogicRows : []).map((row) => [String(row.chunkId), row]));
  const segmentChainRows = artifacts.readLatest(book, runId, "segmentChains", "chainSetId").filter((row) => row.status === "accepted");
  const chainsByChunk = new Map(segmentChainRows.map((row) => [String(row.chunkId), new Map((row.chains || []).map((chain) => [String(chain.segmentId), chain]))]));
  const tasksFile = path.join(path.dirname(path.dirname(book.outputDir)), "earth corpus graphy", "runs", runId, "tasks.json");
  const tasks = readJson(tasksFile, { tasks: [] }).tasks || [];
  const sectionLogicRows = readJsonl(path.join(book.outputDir, "step 04-knowledge-questions", runId, "section-logic.jsonl"));
  const sectionQuestionRows = readJsonl(path.join(book.outputDir, "step 04-knowledge-questions", runId, "section-questions.jsonl"));
  const sectionBlockLogicRows = readJsonl(path.join(book.outputDir, "step 04-knowledge-questions", runId, "block-logic.jsonl"));
  const sectionAnswerRows = readJsonl(path.join(book.outputDir, "step 07-answer", runId, "answers.jsonl"));
  const sectionThinkingRows = readJsonl(path.join(book.outputDir, "step 08-thinking", runId, "thinking.jsonl"));
  const sectionLogicByChunk = new Map(sectionLogicRows.map((r) => [String(r.chunkId), r]));
  const sectionQuestionsByChunk = new Map();
  for (const q of sectionQuestionRows) {
    const k = String(q.chunkId);
    if (!sectionQuestionsByChunk.has(k)) sectionQuestionsByChunk.set(k, []);
    sectionQuestionsByChunk.get(k).push(q);
  }
  // Block-level logic (newer runs): one row per inner block, grouped by chunk
  // and handed to the preview together with the chunk's section questions.
  // Missing file → [] so every legacy run keeps rendering unchanged.
  const leanReview = readLeanReviewArtifacts(book);
  const sectionBlockLogicByChunk = new Map();
  for (const row of sectionBlockLogicRows) {
    if (!row || row.chunkId == null) continue;
    const k = String(row.chunkId);
    if (!sectionBlockLogicByChunk.has(k)) sectionBlockLogicByChunk.set(k, []);
    sectionBlockLogicByChunk.get(k).push(row);
  }
  for (const rows of sectionBlockLogicByChunk.values()) {
    rows.sort((a, b) => {
      const ai = Number(a?.blockIndex);
      const bi = Number(b?.blockIndex);
      return (Number.isFinite(ai) ? ai : Number.MAX_SAFE_INTEGER) - (Number.isFinite(bi) ? bi : Number.MAX_SAFE_INTEGER);
    });
  }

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
    const narrativeLogic = logicByChunk.get(String(cid)) || null;
    const withinKnowledge = narrativeLogic
      ? []
      : acceptedForTask(
          "knowledgeChunk",
          cid,
          knowledge.filter((row) => row.chunkId === cid),
          "knowledgeId"
        );
    const withinQuestions = narrativeLogic
      ? questions.filter((row) => row.chunkId === cid && row.questionType !== "cross" && ["accepted", "completed"].includes(row.status))
      : acceptedForTask(
          "questionChunk",
          cid,
          questions.filter((row) => row.questionType !== "cross" && row.chunkId === cid),
          "questionId"
        );
    const chunkCrossKnowledge = crossKnowledge.filter((row) => involvesChunk(row, cid) && ["accepted", "completed"].includes(row.status));
    const chunkCrossQuestions = crossQuestions.filter((row) => involvesChunk(row, cid) && ["accepted", "completed"].includes(row.status));
    const innerDir = path.join(book.outputDir, "previews", "inner-segments", runId);
    const innerFile = path.join(innerDir, `${safeFilename(cid)}.json`);
    const innerData = fs.existsSync(innerFile) ? readJson(innerFile, null) : null;
    const sectionLogic = sectionLogicByChunk.get(String(cid)) || null;
    const blockLogic = sectionBlockLogicByChunk.get(String(cid)) || [];
    const chunkSectionQuestions = sectionQuestionsByChunk.get(String(cid)) || [];
    // Count trap reference answers / Thinking only for questions still present in
    // the chunk. Regenerated block rounds replace their question rows, so stale
    // answers from the replaced section family must not inflate the displayed
    // "陷阱题参考 Thinking / Answer" counts.
    const chunkQuestionIds = new Set(chunkSectionQuestions.map((row) => String(row.questionId || row.id || "")).filter(Boolean));
    const chunkTrapQuestionIds = new Set(chunkSectionQuestions.filter((row) => row.kind === "counterexample").map((row) => String(row.questionId || row.id || "")).filter(Boolean));
    const isAcceptedArtifact = (row) => ["accepted", "completed"].includes(String(row.status || ""));
    const chunkAnswerRows = sectionAnswerRows.filter((row) => String(row.chunkId) === String(cid) && chunkQuestionIds.has(String(row.questionId)) && isAcceptedArtifact(row));
    const chunkThinkingRows = sectionThinkingRows.filter((row) => String(row.chunkId) === String(cid) && chunkQuestionIds.has(String(row.questionId)) && isAcceptedArtifact(row));
    const sectionArtifacts = sectionLogic ? {
      logic: sectionLogic,
      questions: chunkSectionQuestions,
      blockLogic,
      lean: leanReview,
      answerByQuestion: new Map(chunkAnswerRows.map((row) => [String(row.questionId), row])),
      thinkingByQuestion: new Map(chunkThinkingRows.map((row) => [String(row.questionId), row])),
      trapCounts: {
        answers: chunkAnswerRows.filter((row) => chunkTrapQuestionIds.has(String(row.questionId))).length,
        thinking: chunkThinkingRows.filter((row) => chunkTrapQuestionIds.has(String(row.questionId))).length,
      },
    } : null;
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
      narrativeLogic: narrativeLogic && Array.isArray(narrativeLogic.segmentMap) ? narrativeLogic : null,
      chainsBySegment: chainsByChunk.get(String(cid)) || new Map(),
      innerData,
      sectionArtifacts,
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

module.exports = { writeChunkPreviews, chunkPreviewFile, previewHtml, previewOnlyChunkHtml, sourceOnlyPreviewHtml, innerSegmentedPreviewHtml, sectionLogicQuestionsPreviewHtml, readLeanReviewArtifacts, PALETTE, buildReviewRows };

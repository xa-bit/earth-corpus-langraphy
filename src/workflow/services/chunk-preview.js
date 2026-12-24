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
  return `<article class="knowledge-card${color ? " highlighted" : ""}"${color ? ` style="${cardHighlightStyle(color)}"` : ""} data-artifact-kind="knowledge">
    <div class="card-head"><span class="kind-label">${esc(kindLabel)}${number ? ` K${esc(number)}` : ""}</span>${badge(row.knowledgeType || "knowledge")}${badge(row.status)}<span class="mono tiny id-text">${esc(id)}</span></div>
    <div class="proposition">${renderMarkdownWithMath(row.proposition || row.knowledgeText || "")}</div>
    ${row.scientificSignificance ? `<div class="meta">${renderMarkdownWithMath(row.scientificSignificance)}</div>` : ""}
  </article>`;
}

function questionCard(row, answer, thinking, color, number, kindLabel = "问题") {
  const qid = row.questionId || row.id || "";
  return `<article class="question-card${color ? " highlighted" : ""}"${color ? ` style="${cardHighlightStyle(color)}"` : ""} data-artifact-kind="question">
    <div class="card-head"><span class="kind-label">${esc(kindLabel)}${number ? ` Q${esc(number)}` : ""}</span>${badge(row.questionType || "question")}${badge(row.status)}<span class="mono tiny id-text">${esc(qid)}</span></div>
    <div class="question">${renderMarkdownWithMath(row.question || "")}</div>
    ${row.counterexample ? `<div class="meta">Counterexample · ${renderMarkdownWithMath(row.counterexample.falsePremise || row.counterexample.flawType || "")}</div>` : ""}
    <div class="qa-grid">
      <section><h4>Answer</h4>${answer ? `<div class="answer">${renderMarkdownWithMath(answer.answer || "")}</div>` : placeholder("尚无回答 — 占位", "compact")}</section>
      <section><h4>Thinking</h4>${thinking ? `<div class="thinking">${renderMarkdownWithMath(thinking.thinking || "")}</div>` : placeholder("尚无思考 — 占位", "compact")}</section>
    </div>
  </article>`;
}

/** Paragraph metadata used for row alignment, falling back to content blocks if needed. */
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

function questionParagraphIds(row, knowledgeById) {
  const ids = artifactParagraphIds(row);
  if (ids.size) return ids;
  // Older QA records may only point at the knowledge target; inherit its source paragraphs.
  const knowledgeIds = [];
  if (row.knowledgeId) knowledgeIds.push(row.knowledgeId);
  if (Array.isArray(row.knowledgeTargets)) {
    for (const target of row.knowledgeTargets) {
      if (target && target.knowledgeId) knowledgeIds.push(target.knowledgeId);
    }
  }
  for (const knowledgeId of knowledgeIds) {
    const knowledge = knowledgeById.get(knowledgeId);
    if (knowledge) collectParagraphIds(artifactParagraphIds(knowledge), ids);
  }
  return ids;
}

/** Map generated records to the source paragraph row(s) they cite. */
function alignArtifactsToParagraphs(paragraphs, knowledge, questions, knowledgeById) {
  const byParagraph = new Map(paragraphs.map((paragraph) => [paragraph.paragraphId, { knowledge: [], questions: [] }]));
  const unmapped = { knowledge: [], questions: [] };
  for (const row of knowledge) {
    const matched = [...artifactParagraphIds(row)].filter((id) => byParagraph.has(id));
    if (!matched.length) {
      unmapped.knowledge.push(row);
      continue;
    }
    for (const paragraphId of new Set(matched)) byParagraph.get(paragraphId).knowledge.push(row);
  }
  for (const row of questions) {
    const matched = [...questionParagraphIds(row, knowledgeById)].filter((id) => byParagraph.has(id));
    if (!matched.length) {
      unmapped.questions.push(row);
      continue;
    }
    for (const paragraphId of new Set(matched)) byParagraph.get(paragraphId).questions.push(row);
  }
  return { byParagraph, unmapped };
}

function renderArtifactStack(bucket, color, context) {
  const cards = [];
  if (bucket.knowledge.length) {
    for (const row of bucket.knowledge) {
      cards.push(knowledgeCard(row, color, context.knowledgeNumbers.get(row), context.knowledgeKind));
    }
  } else if (bucket.questions.length) {
    cards.push(placeholder("该段落暂无对应知识点 — 占位", "compact"));
  }
  if (bucket.questions.length) {
    for (const row of bucket.questions) {
      cards.push(
        questionCard(
          row,
          context.answerByQuestion.get(String(row.questionId)),
          context.thinkingByQuestion.get(String(row.questionId)),
          color,
          context.questionNumbers.get(row),
          context.questionKind
        )
      );
    }
  } else {
    cards.push(placeholder("该段落尚无对应问题 / QA — 占位", "compact"));
  }
  return `<div class="artifact-stack">${cards.join("\n")}</div>`;
}

function renderAlignedTable({ chunk, paragraphs, knowledge, questions, answerByQuestion, thinkingByQuestion, knowledgeById, mode }) {
  const alignment = alignArtifactsToParagraphs(paragraphs, knowledge, questions, knowledgeById);
  const knowledgeNumbers = new Map(knowledge.map((row, index) => [row, index + 1]));
  const questionNumbers = new Map(questions.map((row, index) => [row, index + 1]));
  const colors = new Map();
  let colorIndex = 0;
  for (const paragraph of paragraphs) {
    const bucket = alignment.byParagraph.get(paragraph.paragraphId);
    if (bucket.knowledge.length || bucket.questions.length) colors.set(paragraph.paragraphId, colorOf(colorIndex++));
  }
  const context = {
    answerByQuestion,
    thinkingByQuestion,
    knowledgeNumbers,
    questionNumbers,
    knowledgeKind: mode === "cross" ? "跨 chunk 知识点" : "知识点",
    questionKind: mode === "cross" ? "跨 chunk 问题" : "问题",
  };
  const rows = [];
  for (const paragraph of paragraphs) {
    const bucket = alignment.byParagraph.get(paragraph.paragraphId);
    const color = colors.get(paragraph.paragraphId) || null;
    const hasArtifacts = Boolean(bucket.knowledge.length || bucket.questions.length);
    const source = `<div class="source-piece${color ? " highlighted" : ""}"${color ? ` style="${sourceHighlightStyle(color)}"` : ""}>${renderMarkdownWithMath(paragraph.text)}</div>`;
    const right = hasArtifacts
      ? renderArtifactStack(bucket, color, context)
      : placeholder("该段落尚无对应知识点或问题 — 占位", "compact");
    rows.push(
      `<tr class="aligned-row${hasArtifacts ? " has-artifacts" : ""}${color ? " highlighted-row" : ""}" data-paragraph-id="${esc(paragraph.paragraphId)}"${color ? ` data-color="${esc(color.bg)}"` : ""}>` +
        `<td class="source-cell">${source}</td>` +
        `<td class="artifact-cell">${right}</td>` +
      `</tr>`
    );
  }
  if (alignment.unmapped.knowledge.length || alignment.unmapped.questions.length) {
    const color = colorOf(colorIndex++);
    const right = renderArtifactStack(alignment.unmapped, color, context);
    rows.push(
      `<tr class="aligned-row has-artifacts highlighted-row unmapped-row" data-unmapped="true" data-color="${esc(color.bg)}">` +
        `<td class="source-cell"><div class="source-piece highlighted" style="${sourceHighlightStyle(color)}"><em>未定位到具体段落 — 占位</em></div></td>` +
        `<td class="artifact-cell">${right}</td>` +
      `</tr>`
    );
  }
  const columnLabel = mode === "cross" ? "原文段落（当前 chunk）" : "原文段落";
  const rightLabel = mode === "cross" ? "跨 chunk 知识点 / 问题 · Answer / Thinking" : "知识点 / Chunk 内问题 · Answer / Thinking";
  return `<div class="alignment-card">
    <table class="alignment-table" data-align-table="${esc(mode)}">
      <colgroup><col style="width:50%;"><col style="width:50%;"></colgroup>
      <thead><tr>
        <th>${columnLabel} <span class="th-count">${paragraphs.length} 段</span></th>
        <th>${rightLabel} <span class="th-count">${knowledge.length} 知识点 · ${questions.length} 问题</span></th>
      </tr></thead>
      <tbody>
${rows.join("\n")}
      </tbody>
    </table>
  </div>`;
}

function partnerSourceBlocks(partnerIds, chunksById) {
  return [...partnerIds]
    .map((id) => chunksById.get(id))
    .filter(Boolean)
    .map((partner) => {
      const paragraphs = sourceParagraphs(partner)
        .map((paragraph) => `<div class="partner-paragraph">${renderMarkdownWithMath(paragraph.text)}</div>`)
        .join("\n");
      return `<details class="partner"><summary>相关 chunk #${esc(partner.order)} — ${esc(partner.title || "(untitled)")}（${sourceParagraphs(partner).length} 段）</summary><div class="partner-source">${paragraphs}</div></details>`;
    })
    .join("\n");
}

function previewHtml({ book, runId, chunk, chunksById, withinKnowledge, crossKnowledge, withinQuestions, crossQuestions, answerByQuestion, thinkingByQuestion, knowledgeById }) {
  const paragraphs = sourceParagraphs(chunk);
  const partnerIds = new Set();
  for (const row of [...crossKnowledge, ...crossQuestions]) {
    for (const id of [row.chunkAId, row.chunkBId]) if (id && id !== chunk.chunkId) partnerIds.add(id);
  }
  const partners = partnerSourceBlocks(partnerIds, chunksById);
  const legend = `<p class="legend">🎨 同一段落与右侧生成的<strong>知识点 / 问题 / Answer / Thinking</strong>使用同一交替高亮色；颜色按出现顺序循环 8 色（黄 · 绿 · 蓝 · 紫 · 橙 · 青 · 棕 · 灰蓝）。左右同在一张表中、顶部对齐，整个预览在同一页面滚动；未生成的项保留占位符。</p>`;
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
.source-piece > :first-child { margin-top:0; } .source-piece > :last-child { margin-bottom:0; }
.source-piece p { margin:7px 0; } .source-piece h1 { font-size:22px; } .source-piece h2 { font-size:20px; } .source-piece h3 { font-size:17px; } .source-piece h4 { font-size:15px; }
.source-piece ul, .source-piece ol { margin:8px 0 8px 22px; }
.source-piece code { white-space:pre-wrap; }
.artifact-stack { display:grid; gap:10px; }
.knowledge-card, .question-card { padding:9px 10px; margin:0; background:#fff; box-shadow:0 1px 4px rgba(0,0,0,.10); border-radius:6px; min-width:0; }
.knowledge-card > :first-child, .question-card > :first-child { margin-top:0; }
.card-head { display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:4px; }
.kind-label { font-size:11px; color:#667085; font-weight:700; }
.id-text { color:#667085; overflow-wrap:anywhere; }
.proposition, .question { font-weight:650; margin-top:4px; overflow-wrap:anywhere; }
.answer, .thinking { overflow-wrap:anywhere; font-size:13px; }
.proposition p, .question p, .answer p, .thinking p, .meta p { margin:5px 0; }
.badge { border-radius:999px; padding:2px 8px; background:rgba(255,255,255,.55); color:#475467; font-size:11px; }
.qa-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:4px; } .qa-grid section { min-width:0; }
.placeholder { border:1px dashed #cbd5e1; border-radius:8px; color:#7c899b; padding:10px 12px; background:rgba(255,255,255,.55); font-size:13px; }
.placeholder.compact { padding:6px 9px; font-size:12px; }
.katex-display, math[display="block"] { display:block; overflow-x:auto; overflow-y:hidden; margin:10px 0; } .katex, math { font-size:1.03em; }
.partners { margin-top:12px; display:grid; gap:8px; } .partner { background:#fff; border:1px solid var(--line); border-radius:10px; padding:10px 12px; } .partner summary { cursor:pointer; color:var(--accent); font-weight:600; }
.partner-source { margin-top:10px; } .partner-paragraph { padding:8px 10px; border-top:1px solid var(--line); } .partner-paragraph > :first-child { margin-top:0; } .partner-paragraph > :last-child { margin-bottom:0; }
@media(max-width:640px){ header { position:static; padding:14px 16px 10px; } main { padding:12px 12px 32px; } .alignment-table th, .alignment-table td { padding:10px; } .qa-grid { grid-template-columns:1fr; } }
</style></head>
<body>
<header><h1>${esc(book.bookId)} — Chunk #${esc(chunk.order)}</h1><div class="meta">${esc(chunk.title || "(untitled)")} · ${esc(chunk.chunkId)} · ${esc(chunk.charLen || "")} chars · run ${esc(runId)}</div>
<div class="tabs"><button type="button" data-tab="within" class="active">Chunk 内问题</button><button type="button" data-tab="cross">跨 chunk 问题</button></div></header>
<main>
${legend}
<section class="panel active" data-panel="within">
${renderAlignedTable({ chunk, paragraphs, knowledge: withinKnowledge, questions: withinQuestions, answerByQuestion, thinkingByQuestion, knowledgeById, mode: "within" })}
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

module.exports = { writeChunkPreviews, chunkPreviewFile, previewHtml, PALETTE, alignArtifactsToParagraphs };

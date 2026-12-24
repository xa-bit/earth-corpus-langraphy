"use strict";

const fs = require("fs");
const path = require("path");
const artifacts = require("../stages/artifacts");
const { safeFilename, readJson } = require("./store");
const { renderMarkdownWithMath } = require("../../web/server/markdown");

function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function placeholder(label) {
  return `<div class="placeholder">${esc(label)}</div>`;
}

function badge(value) {
  const text = String(value || "record");
  return `<span class="badge">${esc(text)}</span>`;
}

function knowledgeCard(row) {
  return `<article class="knowledge-card">
    <div class="row"><strong>${esc(row.knowledgeType || "knowledge")}</strong>${badge(row.status)}<span class="mono tiny">${esc(row.knowledgeId || "")}</span></div>
    <div class="proposition">${renderMarkdownWithMath(row.proposition || row.knowledgeText || "")}</div>
    ${row.scientificSignificance ? `<div class="meta">${renderMarkdownWithMath(row.scientificSignificance)}</div>` : ""}
  </article>`;
}

function questionCard(row, answer, thinking) {
  const qid = row.questionId || row.id || "";
  return `<article class="question-card">
    <div class="row"><strong>${esc(row.questionType || "question")}</strong>${badge(row.status)}<span class="mono tiny">${esc(qid)}</span></div>
    <div class="question">${renderMarkdownWithMath(row.question || "")}</div>
    ${row.counterexample ? `<div class="meta">Counterexample · ${renderMarkdownWithMath(row.counterexample.falsePremise || row.counterexample.flawType || "")}</div>` : ""}
    <div class="qa-grid">
      <section><h4>Answer</h4>${answer ? `<div class="answer">${renderMarkdownWithMath(answer.answer || "")}</div>` : placeholder("尚无回答 — 占位")}</section>
      <section><h4>Thinking</h4>${thinking ? `<div class="thinking">${renderMarkdownWithMath(thinking.thinking || "")}</div>` : placeholder("尚无思考 — 占位")}</section>
    </div>
  </article>`;
}

function sourcePanel(chunk) {
  return `<section class="source-panel">
    <div class="panel-head"><h2>原文</h2><span class="mono small">${esc(chunk.chunkId)}</span></div>
    <div class="source-meta">${esc([...(chunk.chapterPath || []), ...(chunk.titlePath || [])].filter(Boolean).join(" → "))} · ${esc(chunk.charLen || "")} chars</div>
    <div class="source-text">${renderMarkdownWithMath(chunk.content || "")}</div>
  </section>`;
}

function previewHtml({ book, runId, chunk, chunksById, withinKnowledge, crossKnowledge, withinQuestions, crossQuestions, answerByQuestion, thinkingByQuestion }) {
  const list = (rows, render, emptyText) => rows.length ? rows.map(render).join("\n") : placeholder(emptyText);
  const partnerIds = new Set();
  for (const row of [...crossKnowledge, ...crossQuestions]) {
    for (const id of [row.chunkAId, row.chunkBId]) if (id && id !== chunk.chunkId) partnerIds.add(id);
  }
  const partnerBlocks = [...partnerIds]
    .map((id) => chunksById.get(id))
    .filter(Boolean)
    .map((partner) => `<details class="partner"><summary>相关 chunk #${esc(partner.order)} — ${esc(partner.title || "(untitled)")}</summary><div class="source-text">${renderMarkdownWithMath(partner.content || "")}</div></details>`)
    .join("\n");

  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Chunk Preview — ${esc(book.bookId)} #${esc(chunk.order)}</title>
<style>
:root { --ink:#132033; --muted:#667085; --line:#dce5ee; --bg:#f4f7fb; --panel:#fff; --accent:#2563eb; --green:#067647; --amber:#b54708; --red:#b42318; }
* { box-sizing:border-box; } body { margin:0; background:var(--bg); color:var(--ink); font:14px/1.55 Inter,"PingFang SC","Microsoft YaHei",Arial,sans-serif; }
header { padding:18px 24px 12px; background:#fff; border-bottom:1px solid var(--line); position:sticky; top:0; z-index:2; }
h1 { margin:0 0 5px; font-size:22px; } h2 { margin:0 0 8px; font-size:18px; } h3 { margin:16px 0 8px; font-size:15px; } h4 { margin:10px 0 4px; font-size:12px; color:var(--muted); text-transform:uppercase; letter-spacing:.05em; }
.meta,.small { color:var(--muted); } .tiny { font-size:11px; } .mono { font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; } .row { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
.tabs { display:flex; gap:8px; margin-top:14px; } .tabs button { border:1px solid #c9d5e4; background:#fff; border-radius:10px; padding:8px 14px; cursor:pointer; font-weight:600; } .tabs button.active { background:var(--accent); color:#fff; border-color:var(--accent); }
main { padding:16px 24px 48px; max-width:1900px; margin:0 auto; } .panel { display:none; } .panel.active { display:block; }
.two-col { display:grid; grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr); gap:16px; align-items:start; }
.katex-display, math[display="block"] { display:block; overflow-x:auto; overflow-y:hidden; margin:10px 0; } .katex, math { font-size:1.03em; } .source-text h1 { font-size:22px; } .source-text h2 { font-size:20px; } .source-text h3 { font-size:17px; } .source-text h4 { font-size:15px; } .source-text p { margin:8px 0; } .source-text ul, .source-text ol { margin:8px 0 8px 22px; } .source-text code { white-space:pre-wrap; }
.card { background:#fff; border:1px solid var(--line); border-radius:14px; padding:16px; box-shadow:0 8px 24px rgba(16,24,40,.04); }
.source-panel { position:sticky; top:132px; } .panel-head { display:flex; justify-content:space-between; gap:12px; align-items:baseline; } .source-meta { color:var(--muted); font-size:12px; margin-bottom:10px; }
.source-text { overflow-wrap:anywhere; max-height:calc(100vh - 210px); overflow:auto; background:#f8fafc; border:1px solid #e4e7ec; border-radius:10px; padding:12px; font-size:14px; line-height:1.58; margin:0; }
.right-col { display:grid; gap:14px; } .block-title { font-size:17px; margin:0 0 8px; } .knowledge-card,.question-card { border:1px solid var(--line); border-radius:12px; padding:12px; margin-bottom:10px; background:#fff; }
.proposition,.question { font-weight:600; margin-top:5px; overflow-wrap:anywhere; } .answer,.thinking { overflow-wrap:anywhere; font-size:13px; } .proposition p,.question p,.answer p,.thinking p,.meta p { margin:5px 0; }
.badge { border-radius:999px; padding:2px 8px; background:#f2f4f7; color:#475467; font-size:11px; } .qa-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; } .qa-grid section { min-width:0; }
.placeholder { border:1px dashed #cbd5e1; border-radius:10px; color:#98a2b3; padding:16px; background:#fbfcfe; } .partner { margin-top:8px; } .partner summary { cursor:pointer; color:var(--accent); }
@media(max-width:1100px){ .two-col { grid-template-columns:1fr; } .source-panel { position:static; } .source-text { max-height:420px; } .qa-grid { grid-template-columns:1fr; } }
</style></head>
<body>
<header><h1>${esc(book.bookId)} — Chunk #${esc(chunk.order)}</h1><div class="meta">${esc(chunk.title || "(untitled)")} · ${esc(chunk.chunkId)} · ${esc(chunk.charLen || "")} chars · run ${esc(runId)}</div>
<div class="tabs"><button type="button" data-tab="within" class="active">Chunk 内问题</button><button type="button" data-tab="cross">跨 chunk 问题</button></div></header>
<main>
<section class="panel active" data-panel="within"><div class="two-col">
${sourcePanel(chunk)}
<div class="right-col">
<section class="card"><h2 class="block-title">知识点 (${withinKnowledge.length})</h2>${list(withinKnowledge, knowledgeCard, "尚无知识点 — 占位")}</section>
<section class="card"><h2 class="block-title">Chunk 内问题 / 问答 / 思考 (${withinQuestions.length})</h2>${list(withinQuestions, (q) => questionCard(q, answerByQuestion.get(q.questionId), thinkingByQuestion.get(q.questionId)), "尚无 chunks 内问题 — 占位")}</section>
</div></div></section>
<section class="panel" data-panel="cross"><div class="two-col">
<div>${sourcePanel(chunk)}${partnerBlocks}</div>
<div class="right-col">
<section class="card"><h2 class="block-title">跨 chunk 知识点 (${crossKnowledge.length})</h2>${list(crossKnowledge, knowledgeCard, "尚无跨 chunk 知识点 — 占位")}</section>
<section class="card"><h2 class="block-title">跨 chunk 问题 / 问答 / 思考 (${crossQuestions.length})</h2>${list(crossQuestions, (q) => questionCard(q, answerByQuestion.get(q.questionId), thinkingByQuestion.get(q.questionId)), "尚无跨 chunk 问题 — 占位")}</section>
</div></div></section>
</main>
<script>
(function(){document.querySelectorAll('[data-tab]').forEach(function(btn){btn.addEventListener('click',function(){document.querySelectorAll('[data-tab]').forEach(function(b){b.classList.toggle('active',b===btn)});document.querySelectorAll('[data-panel]').forEach(function(p){p.classList.toggle('active',p.dataset.panel===btn.dataset.tab)});window.scrollTo({top:0,behavior:'smooth'});});});
})();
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

module.exports = { writeChunkPreviews, chunkPreviewFile, previewHtml };

"use strict";

const path = require("path");
const artifacts = require("../stages/artifacts");
const { writeTextFile } = require("../stages/artifacts");
const { overviewPath } = require("../paths");
const { latestBy, readJsonl } = require("../services/store");

const QUESTION_COLORS = {
  basic: "#2E90FA",
  single: "#7A5AF8",
  cross: "#F79009",
};

const ROW_BG = ["#FFFFFF", "#F8FAFC", "#FFFFFF", "#F8FAFC", "#FFFFFF", "#F8FAFC"];

function textOrEmpty(v) {
  return v == null ? "" : String(v);
}

function statusAccepted(q) {
  return q && (q.status === "accepted" || q.status === "completed");
}

function labelForQuestion(q) {
  if (q.counterexample) return "Counterexample single question";
  const base = q.questionType === "cross" ? "Cross-chunk question" : q.questionType === "basic" ? "Basic question" : "Single knowledge-point question";
  return base;
}

function classificationLabel(q) {
  const subjects = q && q.classification && Array.isArray(q.classification.subjects) ? q.classification.subjects : [];
  if (!subjects.length) return "";
  const parts = [];
  for (const s of subjects) {
    parts.push(`${s.l1}${s.l2s && s.l2s.length ? ` / ${s.l2s.join(", ")}` : ""}`);
  }
  return `<div style="font-size:11px;color:#667085;margin:2px 0 4px;">Subjects: ${parts.map((p) => escapeHtml(p)).join(" · ")}</div>`;
}

function escapeHtml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

class OverviewService {
  constructor(context) {
    this.context = context;
    this.runId = context.runId;
    this.wiki = context.prompts.wikiOverview;
  }

  _md(text) {
    try {
      return this.wiki.mdToHtml(String(text || ""));
    } catch {
      return `<pre style="white-space:pre-wrap;">${escapeHtml(text)}</pre>`;
    }
  }

  _allChunks() {
    const map = new Map();
    for (const space of this.context.books) {
      for (const chunk of artifacts.readChunks(space, this.runId)) map.set(chunk.chunkId, { chunk, space });
    }
    return map;
  }

  _questionCard(question, answer, thinking, finalRow) {
    const color = QUESTION_COLORS[question.questionType] || "#667085";
    const ans = (finalRow && finalRow.answer) || (answer && answer.answer) || "";
    const think = (finalRow && finalRow.thinking) || (thinking && thinking.thinking) || "";
    const parts = [];
    parts.push(`<div style="border-left:4px solid ${color};padding:6px 10px;margin:8px 0;background:#FFFFFF;border-radius:0 6px 6px 0;">`);
    parts.push(`<div style="font-size:11px;font-weight:700;color:${color};text-transform:uppercase;letter-spacing:.03em;">${escapeHtml(labelForQuestion(question))}</div>`);
    parts.push(classificationLabel(question));
    parts.push(`<div style="font-weight:600;margin:4px 0;">${this._md(question.question)}</div>`);
    if (question.counterexample) {
      const ce = question.counterexample;
      parts.push(
        `<div style="font-size:11px;color:#B42318;margin:4px 0;padding-left:8px;border-left:3px solid #F04438;"><b>Counterexample annotation (internal):</b> ${escapeHtml(ce.flawType || "false_premise")} — ${escapeHtml(ce.falsePremise || "")}<br><b>Expected correction:</b> ${escapeHtml(ce.expectedCorrection || "")}</div>`
      );
    }
    const ceEval = (finalRow && finalRow.counterexampleEvaluation) || (answer && answer.counterexampleEvaluation);
    if (question.counterexample && ceEval) {
      const detectedLabel = ceEval.detectedInAnswer === true
        ? "detected"
        : ceEval.detectedInAnswer === false
          ? "not detected"
          : "not evaluated";
      parts.push(
        `<div style="font-size:11px;color:${ceEval.detectedInAnswer === true ? "#067647" : ceEval.detectedInAnswer === false ? "#B42318" : "#667085"};margin:4px 0;"><b>Answer detection:</b> ${detectedLabel}</div>`
      );
    }
    if (ans) parts.push(`<div style="margin-top:6px;padding-top:6px;border-top:1px dashed #D0D5DD;"><div style="font-size:11px;font-weight:700;color:#0E9384;">Answer</div>${this._md(ans)}</div>`);
    if (think) parts.push(`<div style="margin-top:6px;padding-top:6px;border-top:1px dashed #D0D5DD;"><div style="font-size:11px;font-weight:700;color:#DD2590;">Thinking</div>${this._md(think)}</div>`);
    parts.push("</div>");
    return parts.join("");
  }

  _knowledgeCard(knowledge, questions, answersById, thinkingById, finalsById) {
    const parts = [];
    parts.push(`<div style="margin:8px 0;padding:8px 10px;background:#F9FAFB;border:1px solid #EAECF0;border-radius:8px;">`);
    parts.push(`<div style="font-size:11px;font-weight:700;color:#344054;text-transform:uppercase;letter-spacing:.03em;">Knowledge point</div>`);
    parts.push(`<div style="margin-top:3px;font-weight:600;">${this._md(knowledge.proposition)}</div>`);
    if (knowledge.sourceParagraphs && knowledge.sourceParagraphs.length > 1) {
      parts.push(`<div style="font-size:10px;color:#667085;margin-top:3px;">Source paragraphs: ${knowledge.sourceParagraphs.map((p) => escapeHtml(p.paragraphId)).join(", ")}</div>`);
    }
    for (const q of questions) {
      parts.push(this._questionCard(q, answersById.get(q.questionId), thinkingById.get(q.questionId), finalsById.get(q.questionId)));
    }
    parts.push("</div>");
    return parts.join("");
  }

  _bookData(bookSpace) {
    const chunks = artifacts.readChunks(bookSpace, this.runId);
    const knowledge = artifacts.readKnowledge(bookSpace, this.runId).filter((k) => k.status === "accepted");
    const questions = artifacts.readQuestions(bookSpace, this.runId).filter(
      (q) => statusAccepted(q) && (q.questionType === "basic" || q.questionType === "single")
    );
    const answers = artifacts.readAnswers(bookSpace, this.runId);
    const thinking = artifacts.readThinking(bookSpace, this.runId);
    const finals = artifacts.readFinalQA(bookSpace, this.runId);
    const byKey = (rows, key = "questionId") => new Map(rows.map((r) => [String(r[key]), r]));
    const answersById = byKey(answers);
    const thinkingById = byKey(thinking);
    const finalsById = byKey(finals);
    const questionByKnowledge = new Map();
    for (const q of questions) {
      if (!q.knowledgeId) continue;
      if (!questionByKnowledge.has(q.knowledgeId)) questionByKnowledge.set(q.knowledgeId, []);
      questionByKnowledge.get(q.knowledgeId).push(q);
    }
    const knowledgeByChunk = new Map();
    for (const k of knowledge) {
      if (!knowledgeByChunk.has(k.chunkId)) knowledgeByChunk.set(k.chunkId, []);
      knowledgeByChunk.get(k.chunkId).push(k);
    }
    return { chunks, knowledge, questions, answersById, thinkingById, finalsById, questionByKnowledge, knowledgeByChunk };
  }

  _renderBookOverview(bookSpace) {
    const data = this._bookData(bookSpace);
    const lines = [];
    lines.push(`# ${bookSpace.bookId} — Knowledge and QA Overview`, "");
    lines.push(`Run: \`${this.runId}\` · Updated: ${new Date().toISOString()}`, "");
    lines.push("Left: source text in chapter/chunk order. Right: knowledge points, questions, answers and thinking currently available. Missing downstream items are omitted, not shown as empty fields.", "");
    lines.push(`Cross-chunk view: [overview-cross-chunks.md](overview-cross-chunks.md)`, "");
    if (!data.chunks.length) {
      lines.push("> No chunks are available yet for this run.", "");
    }
    for (const chunk of data.chunks) {
      lines.push(`<!-- chunk:${chunk.chunkId}:start -->`);
      lines.push(`## ${chunk.title || chunk.chunkId}`, "");
      if (chunk.headingPath && chunk.headingPath.length) {
        lines.push(`*Path: ${chunk.headingPath.map(escapeHtml).join(" → ")}*`, "");
      }
      const paragraphs = Array.isArray(chunk.paragraphs) ? chunk.paragraphs : [];
      const knowledgeForChunk = data.knowledgeByChunk.get(chunk.chunkId) || [];
      const byParagraph = new Map();
      for (const k of knowledgeForChunk) {
        const first = (k.sourceParagraphs && k.sourceParagraphs[0] && k.sourceParagraphs[0].paragraphId) || null;
        const pid = first || (paragraphs[0] && paragraphs[0].paragraphId) || "__unmapped__";
        if (!byParagraph.has(pid)) byParagraph.set(pid, []);
        byParagraph.get(pid).push(k);
      }
      lines.push('<table style="width:100%;table-layout:fixed;border-collapse:collapse;font-size:13px;">');
      lines.push('<colgroup><col style="width:50%"><col style="width:50%"></colgroup>');
      lines.push('<thead><tr><th style="text-align:left;padding:6px 10px;border-bottom:2px solid #D0D5DD;">Source text</th><th style="text-align:left;padding:6px 10px;border-bottom:2px solid #D0D5DD;">Knowledge, questions, thinking, answers</th></tr></thead>');
      lines.push("<tbody>");
      const rows = paragraphs.length ? paragraphs : [{ paragraphId: "__empty__", text: "" }];
      rows.forEach((p, idx) => {
        const bg = ROW_BG[idx % ROW_BG.length];
        const ks = byParagraph.get(p.paragraphId) || [];
        const left = this._md(p.text || "");
        let right = "";
        for (const k of ks) {
          right += this._knowledgeCard(
            k,
            data.questionByKnowledge.get(k.knowledgeId) || [],
            data.answersById,
            data.thinkingById,
            data.finalsById
          );
        }
        if (!right && p.paragraphId === "__empty__") right = "";
        lines.push(
          `<tr style="background:${bg};vertical-align:top;"><td style="padding:10px 12px 10px 0;border-bottom:1px solid #EAECF0;overflow-wrap:anywhere;">${left}</td><td style="padding:10px 0 10px 12px;border-bottom:1px solid #EAECF0;overflow-wrap:anywhere;">${right}</td></tr>`
        );
      });
      // Knowledge whose source paragraph was not found in the chunk's paragraph list.
      const mapped = new Set([...byParagraph.keys()]);
      if (mapped.has("__unmapped__")) {
        const ks = byParagraph.get("__unmapped__");
        lines.push(
          `<tr style="background:#FFF7ED;vertical-align:top;"><td style="padding:10px 12px 10px 0;border-bottom:1px solid #EAECF0;"><em>(source paragraph not resolved)</em></td><td style="padding:10px 0 10px 12px;border-bottom:1px solid #EAECF0;">${ks
            .map((k) => this._knowledgeCard(k, data.questionByKnowledge.get(k.knowledgeId) || [], data.answersById, data.thinkingById, data.finalsById))
            .join("")}</td></tr>`
        );
      }
      lines.push("</tbody></table>", "");
      lines.push(`<!-- chunk:${chunk.chunkId}:end -->`, "");
    }
    return lines.join("\n");
  }

  refreshBook(bookId) {
    const space = this.context.bookSpace(bookId);
    const text = this._renderBookOverview(space);
    writeTextFile(overviewPath(space, "normal"), text);
    return overviewPath(space, "normal");
  }

  _crossData(bookId) {
    const chunksById = this._allChunks();
    const spaces = this.context.spaces;
    const crossRecords = [];
    for (const space of spaces) {
      for (const record of artifacts.readCrossKnowledge(space, this.runId)) {
        if (!record) continue;
        if (space.id === bookId || (record.bookIds && record.bookIds.includes(bookId))) {
          crossRecords.push({ record, space });
        }
      }
    }
    // canonical storage only: keep latest crossKnowledgeId once
    const unique = new Map();
    for (const item of [...crossRecords].sort((a, b) => (a.space.id === bookId ? -1 : 1))) {
      if (!unique.has(item.record.crossKnowledgeId)) unique.set(item.record.crossKnowledgeId, item);
    }
    const grouped = new Map();
    for (const item of unique.values()) {
      const rec = item.record;
      if (!grouped.has(rec.pairId)) grouped.set(rec.pairId, { pairId: rec.pairId, records: [], spaces: new Set() });
      grouped.get(rec.pairId).records.push(item);
    }
    const questionMapsBySpace = new Map();
    const answerMapsBySpace = new Map();
    const thinkingMapsBySpace = new Map();
    const finalMapsBySpace = new Map();
    for (const space of spaces) {
      questionMapsBySpace.set(space.id, new Map(artifacts.readQuestions(space, this.runId).map((q) => [q.questionId, q])));
      answerMapsBySpace.set(space.id, new Map(artifacts.readAnswers(space, this.runId).map((a) => [a.questionId, a])));
      thinkingMapsBySpace.set(space.id, new Map(artifacts.readThinking(space, this.runId).map((t) => [t.questionId, t])));
      finalMapsBySpace.set(space.id, new Map(artifacts.readFinalQA(space, this.runId).map((f) => [f.questionId, f])));
    }
    return { chunksById, grouped, questionMapsBySpace, answerMapsBySpace, thinkingMapsBySpace, finalMapsBySpace };
  }

  _renderCrossOverview(bookId) {
    const data = this._crossData(bookId);
    const lines = [];
    lines.push(`# ${bookId} — Cross-chunk Overview`, "");
    lines.push(`Run: \`${this.runId}\` · Updated: ${new Date().toISOString()}`, "");
    lines.push("Three columns: Chunk A source, Chunk B source, generated cross-chunk knowledge/questions. Cross-book records are stored canonically in the cross-book space; a cross-book QA appears here in both participating books but is counted once in the overall statistics.", "");
    lines.push(`Book overview: [overview.md](overview.md)`, "");
    if (!data.grouped.size) {
      lines.push("> No accepted cross-chunk knowledge is available yet for this run.", "");
    }
    for (const group of data.grouped.values()) {
      const first = group.records[0].record;
      const chunkA = data.chunksById.get(first.chunkAId)?.chunk || null;
      const chunkB = data.chunksById.get(first.chunkBId)?.chunk || null;
      lines.push(`<!-- pair:${group.pairId}:start -->`);
      lines.push(`## ${chunkA?.title || first.chunkAId} × ${chunkB?.title || first.chunkBId}`, "");
      lines.push(`*Pair: \`${group.pairId}\`${first.canonicalSpaceId === "cross-book" ? " · cross-book canonical record" : ""}*`, "");
      lines.push('<table style="width:100%;table-layout:fixed;border-collapse:collapse;font-size:13px;">');
      lines.push('<colgroup><col style="width:33%"><col style="width:33%"><col style="width:34%"></colgroup>');
      lines.push('<thead><tr><th style="text-align:left;padding:6px 8px;border-bottom:2px solid #D0D5DD;">Chunk A source</th><th style="text-align:left;padding:6px 8px;border-bottom:2px solid #D0D5DD;">Chunk B source</th><th style="text-align:left;padding:6px 8px;border-bottom:2px solid #D0D5DD;">Cross-chunk generation</th></tr></thead>');
      lines.push("<tbody>");
      group.records.forEach((item, idx) => {
        const rec = item.record;
        const spaceId = rec.canonicalSpaceId || item.space.id;
        const qMap = data.questionMapsBySpace.get(spaceId) || new Map();
        const aMap = data.answerMapsBySpace.get(spaceId) || new Map();
        const tMap = data.thinkingMapsBySpace.get(spaceId) || new Map();
        const fMap = data.finalMapsBySpace.get(spaceId) || new Map();
        const questions = [...qMap.values()].filter(
          (q) => statusAccepted(q) && q.crossKnowledgeId === rec.crossKnowledgeId && q.questionType === "cross"
        );
        const left = (rec.sourceParagraphsA || []).map((p) => this._md(p.text || p.sourceText || "")).join("");
        const middle = (rec.sourceParagraphsB || []).map((p) => this._md(p.text || p.sourceText || "")).join("");
        const rightParts = [];
        rightParts.push(`<div style="border-left:4px solid #7A5AF8;padding:6px 10px;margin:6px 0;background:#FFFFFF;border-radius:0 6px 6px 0;">`);
        rightParts.push(`<div style="font-size:11px;font-weight:700;color:#7A5AF8;text-transform:uppercase;">Cross-chunk knowledge</div>`);
        rightParts.push(`<div style="font-weight:600;margin-top:3px;">${this._md(rec.proposition)}</div>`);
        if (rec.integrationMechanism) rightParts.push(`<div style="margin-top:4px;color:#475467;">${this._md(rec.integrationMechanism)}</div>`);
        rightParts.push("</div>");
        for (const q of questions) {
          rightParts.push(this._questionCard(q, aMap.get(q.questionId), tMap.get(q.questionId), fMap.get(q.questionId)));
        }
        const bg = ROW_BG[idx % ROW_BG.length];
        lines.push(
          `<tr style="background:${bg};vertical-align:top;"><td style="padding:10px 8px 10px 0;border-bottom:1px solid #EAECF0;overflow-wrap:anywhere;">${left}</td><td style="padding:10px 8px;border-bottom:1px solid #EAECF0;overflow-wrap:anywhere;">${middle}</td><td style="padding:10px 0 10px 8px;border-bottom:1px solid #EAECF0;overflow-wrap:anywhere;">${rightParts.join("")}</td></tr>`
        );
      });
      lines.push("</tbody></table>", "");
      lines.push(`<!-- pair:${group.pairId}:end -->`, "");
    }
    return lines.join("\n");
  }

  refreshCross(bookId) {
    const space = this.context.bookSpace(bookId);
    const text = this._renderCrossOverview(bookId);
    writeTextFile(overviewPath(space, "cross"), text);
    return overviewPath(space, "cross");
  }

  refreshCrossGlobal() {
    const crossSpace = this.context.crossSpace;
    const text = this._renderCrossOverview("cross-book");
    writeTextFile(overviewPath(crossSpace, "cross"), text);
    return overviewPath(crossSpace, "cross");
  }

  refreshAll() {
    for (const book of this.context.books) {
      this.refreshBook(book.id);
      this.refreshCross(book.id);
    }
    this.refreshCrossGlobal();
  }

  refreshForQuestion(question) {
    if (!question) return;
    const spaceId = question.canonicalSpaceId || question.spaceId;
    if (!spaceId) return;
    if (spaceId === "cross-book") {
      for (const bookId of question.bookIds || []) {
        this.refreshCross(bookId);
      }
      this.refreshCrossGlobal();
      return;
    }
    if (question.questionType === "cross") {
      this.refreshCross(spaceId);
    } else {
      this.refreshBook(spaceId);
    }
  }
}

module.exports = { OverviewService };

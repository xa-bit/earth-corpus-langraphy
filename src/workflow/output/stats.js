"use strict";

const fs = require("fs");
const path = require("path");
const { barChartSvg } = require("./charts");
const { ensureDir, writeJson, writeText, readJsonl, latestBy, readJson } = require("../services/store");
const { stepFile, statisticsDir } = require("../paths");
const artifacts = require("../stages/artifacts");
const { estimateTokens } = require("../services/llm");

function pct(value, total) {
  if (!total) return 0;
  return Math.round((value / total) * 1000) / 10;
}

function quantile(sorted, q) {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  return sorted[base];
}

function summary(values) {
  const nums = values.map(Number).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (!nums.length) return { count: 0, mean: 0, median: 0, min: 0, max: 0, p25: 0, p75: 0, p90: 0 };
  const sum = nums.reduce((a, b) => a + b, 0);
  return {
    count: nums.length,
    mean: Math.round((sum / nums.length) * 10) / 10,
    median: Math.round(quantile(nums, 0.5) * 10) / 10,
    min: nums[0],
    max: nums[nums.length - 1],
    p25: Math.round(quantile(nums, 0.25) * 10) / 10,
    p75: Math.round(quantile(nums, 0.75) * 10) / 10,
    p90: Math.round(quantile(nums, 0.9) * 10) / 10,
  };
}

function histogram(values, bins = 10) {
  const nums = values.map(Number).filter((n) => Number.isFinite(n));
  if (!nums.length) return [];
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  if (max === min) return [{ label: `${min}`, value: nums.length }];
  const width = (max - min) / bins;
  const counts = Array.from({ length: bins }, () => 0);
  for (const n of nums) {
    const idx = Math.min(bins - 1, Math.floor((n - min) / width));
    counts[idx]++;
  }
  return counts.map((value, i) => ({
    label: `${Math.round(min + i * width)}–${Math.round(min + (i + 1) * width)}`,
    value,
  }));
}

function countMap(items, keyFn) {
  const map = new Map();
  for (const item of items) {
    for (const key of keyFn(item) || []) {
      if (key == null || key === "") continue;
      map.set(String(key), (map.get(String(key)) || 0) + 1);
    }
  }
  return Object.fromEntries([...map.entries()].sort((a, b) => b[1] - a[1]));
}

function subjectCounts(questions) {
  const l1 = new Map();
  const l2 = new Map();
  const typeCounts = new Map();
  let tagged = 0;
  let finalTagged = 0;
  for (const q of questions) {
    typeCounts.set(q.questionType || "unknown", (typeCounts.get(q.questionType || "unknown") || 0) + 1);
    const cls = q.classification;
    if (!cls || !Array.isArray(cls.subjects) || !cls.subjects.length) continue;
    tagged++;
    if (q.finalStatus === "completed" || q.status === "completed") finalTagged++;
    for (const s of cls.subjects) {
      if (s.l1) l1.set(s.l1, (l1.get(s.l1) || 0) + 1);
      for (const l2Label of s.l2s || []) if (l2Label) l2.set(l2Label, (l2.get(l2Label) || 0) + 1);
    }
  }
  const sortMap = (m) => Object.fromEntries([...m.entries()].sort((a, b) => b[1] - a[1]));
  return {
    counting: "Label assignments (a question with multiple labels contributes once per label).",
    topLevel: sortMap(l1),
    secondLevel: sortMap(l2),
    questionTypes: sortMap(typeCounts),
    taggedQuestions: tagged,
    finalTaggedQuestions: finalTagged,
  };
}

class StatsService {
  constructor(context) {
    this.context = context;
    this.runId = context.runId;
    this.records = new Map();
    this.loaded = false;
  }

  ensureLoaded() {
    if (this.loaded) return;
    this.loadAllFromArtifacts();
    this.loaded = true;
  }

  loadAllFromArtifacts() {
    for (const space of this.context.spaces) {
      this.loadSpaceRecords(space.id);
    }
  }

  loadSpaceRecords(spaceId) {
    const space = this.context.space(spaceId);
    const map = new Map();
    const upsert = (id, patch) => {
      if (!id) return;
      const key = String(id);
      map.set(key, { ...(map.get(key) || {}), ...patch });
    };
    for (const q of artifacts.readQuestions(space, this.runId)) {
      upsert(q.questionId, { question: q, questionId: q.questionId, spaceId: space.id });
    }
    for (const a of artifacts.readAnswers(space, this.runId)) {
      upsert(a.questionId, { answer: a, questionId: a.questionId, spaceId: space.id });
    }
    for (const f of artifacts.readFinalQA(space, this.runId)) {
      upsert(f.questionId, { final: f, questionId: f.questionId, spaceId: space.id });
    }
    this.records.set(spaceId, map);
    return map;
  }

  _spaceRecordMap(spaceId) {
    this.ensureLoaded();
    if (!this.records.has(spaceId)) this.records.set(spaceId, new Map());
    return this.records.get(spaceId);
  }

  _upsert(spaceId, questionId, patch) {
    const map = this._spaceRecordMap(spaceId);
    const key = String(questionId);
    map.set(key, { ...(map.get(key) || {}), ...patch });
  }

  updateQuestion(spaceId, question) {
    this.refreshSpace(spaceId);
    this.refreshOverall();
  }

  updateAnswer(spaceId, answer) {
    this.refreshSpace(spaceId);
    this.refreshOverall();
  }

  updateFinal(spaceId, finalRow) {
    this.refreshSpace(spaceId);
    this.refreshOverall();
  }

  spaceStats(spaceId, options = {}) {
    this.ensureLoaded();
    const ctx = this.context;
    const space = ctx.space(spaceId);
    const maps = options.allSpaces ? ctx.spaces : [space];
    const records = [];
    for (const sp of maps) {
      const map = this.records.get(sp.id);
      if (!map) continue;
      for (const rec of map.values()) records.push(rec);
    }
    const questions = records.map((r) => r.question).filter(Boolean);
    const acceptedQuestions = questions.filter((q) => q.status === "accepted" || q.status === "completed");
    const answers = records.map((r) => r.answer).filter(Boolean);
    const finals = records.map((r) => r.final).filter(Boolean);
    const completedFinals = finals.filter((f) => f.status === "completed");
    const basic = questions.filter((q) => q.questionType === "basic");
    const single = questions.filter((q) => q.questionType === "single");
    const cross = questions.filter((q) => q.questionType === "cross");
    const basicKept = basic.filter((q) => q.status === "accepted" || q.status === "completed");
    const basicDropped = basic.filter((q) => q.status === "duplicate");
    const answerRows = answers.filter((a) => a.answer);
    const thinkingRows = finals.filter((f) => f.thinking);
    const counterexampleQuestions = acceptedQuestions.filter((q) => q.counterexample);
    const counterexampleAnswers = answerRows.filter((a) => a.counterexampleEvaluation);
    const counterexampleEvaluated = counterexampleAnswers.filter(
      (a) => typeof a.counterexampleEvaluation?.detectedInAnswer === "boolean"
    );
    const counterexampleDetected = counterexampleEvaluated.filter(
      (a) => a.counterexampleEvaluation.detectedInAnswer === true
    );
    const chunks = options.allSpaces ? ctx.spaces.flatMap((sp) => artifacts.readChunks(sp, this.runId)) : artifacts.readChunks(space, this.runId);
    const knowledge = options.allSpaces
      ? ctx.spaces.flatMap((sp) => artifacts.readKnowledge(sp, this.runId))
      : artifacts.readKnowledge(space, this.runId);
    const acceptedKnowledge = knowledge.filter((k) => k.status === "accepted");
    const rejectedKnowledge = knowledge.filter((k) => k.status === "rejected");
    const pairs = options.allSpaces ? ctx.spaces.flatMap((sp) => artifacts.readPairs(sp, this.runId)) : artifacts.readPairs(space, this.runId);
    const pairScreens = options.allSpaces
      ? ctx.spaces.flatMap((sp) => artifacts.readPairScreens(sp, this.runId))
      : artifacts.readPairScreens(space, this.runId);
    const pairRelations = options.allSpaces
      ? ctx.spaces.flatMap((sp) => artifacts.readPairRelations(sp, this.runId))
      : artifacts.readPairRelations(space, this.runId);
    const crossKnowledge = options.allSpaces
      ? ctx.spaces.flatMap((sp) => artifacts.readCrossKnowledge(sp, this.runId))
      : artifacts.readCrossKnowledge(space, this.runId);

    const qChars = questions.map((q) => String(q.question || "").length);
    const aChars = answerRows.map((a) => String(a.answer || "").length);
    const tChars = thinkingRows.map((f) => String(f.thinking || "").length);
    const qTokens = questions.map((q) => estimateTokens(q.question, ctx.textDefaults));
    const aTokens = answerRows.map((a) => estimateTokens(a.answer, ctx.textDefaults));
    const tTokens = thinkingRows.map((f) => estimateTokens(f.thinking, ctx.textDefaults));
    const classification = subjectCounts(questions);
    classification.finalTaggedQuestions = completedFinals.filter(
      (f) => f.classification && Array.isArray(f.classification.subjects) && f.classification.subjects.length
    ).length;

    const stats = {
      generatedAt: new Date().toISOString(),
      runId: this.runId,
      spaceId: options.allSpaces ? "overall" : spaceId,
      scope: options.allSpaces ? "all spaces (cross-book QA counted once)" : spaceId,
      countingNote:
        "Question classification counts are label assignments per question. Cross-book QA is stored only in the cross-book space and is not counted again in per-book totals.",
      dataGeneration: {
        chunks: chunks.length,
        knowledgePoints: knowledge.length,
        knowledgeAccepted: acceptedKnowledge.length,
        knowledgeRejected: rejectedKnowledge.length,
        basicQuestions: basic.length,
        singleQuestions: single.length,
        counterexampleQuestions: counterexampleQuestions.length,
        counterexampleAnswersEvaluated: counterexampleEvaluated.length,
        counterexampleAnswersDetected: counterexampleDetected.length,
        counterexampleDetectionRate: counterexampleEvaluated.length
          ? counterexampleDetected.length / counterexampleEvaluated.length
          : null,
        crossQuestions: cross.length,
        basicKeptAfterDedup: basicKept.length,
        basicDroppedByDedup: basicDropped.length,
        pairsTotal: pairs.length,
        pairsScreenedRelated: pairScreens.filter((p) => p.potentially_related === true).length,
        relationAnalyses: pairRelations.filter((r) => r.status === "completed").length,
        crossKnowledgePoints: crossKnowledge.length,
        crossKnowledgeAccepted: crossKnowledge.filter((c) => c.status === "accepted").length,
        answers: answerRows.length,
        thinking: thinkingRows.length,
        finalQA: completedFinals.length,
        questionsAccepted: acceptedQuestions.length,
      },
      classification,
      lengths: {
        question: {
          chars: summary(qChars),
          tokensEstimated: summary(qTokens),
        },
        answer: {
          chars: summary(aChars),
          tokensEstimated: summary(aTokens),
        },
        thinking: {
          chars: summary(tChars),
          tokensEstimated: summary(tTokens),
        },
        totalQaChars: summary(
          finals.map((f) => String(f.question || "").length + String(f.answer || "").length + String(f.thinking || "").length)
        ),
      },
      lengthHistograms: {
        question: histogram(qChars),
        answer: histogram(aChars),
        thinking: histogram(tChars),
      },
    };
    if (space.kind === "book") {
      const crossSpace = ctx.crossSpace;
      const crossMap = this.records.get(crossSpace.id) || new Map();
      const related = [...crossMap.values()].filter((rec) => {
        const q = rec.question;
        return q && Array.isArray(q.bookIds) && q.bookIds.includes(spaceId);
      });
      const relatedFinal = related.filter((r) => r.final && r.final.status === "completed");
      stats.relatedCrossBook = {
        countNotIncludedInTotals: true,
        questions: related.length,
        answers: related.filter((r) => r.answer).length,
        finalQA: relatedFinal.length,
      };
    }
    return stats;
  }

  writeChartsFor(spaceId, stats) {
    const space = this.context.space(spaceId);
    const dir = statisticsDir(space);
    const write = (name, svg) => writeText(path.join(dir, name), svg);
    const l1 = Object.entries(stats.classification.topLevel);
    write(
      "question-classification.svg",
      barChartSvg({ title: "Question Classification (Top-level subject assignments)", items: l1, color: "#7A5AF8" })
    );
    write(
      "question-length.svg",
      barChartSvg({ title: "Question Length (characters)", items: stats.lengthHistograms.question, color: "#F79009" })
    );
    write(
      "answer-length.svg",
      barChartSvg({ title: "Answer Length (characters)", items: stats.lengthHistograms.answer, color: "#0E9384" })
    );
    write(
      "thinking-length.svg",
      barChartSvg({ title: "Thinking Length (characters)", items: stats.lengthHistograms.thinking, color: "#DD2590" })
    );
    return dir;
  }

  refreshSpace(spaceId) {
    this.ensureLoaded();
    const space = this.context.space(spaceId);
    this.loadSpaceRecords(spaceId);
    const stats = this.spaceStats(spaceId);
    const dir = statisticsDir(space);
    writeJson(path.join(dir, "statistics.json"), stats);
    this.writeChartsFor(spaceId, stats);
    return stats;
  }

  refreshOverall() {
    this.ensureLoaded();
    const ctx = this.context;
    this.loadAllFromArtifacts();
    const overall = this.spaceStats(ctx.books[0]?.id || ctx.crossSpace.id, { allSpaces: true });
    overall.books = ctx.books.map((space) => ({ bookId: space.id, statistics: this.spaceStats(space.id) }));
    ensureDir(ctx.outputRoot);
    writeJson(ctx.paths.overallStatisticsJson, overall);
    writeText(ctx.paths.overallStatisticsSvg, barChartSvg({
      title: "Final QA by book",
      items: overall.books.map((b) => ({ label: b.bookId, value: b.statistics.dataGeneration.finalQA })),
      color: "#2E90FA",
    }));
    const lines = [];
    lines.push("# Overall Statistics", "");
    lines.push(`Run: \`${ctx.runId}\` · Updated: ${overall.generatedAt}`, "");
    lines.push("| Metric | Value |", "|---|---:|");
    const d = overall.dataGeneration;
    lines.push(`| Total books | ${overall.books.length} |`);
    lines.push(`| Total chunks | ${d.chunks} |`);
    lines.push(`| Total knowledge points | ${d.knowledgePoints} |`);
    lines.push(`| Total questions | ${d.basicQuestions + d.singleQuestions + d.crossQuestions} |`);
    lines.push(`| Counterexample questions | ${d.counterexampleQuestions} |`);
    lines.push(`| Counterexample detected | ${d.counterexampleAnswersDetected}/${d.counterexampleAnswersEvaluated} |`);
    lines.push(`| Total answers | ${d.answers} |`);
    lines.push(`| Total thinking | ${d.thinking} |`);
    lines.push(`| Total final QA | ${d.finalQA} |`);
    lines.push("");
    for (const b of overall.books) {
      const s = b.statistics;
      lines.push(`## ${b.bookId} Statistics`, "");
      lines.push("| Metric | Value |", "|---|---:|");
      const x = s.dataGeneration;
      lines.push(`| Chunks | ${x.chunks} |`);
      lines.push(`| Knowledge points | ${x.knowledgePoints} |`);
      lines.push(`| Basic questions | ${x.basicQuestions} |`);
      lines.push(`| Single questions | ${x.singleQuestions} |`);
      lines.push(`| Counterexample questions | ${x.counterexampleQuestions} |`);
      lines.push(`| Counterexample detected | ${x.counterexampleAnswersDetected}/${x.counterexampleAnswersEvaluated} |`);
      lines.push(`| Cross questions | ${x.crossQuestions} |`);
      lines.push(`| Answers | ${x.answers} |`);
      lines.push(`| Thinking | ${x.thinking} |`);
      lines.push(`| Final QA | ${x.finalQA} |`);
      if (s.relatedCrossBook) {
        lines.push(`| Related cross-book QA (not in totals) | ${s.relatedCrossBook.questions} questions / ${s.relatedCrossBook.finalQA} final |`);
      }
      lines.push("");
      lines.push(`Question types: ${Object.entries(s.classification.questionTypes).map(([k, v]) => `${k}=${v}`).join(", ") || "—"}`, "");
      lines.push(`Top-level subjects (label assignments): ${Object.entries(s.classification.topLevel).slice(0, 12).map(([k, v]) => `${k}=${v}`).join(", ") || "—"}`, "");
      lines.push(`Answer length (chars): mean ${s.lengths.answer.chars.mean}, median ${s.lengths.answer.chars.median}, min ${s.lengths.answer.chars.min}, max ${s.lengths.answer.chars.max}`, "");
      lines.push(`Thinking length (chars): mean ${s.lengths.thinking.chars.mean}, median ${s.lengths.thinking.chars.median}, min ${s.lengths.thinking.chars.min}, max ${s.lengths.thinking.chars.max}`, "");
    }
    lines.push("> Cross-book QA is stored once in the cross-book space and counted once in the overall totals. It appears in each participating book's cross-chunk overview.");
    writeText(ctx.paths.overallStatistics, lines.join("\n") + "\n");
    return overall;
  }

  refreshAll() {
    this.ensureLoaded();
    for (const space of this.context.spaces) this.refreshSpace(space.id);
    return this.refreshOverall();
  }
}

module.exports = { StatsService, summary, histogram };

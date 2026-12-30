#!/usr/bin/env node
"use strict";
/**
 * Step 1 of the targeted experiment:
 *   1) verify all Chapter 15 and Chapter 16 questions are from the new
 *      block-based production line (chapter14-15-block-qa-round / block-qa-v2);
 *   2) find every evaluated objective question answered wrong by BOTH
 *      deepseek-v4.1-flash and qwen4 in the current v5 evaluation;
 *   3) map each to its base QA + trap QA and deduplicate the pairs.
 * Output: docs/ch15-16-both-wrong-selection.json
 */
const fs = require("fs");
const path = require("path");
const arg = (n, d = "") => { const h = process.argv.find((x) => x.startsWith(`--${n}=`)); return h ? h.slice(n.length + 3) : d; };
const readJsonl = (p) => fs.readFileSync(p, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const OUT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const EVAL = arg("eval-id", "section-ch13-16-block-qa-final-v5");
const runId = arg("run-id", "section-chunks-review-v1");
const REVIEW = path.join(OUT, BOOK, "earth corpus graphy-section-review");
const OUT_FILE = path.resolve(arg("out", "docs/ch15-16-both-wrong-selection.json"));
const MODEL_A = arg("model-a", "deepseek-v4.1-flash");
const MODEL_B = arg("model-b", "qwen4");

const questions = readJsonl(path.join(REVIEW, "step 04-knowledge-questions", runId, "section-questions.jsonl"));
const qmap = new Map(questions.map((q) => [q.questionId, q]));
const evalDir = path.join(OUT, BOOK, "earth corpus graphy", "evaluations", EVAL);
const results = readJsonl(path.join(evalDir, "results.jsonl"));
const byQ = new Map();
for (const r of results) { if (!byQ.has(r.questionId)) byQ.set(r.questionId, {}); byQ.get(r.questionId)[r.modelKey] = r; }

// --- 1) new-production-line provenance check for Chapters 15 and 16 -----------------
const GEN = "chapter14-15-block-qa-round";
const VER = "block-qa-v2";
const provenance = {};
let allNewLine = true;
for (const chapter of ["15", "16"]) {
  const rows = questions.filter((q) => String(q.sectionKey || "").startsWith(`${chapter}.`));
  const evaluatedIds = [...byQ.keys()].filter((id) => String(qmap.get(id)?.sectionKey || "").startsWith(`${chapter}.`));
  const evaluated = evaluatedIds.map((id) => qmap.get(id));
  const byGen = {}, byVer = {}, byKind = {};
  for (const q of rows) { byGen[q.generationType] = (byGen[q.generationType] || 0) + 1; byVer[q.questionSetVersion] = (byVer[q.questionSetVersion] || 0) + 1; byKind[q.kind] = (byKind[q.kind] || 0) + 1; }
  const nonNew = rows.filter((q) => q.generationType !== GEN || q.questionSetVersion !== VER);
  const missingStructure = rows.filter((q) => q.blockIndex == null || !q.baseQuestionId);
  const unknownEvaluated = evaluated.filter((q) => q.generationType !== GEN || q.questionSetVersion !== VER || q.blockIndex == null || !q.baseQuestionId);
  const uniqueIds = new Set(rows.map((q) => q.questionId));
  const ok = nonNew.length === 0 && missingStructure.length === 0 && unknownEvaluated.length === 0 && uniqueIds.size === rows.length;
  if (!ok) allNewLine = false;
  provenance[`chapter${chapter}`] = {
    totalQuestions: rows.length, uniqueQuestionIds: uniqueIds.size,
    generationTypes: byGen, questionSetVersions: byVer, kinds: byKind,
    withBlockIndex: rows.filter((q) => q.blockIndex != null).length,
    withBaseQuestionId: rows.filter((q) => q.baseQuestionId).length,
    evaluatedObjectiveQuestions: evaluated.length,
    nonNewLineRows: nonNew.length, rowsMissingBlockOrBase: missingStructure.length,
    allNewLine: ok,
  };
}

// --- 2) both-wrong objective questions in Chapters 15 & 16 -----------------------
const bothWrong = [];
for (const [id, ms] of byQ) {
  const q = qmap.get(id);
  if (!q || !/^15\.|^16\./.test(q.sectionKey || "")) continue;
  const a = ms[MODEL_A], b = ms[MODEL_B];
  if (!a || !b) continue;
  if (a.verdict !== "correct" && b.verdict !== "correct") {
    bothWrong.push({
      questionId: id, kind: q.kind, sectionKey: q.sectionKey, chunkId: q.chunkId,
      blockIndex: q.blockIndex, baseQuestionId: q.baseQuestionId,
      verdicts: { [MODEL_A]: a.verdict, [MODEL_B]: b.verdict },
      scores: { [MODEL_A]: a.score, [MODEL_B]: b.score },
      question: q.question || q.stem || "",
    });
  }
}

// --- 3) map to unique base QA + trap QA pairs ------------------------------------
const pairs = [];
const pairByBase = new Map();
for (const b of bothWrong) {
  const base = qmap.get(b.baseQuestionId);
  if (!base) throw new Error(`base question missing for ${b.questionId}: ${b.baseQuestionId}`);
  const trap = questions.find((q) => q.kind === "counterexample" && q.baseQuestionId === b.baseQuestionId);
  if (!trap) throw new Error(`trap question missing for ${b.questionId} (base ${b.baseQuestionId})`);
  if (!pairByBase.has(base.questionId)) {
    const trapDefect = (/^(none\b|not applicable|n\/a\b)/i.test(String(trap.counterexample?.falsePremise || "")) || /^no correction/i.test(String(trap.counterexample?.expectedCorrection || ""))) ? "statement_is_correct" : null;
    const p = {
      baseQuestionId: base.questionId, trapQuestionId: trap.questionId,
      chapter: base.sectionKey.split(".")[0], sectionKey: base.sectionKey,
      chunkId: base.chunkId, blockIndex: base.blockIndex,
      trapDefect,
      triggerQuestionIds: [],
    };
    pairByBase.set(base.questionId, p); pairs.push(p);
  }
  pairByBase.get(base.questionId).triggerQuestionIds.push(b.questionId);
}
pairs.sort((a, b) => a.baseQuestionId.localeCompare(b.baseQuestionId));
const targetQuestionIds = [];
for (const p of pairs) targetQuestionIds.push(p.baseQuestionId, p.trapQuestionId);

const payload = {
  generatedAt: new Date().toISOString(),
  scope: "Chapters 15 and 16 — all objective questions answered wrong by BOTH models in the current v5 evaluation; their unique base QA + trap QA pairs",
  evaluationId: EVAL,
  models: [MODEL_A, MODEL_B],
  newProductionLine: { generationType: GEN, questionSetVersion: VER, allChapter15And16NewLine: allNewLine },
  provenance,
  counts: {
    bothWrongQuestions: bothWrong.length,
    bothWrongByChapter: bothWrong.reduce((a, b) => { const c = b.sectionKey.split(".")[0]; a[c] = (a[c] || 0) + 1; return a; }, {}),
    bothWrongByKind: bothWrong.reduce((a, b) => { a[b.kind] = (a[b.kind] || 0) + 1; return a; }, {}),
    uniqueBaseTrapPairs: pairs.length,
    pairsByChapter: pairs.reduce((a, p) => { a[p.chapter] = (a[p.chapter] || 0) + 1; return a; }, {}),
    targetQAItems: targetQuestionIds.length,
    defectiveTrapMetadata: pairs.filter((p) => p.trapDefect).length,
    defectiveTrapQuestionIds: pairs.filter((p) => p.trapDefect).map((p) => p.trapQuestionId),
  },
  bothWrongQuestions: bothWrong,
  pairs,
  targetQuestionIds,
};
fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2) + "\n");
console.log("new-line check CH15:", JSON.stringify(provenance.chapter15));
console.log("new-line check CH16:", JSON.stringify(provenance.chapter16));
console.log("both-wrong CH15/16:", bothWrong.length, "→ unique base+trap pairs:", pairs.length, "→ QA items:", targetQuestionIds.length);
console.log("counts:", JSON.stringify(payload.counts));
console.log("wrote", OUT_FILE);

#!/usr/bin/env node
"use strict";
/**
 * Merge a new objective evaluation (e.g. Chapters 1–3) into the existing scoped
 * evaluation (e.g. Chapters 13–16) to produce one current-question-set eval.
 * Rows are reused verbatim; no model is re-queried. The newest current-scope
 * eval becomes the Model Eval dashboard source.
 *
 * Example:
 *   node scripts/merge-evals.js \
 *     --base-eval=section-ch13-16-block-qa-final-v5 \
 *     --add-eval=section-ch1-3-block-qa-eval-v1 \
 *     --eval-id=section-ch1-3-13-16-block-qa-final-v1 \
 *     --target-prefixes=1.,2.,3.,13.,14.,15.,16.
 */
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");

const BOOK = "Introduction to Geophysical Fluid Dynamics";
const ROUND = "chapter14-15-block-qa-round";
const KINDS = ["trueFalse", "singleChoice", "multiChoice"];
const arg = (n, d = "") => { const p = process.argv.find((x) => x.startsWith(`--${n}=`)); return p ? p.slice(n.length + 3) : d; };
const RUN = arg("run-id", "section-chunks-review-v1");
const ROOT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const bookRoot = path.join(ROOT, BOOK);
const evalRoot = path.join(bookRoot, "earth corpus graphy", "evaluations");
const step4 = path.join(bookRoot, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const BASE_ID = arg("base-eval", "");
const ADD_ID = arg("add-eval", "");
const NEW_ID = arg("eval-id", "");
const PREFIXES = String(arg("target-prefixes", "1.,2.,3.,13.,14.,15.,16.")).split(",").map((x) => x.trim()).filter(Boolean);
if (!BASE_ID || !ADD_ID || !NEW_ID) throw new Error("--base-eval, --add-eval and --eval-id are required");
const baseDir = path.join(evalRoot, BASE_ID), addDir = path.join(evalRoot, ADD_ID), outDir = path.join(evalRoot, NEW_ID);
const baseCfg = readJson(path.join(baseDir, "config.json"), null);
const addCfg = readJson(path.join(addDir, "config.json"), null);
if (!baseCfg || !addCfg) throw new Error("base/add eval config missing");
const baseRows = readJsonl(path.join(baseDir, "results.jsonl"));
const addRows = readJsonl(path.join(addDir, "results.jsonl"));
const allQuestions = readJsonl(path.join(step4, "section-questions.jsonl"));
const questions = allQuestions.filter((q) => q.generationType === ROUND && q.questionSetVersion === "block-qa-v2" && q.excludedFromActiveEval !== true && PREFIXES.some((p) => String(q.sectionKey || "").startsWith(p)) && KINDS.includes(q.kind));
const qids = questions.map((q) => String(q.questionId));
if (!qids.length) throw new Error("no target block-round objective questions");
const modelOrder = (baseCfg.models || []).map((m) => m.key);
for (const m of modelOrder) if (!addCfg.models?.some((x) => x.key === m)) throw new Error(`add eval missing model ${m}`);
const rowKey = (r) => `${r.modelKey}|${r.questionId}`;
const baseBy = new Map(baseRows.map((r) => [rowKey(r), r]));
const addBy = new Map(addRows.map((r) => [rowKey(r), r]));
const merged = [];
for (const m of modelOrder) {
  for (const qid of qids) {
    let r = baseBy.get(`${m}|${qid}`) || addBy.get(`${m}|${qid}`);
    if (!r) throw new Error(`missing row for ${m} ${qid} in base/add eval`);
    r = { ...r };
    merged.push(r);
  }
}
if (merged.length !== modelOrder.length * qids.length) throw new Error("merged row count mismatch");
const count = (rs, v) => rs.filter((r) => r.verdict === v).length;
const pct = (n, d) => (d ? Math.round((n / d) * 1000) / 10 : 0);
const byModel = (baseCfg.models || []).map((m) => {
  const rs = merged.filter((r) => r.modelKey === m.key);
  const scored = rs.filter((r) => r.verdict !== "error");
  return { key: m.key, name: m.name || m.key, modelId: m.modelId || m.cliModel || m.key, transport: m.transport || "http", scope: "full", total: rs.length, correct: count(rs, "correct"), partial: count(rs, "partial"), wrong: count(rs, "wrong"), errors: count(rs, "error"), accuracy: scored.length ? pct((rs.reduce((s, r) => s + (Number(r.score) || 0), 0)), scored.length) : null, strictAccuracy: scored.length ? pct(count(rs, "correct"), scored.length) : null };
});
const byKind = KINDS.map((kind) => {
  const ks = merged.filter((r) => r.kind === kind);
  return { kind, count: ks.length / modelOrder.length, byModel: Object.fromEntries((baseCfg.models || []).map((m) => [m.key, { correct: ks.filter((r) => r.modelKey === m.key && r.verdict === "correct").length, partial: ks.filter((r) => r.modelKey === m.key && r.verdict === "partial").length, wrong: ks.filter((r) => r.modelKey === m.key && r.verdict === "wrong").length, errors: ks.filter((r) => r.modelKey === m.key && r.verdict === "error").length }])) };
});
const now = new Date().toISOString();
const cfg = {
  ...baseCfg,
  evalId: NEW_ID, schemaVersion: baseCfg.schemaVersion || "block-qa-objective-eval-v1", status: "completed",
  outputRoot: ROOT, bookId: BOOK, runId: RUN, sourceRunId: RUN,
  evaluationScope: "current-question-set",
  scopeNote: arg("scope-note", `Current block round objective questions — chapters ${[...new Set(questions.map((q) => String(q.sectionKey).split(".")[0]))].join(", ")} (merged from ${BASE_ID} + ${ADD_ID}); older question sets for the same chunks are discarded from the dashboard.`),
  questionSetVersion: "block-qa-v2", questionSetVersions: ["block-qa-v2"], generationType: ROUND,
  questionIds: qids, kinds: KINDS.filter((k) => questions.some((q) => q.kind === k)),
  models: baseCfg.models, chapters: [...new Set(questions.map((q) => Number(String(q.sectionKey).split(".")[0])))].filter(Number.isFinite).sort((a, b) => a - b),
  sectionKeys: [...new Set(questions.map((q) => q.sectionKey))], questionCount: questions.length,
  blockCount: new Set(questions.map((q) => `${q.chunkId}#${q.blockIndex}`)).size,
  mergedFrom: { baseEval: BASE_ID, addEval: ADD_ID }, createdAt: now, completedAt: now,
};
const summary = {
  evalId: NEW_ID, schemaVersion: cfg.schemaVersion, status: "completed", questionCount: questions.length, kinds: cfg.kinds,
  modelCount: byModel.length, models: byModel, byKind, deepseek: byModel.find((m) => m.key === "deepseek-v4.1-flash") || null,
  skippedModels: [], failures: [], failureCount: 0,
  wrongReasonCount: merged.filter((r) => r.wrongReason).length, wrongReasonMissing: merged.filter((r) => r.verdict === "wrong" && !r.wrongReason).length,
  completedAt: now, createdAt: now,
};
fs.mkdirSync(outDir, { recursive: true });
// Reuse the base DS post-analysis cache (same DS prompts/schema/snapshot) so the
// merged-eval DS pass only spends LLM calls on the newly added chapters.
for (const srcDir of [baseDir, addDir]) {
  const cache = path.join(srcDir, "ds-post-analysis-cache");
  if (fs.existsSync(cache)) fs.cpSync(cache, path.join(outDir, "ds-post-analysis-cache"), { recursive: true, force: false, errorOnExist: false });
}
writeJsonlAtomic(path.join(outDir, "results.jsonl"), merged);
writeJson(path.join(outDir, "config.json"), cfg);
writeJson(path.join(outDir, "summary.json"), summary);
console.log(JSON.stringify({ evalId: NEW_ID, questions: questions.length, rows: merged.length, models: byModel.map((m) => ({ key: m.key, accuracy: m.accuracy, correct: m.correct, wrong: m.wrong })), byKind: byKind.map((k) => ({ kind: k.kind, count: k.count })) }, null, 2));

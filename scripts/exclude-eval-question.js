#!/usr/bin/env node
"use strict";
// Retire one or more source-conflicting questions from an active evaluation and
// mark them excludedFromActiveEval in the run's section-questions (and chunk mirror).
// Recomputes eval summary.json so dashboard + reports stay consistent.
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const arg = (n, d = "") => { const p = process.argv.find((x) => x.startsWith(`--${n}=`)); return p ? p.slice(n.length + 3) : d; };
const ROOT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const RUN = arg("run-id", "section-chunks-review-v2");
const EVAL = arg("eval-id", "");
const IDS = arg("question-ids", "").split(",").map((s) => s.trim()).filter(Boolean);
const REASON = arg("reason", "Source-conflicting item retired from active benchmark");
if (!EVAL || !IDS.length) throw new Error("--eval-id and --question-ids are required");
const evalRoot = path.join(ROOT, BOOK, "earth corpus graphy", "evaluations");
const evalDir = path.join(evalRoot, EVAL);
const step4 = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const cfg = readJson(path.join(evalDir, "config.json"), null);
if (!cfg) throw new Error("eval config not found");
let rows = readJsonl(path.join(evalDir, "results.jsonl"));
const idSet = new Set(IDS);
const before = rows.length;
rows = rows.filter((r) => !idSet.has(String(r.questionId)));
const removed = before - rows.length;
if (!removed) throw new Error("no result rows matched the question ids");
cfg.questionIds = (cfg.questionIds || []).filter((q) => !idSet.has(String(q)));
cfg.questionCount = cfg.questionIds.length;
cfg.excludedQuestionIds = [...new Set([...(cfg.excludedQuestionIds || []), ...IDS])];
cfg.excludedQuestionReasons = { ...(cfg.excludedQuestionReasons || {}), ...Object.fromEntries(IDS.map((id) => [id, REASON])) };
cfg.scopeNote = `${cfg.scopeNote || ""} Retired source-conflicting items: ${IDS.join(", ")}.`.trim();
cfg.updatedAt = new Date().toISOString();
writeJson(path.join(evalDir, "config.json"), cfg);
writeJsonlAtomic(path.join(evalDir, "results.jsonl"), rows);
// Recompute summary.json in the evaluate-block-round shape.
const modelKeys = (cfg.models || []).map((m) => m.key);
const count = (rs, v) => rs.filter((r) => r.verdict === v).length;
const byModel = (cfg.models || []).map((m) => {
  const rs = rows.filter((r) => r.modelKey === m.key); const scored = rs.filter((r) => r.verdict !== "error");
  const correct = count(rs, "correct"), partial = count(rs, "partial"), wrong = count(rs, "wrong"), errors = count(rs, "error");
  return { key: m.key, name: m.name || m.key, modelId: m.cliModel || m.modelId || m.key, transport: m.transport || "http", scope: "full", total: rs.length, correct, partial, wrong, errors,
    accuracy: scored.length ? Math.round((rs.reduce((s, r) => s + (Number(r.score) || 0), 0) / scored.length) * 1000) / 10 : null,
    strictAccuracy: scored.length ? Math.round((correct / scored.length) * 1000) / 10 : null };
});
const kinds = [...new Set(rows.map((r) => r.kind))];
const byKind = kinds.map((kind) => {
  const ks = rows.filter((r) => r.kind === kind);
  return { kind, count: ks.length / Math.max(1, modelKeys.length), byModel: Object.fromEntries(modelKeys.map((k) => {
    const rs = ks.filter((r) => r.modelKey === k);
    return [k, { correct: count(rs, "correct"), partial: count(rs, "partial"), wrong: count(rs, "wrong"), errors: count(rs, "error"), total: rs.length }];
  })) };
});
const old = readJson(path.join(evalDir, "summary.json"), {});
const summary = { ...old, evalId: EVAL, status: "completed", questionCount: cfg.questionCount, kinds, modelCount: byModel.length, models: byModel, byKind,
  deepseek: byModel.find((m) => m.key === "deepseek-v4.1-flash") || null,
  wrongReasonCount: rows.filter((r) => r.wrongReason).length,
  wrongReasonMissing: rows.filter((r) => r.verdict === "wrong" && !r.wrongReason).length,
  reasonAnswerInconsistencyCount: rows.filter((r) => r.reasonAnswerInconsistency).length,
  reasonAnswerInconsistencyIds: rows.filter((r) => r.reasonAnswerInconsistency).map((r) => r.questionId),
  consistencyErrorCount: rows.filter((r) => r.consistencyError).length,
  failures: [], failureCount: 0, excludedQuestionIds: cfg.excludedQuestionIds,
  updatedAt: new Date().toISOString() };
writeJson(path.join(evalDir, "summary.json"), summary);
// Mark source rows + mirror.
const qfile = path.join(step4, "section-questions.jsonl");
const qs = readJsonl(qfile);
let changed = 0;
for (const q of qs) if (idSet.has(String(q.questionId))) { q.excludedFromActiveEval = true; q.exclusionReason = REASON; q.excludedAt = new Date().toISOString(); changed++; }
writeJsonlAtomic(qfile, qs);
const mirrorDir = path.join(step4, "section-questions");
if (fs.existsSync(mirrorDir)) {
  for (const fn of fs.readdirSync(mirrorDir)) {
    if (!fn.endsWith(".json")) continue;
    const fp = path.join(mirrorDir, fn); let j; try { j = JSON.parse(fs.readFileSync(fp, "utf8")); } catch { continue; }
    let touched = false;
    for (const it of j.items || []) if (idSet.has(String(it.questionId))) { it.excludedFromActiveEval = true; it.exclusionReason = REASON; touched = true; }
    if (touched) writeJson(fp, j);
  }
}
console.log(JSON.stringify({ evalId: EVAL, removedRows: removed, droppedQuestionIds: IDS, sourceRowsMarked: changed, remainingRows: rows.length, models: byModel.map((m) => ({ key: m.key, correct: m.correct, wrong: m.wrong, errors: m.errors, accuracy: m.accuracy })) }, null, 2));

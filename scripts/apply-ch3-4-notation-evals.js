#!/usr/bin/env node
"use strict";
/**
 * Propagate the Ch3-4 notation field (and the 14 f_*-notation re-evaluated
 * objective rows) into all evals containing Ch3-4 questions.
 * Notation is a presentation/comprehension addition; question semantics and
 * keys are unchanged, except for the explicit f_* -> $f_{*}$ normalization.
 */
const fs = require("fs"), path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const ROOT = "/Users/xsc/d/try/book", BOOK = "Introduction to Geophysical Fluid Dynamics";
const step4 = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", "section-chunks-review-v1");
const evalRoot = path.join(ROOT, BOOK, "earth corpus graphy", "evaluations");
const TARGETS = ["section-ch3-4-block-qa-eval-v1", "section-ch4-block-qa-eval-v1", "section-ch1-3-block-qa-eval-v1", "section-ch1-4-13-16-block-qa-final-v1"];
const qs = readJsonl(path.join(step4, "section-questions.jsonl"));
const qById = new Map(qs.map((q) => [q.questionId, q]));
const noteById = new Map(qs.filter((q) => /^[34]\./.test(String(q.sectionKey || ""))).map((q) => [q.questionId, q]));
const freshRows = readJsonl(path.join(evalRoot, "section-ch3-4-notation-eval-v1", "results.jsonl"));
const freshBy = new Map(freshRows.map((r) => [`${r.modelKey}|${r.questionId}`, r]));
function recalc(dir) {
  const cfg = readJson(path.join(dir, "config.json"), {}), summary = readJson(path.join(dir, "summary.json"), {});
  const rows = readJsonl(path.join(dir, "results.jsonl"));
  const models = (cfg.models || []).map((m) => {
    const rs = rows.filter((r) => r.modelKey === m.key); const scored = rs.filter((r) => r.verdict !== "error"); const c = (v) => rs.filter((r) => r.verdict === v).length;
    const acc = scored.length ? Math.round((rs.reduce((s, r) => s + (Number(r.score) || 0), 0) / scored.length) * 1000) / 10 : null;
    return { ...m, total: rs.length, correct: c("correct"), partial: c("partial"), wrong: c("wrong"), errors: c("error"), accuracy: acc, strictAccuracy: scored.length ? Math.round((c("correct") / scored.length) * 1000) / 10 : null };
  });
  const kinds = ["trueFalse", "singleChoice", "multiChoice"];
  const byKind = kinds.map((kind) => { const ks = rows.filter((r) => r.kind === kind); const n = Math.max(1, (cfg.models || []).length); return { kind, count: ks.length / n, byModel: Object.fromEntries((cfg.models || []).map((m) => [m.key, { correct: ks.filter((r) => r.modelKey === m.key && r.verdict === "correct").length, partial: ks.filter((r) => r.modelKey === m.key && r.verdict === "partial").length, wrong: ks.filter((r) => r.modelKey === m.key && r.verdict === "wrong").length, errors: ks.filter((r) => r.modelKey === m.key && r.verdict === "error").length }])) }; });
  const next = { ...summary, evalId: cfg.evalId || summary.evalId, schemaVersion: cfg.schemaVersion || summary.schemaVersion, status: rows.some((r) => r.verdict === "error") ? "completed-with-errors" : "completed", questionCount: cfg.questionCount || summary.questionCount, kinds: cfg.kinds || summary.kinds, modelCount: models.length, models, byKind, deepseek: models.find((m) => m.key === "deepseek-v4.1-flash") || null, failureCount: rows.filter((r) => r.verdict === "error").length, wrongReasonCount: rows.filter((r) => r.wrongReason).length, wrongReasonMissing: rows.filter((r) => r.verdict === "wrong" && !r.wrongReason).length };
  writeJson(path.join(dir, "summary.json"), next); return next;
}
for (const id of TARGETS) {
  const dir = path.join(evalRoot, id); const rows = readJsonl(path.join(dir, "results.jsonl")); let replaced = 0, annotated = 0;
  const next = rows.map((r) => {
    const f = freshBy.get(`${r.modelKey}|${r.questionId}`);
    if (f) { replaced++; return { ...r, ...f }; }
    const q = noteById.get(r.questionId);
    if (!q) return r;
    annotated++;
    return { ...r, question: q.question, options: q.options || [], referenceAnswer: r.referenceAnswer, expectedKey: r.expectedKey,
      notation: q.notation || "", notationSymbols: q.notationSymbols || [], notationAssumptions: q.notationAssumptions || [] };
  });
  writeJsonlAtomic(path.join(dir, "results.jsonl"), next);
  const s = recalc(dir);
  console.log(id, 'replaced', replaced, 'annotated', annotated, s.models.map((m) => `${m.key}:${m.correct}/${m.total}(${m.accuracy}%)`).join(' '));
}

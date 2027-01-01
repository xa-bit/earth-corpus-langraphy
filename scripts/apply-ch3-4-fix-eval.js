#!/usr/bin/env node
"use strict";
/**
 * Apply the 4-item re-evaluation (section-ch3-4-fix-eval-v1) to every eval that
 * contains those questions (Ch3-4, Ch4, Ch1-3, and the merged full current eval),
 * then recompute each eval's summary counts. Used after public-stem repairs made
 * the old answers stale (only qwen4 c30::qb3::base1::sc verdict changed).
 */
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const ROOT = "/Users/xsc/d/try/book", BOOK = "Introduction to Geophysical Fluid Dynamics";
const evalRoot = path.join(ROOT, BOOK, "earth corpus graphy", "evaluations");
const FIX_IDS = ["section-ch3-4-fix-eval-v1", "section-ch3-4-fix-eval-v2"];
const TARGETS = ["section-ch3-4-block-qa-eval-v1", "section-ch4-block-qa-eval-v1", "section-ch1-3-block-qa-eval-v1", "section-ch1-4-13-16-block-qa-final-v1"];
const fixRows = FIX_IDS.flatMap((id) => readJsonl(path.join(evalRoot, id, "results.jsonl")));
const fixBy = new Map(fixRows.map((r) => [`${r.modelKey}|${r.questionId}`, r]));
function recalc(dir) {
  const cfg = readJson(path.join(dir, "config.json"), {}), summary = readJson(path.join(dir, "summary.json"), {});
  const rows = readJsonl(path.join(dir, "results.jsonl"));
  const models = (cfg.models || []).map((m) => {
    const rs = rows.filter((r) => r.modelKey === m.key); const scored = rs.filter((r) => r.verdict !== "error");
    const c = (v) => rs.filter((r) => r.verdict === v).length;
    const acc = scored.length ? Math.round((rs.reduce((s, r) => s + (Number(r.score) || 0), 0) / scored.length) * 1000) / 10 : null;
    return { ...m, key: m.key, name: m.name || m.key, modelId: m.cliModel || m.modelId || m.modelId, transport: m.transport || "http", scope: "full", total: rs.length, correct: c("correct"), partial: c("partial"), wrong: c("wrong"), errors: c("error"), accuracy: acc, strictAccuracy: scored.length ? Math.round((c("correct") / scored.length) * 1000) / 10 : null };
  });
  const kinds = ["trueFalse", "singleChoice", "multiChoice"];
  const byKind = kinds.map((kind) => {
    const ks = rows.filter((r) => r.kind === kind); const n = Math.max(1, (cfg.models || []).length);
    return { kind, count: ks.length / n, byModel: Object.fromEntries((cfg.models || []).map((m) => [m.key, { correct: ks.filter((r) => r.modelKey === m.key && r.verdict === "correct").length, partial: ks.filter((r) => r.modelKey === m.key && r.verdict === "partial").length, wrong: ks.filter((r) => r.modelKey === m.key && r.verdict === "wrong").length, errors: ks.filter((r) => r.modelKey === m.key && r.verdict === "error").length }])) };
  });
  const next = { ...summary, evalId: cfg.evalId || summary.evalId, schemaVersion: cfg.schemaVersion || summary.schemaVersion, status: rows.some((r) => r.verdict === "error") ? "completed-with-errors" : "completed", questionCount: cfg.questionCount || summary.questionCount, kinds: cfg.kinds || summary.kinds, modelCount: models.length, models, byKind, deepseek: models.find((m) => m.key === "deepseek-v4.1-flash") || null, failureCount: rows.filter((r) => r.verdict === "error").length, wrongReasonCount: rows.filter((r) => r.wrongReason).length, wrongReasonMissing: rows.filter((r) => r.verdict === "wrong" && !r.wrongReason).length };
  writeJson(path.join(dir, "summary.json"), next);
  return next;
}
for (const id of TARGETS) {
  const dir = path.join(evalRoot, id); const rows = readJsonl(path.join(dir, "results.jsonl"));
  let n = 0;
  const next = rows.map((r) => { const f = fixBy.get(`${r.modelKey}|${r.questionId}`); if (!f) return r; n++; const merged = { ...r, ...f }; merged.evalScope = r.evalScope || f.evalScope; return merged; });
  writeJsonlAtomic(path.join(dir, "results.jsonl"), next);
  const s = recalc(dir);
  console.log(id, 'rows replaced', n, 'models', s.models.map((m) => `${m.key}:${m.correct}/${m.total}(${m.accuracy}%)`).join(' '));
}

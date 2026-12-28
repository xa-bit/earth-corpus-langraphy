#!/usr/bin/env node
"use strict";
// Merge the full 225-item Hy4.1 Flash supplement run
// (section-ch14-15-block-qa-hyf-v1) into the current scoped evaluation
// (section-ch14-15-block-qa-eval-v1), replacing the old 12-item sample rows.
const fs = require("fs");
const path = require("path");
const { getRawModels } = require("../src/workflow/services/config-store");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");

const ROOT = "/Users/xsc/d/try/book";
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const EVAL_ROOT = path.join(ROOT, BOOK, "earth corpus graphy", "evaluations");
const MAIN = path.join(EVAL_ROOT, "section-ch14-15-block-qa-eval-v1");
const SUPP = path.join(EVAL_ROOT, "section-ch14-15-block-qa-hyf-v1");
const RUN_DIR = path.join(ROOT, "earth corpus graphy", "runs", "section-chunks-review-v1");
const KINDS = ["trueFalse", "singleChoice", "multiChoice"];

const mainCfg = readJson(path.join(MAIN, "config.json"), null);
const suppCfg = readJson(path.join(SUPP, "config.json"), null);
if (!mainCfg || !suppCfg) throw new Error("missing main/supplement eval config");
const mainRows = readJsonl(path.join(MAIN, "results.jsonl"));
const suppRows = readJsonl(path.join(SUPP, "results.jsonl"));
if (suppRows.length !== 225) throw new Error(`supplement rows ${suppRows.length} != 225`);
const suppErrors = suppRows.filter((r) => r.verdict === "error");
if (suppErrors.length > 8) throw new Error(`supplement has ${suppErrors.length} error rows; not merging`);
console.log(`supplement rows 225; error rows ${suppErrors.length} (kept as error verdicts; free usage limit)`);

const rawModels = getRawModels();
const allowed = new Set(Object.keys(rawModels));
const modelOrder = ["deepseek-v4.1-flash", "qwen4", "qwen3.5-9b-local", "hy4-flash"];
// remove any prior hy4 rows and append the full supplement rows
const kept = mainRows.filter((r) => allowed.has(r.modelKey) && r.modelKey !== "hy4-flash");
for (const r of suppRows) { if (!allowed.has(r.modelKey)) throw new Error("supp model not allowed: " + r.modelKey); }
const rows = [...kept, ...suppRows];
if (rows.length !== 900) throw new Error(`merged rows ${rows.length} != 900`);
writeJsonlAtomic(path.join(MAIN, "results.jsonl"), rows);

// update main config model list to the current allowed roster (drop removed free keys)
mainCfg.models = modelOrder.map((key) => {
  const m = rawModels[key]; const old = (mainCfg.models || []).find((x) => x.key === key) || {};
  return {
    key, name: m.name || old.name || key, provider: m.provider || old.provider || null,
    transport: isCli(m) ? "opencode-cli" : "http",
    modelId: m.cliModel || m.modelId || m.modelName || old.modelId || null,
    cliModel: m.cliModel || null,
  };
});
mainCfg.questionCount = 225; mainCfg.scopeNote = "Current Chapter 14–15 block round only: 225 judgement/choice questions; old question sets for the same chunks are discarded from the dashboard. Hy4.1 Flash full 225 results merged from supplement section-ch14-15-block-qa-hyf-v1.";
mainCfg.hy4SupplementEvalId = "section-ch14-15-block-qa-hyf-v1";
writeJson(path.join(MAIN, "config.json"), mainCfg);
function isCli(m) { return m.transport === "opencode-cli" || m.provider === "opencode-cli"; }

function count(rs, key) { return rs.filter((r) => r.verdict === key).length; }
const byModel = modelOrder.map((key) => {
  const m = rawModels[key] || {}; const rs = rows.filter((r) => r.modelKey === key);
  const scored = rs.filter((r) => r.verdict !== "error");
  return {
    key, name: m.name || key, modelId: m.cliModel || m.modelId || key, transport: isCli(m) ? "opencode-cli" : "http",
    scope: "full", total: rs.length, correct: count(rs, "correct"), partial: count(rs, "partial"), wrong: count(rs, "wrong"), errors: count(rs, "error"),
    accuracy: scored.length ? Math.round((rs.reduce((s, r) => s + (Number(r.score) || 0), 0) / scored.length) * 1000) / 10 : null,
    strictAccuracy: scored.length ? Math.round((count(rs, "correct") / scored.length) * 1000) / 10 : null,
  };
});
const byKind = KINDS.map((kind) => {
  const qs = rows.filter((r) => r.kind === kind);
  return { kind, count: 225 / 3, byModel: Object.fromEntries(byModel.map((bm) => {
    const rs = rows.filter((r) => r.kind === kind && r.modelKey === bm.key);
    return [bm.key, { correct: count(rs, "correct"), partial: count(rs, "partial"), wrong: count(rs, "wrong"), error: count(rs, "error") }];
  })) };
});
const failures = rows.filter((r) => r.verdict === "error").map((r) => ({ modelKey: r.modelKey, questionId: r.questionId, error: r.error || r.reason || "error" }));
const prevSummary = readJson(path.join(MAIN, "summary.json"), {}) || {};
const summary = {
  evalId: "section-ch14-15-block-qa-eval-v1", schemaVersion: prevSummary.schemaVersion || "block-qa-objective-eval-v1",
  status: failures.length ? "completed-with-errors" : "completed",
  questionCount: 225, kinds: KINDS, modelCount: modelOrder.length, models: byModel, byKind,
  deepseek: byModel.find((m) => m.key === "deepseek-v4.1-flash") || null,
  skippedModels: (prevSummary.skippedModels || []).filter((k) => !allowed.has(k)),
  failures: failures.slice(0, 100), failureCount: failures.length,
  completedAt: new Date().toISOString(), createdAt: prevSummary.createdAt || mainCfg.createdAt,
  note: "Hy4.1 Flash full 225 results merged from section-ch14-15-block-qa-hyf-v1; removed free/hy4-sample rows and old models dropped from the current eval config.",
};
writeJson(path.join(MAIN, "summary.json"), summary);
if (failures.length) writeJsonlAtomic(path.join(MAIN, "failures.jsonl"), failures); else { try { fs.unlinkSync(path.join(MAIN, "failures.jsonl")); } catch {} }

// manifest + run-state bookkeeping
const manifestPath = path.join(RUN_DIR, "manifest.json");
const manifest = readJson(manifestPath, {}) || {};
manifest.chapter1415BlockEval = {
  ...(manifest.chapter1415BlockEval || {}),
  evalId: "section-ch14-15-block-qa-eval-v1", questionCount: 225,
  models: byModel.map((m) => ({ key: m.key, accuracy: m.accuracy, errors: m.errors })),
  dsWrongCount: manifest.chapter1415BlockEval?.dsWrongCount ?? 33,
  dsAttribution: manifest.chapter1415BlockEval?.dsAttribution || { model: 31, question: 1, both: 1, unclassified: 0 },
  completedAt: summary.completedAt, report: "docs/chapter14-15-ds-error-analysis.md",
  hy4SupplementEvalId: "section-ch14-15-block-qa-hyf-v1",
};
manifest.reviewStatus = "chapter14-15-block-qa-evaluated";
writeJson(manifestPath, manifest);
const stPath = path.join(RUN_DIR, "run-state.json");
const st = readJson(stPath, {}) || {};
st.chapter1415BlockEval = manifest.chapter1415BlockEval; st.updatedAt = new Date().toISOString();
writeJson(stPath, st);
console.log(JSON.stringify({ models: byModel.map((m) => ({ key: m.key, total: m.total, correct: m.correct, partial: m.partial, wrong: m.wrong, accuracy: m.accuracy })), failures: failures.length }, null, 2));

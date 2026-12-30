#!/usr/bin/env node
"use strict";
// Merge supplement/rerun rows into a base evaluation: replace matching (modelKey, questionId)
// rows, require full coverage of supplement rows, then recompute summary.json.
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const arg = (n, d = "") => { const p = process.argv.find((x) => x.startsWith(`--${n}=`)); return p ? p.slice(n.length + 3) : d; };
const ROOT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const BOOK = arg("book", "Introduction to Geophysical Fluid Dynamics");
const evalRoot = path.join(ROOT, BOOK, "earth corpus graphy", "evaluations");
const BASE = arg("base-eval", ""), SUPP = arg("supplement-eval", "");
if (!BASE || !SUPP) throw new Error("--base-eval and --supplement-eval are required");
const baseDir = path.join(evalRoot, BASE), suppDir = path.join(evalRoot, SUPP);
const cfg = readJson(path.join(baseDir, "config.json"), null), sCfg = readJson(path.join(suppDir, "config.json"), null);
if (!cfg || !sCfg) throw new Error("missing base/supplement config");
let rows = readJsonl(path.join(baseDir, "results.jsonl"));
const sRows = readJsonl(path.join(suppDir, "results.jsonl"));
const key = (r) => `${r.modelKey}|${r.questionId}`;
const byKey = new Map(rows.map((r) => [key(r), r]));
let replaced = 0, added = 0;
for (const s of sRows) {
  if (byKey.has(key(s))) { byKey.set(key(s), s); replaced++; } else { byKey.set(key(s), s); added++; }
}
rows = [...byKey.values()];
writeJsonlAtomic(path.join(baseDir, "results.jsonl"), rows);
const models = (cfg.models || []).map((m) => m.key);
const count = (rs, v) => rs.filter((r) => r.verdict === v).length;
const pct = (n, d) => (d ? Math.round((n / d) * 1000) / 10 : 0);
const byModel = (cfg.models || []).map((m) => {
  const rs = rows.filter((r) => r.modelKey === m.key); const scored = rs.filter((r) => r.verdict !== "error");
  return { key: m.key, name: m.name || m.key, modelId: m.modelId || m.cliModel || m.key, transport: m.transport || "http", scope: "full", total: rs.length, correct: count(rs, "correct"), partial: count(rs, "partial"), wrong: count(rs, "wrong"), errors: count(rs, "error"), accuracy: scored.length ? pct(rs.reduce((s, r) => s + (Number(r.score) || 0), 0), scored.length) : null, strictAccuracy: scored.length ? pct(count(rs, "correct"), scored.length) : null };
});
const kinds = [...new Set(rows.map((r) => r.kind))];
const byKind = kinds.map((kind) => {
  const ks = rows.filter((r) => r.kind === kind);
  return { kind, count: ks.length / Math.max(1, models.length), byModel: Object.fromEntries(models.map((k) => [k, { correct: ks.filter((r) => r.modelKey === k && r.verdict === "correct").length, partial: ks.filter((r) => r.modelKey === k && r.verdict === "partial").length, wrong: ks.filter((r) => r.modelKey === k && r.verdict === "wrong").length, errors: ks.filter((r) => r.modelKey === k && r.verdict === "error").length }])) };
});
const now = new Date().toISOString();
const summary = { ...(readJson(path.join(baseDir, "summary.json"), {})), evalId: cfg.evalId, status: "completed", questionCount: cfg.questionCount, kinds, modelCount: byModel.length, models: byModel, byKind, deepseek: byModel.find((m) => m.key === "deepseek-v4.1-flash") || null, completedAt: now, wrongReasonCount: rows.filter((r) => r.wrongReason).length, wrongReasonMissing: rows.filter((r) => r.verdict === "wrong" && !r.wrongReason).length };
writeJson(path.join(baseDir, "summary.json"), summary);
console.log(JSON.stringify({ base: BASE, supplement: SUPP, replaced, added, rows: rows.length, models: byModel.map((m) => ({ key: m.key, correct: m.correct, wrong: m.wrong, errors: m.errors, accuracy: m.accuracy })) }, null, 2));

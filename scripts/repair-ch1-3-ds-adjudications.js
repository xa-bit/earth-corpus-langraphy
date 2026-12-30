#!/usr/bin/env node
"use strict";
/**
 * Apply the two DS-flagged Ch1–3 adjudications (2026-12-30):
 *  - c16::qb3::base3::tf: universal "arbitrary initial conditions" statement is false
 *    (special initial conditions give a point at the origin / a circle through it);
 *    correct key True -> False and rescore the already-recorded DS/Qwen answers
 *    (public statement unchanged, so no model re-query is needed).
 *  - c5::qb1::base1::mc: DS arbitration wrongly called B false (numeric sign error:
 *    2π/24h + 2π/365.24d = 7.2921e-5 s^-1 = 2π/(23h56m4.1s), so key A,B,D is correct).
 *    Correct the cached DS analysis to model error so the DS clean gate can pass.
 */
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const { writeChunkPreviews } = require("../src/workflow/services/chunk-preview");
const BOOK = "Introduction to Geophysical Fluid Dynamics", RUN = "section-chunks-review-v1";
const ROOT = "/Users/xsc/d/try/book";
const evalDir = path.join(ROOT, BOOK, "earth corpus graphy", "evaluations", "section-ch1-3-block-qa-eval-v1");
const step4 = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const QF = path.join(step4, "section-questions.jsonl");
const qs = readJsonl(QF);
const now = new Date().toISOString();

// ---- 1) c16 TF key repair ----
const c16 = qs.find((q) => q.questionId.endsWith("c16::qb3::base3::tf"));
if (!c16) throw new Error("c16 TF not found");
c16.expectedAnswer = false;
c16.rationale = "The statement is false as written: it quantifies over arbitrary initial conditions. The generic initial condition gives a finite-radius circle displaced from the origin, but special initial conditions give degenerate orbits: pure back-and-forth oscillation gives a circle through the origin (drawn twice per period), and co-rotating circular motion gives a single point at the origin. Hence the statement is not true for arbitrary initial conditions.";
c16.assumptions = [...new Set([...(c16.assumptions || []), "Arbitrary initial conditions include degenerate/special cases (pure oscillation and co-rotating circular motion)."])];
c16.focusPoint = "Rotating-frame orbit classification: generic off-origin circle vs degenerate special initial conditions (key False for the arbitrary-initial-conditions claim).";
if (c16.assessmentMeta) c16.assessmentMeta.expectedAnswer = false;
c16.repairedKeyAt = now; c16.repairReason = "DS clean-loop adjudication: statement quantifies over arbitrary initial conditions but the source's special cases (point at origin / circle through origin) are counterexamples; key changed True -> False; answers rescored without re-querying (public statement unchanged).";

for (const f of fs.readdirSync(path.join(step4, "section-questions"))) {
  if (!f.endsWith(".json")) continue;
  const p = path.join(step4, "section-questions", f); const j = readJson(p, null); if (!j?.items) continue;
  let ch = false; for (let i = 0; i < j.items.length; i++) if (j.items[i].questionId === c16.questionId) { j.items[i] = c16; ch = true; }
  if (ch) writeJson(p, j);
}
// update the block QA cache entry (so future generator reruns see the key fix)
const qCache = path.join(step4, "chapter14-15-block-cache", "qa");
for (const f of fs.readdirSync(qCache)) {
  if (!f.endsWith(".json") || f.includes(".failed.")) continue;
  const p = path.join(qCache, f); const c = readJson(p, null); if (!c?.data?.baseQas) continue;
  for (const b of c.data.baseQas) {
    const tf = b.derived?.trueFalse || b.derived?.true_false;
    if (tf && JSON.stringify([tf.statement, tf.expected_answer]).includes("{") === false && tf.statement === c16.statement) {
      tf.expectedAnswer = false; tf.expected_answer = false; tf.rationale = c16.rationale; tf.assumptions = c16.assumptions;
      c.promptRevision = c.promptRevision; writeJson(p, c);
    }
  }
}
writeJsonlAtomic(QF, qs);

// ---- 2) rescore the recorded DS/Qwen rows for c16 ----
const resultsFile = path.join(evalDir, "results.jsonl");
let rows = readJsonl(resultsFile);
let rescored = 0;
for (const r of rows) {
  if (r.questionId !== c16.questionId) continue;
  r.expectedKey = false;
  if (r.kind === "trueFalse") r.expected_answer = false;
  const ok = r.verdict !== "error" && ((r.answerParsed === false) || (String(r.answerParsed).toLowerCase() === "false"));
  r.verdict = ok ? "correct" : (r.verdict === "error" ? "error" : "wrong");
  r.score = ok ? 1 : 0;
  r.reason = ok ? "Objective key comparison: exact match false (key repaired: arbitrary-initial-conditions statement is false)." : `Objective key comparison: model ${JSON.stringify(r.answerParsed)} vs key false.`;
  if (ok) r.wrongReason = "";
  r.keyRepairedAt = now; rescored++;
}
writeJsonlAtomic(resultsFile, rows);

// ---- 3) fix the c5 cached DS analysis (numeric sign error in arbitration) ----
const cacheDir = path.join(evalDir, "ds-post-analysis-cache");
const c5id = "Introduction to Geophysical Fluid Dynamics::c5::qb1::base1::mc";
let c5fixed = false;
for (const f of fs.readdirSync(cacheDir).filter((x) => x.endsWith(".json"))) {
  const p = path.join(cacheDir, f); let rec;
  try { rec = readJson(p, null); } catch { continue; }
  if (!rec || rec.questionId !== c5id) continue;
  rec.fault = "model"; rec.subtype = "model_only"; rec.question_material_defect = false; rec.question_valid = true; rec.answer_key_correct = true;
  rec.corrected_key = null; rec.ds_answer_status = "incorrect"; rec.audit_conflicts = []; rec.needs_manual_review = false; rec.confidence = "high";
  rec.why = "Manual numeric adjudication: the evaluated key A,B,D is correct. B is true: 2π/24h + 2π/365.24d = 7.2921e-5 s^-1 = 2π/(23h56m4.1s). The arbitration's claim that the orbital term must be subtracted was a sign/arithmetic error; DS answered A,D and missed B, so this is a model error.";
  rec.arbitration = {
    correct_answer: ["A", "B", "D"], question_valid: true, question_defect: "", ds_answer_status: "incorrect", corrected_key: null, confidence: "high",
    reason: "Numeric check: 2π/24h = 7.2722e-5 s^-1 and 2π/365.24d = 1.991e-7 s^-1; their sum is 7.2921e-5 s^-1 = 2π/(23h56m4.1s), so B is numerically true. C is false because the sidereal day (23h56m4.1s) is shorter than the solar day. The key A,B,D is correct; the DS answer A,D is wrong (missing B).",
    suggested_fix: "",
  };
  rec.answer_audit = {
    ...(rec.answer_audit || {}), model_answer_status: "incorrect", defensible_reading: false,
    correct_answer_from_source: ["A", "B", "D"], auditor_true_options: ["A", "B", "D"],
    per_option_truth: [
      { option: "A", verdict: "true", reason: "Eq. (1.1) defines Ω = 2π / (time of one revolution)." },
      { option: "B", verdict: "true", reason: "Numerically 2π/24h + 2π/365.24d = 7.2921e-5 s^-1 = 2π/(23h56m4.1s)." },
      { option: "C", verdict: "false", reason: "The sidereal day is shorter, not longer, than the 24-hour solar day." },
      { option: "D", verdict: "true", reason: "The sidereal day is the star-referenced return interval and equals 23 h 56 min 4.1 s." },
    ],
    reasoning_consistent: true, confidence: "high",
    reason: "Numeric recomputation confirms B is true; the key A,B,D is correct and the DS answer A,D is incorrect.",
  };
  rec.manualAdjudication = { at: now, by: "numeric-independent-check", note: "Corrected arbitration sign/arithmetic error: sum of solar rotation and orbital rates equals sidereal rate." };
  writeJson(p, { ...rec, raw: { ...(rec.raw || {}), arbitration: rec.arbitration, answer_audit: rec.answer_audit } });
  c5fixed = true;
}
if (!c5fixed) throw new Error("c5 DS cache entry not found");

// ---- 4) refresh summaries for the ch1-3 eval (same formulas as merge-evals) ----
const cfg = readJson(path.join(evalDir, "config.json"), {});
const byModel = (cfg.models || []).map((m) => {
  const rs = rows.filter((r) => r.modelKey === m.key); const scored = rs.filter((r) => r.verdict !== "error");
  const count = (v) => rs.filter((r) => r.verdict === v).length;
  const pct = (n, d) => (d ? Math.round((n / d) * 1000) / 10 : 0);
  return { key: m.key, name: m.name || m.key, modelId: m.modelId || m.cliModel || m.key, transport: m.transport || "http", scope: "full", total: rs.length, correct: count("correct"), partial: count("partial"), wrong: count("wrong"), errors: count("error"), accuracy: scored.length ? pct(rs.reduce((s, r) => s + (Number(r.score) || 0), 0), scored.length) : null, strictAccuracy: scored.length ? pct(count("correct"), scored.length) : null };
});
const kinds = [...new Set(rows.map((r) => r.kind))];
const byKind = kinds.map((kind) => { const ks = rows.filter((r) => r.kind === kind); return { kind, count: ks.length / Math.max(1, (cfg.models || []).length), byModel: Object.fromEntries((cfg.models || []).map((m) => [m.key, { correct: ks.filter((r) => r.modelKey === m.key && r.verdict === "correct").length, partial: ks.filter((r) => r.modelKey === m.key && r.verdict === "partial").length, wrong: ks.filter((r) => r.modelKey === m.key && r.verdict === "wrong").length, errors: ks.filter((r) => r.modelKey === m.key && r.verdict === "error").length }])) }; });
const summary = { ...(readJson(path.join(evalDir, "summary.json"), {})), evalId: cfg.evalId, status: "completed", questionCount: cfg.questionCount, kinds, modelCount: byModel.length, models: byModel, byKind, deepseek: byModel.find((m) => m.key === "deepseek-v4.1-flash") || null, completedAt: now, wrongReasonCount: rows.filter((r) => r.wrongReason).length, wrongReasonMissing: rows.filter((r) => r.verdict === "wrong" && !r.wrongReason).length };
writeJson(path.join(evalDir, "summary.json"), summary);
writeChunkPreviews({ book: { bookId: BOOK, outputDir: path.join(ROOT, BOOK, "earth corpus graphy-section-review") }, runId: RUN });
console.log(JSON.stringify({ c16Key: false, rescoredRows: rescored, c5Fixed: c5fixed, models: byModel.map((m) => ({ key: m.key, correct: m.correct, wrong: m.wrong, errors: m.errors, accuracy: m.accuracy })) }, null, 2));

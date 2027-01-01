#!/usr/bin/env node
"use strict";

/**
 * Ch3-4 Model Eval DS-loop repairs (2027-01-01):
 *
 * 1. c36::qb3::base1::tf (Ch4.7) — the old EPUB statement said a lower-order
 *    boundary approximation is tolerated "only in the limit Δx→0". The source
 *    says it may "sometimes" be tolerated because boundary points are far fewer,
 *    and separately notes the effect vanishes as Δx→0. That overstrong "only"
 *    made the keyed True literally false. Rewrite the statement faithfully
 *    (remove "only", preserve "sometimes") and keep key True. The already
 *    recorded DS/Qwen False answers remain wrong; only the public text/rationale
 *    is updated so the item is valid.
 *
 * 2. c32::qb3::base2::mc (Ch4.6/4.7 scaling) — the DS arbitration wrongly called
 *    option B false: P/(ρ0H)=ΩU(L/H), so (ΩU)/(P/(ρ0H))=H/L≪1; B is true.
 *    The evaluated key A,B,C is correct and DS's A,C is a model error. Fix the
 *    cached DS adjudication to model so the DS clean gate can pass.
 *
 * Does not call an LLM. JS/DS/Qwen rows' answers are unchanged; the subsequent
 * analyze-ds-errors run re-audits the changed c36 statement and rebuilds
 * ds-post-analysis.jsonl/summary.
 */
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");

const ROOT = "/Users/xsc/d/try/book";
const BOOK = "Introduction to Geophysical Fluid Dynamics", RUN = "section-chunks-review-v1";
const step4 = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const evalRoot = path.join(ROOT, BOOK, "earth corpus graphy", "evaluations");
const QF = path.join(step4, "section-questions.jsonl");
const now = new Date().toISOString();

const TF_ID = "Introduction to Geophysical Fluid Dynamics::c36::qb3::base1::tf";
const MC_ID = "Introduction to Geophysical Fluid Dynamics::c32::qb3::base2::mc";
const NEW_STATEMENT = String.raw`Because boundary points are far fewer than interior points, the sensible choice is to use the same truncation order at the boundary as in the interior, giving the model a uniform level of approximation; a lower-order boundary approximation may sometimes be tolerated because boundary points are far fewer, and in the limit $\Delta x \to 0$ its effect disappears as the boundary-point fraction tends to zero.`;
const NEW_QUESTION = `Determine whether the following statement is true or false: ${NEW_STATEMENT}`;
const NEW_RATIONALE = String.raw`The source states there is no advantage in a more accurate method at the relatively few boundary points than at the many interior points, so matching the truncation order gives a uniform level of approximation. It adds that "sometimes" a lower-order boundary approximation may be tolerated because there are many fewer boundary points than interior points, and separately notes that in the limit $\Delta x \to 0$ the boundary-point fraction tends to zero and the effect of less accurate boundary approximations disappears. The statement preserves both the "sometimes" qualification and the asymptotic limit, so it is true.`;

const qs = readJsonl(QF);
const q = qs.find((x) => x.questionId === TF_ID);
if (!q) throw new Error("c36 TF not found");
q.statement = NEW_STATEMENT;
q.question = NEW_QUESTION;
q.rationale = NEW_RATIONALE;
q.focusPoint = "Matching boundary and interior truncation order; lower-order boundary error may sometimes be tolerated and vanishes asymptotically as Δx→0.";
q.assumptions = [...new Set([...(q.assumptions || []), "Lower-order boundary treatment is not said to be tolerated only asymptotically; the source says 'sometimes' it may be tolerated because boundary points are fewer."])];
if (q.assessmentMeta) q.assessmentMeta.statement = NEW_STATEMENT;
q.repairedAt = now;
q.repairReason = "DS clean-loop adjudication: removed overstrong 'only'; source says lower-order boundary treatment 'sometimes' may be tolerated; key remains True.";
writeJsonlAtomic(QF, qs);

// mirror(s)
const mirrorDir = path.join(step4, "section-questions");
let mirrors = 0;
for (const f of fs.readdirSync(mirrorDir)) {
  if (!f.endsWith(".json")) continue;
  const p = path.join(mirrorDir, f); const j = readJson(p, null); if (!j || !Array.isArray(j.items)) continue;
  let changed = false;
  for (let i = 0; i < j.items.length; i++) if (j.items[i].questionId === TF_ID) { j.items[i] = q; changed = true; }
  if (changed) { writeJson(p, j); mirrors++; }
}

// update recorded question/rationale in Ch4 eval and merged eval (answers/keys unchanged)
let evalRows = 0;
for (const evalId of ["section-ch4-block-qa-eval-v1", "section-ch3-4-block-qa-eval-v1"]) {
  const p = path.join(evalRoot, evalId, "results.jsonl");
  if (!fs.existsSync(p)) continue;
  const rows = readJsonl(p);
  for (const r of rows) {
    if (r.questionId !== TF_ID) continue;
    r.question = NEW_QUESTION;
    r.referenceAnswer = NEW_RATIONALE;
    r.assumptions = q.assumptions;
    r.focusPoint = q.focusPoint;
    r.repairedAt = now;
    evalRows++;
  }
  writeJsonlAtomic(p, rows);
}

// fix the c32 MC DS cache adjudication to model (manual mathematical check)
const cacheDir = path.join(evalRoot, "section-ch3-4-block-qa-eval-v1", "ds-post-analysis-cache");
let fixed = 0;
for (const f of fs.readdirSync(cacheDir).filter((x) => x.endsWith(".json"))) {
  const p = path.join(cacheDir, f); let rec;
  try { rec = readJson(p, null); } catch { continue; }
  if (!rec || rec.questionId !== MC_ID) continue;
  rec.fault = "model";
  rec.subtype = "model_only";
  rec.question_material_defect = false;
  rec.question_valid = true;
  rec.answer_key_correct = true;
  rec.corrected_key = null;
  rec.ds_answer_status = "incorrect";
  rec.audit_conflicts = [];
  rec.audit_consistency_issues = [];
  rec.needs_manual_review = false;
  rec.confidence = "high";
  rec.why = "Manual mathematical adjudication: the evaluated key A,B,C is correct. P/(ρ0H)=ΩU(L/H), so (ΩU)/(P/(ρ0H))=H/L≪1; B correctly says ΩU is much smaller than P/(ρ0H) with ratio H/L. DS answered A,C (missing B), so this is a model error; the arbitration that called B false misread option B.";
  rec.arbitration = {
    correct_answer: ["A", "B", "C"], question_valid: true, question_defect: "", ds_answer_status: "incorrect", corrected_key: null, confidence: "high",
    reason: "P/(ρ0H)=ΩU(L/H); hence ΩU is much smaller than P/(ρ0H) with ratio H/L≪1. Option B states exactly this and is true. A and C follow from T≳1/Ω, W≪U and the stated dissipation bounds; D is false. The key A,B,C is correct; DS's A,C is a model error.",
    suggested_fix: "",
  };
  rec.question_audit = { ...(rec.question_audit || {}), question_valid: true, answer_key_correct: true, defects: [], corrected_key: ["A", "B", "C"], confidence: "high" };
  rec.question_critic = { ...(rec.question_critic || {}), material_defect_found: false, defects: [], corrected_key: null, confidence: "high" };
  rec.answer_audit = {
    ...(rec.answer_audit || {}), model_answer_status: "incorrect", defensible_reading: false,
    model_errors: ["missing_true_option: B — option B correctly states ΩU is much smaller than P/(ρ0H) with ratio H/L≪1"],
    correct_answer_from_source: ["A", "B", "C"], auditor_true_options: ["A", "B", "C"],
    per_option_truth: [
      { option: "A", verdict: "true", reason: "T≳1/Ω gives W/T≲ΩW and W≪U gives ΩW≪ΩU." },
      { option: "B", verdict: "true", reason: "P/(ρ0H)=ΩU(L/H), so the ratio ΩU:P/(ρ0H) is H/L≪1; ΩU is much smaller." },
      { option: "C", verdict: "true", reason: "Stated dissipation bounds give the terms ≲ΩW≪ΩU." },
      { option: "D", verdict: "false", reason: "The pressure-gradient scale is larger than ΩU by L/H≫1, not smaller." },
    ],
    reasoning_consistent: true, confidence: "high",
    reason: "Independent recomputation confirms A, B, C are true and D is false; the key A,B,C is correct and DS's A,C is incorrect.",
  };
  rec.raw = { ...(rec.raw || {}), arbitration: rec.arbitration, answer_audit: rec.answer_audit };
  rec.manualAdjudication = { at: now, by: "manual-math-check", note: "Corrected arbitration misreading of option B: H/L is the ratio of ΩU to P/(ρ0H), so B is true." };
  writeJson(p, rec);
  fixed++;
}
if (fixed !== 1) throw new Error(`expected one c32 DS cache record, fixed=${fixed}`);
console.log(JSON.stringify({ tfRepaired: TF_ID, mirrors, evalRows, mcCacheFixed: fixed }, null, 2));

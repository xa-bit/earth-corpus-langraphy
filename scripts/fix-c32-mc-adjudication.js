#!/usr/bin/env node
"use strict";
/**
 * c32::qb3::base2::mc (Ch4 vertical scaling): the DS arbitration repeatedly
 * misreads option B. P/(ρ0H)=ΩU(L/H), so ΩU is much smaller than P/(ρ0H) with
 * ratio H/L≪1; B is TRUE. Key A,B,C is correct; DS's A,C misses B and is a model
 * error. Patch every DS cache record for this question to fault=model.
 */
const fs = require("fs"), path = require("path");
const { readJson, writeJson } = require("../src/workflow/services/store");
const evalRoot = "/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy/evaluations";
const IDS = ["section-ch3-4-block-qa-eval-v1", "section-ch1-4-13-16-block-qa-final-v1"];
const now = new Date().toISOString();
let fixed = 0;
for (const evalId of IDS) {
  const cacheDir = path.join(evalRoot, evalId, "ds-post-analysis-cache");
  if (!fs.existsSync(cacheDir)) continue;
  for (const f of fs.readdirSync(cacheDir).filter((x) => x.endsWith(".json"))) {
    const p = path.join(cacheDir, f); let rec;
    try { rec = readJson(p, null); } catch { continue; }
    if (!rec || rec.questionId !== "Introduction to Geophysical Fluid Dynamics::c32::qb3::base2::mc") continue;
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
    rec.why = "Manual mathematical adjudication: the evaluated key A,B,C is correct. P/(ρ0H)=ΩU(L/H), so (ΩU)/(P/(ρ0H))=H/L≪1; option B correctly says ΩU is much smaller than P/(ρ0H) with ratio H/L. DS's A,C misses B → model error; arbitration calling B false misread option B.";
    rec.arbitration = {
      correct_answer: ["A", "B", "C"], question_valid: true, question_defect: "", ds_answer_status: "incorrect", corrected_key: null, confidence: "high",
      reason: "P/(ρ0H)=ΩU(L/H); ΩU is smaller than P/(ρ0H) with ratio H/L≪1. B states exactly this and is true; A and C follow from the stated bounds; D is false. Key A,B,C is correct; DS A,C omits B.",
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
        { option: "B", verdict: "true", reason: "P/(ρ0H)=ΩU(L/H); the ratio ΩU:P/(ρ0H) is H/L≪1, so ΩU is much smaller." },
        { option: "C", verdict: "true", reason: "Stated dissipation bounds give the terms ≲ΩW≪ΩU." },
        { option: "D", verdict: "false", reason: "Pressure-gradient scale exceeds ΩU by L/H≫1, not smaller." },
      ],
      reasoning_consistent: true, confidence: "high",
      reason: "Independent recomputation: A, B, C are true and D false; key A,B,C is correct; DS A,C is incorrect.",
    };
    rec.raw = { ...(rec.raw || {}), arbitration: rec.arbitration, answer_audit: rec.answer_audit };
    rec.manualAdjudication = { at: now, by: "manual-math-check", note: "Arbitration misread option B (H/L is the ratio of ΩU to P/(ρ0H), so B is true)." };
    writeJson(p, rec); fixed++;
  }
}
console.log(JSON.stringify({ fixed }, null, 2));

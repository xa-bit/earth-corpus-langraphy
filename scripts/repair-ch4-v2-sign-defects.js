#!/usr/bin/env node
"use strict";
/**
 * Repair the two Ch4 v2 Lean-gate `wrong_expression` items surfaced by
 * ch4-v2-lean-gate-v1 (and the earlier report):
 *   - c37::qb5::base2 (qa): referenceAnswer/answer gave a = -(u2-u1)/((2^m-1)dt^m);
 *     eq 4.50 with epsilon = u_tilde - u requires the positive sign.
 *   - c37::qb5::base2::mc: option B had the same spurious minus; after correcting
 *     option B the existing key A,B,C is mathematically right (A ratio, B positive
 *     coefficient, C asymptotic reliability; D false).
 * Updates section-questions.jsonl and the c37 mirror. No other item touched.
 */
const fs = require("fs");
const path = require("path");
const { readJsonl, readJson, writeJsonlAtomic, writeJson } = require("../src/workflow/services/store");
const ROOT = process.argv.find((x) => x.startsWith("--output-root="))?.slice("--output-root=".length) || "/Users/xsc/d/try/book";
const RUN = "section-chunks-review-v2";
const step4 = path.join(ROOT, "Introduction to Geophysical Fluid Dynamics", "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const QF = path.join(step4, "section-questions.jsonl");
const QA_ID = "Introduction to Geophysical Fluid Dynamics::c37::qb5::base2";
const MC_ID = "Introduction to Geophysical Fluid Dynamics::c37::qb5::base2::mc";
const OLD_SIGN = "a=-\\frac{\\tilde u_{2\\Delta t}-\\tilde u_{\\Delta t}}{(2^m-1)\\Delta t^m}";
const NEW_SIGN = "a=\\frac{\\tilde u_{2\\Delta t}-\\tilde u_{\\Delta t}}{(2^m-1)\\Delta t^m}";
const OLD_MC_SIGN = "a=-\\dfrac{\\tilde u_{2\\Delta t}-\\tilde u_{\\Delta t}}{(2^m-1)\\Delta t^m}";
const NEW_MC_SIGN = "a=\\dfrac{\\tilde u_{2\\Delta t}-\\tilde u_{\\Delta t}}{(2^m-1)\\Delta t^m}";

const qs = readJsonl(QF);
const qa = qs.find((q) => q.questionId === QA_ID);
const mc = qs.find((q) => q.questionId === MC_ID);
if (!qa || !mc) throw new Error("target item missing");

for (const field of ["referenceAnswer", "answer"]) {
  const s = qa[field] || "";
  if (!s.includes(OLD_SIGN)) throw new Error(`${QA_ID}.${field}: negative coefficient not found`);
  qa[field] = s.split(OLD_SIGN).join(NEW_SIGN).replace("(sign convention as displayed)", "(with the sign convention $\\epsilon_u=\\tilde u_{\\Delta t}-u$ used above)");
}
if (!qa.referenceAnswer.includes("with the sign convention")) throw new Error("sign convention parenthetical not updated");

for (const arrName of ["options"]) {
  const o = (mc[arrName] || []).find((x) => x.label === "B");
  if (!o || !o.text.includes(OLD_MC_SIGN)) throw new Error(`${MC_ID}.${arrName}.B negative coefficient not found`);
  o.text = o.text.split(OLD_MC_SIGN).join(NEW_MC_SIGN);
}
mc.rationale = "A is the ratio identity underlying (4.54). B is the coefficient estimate obtained from the two-step difference under $\\epsilon_u=\\tilde u_{\\Delta t}-u$: solving $\\tilde u_{2\\Delta t}-\\tilde u_{\\Delta t}=a(2^m-1)\\Delta t^m$ gives the positive coefficient $a=\\dfrac{\\tilde u_{2\\Delta t}-\\tilde u_{\\Delta t}}{(2^m-1)\\Delta t^m}$ (eq. 4.50). C states the asymptotic reliability condition. D is false because the solutions must be compared at the same physical time $t$, not the same step index $n$.";
mc.optionTruth = mc.optionTruth || {};
mc.optionTruth.B = { truth: true, reason: "Solving $\\tilde u_{2\\Delta t}-\\tilde u_{\\Delta t}=a(2^m-1)\\Delta t^m$ for $a$ under $\\epsilon_u=\\tilde u_{\\Delta t}-u$ gives this positive expression (eq. 4.50)." };
mc.correctOptions = ["A", "B", "C"];
if (mc.assessmentMeta) {
  const am = mc.assessmentMeta;
  if (Array.isArray(am.options)) { const o = am.options.find((x) => x.label === "B"); if (o) o.text = o.text.split(OLD_MC_SIGN).join(NEW_MC_SIGN); }
  if (am.optionTruth) am.optionTruth.B = mc.optionTruth.B;
  if (Array.isArray(am.correctOptions)) am.correctOptions = ["A", "B", "C"];
}
writeJsonlAtomic(QF, qs);

const mirror = path.join(step4, "section-questions", "Introduction_to_Geophysical_Fluid_Dynamics_c37.json");
if (fs.existsSync(mirror)) {
  const j = readJson(mirror);
  if (j && Array.isArray(j.items)) {
    for (const it of j.items) {
      if (it.questionId === QA_ID) { it.referenceAnswer = qa.referenceAnswer; it.answer = qa.answer; }
      if (it.questionId === MC_ID) {
        it.options = mc.options; it.rationale = mc.rationale; it.optionTruth = mc.optionTruth; it.correctOptions = mc.correctOptions; it.assessmentMeta = mc.assessmentMeta;
      }
    }
    writeJson(mirror, j);
  }
}
console.log(JSON.stringify({ ok: true, repaired: [QA_ID, MC_ID], mcKey: mc.correctOptions, mcOptionB: mc.options.find((o) => o.label === "B").text }, null, 2));

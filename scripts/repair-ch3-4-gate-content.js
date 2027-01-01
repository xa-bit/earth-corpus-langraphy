#!/usr/bin/env node
"use strict";

/**
 * Gate-driven content fixes (2027-01-01 late):
 *  - c23::qb1::base1 (Ch3.2 QA): remove the unsupported "(2.20)" citation (equation
 *    is not in the frozen Lean snapshot) from the answer/rationale; the Coriolis
 *    terms themselves are verified by 3.2–3.4.
 *  - c36::qb2::base1::trap (Ch4.7): make the public trap stem state the smoothness,
 *    nonzero denominator 2κ_T+u_bΔx≠0, and κ_b=κ_T conditions; the deliberately false
 *    numerator sign remains the trap (reference answer already corrects it).
 */
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const ROOT = "/Users/xsc/d/try/book";
const BOOK = "Introduction to Geophysical Fluid Dynamics", RUN = "section-chunks-review-v1";
const step4 = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const QF = path.join(step4, "section-questions.jsonl");
const now = new Date().toISOString();
const qs = readJsonl(QF);
const byId = new Map(qs.map((q) => [q.questionId, q]));
const changed = [];

const c23 = byId.get("Introduction to Geophysical Fluid Dynamics::c23::qb1::base1");
if (!c23) throw new Error("c23 qb1 base1 missing");
for (const f of ["referenceAnswer", "answer", "rationale"]) {
  if (typeof c23[f] === "string" && c23[f].includes("(2.20)")) c23[f] = c23[f].replace(/\s*\(2\.20\)/g, "");
}
c23.repairedAt = now;
c23.repairReason = "Removed unsupported (2.20) citation from answer/rationale; equations are not in frozen Lean snapshot; Coriolis terms remain covered by verified 3.2–3.4.";
changed.push(c23.questionId);

const c36 = byId.get("Introduction to Geophysical Fluid Dynamics::c36::qb2::base1::trap");
if (!c36) throw new Error("c36 qb2 base1 trap missing");
const oldQ = c36.question;
const newQ = oldQ.replace(
  "with nodes at $x_1=x_b-\\Delta x/2$ and $x_2=x_b+\\Delta x/2$, the outside node value",
  "with nodes at $x_1=x_b-\\Delta x/2$ and $x_2=x_b+\\Delta x/2$, sufficiently smooth $T$ near $x_b$ for the second-order Taylor expansion, nonzero denominator $2\\kappa_T+u_b\\Delta x\\neq 0$, and boundary diffusivity $\\kappa_b=\\kappa_T$, the outside node value",
);
if (newQ === oldQ) throw new Error("c36 trap stem replacement failed");
c36.question = newQ;
if (typeof c36.statement === "string" && c36.statement === oldQ) c36.statement = newQ;
if (c36.assessmentMeta) {
  if (c36.assessmentMeta.stem === oldQ) c36.assessmentMeta.stem = newQ;
  if (c36.assessmentMeta.statement === oldQ) c36.assessmentMeta.statement = newQ;
}
c36.repairedAt = now;
c36.repairReason = "Public trap stem now states smoothness, 2κ_T+u_bΔx≠0 and κ_b=κ_T; the wrong numerator sign remains the intended trap and the reference answer corrects it.";
changed.push(c36.questionId);

writeJsonlAtomic(QF, qs);
const mirrorDir = path.join(step4, "section-questions");
let mirrors = 0;
for (const f of fs.readdirSync(mirrorDir)) {
  if (!f.endsWith(".json")) continue;
  const p = path.join(mirrorDir, f); const j = readJson(p, null); if (!j || !Array.isArray(j.items)) continue;
  let ch = false;
  for (let i = 0; i < j.items.length; i++) {
    const q = byId.get(j.items[i].questionId);
    if (q && changed.includes(q.questionId)) { j.items[i] = q; ch = true; }
  }
  if (ch) { writeJson(p, j); mirrors++; }
}
console.log(JSON.stringify({ changed, mirrors }, null, 2));

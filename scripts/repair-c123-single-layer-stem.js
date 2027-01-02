#!/usr/bin/env node
"use strict";
/** c123::qb9::base2::tf was flagged by DS on v13: the stem said "single-layer
 * shallow-water model" while the statement relies on other layers / Margules relation.
 * Fix: say "layered shallow-water model"; key True and rationale remain. */
const fs = require("fs");
const path = require("path");
const { readJsonl, readJson, writeJsonlAtomic, writeJson } = require("../src/workflow/services/store");
const ROOT = process.argv.find((x) => x.startsWith("--output-root="))?.slice("--output-root=".length) || "/Users/xsc/d/try/book";
const step4 = path.join(ROOT, "Introduction to Geophysical Fluid Dynamics", "earth corpus graphy-section-review", "step 04-knowledge-questions", "section-chunks-review-v2");
const QF = path.join(step4, "section-questions.jsonl");
const ID = "Introduction to Geophysical Fluid Dynamics::c123::qb9::base2::tf";
const qs = readJsonl(QF);
const q = qs.find((x) => x.questionId === ID);
if (!q) throw new Error("c123 qb9 base2 tf missing");
const oldStem = q.statement;
if (!oldStem.startsWith("In a single-layer shallow-water model")) throw new Error("c123 old stem anchor missing");
const newStem = oldStem.replace("In a single-layer shallow-water model", "In a layered shallow-water model");
q.statement = newStem;
q.question = "Determine whether the following statement is true or false: " + newStem;
q.assumptions = q.assumptions.map((a) => a.replace("Single-layer shallow-water model with", "Layered shallow-water model with"));
if (q.assessmentMeta) {
  if (q.assessmentMeta.statement) q.assessmentMeta.statement = newStem;
}
if (!q.rationale.includes("layered")) q.rationale = q.rationale.replace("The two mechanisms are exactly", "In a layered model, the two mechanisms are exactly");
writeJsonlAtomic(QF, qs);
const mirDir = path.join(step4, "section-questions");
for (const f of fs.readdirSync(mirDir)) {
  if (!f.endsWith(".json")) continue;
  const p = path.join(mirDir, f); const j = readJson(p, null); if (!j || !Array.isArray(j.items)) continue;
  let ch = false;
  for (const it of j.items) {
    if (it.questionId === ID) { it.statement = q.statement; it.question = q.question; it.assumptions = q.assumptions; it.rationale = q.rationale; if (it.assessmentMeta && q.assessmentMeta) it.assessmentMeta = q.assessmentMeta; ch = true; }
  }
  if (ch) writeJson(p, j);
}
console.log(JSON.stringify({ ok: true, repaired: ID, statement: q.statement }, null, 2));

#!/usr/bin/env node
"use strict";
// Post-eval repair of the two items that DS attribution (fault=question/both) flagged.
// The evaluation rows in section-ch14-15-block-qa-eval-v1 predate this wording repair
// (they are reported as found); these fixes are applied to the question artifacts,
// caches, mirrors and previews for the next evaluation pass.
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const dir = "/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy-section-review/step 04-knowledge-questions/section-chunks-review-v1";
const qFile = path.join(dir, "section-questions.jsonl");
const qs = readJsonl(qFile);
const now = new Date().toISOString();
let tfFixed = 0, mcFixed = 0;
for (const q of qs) {
  if (q.questionId.endsWith("c103::qb2::tf")) {
    const stmt = "Take the Northern Hemisphere ($f>0$, on an $f$-plane). In a steady, geostrophic, hydrostatic, Boussinesq fluid with constant reference density $\\rho_0>0$ and $f\\ne0$, assume the density surfaces are tilted, i.e. the horizontal density gradient is nonzero ($\\partial\\rho/\\partial x$ and/or $\\partial\\rho/\\partial y\\ne0$). Then the thermal-wind relation constrains only the vertical shear of the horizontal velocity, so the velocity must vary with height and cannot vanish except at discrete levels.";
    q.statement = stmt;
    q.question = `Determine whether the following statement is true or false, and explain why: ${stmt}`;
    q.rationale = "With a nonzero horizontal density gradient, the thermal-wind relation gives $\\partial v/\\partial z=-(g/\\rho_0 f)\\,\\partial\\rho/\\partial x$ and $\\partial u/\\partial z=+(g/\\rho_0 f)\\,\\partial\\rho/\\partial y$. These involve only vertical derivatives of velocity; the velocity itself is not fixed (a depth-independent geostrophic flow may be added), it must vary with height, and it cannot vanish except at discrete levels. Such a sheared flow is the thermal wind.";
    q.assumptions = ["Steady, geostrophic, hydrostatic, Boussinesq flow on an f-plane with $\\rho_0>0$ and $f\\ne0$.", "Density surfaces are tilted: the horizontal density gradient is nonzero ($\\partial\\rho/\\partial x$ and/or $\\partial\\rho/\\partial y\\ne0$)."];
    if (q.assessmentMeta) q.assessmentMeta.statement = stmt;
    q.repairedAfterEval = now; q.repairReason = "DS attribution: barotropic (zero horizontal density gradient) counterexample was not excluded by the old statement."; tfFixed++;
  }
  if (q.questionId.endsWith("c106::qb6::mc")) {
    const opts = q.options.map((o) => o.label === "D" ? { label: "D", text: "The impulse estimate $I\\simeq\\frac{1}{\\rho_0 H}\\int_{\\text{event}}\\tau\\,dt$ remains valid even when the wind event lasts many adjustment times, because $h$ can always be replaced by the initial depth $H$." } : o);
    q.options = opts;
    if (q.assessmentMeta) q.assessmentMeta.options = opts;
    q.rationale = "Option A is correct: $\\tau/(\\rho_0 H)$ is an acceleration, so its time integral has dimensions of velocity, matching $\\sqrt{g'H}$. Option C is correct: integrating the Lagrangian equation over a brief event gives $v+fx-fX=I$ for an initially resting particle at $X$; with $\\tau=0$ afterward, $\\frac{d}{dt}(v+fx)=0$, so the relation persists during adjustment. Option B is wrong because $v+fx$, not $v$ alone, is conserved when $\\tau=0$. Option D is wrong because replacing $h$ by $H$ in $\\tau/(\\rho_0 h)$ is justified only for a brief wind event relative to the adjustment time; for a long event $h$ evolves and the impulse is not simply $\\int\\tau\\,dt/(\\rho_0 H)$.";
    q.repairedAfterEval = now; q.repairReason = "DS attribution: option D was true under the brief-event approximation, so the key A,C was incomplete; D was rewritten as a false long-event claim."; mcFixed++;
  }
}
writeJsonlAtomic(qFile, qs);
for (const f of fs.readdirSync(path.join(dir, "section-questions"))) {
  if (!f.endsWith(".json")) continue;
  const p = path.join(dir, "section-questions", f); const m = readJson(p, null); if (!m?.items) continue;
  let ch = false; for (const it of m.items) { const q = qs.find((x) => x.questionId === it.questionId); if (q && q.repairedAfterEval) { Object.assign(it, q); ch = true; } } if (ch) writeJson(p, m);
}
// update block QA caches (so future generator reruns see the repaired item text)
const cacheDir = path.join(dir, "chapter14-15-block-cache", "qa");
for (const f of fs.readdirSync(cacheDir)) {
  if (!f.endsWith(".json")) continue; const p = path.join(cacheDir, f); const c = readJson(p, null); if (!c?.data) continue; let ch = false;
  for (const suffix of ["::qb2::tf", "::qb6::mc"]) {
    const q = qs.find((x) => x.questionId.endsWith(suffix) && x.repairedAfterEval);
    if (!q) continue;
    if (suffix.endsWith("tf") && c.data.trueFalse) { Object.assign(c.data.trueFalse, { statement: q.statement, expectedAnswer: q.expectedAnswer, rationale: q.rationale, assumptions: q.assumptions, focusPoint: q.focusPoint }); ch = true; }
    if (suffix.endsWith("mc") && c.data.multiChoice) { Object.assign(c.data.multiChoice, { question: q.question, options: q.options, correctOptions: q.correctOptions, rationale: q.rationale, assumptions: q.assumptions, focusPoint: q.focusPoint }); ch = true; }
  }
  if (ch) writeJson(p, c);
}
console.log(JSON.stringify({ tfFixed, mcFixed }));

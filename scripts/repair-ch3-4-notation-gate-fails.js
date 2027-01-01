#!/usr/bin/env node
"use strict";
/** Public-precondition repairs for the two TF items exposed by the post-notation gate. */
const fs = require("fs"), path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const ROOT = "/Users/xsc/d/try/book", BOOK = "Introduction to Geophysical Fluid Dynamics", RUN = "section-chunks-review-v1";
const step4 = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const QF = path.join(step4, "section-questions.jsonl");
const now = new Date().toISOString();
const qs = readJsonl(QF);
const changed = [];
function setTF(q, st) {
  q.statement = st;
  q.question = `Determine whether the following statement is true or false: ${st}`;
  if (q.assessmentMeta) { q.assessmentMeta.statement = st; if ("stem" in q.assessmentMeta) q.assessmentMeta.stem = q.question; }
  q.repairedAt = now; changed.push(q.questionId);
}
{
  const q = qs.find((x) => x.questionId.endsWith("::c30::qb4::base2::tf"));
  const st = String.raw`Under the Boussinesq approximation with constant $\rho_0\neq0$ and constant $\nu$, linear Reynolds averaging that commutes with time and spatial derivatives and lets mean fields be pulled out of averages (e.g., $\langle\langle a\rangle b'\rangle=\langle a\rangle\langle b'\rangle$), Reynolds decomposition with zero-mean fluctuations $\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$, the product-average rule $\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$ for all velocity pairs, sufficiently smooth fields, and constant $f_{*}$ and $g$, in the Reynolds-averaged $z$-momentum equation (4.6) the buoyancy term $-g\langle\rho\rangle$ appears on the right-hand side, and the three Reynolds-stress terms enter as $-\partial\langle u'w'\rangle/\partial x$, $-\partial\langle v'w'\rangle/\partial y$, and $-\partial\langle w'w'\rangle/\partial z$ grouped with the viscous fluxes.`;
  setTF(q, st);
  q.assumptions = [...new Set([...(q.assumptions || []), "Linear Reynolds averaging commutes with time and spatial derivatives, lets mean fields be pulled out of averages, and uses the product-average rule; fields are sufficiently smooth."])];
}
{
  const q = qs.find((x) => x.questionId.endsWith("::c32::qb4::base2::tf"));
  const st = String.raw`Assume characteristic scales $T,L,H,U,W,P$ such that time derivatives scale as $1/T$, horizontal derivatives as $1/L$ and vertical derivatives as $1/H$, with $|f_{*}|\sim\Omega$ so that $|f_{*}u|\sim\Omega U$, and that terms much smaller than the retained leading-order vertical balance may be dropped in the asymptotic limit. In the unstratified limit $\rho\to 0$, with constant reference density $\rho_0\neq 0$, $H\ll L$, and established pressure scale $P=\rho_0\Omega L U$, the hydrostatic balance persists in the form $0=-(1/\rho_0)\,\partial p/\partial z$, because the candidate vertical Coriolis balance would produce a pressure variation of scale $\rho_0\Omega H U\ll P$.`;
  setTF(q, st);
  q.assumptions = [...new Set([...(q.assumptions || []), "Characteristic scales T, L, H, U, W, P; |f_*| ~ Ω and |f_* u| ~ ΩU; asymptotic neglect of terms much smaller than the retained balance."])];
  if (q.assessmentMeta) q.assessmentMeta.notation = q.notation;
}
writeJsonlAtomic(QF, qs);
const mirrorDir = path.join(step4, "section-questions"); let mirrors = 0;
for (const f of fs.readdirSync(mirrorDir)) {
  if (!f.endsWith(".json")) continue;
  const p = path.join(mirrorDir, f), j = readJson(p, null); if (!j || !Array.isArray(j.items)) continue;
  let ch = false;
  for (let i = 0; i < j.items.length; i++) { const q = qs.find((x) => x.questionId === j.items[i].questionId); if (q && changed.includes(q.questionId)) { j.items[i] = q; ch = true; } }
  if (ch) { writeJson(p, j); mirrors++; }
}
console.log(JSON.stringify({ changed, mirrors }, null, 2));

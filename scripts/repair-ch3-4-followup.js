#!/usr/bin/env node
"use strict";

/**
 * Follow-up repairs from the user's report review (2027-01-01 late):
 *  - 4.1 Base1-derived items: remove duplicated "pullable out of averages" clause.
 *  - 4.8 (c31::qb4::tf): source prose says the displayed Smagorinsky formula is
 *    not rotation invariant, but the displayed root is exactly S:S and is
 *    invariant. Rewrite the item to test the displayed formula mathematically
 *    (key stays True) and remove the false non-invariance claim.
 *  - 4.15 (c34::qb2::base3::sc): stem conflated the raw hydrostatic ratio (A)
 *    with the Richardson number definition (B). State explicitly that the ratio
 *    equals Ro times Ri and ask for Ri (key B), removing the missing Ro=1 ambiguity.
 *  - 4.23 (c36::qb2::base2::tf): specify that the on-boundary comparison uses the
 *    two-point one-sided difference (not a wider stencil).
 */
const fs = require("fs"), path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const ROOT = "/Users/xsc/d/try/book";
const BOOK = "Introduction to Geophysical Fluid Dynamics", RUN = "section-chunks-review-v1";
const step4 = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const QF = path.join(step4, "section-questions.jsonl");
const now = new Date().toISOString();
const qs = readJsonl(QF);
const byId = new Map(qs.map((q) => [q.questionId, q]));
const changed = [];

// 1) remove duplicated Base1 extraction clause in derived items
const DUP = String.raw` and pullable out of averages ($\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$, $\langle\langle v\rangle u'\rangle=\langle v\rangle\langle u'\rangle$)`;
for (const q of qs.filter((x) => /::c30::qb2::base1(?:$|::)/.test(x.questionId) && x.generationType === "chapter14-15-block-qa-round")) {
  let touched = false;
  for (const f of ["question", "statement"]) {
    if (typeof q[f] === "string" && q[f].includes(DUP)) { q[f] = q[f].replace(DUP, ""); touched = true; }
  }
  if (q.assessmentMeta) {
    for (const f of ["stem", "statement"]) if (typeof q.assessmentMeta[f] === "string" && q.assessmentMeta[f].includes(DUP)) { q.assessmentMeta[f] = q.assessmentMeta[f].replace(DUP, ""); touched = true; }
  }
  if (touched) { q.repairedAt = now; q.repairReason = "Removed duplicated mean-field extraction clause (data stitching bug)."; changed.push(q.questionId); }
}

// 2) 4.8 Smagorinsky — fix mathematical truth of displayed formula
{
  const q = qs.find((x) => x.questionId.endsWith("::c31::qb4::tf"));
  if (!q) throw new Error("c31::qb4::tf missing");
  const st = String.raw`The expression inside the square root of the Smagorinsky horizontal eddy-viscosity formula $\mathcal{A}=\Delta x\,\Delta y\sqrt{(\partial u/\partial x)^2+(\partial v/\partial y)^2+\tfrac12(\partial u/\partial y+\partial v/\partial x)^2}$ equals the contraction $S:S$ of the resolved strain-rate tensor and is therefore invariant under rotations of the horizontal coordinate system.`;
  q.statement = st;
  q.question = `Determine whether the following statement is true or false: ${st}`;
  if (q.assessmentMeta) { q.assessmentMeta.statement = st; if ("stem" in q.assessmentMeta) q.assessmentMeta.stem = q.question; }
  q.rationale = String.raw`Let $S$ be the symmetric strain-rate tensor with entries $S_{xx}=\partial u/\partial x$, $S_{yy}=\partial v/\partial y$, $S_{xy}=S_{yx}=\tfrac12(\partial u/\partial y+\partial v/\partial x)$. Then $S:S=S_{xx}^2+S_{yy}^2+2S_{xy}^2=(\partial u/\partial x)^2+(\partial v/\partial y)^2+\tfrac12(\partial u/\partial y+\partial v/\partial x)^2$. Under a horizontal rotation $S\mapsto QSQ^T$, so $S:S$ is invariant; the root and $\mathcal A$ are scalar invariants. (The textbook prose claims the displayed formula is non-invariant; that prose conflicts with the displayed formula.)`;
  q.focusPoint = "Checking whether the displayed Smagorinsky root is the rotation-invariant contraction S:S.";
  q.assumptions = [...new Set([...(q.assumptions || []), "The root is the full strain-rate contraction S:S; rotation acts by S ↦ Q S Qᵀ on a Cartesian horizontal frame."])];
  q.repairedAt = now; q.repairReason = "Rewrote 4.8 to match the displayed formula: root equals S:S and is rotation invariant. Textbook prose claiming non-invariance is inconsistent with its own formula.";
  changed.push(q.questionId);
}

// 3) 4.15 Richardson — make ratio vs Ri distinction explicit
{
  const q = qs.find((x) => x.questionId.endsWith("::c34::qb2::base3::sc"));
  if (!q) throw new Error("c34::qb2::base3::sc missing");
  q.question = String.raw`With $\rho_0\neq0$, $\Omega\neq0$, $L\neq0$, $U\neq0$ and $H\neq0$, the ratio of the hydrostatic terms $g\Delta\rho$ and $P/H$, using $P\sim\rho_0\Omega LU$, equals $Ro$ times the Richardson number $Ri$, where $Ro=U/(\Omega L)$. Which expression is the Richardson number $Ri$?`;
  if (q.assessmentMeta) q.assessmentMeta.stem = q.question;
  q.rationale = String.raw`With $P\sim\rho_0\Omega LU$, the raw ratio is $gH\Delta\rho/P = gH\Delta\rho/(\rho_0\Omega LU) = (U/(\Omega L))\cdot gH\Delta\rho/(\rho_0U^2)=Ro\cdot Ri$. The Richardson number is the factor $Ri=gH\Delta\rho/(\rho_0U^2)$ (B); A is $Ro\cdot Ri$ (the raw ratio), C is its reciprocal, and D has the wrong denominator.`;
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`The raw ratio equals $Ro\cdot Ri$; $Ri$ is the factor after extracting $Ro=U/(\Omega L)$.`])];
  q.repairedAt = now; q.repairReason = "Stem now states raw ratio = Ro*Ri and asks for Ri explicitly; removed missing Ro=1 ambiguity.";
  changed.push(q.questionId);
}

// 4) 4.23 accuracy comparison — specify the two-point one-sided baseline
{
  const q = qs.find((x) => x.questionId.endsWith("::c36::qb2::base2::tf"));
  if (!q) throw new Error("c36::qb2::base2::tf missing");
  const st = String.raw`For a flux-type boundary condition on a uniform grid of spacing $\Delta x>0$, compare (i) placing the ending node exactly on the boundary and using the two-point one-sided difference $(\tilde{T}_m-\tilde{T}_{m-1})/\Delta x$ with (ii) placing the ending node half a grid step beyond the boundary and using the symmetric two-node centered difference. Assume $T$ is sufficiently smooth near the boundary for the Taylor expansions underlying these differences to be valid, that the straddling nodes are at $x_1=x_b-\Delta x/2$, $x_2=x_b+\Delta x/2$ with $\tilde{T}_1=T(x_1)$, $\tilde{T}_2=T(x_2)$ (and $\tilde{T}_m=T(x_m)$, $\tilde{T}_{m-1}=T(x_{m-1})$ in case (i)), and that the boundary condition is of flux type. Then (ii) is second-order accurate while (i) is only first-order, so (ii) gives greater accuracy; in the finite-volume approach the same second-order advantage holds because the boundary is placed at the interface where fluxes are evaluated.`;
  q.statement = st;
  q.question = `Determine whether the following statement is true or false: ${st}`;
  if (q.assessmentMeta) { q.assessmentMeta.statement = st; if ("stem" in q.assessmentMeta) q.assessmentMeta.stem = q.question; }
  q.rationale = String.raw`With the ending node on the boundary, the two-point one-sided difference is first-order accurate; a wider stencil would be needed to reach second order. Placing the ending node half a grid step beyond allows the symmetric two-node centered difference, which is second-order. Thus the comparison is specifically between the two-point one-sided and centered alternatives and the statement is true.`;
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`The baseline in (i) is the two-point one-sided difference, not a wider stencil.`])];
  q.repairedAt = now; q.repairReason = "Specified the two-point one-sided baseline and the symmetric centered alternative; removed stencil ambiguity.";
  changed.push(q.questionId);
}

writeJsonlAtomic(QF, qs);
const mirrorDir = path.join(step4, "section-questions"); let mirrors = 0;
for (const f of fs.readdirSync(mirrorDir)) {
  if (!f.endsWith(".json")) continue;
  const p = path.join(mirrorDir, f), j = readJson(p, null); if (!j || !Array.isArray(j.items)) continue;
  let ch = false;
  for (let i = 0; i < j.items.length; i++) { const q = byId.get(j.items[i].questionId); if (q && changed.includes(q.questionId)) { j.items[i] = q; ch = true; } }
  if (ch) { writeJson(p, j); mirrors++; }
}
console.log(JSON.stringify({ changed, mirrors }, null, 2));

#!/usr/bin/env node
"use strict";
const fs = require("fs"), path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const ROOT = "/Users/xsc/d/try/book", BOOK = "Introduction to Geophysical Fluid Dynamics", RUN = "section-chunks-review-v1";
const step4 = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const QF = path.join(step4, "section-questions.jsonl");
const now = new Date().toISOString();
const qs = readJsonl(QF);
const byId = new Map(qs.map((q) => [q.questionId, q]));
const changed = [];
function find(suffix) { const q = qs.find((x) => x.questionId.endsWith("::" + suffix) && x.generationType === "chapter14-15-block-qa-round"); if (!q) throw new Error("missing " + suffix); return q; }
function setStem(q, text) {
  q.question = text;
  if (q.assessmentMeta && "stem" in q.assessmentMeta) q.assessmentMeta.stem = text;
  if (q.kind === "trueFalse") { q.statement = text.replace(/^Determine whether the following statement is true or false:\s*/i, ""); if (q.assessmentMeta && "statement" in q.assessmentMeta) q.assessmentMeta.statement = q.statement; }
  q.repairedAt = now; changed.push(q.questionId);
}
function replaceIn(q, field, oldS, newS) { if (typeof q[field] !== "string" || !q[field].includes(oldS)) throw new Error(`${q.questionId}.${field} old not found`); q[field] = q[field].replace(oldS, newS); q.repairedAt = now; changed.push(q.questionId); }

// 1. c25 TF: nonzero density + smoothness
{
  const q = find("c25::qb2::base1::tf");
  setStem(q, String.raw`Determine whether the following statement is true or false: Assume $\rho\neq0$ and that all fields are sufficiently smooth for the displayed derivatives and Laplacian to exist. For a fluid parcel with specific volume $\mathfrak{v}=1/\rho$, the pressure work per unit mass and per unit time is $W=p\,d\mathfrak{v}/dt$, and substituting this into $C_v\,dT/dt=Q-W$ with $Q=(k_T/\rho)\nabla^2T$ gives $C_v\,dT/dt=(k_T/\rho)\nabla^2T+(p/\rho^2)\,d\rho/dt$.`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`$\rho\neq0$; fields sufficiently smooth for the displayed derivatives and Laplacian.`])];
}
// 2. c25 trap: nonzero density + smoothness
{
  const q = find("c25::qb2::base1::trap");
  replaceIn(q, "question", String.raw`For a fluid parcel with specific volume`, String.raw`Assume $\rho\neq0$ and that all fields are sufficiently smooth for the displayed derivatives and Laplacian to exist. For a fluid parcel with specific volume`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`$\rho\neq0$; fields sufficiently smooth for the displayed derivatives and Laplacian.`])];
}
// 3. c27 qb4 base2: rho0>0, Cv>0 public
{
  const q = find("c27::qb4::base2");
  setStem(q, String.raw`Assume $\rho_0>0$ (in particular $\rho_0\neq0$) and $C_v>0$ (in particular $C_v\neq0$), with fields smooth enough for the displayed derivatives. Explain why the hydrostatic pressure $p_0(z)=P_0-\rho_0 g z$ can be subtracted from the reduced horizontal momentum equations, and describe how the energy equation for water is simplified under the Boussinesq approximation using the volume-continuity equation. Include the resulting equation for $\rho C_v\,dT/dt$ and state the role of the thermal diffusivity $\kappa_T=k_T/(\rho_0 C_v)$.`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`$\rho_0>0$ and $C_v>0$; fields sufficiently smooth for the displayed derivatives.`])];
}
// 4. c26 qb2 base1: ideal-gas domain/approximation conditions
{
  const q = find("c26::qb2::base1");
  replaceIn(q, "question", String.raw`For air (or any ideal gas), list the seven governing variables`, String.raw`Assume the ideal-gas relation $p=\rho R T$ with $R>0$, absolute temperature $T>0$, positive pressure and density, and $RT\neq0$; for dry air take $R=287\,\mathrm{m^2/(s^2 K)}$ in the stated units, and treat ideal-gas behavior as an approximation valid in the ordinary atmospheric regime. For air (or any ideal gas), list the seven governing variables`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`$R>0$, absolute $T>0$, positive $p,\rho$, $RT\neq0$; dry air $R=287\,\mathrm{m^2/(s^2 K)}$; ideal-gas behavior is an approximation in the ordinary atmospheric regime.`])];
}
// 5. c27 qb6 base1 TF: Boussinesq small perturbation + linearized EOS
{
  const q = find("c27::qb6::base1::tf");
  setStem(q, String.raw`Determine whether the following statement is true or false: In the Boussinesq approximation for seawater with constant reference density $\rho_0>0$ and small perturbations $|\rho'|\ll\rho_0$, and using the linearized equation of state, assuming that heat and salt are diffused by turbulent motions at the same rate, $\kappa_S=\kappa_T=\kappa$, allows the heat and salt budgets to be combined into the single density equation $d\rho'/dt=\kappa\nabla^2\rho'$.`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`$|\rho'|\ll\rho_0$ and linearized equation of state are part of the public Boussinesq setup.`])];
}
// 6. c32 qb3 base1 MC: full scale assumptions public
{
  const q = find("c32::qb3::base1::mc");
  setStem(q, String.raw`In the scale analysis of the horizontal momentum equation for large-scale geophysical flow, assume $U>0$, $H>0$, $L>0$, nonnegative velocity magnitudes $W\ge0$ and $U\ge0$, $W\ll U$, $H\ll L$, $\Omega>0$, $\rho_0\neq0$, horizontal spatial derivatives scaling as $1/L$ and vertical derivatives as $1/H$, the horizontal Coriolis term $-fv$ scaling as $\Omega U$, $\mathcal{A}$ and $\nu_E$ smooth enough and varying on the horizontal and vertical scales $L$ and $H$ so that the divergence-form dissipation terms scale as $\mathcal{A}U/L^2$ and $\nu_E U/H^2$, with turbulent/sub-grid dissipation at most of the order of the Coriolis term, and the rotation terms among the dominant terms. Which of the following statements are correct?`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`$U>0,H>0,L>0$, $W\ge0$, $\Omega>0$, $H/L\ll1$; horizontal derivatives $\sim1/L$, vertical $\sim1/H$; $\mathcal{A},\nu_E$ vary on $L,H$; dissipation at most Coriolis order.`])];
}
// 7. c30 qb3 base1 MC: full Reynolds conditions public
{
  const q = find("c30::qb3::base1::mc");
  setStem(q, String.raw`Assume incompressible flow with constant reference density $\rho_0\neq0$ and constant kinematic viscosity $\nu$, the Reynolds decomposition $u=\langle u\rangle+u'$, $v=\langle v\rangle+v'$, $w=\langle w\rangle+w'$ with zero-mean fluctuations $\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$, an averaging operator that is linear, commutes with spatial derivatives, is idempotent on mean fields and lets mean fields be pulled out ($\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$, with the analogous identities), and mean and fluctuating velocity fields sufficiently differentiable for the displayed derivatives to exist. For the Reynolds-averaged $x$-momentum equation, which statements about the fluctuation terms are correct?`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`Full Reynolds decomposition with zero-mean fluctuations, linear idempotent averaging commuting with derivatives, and mean-field pull-out; sufficiently smooth fields.`])];
}
// 8. c30 qb4 base2 SC: smoothness public
{
  const q = find("c30::qb4::base2::sc");
  replaceIn(q, "question", String.raw`\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$, which expression`, String.raw`\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$, with the mean and fluctuating fields sufficiently smooth for the displayed derivatives to exist, which expression`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`Mean and fluctuating fields are sufficiently smooth for the displayed derivatives to exist.`])];
}
// 9. c31 qb3 SC: closure and diffusivity definitions public
{
  const q = find("c31::qb3::sc");
  setStem(q, String.raw`Assume the density balance is in advective form $D\rho/Dt=-\nabla\cdot q$, with gradient closure $q_x=-\mathcal{A}\,\partial\rho/\partial x$, $q_y=-\mathcal{A}\,\partial\rho/\partial y$, $q_z=-\kappa_E\,\partial\rho/\partial z$; the horizontal eddy diffusivity equals the horizontal eddy viscosity $\mathcal{A}$, the vertical eddy diffusivity $\kappa_E$ differs from the vertical eddy viscosity $\nu_E$, and $\mathcal{A}$ and $\kappa_E$ may vary in space. After replacing molecular diffusion of heat and salt by the dispersing effect of unresolved turbulent and sub-grid motions, which expression is the right-hand side of the density (energy) equation (4.8)?`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`$\rho$-flux closure $q=(-\mathcal{A}\rho_x,-\mathcal{A}\rho_y,-\kappa_E\rho_z)$; $\kappa_E$ distinct from $\nu_E$; spatially varying $\mathcal{A},\kappa_E$.`])];
}


// 10. c36 qb2 base2 TF — symmetric straddling nodes, smoothness, nodal samples for both stencils
{
  const q = find("c36::qb2::base2::tf");
  setStem(q, String.raw`Determine whether the following statement is true or false: For a flux-type boundary condition on a uniform grid of spacing $\Delta x>0$, assume $T$ is sufficiently smooth near the boundary for the Taylor expansions underlying the difference approximations, that two nodes straddle the boundary symmetrically at $x_1=x_b-\Delta x/2$, $x_2=x_b+\Delta x/2$ with $\tilde{T}_1=T(x_1)$ and $\tilde{T}_2=T(x_2)$ (and at the ending node $\tilde{T}_m=T(x_m)$, $\tilde{T}_{m-1}=T(x_{m-1})$), and that the boundary condition is of flux type. Placing the ending node half a grid step beyond the boundary gives greater accuracy than placing the ending node exactly on the boundary, and the same conclusion holds in the finite-volume approach because the boundary is naturally placed at the interface between grid points where fluxes are evaluated.`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`$x_1=x_b-\Delta x/2$, $x_2=x_b+\Delta x/2$; $\tilde T_1=T(x_1)$, $\tilde T_2=T(x_2)$; $\tilde T_m=T(x_m)$, $\tilde T_{m-1}=T(x_{m-1})$; $T$ sufficiently smooth near the boundary.`])];
}
// 11. c36 qb2 base2 SC — Taylor-order smoothness public
{
  const q = find("c36::qb2::base2::sc");
  replaceIn(q, "question", String.raw`On a uniform grid of spacing $\Delta x>0$, a flux-type boundary condition is to be imposed. Which statement`, String.raw`On a uniform grid of spacing $\Delta x>0$, a flux-type boundary condition is to be imposed. Assume $T$ is sufficiently smooth near the boundary: at least five times differentiable near $x_b$ for the second-order centered stencil when the nodes straddle the boundary symmetrically at $x_1=x_b-\Delta x/2$, $x_2=x_b+\Delta x/2$ with $\tilde{T}_1=T(x_1)$, $\tilde{T}_2=T(x_2)$, and at least twice continuously differentiable near $x_m$ for the one-sided Taylor expansion about $x_m$ with $\tilde{T}_m=T(x_m)$, $\tilde{T}_{m-1}=T(x_{m-1})$. Which statement`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`$T$ sufficiently smooth near $x_b$ and $x_m$; symmetric straddling nodes and nodal samples for the second-order stencil.`])];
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

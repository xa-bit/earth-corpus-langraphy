#!/usr/bin/env node
"use strict";

/**
 * Gate v2 fail-item repairs (Ch3-4, 2027-01-01 late). Each change makes a public
 * precondition explicit or fixes an unsupported reference; keys/options remain
 * unchanged except no option/key is edited here.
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

function setQ(suffix, fn) {
  const q = qs.find((x) => x.questionId.endsWith("::" + suffix) && x.generationType === "chapter14-15-block-qa-round");
  if (!q) throw new Error("not found: " + suffix);
  fn(q);
  q.repairedAt = now;
  changed.push(q.questionId);
  return q;
}
function setStem(q, text) {
  q.question = text;
  if (q.assessmentMeta && "stem" in q.assessmentMeta) q.assessmentMeta.stem = text;
  if (q.kind === "trueFalse") {
    q.statement = text.replace(/^Determine whether the following statement is true or false:\s*/i, "");
    if (q.assessmentMeta && "statement" in q.assessmentMeta) q.assessmentMeta.statement = q.statement;
  }
}
function replaceIn(q, field, oldS, newS) {
  if (typeof q[field] !== "string" || !q[field].includes(oldS)) throw new Error(`${q.questionId}.${field}: old text not found`);
  q[field] = q[field].replace(oldS, newS);
}

// 1. c24::qb1::base2::mc — α>0, β>0 and pressure-independent density approximation in public stem
setQ("c24::qb1::base2::mc", (q) => {
  setStem(q, String.raw`Assume $\alpha>0$, $\beta>0$, and $\rho_0\neq0$ in the incompressible (pressure-independent density) seawater equation of state $\rho = \rho_0[1 - \alpha(T - T_0) + \beta(S - S_0)]$. Which of the following statements about this equation of state are correct?`);
  q.assumptions = [...new Set([...(q.assumptions || []), "The equation of state is applied under the incompressible (pressure-independent density) seawater approximation."])];
});

// 2. c25::qb2::base1 — nonzero density, specific-volume identity, smoothness
setQ("c25::qb2::base1", (q) => {
  replaceIn(q, "question", String.raw`C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²) dρ/dt.`, String.raw`C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²) dρ/dt. Assume throughout that $\rho\neq0$ (so $\mathfrak{v}=1/\rho$ is defined), that $d\mathfrak{v}/dt=-(1/\rho^2)\,d\rho/dt$, that $C_v>0$ and the relevant thermal coefficients are nonzero, and that all fields are sufficiently smooth for the displayed derivatives and Laplacian to exist.`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`$\rho\neq0$; $d\mathfrak{v}/dt=-(1/\rho^2)\,d\rho/dt$; all fields are sufficiently smooth for the displayed derivatives and Laplacian.`])];
  if (q.assessmentMeta && q.assessmentMeta.stem) q.assessmentMeta.stem = q.question;
});

// 3. c29::qb3::base1::tf — nonzero time step and cell width
setQ("c29::qb3::base1::tf", (q) => {
  setStem(q, String.raw`Determine whether the following statement is true or false: Assume $\Delta t_n\neq0$ and $\Delta x_i\neq0$. The equation $\frac{\bar{T}_i^{n+1}-\bar{T}_i^n}{\Delta t_n}+\frac{\hat{q}_{i+1/2}-\hat{q}_{i-1/2}}{\Delta x_i}=0$, with $\hat{q}=\frac{1}{\Delta t_n}\int_{t^n}^{t^{n+1}}q\,dt$, is exact as written and becomes a discretized scheme only once $\hat{q}$ is approximated in terms of the cell averages $\bar{T}$.`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`$\Delta t_n\neq0$ and $\Delta x_i\neq0$.`])];
});

// 4. c30::qb3::base1::sc — full Reynolds decomposition/averaging/smoothness in public stem
setQ("c30::qb3::base1::sc", (q) => {
  setStem(q, String.raw`Assume incompressible flow with constant reference density $\rho_0\neq0$ and constant kinematic viscosity $\nu$, the Reynolds decomposition $u=\langle u\rangle+u'$, $v=\langle v\rangle+v'$, $w=\langle w\rangle+w'$ with zero-mean fluctuations $\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$, an averaging operator that is linear, commutes with derivatives, is idempotent on mean fields and lets mean fields be pulled out ($\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$, with the analogous identities), and mean and fluctuating velocity fields sufficiently differentiable for the displayed derivatives to exist. For the Reynolds-averaged $x$-momentum equation, which expression correctly combines the vertical viscous term and the vertical fluctuation term?`);
});

// 5. c30::qb3::base2 (qa) — Reynolds decomposition/factorization + material derivative definition
setQ("c30::qb3::base2", (q) => {
  replaceIn(q, "question", String.raw`state how the same averaging procedure is applied to the $y$- and $z$-momentum equations.`, String.raw`state how the same averaging procedure is applied to the $y$- and $z$-momentum equations. Also assume the Reynolds decomposition $u=\langle u\rangle+u'$, $v=\langle v\rangle+v'$, $w=\langle w\rangle+w'$ with zero-mean fluctuations, linear averaging that is idempotent on mean fields and lets mean fields be pulled out ($\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$, with the analogous identities), and take the material derivative to be $d/dt=\partial/\partial t+u\partial/\partial x+v\partial/\partial y+w\partial/\partial z$; the unaveraged momentum equations are averaged to obtain the mean equations.`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`Reynolds decomposition with zero-mean fluctuations and mean-field factorization; $d/dt=\partial/\partial t+u\partial/\partial x+v\partial/\partial y+w\partial/\partial z$.`])];
  if (q.assessmentMeta && q.assessmentMeta.stem) q.assessmentMeta.stem = q.question;
});

// 6. c31::qb2::base2 — mean incompressibility + anisotropic eddy-viscosity closure
setQ("c31::qb2::base2", (q) => {
  setStem(q, String.raw`Assume the mean flow is incompressible, $\partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0$, and that the molecular-plus-Reynolds stresses are closed by the anisotropic downgradient eddy-viscosity parameterization $\nu\partial u/\partial x-\langle u'u'\rangle=\mathcal{A}\,\partial u/\partial x$, $\nu\partial u/\partial y-\langle u'v'\rangle=\mathcal{A}\,\partial u/\partial y$, $\nu\partial u/\partial z-\langle u'w'\rangle=\nu_E\,\partial u/\partial z$. Starting from the averaged momentum budget in which stress differences appear as forces on the right-hand side, explain why the spatially varying eddy coefficients $\mathcal{A}$ and $\nu_E$ must be retained inside the first derivatives. Then write the diffusion terms of the $x$-momentum equation (4.7a) and state the convention adopted for averaged quantities afterward.`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`The anisotropic downgradient closure is $\nu\partial u/\partial x-\langle u'u'\rangle=\mathcal{A}\partial u/\partial x$, $\nu\partial u/\partial y-\langle u'v'\rangle=\mathcal{A}\partial u/\partial y$, $\nu\partial u/\partial z-\langle u'w'\rangle=\nu_E\partial u/\partial z$.`])];
  if (q.assessmentMeta && q.assessmentMeta.stem) q.assessmentMeta.stem = q.question;
});

// 7. c32::qb3::base1 (qa) — positive/nonnegative scales, Ω>0, derivative/Coriolis/dissipation scaling
setQ("c32::qb3::base1", (q) => {
  setStem(q, String.raw`In the scale analysis of the horizontal momentum equation for large-scale geophysical flow, assume $U>0$, $H>0$, $L>0$, nonnegative velocity magnitudes $W\ge0$ and $U\ge0$, $W\ll U$, $H\ll L$, $\Omega>0$, $\rho_0\neq0$, horizontal spatial derivatives scaling as $1/L$ and vertical derivatives as $1/H$, the horizontal Coriolis term $-fv$ scaling as $\Omega U$, and $\mathcal{A}$ and $\nu_E$ smooth enough and varying on the horizontal and vertical scales $L$ and $H$ so that the divergence-form dissipation terms scale as $\mathcal{A}U/L^2$ and $\nu_E U/H^2$; the rotation terms remain among the dominant terms. Explain why the vertical Coriolis term $\Omega W$ may be neglected relative to the horizontal Coriolis term $\Omega U$, derive the dynamic pressure scale from the requirement that the pressure-gradient acceleration $P/(\rho_0 L)$ scale with the Coriolis terms, and state the resulting upper bounds on the turbulent and sub-grid dissipation terms. Use standard asymptotic-order composition: for nonnegative $Q$ and positive $\epsilon$, $Q\lesssim\epsilon$ and $\epsilon\ll1$ imply $Q\ll1$.`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`$U>0,H>0,L>0$, $W\ge0$, $\Omega>0$, $H/L\ll1$; horizontal derivatives $\sim1/L$, vertical $\sim1/H$; $\mathcal{A},\nu_E$ vary on $L,H$; $\Omega W\ll\Omega U$.`])];
  if (q.assessmentMeta && q.assessmentMeta.stem) q.assessmentMeta.stem = q.question;
});

// 8. c32::qb3::base2::tf — positive scales and Ω>0 in public statement
setQ("c32::qb3::base2::tf", (q) => {
  setStem(q, String.raw`Determine whether the following statement is true or false: In the vertical momentum equation for large-scale geophysical flow with positive scales $U>0$, $H>0$, $L>0$, nonnegative $W\ge0$, rotation rate $\Omega>0$, $W\ll U$, $T\gtrsim1/\Omega$, $H\ll L$, $\rho_0\neq0$, and pressure scale $P=\rho_0\Omega LU$, the first term $W/T$ cannot exceed $\Omega W$, which is itself much less than $\Omega U$.`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`$U,H,L>0$, $W\ge0$, and $\Omega>0$.`])];
});

// 9. c35::qb8::base3 — differentiability in z and common boundary point
setQ("c35::qb8::base3", (q) => {
  setStem(q, String.raw`Assume the fields $T$, $S$, and $\rho$ are differentiable in $z$ where the relation is applied, and all derivatives are evaluated at one common boundary point. Using the linearized state equation $\rho=-\alpha T+\beta S$ with constant coefficients $\alpha$ and $\beta$ and a common turbulent diffusivity $\nu_E$ for all properties, derive the density boundary condition in terms of the temperature and salinity fluxes, and state the additional requirement needed to turn this flux relation into a usable boundary condition.`);
});

// 10. c36::qb1::trap — smoothness + nodal samples in public stem
setQ("c36::qb1::trap", (q) => {
  replaceIn(q, "question", String.raw`on a uniform grid of spacing $\Delta x \neq 0$, placing the two nodes symmetrically at $x_b \pm \Delta x/2$ gives`, String.raw`on a uniform grid of spacing $\Delta x \neq 0$, assume $T$ is sufficiently smooth near $x_b$ for the second-order centered-difference expansion and that the nodal values are samples $\tilde{T}_1=T(x_b-\Delta x/2)$ and $\tilde{T}_2=T(x_b+\Delta x/2)$; placing the two nodes symmetrically at $x_b \pm \Delta x/2$ gives`);
  q.assumptions = [...new Set([...(q.assumptions || []), String.raw`$\tilde{T}_1=T(x_b-\Delta x/2)$ and $\tilde{T}_2=T(x_b+\Delta x/2)$; $T$ sufficiently smooth near $x_b$.`])];
});

writeJsonlAtomic(QF, qs);
const mirrorDir = path.join(step4, "section-questions");
let mirrors = 0;
for (const f of fs.readdirSync(mirrorDir)) {
  if (!f.endsWith(".json")) continue;
  const p = path.join(mirrorDir, f); const j = readJson(p, null); if (!j || !Array.isArray(j.items)) continue;
  let ch = false;
  for (let i = 0; i < j.items.length; i++) { const q = byId.get(j.items[i].questionId); if (q && changed.includes(q.questionId)) { j.items[i] = q; ch = true; } }
  if (ch) { writeJson(p, j); mirrors++; }
}
console.log(JSON.stringify({ changed, mirrors }, null, 2));

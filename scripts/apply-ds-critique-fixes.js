#!/usr/bin/env node
"use strict";
// Apply the accepted 2027-01-02 external critique of DS-wrong Ch4.8–Ch6.6 items.
// The critique's question numbers are the item numbers of
// docs/ch2-6-ds-error-analysis.md (the 84 DS-wrong section list), not chapter
// question indices.  Run with --apply to write; default is a dry check.
const fs = require("fs");
const path = require("path");
const { readJsonl, writeJsonlAtomic, writeJson } = require("../src/workflow/services/store");
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const ROOT = "/Users/xsc/d/try/book";
const RUN = "section-chunks-review-v2";
const step4 = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const QF = path.join(step4, "section-questions.jsonl");
const MIRROR = path.join(step4, "section-questions");
const APPLY = process.argv.includes("--apply");
const raw = String.raw;

const qs = readJsonl(QF);
const touched = new Set();
function q(suffix) { const hit = qs.find((x) => x.questionId.endsWith(`::${suffix}`)); if (!hit) throw new Error(`missing item ${suffix}`); return hit; }
function note(hit) { touched.add(hit.questionId); }
function promptOf(hit) { return hit.kind === "trueFalse" ? hit.statement : hit.question; }
function setPrompt(hit, text) {
  note(hit);
  if (hit.kind === "trueFalse") {
    const old = hit.statement;
    hit.statement = text;
    if (hit.question && hit.question.includes(old)) hit.question = hit.question.replace(old, text);
    else if (hit.question !== text) hit.question = `Determine whether the following statement is true or false: ${text}`;
  } else {
    hit.question = text;
    hit.stem = text;
  }
}
function editPrompt(hit, oldText, newText) {
  const src = promptOf(hit);
  if (!src.includes(oldText)) throw new Error(`${hit.questionId}: prompt target not found: ${oldText.slice(0, 90)}`);
  setPrompt(hit, src.replace(oldText, newText));
}
function addAssumption(hit, text) {
  note(hit);
  hit.assumptions = Array.isArray(hit.assumptions) ? hit.assumptions : [];
  if (!hit.assumptions.includes(text)) hit.assumptions.push(text);
}
function replaceAssumption(hit, oldText, newText) {
  note(hit);
  hit.assumptions = (hit.assumptions || []).map((x) => x === oldText ? newText : x);
  if (!hit.assumptions.includes(newText)) throw new Error(`${hit.questionId}: assumption target not found: ${oldText.slice(0, 80)}`);
}
function setAssumptions(hit, list) { note(hit); hit.assumptions = list; }
function opt(hit, label) { return hit.options.find((o) => o.label === label); }
function setOption(hit, label, text) { note(hit); opt(hit, label).text = text; }
function editOption(hit, label, oldText, newText) { const o = opt(hit, label); if (!o.text.includes(oldText)) throw new Error(`${hit.questionId} opt ${label}: target missing`); setOption(hit, label, o.text.replace(oldText, newText)); }
function setReason(hit, label, text) { note(hit); if (hit.optionTruth && hit.optionTruth[label]) hit.optionTruth[label].reason = text; }
function setTruth(hit, label, truth) { note(hit); if (hit.optionTruth && hit.optionTruth[label]) hit.optionTruth[label].truth = truth; }
function setKey(hit, key) { note(hit); if (hit.kind === "trueFalse") hit.expectedAnswer = key; else if (hit.kind === "singleChoice") hit.correctOption = key; else hit.correctOptions = key; }
function appendRationale(hit, text) { note(hit); hit.rationale = `${hit.rationale || ""} ${text}`.trim(); }

// #44 — exact solution of the discrete equations
{
  const x = q("c37::qb1::mc");
  setOption(x, "B", raw`Discretization error is the difference between the exact solution of the continuous problem and the exact solution of the discretized equations.`);
  setReason(x, "B", raw`Discretization error compares the exact solution of the continuous problem with the exact solution of the discretized equations (not with an approximate iterative or rounded solution).`);
  appendRationale(x, "Option B is stated in terms of the exact solution of the discretized equations.");
}
// #45–46 — error hierarchy is a modeling design principle, not a universal theorem
{
  const x = q("c37::qb2::base1::mc");
  editPrompt(x, "Which of the following statements about the four error contributions (rounding, iteration, discretization, modeling) are correct?",
    raw`The intended hierarchy is a modeling design principle, not a universal theorem. Which of the following statements about the four error contributions (rounding, iteration, discretization, modeling) are correct?`);
  addAssumption(x, raw`The error hierarchy (rounding < iteration < discretization < modeling) is a modeling design principle, not a universal theorem.`);
  appendRationale(x, raw`The ordering in A is a modeling design principle, not a universal theorem.`);
  const y = q("c37::qb2::base1::tf");
  editPrompt(y, "In a well-constructed numerical model, the discretization error should be smaller than the modeling error, because",
    raw`As a modeling design principle (not a universal theorem), in a well-constructed numerical model the discretization error should be smaller than the modeling error, because`);
  addAssumption(y, raw`The error hierarchy is a modeling design principle, not a universal theorem.`);
  appendRationale(y, raw`The claim is a modeling design principle, not a universal theorem.`);
}
// #47 — name the explicit time scheme and the error norm
{
  const x = q("c37::qb3::tf");
  editPrompt(x, raw`For the explicit discretization of inertial oscillations,`, raw`For the explicit Euler (forward-in-time) discretization of inertial oscillations (2.24),`);
  editPrompt(x, raw`(4.47).`, raw`(4.47), where $\|\tilde{\mathbf u}\|=\sqrt{\tilde u^2+\tilde v^2}$ is the Euclidean norm of the velocity vector.`);
  addAssumption(x, raw`The explicit scheme is the forward-Euler discretization (2.24); the error norm is the Euclidean norm $\|\tilde{\mathbf u}\|=\sqrt{\tilde u^2+\tilde v^2}$.`);
  appendRationale(x, raw`The time discretization is forward Euler (2.24), and $\|\tilde{\mathbf u}\|$ is the Euclidean velocity norm.`);
}
// #48–50 — asymptotic leading-error model; formulas checked as printed
{
  const x = q("c37::qb5::base1::tf");
  editPrompt(x, raw`For a first-order scheme ($m=1$)`, raw`In the asymptotic regime where the leading error term dominates, for a first-order scheme ($m=1$)`);
  addAssumption(x, raw`The estimate is asymptotic: the leading $a\Delta t^m$ term dominates higher-order terms.`);
  const y = q("c37::qb5::base2::sc");
  editPrompt(y, raw`A scheme has leading discretization error`, raw`In the asymptotic regime where the leading error term dominates, a scheme has leading discretization error`);
  addAssumption(y, raw`The estimate is asymptotic: the leading $a\Delta t^m$ term dominates higher-order terms.`);
  const z = q("c37::qb6::base1::sc");
  editPrompt(z, raw`A time discretization has leading error`, raw`In the asymptotic regime where the leading error term dominates, a time discretization has leading error`);
  addAssumption(z, raw`The estimate is asymptotic: the leading $a\Delta t^m$ term dominates higher-order terms.`);
}
// #51 — empirical, dataset-specific wavenumber interval
{
  const x = q("c38::qb7::base1::sc");
  editPrompt(x, raw`In a superposition of longitudinal power spectra`, raw`In an empirical superposition of longitudinal power spectra`);
  addAssumption(x, raw`The quoted wavenumber interval is an empirical, source-specific fact reported from the data compilation; it is not a universal theoretical bound.`);
  appendRationale(x, raw`The interval is an empirical, source-specific result of the data superposition, not a universal theorem.`);
}
// #53–54 — grid/h/m, nonzero mode, Neumann conditions vs boundary values
{
  const grid = raw`On the domain $0\le z\le h$ ($h>0$ the layer thickness) with grid $z_k=(k-\tfrac{3}{2})\Delta z$, $k=1,\dots,m$, $\Delta z=h/(m-2)>0$, $m\ge4$, constant $\kappa>0$, no-flux (Neumann) boundary conditions at $z=0$ and $z=h$ imposed via ghost points, and a nonzero cosine mode $j=1,\dots,m-3$ of the $m-2$ interior unknowns,`;
  for (const suffix of ["c40::qb3::base1::tf", "c40::qb3::base1::sc", "c40::qb3::base1::mc"]) {
    const x = q(suffix);
    if (suffix.endsWith("::tf")) {
      editPrompt(x, raw`For the semi-discrete centered scheme with constant $\kappa>0$, no-flux boundaries, and a cosine mode of integer number $j$, the ratio`, `${grid} the ratio`);
    } else {
      editPrompt(x, raw`For the semi-discrete centered scheme applied to one-dimensional diffusion with constant $\kappa>0$, no-flux boundaries, and a cosine mode of integer number $j$, let`, `${grid} let`);
    }
    setAssumptions(x, [
      raw`Domain $0\le z\le h$ with $h>0$, grid $z_k=(k-\tfrac{3}{2})\Delta z$, $k=1,\dots,m$, $\Delta z=h/(m-2)>0$, and $m\ge4$.`,
      raw`No-flux (Neumann) boundary conditions are imposed at $z=0$ and $z=h$ via ghost points; no boundary values of $c$ are prescribed.`,
      raw`Constant $\kappa>0$, and the cosine mode is nonzero: $j\in\{1,\dots,m-3\}$ (the constant zero mode $j=0$ is excluded).`,
      raw`$\phi=j\pi\Delta z/(2h)$ and the interior unknowns are $\tilde c_k$ for $k=2,\dots,m-1$.`,
      ...(suffix.endsWith("::tf") ? [raw`The limit is taken for $\Delta z\ll h/j$.`] : []),
    ]);
  }
  const x = q("c40::qb3::base1::mc");
  setOption(x, "C", raw`The discrete problem has one no-flux (Neumann) boundary condition at each end, and these two boundary conditions close the $m-2$ interior unknowns $\tilde c_k$ for $k=2,\dots,m-1$.`);
  setReason(x, "C", raw`There is one no-flux (Neumann) boundary condition at each end; these two conditions close the $m-2$ interior unknowns for $k=2,\dots,m-1$.`);
  appendRationale(x, raw`The boundary conditions are Neumann (no-flux) conditions, not prescribed boundary values.`);
}
// #55–56 — e^{-i omega t} convention and Delta t > 0
{
  for (const suffix of ["c41::qb2::base2::mc", "c41::qb2::base2::sc"]) {
    const x = q(suffix);
    editPrompt(x, raw`and $\Delta t\ne0$.`, raw`and $\Delta t>0$. Use the convention $\tilde c\propto e^{-\mathrm{i}\omega t}$ with $\omega=\omega_r+\mathrm{i}\omega_i$, so that $\varrho=e^{-\mathrm{i}\omega\Delta t}$.`);
    replaceAssumption(x, raw`The time step satisfies $\Delta t\ne0$.`, raw`The time step satisfies $\Delta t>0$, with the convention $\tilde c\propto e^{-\mathrm{i}\omega t}$ and $\omega=\omega_r+\mathrm{i}\omega_i$; hence $\varrho=e^{-\mathrm{i}\omega\Delta t}$ and $\omega_r=-\arg(\varrho)/\Delta t$.`);
    appendRationale(x, raw`The minus sign in $\omega_r=-\arg(\varrho)/\Delta t$ follows from the stated $e^{-\mathrm{i}\omega t}$ convention and $\Delta t>0$.`);
  }
}
// #57 — von Neumann analysis is tied to periodic/unbounded grid; no arbitrary-BC generalization
{
  const x = q("c41::qb3::mc");
  editPrompt(x, raw`Which of the following statements are correct?`, raw`The von Neumann analysis assumes an unbounded or periodic uniform grid; boundary conditions may add further restrictions. Which of the following statements are correct?`);
  replaceAssumption(x, raw`Boundary conditions are neglected in the von Neumann analysis.`, raw`The von Neumann analysis assumes an unbounded or periodic uniform grid; it does not by itself guarantee stability for arbitrary boundary conditions or nonuniform grids.`);
  setOption(x, "D", raw`The von Neumann condition $D\le 1/2$ is necessary and sufficient for stability for every boundary condition and every grid.`);
  setReason(x, "D", raw`The von Neumann criterion assumes a uniform (periodic/unbounded) grid and neglects boundaries; boundary conditions or a nonuniform grid can impose stricter limits.`);
  appendRationale(x, raw`The von Neumann criterion is derived for a uniform unbounded/periodic grid; claims about arbitrary boundary conditions are not valid.`);
}
// #58–59 — D held fixed during refinement
{
  for (const suffix of ["c41::qb6::mc", "c41::qb6::tf"]) {
    const x = q(suffix);
    addAssumption(x, raw`When $\Delta t$ and $\Delta z$ are refined together, $D=\kappa\Delta t/\Delta z^2$ is held fixed unless stated otherwise.`);
  }
  const x = q("c41::qb6::tf");
  editPrompt(x, raw`the modified equation is`, raw`when $\Delta t$ and $\Delta z$ are refined together with $D=\kappa\Delta t/\Delta z^2$ held fixed, the modified equation is`);
  const y = q("c41::qb6::mc");
  editPrompt(y, raw`Which of the following statements are correct?`, raw`When both $\Delta t$ and $\Delta z$ are refined together, $D=\kappa\Delta t/\Delta z^2$ is held fixed unless stated otherwise. Which of the following statements are correct?`);
}
// #61 — ADI alternates between successive directional substeps
{
  const assump = raw`In each full time step ADI advances through successive directional substeps (e.g., an implicit sweep in one direction followed by an implicit sweep in the other), alternating the sweep direction between substeps and from one time step to the next.`;
  for (const suffix of ["c43::qb4::base2::mc", "c43::qb4::base2::tf", "c43::qb4::base2::sc"]) {
    const x = q(suffix);
    replaceAssumption(x, raw`ADI changes the direction of the implicit sweep at every time step.`, assump);
  }
  const mc = q("c43::qb4::base2::mc");
  setOption(mc, "C", raw`They alternate the direction of the implicit sweep between successive directional substeps (and hence from one time step to the next).`);
  setReason(mc, "C", raw`ADI uses successive directional substeps and alternates the implicit-sweep direction between them (and across time steps).`);
  const tf = q("c43::qb4::base2::tf");
  setPrompt(tf, raw`Alternating direction implicit (ADI) methods alternate the direction of the implicit sweep between successive directional substeps within a time step (e.g., x then y), which helps when the stability of the horizontal diffusion discretization is a concern.`);
  const sc = q("c43::qb4::base2::sc");
  setOption(sc, "B", raw`They alternate the direction of the implicit sweep between successive directional substeps within each time step (e.g., x then y), and help when the stability of the horizontal diffusion discretization is a concern.`);
  appendRationale(mc, raw`The alternation occurs between successive directional substeps, not merely as a vague change of direction at every step.`);
}
// #60 — exclude the zero wavenumber (b=0) where the two roots are +1 and -1
{
  for (const suffix of ["c42::qb5::base1::tf", "c42::qb5::base1::sc", "c42::qb5::base1::mc"]) {
    const x = q(suffix);
    if (x.kind === "trueFalse") {
      editPrompt(x, raw`with $D=\kappa\Delta t/\Delta z^2>0$ and $b=4D\sin^2(k_z\Delta z/2)$,`, raw`with $D=\kappa\Delta t/\Delta z^2>0$, $0<k_z\Delta z\le\pi$, and $b=4D\sin^2(k_z\Delta z/2)>0$,`);
    } else {
      editPrompt(x, raw`with $D=\kappa\Delta t/\Delta z^2>0$, $b=4D\sin^2(k_z\Delta z/2)$,`, raw`with $D=\kappa\Delta t/\Delta z^2>0$, $0<k_z\Delta z\le\pi$, $b=4D\sin^2(k_z\Delta z/2)>0$,`);
    }
    addAssumption(x, raw`The wavenumber is nonzero: $0<k_z\Delta z\le\pi$, so $b=4D\sin^2(k_z\Delta z/2)>0$ and the special case $b=0$ (where the roots are $+1$ and $-1$) is excluded.`);
  }
}
// #62 — source term variance claim must not infer "increases" from "can have either sign"
{
  const x = q("c44::qb4::base1::mc");
  setOption(x, "C", raw`If $S\ge0$ and $c\ge0$, then the source term $\int_{\mathcal{V}}Sc\,d\mathcal{V}\ge0$, so a source tends to increase the variance.`);
  setReason(x, "C", raw`For a nonnegative source and concentration, $\int Sc\,dV\ge0$, so a source tends to increase the variance; a source term that can change sign is not by itself guaranteed to increase it.`);
  appendRationale(x, raw`Option C is correct only in the stated sign case: if $S\ge0$ and $c\ge0$, then $\int Sc\,dV\ge0$ and the source tends to increase variance.`);
}
// #63 + #77 family — add the boundary condition needed for integral / variance / range statements
{
  const oldPhrase = raw`with zero diffusive flux on the boundary and a divergence-free velocity field`;
  const newPhrase = raw`with zero diffusive flux on the boundary, a divergence-free velocity field, and zero normal flow at the boundary (or a periodic domain)`;
  const boundaryAssumption = raw`The boundary is impermeable (zero normal flow) or periodic, so no advective flux crosses the boundary; the diffusive flux is zero.`;
  const boundarySuffixes = [
    "c44::qb4::base1::sc", "c44::qb4::base1::mc",
    "c44::qb4::base2::tf", "c44::qb4::base2::sc", "c44::qb4::base2::mc",
    "c44::qb4::base3::sc", "c44::qb4::base3::mc",
  ];
  for (const suffix of boundarySuffixes) {
    const x = q(suffix);
    editPrompt(x, oldPhrase, newPhrase);
    addAssumption(x, boundaryAssumption);
  }
  const tf1 = q("c44::qb4::base1::tf");
  editPrompt(tf1, raw`In the variance budget (6.5),`, raw`In the variance budget (6.5) for a domain with zero diffusive flux and zero normal flow at the boundary (or a periodic domain),`);
  addAssumption(tf1, boundaryAssumption);
}
// #67 — specify forward Euler for D
{
  const x = q("c47::qb2::mc");
  setOption(x, "D", raw`Forward Euler in time applied to this centered semi-discrete scheme is unconditionally unstable and does not conserve the variance, which instead grows rapidly.`);
  setReason(x, "D", raw`Forward Euler applied to the centered semi-discrete scheme is unconditionally unstable: the amplification factor exceeds one for every nonzero wavenumber.`);
  setReason(x, "C", raw`Variance conservation holds only for the semi-discrete equations; forward Euler in time is unconditionally unstable and does not conserve the variance.`);
  appendRationale(x, raw`In D, the explicit time discretization is forward Euler.`);
}
// #68–69 — upwind still needs a physical upstream inflow condition; only the artificial downstream BC is absent
{
  const mc = q("c47::qb8::base2::mc");
  setOption(mc, "C", raw`The numerical domain of dependence includes the downstream cell $i+1$, so an artificial downstream boundary condition is required.`);
  setOption(mc, "D", raw`The scheme needs no artificial downstream boundary condition or special initialization, provided the physical inflow value at the upstream boundary is prescribed.`);
  setReason(mc, "C", raw`The update uses cells $i$ and $i-1$ only; the downstream cell $i+1$ does not enter, so no artificial downstream boundary condition is needed.`);
  setReason(mc, "D", raw`The stencil is upstream-only, so no artificial downstream boundary condition or special initialization is needed; a physical upstream inflow value is still required.`);
  addAssumption(mc, raw`A physical inflow value at the upstream boundary is prescribed; no artificial downstream boundary condition is needed.`);
  const tf = q("c47::qb8::base2::tf");
  setPrompt(tf, raw`For one-dimensional pure advection with constant $u>0$ on a uniform grid ($\Delta x\neq 0$, $C=u\Delta t/\Delta x$), the upwind (donor cell) scheme $\tilde c_i^{n+1}=\tilde c_i^{n}-C(\tilde c_i^{n}-\tilde c_{i-1}^{n})$, obtained by taking the inflow solely from the upstream cell over the single time step from $t^n$ to $t^{n+1}$, needs no artificial downstream boundary condition and no special initialization, provided the physical inflow value at the upstream boundary is prescribed.`);
  addAssumption(tf, raw`A physical inflow value at the upstream boundary is prescribed; no artificial downstream boundary condition is needed.`);
  appendRationale(mc, raw`Upstream dependence removes only the artificial downstream condition; the physical inflow condition at the upstream boundary remains.`);
  appendRationale(tf, raw`Upstream dependence removes only the artificial downstream condition; the physical inflow condition at the upstream boundary remains.`);
}
// #70–71 — display the actual combined update
{
  const update = raw`The resulting update is $\tilde c_i^{n+1}=\tilde c_i^{n}-\frac{\mathrm{B}}{2}(\tilde c_i^{n}+\tilde c_i^{n+1})-\frac{\mathrm{C}}{2}(\tilde c_{i+1}^{n}-\tilde c_{i-1}^{n})+\frac{\mathrm{C}^{2}}{2}(\tilde c_{i+1}^{n}-2\tilde c_i^{n}+\tilde c_{i-1}^{n})$, with $\mathrm{B}=K\Delta t$ and $\mathrm{C}=u\Delta t/\Delta x$.`;
  const mc = q("c48::qb1::mc");
  editPrompt(mc, raw`Which of the following statements are correct?`, `${update} Which of the following statements are correct?`);
  addAssumption(mc, raw`$\mathrm{B}=K\Delta t$ and $\mathrm{C}=u\Delta t/\Delta x$; the combined update is the one displayed in the stem.`);
  const tf = q("c48::qb1::tf");
  setPrompt(tf, raw`For the one-dimensional equation $\partial c/\partial t + u\,\partial c/\partial x = -Kc$ with constant $u$ and $K$ and zero diffusion, combining the second-order Lax–Wendroff advection scheme with the second-order trapezoidal scheme for the decay term gives $\tilde c_i^{n+1}=\tilde c_i^{n}-\frac{\mathrm{B}}{2}(\tilde c_i^{n}+\tilde c_i^{n+1})-\frac{\mathrm{C}}{2}(\tilde c_{i+1}^{n}-\tilde c_{i-1}^{n})+\frac{\mathrm{C}^{2}}{2}(\tilde c_{i+1}^{n}-2\tilde c_i^{n}+\tilde c_{i-1}^{n})$, with $\mathrm{B}=K\Delta t$ and $\mathrm{C}=u\Delta t/\Delta x$; this scheme is only first order whenever $uK\neq0$.`);
  addAssumption(tf, raw`$\mathrm{B}=K\Delta t$ and $\mathrm{C}=u\Delta t/\Delta x$; the combined update is the one displayed in the stem.`);
}
// #72 — asymptotic refinement condition for the modified equation
{
  const x = q("c48::qb2::tf");
  editPrompt(x, raw`the scheme $\tilde c_i^{n+1}=`, raw`in the asymptotic limit $\Delta t\to0$ with $\mathrm{C}=u\Delta t/\Delta x$ held fixed and nonzero (so $\mathrm{B}=K\Delta t\to0$), the scheme $\tilde c_i^{n+1}=`);
  addAssumption(x, raw`The modified equation is the leading asymptotic result for $\Delta t\to0$ with $\mathrm{C}=u\Delta t/\Delta x$ fixed and nonzero (so $\mathrm{B}=K\Delta t\to0$).`);
  appendRationale(x, raw`The leading-order modified equation is an asymptotic result under the stated refinement condition.`);
}
// #73–74 — A>=0, K>=0 for the stability analysis
{
  for (const suffix of ["c48::qb3::mc", "c48::qb3::sc", "c48::qb3::tf"]) {
    const x = q(suffix);
    editPrompt(x, raw`constant $u$, $\mathcal{A}$, $K$`, raw`constant $u$, $\mathcal{A}\ge0$, $K\ge0$`);
    addAssumption(x, raw`The diffusivity and sink rate are nonnegative: $\mathcal{A}\ge0$, $K\ge0$ (hence $B\ge0$ and $D\ge0$).`);
    appendRationale(x, raw`With $\mathcal{A}\ge0$ and $K\ge0$, the short-wave bound $B+2C^2+4D\le2$ is both necessary and sufficient (Numerical Exercise 6-13).`);
  }
}
// #75–76 — A>=0, K>=0 for the combined-scheme stability claims
{
  for (const suffix of ["c48::qb4::base2::mc", "c48::qb4::base2::tf", "c48::qb4::base2::sc"]) {
    const x = q(suffix);
    if (x.kind !== "trueFalse") {
      editPrompt(x, raw`$B=K\Delta t$, $C=u\Delta t/\Delta x$ and $D=\mathcal{A}\Delta t/\Delta x^2$`, raw`$u$, $\mathcal{A}\ge0$, $K\ge0$ and $B=K\Delta t$, $C=u\Delta t/\Delta x$ and $D=\mathcal{A}\Delta t/\Delta x^2$`);
    } else {
      editPrompt(x, raw`with $B=K\Delta t$, $C=u\Delta t/\Delta x$ and $D=\mathcal{A}\Delta t/\Delta x^2$`, raw`with $u$, $\mathcal{A}\ge0$, $K\ge0$ and $B=K\Delta t$, $C=u\Delta t/\Delta x$ and $D=\mathcal{A}\Delta t/\Delta x^2$`);
    }
    replaceAssumption(x, raw`The combined scheme is explicit and linear, with constant $u$, $\mathcal{A}$ and $K$.`, raw`The combined scheme is explicit and linear, with constant $u$, $\mathcal{A}\ge0$ and $K\ge0$.`);
    addAssumption(x, raw`The short-wave bound $B+2C^2+4D\le2$ is also sufficient when $\mathcal{A}\ge0$ and $K\ge0$ (Numerical Exercise 6-13).`);
  }
}
// #77 — distinguish positivity preservation from strict max-min monotonicity; C is false
{
  const mc = q("c48::qb5::base1::mc");
  editPrompt(mc, raw`Which of the following statements about the monotonicity of this scheme are correct?`, raw`Here monotonicity means the strict max-min property (no value outside the initial range), which is stronger than positivity preservation. Which of the following statements about the monotonicity of this scheme are correct?`);
  setOption(mc, "C", raw`If all $a_k\ge0$, damping cannot create new extrema, so the scheme is monotonic in all situations.`);
  setTruth(mc, "C", false);
  setReason(mc, "C", raw`Nonnegative coefficients preserve positivity for nonnegative data, but when $B>0$ a uniform positive field decays to $(1-B)c<c$, a new lower minimum; positivity preservation is not strict max-min monotonicity.`);
  setKey(mc, ["A", "B"]);
  setReason(mc, "A", raw`A negative coefficient maps a single-point positive input to a negative output, creating a new minimum and violating strict max-min monotonicity.`);
  setReason(mc, "B", raw`Consistency gives $\sum_k a_k=1-B<1$ when $B>0$, so the positive weights sum to less than one and the scheme damps while interpolating.`);
  appendRationale(mc, raw`Option C is false under strict max-min monotonicity: with $B>0$, nonnegative coefficients preserve positivity but damping creates a new lower minimum.`);
  const sc = q("c48::qb5::base1::sc");
  editPrompt(sc, raw`Which condition on the coefficients is necessary and sufficient for the scheme to be monotonic (to create no new extrema)?`, raw`Which condition on the coefficients is necessary and sufficient for the scheme to be positivity-preserving (nonnegative data remain nonnegative)? (Strict max-min monotonicity is a stronger, distinct property when $B>0$.)`);
  setReason(sc, "B", raw`All coefficients nonnegative makes the update a nonnegative weighted combination of nonnegative values, preserving positivity; strict max-min monotonicity is a stronger property when $B>0$.`);
  const tf = q("c48::qb5::base1::tf");
  setPrompt(tf, raw`For an explicit linear scheme $\tilde c_i^{n+1}=\sum_{k=-p}^{q} a_k\tilde c_{i+k}^{n}$ with constant coefficients, linear sink $-Kc$ ($K\ge0$), $B=K\Delta t$, and consistency $\sum_k a_k=1-B$, nonnegative stencil coefficients $a_k\ge0$ make the update positivity-preserving for nonnegative data; however, when $B>0$ damping can lower a positive minimum, so positivity preservation is not the same as strict max-min monotonicity.`);
  setReason(tf, "expectedAnswer", raw`The statement distinguishes positivity preservation from strict monotonicity incrementally; it is true as stated.`);
  appendRationale(tf, raw`The statement is corrected to distinguish positivity preservation from strict max-min monotonicity when $B>0$.`);
}
// #78–79 — sign conditions for velocity/diffusivity and Péclet number
{
  for (const suffix of ["c48::qb5::base2::mc", "c48::qb5::base2::tf", "c48::qb5::base2::sc"]) {
    const x = q(suffix);
    editPrompt(x, raw`with $B=K\Delta t$, $C=u\Delta t/\Delta x$, $D=\mathcal{A}\Delta t/\Delta x^{2}$, $\mathcal{A}\neq0$ and $\Delta x\neq0$`, raw`with constant $u>0$, $\mathcal{A}>0$, $K\ge0$, $B=K\Delta t$, $C=u\Delta t/\Delta x$, $D=\mathcal{A}\Delta t/\Delta x^{2}>0$ and $\Delta x>0$`);
    addAssumption(x, raw`Velocity and diffusivity signs are fixed: $u>0$, $\mathcal{A}>0$, $K\ge0$, $\Delta x>0$, so $C>0$, $D>0$ and $Pe_{\Delta x}=C/D>0$.`);
  }
}
// #80 — state the incompressible model
{
  for (const suffix of ["c49::qb2::base1::mc", "c49::qb2::base1::tf", "c49::qb2::base1::sc"]) {
    const x = q(suffix);
    editPrompt(x, raw`On a uniform Cartesian grid`, raw`For an incompressible flow ($\nabla\cdot\mathbf u=0$) on a uniform Cartesian grid`);
    addAssumption(x, raw`The flow is incompressible, $\nabla\cdot\mathbf u=0$; the discrete non-divergence condition is the discrete form of this constraint.`);
  }
}
// #82 — "no extra storage" means no third tracer array
{
  const tf = q("c49::qb6::tf");
  editPrompt(tf, raw`so that no extra storage is needed.`, raw`so that no third tracer array beyond the old and new arrays is needed.`);
  addAssumption(tf, raw`"No extra storage" means no additional full two-dimensional tracer array beyond the old and new arrays.`);
  const sc = q("c49::qb6::sc");
  editOption(sc, "B", raw`so no additional storage is needed.`, raw`so no third tracer array beyond the old and new arrays is needed.`);
  addAssumption(sc, raw`"No extra storage" means no additional full two-dimensional tracer array beyond the old and new arrays.`);
  const mc = q("c49::qb6::mc");
  editOption(mc, "C", raw`so no additional storage is required.`, raw`so no third tracer array beyond the old and new arrays is required.`);
  addAssumption(mc, raw`"No extra storage" means no additional full two-dimensional tracer array beyond the old and new arrays.`);
}
// #83 — define the computational-cost baseline
{
  const mc = q("c49::qb7::base2::mc");
  editPrompt(mc, raw`Which statements about the computational cost and the upwinding requirement are correct?`, raw`For this cost comparison the baseline is the two successive one-dimensional sweeps (one application of each operator), not an unsplit two-dimensional scheme. Which statements about the computational cost and the upwinding requirement are correct?`);
  setOption(mc, "A", raw`The splitting costs no more than applying the two baseline one-dimensional sweeps.`);
  setOption(mc, "C", raw`With the upwinding handled correctly and a TVD scheme used, the result is a significant improvement at no extra cost relative to the two baseline one-dimensional sweeps.`);
  setOption(mc, "D", raw`The splitting requires roughly twice the computational work of the two baseline one-dimensional sweeps.`);
  addAssumption(mc, raw`Cost baseline: two successive one-dimensional sweeps (one application of each operator).`);
  const sc = q("c49::qb7::base2::sc");
  editPrompt(sc, raw`Which statement correctly describes the computational cost of the splitting and the upwinding requirement in non-uniform flow?`, raw`The cost baseline is two successive one-dimensional sweeps (one application of each operator). Which statement correctly describes the computational cost of the splitting and the upwinding requirement in non-uniform flow?`);
  addAssumption(sc, raw`Cost baseline: two successive one-dimensional sweeps (one application of each operator).`);
}
// #84 — do not equate uniform-state preservation with global tracer conservation
{
  const tf = q("c49::qb9::tf");
  editPrompt(tf, raw`arises because that sub-step is not characterized by zero divergence of its one-dimensional velocity field and does not conserve the tracer.`, raw`arises because that sub-step is not characterized by zero divergence of its one-dimensional velocity field; this is a failure of uniform-state preservation, which is distinct from global tracer conservation.`);
  addAssumption(tf, raw`Uniform-state preservation (a constant field stays constant) is distinct from global tracer conservation (the domain integral is conserved).`);
  appendRationale(tf, raw`The sub-step fails to preserve a uniform field; that is uniform-state preservation, not a claim that global tracer conservation fails.`);
  const sc = q("c49::qb9::sc");
  editOption(sc, "A", raw`and the tracer is not conserved;`, raw`, so it does not preserve a uniform tracer field (a uniform-state preservation failure distinct from global tracer conservation);`);
  editPrompt(sc, raw`Which statement correctly identifies the cause of the resulting $\tilde c_{i,j}^{\star}\neq\mathcal{C}$ and the role of the pseudo-compressible $\rho$-system?`, raw`Which statement correctly identifies the cause of the resulting $\tilde c_{i,j}^{\star}\neq\mathcal{C}$, the role of the pseudo-compressible $\rho$-system, and the distinction between uniform-state preservation and global tracer conservation?`);
  appendRationale(sc, raw`The failure is of uniform-state preservation; do not equate it with failure of global tracer conservation.`);
}

// ---- synchronize mirrors/metadata ----
for (const qid of touched) {
  const x = qs.find((y) => y.questionId === qid);
  const meta = x.assessmentMeta = x.assessmentMeta || {};
  if (x.kind === "trueFalse") {
    meta.statement = x.statement;
    meta.expectedAnswer = x.expectedAnswer;
    if (x.question && !x.question.includes(x.statement)) x.question = `Determine whether the following statement is true or false: ${x.statement}`;
  } else {
    meta.stem = x.question;
    meta.options = x.options;
    meta.optionTruth = x.optionTruth;
    if (x.kind === "singleChoice") meta.correctOption = x.correctOption;
    if (x.kind === "multiChoice") meta.correctOptions = x.correctOptions;
  }
  delete meta.notation; // force a fresh notation legend language rebuild for edited items
}
console.log(JSON.stringify({ apply: APPLY, touched: touched.size, items: [...touched].map((id) => id.split("::").slice(-4).join("::")) }, null, 2));
if (!APPLY) process.exit(0);
writeJsonlAtomic(QF, qs);
// sync per-chunk mirrors
let mirrors = 0;
for (const f of fs.readdirSync(MIRROR)) {
  if (!f.endsWith(".json")) continue;
  const p = path.join(MIRROR, f); const j = JSON.parse(fs.readFileSync(p, "utf8"));
  if (!j || !Array.isArray(j.items)) continue;
  let changed = false;
  for (let i = 0; i < j.items.length; i++) {
    const x = qs.find((y) => y.questionId === j.items[i].questionId);
    if (x && touched.has(x.questionId)) { j.items[i] = x; changed = true; }
  }
  if (changed) { writeJson(p, j); mirrors++; }
}
// record the touched ids for the notation refresh + next evaluation step
writeJson(path.join(step4, "ds-critique-touched-ids.json"), { at: new Date().toISOString(), ids: [...touched].sort() });
console.log(`APPLIED: ${touched.size} items, ${mirrors} mirrors`);

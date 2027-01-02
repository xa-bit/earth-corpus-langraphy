#!/usr/bin/env node
"use strict";
/**
 * Repair the three items flagged by DS after the v12 all-cell adjudication:
 *  1. c89::qb1::base1::tf (Ch12): formula is correct once P_k is identified as the
 *     Montgomery potential and Δρ_k = ρ_{k+1}-ρ_k; add public definitions/rationale
 *     (no key change; true).
 *  2. c94::qb5::base1::mc (Ch13): stem assumes ω²≠f²; option D's inclusive range
 *     contradicted the stem and nonzero-solution condition. Change D to the strict
 *     range f²<ω²<N_max² (both endpoints excluded); key A,C,D unchanged.
 *  3. c128::qb7::base2::tf (Ch19): public statement lacked the midlatitude eddy
 *     conditions and definitions; make the statement explicitly conditional on them
 *     and define (19.16)/ω in assumptions; key True unchanged.
 * Updates section-questions.jsonl and the relevant chunk mirrors.
 */
const fs = require("fs");
const path = require("path");
const { readJsonl, readJson, writeJsonlAtomic, writeJson } = require("../src/workflow/services/store");
const ROOT = process.argv.find((x) => x.startsWith("--output-root="))?.slice("--output-root=".length) || "/Users/xsc/d/try/book";
const RUN = "section-chunks-review-v2";
const step4 = path.join(ROOT, "Introduction to Geophysical Fluid Dynamics", "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const QF = path.join(step4, "section-questions.jsonl");
const ID = (s) => `Introduction to Geophysical Fluid Dynamics::${s}`;
const C89 = ID("c89::qb1::base1::tf"), C94 = ID("c94::qb5::base1::mc"), C128 = ID("c128::qb7::base2::tf");
const qs = readJsonl(QF);
const byId = new Map(qs.map((q) => [q.questionId, q]));
const c89 = byId.get(C89), c94 = byId.get(C94), c128 = byId.get(C128);
if (!c89 || !c94 || !c128) throw new Error("target item missing");

// --- 1. c89 (Ch12): clarify Montgomery potential / density jump ---
c89.rationale = "True. In the layered model the layer thicknesses $h_k$ obey the volume-conservation (continuity) equations, while the Montgomery potentials follow from hydrostatic balance across each interface. With $P_k$ the Montgomery potential of layer $k$, $z_k$ the interface elevation (same upward datum), and $\\Delta\\rho_k=\\rho_{k+1}-\\rho_k$, pressure continuity at $z_k$ gives $P_{k+1}=P_k+\\Delta\\rho_k g z_k$ for $k=1,\\ldots,m-1$, the direct generalization of (12.14). When all density jumps equal $\\Delta\\rho$, it reduces to $P_{k+1}=P_k+\\Delta\\rho g z_k$.";
c89.assumptions = [
  "m isopycnal layers of constant density $\\rho_k$ with layer-interface heights $z_k$ and density jumps $\\Delta\\rho_k=\\rho_{k+1}-\\rho_k$ (possibly different for each layer).",
  "The interface heights $z_k$ are measured upward from the same datum as the Montgomery potentials; $P_k$ denotes the Montgomery potential of layer $k$, not the physical pressure.",
  "Hydrostatic balance holds within each layer; $g$ is the gravitational acceleration.",
];
if (c89.notation) {
  c89.notation = c89.notation
    .replace("- $P_k$ — pressure at layer k, obtained from the hydrostatic recursion", "- $P_k$ — Montgomery potential of layer $k$ (not the physical pressure), obtained from the hydrostatic recursion")
    .replace("- $P_{k+1}$ — pressure at the next layer, k+1, in the hydrostatic recursion", "- $P_{k+1}$ — Montgomery potential of layer $k+1$")
    .replace("- $\\Delta\\rho_k$ — density jump across the interface of layer k, possibly different for each layer", "- $\\Delta\\rho_k=\\rho_{k+1}-\\rho_k$ — density jump across the interface $z_k$ of layer $k$, possibly different for each layer");
}
if (c89.assessmentMeta) c89.assessmentMeta.notation = c89.notation;

// --- 2. c94 (Ch13): strict open frequency range in option D ---
const oldD = "The identity permits real frequencies in the range $f^2\\le\\omega^2\\le N_{\\max}^2$.";
const newD = "The identity permits real frequencies only in the range $f^2<\\omega^2<N_{\\max}^2$; both endpoints are excluded.";
const optD = c94.options.find((o) => o.label === "D");
if (!optD || optD.text !== oldD) throw new Error("c94 option D anchor mismatch: " + (optD && optD.text));
optD.text = newD;
if (c94.assessmentMeta && Array.isArray(c94.assessmentMeta.options)) {
  const amD = c94.assessmentMeta.options.find((o) => o.label === "D");
  if (amD) amD.text = newD;
}
c94.rationale = "Option A is the integral identity (13.20), with nonnegative left-hand side. B is false: for $\\omega^2<f^2$, $N^2-\\omega^2>0$ while $\\omega^2-f^2<0$, so the coefficient is negative everywhere and the right-hand side would be negative. C is true: for $\\omega^2>N_{\\max}^2$, the coefficient is negative everywhere, again contradicting nonnegativity. Because $N^2>f^2$, the sign argument leaves $f^2\\le\\omega^2\\le N_{\\max}^2$; the stem explicitly excludes $\\omega^2=f^2$, and $\\omega^2=N_{\\max}^2$ would force the right-hand side to vanish and hence $\\mathcal W\\equiv0$, contradicting the non-identically-zero solution. Therefore the permitted real frequencies satisfy the strict range $f^2<\\omega^2<N_{\\max}^2$, so D is correct.";
c94.optionTruth = c94.optionTruth || {};
c94.optionTruth.D = { truth: true, reason: "The sign argument excludes $\\omega^2<f^2$ and $\\omega^2>N_{\\max}^2$; the stem excludes $\\omega^2=f^2$, and $\\omega^2=N_{\\max}^2$ would force $\\mathcal W\\equiv0$. Hence the permitted range is $f^2<\\omega^2<N_{\\max}^2$." };
if (c94.assessmentMeta && c94.assessmentMeta.optionTruth) c94.assessmentMeta.optionTruth = c94.optionTruth;
c94.correctOptions = ["A", "C", "D"];
if (c94.assessmentMeta && Array.isArray(c94.assessmentMeta.correctOptions)) c94.assessmentMeta.correctOptions = ["A", "C", "D"];

// --- 3. c128 (Ch19): make the TF statement explicitly conditional on midlatitude eddy conditions ---
const c128statement = "In the Northern Hemisphere midlatitudes, under the Boussinesq approximation with constant reference density $\\rho_0>0$, an $f$-plane with $f>0$, and $N^2>0$ constant in $y$, assume the eddy heat-flux and eddy momentum-flux terms in the zonal-mean meridional momentum balance (19.16) are both positive and together exceed the heating term, and that eddy activity weakens beyond about $60^\\circ$. Then $\\omega>0$ in the indirect Ferrel cell, the Ferrel cell extends to about $60^\\circ$, and direct cells exist beyond that latitude.";
c128.statement = c128statement;
c128.question = "Determine whether the following statement is true or false: " + c128statement;
if (c128.assessmentMeta) c128.assessmentMeta.statement = c128statement;
c128.rationale = "True. At midlatitudes the eddy heat-flux and momentum-flux terms in (19.16) are $\\partial^2\\overline{v'T'}/\\partial y^2<0$ and $\\partial^2\\overline{u'v'}/\\partial y\\partial z<0$ inside minus signs, so both eddy-flux contributions are positive and, under the stated midlatitude balance, together exceed the $\\bar Q$ term. Hence $\\omega>0$, the residual circulation is an indirect Ferrel cell, and it extends to about $60^\\circ$ where eddy activity weakens; beyond that, direct cells exist.";
c128.assumptions = [
  "Boussinesq approximation with constant reference density $\\rho_0>0$; $f$-plane with $f>0$; $N^2>0$ constant in $y$.",
  "Equation (19.16) is the zonal-mean meridional momentum balance; $\\omega$ is the pressure-coordinate vertical velocity, positive upward.",
  "In the midlatitudes the eddy heat-flux term and the eddy momentum-flux term in (19.16) are both positive and together exceed the heating term.",
  "Eddy activity is strongest at midlatitudes and weakens beyond about $60^\\circ$, where direct cells reappear.",
];

writeJsonlAtomic(QF, qs);
const mirrors = ["c89", "c94", "128"];
// mirror files are keyed by the chunk number: c89 -> c089? use actual files by scanning items
const mirDir = path.join(step4, "section-questions");
let written = 0;
for (const f of fs.readdirSync(mirDir)) {
  if (!f.endsWith(".json")) continue;
  const p = path.join(mirDir, f);
  const j = readJson(p, null);
  if (!j || !Array.isArray(j.items)) continue;
  let ch = false;
  for (const it of j.items) {
    if (it.questionId === C89) { for (const k of ["question", "statement", "rationale", "assumptions", "notation", "assessmentMeta"]) if (c89[k] !== undefined) it[k] = c89[k]; ch = true; }
    if (it.questionId === C94) { for (const k of ["question", "statement", "options", "optionTruth", "correctOptions", "rationale", "assumptions", "assessmentMeta"]) if (c94[k] !== undefined) it[k] = c94[k]; ch = true; }
    if (it.questionId === C128) { for (const k of ["question", "statement", "expectedAnswer", "rationale", "assumptions", "assessmentMeta"]) if (c128[k] !== undefined) it[k] = c128[k]; ch = true; }
  }
  if (ch) { writeJson(p, j); written++; }
}
console.log(JSON.stringify({ ok: true, repaired: [C89, C94, C128], mirrorsWritten: written, c94Key: c94.correctOptions, c128Expected: c128.expectedAnswer }, null, 2));

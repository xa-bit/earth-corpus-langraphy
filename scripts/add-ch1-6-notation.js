#!/usr/bin/env node
"use strict";

/**
 * Ch1-6 notation / variable-legend enrichment.
 *
 * 1) Normalize raw `f_*` to proper math `$f_{*}$` (inside math: `f_{*}`).
 *    The c23 qb1 base1 items are rewritten explicitly because they mix plain
 *    Unicode math with LaTeX and the options were raw text.
 * 2) Add a standalone `notation` field (a "变量说明栏") to every generated
 *    Ch3-4 item: relevant symbol definitions (curated for Ch3-4) + the item's
 *    own assumptions. `notationSymbols`/`notationAssumptions` are structured;
 *    `notation` is the markdown panel shown by the dashboard/reports.
 *
 * LEGACY: the generic dictionary can contradict item-local usage (e.g. U as
 * an absolute velocity component vs a velocity scale; V omitted).  Items with
 * notationSource starting with "llm-notation-audit" are skipped unless --force
 * is explicitly passed; use scripts/repair-notation.js for the canonical
 * item-aware regeneration.
 */
const fs = require("fs"), path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const ROOT = "/Users/xsc/d/try/book", BOOK = "Introduction to Geophysical Fluid Dynamics", RUN = (process.argv.find((x) => x.startsWith("--run-id=")) || "--run-id=section-chunks-review-v2").split("=")[1];
const step4 = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const QF = path.join(step4, "section-questions.jsonl");
const now = new Date().toISOString();
const qs = readJsonl(QF);
const ch34 = qs.filter((q) => /^[1-6]\./.test(String(q.sectionKey || "")) && q.generationType === "chapter14-15-block-qa-round");
if (!ch34.length) throw new Error("no Ch1-6 items found");

/* ------------------------------------------------------------------ */
/* 1. f_* normalization + explicit c23 base1 rewrites                  */
/* ------------------------------------------------------------------ */
const C23_F = {
  "c23::qb1::base1::tf": {
    question: String.raw`Determine whether the following statement is true or false: In the rotating momentum equations, the $x$-component acceleration bracket contains the Coriolis combination $f_{*}\,w-f\,v$, where $f=2\Omega\sin\varphi$ and $f_{*}=2\Omega\cos\varphi$.`,
    statement: String.raw`In the rotating momentum equations, the $x$-component acceleration bracket contains the Coriolis combination $f_{*}\,w-f\,v$, where $f=2\Omega\sin\varphi$ and $f_{*}=2\Omega\cos\varphi$.`,
    rationale: String.raw`Equation (3.2) reads $\rho(du/dt+f_{*}\,w-f\,v)=-\partial p/\partial x+$ stress-divergence terms, so the $x$-component acceleration bracket indeed contains $f_{*}\,w-f\,v$ with $f=2\Omega\sin\varphi$ and $f_{*}=2\Omega\cos\varphi$.`,
    assumptions: [String.raw`The $x$-, $y$- and $z$-axes are directed eastward, northward and upward, respectively.`, String.raw`$f=2\Omega\sin\varphi$ is the Coriolis parameter and $f_{*}=2\Omega\cos\varphi$ is the reciprocal Coriolis parameter.`],
  },
  "c23::qb1::base1::sc": {
    question: String.raw`In the rotating momentum equations with $x$ eastward, $y$ northward and $z$ upward, which Coriolis combination appears inside the acceleration bracket of the $y$-component equation?`,
    options: [
      { label: "A", text: String.raw`$f_{*}\,w-f\,v$` },
      { label: "B", text: String.raw`$f\,u$` },
      { label: "C", text: String.raw`$-f_{*}u$` },
      { label: "D", text: String.raw`$f\,v-f_{*}\,w$` },
    ],
    rationale: String.raw`Equation (3.3) is $\rho(dv/dt+f\,u)=-\partial p/\partial y+$ stress-divergence terms, so the $y$-component acceleration bracket contains $f\,u$. Option A is the $x$-component combination, option C is the $z$-component term, and option D is the negative of the $x$-component combination.`,
    assumptions: [String.raw`The $x$-, $y$- and $z$-axes are directed eastward, northward and upward, respectively.`, String.raw`$f=2\Omega\sin\varphi$ and $f_{*}=2\Omega\cos\varphi$.`],
  },
  "c23::qb1::base1::mc": {
    question: String.raw`For the rotating momentum equations with $x$ eastward, $y$ northward and $z$ upward, $f=2\Omega\sin\varphi$ and $f_{*}=2\Omega\cos\varphi$, which of the following statements are correct?`,
    options: [
      { label: "A", text: String.raw`The $x$-component acceleration bracket contains $f_{*}\,w-f\,v$.` },
      { label: "B", text: String.raw`The $y$-component acceleration bracket contains $f_{*}\,w$.` },
      { label: "C", text: String.raw`The $z$-component acceleration bracket contains $-f_{*}u$.` },
      { label: "D", text: String.raw`Setting $\Omega=0$ removes all Coriolis terms and leaves the Navier-Stokes equations.` },
    ],
    rationale: String.raw`A is correct: equation (3.2) has $f_{*}\,w-f\,v$ in the $x$-bracket. C is correct: equation (3.4) has $-f_{*}u$ in the $z$-bracket. D is correct: with $\Omega=0$ both $f$ and $f_{*}$ vanish, so the Coriolis terms drop out and the equations reduce to the Navier-Stokes equations. B is incorrect: the $y$-component bracket contains only $f\,u$, not $f_{*}\,w$.`,
    assumptions: [String.raw`The $x$-, $y$- and $z$-axes are directed eastward, northward and upward, respectively.`, String.raw`$f=2\Omega\sin\varphi$ and $f_{*}=2\Omega\cos\varphi$.`],
  },
  "c23::qb1::base1::qa": {
    assumptions: [String.raw`The $x$-, $y$- and $z$-axes are directed eastward, northward and upward, respectively.`, String.raw`$f=2\Omega\sin\varphi$ is the Coriolis parameter and $f_{*}=2\Omega\cos\varphi$ is the reciprocal Coriolis parameter, with $\Omega$ the rotation rate and $\varphi$ the latitude.`],
  },
  "c23::qb1::base1::trap": {
    assumptions: [String.raw`The $x$-, $y$- and $z$-axes are directed eastward, northward and upward, respectively.`, String.raw`$f=2\Omega\sin\varphi$ is the Coriolis parameter and $f_{*}=2\Omega\cos\varphi$ is the reciprocal Coriolis parameter, with $\Omega$ the rotation rate and $\varphi$ the latitude.`],
  },
  "c23::qb1::base2::sc": {
    options: [
      { label: "A", text: String.raw`The pressure gradient $-\partial p/\partial z$` },
      { label: "B", text: String.raw`The stress-divergence terms` },
      { label: "C", text: String.raw`The effective gravitational force $-\rho g$` },
      { label: "D", text: String.raw`The Coriolis term $-f_{*}u$` },
    ],
  },
};

function normalizeFstarString(s) {
  if (typeof s !== "string" || !s.includes("f_*")) return s;
  // Process math segments ($...$) and text segments separately.
  const parts = s.split(/(\$[^$]*\$)/g);
  return parts.map((p) => {
    if (p.startsWith("$") && p.endsWith("$")) return p.replace(/f_\*/g, "f_{*}").replace(/f_\{?\*\}/g, "f_{*}");
    return p.replace(/f_\*/g, "$f_{*}$").replace(/f_\{?\*\}/g, "$f_{*}$");
  }).join("");
}
function normalizeFstarDeep(v) {
  if (typeof v === "string") return normalizeFstarString(v);
  if (Array.isArray(v)) return v.map(normalizeFstarDeep);
  if (v && typeof v === "object") { const o = {}; for (const [k, x] of Object.entries(v)) o[k] = normalizeFstarDeep(x); return o; }
  return v;
}

const fChanged = [];
for (const q of ch34) {
  const suffix = q.questionId.split("::").slice(-4).join("::");
  const special = C23_F[suffix];
  let changed = false;
  if (special) {
    for (const [k, v] of Object.entries(special)) { q[k] = normalizeFstarDeep(v); changed = true; }
    if (q.assessmentMeta) {
      if (special.question) { q.assessmentMeta.stem = q.question; if ("statement" in q.assessmentMeta || special.statement) q.assessmentMeta.statement = q.statement; }
      if (special.options) q.assessmentMeta.options = q.options;
    }
  }
  // generic normalization on all public/explanation fields
  for (const k of ["question", "statement", "rationale", "options", "assumptions", "focusPoint", "referenceAnswer"]) {
    if (q[k] === undefined) continue;
    const before = JSON.stringify(q[k]);
    q[k] = normalizeFstarDeep(q[k]);
    if (JSON.stringify(q[k]) !== before) changed = true;
  }
  if (q.assessmentMeta) {
    const before = JSON.stringify(q.assessmentMeta);
    q.assessmentMeta = normalizeFstarDeep(q.assessmentMeta);
    if (q.assessmentMeta && q.assessmentMeta.stem === undefined && special && special.question) q.assessmentMeta.stem = q.question;
    if (JSON.stringify(q.assessmentMeta) !== before) changed = true;
  }
  if (changed) fChanged.push(q.questionId);
}

/* ------------------------------------------------------------------ */
/* 2. Symbol notes (curated for Ch3-4) + assumptions                    */
/* ------------------------------------------------------------------ */
function hasMath(text, re) { const segs = text.match(/\$[^$]*\$/g) || []; return segs.some((s) => re.test(s)); }
function matcher(re) { return (text) => re.test(text); }
const SYMBOLS = [
  { sym: String.raw`$x,y,z$`, def: String.raw`Cartesian coordinates (by default $x$ eastward, $y$ northward, $z$ upward)`, test: matcher(/(?<![A-Za-z\\])[xyz](?![A-Za-z])/) },
  { sym: String.raw`$u,v,w$`, def: String.raw`velocity components in the $x,y,z$ directions`, test: matcher(/(?<![A-Za-z\\])[uvw](?![A-Za-z])/) },
  { sym: String.raw`$t$`, def: String.raw`time`, test: matcher(/(?<![A-Za-z\\])t(?![A-Za-z])/) },
  { sym: String.raw`$\rho$`, def: String.raw`density`, test: matcher(/\\rho|ρ/) },
  { sym: String.raw`$\rho_0$`, def: String.raw`constant reference density`, test: matcher(/\\rho_0|ρ₀|ρ0/) },
  { sym: String.raw`$\rho'$`, def: String.raw`density perturbation`, test: matcher(/\\rho'|ρ'/) },
  { sym: String.raw`$\langle\rho\rangle$`, def: String.raw`ensemble/Reynolds mean density`, test: matcher(/\\langle\s*\\rho\s*\\rangle/) },
  { sym: String.raw`$\Delta\rho$`, def: String.raw`density difference between two layers/points`, test: matcher(/\\Delta\s*\\rho|Δρ/) },
  { sym: String.raw`$p$`, def: String.raw`pressure`, test: matcher(/(?<![A-Za-z\\])p(?![A-Za-z])|\\partial p/) },
  { sym: String.raw`$p_0$`, def: String.raw`hydrostatic/reference pressure`, test: matcher(/p_0|p_\{0\}|P_0|P_\{0\}|p₀/) },
  { sym: String.raw`$P_0$`, def: String.raw`reference/integration-constant pressure`, test: matcher(/P_0|P_\{0\}|P₀/) },
  { sym: String.raw`$T$`, def: String.raw`temperature (or characteristic time scale where the item uses $T$ as a scale)`, test: matcher(/(?<![A-Za-z\\])T(?![A-Za-z])/) },
  { sym: String.raw`$S$`, def: String.raw`salinity`, test: matcher(/(?<![A-Za-z\\])S(?![A-Za-z])/) },
  { sym: String.raw`$\theta$`, def: String.raw`potential temperature`, test: matcher(/\\theta|θ/) },
  { sym: String.raw`$g$`, def: String.raw`gravitational acceleration`, test: matcher(/(?<![A-Za-z\\])g(?![A-Za-z])/) },
  { sym: String.raw`$\Omega$`, def: String.raw`rotation rate`, test: matcher(/\\Omega|Ω/) },
  { sym: String.raw`$\varphi$`, def: String.raw`latitude`, test: matcher(/\\varphi|\\phi|φ/) },
  { sym: String.raw`$f$`, def: String.raw`$f=2\Omega\sin\varphi$ — Coriolis parameter`, test: matcher(/(?<![A-Za-z\\])f(?![A-Za-z])/) },
  { sym: String.raw`$f_{*}$`, def: String.raw`$f_{*}=2\Omega\cos\varphi$ — reciprocal Coriolis parameter`, test: matcher(/f_\{\*?\}|f_\*|f_\{?\*\}/) },
  { sym: String.raw`$\nu$`, def: String.raw`kinematic viscosity`, test: matcher(/\\nu|ν/) },
  { sym: String.raw`$\nu_E$`, def: String.raw`vertical eddy viscosity`, test: matcher(/\\nu_E|ν_E|νE/) },
  { sym: String.raw`$\mathcal{A}$`, def: String.raw`horizontal eddy viscosity/diffusivity`, test: matcher(/\\mathcal\{?A\}?|𝒜/) },
  { sym: String.raw`$\kappa_T$`, def: String.raw`thermal diffusivity`, test: matcher(/\\kappa_T|κ_T|κT/) },
  { sym: String.raw`$\kappa_S$`, def: String.raw`salt diffusivity`, test: matcher(/\\kappa_S|κ_S|κS/) },
  { sym: String.raw`$\kappa_E$`, def: String.raw`vertical eddy diffusivity`, test: matcher(/\\kappa_E|κ_E|κE/) },
  { sym: String.raw`$k_T$`, def: String.raw`thermal conductivity`, test: matcher(/k_T|k_\{T\}/) },
  { sym: String.raw`$C_v$`, def: String.raw`specific heat at constant volume`, test: matcher(/C_v|C_\{v\}/) },
  { sym: String.raw`$C_p$`, def: String.raw`specific heat at constant pressure`, test: matcher(/C_p|C_\{p\}/) },
  { sym: String.raw`$R$`, def: String.raw`gas constant`, test: matcher(/(?<![A-Za-z\\])R(?![A-Za-z])/) },
  { sym: String.raw`$\alpha$`, def: String.raw`coefficient of thermal expansion`, test: matcher(/\\alpha|α/) },
  { sym: String.raw`$\beta$`, def: String.raw`coefficient of saline contraction`, test: matcher(/\\beta|β/) },
  { sym: String.raw`$\tau$`, def: String.raw`stress`, test: matcher(/\\tau|τ/) },
  { sym: String.raw`$q$`, def: String.raw`heat/density flux`, test: matcher(/(?<![A-Za-z\\])q(?![A-Za-z])/) },
  { sym: String.raw`$Q$`, def: String.raw`heat input or source term`, test: matcher(/(?<![A-Za-z\\])Q(?![A-Za-z])/) },
  { sym: String.raw`$e$`, def: String.raw`internal energy per unit mass`, test: matcher(/(?<![A-Za-z\\])e(?![A-Za-z])/) },
  { sym: String.raw`$W$`, def: String.raw`vertical velocity scale (or work, where used in a thermodynamic balance)`, test: matcher(/(?<![A-Za-z\\])W(?![A-Za-z])/) },
  { sym: String.raw`$L$`, def: String.raw`horizontal length scale`, test: matcher(/(?<![A-Za-z\\])L(?![A-Za-z])/) },
  { sym: String.raw`$H$`, def: String.raw`vertical length scale`, test: matcher(/(?<![A-Za-z\\])H(?![A-Za-z])/) },
  { sym: String.raw`$U$`, def: String.raw`horizontal velocity scale`, test: matcher(/(?<![A-Za-z\\])U(?![A-Za-z])/) },
  { sym: String.raw`$P$`, def: String.raw`pressure scale`, test: matcher(/(?<![A-Za-z\\])P(?![A-Za-z0-9_])/) },
  { sym: String.raw`$Ro$`, def: String.raw`$Ro=U/(\Omega L)$ — Rossby number`, test: matcher(/Ro\b|\\mathrm\{Ro\}/) },
  { sym: String.raw`$Ek$`, def: String.raw`$Ek=\nu_E/(\Omega H^2)$ — Ekman number`, test: matcher(/Ek\b|\\mathrm\{Ek\}/) },
  { sym: String.raw`$Re$`, def: String.raw`$Re=UL/\nu_E$ — Reynolds number`, test: matcher(/Re\b|\\mathrm\{Re\}/) },
  { sym: String.raw`$Ri$`, def: String.raw`$Ri=gH\Delta\rho/(\rho_0U^2)$ — Richardson number`, test: matcher(/Ri\b|\\mathrm\{Ri\}/) },
  { sym: String.raw`$\epsilon_u$`, def: String.raw`discretization error $\epsilon_u=\tilde u-u$`, test: matcher(/\\epsilon_u|\\varepsilon_u|ε_u|epsilon_u/) },
  { sym: String.raw`$\tilde u,\tilde T$`, def: String.raw`numerical (discrete) solutions`, test: matcher(/\\tilde\s*\{?[uT]\}?|ũ|T̃/) },
  { sym: String.raw`$\Delta x$`, def: String.raw`grid spacing`, test: matcher(/\\Delta\s*x|Δx/) },
  { sym: String.raw`$\Delta t$`, def: String.raw`time step`, test: matcher(/\\Delta\s*t|Δt/) },
  { sym: String.raw`$x_b$`, def: String.raw`boundary position`, test: matcher(/x_b|x_\{b\}/) },
  { sym: String.raw`$q_b,u_b,T_b$`, def: String.raw`boundary flux, velocity and temperature`, test: matcher(/[quT]_b|[quT]_\{b\}/) },
  { sym: String.raw`$x_1,x_2,x_m$`, def: String.raw`grid nodes or boundary-adjacent nodes`, test: matcher(/x_1|x_\{1\}|x_2|x_\{2\}|x_m|x_\{m\}/) },
  { sym: String.raw`$i$`, def: String.raw`grid-cell index`, test: (s) => hasMath(s, /(?<![A-Za-z\\])i(?![A-Za-z])/) || /cell[ $]*i\b/.test(s) },
  { sym: String.raw`$a$`, def: String.raw`leading-error coefficient (as in $\epsilon_u=a\Delta t^m$)`, test: (s) => hasMath(s, /(?<![A-Za-z\\])a(?![A-Za-z])/) && /(?:\\Delta t|Δt|s\^|s\^\{?m)/.test(s) },
  { sym: String.raw`$m$`, def: String.raw`error order or exponent, as specified`, test: (s) => hasMath(s, /(?<![A-Za-z\\])m(?![A-Za-z])/) || /m>0|m\s*=\s*1/.test(s) },
  { sym: String.raw`$\eta$`, def: String.raw`surface elevation (where the item concerns a free surface)`, test: matcher(/\\eta|η/) },
  { sym: String.raw`$C_d$`, def: String.raw`drag coefficient (where the item concerns air-sea stress)`, test: matcher(/C_d|C_\{d\}|C_D/) },
  { sym: String.raw`$u_{10},v_{10}$`, def: String.raw`wind components $10\,\mathrm{m}$ above the surface`, test: matcher(/u_\{?10\}?|v_\{?10\}?|U_\{?10\}?/) },
  { sym: String.raw`$\omega$`, def: String.raw`angular frequency`, test: matcher(/\\omega|ω/) },
  { sym: String.raw`$k$`, def: String.raw`wavenumber (or an index where the item says so)`, test: matcher(/(?<![A-Za-z\\])k(?![A-Za-z])/) },
  { sym: String.raw`$N$`, def: String.raw`buoyancy frequency`, test: matcher(/(?<![A-Za-z\\])N(?![A-Za-z])/) },
  { sym: String.raw`$\lambda$`, def: String.raw`wavelength`, test: matcher(/\\lambda|λ/) },
  { sym: String.raw`$f_0$`, def: String.raw`reference Coriolis parameter`, test: matcher(/f_0|f_\{0\}|f₀/) },
  { sym: String.raw`$\beta_0$`, def: String.raw`beta parameter (variation of $f$ with latitude)`, test: matcher(/\\beta_0|β_0|β₀/) },
  { sym: String.raw`$R_d$`, def: String.raw`Rossby deformation radius`, test: matcher(/R_d|R_\{d\}|R_D/) },
  { sym: String.raw`$g'$`, def: String.raw`reduced gravity`, test: matcher(/g'|g\^\{?\\prime\}?|g′/) },
  { sym: String.raw`$\mu$`, def: String.raw`dynamic viscosity`, test: matcher(/\\mu|μ/) },
  { sym: String.raw`$c$`, def: String.raw`phase speed (or a generic coefficient, as specified)`, test: matcher(/(?<![A-Za-z\\])c(?![A-Za-z])/) },
];

function buildNotation(q) {
  const parts = [q.question || "", q.statement || "", ...(q.options || []).map((o) => o.text || ""), ...(q.assumptions || [])];
  const text = parts.join(" \n ");
  const syms = [];
  const isHumidity = /0\.608\s*q|specific humidity|humidity/i.test(text);
  const isThermo = /temperature|thermal|specific heat|C_v|k_T|potential temperature|\btheta\b|\bθ\b/i.test(text);
  const isScaling = /U\/T|time scale|characteristic time|\bT>0\b/.test(text);
  const rhoAnomaly = /(?:ρ|\\rho)\s*(?:is|denotes|denote|represents|means|refers to|=\s*the|:\s*the)?[^.]{0,55}(?:density anomaly|density perturbation|perturbation density)|(?:density anomaly|density perturbation)[^.]{0,45}(?:is|denotes|denote|represents)[^.]{0,30}(?:ρ|\\rho)/i.test(text);
  const pPerturb = /(?:\$?p\$?\s*(?:is|denotes|denote|represents|means|refers to)[^.]{0,55}(?:perturbation pressure|pressure perturbation))|(?:(?:let|take|define)\s+\$?p\$?[^.]{0,35}(?:perturbation pressure|pressure perturbation))/i.test(text);
  const pIsOrder = /(?:\border(?:s)?\s+(?:is\s+|are\s+)?\$?p\$?)|(?:truncation\s+(?:order|error)[^.]{0,40}\$?p\$?)|(?:\$?p_b\$?\s*(?:=|<=|<|>|≥|≤)|\bp_i\b)/i.test(text) && !/pressure/i.test(text);
  const qIsOrder = /(?:\border(?:s)?\s+(?:is\s+|are\s+)?\$?q\$?)|(?:truncation\s+(?:order|error)[^.]{0,40}\$?q\$?)|(?:q\s*(?:<|≤|>|≥|=)\s*p)/i.test(text) && !/flux|humidity/i.test(text);
  for (const s of SYMBOLS) {
    if (!s.test(text)) continue;
    let def = s.def;
    if (s.sym === "$q$") def = isHumidity ? "specific humidity" : (s.def || "heat/density flux");
    if (s.sym === "$T$") def = isScaling && !isThermo ? "characteristic time scale" : (isThermo ? "temperature" : "temperature (or characteristic time scale where used as a scale)");
    if (s.sym === "$W$") def = /work|Q\s*-\s*W|C_v/.test(text) ? "work per unit mass" : "vertical velocity scale";
    if (s.sym === "$\\rho$" && rhoAnomaly) def = "density anomaly (perturbation density; as defined in the stem)";
    if (s.sym === "$p$" && pPerturb) def = "perturbation pressure (as defined in the stem)";
    if (s.sym === "$p$" && pIsOrder) def = "truncation order (interior or boundary, as defined in the stem)";
    if (s.sym === "$q$" && qIsOrder) def = "truncation order (interior or boundary, as defined in the stem)";
    syms.push({ symbol: s.sym, definition: def });
  }
  // Keep a manageable panel, but retain the notation most likely to be queried.
  const symbols = syms.slice(0, 16);
  const assumptions = [...new Set((q.assumptions || []).map((x) => String(x || "").trim()).filter(Boolean))];
  const lines = [];
  lines.push("**Notation（符号说明）**");
  if (symbols.length) for (const s of symbols) lines.push(`- ${s.symbol} — ${s.definition}`);
  else lines.push("- Symbols follow the definitions in the assumptions below.");
  if (assumptions.length) {
    lines.push("", "**Assumptions（假设与约定）**");
    for (const a of assumptions) lines.push(`- ${a}`);
  }
  return { notation: lines.join("\n"), notationSymbols: symbols, notationAssumptions: assumptions };
}

let withNotation = 0, minSyms = 99, noSyms = [];
const FORCE_LEGACY = process.argv.includes("--force");
let skippedLlm = 0;
for (const q of ch34) {
  if (String(q.notationSource || "").startsWith("llm-notation-audit") && !FORCE_LEGACY) { skippedLlm++; continue; }
  const n = buildNotation(q);
  q.notation = n.notation;
  q.notationSymbols = n.notationSymbols;
  q.notationAssumptions = n.notationAssumptions;
  q.notationUpdatedAt = now;
  if (q.assessmentMeta && typeof q.assessmentMeta === "object") q.assessmentMeta.notation = n.notation;
  if (n.notation) withNotation++;
  minSyms = Math.min(minSyms, n.notationSymbols.length);
  if (!n.notationSymbols.length) noSyms.push(q.questionId);
}
writeJsonlAtomic(QF, qs);
const mirrorDir = path.join(step4, "section-questions"); let mirrors = 0;
for (const f of fs.readdirSync(mirrorDir)) {
  if (!f.endsWith(".json")) continue;
  const p = path.join(mirrorDir, f), j = readJson(p, null); if (!j || !Array.isArray(j.items)) continue;
  let ch = false;
  for (let i = 0; i < j.items.length; i++) { const q = ch34.find((x) => x.questionId === j.items[i].questionId); if (q) { j.items[i] = q; ch = true; } }
  if (ch) { writeJson(p, j); mirrors++; }
}
console.log(JSON.stringify({ ch34: ch34.length, withNotation, minSyms, noSyms: noSyms.length, fChanged: fChanged.length, fChangedIds: fChanged, mirrors }, null, 2));

#!/usr/bin/env node
"use strict";
/**
 * Deterministic review-round patches for the ch15 Lean pilot (2026-12-30 review).
 * Each patch corresponds to a defect confirmed against source block / Lean
 * records / independent derivation; the quality audit, Lean gate and DS eval
 * are re-run afterwards.
 */
const fs = require("fs");
const path = require("path");
const arg = (n, d = "") => { const h = process.argv.find((x) => x.startsWith(`--${n}=`)); return h ? h.slice(n.length + 3) : d; };
const root = path.resolve(arg("pilot-root", "/Users/xsc/d/try/book-lean-pilot"));
const step = path.join(root, "Introduction to Geophysical Fluid Dynamics", "earth corpus graphy-section-review", "step 04-knowledge-questions", "section-chunks-review-v1");
const file = path.join(step, "section-questions.jsonl");
const qs = fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x));
const bySuffix = (suf) => { const q = qs.find((x) => x.questionId.endsWith("::" + suf)); if (!q) throw new Error("missing item " + suf); return q; };

function setQ(q, text) {
  q.question = text;
  if (q.kind === "trueFalse") q.question = text.startsWith("Determine whether") ? text : `Determine whether the following statement is true or false: ${text}`;
  else q.stem = text;
  q.assessmentMeta = { ...(q.assessmentMeta || {}), stem: q.kind === "trueFalse" ? undefined : text };
}
function setOptions(q, options) {
  q.options = options;
  q.assessmentMeta = { ...(q.assessmentMeta || {}), options };
}
function setKey(q, key) {
  if (q.kind === "trueFalse") q.expectedAnswer = key;
  else if (q.kind === "singleChoice") q.correctOption = key;
  else q.correctOptions = key;
  q.assessmentMeta = { ...(q.assessmentMeta || {}), ...(q.kind === "trueFalse" ? { expectedAnswer: key } : q.kind === "singleChoice" ? { correctOption: key } : { correctOptions: key }) };
}
const mark = (q, issue) => { q.reviewFix = { at: new Date().toISOString(), round: "2026-12-30-review2", issue }; };

// 1) #34 c108::qb6::sc — stem asks for Courant-independent uniform conditions (A would also be sufficient for fixed C)
{
  const q = bySuffix("c108::qb6::sc");
  setQ(q, "In the one-dimensional, $u>0$, explicit-Euler advection setting with $C=u\\Delta t/\\Delta x\\in(0,1)$, gradient ratio $r_{i+1/2}=(\\tilde c_i^n-\\tilde c_{i-1}^n)/(\\tilde c_{i+1}^n-\\tilde c_i^n)$ (nonzero denominators), and $a_{i-1/2}=C[1-\\Phi_{i-1/2}(1-C)/2+\\Phi_{i+1/2}(1-C)/(2r_{i+1/2})]$, which pair gives the **sharpest (least restrictive) Courant-number-independent** sufficient conditions that guarantee the TVD property uniformly for all $C\\in(0,1)$ when $\\Phi$ is chosen independently at each interface?");
  setOptions(q, [
    { label: "A", text: "$\\Phi(r)\\le 2/(1-C)$ and $\\Phi(r)/r\\le 2/C$ for the fixed $C$." },
    { label: "B", text: "$\\Phi(r)\\le 2$ and $\\Phi(r)/r\\le 2$ (independent of $C$)." },
    { label: "C", text: "$\\Phi(r)\\le 1$ and $\\Phi(r)/r\\le 1$." },
    { label: "D", text: "$\\Phi(r)\\le 2C$ and $\\Phi(r)/r\\le 2(1-C)$." },
  ]);
  setKey(q, "B");
  q.assumptions = ["One-dimensional advection with $u>0$, explicit Euler, and $C\\in(0,1)$.", "The gradient ratio $r_{i+1/2}$ has nonzero denominators.", "The limiter is chosen independently at each interface.", "The stem asks for bounds valid uniformly for every $C\\in(0,1)$, independent of the fixed Courant number."];
  q.rationale = "The stem asks for the sharpest (least restrictive) Courant-number-independent bounds valid uniformly for all $C\\in(0,1)$. Taking the worst cases over $C$ gives $\\Phi(r)\\le2$ and $\\Phi(r)/r\\le2$ (B). A is sufficient for each fixed $C\\in(0,1)$ — indeed $2/(1-C)>2$ and $2/C>2$ — but it depends on $C$, so it is not Courant-independent. C ($\\Phi\\le1$, $\\Phi/r\\le1$) is Courant-independent and sufficient, but strictly more restrictive than B, so it is not the sharpest pair. D has the wrong $C$-dependence.";
  q.focusPoint = "Selecting the sharpest (least restrictive) Courant-number-independent sufficient conditions valid uniformly for all C∈(0,1).";
  mark(q, "Original 'which pair is sufficient' makes A (fixed-C) and B both sufficient; 'Courant-independent uniform for all C' still leaves C (Φ≤1,Φ/r≤1) sufficient. Stem now asks for the sharpest/least restrictive pair, so B is unique (C sufficient but less sharp; A fixed-C).");
}

// 2) #15 / #16 c106::qb4::base1 mc/tf — add subinertial frequency range 0<ω<f
{
  const q = bySuffix("c106::qb4::base1::mc");
  setQ(q, "Consider the linearized reduced-gravity coastal-upwelling model ($f>0$, $\\rho_0>0$, $H>0$, $g'>0$, no longshore variation) with periodic wind stress $\\tau=\\tau_0\\sin\\omega t$ ($\\tau_0$ constant, $0<\\omega<f$), boundary conditions $u(0)=0$, $a(x\\to\\infty)=0$, and $R_\\omega=\\sqrt{g'H/(f^2-\\omega^2)}$. Which of the following statements about the periodic solution (15.34)–(15.36) are correct?");
  q.assumptions = ["Linearized reduced-gravity $f$-plane model with $f>0$, $\\rho_0>0$, $H>0$, $g'>0$, no longshore variation.", "Periodic forcing $\\tau=\\tau_0\\sin\\omega t$ with $\\tau_0$ constant and $0<\\omega<f$ (subinertial: $f^2-\\omega^2>0$, so $R_\\omega>0$ is real); boundary conditions $u(0)=0$, $a(x\\to\\infty)=0$."];
  q.rationale = "A is (15.34): the bracket vanishes at $x=0$, satisfying $u(0)=0$. With $0<\\omega<f$, $R_\\omega=\\sqrt{g'H/(f^2-\\omega^2)}>0$ is real and positive, so $\\exp(-x/R_\\omega)$ decays offshore; C is (15.36) and decays on the scale $R_\\omega$. D is (15.35): the exponential carries the factor $f^2/\\omega^2$. B is false because it drops that $f^2/\\omega^2$ factor, giving $v$ the same offshore structure as $u$; the correct $v$ does not vanish at $x=0$.";
  q.focusPoint = "The three subinertial (0<ω<f) solution formulas (15.34)–(15.36) and the boundary condition u(0)=0.";
  mark(q, "Stem allowed ω>f (R_ω imaginary, exp oscillatory), so 'decays exponentially' was not true across the stem; restricted to subinertial 0<ω<f (source's decaying solution; block 5 treats superinertial case separately).");
}
{
  const q = bySuffix("c106::qb4::base1::tf");
  const stmt = "In the linearized reduced-gravity coastal-upwelling model ($f>0$, $\\rho_0>0$, $H>0$, $g'>0$, no longshore variation) forced by $\\tau=\\tau_0\\sin\\omega t$ with $\\tau_0$ constant and $0<\\omega<f$, the interface displacement is $a=\\frac{-fR_\\omega\\tau_0}{\\rho_0 g'H\\omega}\\exp(-x/R_\\omega)\\cos\\omega t$ with $R_\\omega=\\sqrt{g'H/(f^2-\\omega^2)}$, so $a$ decays exponentially offshore on the scale $R_\\omega$ and is in phase with $\\cos\\omega t$.";
  setQ(q, stmt); q.statement = stmt;
  q.assumptions = ["Linearized reduced-gravity $f$-plane model with $f>0$, $\\rho_0>0$, $H>0$, $g'>0$, no longshore variation, boundary conditions $u(0)=0$, $a(x\\to\\infty)=0$.", "Periodic forcing $\\tau=\\tau_0\\sin\\omega t$ with $\\tau_0$ constant and $0<\\omega<f$ (subinertial: $f^2-\\omega^2>0$, so $R_\\omega>0$ is real)."];
  q.rationale = "Equation (15.36) gives exactly $a=\\frac{-fR_\\omega\\tau_0}{\\rho_0 g'H\\omega}\\exp(-x/R_\\omega)\\cos\\omega t$; with the stated $0<\\omega<f$, $R_\\omega>0$ is real and positive, so the only $x$-dependence is the decaying exponential $\\exp(-x/R_\\omega)$, and the time dependence is $\\cos\\omega t$. (For $\\omega>f$, $R_\\omega$ would be imaginary and the exponential would oscillate rather than decay; that regime is outside this statement.)";
  q.focusPoint = "The subinertial (0<ω<f) interface-displacement solution (15.36) and its exponential offshore decay on R_ω.";
  mark(q, "Stem allowed ω>f, where R_ω is imaginary and the exponential oscillates; restricted to 0<ω<f so the exponential-decay claim is true.");
}

// 2b) c104::qb3::base2::sc — same 'u=0 everywhere' overstatement in the SC variant
{
  const q = bySuffix("c104::qb3::base2::sc");
  setQ(q, "Assume the Boussinesq approximation and a constant reference density $\\rho_0$ (so $|\\rho-\\rho_0|\\ll\\rho_0$). In the reduced-gravity, f-plane model with $f>0$ and $g'>0$, the light layer has reached geostrophic adjustment, so all time derivatives vanish. The continuity equation is $\\partial h/\\partial t+\\partial(hu)/\\partial x=0$, and the layer has $h=0$ at one point (the front). What does the continuity equation imply about the cross-front velocity $u$?");
  setOptions(q, [
    { label: "A", text: "$u=0$ everywhere in the fluid layer (where $h>0$): $hu$ is constant and $h=0$ at the front forces that constant to zero; at the dry point $h=0$ no condition on $u$ is implied." },
    { label: "B", text: "$u$ is a nonzero constant everywhere in the fluid layer, because $hu$ is constant." },
    { label: "C", text: "$u$ is undetermined, because the continuity equation reduces to $0=0$." },
    { label: "D", text: "$u$ is proportional to $h$, because $hu$ is constant." },
  ]);
  setKey(q, "A");
  q.rationale = "With $\\partial h/\\partial t=0$, continuity gives $\\partial(hu)/\\partial x=0$, so $hu$ is constant. Since $h=0$ at the front, the constant is zero; hence $u=0$ wherever $h>0$, i.e. throughout the fluid layer. At the dry point $h=0$ the upper layer is absent, so no condition on $u$ is implied there. Option B ignores the front condition, option C confuses continuity with the $v$-momentum equation (which does reduce to $0=0$), and option D misreads the constant-product relation.";
  q.focusPoint = "Continuity gives u=0 throughout the region h>0, while h=0 at the front makes u unconstrained at the dry point.";
  mark(q, "Same overstatement as #1/#2: 'u=0 everywhere' is not implied at the dry point h=0; option A and rationale now say 'everywhere in the fluid layer (where h>0)'.");
}

// 3) #1 / #2 c104::qb3::base2 mc/tf — u=0 only where h>0; include u-momentum in public setup
{
  const q = bySuffix("c104::qb3::base2::mc");
  setQ(q, "Assume the Boussinesq approximation and a constant reference density $\\rho_0$ (so $|\\rho-\\rho_0|\\ll\\rho_0$). In the reduced-gravity, f-plane model with $f>0$ and $g'>0$, the light layer has reached geostrophic adjustment, so all time derivatives vanish. The continuity equation is $\\partial h/\\partial t+\\partial(hu)/\\partial x=0$, the $v$-momentum equation is $\\partial v/\\partial t+u\\,\\partial v/\\partial x+fu=0$, and the $u$-momentum equation is $\\partial u/\\partial t+u\\,\\partial u/\\partial x-fv=-g'\\,\\partial h/\\partial x$. The layer has $h=0$ at one point (the front). Which statements are correct?");
  setOptions(q, [
    { label: "A", text: "$u=0$ throughout the region occupied by the upper layer (wherever $h>0$); at the dry point $h=0$, $u$ need not be defined." },
    { label: "B", text: "The $v$-momentum equation reduces to $0=0$ and gives no information." },
    { label: "C", text: "The surviving momentum balance is $-fv=-g'\\,dh/dx$." },
    { label: "D", text: "The $v$-momentum equation determines $v$ in terms of $h$." },
  ]);
  setKey(q, ["A", "B", "C"]);
  q.assumptions = ["Reduced-gravity model on an f-plane with $f>0$ and $g'>0$.", "One-dimensional flow with no $y$-variation; momentum equations $\\partial u/\\partial t+u\\partial u/\\partial x-fv=-g'\\partial h/\\partial x$ and $\\partial v/\\partial t+u\\partial v/\\partial x+fu=0$.", "Adjustment is complete, so all time derivatives vanish.", "There is a point where $h=0$ (the front)."];
  q.rationale = "A is correct as stated: continuity gives $hu=$ constant, and $h=0$ at the front forces the constant to zero; hence $u=0$ wherever $h>0$ (throughout the layer occupied by the upper layer). No conclusion about $u$ is drawn at a dry point $h=0$, where the layer is absent. B is correct: with $u=0$ and time derivatives zero, the $v$-momentum equation becomes $0=0$. C is correct: the $u$-momentum equation reduces to the geostrophic balance $-fv=-g'\\,dh/dx$. D is false: the $v$-momentum equation is trivial and does not determine $v$; the geostrophic relation does.";
  q.focusPoint = "At the adjusted steady state, u=0 wherever h>0 (throughout the upper layer), the v-equation is trivial, and the surviving balance is geostrophic.";
  mark(q, "hu=0 + h=0 at the front implies u=0 only where h>0, not at the dry point/front; option A and rationale reworded; public setup now includes the u-momentum equation needed for option C.");
}
{
  const q = bySuffix("c104::qb3::base2::tf");
  const stmt = "Assume the Boussinesq approximation and a constant reference density $\\rho_0$ (so $|\\rho-\\rho_0|\\ll\\rho_0$). In the reduced-gravity, f-plane model with $f>0$ and $g'>0$, the dynamics is governed by $\\partial h/\\partial t+\\partial(hu)/\\partial x=0$, $\\partial u/\\partial t+u\\,\\partial u/\\partial x-fv=-g'\\,\\partial h/\\partial x$ and $\\partial v/\\partial t+u\\,\\partial v/\\partial x+fu=0$. Once geostrophic adjustment is complete and all time derivatives vanish, the condition $h=0$ at the front forces $u=0$ throughout the region occupied by the upper layer (wherever $h>0$), and the remaining momentum balance is the geostrophic relation $-fv=-g'\\,dh/dx$.";
  setQ(q, stmt); q.statement = stmt;
  q.assumptions = ["Reduced-gravity model on an f-plane with $f>0$ and $g'>0$.", "One-dimensional flow with no $y$-variation; the public statement lists continuity and both momentum equations.", "Adjustment is complete, so all time derivatives vanish.", "There is a point where $h=0$ (the front)."];
  q.rationale = "With time derivatives zero, continuity gives $hu=$ constant; $h=0$ at the front forces the constant to zero, hence $hu=0$ and $u=0$ wherever $h>0$ (throughout the upper layer). The $v$-momentum equation reduces to $0=0$, and the $u$-momentum equation reduces to $-fv=-g'\\,dh/dx$. The statement does not claim $u$ is constrained at a dry point $h=0$.";
  q.focusPoint = "At steady state, u=0 wherever h>0 (throughout the upper layer) and the surviving balance is geostrophic.";
  mark(q, "Same 'u=0 everywhere' overstatement as #1; changed to 'wherever h>0' and included the full model equations in the public statement.");
}

// 4) #5 c104::qb4::base2::mc — D true as one-sided limit; B rewritten false to keep 2-3 true options (A,C,D)
{
  const q = bySuffix("c104::qb4::base2::mc");
  setOptions(q, [
    { label: "A", text: "Volume conservation requires $\\int_{-\\infty}^{0}(H-h)\\,dx=\\int_{0}^{d}h\\,dx$." },
    { label: "B", text: "The volume-conservation equation for $d$ cannot be solved in closed form; it provides only an implicit transcendental relation for $d$ with no algebraic solution." },
    { label: "C", text: "The maximum distance over which the light water has spilled equals the deformation radius." },
    { label: "D", text: "Because $R$ has $f$ in its denominator, the spill distance $d$ becomes infinite as $f\\to0$." },
  ]);
  setKey(q, ["A", "C", "D"]);
  q.rationale = "A is the stated volume-conservation condition. B is false: substituting $h=H[1-\\exp((x-d)/R)]$ makes the two exponential terms cancel and the equation reduces explicitly to $d=R=\\sqrt{g'H}/f$ (the source itself says the solution is 'surprisingly simple'), so there is a closed-form algebraic solution. C is true: the maximum spill distance is $d=R$. D is also true: for every $f>0$ the adjusted solution gives $d=R=\\sqrt{g'H}/f$, so its one-sided limit as $f\\to0^+$ is $+\\infty$; this is consistent with the source's statement that spreading would be unlimited without rotation. Rejecting D because $f=0$ itself lies outside the f-plane model wrongly discards the limit from the allowed domain.";
  q.assumptions = ["Reduced-gravity model on an f-plane with $f>0$, $g'>0$, $H>0$.", "One-dimensional flow with $v(x)$ allowed.", "Initial state: at rest, $h=H$ for $x<0$ and $h=0$ for $x>0$.", "Adjusted profile $h(x)=H[1-\\exp((x-d)/R)]$ with $R=\\sqrt{g'H}/f$.", "Volume conservation with no finite displacement at infinity; statements about f→0 mean the one-sided limit f→0+ within f>0."];
  q.focusPoint = "Volume conservation, the closed-form solution d=R, and the one-sided f→0+ limit of the spill distance.";
  mark(q, "D ('d becomes infinite as f→0') is true as lim_{f→0+} √(g'H)/f = ∞; original key A,B,C and arbitration omitted D. Key is now A,C,D (3 true options per project 2–3 policy): B was rewritten from the source's 'transcendental equation' wording to the unambiguous claim of no closed-form solution, which is false because the exponential cancels and d=R is explicit. Original rationale's rejection of D was wrong; B's original truth value ('transcendental') was ambiguous because both sides contain exp(-d/R) and cancel.");
}

// 5) #24 c107::qb3::base1::tf — βF≠0 (use positive parameters) is required for βF/L to keep w nonzero
{
  const q = bySuffix("c107::qb3::base1::tf");
  const stmt = "In the weighted relocation scheme with $w = \\partial f/\\partial x + \\beta F/L$ and positive parameters $\\beta>0$, $F>0$, $L>0$, the term $\\beta F/L$ keeps the weights nonzero in regions where $f$ is constant, so that those regions are not left without grid nodes.";
  setQ(q, stmt); q.statement = stmt;
  q.assumptions = ["$\\beta>0$, $F>0$, $L>0$; $F$ is the typical positive variation of $f$.", "The update (15.59) is applied repeatedly."];
  q.rationale = "Where $f$ is constant, $\\partial f/\\partial x = 0$, so the original gradient-only weight would vanish and no nodes would be placed there. Since $\\beta>0$, $F>0$ and $L>0$, the added term $\\beta F/L$ is strictly positive, so the weights in (15.59) remain nonzero and the diffusion-like update maintains a background distribution of nodes. (Without $\\beta F\\neq0$, e.g. $\\beta=0$ or $F=0$, the added term would vanish.)";
  q.focusPoint = "The positive term βF/L (β>0, F>0, L>0) prevents node depletion in flat regions of f.";
  mark(q, "Stem stated only L≠0; βF/L keeps w nonzero only if βF≠0. Added β>0, F>0, L>0 as public conditions (source treats these scales as positive).");
}

// 6) block-wide follow-ups found by the strengthened Lean gate: same missing domain/parameter conditions in sibling items
{
  const q = bySuffix("c106::qb4::base1"); // 15.4 block 4 QA
  setQ(q, q.question.replace("$\\omega\\neq0$, $f^2\\neq\\omega^2$", "$0<\\omega<f$ (subinertial)"));
  q.assumptions = q.assumptions.map((a) => a.includes("Wind stress") ? "Wind stress $\\tau=\\tau_0\\sin\\omega t$ with $\\tau_0$ constant in space and time, $0<\\omega<f$ (subinertial: $f^2-\\omega^2>0$, so $R_\\omega>0$ is real)." : a);
  q.referenceAnswer = q.referenceAnswer.replace("The decay scale is the modified deformation radius", "With $0<\\omega<f$, $R_\\omega>0$ is real and the exponential terms decay offshore on the scale of the modified deformation radius");
  q.answer = q.referenceAnswer;
  q.focusPoint = "The assumed harmonic time structure and the subinertial (0<ω<f) closed-form linear solution (15.34)–(15.36) with real positive R_ω.";
  mark(q, "Sibling of #15/#16: stem allowed ω>f (Rω imaginary); added 0<ω<f subinertial condition.");
}
{
  const q = bySuffix("c106::qb4::base1::sc");
  setQ(q, q.question.replace("($\\tau_0$ constant, $\\omega\\neq0$, $f^2\\neq\\omega^2$)", "($\\tau_0$ constant, $0<\\omega<f$)"));
  q.assumptions = ["Linearized reduced-gravity $f$-plane model with $f>0$, $\\rho_0>0$, $H>0$, $g'>0$, no longshore variation.", "Periodic forcing $\\tau=\\tau_0\\sin\\omega t$ with $\\tau_0$ constant and $0<\\omega<f$ (subinertial: $R_\\omega>0$ is real, so it sets a decay scale)."];
  q.rationale = "Equation (15.37) defines $R_\\omega=\\sqrt{g'H/(f^2-\\omega^2)}$. With the stated $0<\\omega<f$, the denominator is positive and $R_\\omega>0$ is real, so it sets the offshore decay scale. Option A is the steady ($\\omega\\to0$) deformation radius $R=\\sqrt{g'H}/f$, not the frequency-dependent one; option C has the wrong sign in the denominator; option D omits the square root and has dimensions of $\\mathrm{m^2/s^2}$ rather than length.";
  q.focusPoint = "The modified deformation radius R_ω under subinertial forcing 0<ω<f.";
  mark(q, "Sibling: stem allowed ω>f, where Rω is imaginary and does not set a decay scale; added 0<ω<f.");
}
{
  const q = bySuffix("c106::qb4::base2::tf");
  const stmt = q.statement.replace("$\\omega\\neq0$, $f^2\\neq\\omega^2$", "$0<\\omega<f$");
  setQ(q, stmt); q.statement = stmt;
  q.assumptions = ["Reduced-gravity $f$-plane model with $f>0$, $\\rho_0>0$, $H>0$, $g'>0$, no longshore variation, boundary conditions $u(0)=0$, $a(x\\to\\infty)=0$.", "Periodic forcing $\\tau=\\tau_0\\sin\\omega t$ with $\\tau_0$ constant and $0<\\omega<f$ (subinertial: $f^2-\\omega^2>0$, so $R_\\omega>0$ is real)."];
  q.rationale = "With $0<\\omega<f$, $R_\\omega=\\sqrt{g'H/(f^2-\\omega^2)}>0$ is real. In (15.34)–(15.36) the exponential terms vanish as $x\\to\\infty$, leaving $u\\to\\frac{f\\tau_0}{\\rho_0 H(f^2-\\omega^2)}\\sin\\omega t$ and $v\\to\\frac{\\omega\\tau_0}{\\rho_0 H(f^2-\\omega^2)}\\cos\\omega t$, which is the Ekman drift $u_{EK}=\\frac{\\tau_0}{\\rho_0 fH}\\sin\\omega t$, $v_{EK}=0$ plus an inertial oscillation; $a\\to0$.";
  q.focusPoint = "The subinertial (0<ω<f) far-field Ekman drift plus inertial oscillation and vanishing interface displacement.";
  mark(q, "Sibling: stem allowed ω>f, where Rω is imaginary and the decaying far-field limit fails; added 0<ω<f.");
}
{
  const q = bySuffix("c107::qb3::base1"); // 15.6 block 3 QA
  setQ(q, q.question.replace("(with $L\\neq 0$, $F$ the typical variation of $f$, and $\\beta$ a constant)", "(with $\\beta>0$, $F>0$, $L>0$; $F$ the typical positive variation of $f$)"));
  q.assumptions = ["The function $f(x)$ is known and $x$ is prescribed on the known boundary positions.", "Positive parameters $\\beta>0$, $F>0$, $L>0$; $F$ is the typical variation of $f$.", "The update is applied repeatedly in pseudo-time with constant $\\Delta t$ and $\\alpha$."];
  q.referenceAnswer = "The update is $x_i^{(k+1)} = x_i^{(k)} + \\Delta t\\,\\alpha\\,[w_{i+1/2}(x_{i+1}^{(k)}-x_i^{(k)}) - w_{i-1/2}(x_i^{(k)}-x_{i-1}^{(k)})]$, applied repeatedly with $x$ prescribed on the known boundary positions. With $w = \\partial f/\\partial x + \\beta F/L$ and $\\beta>0,F>0,L>0$, the term $\\beta F/L$ is strictly positive even where $\\partial f/\\partial x = 0$, so weights on the two sides of a node in a flat region do not vanish and the node is not emptied out. The source describes the update as diffusion-like and as providing a background tendency toward uniform spacing; this is a qualitative motivation, not a proved convergence result. The gradient term $\\partial f/\\partial x$ still concentrates nodes where $f$ varies strongly.";
  q.answer = q.referenceAnswer;
  q.focusPoint = "The weighted diffusion-like node update (15.59) and the strictly positive βF/L term (β>0,F>0,L>0) that prevents flat regions from being emptied.";
  mark(q, "Sibling: βF/L nonzero requires βF≠0; added β>0,F>0,L>0; reference answer now separates the qualitative source motivation from any proved convergence.");
}
{
  const q = bySuffix("c107::qb3::base1::sc");
  setQ(q, q.question.replace("$w = \\partial f/\\partial x + \\beta F/L$ ($L\\neq 0$)", "$w = \\partial f/\\partial x + \\beta F/L$ ($\\beta>0$, $F>0$, $L>0$)"));
  q.assumptions = ["$\\beta>0$, $F>0$, $L>0$; $F$ is the typical positive variation of $f$.", "The update is applied to node positions $x_i$ in pseudo-time."];
  q.rationale = "A is wrong because the source explicitly says this is not a physical diffusion; only node positions are computed. B is correct: where $\\partial f/\\partial x = 0$, the positive term $\\beta F/L$ prevents the weights from vanishing, so flat regions are not emptied of nodes (the source describes this as maintaining a background distribution). C is wrong because the gradient term is retained; $\\beta$ only controls the tendency toward a uniform grid. D is wrong because boundary values of $x$ are prescribed separately.";
  q.focusPoint = "The role of βF/L (β>0,F>0,L>0) in keeping weights nonzero where f is constant.";
  mark(q, "Sibling: added β>0,F>0,L>0 so βF/L is nonzero; rationale attributes the background-distribution motivation to the source instead of claiming a Lean-proved equalization.");
}
{
  const q = bySuffix("c107::qb3::base1::mc");
  setQ(q, q.question.replace("($L\\neq 0$, $F$ the typical variation of $f$)", "($\\beta>0$, $F>0$, $L>0$; $F$ the typical positive variation of $f$)"));
  q.assumptions = ["$\\beta>0$, $F>0$, $L>0$; $F$ is the typical positive variation of $f$.", "The update is applied repeatedly in pseudo-time.", "Boundary values of $x$ are prescribed on the known boundary positions."];
  q.focusPoint = "The diffusion-like node update and the positive βF/L term (β>0,F>0,L>0) that keeps weights nonzero in flat regions.";
  mark(q, "Sibling: added β>0,F>0,L>0 so keyed option C (βF/L keeps weights nonzero in flat regions) is true under the public stem.");
}
{
  const q = bySuffix("c107::qb3::base2::tf");
  const stmt = "According to the source's asymptotic argument, with the scales $F$ and $L$ chosen correctly and positive parameters $\\beta>0$, $F>0$, $L>0$ in $w = \\partial f/\\partial x + \\beta F/L$, the limit $\\beta\\gg1$ is presented as leading to the stationary equation $\\partial^2 x/\\partial\\xi^2 = 0$ and hence to a uniform grid.";
  setQ(q, stmt); q.statement = stmt;
  q.assumptions = ["$\\beta>0$, $F>0$, $L>0$ and the scales $F,L$ are chosen appropriately.", "This is a source-level asymptotic argument (15.60), not a proved convergence claim; the statement attributes it to the source."];
  q.rationale = "The source explicitly states that if the scales $F$ and $L$ are chosen correctly, $\\beta\\gg1$ leads to the stationary equation $\\partial^2 x/\\partial\\xi^2 = 0$ and would lead to a uniform grid. The Lean records only define $w$ (15.60) and the update (15.59); this asymptotic conclusion is a qualitative source argument, which the statement explicitly attributes to the source rather than claiming a kernel-verified theorem.";
  q.focusPoint = "The source's β≫1 asymptotic argument for the weight w=(∂f/∂x)+βF/L and uniform-grid tendency; qualitative/source-level, not a Lean-proved convergence claim.";
  mark(q, "Overclaim flagged by Lean gate: the asymptotic β≫1 consequence is a source-level argument not formalized in Lean; statement/rationale now explicitly attribute it to the source (qualitative), with positive parameter conditions.");
}
{
  const q = bySuffix("c104::qb3::base1::tf");
  const stmt = "Assume the Boussinesq approximation and a constant reference density $\\rho_0$ (so $|\\rho-\\rho_0|\\ll\\rho_0$). In the reduced-gravity, f-plane model with $f>0$ and $g'>0$, suppose the light layer is initially at rest with $v=0$ and $h=H>0$ everywhere it is present. Under the model's assumption that potential vorticity $q=(f+\\partial v/\\partial x)/h$ is conserved following the fluid, at all later times $q=f/H$ throughout the light layer wherever $h>0$.";
  setQ(q, stmt); q.statement = stmt;
  q.assumptions = ["Reduced-gravity model on an f-plane with $f>0$ and $g'>0$.", "The source's potential-vorticity conservation law is assumed (it is not re-derived in the item); $q=(f+\\partial v/\\partial x)/h$ is defined by (15.9) and (15.10).", "Initially $v=0$ and $h=H>0$ wherever the light layer is present."];
  q.rationale = "Initially every particle has $q=(f+0)/H=f/H$. The model assumes that potential vorticity $q=(f+\\partial v/\\partial x)/h$ is conserved following the fluid (the source block's PV conservation statement); under that assumption each particle retains $q=f/H$, so the field remains uniform at $f/H$ wherever $h>0$. Lean records (15.9)/(15.10) define $q$ and the uniform-PV relation but do not prove conservation itself; conservation is an explicit model assumption here.";
  q.focusPoint = "Initial PV q=f/H and the model's assumed PV conservation imply q=f/H throughout the layer (conservation is assumed, not re-proved).";
  mark(q, "Lean gate flagged overclaim: item asserted PV conservation as proved by definitional Lean records. Statement/rationale now make conservation an explicit model assumption (source-level law), with Lean definitions confined to q and the uniform relation.");
}

fs.writeFileSync(file, qs.map((x) => JSON.stringify(x)).join("\n") + "\n");
// keep chunk-level preview caches coherent: they are regenerated on demand by API, no other files need editing.
console.log(JSON.stringify({ patched: qs.filter((q) => q.reviewFix && q.reviewFix.round === "2026-12-30-review2").map((q) => q.questionId.split("::").slice(-4).join("::")) }, null, 1));

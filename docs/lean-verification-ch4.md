# Lean math verification — ch4-lean-gate-v1

Generated: 2026-12-31T23:11:24.932Z · model: `deepseek-v4.1-flash` · snapshot: `296de181da3f` · prompt: `d54dbc9534a4cf8c`

Scope: **300 items** of 4. · gateOk: **true** · gateStatus: **pass_with_coverage_gaps** · coverageComplete: **false**

| status | count |
|---|---:|
| pass | 282 |
| pass_with_gaps | 17 |
| fail | 0 |
| needs_lean_formalization | 1 |
| error | 0 |

## Method

- Loads textbook-lean kernel-verified equations for each item's section (statement, Lean theorem, assumptions with physical vs formalization side-condition flags, limitations, semantic-review status, derivation pointer).
- One Lean-grounded math audit per item: which verified equations are used; expression match; public-stem preconditions vs Lean assumptions; derivation/claim vs verified statement; key/option consistency.
- Deterministic coverage gates: cited equation numbers unknown → fail; math item with no verified use → `needs_lean_formalization` (unless no math dependence); unverified citations alongside verified use → `pass_with_gaps`.
- The gate never passes a math item without a kernel-verified Lean component; failures are routed back to artifact repair (`repair-quality-defects.js`) or generation-prompt fixes.

| section | pass | pass_with_gaps | fail | needs_lean_formalization | error |
|---|---:|---:|---:|---:|---:|
| 4.1 | 35 | 0 | 0 | 0 | 0 |
| 4.2 | 25 | 0 | 0 | 0 | 0 |
| 4.3 | 30 | 0 | 0 | 0 | 0 |
| 4.4 | 14 | 6 | 0 | 0 | 0 |
| 4.5 | 19 | 1 | 0 | 0 | 0 |
| 4.6 | 79 | 10 | 0 | 1 | 0 |
| 4.7 | 25 | 0 | 0 | 0 | 0 |
| 4.8 | 55 | 0 | 0 | 0 | 0 |

## Gate findings

### c33::qb1::base1 — pass_with_gaps (qa, 4.4) — coverage: partial

- used verified equations: 4.21c, 4.21d
- used unverified equations: 4.21a
- audit reason: The item uses the verified 4.21c momentum/hydrostatic equations and 4.21d continuity equation, and its displayed expressions match those records. The public stem states the Boussinesq approximation, constant positive reference density, constant gravity, and sufficient differentiability, covering the material preconditions. The only unverified equation is 4.21a, but the item's actual mathematical content is fully supported by the verified 4.21c and 4.21d records. No material missing premise, wrong expression, or overclaim was found.

### qb1::base1::mc — pass_with_gaps (multiChoice, 4.4) — coverage: partial

- used verified equations: 4.21c, 4.21d
- used unverified equations: 4.21a
- audit reason: The item is a recapitulation check on equations (4.21a–d). Options A, B, and C match the verified raw_latex of 4.21c exactly (-fv in x-momentum, +fu in y-momentum, 0 = -∂z p - ρg in z-momentum), and option D is correctly identified as false since verified 4.21d gives ∂x u + ∂y v + ∂z w = 0, not = ρ. The public stem states constant ρ0 > 0 and constant g, covering the only physical preconditions the displayed expressions use. The semantic-review caveats on 4.21c/4.21d are formalization-side abstractions (scalar atoms, prior-equation predicates) that do not change the truth of the keyed statements. No material defect found.

### c33::qb1::base2 — pass_with_gaps (qa, 4.4) — coverage: partial

- used verified equations: 4.21e, 4.21c, 4.21d
- used unverified equations: 4.21a
- audit reason: The item's density equation is literally identical to the kernel-verified 4.21e (advective LHS with horizontal A and vertical kappa_E diffusion), and its description of the remaining equations matches verified 4.21c (x/y momentum plus hydrostatic z-momentum) and 4.21d (incompressible continuity). The public assumptions state the Boussinesq constant ρ0>0 (hence ρ0≠0), hydrostatic vertical balance, incompressible continuity, and sufficient differentiability, covering the Lean side conditions that matter. The closure/primitive-equations claim is a qualitative statement consistent with the verified five-equation set and does not overclaim a derivation. The only unverified reference is 4.21a by number, but no formula for it is asserted, so there is no coverage gap affecting correctness.

### qb1::base2::trap — pass_with_gaps (counterexample, 4.4) — coverage: partial

- used verified equations: 4.21e
- used unverified equations: 4.21a
- audit reason: The item is a counterexample/trap item whose false premise is that the vertical diffusion term in (4.21e) uses the horizontal diffusivity 𝒜. The verified Lean record for 4.21e shows ∂z(κ_E∂zρ) with 𝒜 only on the horizontal terms, so the item's expectedCorrection and rationale are exactly right. The closure claim (five equations for u,v,w,p,ρ) is a simple counting statement consistent with the verified 4.21c–e records and does not depend on the blocked 4.21c semantic review. No material missing precondition or overclaim.

### qb1::base2::tf — pass_with_gaps (trueFalse, 4.4) — coverage: partial

- used verified equations: 4.21e, 4.21c
- used unverified equations: 4.21a
- audit reason: The T/F statement's two claims are both directly supported by kernel-verified records: 4.21e's raw_latex shows horizontal A-diffusion and vertical κ_E-diffusion, and 4.21c/4.21d/4.21e together give five equations in u,v,w,p,ρ. The item's assumptions state constant ρ0>0 and sufficient differentiability, covering the Lean side conditions (ρ0≠0, smoothness). The unverified 4.21a is only the non-conservative form of the same x-momentum equation and is not needed for the closure claim. No material defect found.

### qb1::base2::mc — pass_with_gaps (multiChoice, 4.4) — coverage: partial

- used verified equations: 4.21e, 4.21c, 4.21d
- used unverified equations: 4.21a
- audit reason: The item's keyed options A, B, C are literal readings of the kernel-verified equation 4.21e (advective LHS with A horizontal and κ_E vertical diffusion), and the false distractor D is refuted by the verified 4.21c/4.21d/4.21e set giving five equations in u, v, w, p, ρ. The public stem states constant ρ0 > 0 and constant g, covering the only nonzero-denominator condition (ρ0 ≠ 0) that the formulas use. The Lean side conditions (flux-form parent balance, differentiability) are standard background and do not affect the truth of any option. No overclaim, missing material precondition, or key ambiguity was found.

### c34::qb1::base — pass_with_gaps (qa, 4.5) — coverage: partial

- used verified equations: 038, 4.23, 4.24
- used unverified equations: 4.21a
- audit reason: The item's eight-term scale sequence matches verified equation 038 exactly, and the two normalized ratios it identifies match verified definitions 4.23 (Ro_T = 1/(ΩT)) and 4.24 (Ro = U/(ΩL)). All nonzero/positive scale conditions the Lean records require (Ω, T, L, H, ρ0, U > 0) are stated in the public stem, so no material precondition is missing. The reference to equation 4.21a is only contextual (the retained momentum equations); the actual math used is fully covered by verified records 038, 4.23, and 4.24. No overclaim or key inconsistency is present.

### c35::qb1::base — pass_with_gaps (qa, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e, 4.7c
- used unverified equations: 4.21a, 4.21b
- audit reason: The item is a qualitative classification question whose claims are directly supported by the kernel-verified records: 4.21c/4.21d/4.21e show first-order time derivatives for u, v, ρ and none for w or p, and 4.7c shows ∂w/∂t appearing in the non-hydrostatic vertical momentum equation. The only unverified references (4.21a, 4.21b) are the same momentum equations reproduced in the verified 4.21c record, so there is no coverage gap. The missing ρ0 ≠ 0 side condition is a standard physical background condition that does not affect the qualitative state/diagnostic classification, so it is not material.

### c35::qb1::trap — pass_with_gaps (counterexample, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e, 4.7c
- used unverified equations: 4.21a, 4.21b
- audit reason: The item is a counterexample/trap question whose mathematical content is the diagnostic-vs-prognostic status of w and p. The verified records confirm that (4.21c–e) contain no ∂w/∂t or ∂p/∂t (so w and p are diagnostic in the hydrostatic set), while (4.7c) explicitly contains ∂w/∂t (so w becomes a state variable in the non-hydrostatic formalism). The reference answer correctly identifies the statement as false and gives the right correction. The Lean semantic-review caveats on 4.7c concern the derivation/closure details, not the presence of ∂w/∂t, which is what the item relies on; the missing ρ0 ≠ 0 and closure hypotheses do not affect the truth of the diagnostic/prognostic claim.

### c35::qb1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- audit reason: The T/F statement is a structural classification of the hydrostatic equation set (4.21). Verified records 4.21c (hydrostatic z-momentum, no time derivative), 4.21d (continuity, no time derivative), and 4.21e (∂ρ/∂t present) directly support the claim that u, v, ρ are prognostic and w, p diagnostic; 4.21a,b are source-only but their ∂u/∂t, ∂v/∂t forms are consistent with the verified recapitulation. No expression mismatch, no material missing precondition (the item is qualitative and does not hinge on ρ0 ≠ 0 or smoothness), and no overclaim beyond what the verified equations state. The key (true) and rationale are consistent with the Lean records.

### c35::qb1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- audit reason: The item is a qualitative classification of state vs diagnostic variables in the hydrostatic system (4.21). Verified equations 4.21c (hydrostatic z-momentum, no time derivative of w or p), 4.21d (continuity, no time derivatives), and 4.21e (first-order ∂ρ/∂t) directly support the keyed option B: u, v, ρ are state variables; w and p are diagnostic. The x/y-momentum equations 4.21a/b are unverified but only their standard first-order-in-time structure is invoked, and no algebraic expression from them is asserted. No material missing precondition, no overclaim, and the rationale correctly classifies all distractors.

### c35::qb1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e, 4.7c
- used unverified equations: 4.21a, 4.21b
- audit reason: The item is a qualitative classification question about state versus diagnostic variables. It uses verified equations 4.21c, 4.21d, 4.21e, and 4.7c: 4.21c and 4.21d contain no ∂w/∂t or ∂p/∂t (supporting B), 4.21e contains ∂ρ/∂t (supporting A), and 4.7c contains ∂w/∂t (supporting C). The keyed-false option D is correctly contradicted by the verified equations, and the rationale's classification of all four options is consistent with Lean. No material missing precondition or overclaim affects the answer; the only Lean side conditions (ρ0 ≠ 0, closure/continuity hypotheses) are irrelevant to the structural state/diagnostic classification.

### c35::qb2::base1 — pass_with_gaps (qa, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- audit reason: The item is a qualitative conceptual question about PDE classification and boundary conditions for the coupled GFD system (4.21). It does not assert a specific algebraic expression, and its claims are consistent with the verified 4.21c–e components (hydrostatic z-momentum, continuity, advection-diffusion density equation). The unverified 4.21a–b are only referenced as part of the coupled system, not used in any formula or derivation. No material missing precondition, overclaim, or key contradiction was found.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- audit reason: The item is a qualitative counterexample/trap about PDE classification of the coupled GFD system (4.21). The verified Lean records for 4.21c, 4.21d, and 4.21e confirm that (4.21) is a coupled system of first-order momentum, continuity, and density-transport equations, not a single second-order PDE, so the standard hyperbolic/parabolic/elliptic classification does not transfer directly. The reference answer's claim that boundary conditions cannot be fixed once and for all is a qualitative statement consistent with the advective-diffusive structure shown in the verified equations; no verified Lean result contradicts it. The unverified 4.21a/b are only referenced as part of the system, not used in any algebraic claim. No material missing precondition or overclaim was found.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- **minor/unverified_math**: The item's substantive claim (solution-dependent, time-varying boundary-condition count/type due to mixed advection and wave propagation) is not directly formalized in the supplied Lean records; only the coupled system equations (4.21c–e) are verified, and 4.21a–b are unverified. → fix: If strict Lean coverage is required, add a formalized statement about the coupled system's boundary-condition classification; otherwise accept as a qualitative textbook claim supported by the verified coupled-system context.
- audit reason: The item is a qualitative true/false statement about the coupled GFD system (4.21). The verified equations 4.21c–e confirm the coupled system structure, and the statement does not assert any specific formula or derivation that contradicts Lean. The claim about time-varying boundary-condition counts is a textbook-level qualitative assertion not directly formalized in Lean, but it is consistent with the verified coupled-system context and does not overclaim a specific algebraic result. No material wrong expression, missing precondition, or key contradiction was found.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- audit reason: The item is a qualitative single-choice question about why standard second-order PDE classification cannot fix boundary conditions for the coupled GFD system (4.21). The verified records for 4.21c–e confirm the system is coupled (momentum, continuity, density) and includes advective and diffusive terms, supporting the keyed option B. No expression mismatch, missing material precondition, or overclaim is present; the item does not rely on the unverified 4.21a–b for its key.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- audit reason: The item is a qualitative multiple-choice question about boundary-condition determination for the coupled GFD system (4.21). The verified records 4.21c, 4.21d, and 4.21e confirm that (4.21) is a coupled system of momentum, continuity, and density equations (not a single second-order PDE), supporting the key A, C, D and the rejection of B. No expression is misstated, no material precondition is missing for the qualitative claims made, and the rationale correctly classifies every option. The only Lean-side hypotheses (ρ0 ≠ 0, differentiability) are technical and do not affect the truth of any option.

### qb3::base2::tf — needs_lean_formalization (trueFalse, 4.6) — coverage: none

- used unverified equations: leapfrog scheme ũ^{n+1} = ũ^{n−1} + 2Δt Q^n, explicit Euler starting step ũ^1 = ũ^0 + Δt Q(t^0, ũ^0)
- **material/unverified_math**: The item's entire mathematical content is the leapfrog time-stepping scheme and its second starting value, but none of the supplied kernel-verified Lean equations (4.28–4.37, all boundary conditions) formalize the leapfrog scheme, the Euler starting step, or the consistency of the first leapfrog step. The item relies solely on unverified formulas. → fix: Add a kernel-verified Lean record for the leapfrog scheme and the Euler starting-step consistency claim (or a verified statement that ũ^1 → ũ^0 and the first leapfrog step is consistent over 2Δt), then re-run the gate.
- suggested fix: Formalize the leapfrog scheme ũ^{n+1} = ũ^{n−1} + 2Δt Q^n and the Euler starting step ũ^1 = ũ^0 + Δt Q(t^0, ũ^0) in textbook-lean, including the limit ũ^1 → ũ^0 as Δt→0 and the consistency of the first leapfrog step over 2Δt, then re-evaluate.
- audit reason: The item is a true/false statement about the leapfrog scheme's second starting value and the consistency of its first step. None of the supplied kernel-verified equations (4.28–4.37) concern time-stepping schemes; they are all boundary-condition relations. The item therefore relies entirely on unverified formulas, with no verified use, so coverage is missing. No contradiction with Lean was found, but the math component cannot pass without formalization.

## Per-item overview

| questionId | kind | section | status | coverage | used verified | defects |
|---|---|---|---|---|---|---|
| c30::qb1::base | qa | 4.1 | pass | full | 4.1 | — |
| c30::qb1::trap | counterexample | 4.1 | pass | full | 4.1 | — |
| c30::qb1::tf | trueFalse | 4.1 | pass | full | 4.1 | — |
| c30::qb1::sc | singleChoice | 4.1 | pass | full | 4.1 | — |
| c30::qb1::mc | multiChoice | 4.1 | pass | full | 4.1 | — |
| c30::qb2::base1 | qa | 4.1 | pass | full | 4.1, 4.2 | — |
| qb2::base1::trap | counterexample | 4.1 | pass | full | 4.2, 4.1 | — |
| qb2::base1::tf | trueFalse | 4.1 | pass | full | 4.2, 4.1 | — |
| qb2::base1::sc | singleChoice | 4.1 | pass | full | 4.2 | — |
| qb2::base1::mc | multiChoice | 4.1 | pass | full | 4.1, 4.2 | — |
| c30::qb2::base2 | qa | 4.1 | pass | full | 4.1, 4.2, 4.3, 4.4 | — |
| qb2::base2::trap | counterexample | 4.1 | pass | full | 4.3, 4.4, 4.2 | — |
| qb2::base2::tf | trueFalse | 4.1 | pass | full | 4.3, 4.4, 4.2 | — |
| qb2::base2::sc | singleChoice | 4.1 | pass | full | 4.4, 4.2, 4.1 | — |
| qb2::base2::mc | multiChoice | 4.1 | pass | full | 4.3, 4.4, 4.2, 4.1 | — |
| c30::qb3::base1 | qa | 4.1 | pass | full | 005, 4.4 | — |
| qb3::base1::trap | counterexample | 4.1 | pass | full | 4.4, 005 | — |
| qb3::base1::tf | trueFalse | 4.1 | pass | full | 005, 4.4 | — |
| qb3::base1::sc | singleChoice | 4.1 | pass | full | 005, 4.4 | — |
| qb3::base1::mc | multiChoice | 4.1 | pass | full | 005, 4.4 | — |
| c30::qb3::base2 | qa | 4.1 | pass | full | 4.1, 4.2, 4.4, 4.5, 4.6 | — |
| qb3::base2::trap | counterexample | 4.1 | pass | full | 4.4, 005 | — |
| qb3::base2::tf | trueFalse | 4.1 | pass | full | 4.4, 4.5, 4.6, 005 | — |
| qb3::base2::sc | singleChoice | 4.1 | pass | full | 4.2, 4.4, 4.5, 4.6 | — |
| qb3::base2::mc | multiChoice | 4.1 | pass | full | 4.1, 4.2, 4.3, 4.4, 4.5, 4.6 | — |
| c30::qb4::base1 | qa | 4.1 | pass | full | 4.5, 4.2, 4.1 | — |
| qb4::base1::trap | counterexample | 4.1 | pass | full | 4.5 | — |
| qb4::base1::tf | trueFalse | 4.1 | pass | full | 4.5 | — |
| qb4::base1::sc | singleChoice | 4.1 | pass | full | 4.5 | — |
| qb4::base1::mc | multiChoice | 4.1 | pass | full | 4.5 | — |
| c30::qb4::base2 | qa | 4.1 | pass | full | 4.6 | — |
| qb4::base2::trap | counterexample | 4.1 | pass | full | 4.6 | — |
| qb4::base2::tf | trueFalse | 4.1 | pass | full | 4.6 | — |
| qb4::base2::sc | singleChoice | 4.1 | pass | full | 4.6 | — |
| qb4::base2::mc | multiChoice | 4.1 | pass | full | 4.6 | — |
| c31::qb1::base | qa | 4.2 | pass | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb1::trap | counterexample | 4.2 | pass | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb1::tf | trueFalse | 4.2 | pass | full | 4.10 | — |
| c31::qb1::sc | singleChoice | 4.2 | pass | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb1::mc | multiChoice | 4.2 | pass | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb2::base1 | qa | 4.2 | pass | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| qb2::base1::trap | counterexample | 4.2 | pass | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| qb2::base1::tf | trueFalse | 4.2 | pass | full | 4.7a, 4.7b, 4.7c, 4.8 | — |
| qb2::base1::sc | singleChoice | 4.2 | pass | full | 4.7a, 4.7b, 4.7c, 4.10 | — |
| qb2::base1::mc | multiChoice | 4.2 | pass | full | 4.7a, 4.7b, 4.7c, 4.10 | — |
| c31::qb2::base2 | qa | 4.2 | pass | full | 4.7a | — |
| qb2::base2::trap | counterexample | 4.2 | pass | full | 4.7a, 4.7b, 4.7c | — |
| qb2::base2::tf | trueFalse | 4.2 | pass | full | 4.7a | — |
| qb2::base2::sc | singleChoice | 4.2 | pass | full | 4.7a | — |
| qb2::base2::mc | multiChoice | 4.2 | pass | full | 4.7a, 4.7b, 4.7c | — |
| c31::qb3::base | qa | 4.2 | pass | full | 4.8, 4.9 | — |
| c31::qb3::trap | counterexample | 4.2 | pass | full | 4.8, 4.9 | — |
| c31::qb3::tf | trueFalse | 4.2 | pass | full | 4.8, 4.9, 4.7a, 4.7b, 4.7c | — |
| c31::qb3::sc | singleChoice | 4.2 | pass | full | 4.8 | — |
| c31::qb3::mc | multiChoice | 4.2 | pass | full | 4.8, 4.9 | — |
| c31::qb4::base | qa | 4.2 | pass | full | 4.10 | — |
| c31::qb4::trap | counterexample | 4.2 | pass | full | 4.10 | — |
| c31::qb4::tf | trueFalse | 4.2 | pass | full | 4.10 | — |
| c31::qb4::sc | singleChoice | 4.2 | pass | full | 4.10 | — |
| c31::qb4::mc | multiChoice | 4.2 | pass | full | 4.10 | — |
| c32::qb1::base | qa | 4.3 | pass | full | 4.11, 4.12, 4.13, 4.14, 4.15 | — |
| c32::qb1::trap | counterexample | 4.3 | pass | full | 4.11, 4.12, 4.13, 4.15 | — |
| c32::qb1::tf | trueFalse | 4.3 | pass | full | 4.11, 4.12 | — |
| c32::qb1::sc | singleChoice | 4.3 | pass | full | 4.11, 4.12, 4.13 | — |
| c32::qb1::mc | multiChoice | 4.3 | pass | full | 4.11, 4.12, 4.13 | — |
| c32::qb2::base | qa | 4.3 | pass | full | 018, 4.13, 4.14, 4.15 | — |
| c32::qb2::trap | counterexample | 4.3 | pass | full | 018, 4.13, 4.14, 4.15 | — |
| c32::qb2::tf | trueFalse | 4.3 | pass | full | 4.13, 4.14, 4.15 | — |
| c32::qb2::sc | singleChoice | 4.3 | pass | full | 018, 4.13, 4.14, 4.15 | — |
| c32::qb2::mc | multiChoice | 4.3 | pass | full | 018, 4.13, 4.14, 4.15 | — |
| c32::qb3::base1 | qa | 4.3 | pass | full | 4.15, 4.16, 4.17, 4.18 | — |
| qb3::base1::trap | counterexample | 4.3 | pass | full | 4.16, 4.17 | — |
| qb3::base1::tf | trueFalse | 4.3 | pass | full | 4.16 | — |
| qb3::base1::sc | singleChoice | 4.3 | pass | full | 4.16 | — |
| qb3::base1::mc | multiChoice | 4.3 | pass | full | 4.15, 4.16, 4.17, 4.18 | — |
| c32::qb3::base2 | qa | 4.3 | pass | full | 4.11, 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19 | — |
| qb3::base2::trap | counterexample | 4.3 | pass | full | 4.13, 4.16, 4.18, 4.19 | — |
| qb3::base2::tf | trueFalse | 4.3 | pass | full | 4.11, 4.15, 4.18 | — |
| qb3::base2::sc | singleChoice | 4.3 | pass | full | 4.16, 4.15, 4.13 | — |
| qb3::base2::mc | multiChoice | 4.3 | pass | full | 4.11, 4.13, 4.15, 4.16, 4.18 | — |
| c32::qb4::base1 | qa | 4.3 | pass | full | 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19 | — |
| qb4::base1::trap | counterexample | 4.3 | pass | full | 4.13, 4.16, 4.19 | — |
| qb4::base1::tf | trueFalse | 4.3 | pass | full | 4.18, 4.15, 4.17 | — |
| qb4::base1::sc | singleChoice | 4.3 | pass | full | 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19 | — |
| qb4::base1::mc | multiChoice | 4.3 | pass | full | 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19 | — |
| c32::qb4::base2 | qa | 4.3 | pass | full | 4.19, 4.20, 4.16, 4.13 | — |
| qb4::base2::trap | counterexample | 4.3 | pass | full | 4.13, 4.16, 4.20 | — |
| qb4::base2::tf | trueFalse | 4.3 | pass | full | 4.19, 4.20, 4.16, 4.18 | — |
| qb4::base2::sc | singleChoice | 4.3 | pass | full | 4.16, 4.20, 4.19 | — |
| qb4::base2::mc | multiChoice | 4.3 | pass | full | 4.16, 4.19, 4.20 | — |
| c33::qb1::base1 | qa | 4.4 | pass_with_gaps | partial | 4.21c, 4.21d | — |
| qb1::base1::trap | counterexample | 4.4 | pass | full | 4.21c, 4.21d | — |
| qb1::base1::tf | trueFalse | 4.4 | pass | full | 4.21c | — |
| qb1::base1::sc | singleChoice | 4.4 | pass | full | 4.21c | — |
| qb1::base1::mc | multiChoice | 4.4 | pass_with_gaps | partial | 4.21c, 4.21d | — |
| c33::qb1::base2 | qa | 4.4 | pass_with_gaps | partial | 4.21e, 4.21c, 4.21d | — |
| qb1::base2::trap | counterexample | 4.4 | pass_with_gaps | partial | 4.21e | — |
| qb1::base2::tf | trueFalse | 4.4 | pass_with_gaps | partial | 4.21e, 4.21c | — |
| qb1::base2::sc | singleChoice | 4.4 | pass | full | 4.21e | — |
| qb1::base2::mc | multiChoice | 4.4 | pass_with_gaps | partial | 4.21e, 4.21c, 4.21d | — |
| c33::qb2::base1 | qa | 4.4 | pass | full | 032, 4.22a, 4.21c, 4.21d | — |
| qb2::base1::trap | counterexample | 4.4 | pass | full | 4.22a, 4.21c, 4.21d | — |
| qb2::base1::tf | trueFalse | 4.4 | pass | full | 4.21c, 4.21d, 4.22a | — |
| qb2::base1::sc | singleChoice | 4.4 | pass | full | 032, 4.22a, 4.21c, 4.21d | — |
| qb2::base1::mc | multiChoice | 4.4 | pass | full | 032, 4.22a, 4.21c | — |
| c33::qb2::base2 | qa | 4.4 | pass | full | 4.22b, 4.22c, 4.21c, 4.21d, 4.21e | — |
| qb2::base2::trap | counterexample | 4.4 | pass | full | 4.22c | — |
| qb2::base2::tf | trueFalse | 4.4 | pass | full | 4.22c, 4.21e, 4.21d | — |
| qb2::base2::sc | singleChoice | 4.4 | pass | full | 4.22c, 4.21e, 4.21d | — |
| qb2::base2::mc | multiChoice | 4.4 | pass | full | 4.22b, 4.22c, 4.21c, 4.21e | — |
| c34::qb1::base | qa | 4.5 | pass_with_gaps | partial | 038, 4.23, 4.24 | — |
| c34::qb1::trap | counterexample | 4.5 | pass | full | 4.23, 4.24 | — |
| c34::qb1::tf | trueFalse | 4.5 | pass | full | 4.23, 4.24 | — |
| c34::qb1::sc | singleChoice | 4.5 | pass | full | 4.23, 4.24 | — |
| c34::qb1::mc | multiChoice | 4.5 | pass | full | 038, 4.23, 4.24 | — |
| c34::qb2::base1 | qa | 4.5 | pass | full | 038, 4.25 | — |
| qb2::base1::trap | counterexample | 4.5 | pass | full | 4.25 | — |
| qb2::base1::tf | trueFalse | 4.5 | pass | full | 4.25 | — |
| qb2::base1::sc | singleChoice | 4.5 | pass | full | 4.25, 038 | — |
| qb2::base1::mc | multiChoice | 4.5 | pass | full | 038, 4.24, 4.25 | — |
| c34::qb2::base2 | qa | 4.5 | pass | full | 4.24, 4.25, 4.26 | — |
| qb2::base2::trap | counterexample | 4.5 | pass | full | 4.24, 4.25, 4.26 | — |
| qb2::base2::tf | trueFalse | 4.5 | pass | full | 4.24, 4.25, 4.26 | — |
| qb2::base2::sc | singleChoice | 4.5 | pass | full | 4.24, 4.25, 4.26 | — |
| qb2::base2::mc | multiChoice | 4.5 | pass | full | 4.24, 4.25, 4.26 | — |
| c34::qb2::base3 | qa | 4.5 | pass | full | 4.27, 4.24 | — |
| qb2::base3::trap | counterexample | 4.5 | pass | full | 4.24, 4.27 | — |
| qb2::base3::tf | trueFalse | 4.5 | pass | full | 4.27 | — |
| qb2::base3::sc | singleChoice | 4.5 | pass | full | 4.27, 4.24 | — |
| qb2::base3::mc | multiChoice | 4.5 | pass | full | 4.27, 4.24 | — |
| c35::qb1::base | qa | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e, 4.7c | — |
| c35::qb1::trap | counterexample | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e, 4.7c | — |
| c35::qb1::tf | trueFalse | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | — |
| c35::qb1::sc | singleChoice | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | — |
| c35::qb1::mc | multiChoice | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e, 4.7c | — |
| c35::qb2::base1 | qa | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | — |
| qb2::base1::trap | counterexample | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | — |
| qb2::base1::tf | trueFalse | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | unverified_math |
| qb2::base1::sc | singleChoice | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | — |
| qb2::base1::mc | multiChoice | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | — |
| c35::qb2::base2 | qa | 4.6 | pass | not_applicable | — | — |
| qb2::base2::trap | counterexample | 4.6 | pass | not_applicable | — | — |
| qb2::base2::tf | trueFalse | 4.6 | pass | not_applicable | — | — |
| qb2::base2::sc | singleChoice | 4.6 | pass | not_applicable | — | — |
| qb2::base2::mc | multiChoice | 4.6 | pass | not_applicable | — | — |
| c35::qb3::base1 | qa | 4.6 | pass | not_applicable | — | — |
| qb3::base1::trap | counterexample | 4.6 | pass | not_applicable | — | — |
| qb3::base1::tf | trueFalse | 4.6 | pass | not_applicable | — | — |
| qb3::base1::sc | singleChoice | 4.6 | pass | not_applicable | — | — |
| qb3::base1::mc | multiChoice | 4.6 | pass | not_applicable | — | — |
| c35::qb3::base2 | qa | 4.6 | pass | not_applicable | — | — |
| qb3::base2::trap | counterexample | 4.6 | pass | not_applicable | — | — |
| qb3::base2::tf | trueFalse | 4.6 | needs_lean_formalization | none | — | unverified_math |
| qb3::base2::sc | singleChoice | 4.6 | pass | not_applicable | — | — |
| qb3::base2::mc | multiChoice | 4.6 | pass | not_applicable | — | — |
| c35::qb4::base1 | qa | 4.6 | pass | full | 4.28, 4.29 | — |
| qb4::base1::trap | counterexample | 4.6 | pass | full | 4.28 | — |
| qb4::base1::tf | trueFalse | 4.6 | pass | full | 4.28, 4.29 | — |
| qb4::base1::sc | singleChoice | 4.6 | pass | full | 4.28 | — |
| qb4::base1::mc | multiChoice | 4.6 | pass | full | 4.28, 4.29 | — |
| c35::qb4::base2 | qa | 4.6 | pass | full | 4.30, 4.31, 4.28, 4.29 | — |
| qb4::base2::trap | counterexample | 4.6 | pass | full | 4.30, 4.31 | — |
| qb4::base2::tf | trueFalse | 4.6 | pass | full | 4.31 | — |
| qb4::base2::sc | singleChoice | 4.6 | pass | full | 4.31 | — |
| qb4::base2::mc | multiChoice | 4.6 | pass | full | 4.30, 4.31 | — |
| c35::qb5::base1 | qa | 4.6 | pass | full | 4.28, 4.31 | — |
| qb5::base1::trap | counterexample | 4.6 | pass | full | 4.28 | — |
| qb5::base1::tf | trueFalse | 4.6 | pass | full | 4.28, 4.30, 4.31 | — |
| qb5::base1::sc | singleChoice | 4.6 | pass | full | 4.28, 4.30, 4.31 | — |
| qb5::base1::mc | multiChoice | 4.6 | pass | full | 4.28, 4.30, 4.31 | — |
| c35::qb5::base2 | qa | 4.6 | pass | full | 4.30, 4.31 | — |
| qb5::base2::trap | counterexample | 4.6 | pass | full | 4.30, 4.31 | — |
| qb5::base2::tf | trueFalse | 4.6 | pass | full | 4.30, 4.31 | — |
| qb5::base2::sc | singleChoice | 4.6 | pass | not_applicable | — | — |
| qb5::base2::mc | multiChoice | 4.6 | pass | full | 4.30, 4.31 | — |
| c35::qb6::base1 | qa | 4.6 | pass | full | 4.32, 4.33 | — |
| qb6::base1::trap | counterexample | 4.6 | pass | full | 4.32, 4.33 | — |
| qb6::base1::tf | trueFalse | 4.6 | pass | full | 4.32, 4.33 | — |
| qb6::base1::sc | singleChoice | 4.6 | pass | full | 4.32, 4.33 | — |
| qb6::base1::mc | multiChoice | 4.6 | pass | full | 4.32, 4.33 | — |
| c35::qb6::base2 | qa | 4.6 | pass | not_applicable | — | — |
| qb6::base2::trap | counterexample | 4.6 | pass | not_applicable | — | — |
| qb6::base2::tf | trueFalse | 4.6 | pass | not_applicable | — | — |
| qb6::base2::sc | singleChoice | 4.6 | pass | not_applicable | — | — |
| qb6::base2::mc | multiChoice | 4.6 | pass | not_applicable | — | — |
| c35::qb7::base1 | qa | 4.6 | pass | full | 4.34 | — |
| qb7::base1::trap | counterexample | 4.6 | pass | full | 4.34 | — |
| qb7::base1::tf | trueFalse | 4.6 | pass | full | 4.34 | — |
| qb7::base1::sc | singleChoice | 4.6 | pass | full | 4.34 | — |
| qb7::base1::mc | multiChoice | 4.6 | pass | full | 4.34 | — |
| c35::qb7::base2 | qa | 4.6 | pass | full | 4.35 | — |
| qb7::base2::trap | counterexample | 4.6 | pass | full | 4.35 | — |
| qb7::base2::tf | trueFalse | 4.6 | pass | full | 4.35 | — |
| qb7::base2::sc | singleChoice | 4.6 | pass | full | 4.35 | — |
| qb7::base2::mc | multiChoice | 4.6 | pass | full | 4.35 | — |
| c35::qb7::base3 | qa | 4.6 | pass | not_applicable | — | — |
| qb7::base3::trap | counterexample | 4.6 | pass | not_applicable | — | — |
| qb7::base3::tf | trueFalse | 4.6 | pass | not_applicable | — | — |
| qb7::base3::sc | singleChoice | 4.6 | pass | not_applicable | — | — |
| qb7::base3::mc | multiChoice | 4.6 | pass | not_applicable | — | — |
| c35::qb8::base1 | qa | 4.6 | pass | full | 4.36 | — |
| qb8::base1::trap | counterexample | 4.6 | pass | not_applicable | — | — |
| qb8::base1::tf | trueFalse | 4.6 | pass | full | 4.36 | — |
| qb8::base1::sc | singleChoice | 4.6 | pass | full | 4.36 | — |
| qb8::base1::mc | multiChoice | 4.6 | pass | full | 4.36 | — |
| c35::qb8::base2 | qa | 4.6 | pass | full | 4.36 | — |
| qb8::base2::trap | counterexample | 4.6 | pass | full | 4.36 | — |
| qb8::base2::tf | trueFalse | 4.6 | pass | full | 4.36 | — |
| qb8::base2::sc | singleChoice | 4.6 | pass | full | 4.36 | — |
| qb8::base2::mc | multiChoice | 4.6 | pass | full | 4.36 | — |
| c35::qb8::base3 | qa | 4.6 | pass | full | 4.37 | — |
| qb8::base3::trap | counterexample | 4.6 | pass | full | 4.37 | — |
| qb8::base3::tf | trueFalse | 4.6 | pass | full | 4.37 | — |
| qb8::base3::sc | singleChoice | 4.6 | pass | full | 4.37 | — |
| qb8::base3::mc | multiChoice | 4.6 | pass | full | 4.37 | — |
| c35::qb8::base4 | qa | 4.6 | pass | not_applicable | — | — |
| qb8::base4::trap | counterexample | 4.6 | pass | full | 4.36, 4.37 | — |
| qb8::base4::tf | trueFalse | 4.6 | pass | not_applicable | — | — |
| qb8::base4::sc | singleChoice | 4.6 | pass | not_applicable | — | — |
| qb8::base4::mc | multiChoice | 4.6 | pass | not_applicable | — | — |
| c36::qb1::base | qa | 4.7 | pass | full | 4.38, 4.39, 4.40 | — |
| c36::qb1::trap | counterexample | 4.7 | pass | full | 4.39, 4.40 | — |
| c36::qb1::tf | trueFalse | 4.7 | pass | full | 4.38 | — |
| c36::qb1::sc | singleChoice | 4.7 | pass | full | 4.39, 4.40 | — |
| c36::qb1::mc | multiChoice | 4.7 | pass | full | 4.38, 4.39, 4.40 | — |
| c36::qb2::base1 | qa | 4.7 | pass | full | 4.39, 4.41, 4.42, 4.43 | — |
| qb2::base1::trap | counterexample | 4.7 | pass | full | 4.42, 4.43 | — |
| qb2::base1::tf | trueFalse | 4.7 | pass | full | 4.43, 4.42 | — |
| qb2::base1::sc | singleChoice | 4.7 | pass | full | 4.42, 4.43 | — |
| qb2::base1::mc | multiChoice | 4.7 | pass | full | 4.41, 4.42, 4.43 | — |
| c36::qb2::base2 | qa | 4.7 | pass | full | 4.44, 4.39, 4.45 | — |
| qb2::base2::trap | counterexample | 4.7 | pass | full | 4.44 | — |
| qb2::base2::tf | trueFalse | 4.7 | pass | full | 4.39, 4.40, 4.41, 4.42, 4.43, 4.44 | — |
| qb2::base2::sc | singleChoice | 4.7 | pass | full | 4.44, 4.39, 4.41 | — |
| qb2::base2::mc | multiChoice | 4.7 | pass | full | 4.44, 4.39, 4.41, 4.45 | — |
| c36::qb3::base1 | qa | 4.7 | pass | not_applicable | — | — |
| qb3::base1::trap | counterexample | 4.7 | pass | not_applicable | — | — |
| qb3::base1::tf | trueFalse | 4.7 | pass | not_applicable | — | — |
| qb3::base1::sc | singleChoice | 4.7 | pass | not_applicable | — | — |
| qb3::base1::mc | multiChoice | 4.7 | pass | not_applicable | — | — |
| c36::qb3::base2 | qa | 4.7 | pass | full | 4.45, 4.38 | — |
| qb3::base2::trap | counterexample | 4.7 | pass | full | 4.45, 4.38 | — |
| qb3::base2::tf | trueFalse | 4.7 | pass | full | 4.45 | — |
| qb3::base2::sc | singleChoice | 4.7 | pass | full | 4.45 | — |
| qb3::base2::mc | multiChoice | 4.7 | pass | full | 4.45 | — |
| c37::qb1::base | qa | 4.8 | pass | not_applicable | — | — |
| c37::qb1::trap | counterexample | 4.8 | pass | full | 4.46 | — |
| c37::qb1::tf | trueFalse | 4.8 | pass | not_applicable | — | — |
| c37::qb1::sc | singleChoice | 4.8 | pass | not_applicable | — | — |
| c37::qb1::mc | multiChoice | 4.8 | pass | not_applicable | — | — |
| c37::qb2::base1 | qa | 4.8 | pass | not_applicable | — | — |
| qb2::base1::trap | counterexample | 4.8 | pass | not_applicable | — | — |
| qb2::base1::tf | trueFalse | 4.8 | pass | not_applicable | — | — |
| qb2::base1::sc | singleChoice | 4.8 | pass | not_applicable | — | — |
| qb2::base1::mc | multiChoice | 4.8 | pass | full | 4.46 | — |
| c37::qb2::base2 | qa | 4.8 | pass | full | 4.46 | — |
| qb2::base2::trap | counterexample | 4.8 | pass | full | 4.46 | — |
| qb2::base2::tf | trueFalse | 4.8 | pass | full | 4.46 | — |
| qb2::base2::sc | singleChoice | 4.8 | pass | full | 4.46 | — |
| qb2::base2::mc | multiChoice | 4.8 | pass | full | 4.46 | — |
| c37::qb3::base1 | qa | 4.8 | pass | full | 066, 4.46, 4.47 | — |
| qb3::base1::trap | counterexample | 4.8 | pass | full | 066, 4.46, 4.47 | — |
| qb3::base1::tf | trueFalse | 4.8 | pass | full | 066, 4.46, 4.47 | — |
| qb3::base1::sc | singleChoice | 4.8 | pass | full | 4.47 | — |
| qb3::base1::mc | multiChoice | 4.8 | pass | full | 4.47, 066 | — |
| c37::qb3::base2 | qa | 4.8 | pass | full | 4.46, 4.47 | — |
| qb3::base2::trap | counterexample | 4.8 | pass | full | 066, 4.46, 4.47 | — |
| qb3::base2::tf | trueFalse | 4.8 | pass | full | 066, 4.46, 4.47 | — |
| qb3::base2::sc | singleChoice | 4.8 | pass | full | 066, 4.46, 4.47 | — |
| qb3::base2::mc | multiChoice | 4.8 | pass | full | 4.47, 4.48 | — |
| c37::qb4::base | qa | 4.8 | pass | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| c37::qb4::trap | counterexample | 4.8 | pass | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| c37::qb4::tf | trueFalse | 4.8 | pass | full | 4.48, 4.49, 4.50, 4.51 | — |
| c37::qb4::sc | singleChoice | 4.8 | pass | full | 4.48, 4.49, 4.50, 4.51, 4.52 | — |
| c37::qb4::mc | multiChoice | 4.8 | pass | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| c37::qb5::base1 | qa | 4.8 | pass | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| qb5::base1::trap | counterexample | 4.8 | pass | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| qb5::base1::tf | trueFalse | 4.8 | pass | full | 4.51, 4.48, 4.49 | — |
| qb5::base1::sc | singleChoice | 4.8 | pass | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| qb5::base1::mc | multiChoice | 4.8 | pass | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| c37::qb5::base2 | qa | 4.8 | pass | full | 4.48, 4.49, 4.50, 4.54 | — |
| qb5::base2::trap | counterexample | 4.8 | pass | full | 4.54, 4.48, 4.49 | — |
| qb5::base2::tf | trueFalse | 4.8 | pass | full | 4.48, 4.49, 4.54 | — |
| qb5::base2::sc | singleChoice | 4.8 | pass | full | 4.54, 4.48 | — |
| qb5::base2::mc | multiChoice | 4.8 | pass | full | 4.48, 4.49, 4.50, 4.54 | — |
| c37::qb6::base1 | qa | 4.8 | pass | full | 4.48, 4.49, 4.54 | — |
| qb6::base1::trap | counterexample | 4.8 | pass | full | 4.48, 4.49, 4.54 | — |
| qb6::base1::tf | trueFalse | 4.8 | pass | full | 4.48, 4.54 | — |
| qb6::base1::sc | singleChoice | 4.8 | pass | full | 4.48, 4.49, 4.54 | — |
| qb6::base1::mc | multiChoice | 4.8 | pass | full | 4.48, 4.49, 4.54 | — |
| c37::qb6::base2 | qa | 4.8 | pass | full | 4.48, 4.54 | — |
| qb6::base2::trap | counterexample | 4.8 | pass | full | 4.48, 4.54 | — |
| qb6::base2::tf | trueFalse | 4.8 | pass | full | 4.48, 4.54 | — |
| qb6::base2::sc | singleChoice | 4.8 | pass | full | 4.48, 4.54 | — |
| qb6::base2::mc | multiChoice | 4.8 | pass | full | 4.48, 4.54 | — |
| c37::qb6::base3 | qa | 4.8 | pass | full | 4.48, 4.49, 4.50, 4.51 | — |
| qb6::base3::trap | counterexample | 4.8 | pass | not_applicable | — | — |
| qb6::base3::tf | trueFalse | 4.8 | pass | not_applicable | — | — |
| qb6::base3::sc | singleChoice | 4.8 | pass | not_applicable | — | — |
| qb6::base3::mc | multiChoice | 4.8 | pass | not_applicable | — | — |

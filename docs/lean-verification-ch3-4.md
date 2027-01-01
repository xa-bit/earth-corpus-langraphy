# Lean math verification — ch3-4-lean-gate-v2

Generated: 2027-01-01T17:54:02.353Z · model: `deepseek-v4.1-flash` · snapshot: `296de181da3f` · prompt: `1ddbf2d36a701c1d`

Scope: **490 items** of 3., 4. · gateOk: **true** · gateStatus: **pass_with_coverage_gaps** · coverageComplete: **false**

| status | count |
|---|---:|
| pass | 102 |
| pass_with_gaps | 387 |
| fail | 0 |
| needs_lean_formalization | 1 |
| error | 0 |

## Method

- Loads textbook-lean kernel-verified equations for each item's section (statement, Lean theorem, assumptions with physical vs formalization side-condition flags, limitations, semantic-review status, derivation pointer).
- One Lean-grounded math audit per item: which verified equations are used; expression match; public-stem preconditions vs Lean assumptions; derivation/claim vs verified statement; key/option consistency.
- Deterministic coverage gates: cited equation numbers unknown → fail; math item with no verified use → `needs_lean_formalization` (unless no math dependence); unverified citations alongside verified use → `pass_with_gaps`.
- The gate never passes a math item without a kernel-verified Lean component; failures are routed back to artifact repair (`repair-quality-defects.js`) or generation-prompt fixes.
- Deterministic reconciliation: the harness computes the expected required-hypothesis set from used verified equations; omitted checks become `audit_gaps`, `stated_in_public:true` requires a verbatim `public_evidence` substring in the public stem, and `kernel_verified_derivation` is coerced to false unless every equation it depends on is semantic-reviewed. Source-supported but semantically blocked derivations yield `pass_with_gaps` (`semantic_gaps`), not a full Lean pass.

| section | pass | pass_with_gaps | fail | needs_lean_formalization | error |
|---|---:|---:|---:|---:|---:|
| 3.1 | 2 | 8 | 0 | 0 | 0 |
| 3.2 | 6 | 14 | 0 | 0 | 0 |
| 3.3 | 9 | 16 | 0 | 0 | 0 |
| 3.4 | 1 | 14 | 0 | 0 | 0 |
| 3.5 | 9 | 16 | 0 | 0 | 0 |
| 3.7 | 7 | 43 | 0 | 0 | 0 |
| 3.8 | 3 | 12 | 0 | 0 | 0 |
| 3.9 | 0 | 30 | 0 | 0 | 0 |
| 4.1 | 3 | 32 | 0 | 0 | 0 |
| 4.2 | 3 | 22 | 0 | 0 | 0 |
| 4.3 | 0 | 30 | 0 | 0 | 0 |
| 4.4 | 5 | 15 | 0 | 0 | 0 |
| 4.5 | 0 | 20 | 0 | 0 | 0 |
| 4.6 | 37 | 52 | 0 | 1 | 0 |
| 4.7 | 5 | 20 | 0 | 0 | 0 |
| 4.8 | 12 | 43 | 0 | 0 | 0 |

## Gate findings

### c22::qb1::base1 — pass_with_gaps (qa, 3.1) — coverage: full

- used verified equations: 3.1
- semantic gap **semantic_unverified_derivation**: The three spatial terms are the divergence of the mass flux rho(u,v,w); net divergence lowers local density (expansion) and net convergence raises it (compression), with ∂ρ/∂t the balancing local compression/expansion rate. (3.1; changes_requested)
- audit reason: The item's continuity equation matches the kernel-verified (3.1) exactly, and the only Lean-required hypothesis (mass conservation as first principle, hk_28f57a9c1f89) is stated verbatim in the public stem. No nonzero denominators, domain restrictions, or smoothness conditions are needed for this purely differential statement, and no incompressibility or steady-state simplification is imposed. The verbal divergence/convergence interpretation is a correct reading of the verified equation; the Lean derivation is not semantically reviewed, so kernel_verified_derivation is false, but the item does not overclaim a Lean proof. No material defects found.

### qb1::base1::trap — pass_with_gaps (counterexample, 3.1) — coverage: full

- used verified equations: 3.1
- semantic gap **semantic_unverified_derivation**: The continuity equation permits variable density; constant density is an additional incompressibility assumption under which it reduces to ∂u/∂x + ∂v/∂y + ∂w/∂z = 0. (3.1; changes_requested)
- audit reason: This is a trap item: the displayed statement is intentionally false, and the reference answer's corrected continuity equation matches the kernel-verified (3.1) exactly. The explanation that constant density is an extra incompressibility assumption (yielding the divergence-free velocity form) is correct and does not overclaim a Lean-proved derivation. The only Lean-required hypothesis (mass conservation as first principle, h31) is stated in the public stem. No material defects found.

### qb1::base1::tf — pass_with_gaps (trueFalse, 3.1) — coverage: full

- used verified equations: 3.1
- audit gap **public_evidence_invalid**: 3.1 hk_28f57a9c1f89 质量守恒作为第一性原理直接采用 (mass conservation adopted directly as a first principle, §3.1)
- audit reason: The T/F statement reproduces the kernel-verified continuity equation (3.1) exactly, with matching signs, factors, and derivative structure. The sole Lean-required hypothesis (mass conservation as a first principle) is stated verbatim in the public statement. The rationale correctly identifies the equation as the differential statement of mass conservation valid for variable density and unsteady flow; no overclaim of a derivation is made, and the semantic_status 'changes_requested' concerns the Boussinesq expansion identity, not the definitional equation used here.

### qb1::base1::mc — pass_with_gaps (multiChoice, 3.1) — coverage: full

- used verified equations: 3.1
- semantic gap **semantic_unverified_derivation**: If rho is constant, (3.1) reduces to ∂u/∂x + ∂v/∂y + ∂w/∂z = 0 (3.1; changes_requested)
- semantic gap **semantic_unverified_derivation**: Each term in (3.1) has dimensions kg m^-3 s^-1 (3.1; changes_requested)
- audit reason: The item's continuity equation is literally the kernel-verified (3.1) expression, and the only Lean-required hypothesis (mass conservation as a first principle, hk_28f57a9c1f89) is stated verbatim in the public stem. Option A (dimensional consistency) and Option C (constant-density reduction to incompressibility) are correct consequences of the verified expression, while B and D are correctly classified as false since the equation is general in rho and unsteady. No material missing precondition, wrong expression, or overclaim is present; the semantic review status of (3.1) is changes_requested, but the item asserts no derivation beyond exact algebra on the verified formula.

### c22::qb1::base2 — pass_with_gaps (qa, 3.1) — coverage: full

- used verified equations: 3.1
- audit gap **public_evidence_invalid**: 3.1 hk_28f57a9c1f89 质量守恒作为第一性原理直接采用 (mass conservation adopted directly as a first principle, §3.1)
- semantic gap **semantic_unverified_derivation**: The equation is three-dimensional and time-dependent because it contains partial derivatives with respect to x, y, z and t, so rho, u, v, w generally depend on x, y, z, t with no incompressibility or steady-state simplification imposed. (3.1; changes_requested)
- audit reason: The item quotes equation (3.1) exactly as kernel-verified (same time derivative and three flux-divergence terms, zero RHS) and asks only a structural/qualitative question about its three-dimensional, time-dependent character. The sole required hypothesis (mass conservation as a first principle, hk_28f57a9c1f89) is stated in the public assumptions, and no nonzero-denominator, positivity, or smoothness condition is needed for the claim. The reference answer correctly notes that no incompressibility or steady-state simplification is imposed, which is consistent with the verified equation and its limitations. The Lean derivation of (3.1) is not kernel-verified (semantic review changes_requested), but the item asserts no derivation beyond reading the displayed equation, so this is a coverage note rather than a defect.

### qb1::base2::trap — pass_with_gaps (counterexample, 3.1) — coverage: full

- used verified equations: 3.1
- audit gap **public_evidence_invalid**: 3.1 hk_28f57a9c1f89 质量守恒作为第一性原理直接采用 (mass conservation adopted directly as a first principle, §3.1)
- semantic gap **semantic_unverified_derivation**: The variables rho, u, v, w cannot be treated as functions of (x,y,t) alone because the term ∂(ρw)/∂z is a genuine vertical derivative; the equation is three-dimensional and time-dependent. (3.1; changes_requested)
- audit reason: The item is an intentional trap: the displayed continuity equation matches kernel-verified (3.1) exactly, and the reference answer correctly identifies the false premise (that rho, u, v, w depend only on x, y, t) and points to the genuine vertical derivative ∂(ρw)/∂z. The only Lean-required hypothesis (mass conservation as first principle, hk_28f57a9c1f89) is stated in the public assumptions. No material missing precondition, wrong expression, or overclaim is present; the semantic-review status of (3.1) is changes_requested, so no kernel-verified derivation is asserted, which is a tracked gap rather than a defect.

### qb1::base2::tf — pass_with_gaps (trueFalse, 3.1) — coverage: full

- used verified equations: 3.1
- audit gap **public_evidence_invalid**: 3.1 hk_28f57a9c1f89 质量守恒作为第一性原理直接采用 (mass conservation adopted directly as a first principle, §3.1)
- audit reason: The item is a true/false statement whose only mathematical content is the three-dimensional, time-dependent continuity equation (3.1), which matches the kernel-verified raw_latex exactly. The sole required hypothesis (mass conservation as a first principle, hk_28f57a9c1f89) is stated in the public assumptions as 'Mass is conserved with no sources or sinks.' The claim that rho, u, v, w generally depend on x, y, z, t is a correct reading of the unsimplified equation (no incompressibility or steady-state condition imposed), and the key 'true' is consistent. No material precondition, overclaim, or key ambiguity is present.

### qb1::base2::sc — pass_with_gaps (singleChoice, 3.1) — coverage: full

- used verified equations: 3.1
- audit gap **public_evidence_invalid**: 3.1 hk_28f57a9c1f89 质量守恒作为第一性原理直接采用 (mass conservation adopted directly as a first principle, §3.1)
- audit reason: The item's displayed continuity equation matches the kernel-verified equation (3.1) exactly, and the only Lean-required hypothesis (mass conservation as a first principle) is stated in the public assumptions. The question is purely about the dependence of the fields on x, y, z, t, which follows directly from the presence of the time and three spatial derivatives in (3.1); the keyed option A is correct and the rationale correctly classifies B, C, and D as false. No material precondition, expression, or key defect was found.

### c23::qb1::base1 — pass_with_gaps (qa, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: When Ω = 0 the per-unit-volume momentum equations reduce to the Navier-Stokes equations. (3.2, 3.3, 3.4; passed)
- audit reason: The item uses the verified momentum equations (3.2)–(3.4), and its stated Coriolis additions f_* w − f v, f u, and −f_* u match the Lean expressions exactly. The public assumptions state the axis orientation and the definitions of f and f_* needed to interpret those terms. The Ω = 0 reduction to Navier-Stokes is a qualitative consequence supported by the verified equations, though not itself kernel-derived; this is an evidence gap rather than a material defect.

### qb1::base1::trap — pass_with_gaps (counterexample, 3.2) — coverage: full

- used verified equations: 3.4
- semantic gap **semantic_unverified_derivation**: The vertical momentum equation (3.4) contains the Coriolis term −f_* u, so the claim that the z-equation has no Coriolis term is false. (3.4; passed)
- audit reason: This is a trap item whose displayed statement (no Coriolis term in the z-equation) is intentionally false. The corrected expression in the reference answer matches the kernel-verified equation (3.4) exactly, including the −f_* u term with f_* = 2Ω cos φ. The explanation of the error is correct and the assumptions (axis orientation, definition of f_*) are stated. No material precondition is missing and no overclaim is made.

### qb1::base1::mc — pass_with_gaps (multiChoice, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: Setting Ω = 0 removes all Coriolis terms and leaves the Navier-Stokes equations. (3.2, 3.3, 3.4; passed)
- audit reason: The item uses verified equations (3.2), (3.3), and (3.4). Option A matches the x-bracket f_* w − f v, option C matches the z-bracket −f_* u, and option B is correctly rejected because the y-bracket contains only f u. Option D is supported by the verified equations since f and f_* vanish when Ω = 0, removing the Coriolis terms. No material missing precondition or key contradiction is present.

### qb1::base2::trap — pass_with_gaps (counterexample, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: The effective gravitational force ρg appears only in the z-component equation (3.4) as −ρg, not in the x- and y-component equations (3.2) and (3.3). (3.2, 3.3, 3.4; passed)
- audit reason: The trap statement is intentionally false, and the reference answer correctly identifies that ρg appears only in the vertical equation (3.4) as −ρg. The verified equations 3.2 and 3.3 contain no gravitational term, while 3.4 contains −ρg, so the correction matches the Lean-verified expressions. The public assumptions state the upward z-axis and the definition of effective gravity, so no material precondition is missing.

### qb1::base2::sc — pass_with_gaps (singleChoice, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: −ρg appears only in the z-component equation (3.4); pressure gradient and stress-divergence terms appear in all three; −f_* u is inside the LHS acceleration bracket, not on the RHS (3.2, 3.3, 3.4; passed)
- audit reason: The item is a qualitative comparison of the three rotating momentum equations (3.2)–(3.4), all kernel-verified with semantic review passed. The keyed option C (−ρg) is indeed the only RHS term unique to the z-equation, while the pressure gradient and stress-divergence terms appear in all three and −f_* u sits inside the LHS bracket of (3.4). No material precondition is missing and the rationale correctly classifies every option.

### c23::qb2::base1 — pass_with_gaps (qa, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4, 3.5
- semantic gap **semantic_unverified_derivation**: The effective gravitational force per unit volume is ρg and appears only in the vertical component equation. (3.2, 3.3, 3.4; passed)
- semantic gap **semantic_unverified_derivation**: The acceleration components are material derivatives because acceleration follows a fluid particle, giving d/dt = ∂/∂t + u∂/∂x + v∂/∂y + w∂/∂z. (3.5; changes_requested)
- audit reason: The item uses the verified momentum equations (3.2)–(3.4) and material-derivative definition (3.5). Its statements that ρg appears only in the vertical equation and that d/dt includes local and advective terms match the verified expressions. The derivation-level Lean records are definitional rather than full proofs, but the item makes no stronger claim than the verified equations and source-supported explanation.

### qb2::base1::trap — pass_with_gaps (counterexample, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: Because the effective gravitational force ρg is purely vertical, it contributes only to the third (vertical) component equation and not to the x or y equations. (3.2, 3.3, 3.4; passed)
- audit reason: The item is a deliberately false trap statement; the reference answer correctly identifies that the effective gravity ρg is purely vertical and appears only in the vertical momentum equation. Verified equations (3.2) and (3.3) contain no gravity term, while (3.4) contains −ρg, matching the correction exactly. No material missing precondition or overclaim is present.

### qb2::base1::tf — pass_with_gaps (trueFalse, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: Because effective gravity is purely vertical, it appears only in the vertical component of the momentum equations. (3.2, 3.3, 3.4; passed)
- audit reason: The statement uses verified momentum equations (3.2)–(3.4). The x- and y-components contain no gravity term, while the z-component contains −ρg, matching the claim that effective gravity ρg is purely vertical and appears only in the vertical equation. The assumptions about Cartesian components with z vertical and effective gravity as the sum of true gravity and centrifugal force are stated in the item's assumptions and are consistent with the verified equations. No material missing precondition or expression mismatch was found.

### qb2::base1::sc — pass_with_gaps (singleChoice, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: The effective gravitational force ρg is purely vertical and therefore appears only in the z-component momentum equation. (3.2, 3.3, 3.4; passed)
- audit reason: The item is a qualitative single-choice question whose key (B) is directly supported by the kernel-verified momentum equations: (3.2) and (3.3) contain no ρg term, while (3.4) contains −ρg. The public stem states the Cartesian z-vertical setting, and the rationale correctly classifies the distractors. No material missing precondition or overclaim is present.

### qb2::base1::mc — pass_with_gaps (multiChoice, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: Effective gravity is the sum of true gravity and centrifugal force, is directed vertically downward, and therefore appears only in the vertical component equation. (3.2, 3.3, 3.4; passed)
- audit reason: The item uses the verified component momentum equations (3.2)–(3.4). Their expressions confirm that the effective-gravity term −ρg appears only in the vertical equation, so options A, B, and D are correctly keyed and C is correctly rejected. No material missing precondition or key contradiction is present; the only gap is that the decomposition and direction of effective gravity are source-supported rather than kernel-derived.

### c23::qb2::base2 — pass_with_gaps (qa, 3.2) — coverage: full

- used verified equations: 3.1, 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: The three momentum equations (3.2)–(3.4) provide three equations for u, v, w but also involve p and ρ; mass conservation (3.1) supplies an equation for ρ, and one additional equation is still required, so the system is not yet closed. (3.1, 3.2, 3.3, 3.4; changes_requested)
- audit reason: The item is qualitative but its claims are directly supported by the verified Lean definitions of (3.1)–(3.4): the three momentum equations involve u, v, w together with p and ρ, and mass conservation (3.1) is an equation for ρ, so the system is not closed. The Cartesian-validity and spherical-coordinate statements are standard textbook context not contradicted by any verified record. The only Lean-required hypothesis (h31, mass conservation as first principle) is a definitional premise of (3.1) and does not affect the item's truth or key, so it is non-material. No expression mismatch, missing material precondition, or overclaim was found; the closure derivation is not kernel-verified but is not overclaimed.

### qb2::base2::tf — pass_with_gaps (trueFalse, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: Cartesian momentum equations are acceptable for domain length scales not exceeding 1000 km on Earth, whereas planetary-scale domains require spherical coordinates with curvature terms. (3.2, 3.3, 3.4; passed)
- audit reason: The item is a qualitative true/false statement about the validity of the Cartesian momentum equations (3.2)-(3.4) versus spherical coordinates with curvature terms. The verified Lean equations are the Cartesian forms with no curvature terms, consistent with the statement's claim that Cartesian equations hold for domains much smaller than Earth's radius and that planetary scales require spherical coordinates. No expression mismatch, missing material precondition, or overclaim is present; the item does not assert a Lean-proved derivation, only a standard qualitative validity condition.

### qb2::base2::sc — pass_with_gaps (singleChoice, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: For a domain comparable to the size of the planet, the Cartesian x, y and z axes must be replaced by spherical coordinates and curvature terms enter all equations. (3.2, 3.3, 3.4; passed)
- audit reason: The item is a qualitative single-choice question about the validity of Cartesian momentum equations at planetary scale. The verified equations (3.2)-(3.4) are the Cartesian momentum equations referenced by the stem, and the keyed option B correctly states that spherical coordinates and curvature terms are required at planetary scale. No expression mismatch, missing material precondition, key ambiguity, or overclaim is present; the derivation claim is source-supported but not kernel-verified, which is a coverage note rather than a defect.

### qb2::base2::mc — pass_with_gaps (multiChoice, 3.2) — coverage: full

- used verified equations: 3.1, 3.2, 3.3, 3.4
- audit gap **public_evidence_invalid**: 3.1 hk_28f57a9c1f89 质量守恒作为第一性原理直接采用 (mass conservation adopted directly as a first principle, §3.1)
- semantic gap **semantic_unverified_derivation**: The three momentum equations involve p and ρ in addition to u, v, w; mass conservation provides an equation for ρ, but one additional equation is still required (system not closed). (3.1, 3.2, 3.3, 3.4; changes_requested)
- audit reason: The item is a qualitative multiple-choice question about coordinate validity and closure. Options A and B concern the Cartesian approximation's validity (domain much shorter than Earth's radius; ~1000 km acceptable), which is consistent with the verified Cartesian momentum equations 3.2–3.4. Option D correctly notes that 3.2–3.4 involve p and ρ in addition to u, v, w, and that mass conservation (3.1) gives an equation for ρ but one more equation (e.g., an equation of state) is needed for closure; option C is correctly identified as false. All used equations are kernel-verified, expressions match, and no material precondition is missing.

### qb1::base1::mc — pass_with_gaps (multiChoice, 3.3) — coverage: full

- used verified equations: 3.6, 3.7
- semantic gap **semantic_unverified_derivation**: The fluid description is not complete until a relation between density and pressure (an equation of state) is provided, so option D is false. (3.6, 3.7; changes_requested)
- semantic gap **semantic_unverified_derivation**: Air is compressible while water is treated as incompressible, so the two cannot share the same equation of state (option C false). (3.6, 3.7; changes_requested)
- audit reason: The item is a qualitative multiple-choice question about the role of the equation of state. Its keyed options A and B are correct: an EOS relates density and pressure, and ρ = constant is the degenerate (incompressible) case of the verified linearized EOS (3.6) for pure water at ordinary conditions. The rejected options C and D are correctly classified, since air follows the verified compressible ideal-gas form (3.7) and the system is not closed without an EOS. All Lean-required hypotheses for 3.6 and 3.7 are either pure encoding caveats (totalized division, unshown reducible predicate, universal quantification) or positivity/approximation conditions that the item never relies on, so no material precondition is missing.

### qb1::base2::trap — pass_with_gaps (counterexample, 3.3) — coverage: full

- used verified equations: 3.6
- semantic gap **semantic_unverified_derivation**: In ρ = ρ0[1 − α(T − T0) + β(S − S0)], α is the thermal expansion coefficient and β the saline contraction coefficient; warmer water is lighter and saltier water is denser. (3.6; changes_requested)
- audit reason: The item is a deliberately false trap statement about the linear seawater equation of state (3.6). The reference answer's corrected expression matches the kernel-verified Lean formula exactly, and its identification of α as thermal expansion, β as saline contraction, warmer water lighter, and saltier water denser is correct. The item's assumptions state pressure independence and linearity about the reference state. The remaining source_unclear_hypotheses for (3.6) are pure Lean encoding caveats (universal quantification, exact equality, definitional wrapper, no pressure/dimension encoding) and do not affect the scientific truth of the trap correction.

### qb1::base2::tf — pass_with_gaps (trueFalse, 3.3) — coverage: full

- used verified equations: 3.6
- semantic gap **semantic_unverified_derivation**: With α > 0, the term −α(T − T0) means that at fixed salinity an increase in T decreases ρ (warmer water is lighter). (3.6; changes_requested)
- audit reason: The item's statement reproduces the kernel-verified linear seawater equation of state (3.6) exactly, and the public statement itself supplies the two physical preconditions the key relies on: pressure-independence of density and α > 0 (with β > 0 in the assumptions). The sign consequence — at fixed salinity, increasing T lowers ρ — follows directly from the −α(T − T0) term with α > 0, so the keyed answer 'true' is correct. The remaining Lean-required hypotheses for (3.6) are purely encoding/definitional caveats (universal real quantification, rfl definitional wrap, no pressure/validity encoding) and do not affect the truth of the claim. No material defect found; the derivation is not kernel-verified as a derivation (semantic review changes_requested), which is a gap note only.

### qb1::base2::mc — pass_with_gaps (multiChoice, 3.3) — coverage: full

- used verified equations: 3.6, 3.7
- semantic gap **semantic_unverified_derivation**: With α > 0, the term −α(T − T0) makes warmer water lighter at fixed salinity; with β > 0, the term +β(S − S0) makes saltier water denser at fixed temperature. (3.6; changes_requested)
- audit reason: The item uses verified equation 3.6 (linear seawater equation of state) and quotes verified 3.7 only as a false distractor. The stem states α>0, β>0, ρ0≠0 and the incompressible (pressure-independent density) interpretation, so the keyed options A and B are literally correct and C and D are correctly classified as false. The only Lean-required hypotheses not in the public stem belong to equation 3.7, which the item does not use for any claim, and the remaining 3.6 entries are pure encoding caveats. No material defect found.

### c24::qb1::base3 — pass_with_gaps (qa, 3.3) — coverage: full

- used verified equations: 3.7
- audit gap **public_evidence_invalid**: 3.7 hk_7a85dac6a30b For the dry-air specialization quoted in the source, fix `R = 287 m^2/(s^2 K)` in the appropriate dimensional unit system and restrict to ordinary temperatures and pressures.
- audit gap **public_evidence_invalid**: 3.7 hk_907bb1e15101 Keep explicit that dry-air ideal-gas behavior is an approximation valid only in the stated physical regime, not an exact universal relation.
- audit reason: The item uses verified equation (3.7) ρ = p/(RT), and the reference answer's expression matches the kernel-verified raw LaTeX exactly. The public answer states the dry-air approximation, R = 287 m²/(s² K) at ordinary temperatures and pressures, and that T is absolute temperature (Celsius + 273.15), covering the substantive physical preconditions. The only unstated items are the positivity/nonzero-denominator conditions R>0, T>0, which are implicit in the stated physical regime and do not change the key or truth of the item; the remaining Lean caveat is a pure totalized-division encoding artifact. No material defect found.

### qb1::base3::trap — pass_with_gaps (counterexample, 3.3) — coverage: full

- used verified equations: 3.7
- semantic gap **semantic_unverified_derivation**: The ideal-gas relation ρ = p/(RT) requires T to be absolute temperature (Celsius + 273.15), not Celsius; using Celsius directly gives a wrong density. (3.7; changes_requested)
- audit reason: The item is a deliberate trap: the displayed statement wrongly says T is in degrees Celsius, and the reference answer correctly identifies this as false and gives the corrected relation ρ = p/(RT) with T the absolute temperature (Celsius + 273.15), which matches verified equation 3.7. The trap statement's divergence from Lean is intentional and correctly classified, so no wrong_expression defect arises. The Lean-required hypotheses for 3.7 (R>0, T>0, dry-air approximation, R = 287) are either stated in the public stem or are non-material for this qualitative trap; the totalized-division caveat is a pure Lean encoding artifact. No material missing precondition, overclaim, or key inconsistency was found.

### qb1::base3::mc — pass_with_gaps (multiChoice, 3.3) — coverage: full

- used verified equations: 3.7
- audit gap **public_evidence_invalid**: 3.7 hk_7a85dac6a30b For the dry-air specialization quoted in the source, fix `R = 287 m^2/(s^2 K)` in the appropriate dimensional unit system and restrict to ordinary temperatures and pressures.
- audit reason: The item's only mathematical content is the dry-air ideal-gas equation of state, which is kernel-verified as equation 3.7 (ρ = p/(RT)); option A matches it exactly. Option B's value R = 287 m²/(s² K) at ordinary temperatures and pressures and the rationale's statement that T is absolute temperature (Celsius + 273.15) are consistent with the verified record's semantic-review conditions. Options C and D are correctly classified as false, and the stem's 'treated approximately as an ideal gas' plus 'at ordinary temperatures and pressures' supply the approximation/regime caveats. The only unstated items are the positivity of R and T, which are implicit in the stated physical regime and cannot change the key, so no material defect exists.

### c24::qb2::base1 — pass_with_gaps (qa, 3.3) — coverage: full

- used verified equations: 3.8, 3.9
- semantic gap **semantic_unverified_derivation**: When q→0 the factor 1+0.608q tends to 1 and the moist relation reduces to the dry-air form ρ=p/(RT). (3.8, 3.7; changes_requested)
- audit reason: The item uses verified equations 3.8 and 3.9; both the moist-air density relation ρ=p/[RT(1+0.608q)] and the specific-humidity definition q=m_v/(m_d+m_v) match the kernel-verified Lean formulas exactly. The only unstated conditions are standard physical-domain/denominator caveats (R,T>0, m_d+m_v>0) that do not affect the truth or uniqueness of the answer, and the remaining source_unclear_hypotheses are Lean encoding caveats. The q→0 reduction to the dry-air form is a correct immediate consequence of 3.8, though not a kernel-verified derivation (semantic review changes_requested), which is a gap rather than a defect.

### qb2::base1::trap — pass_with_gaps (counterexample, 3.3) — coverage: full

- used verified equations: 3.8, 3.9
- semantic gap **semantic_unverified_derivation**: The density relation rho = p/[RT(1+0.608q)] is correct, but the definition of q as water-vapor mass divided by dry-air mass alone is wrong; the correct definition is q = m_v/(m_d+m_v). (3.8, 3.9; changes_requested)
- audit reason: This is a deliberately false trap item: the displayed statement intentionally misdefines specific humidity as water-vapor mass over dry-air mass alone. The reference answer correctly identifies the density relation (3.8) as right and corrects q to m_v/(m_d+m_v), which matches verified equation (3.9). No material missing precondition or overclaim is present; the only Lean caveats are totalized-division/auditability proof-structure notes that do not affect the item's truth or key.

### qb2::base1::tf — pass_with_gaps (trueFalse, 3.3) — coverage: full

- used verified equations: 3.7, 3.8
- audit gap **public_evidence_invalid**: 3.7 hk_8718cd8ad428 For physical use, require `R > 0` and absolute temperature `T > 0` (and positive pressure/density for an actual atmospheric state).
- audit gap **public_evidence_invalid**: 3.7 hk_907bb1e15101 Keep explicit that dry-air ideal-gas behavior is an approximation valid only in the stated physical regime, not an exact universal relation.
- semantic gap **semantic_unverified_derivation**: As q->0, rho = p/[RT(1+0.608q)] reduces to rho = p/(RT), the dry-air ideal-gas relation. (3.8, 3.7; changes_requested)
- audit reason: The statement uses verified equations (3.8) and (3.7), and both displayed expressions match the Lean raw_latex exactly. The limit q->0 of the moist relation is an elementary algebraic consequence of the verified formulas, and the item's assumptions (ideal gas, absolute temperature, dimensionless correction factor) are stated in the public assumptions. The only gap is that the derivation is not kernel-certified as a derivation (semantic review changes_requested), which is a non-material evidence gap rather than a defect.

### qb2::base1::mc — pass_with_gaps (multiChoice, 3.3) — coverage: full

- used verified equations: 3.8, 3.9
- semantic gap **semantic_unverified_derivation**: The factor 1+0.608q is dimensionless and tends to 1 as q→0, so the moist relation reduces to ρ=p/(RT) when q→0. (3.8; changes_requested)
- audit reason: The item uses verified equations 3.8 (moist-air density) and 3.9 (specific humidity). Option A matches 3.8 exactly, option C matches 3.9 exactly, and option D's q→0 limit is a direct substitution into 3.8 recovering the dry-air relation. Option B is correctly identified as the false distractor (dividing by dry-air mass alone). The missing explicit positivity/denominator conditions (R>0, T>0, m_d+m_v>0) are standard physical-domain caveats that do not change the truth of any keyed option or the definitional content, so they are non-material.

### c24::qb2::base2 — pass_with_gaps (qa, 3.3) — coverage: full

- used verified equations: 3.8, 3.9
- semantic gap **semantic_unverified_derivation**: Adding the moist-air equation of state supplies a relation for density but introduces new variables T and q, so the number of unknowns increases along with the number of equations and the system remains unclosed; additional equations are required to determine T and q (or S for seawater). (3.8, 3.9; changes_requested)
- audit reason: The item is a qualitative closure-counting question that uses the verified moist-air equation of state (3.8) and the specific-humidity definition (3.9); the displayed formula rho = p/[RT(1+0.608q)] matches the kernel-verified raw LaTeX exactly. The claim that adding the EOS introduces T and q (or S) and therefore leaves the system unclosed is a counting argument that does not depend on any of the Lean side conditions (positivity of R, T, p, rho; nonzero denominators), so those hypotheses are non-applicable rather than material omissions. No derivation is overclaimed as Lean-proved; the closure argument is source-supported only, which is a tracked gap, not a defect.

### qb2::base2::trap — pass_with_gaps (counterexample, 3.3) — coverage: full

- used verified equations: 3.8, 3.9
- semantic gap **semantic_unverified_derivation**: Adding the moist-air equation of state rho = p/[RT(1+0.608q)] does not complete the governing equations because it introduces new unknowns T and q (or T and S for seawater), so the system remains underdetermined. (3.8, 3.9; changes_requested)
- audit reason: The item is a trap/counterexample whose displayed statement quotes verified equation 3.8 exactly; the reference answer correctly explains that the equation of state introduces new variables T and q (or T and S for seawater) and therefore does not close the system. The qualitative non-closure argument does not depend on the physical-domain positivity or division caveats attached to 3.8/3.9, so those are non-material here. No expression mismatch, missing material precondition, or overclaim was found; the derivation is source-supported but not kernel-verified, which is a coverage gap rather than a defect.

### qb2::base2::tf — pass_with_gaps (trueFalse, 3.3) — coverage: full

- used verified equations: 3.8, 3.9
- semantic gap **semantic_unverified_derivation**: Adding the moist-air equation of state ρ = p/[RT(1+0.608q)] introduces the new variables T and q, so the governing equations remain unclosed and additional equations are required. (3.8, 3.9; changes_requested)
- audit reason: The item's moist-air equation of state matches the kernel-verified Lean formula (3.8) exactly, and its use of q as specific humidity is consistent with (3.9). The keyed answer (true) rests on a simple, correct variable-counting argument: the EOS adds one equation but introduces two new unknowns T and q, so the system remains unclosed. The Lean records are definitional with semantic_status=changes_requested, so no kernel-verified derivation of the closure claim exists, but the claim is elementary and does not overclaim Lean proof. The listed source_unclear_hypotheses are physical-domain/encoding caveats that do not affect the truth of the variable-counting statement, so they are marked applicable:false and non-material.

### qb2::base2::sc — pass_with_gaps (singleChoice, 3.3) — coverage: full

- used verified equations: 3.8, 3.9
- semantic gap **semantic_unverified_derivation**: Adding the moist-air equation of state ρ = p/[RT(1+0.608q)] to the governing equations does not close the system, because it introduces the new variables T and q, so additional equations are required. (3.8, 3.9; changes_requested)
- audit reason: The item's equation of state matches verified equation (3.8) exactly, and q is the verified specific-humidity variable of (3.9). The keyed option C is the only correct one: the EOS relates ρ to p but introduces T and q, so the system remains unclosed; A and B wrongly claim closure and D wrongly claims pressure is eliminated. The Lean records are definitional and carry only encoding/domain caveats that do not affect this qualitative closure-counting claim, so no material precondition is missing.

### qb2::base2::mc — pass_with_gaps (multiChoice, 3.3) — coverage: full

- used verified equations: 3.8
- semantic gap **semantic_unverified_derivation**: Adding the moist-air equation of state introduces T and q as new variables, so the system remains unclosed and additional equations are required (A, B, D true; C false). (3.8; changes_requested)
- audit reason: The item is a qualitative multi-choice question whose only mathematical content is the moist-air equation of state, which matches kernel-verified equation 3.8 exactly. The key (A, B, D) is correct: the equation contains T and q as new variables, and adding one equation while introducing two new unknowns leaves the system unclosed, so C is false. The missing positivity/denominator conditions (R>0, T>0, 1+0.608q≠0) are not material here because the item makes no quantitative or domain-sensitive claim that could flip under an allowed state; the closure-counting argument holds regardless. No overclaim of a Lean-proved derivation is made.

### c25::qb1::base — pass_with_gaps (qa, 3.4) — coverage: full

- used verified equations: 3.10, 011
- semantic gap **semantic_unverified_derivation**: Fourier's law gives the diffusive heat-gain rate Q = (k_T/ρ)∇²T (3.10, 011; passed)
- audit reason: The item's core mathematical content uses verified equations 3.10 (de/dt = Q − W) and 011 (e = C_v T), both matching the Lean raw_latex exactly. The public stem states the per-unit-mass, material-derivative, and constant-C_v context, and the reference answer's Fourier-law expression Q = (k_T/ρ)∇²T is a standard consequence not contradicted by any verified record. No material missing precondition, wrong expression, or overclaim was found; the only gap is that the Fourier-law term itself is not kernel-verified, which is a coverage note rather than a defect.

### c25::qb1::trap — pass_with_gaps (counterexample, 3.4) — coverage: full

- used verified equations: 3.10, 3.11
- audit gap **public_evidence_invalid**: 3.11 hk_edbdf881cfa5 A nonzero-density condition such as rho ≠ 0, or physically 0 < rho, is needed to keep the source divisions well-defined.
- semantic gap **semantic_unverified_derivation**: From Fourier's law the diffusive heat-gain rate per unit mass is Q = (k_T/ρ)∇²T, so Q is proportional to k_T and ∇²T but inversely proportional to ρ; the claim that Q is proportional to ρ is false. (3.11; changes_requested)
- audit reason: The item is an intentional trap: it states Q ∝ ρ, and the reference answer correctly identifies this as false, giving the corrected expression Q = (k_T/ρ)∇²T, which matches the diffusive term in kernel-verified Eq. (3.11) and the balance Eq. (3.10). The public assumptions state ρ > 0, covering the nonzero-density condition needed for the division. The remaining source_unclear_hypotheses for Eq. (3.11) are Lean encoding caveats (field smoothness, specific-volume relation) not used by this item. No material defect found.

### c25::qb1::sc — pass_with_gaps (singleChoice, 3.4) — coverage: full

- used verified equations: 3.10, 3.11
- semantic gap **semantic_unverified_derivation**: Fourier-law thermal diffusion gives the heat-gain rate per unit mass Q = (k_T/ρ)∇²T. (3.10, 3.11; changes_requested)
- suggested fix: Optionally state explicitly that ρ > 0 (or ρ ≠ 0) in the public stem.
- audit reason: The item uses the verified energy balance (3.10) and the verified diffusive term in (3.11). The keyed expression Q = (k_T/ρ)∇²T matches the verified coefficient, and the distractors are correctly classified. The missing explicit ρ>0 condition is a minor domain caveat because the item is a coefficient-selection question and the physical density is already introduced; no material defect or overclaim is present.

### c25::qb1::mc — pass_with_gaps (multiChoice, 3.4) — coverage: full

- used verified equations: 011, 3.10, 3.11
- semantic gap **semantic_unverified_derivation**: Fourier's law with thermal conductivity k_T and density ρ gives the diffusive heat-gain rate Q = (k_T/ρ)∇²T, so Q is inversely proportional to ρ. (3.11; changes_requested)
- audit reason: The item uses verified Eqs. (011), (3.10) and (3.11): e = C_v T, de/dt = Q − W, and the diffusive term (k_T/ρ)∇²T all match the Lean raw_latex exactly. Option A, B and D are literally correct under the stem, and C is correctly rejected because ρ appears in the denominator. The only Lean-required hypothesis not in the public stem is ρ ≠ 0, which is a standard physical-domain condition for a fluid density and does not change the truth, uniqueness or key of any option; the remaining source-unclear entries are Lean encoding caveats or belong to unused forms of (3.11).

### c25::qb2::base1 — pass_with_gaps (qa, 3.4) — coverage: full

- used verified equations: 011, 3.10, 3.11
- semantic gap **semantic_unverified_derivation**: Pressure work per unit mass and time is W = p d𝔳/dt; substituting d𝔳/dt = −(1/ρ²)dρ/dt and Q = (k_T/ρ)∇²T into C_v dT/dt = Q − W yields C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²)dρ/dt. (011, 3.10, 3.11; changes_requested)
- audit reason: The item uses verified equations 011, 3.10, and 3.11. Its final expression C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²)dρ/dt matches the second form of verified equation 3.11, and the public stem explicitly states ρ ≠ 0, the specific-volume derivative relation, and sufficient smoothness. The derivation is source-supported but not kernel-verified as a derivation because equation 3.11 has semantic review status changes_requested; this is an evidence gap, not a material defect in the item as written.

### qb2::base1::trap — pass_with_gaps (counterexample, 3.4) — coverage: full

- used verified equations: 3.10, 3.11, 011
- semantic gap **semantic_unverified_derivation**: Substituting W = p d𝔳/dt with d𝔳/dt = −(1/ρ²) dρ/dt into C_v dT/dt = Q − W gives C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²) dρ/dt (plus sign, not minus). (3.10, 3.11, 011; changes_requested)
- audit reason: This is an intentional trap item: the displayed minus sign is deliberately false, and the reference answer's corrected plus sign matches the kernel-verified second line of equation 3.11 exactly. The public stem states ρ≠0, smoothness for the derivatives and Laplacian, and the relation d𝔳/dt = −(1/ρ²) dρ/dt, covering all three source-unclear hypotheses for 3.11. The sign algebra (W = −(p/ρ²) dρ/dt, so Q − W = Q + (p/ρ²) dρ/dt) is correct and the error explanation is right. The only gap is that Lean does not formally derive the substitution (semantic review changes_requested), which is a coverage note, not a defect in the item.

### qb2::base1::tf — pass_with_gaps (trueFalse, 3.4) — coverage: full

- used verified equations: 3.10, 3.11, 011
- semantic gap **semantic_unverified_derivation**: W = p d𝔳/dt, and with d𝔳/dt = −(1/ρ²) dρ/dt, substituting into C_v dT/dt = Q − W with Q = (k_T/ρ)∇²T gives C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²) dρ/dt. (3.10, 3.11, 011; changes_requested)
- audit reason: The T/F statement asserts the second line of verified equation (3.11), C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²) dρ/dt, which matches the kernel-verified raw_latex exactly, and the intermediate steps (e = C_v T from (011), de/dt = Q − W from (3.10), W = p d𝔳/dt, d𝔳/dt = −(1/ρ²) dρ/dt) are all correct. The public statement explicitly supplies the three source-unclear hypotheses for (3.11): ρ ≠ 0, sufficient smoothness for the derivatives and Laplacian, and 𝔳 = 1/ρ. The derivation is not kernel-verified (semantic review changes_requested, definitional record), but the item's rationale is mathematically sound and does not overclaim Lean proof, so this is a pass with a derivation-evidence gap only.

### qb2::base1::sc — pass_with_gaps (singleChoice, 3.4) — coverage: full

- used verified equations: 011, 3.10, 3.11
- semantic gap **semantic_unverified_derivation**: With 𝔳 = 1/ρ, d𝔳/dt = −(1/ρ²) dρ/dt, so W = p d𝔳/dt = −(p/ρ²) dρ/dt and Q − W = (k_T/ρ)∇²T + (p/ρ²) dρ/dt, giving option B. (011, 3.10, 3.11; changes_requested)
- audit reason: The item uses verified Eqs. (011), (3.10) and (3.11). Substituting e = C_v T into de/dt = Q − W and using 𝔳 = 1/ρ gives C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²) dρ/dt, exactly the second form of verified Eq. (3.11) and exactly option B; the distractors A, C, D have the wrong sign or omit the 1/ρ² factor. The only Lean-required caveat is ρ ≠ 0 for the divisions, which is implicit in the physical density/specific-volume setup and does not affect the sign/factor discrimination among options. The derivation is not kernel-verified as a derivation (semantic review changes_requested), which is a gap, not a defect.

### qb2::base1::mc — pass_with_gaps (multiChoice, 3.4) — coverage: full

- used verified equations: 3.10, 3.11, 011
- semantic gap **semantic_unverified_derivation**: Substituting W = p d𝔳/dt into C_v dT/dt = Q − W gives C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²) dρ/dt (option C). (3.10, 3.11, 011; changes_requested)
- audit reason: The item uses verified equations 3.10, 3.11 and 011. Option A (W = p d𝔳/dt) and option C (C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²) dρ/dt) match the verified expressions exactly, and the rationale correctly rejects B (sign error: d𝔳/dt = −ρ⁻² dρ/dt) and D (dimensions m²/s³, not K/s). The only Lean-required hypothesis not in the public stem is ρ ≠ 0, which is implicit in the stem's own definition 𝔳 = 1/ρ and does not affect the truth of any option; the remaining source-unclear entries are Lean encoding caveats. No material defect found.

### c25::qb2::base2 — pass_with_gaps (qa, 3.4) — coverage: full

- used verified equations: 3.11, 3.12, 3.13, 3.14, 3.15
- semantic gap **semantic_unverified_derivation**: Continuity dρ/dt = −ρ∇·u substituted into 3.11 and multiplied by ρ yields 3.12. (3.11, 3.12; changes_requested)
- semantic gap **semantic_unverified_derivation**: For water (nearly incompressible) the divergence term is negligible. (3.12; passed)
- semantic gap **semantic_unverified_derivation**: With θ = T(ρ₀/ρ)^{R/C_v}, the material derivative gives C_v dθ/dt = (θ/T)(C_v dT/dt − (p/ρ²) dρ/dt), and substituting 3.11 yields ρ C_v dθ/dt = k_T(θ/T)∇²T. (3.11, 3.13, 3.14; blocked)
- semantic gap **semantic_unverified_derivation**: When k_T is negligible, dθ/dt = 0. (3.14, 3.15; blocked)
- suggested fix: Optionally state in the public stem that ρ > 0, T > 0, C_v > 0, and that fields are smooth, to align with the Lean side conditions; no change to the mathematics is required.
- audit reason: The item uses verified equations 3.11–3.15, and every displayed expression (divergence form 3.12, potential temperature 3.13, the 3.14 lines, and dθ/dt = 0) matches the kernel-verified raw LaTeX exactly. The derivation steps (continuity substitution, potential-temperature manipulation using p = ρRT, and the adiabatic limit) are algebraically correct and supported by the textbook derivation summaries, though Lean records them as definitional predicates rather than proved derivations (3.11/3.13/3.14/3.15 have changes_requested/blocked semantic reviews). The missing domain conditions (ρ ≠ 0, T > 0, C_v > 0, smoothness) are standard physical background for this textbook derivation and do not change the truth, uniqueness, or key of the item, so they are recorded as non-material. No material defect found; the derivation is not claimed to be Lean-proved.

### qb2::base2::trap — pass_with_gaps (counterexample, 3.4) — coverage: full

- used verified equations: 3.11, 3.12, 3.13, 3.14, 3.15
- semantic gap **semantic_unverified_derivation**: Taking the material derivative of θ = T(ρ₀/ρ)^{R/C_v} and using the temperature equation (3.11) eliminates the density/divergence term, giving ρ C_v dθ/dt = k_T(θ/T)∇²T. (3.11, 3.13, 3.14; blocked)
- semantic gap **semantic_unverified_derivation**: When k_T is negligible, dθ/dt = 0, so potential temperature is conserved along fluid parcels. (3.14, 3.15; blocked)
- semantic gap **semantic_unverified_derivation**: The actual temperature T is not conserved when k_T is negligible: it obeys ρ C_v dT/dt + p∇·u = 0, so dT/dt = −(p/(ρ C_v))∇·u, generally nonzero. (3.12; passed)
- audit reason: The trap item's corrected claim is exactly the verified content: (3.13) defines θ, (3.14) gives ρC_v dθ/dt = k_T(θ/T)∇²T, (3.15) gives dθ/dt = 0 in the adiabatic limit, and (3.12) shows T still obeys ρC_v dT/dt + p∇·u = k_T∇²T, so T is not conserved when k_T is negligible. All expressions match the kernel-verified Lean formulas, and the reference answer correctly identifies the false final claim (conservation of T) while keeping the true part (conservation of θ). The Lean-required domain conditions (ρ≠0, T>0, C_v≠0) are not stated publicly, but they are standard physical domain restrictions that do not change the truth, uniqueness, or key of this qualitative counterexample, so they are non-material. The derivation is not kernel-proved (semantic reviews of 3.11/3.13/3.14 are changes_requested/blocked), which is an evidence gap rather than a defect in the item.

### qb2::base2::tf — pass_with_gaps (trueFalse, 3.4) — coverage: full

- used verified equations: 3.13, 3.14, 3.15, 3.12
- semantic gap **semantic_unverified_derivation**: Taking the material derivative of θ and using the temperature equation cancels the density-derivative (divergence) term, leaving ρ C_v dθ/dt = k_T(θ/T)∇²T. (3.13, 3.14, 3.12; blocked)
- semantic gap **semantic_unverified_derivation**: When k_T is negligible, dθ/dt = 0, while T still obeys ρ C_v dT/dt + p∇·u = k_T∇²T and thus changes through the divergence term. (3.15, 3.12; changes_requested)
- audit reason: The item is a qualitative true/false restatement of the textbook potential-temperature results: the quoted θ definition matches verified (3.13), the reduced equation ρC_v dθ/dt = k_T(θ/T)∇²T matches the third line of verified (3.14), the adiabatic limit dθ/dt = 0 matches verified (3.15), and the temperature equation with the divergence term matches verified (3.12). All expressions match Lean exactly, and the key (true) and rationale are consistent with the verified statements. The Lean semantic reviews of (3.13)–(3.15) are changes_requested/blocked, but the listed caveats are domain/positivity and proof-structure items that do not alter the truth of this qualitative statement, so the derivation is source-supported but not kernel-proved (a gap, not a defect). No material missing precondition or overclaim was found.

### qb2::base2::sc — pass_with_gaps (singleChoice, 3.4) — coverage: full

- used verified equations: 3.12, 3.13, 3.14
- audit gap **public_evidence_invalid**: 3.14 hk_bbd40f517813 The model/thermodynamic relations used to move between the first and second lines, and the heat-transfer premise used to obtain the third line.
- semantic gap **semantic_unverified_derivation**: Taking the material derivative of θ and using the temperature equation cancels the density-derivative term, leaving ρ C_v dθ/dt = k_T(θ/T)∇²T. (3.12, 3.13, 3.14; blocked)
- suggested fix: Optionally state in the public stem that ρ>0, T>0, C_v>0, and that the fields are smooth enough for the material derivatives and Laplacian to exist, to align with the Lean-required hypotheses.
- audit reason: The item uses verified equations 3.12, 3.13, and 3.14; the stem's temperature equation and potential-temperature definition match the verified raw LaTeX, and the keyed option B is exactly the third line of verified 3.14. The rationale correctly classifies A (retains divergence term), C (omits θ/T), and D (retains divergence term with wrong sign). Missing domain/smoothness conditions (ρ≠0, T≠0, C_v≠0, differentiability) are not stated publicly, but they do not change the truth or uniqueness of the keyed option in the intended physical domain, so they are recorded as non-material. The derivation is source-supported but not kernel-verified as a derivation (3.14 semantic review blocked), which is an evidence gap rather than a defect in the item's claim.

### qb2::base2::mc — pass_with_gaps (multiChoice, 3.4) — coverage: full

- used verified equations: 3.12, 3.13, 3.14, 3.15
- semantic gap **semantic_unverified_derivation**: The potential-temperature transformation eliminates the divergence term, giving ρ C_v dθ/dt = k_T(θ/T)∇²T (option A). (3.12, 3.13, 3.14; blocked)
- semantic gap **semantic_unverified_derivation**: When k_T is negligible, dθ/dt = 0 (option B). (3.14, 3.15; blocked)
- semantic gap **semantic_unverified_derivation**: When k_T is negligible, T is not conserved because of the p∇·u term (option C false). (3.12; passed)
- audit reason: The item uses verified equations 3.12, 3.13, 3.14 and 3.15; all keyed expressions (A: ρC_v dθ/dt = k_T(θ/T)∇²T; B: dθ/dt = 0 when k_T negligible; D: incompressible water neglects p∇·u) match the kernel-verified formulas, and C is correctly identified as false. The missing domain/positivity conditions (ρ≠0, T>0, C_v>0, differentiability) are Lean-encoding caveats that do not change the truth of any option in the physical regime assumed by the stem. No material defect found; derivation-level Lean verification is not claimed (3.14 blocked, 3.15 changes_requested), which is a gap rather than a failure.

### c26::qb1::base1 — pass_with_gaps (qa, 3.5) — coverage: full

- used verified equations: 3.16, 3.6
- audit gap **required_hypothesis_unchecked**: 3.6 hk_be7dbefc1cdd Universal quantification over all real values of the eight quantities.
- audit gap **required_hypothesis_unchecked**: 3.6 hk_5237d3351721 Exact algebraic equality rather than an approximate or conditional model relation.
- audit gap **required_hypothesis_unchecked**: 3.6 hk_db7b2a5326dd Reliance on the unshown but definitionally reducible predicate `gfd03_eq6`, as evidenced by the `rfl` proof.
- audit gap **required_hypothesis_unchecked**: 3.6 hk_7b5bd5c18179 No encoding of pressure, validity region, dimensions, or an approximation error.
- audit reason: The item identifies salinity S as the remaining variable and states its budget as dS/dt = κ_S ∇²S, which matches the kernel-verified equation (3.16) exactly. The three source-unclear hypotheses for (3.16) are purely Lean encoding caveats (real-valued scalars, Laplacian as an independent parameter, no field differentiability), so they are marked applicable:false and do not affect the scientific content. The qualitative explanation (salt conserved except for diffusive redistribution, κ_S analogous to k_T) is consistent with the verified statement and the item's assumptions. No material defect found.

### qb1::base1::trap — pass_with_gaps (counterexample, 3.5) — coverage: full

- used verified equations: 3.16
- semantic gap **semantic_unverified_derivation**: The equation dS/dt = κ_S ∇²S does not state exact conservation with no diffusive redistribution; it states conservation except for redistribution by diffusion, with κ_S the salt diffusion coefficient. (3.16; changes_requested)
- audit reason: This is a deliberately false trap item: the displayed equation dS/dt = κ_S ∇²S matches verified equation 3.16 exactly, and the reference answer correctly identifies the flaw as the verbal claim of exact conservation with no diffusive redistribution, since the RHS is a nonzero diffusion term. The three source_unclear_hypotheses for 3.16 are purely Lean encoding caveats (real-valued scalars, Laplacian as a scalar parameter, no field/differentiability representation) and do not affect the truth or key of this qualitative item, so they are marked applicable:false. No material missing precondition, wrong expression, or overclaim is present.

### qb1::base2::mc — pass_with_gaps (multiChoice, 3.5) — coverage: full

- used verified equations: 3.17
- semantic gap **semantic_unverified_derivation**: A is correct because the equation describes diffusive redistribution of specific humidity by contact with neighboring parcels of different moisture content; B is correct because κ_q is the analogue of κ_T and κ_S; C is false because evaporation/condensation are not included; D is false because diffusion does not require uniform humidity. (3.17; passed)
- audit reason: The item's stem states the moisture budget dq/dt = κ_q ∇²q, which matches kernel-verified equation 3.17 (semantic review passed) exactly. The keyed options A and B are qualitative statements consistent with the verified equation and the source's description of κ_q as analogous to κ_T and κ_S; C and D are correctly classified as false (the simplified equation omits evaporation/condensation and does not force uniform humidity). No material missing precondition, wrong expression, or overclaim was found; the only Lean caveat (∇²q as scalar parameter) is a proof-structure artifact, not a scientific condition.

### c26::qb2::base1 — pass_with_gaps (qa, 3.5) — coverage: full

- used verified equations: 3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.17
- audit gap **public_evidence_invalid**: 3.1 hk_28f57a9c1f89 质量守恒作为第一性原理直接采用 (mass conservation adopted directly as a first principle, §3.1)
- semantic gap **semantic_unverified_derivation**: Seven variables and seven equations (continuity, three momentum, state, energy, humidity) form a closed set. (3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.17; changes_requested)
- audit reason: The item lists the seven variables and seven equations, all of which are kernel-verified (3.1, 3.2–3.4, 3.7, 3.12, 3.17). The ideal-gas relation is stated in the equivalent form p=ρRT, and all Lean-required hypotheses for 3.7 (R>0, T>0, p,ρ>0, RT≠0, dry-air R value, approximation regime) are explicitly stated in the public stem. The closure claim is a simple variable/equation count supported by the source; Lean does not prove closure, but the item does not overclaim a Lean derivation. No material defects found.

### qb2::base1::trap — pass_with_gaps (counterexample, 3.5) — coverage: full

- used verified equations: 3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.16, 3.17
- semantic gap **semantic_unverified_derivation**: For air the seventh variable is specific humidity q, so the closing equation must be the humidity equation (3.17), not the salt equation (3.16), which applies to salinity S in seawater. (3.16, 3.17; changes_requested)
- semantic gap **semantic_unverified_derivation**: With the humidity equation (3.17) in place, the seven variables (u,v,w,p,ρ,T,q) are matched by seven equations and the set is closed. (3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.17; changes_requested)
- audit reason: This is a deliberately false trap item: the displayed statement wrongly closes the air system with the salt equation (3.16). The reference answer correctly identifies 3.16 as the salinity equation (dS/dt = κ_S∇²S) and 3.17 as the moisture equation (dq/dt = κ_q∇²q), and the corrected seven-equation set (3.1, 3.2–3.4, 3.7, 3.12, 3.17) matches the kernel-verified Lean records. No expression mismatch, no key ambiguity, and no material missing precondition: the item's claim is purely about which equation closes the system, not about evaluating ρ = p/(RT) or the diffusion operators, so the Lean encoding caveats (scalar Laplacian parameters, totalized division, real-valuedness) are non-material. The closure count is a source-level statement not proved in Lean, which is a tracked evidence gap rather than a defect.

### qb2::base1::tf — pass_with_gaps (trueFalse, 3.5) — coverage: full

- used verified equations: 3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.17
- semantic gap **semantic_unverified_derivation**: The seven variables (u,v,w,p,ρ,T,q) are governed by seven equations: continuity (3.1), three momentum equations (3.2)–(3.4), equation of state (3.7), energy equation (3.12), and humidity equation (3.17), giving a seven-equation closure for air or any ideal gas. (3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.17; changes_requested)
- suggested fix: Optionally add to the statement that the ideal-gas equation of state is used in its physical regime (R>0, T>0, RT≠0) and that mass conservation is adopted as a first principle, to align the public text with the Lean hypotheses.
- audit reason: The T/F item is a definitional closure-counting statement naming exactly the seven verified equations (3.1, 3.2–3.4, 3.7, 3.12, 3.17); no formula is misstated and the key 'true' is consistent with the verified Lean records. The Lean-required hypotheses for (3.1) and (3.7) (mass conservation as first principle; R>0, T>0, R*T≠0, ideal-gas regime) are not stated in the public stem, but they are not material here because the item asserts only the equation inventory/closure count, not a physical evaluation of ρ = p/(RT) or a derivation using those domain restrictions. The closure claim is not kernel-verified as a derivation (semantic_status changes_requested on 3.1 and 3.7), which is a semantic-evidence gap rather than a defect in the item as written.

### qb2::base1::sc — pass_with_gaps (singleChoice, 3.5) — coverage: full

- used verified equations: 3.17, 3.16, 3.6
- semantic gap **semantic_unverified_derivation**: The seventh air variable q is governed by the humidity equation (3.17), while 3.16 is the salt equation and 3.6 is the seawater equation of state. (3.17, 3.16, 3.6; changes_requested)
- audit reason: The item is a qualitative closure question whose key (B, humidity equation 3.17) is consistent with the kernel-verified records: 3.17 is dq/dt = κ_q∇²q governing q, 3.16 is the salinity diffusion equation, and 3.6 is the linear seawater equation of state involving S. No formula is restated in a conflicting way, and the rationale correctly classifies each option. The remaining source_unclear_hypotheses are Lean encoding caveats not used by the item, so they are marked applicable:false and non-material.

### c26::qb2::base2 — pass_with_gaps (qa, 3.5) — coverage: full

- used verified equations: 3.6, 3.16
- semantic gap **semantic_unverified_derivation**: The seven seawater variables are governed by seven equations, so the set is closed. (3.6, 3.16; changes_requested)
- audit reason: The item uses the verified equation of state (3.6) and salinity equation (3.16) only by citation, with no conflicting expression. Its seven-variable, seven-equation closure statement is qualitative and does not rely on the formalization caveats listed for those equations. The Lean records do not prove the closure derivation, but the item does not overclaim a Lean proof or a stronger mathematical consequence.

### qb2::base2::trap — pass_with_gaps (counterexample, 3.5) — coverage: full

- used verified equations: 3.6, 3.7, 3.16
- semantic gap **semantic_unverified_derivation**: For seawater the seven variables (u,v,w,p,ρ,T,S) are governed by continuity, three momentum equations, the energy equation, the seawater equation of state (3.6), and the salt equation (3.16), giving seven equations and closure. (3.6, 3.16; changes_requested)
- audit reason: This is a deliberately false trap item: the displayed statement wrongly cites (3.7) as the seawater equation of state, and the reference answer correctly rejects it, identifying (3.6) as the seawater EOS and (3.7) as the air/ideal-gas EOS, with (3.16) as the salt equation. All three cited equations match the kernel-verified Lean records (3.6 linear seawater EOS, 3.7 ρ=p/(RT), 3.16 dS/dt=κ_S∇²S). The remaining Lean hypotheses are formalization/encoding caveats or conditions on equations not evaluated by the item, so no material missing precondition or overclaim arises. The closure derivation is not kernel-verified (semantic review changes_requested), which is a gap but not a defect in the item as written.

### qb2::base2::tf — pass_with_gaps (trueFalse, 3.5) — coverage: full

- used verified equations: 3.6, 3.16
- semantic gap **semantic_unverified_derivation**: The seven variables (u,v,w,p,ρ,T,S) are governed by continuity, three momentum equations, the energy equation, the equation of state (3.6), and the salt equation (3.16), giving seven equations for seven unknowns. (3.6, 3.16; changes_requested)
- audit reason: The item is a qualitative true/false closure statement citing verified equations (3.6) and (3.16) by number; neither expression is restated in a conflicting form, and the seven-variable/seven-equation count is consistent with the cited EOS and salt equation. The Lean-required hypotheses for (3.6) and (3.16) are formalization/encoding caveats (real-valued scalars, scalar Laplacian parameter, definitional predicate, no pressure/dimension encoding) that do not change the scientific truth or key of the closure claim, so they are marked applicable:false and non-material. The derivation is source-supported but not kernel-verified as a derivation (both equations have semantic_status=changes_requested), which is a gap rather than a defect. No material wrong expression, missing physical precondition, or overclaim was found.

### qb2::base2::sc — pass_with_gaps (singleChoice, 3.5) — coverage: full

- used verified equations: 3.16, 3.17, 3.7
- semantic gap **semantic_unverified_derivation**: The seventh seawater variable is salinity S, governed by the salt equation (3.16); (3.17) governs specific humidity in air and (3.7) is the air/ideal-gas state equation. (3.16, 3.17, 3.7; changes_requested)
- audit reason: The item is a qualitative closure question: it asks which equation governs the seventh seawater variable, and the keyed answer B (the salt equation 3.16) is consistent with the verified Lean records for 3.16 (dS/dt = κ_S ∇²S), 3.17 (dq/dt = κ_q ∇²q, moisture), and 3.7 (ρ = p/(RT), ideal gas). The rationale correctly classifies the distractors: (3.17) is the air-moisture equation, (3.7) is the air/ideal-gas state equation, and there are only three momentum equations. The source-unclear hypotheses attached to 3.16 and 3.7 are Lean encoding/domain caveats that the item does not rely on, so they are non-material. No expression mismatch, key ambiguity, or overclaim is present.

### c26::qb2::base3 — pass_with_gaps (qa, 3.5) — coverage: full

- used verified equations: 3.1, 3.2, 3.3, 3.4, 3.6, 3.7, 3.12, 3.16, 3.17
- audit gap **public_evidence_invalid**: 3.7 hk_907bb1e15101 Keep explicit that dry-air ideal-gas behavior is an approximation valid only in the stated physical regime, not an exact universal relation.
- semantic gap **semantic_unverified_derivation**: For air, the seven variables (u,v,w,p,ρ,T,q) are matched by seven equations: continuity (3.1), three momentum equations (3.2)–(3.4), equation of state (3.7), energy equation (3.12), and humidity equation (3.17). (3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.17; changes_requested)
- semantic gap **semantic_unverified_derivation**: For seawater, the seven variables (u,v,w,p,ρ,T,S) are matched by seven equations: continuity (3.1), three momentum equations (3.2)–(3.4), equation of state (3.6), energy equation (3.12), and salt equation (3.16). (3.1, 3.2, 3.3, 3.4, 3.6, 3.12, 3.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: In each case the number of equations equals the number of unknowns, so the set of governing equations is complete. (3.1, 3.2, 3.3, 3.4, 3.6, 3.7, 3.12, 3.16, 3.17; changes_requested)
- audit reason: The item is a qualitative closure/counting question that cites verified equations 3.1, 3.2–3.4, 3.6, 3.7, 3.12, 3.16, and 3.17 without restating or altering their formulas. The seven-variable/seven-equation counts for air and seawater are consistent with the cited verified equations. Several used equations have changes_requested semantic status and Lean does not prove the closure derivation, but the item does not overclaim a Lean proof or a stronger mathematical consequence. No material expression, precondition, or key defect was found.

### qb2::base3::trap — pass_with_gaps (counterexample, 3.5) — coverage: full

- used verified equations: 3.6, 3.7, 3.16
- semantic gap **semantic_unverified_derivation**: For seawater the seven variables (u,v,w,p,ρ,T,S) are governed by seven equations: continuity, three momentum equations, the energy equation, the equation of state (3.6), and the salt equation (3.16). (3.6, 3.16; changes_requested)
- audit reason: This is a deliberately false trap item: the displayed statement claims seawater has only six equations, while the reference answer correctly counts seven equations for seven variables using continuity, three momentum equations, energy, equation of state (3.6), and salt equation (3.16). The cited verified equations (3.6, 3.7, 3.16) are used only as equation-counting references, and their expressions are consistent with the verified Lean records. The Lean-required hypotheses are formalization/encoding caveats or physical-domain conditions not relied on by the counting claim, so they are not material here. No material wrong expression, missing premise, or overclaim was found.

### qb2::base3::tf — pass_with_gaps (trueFalse, 3.5) — coverage: full

- used verified equations: 3.6, 3.7, 3.16, 3.17
- semantic gap **semantic_unverified_derivation**: Including the humidity and salt equations gives seven variables and seven equations in both the air and seawater sets, so the governing set is complete. (3.6, 3.7, 3.16, 3.17; changes_requested)
- audit reason: The item uses the verified equations (3.6), (3.7), (3.16), and (3.17) only for a closure count: air has (u,v,w,p,ρ,T,q) with continuity, three momentum, state, energy, and humidity equations, while seawater has (u,v,w,p,ρ,T,S) with continuity, three momentum, energy, state, and salt equations. No displayed expression is altered, and the cited equations match the verified records. The Lean records are definitional and some have changes_requested semantic status, so the closure derivation is not kernel-verified, but the item does not overclaim a Lean proof and the bookkeeping statement is supported by the source. No material missing precondition affects the true/false key.

### qb2::base3::sc — pass_with_gaps (singleChoice, 3.5) — coverage: full

- used verified equations: 3.6, 3.7, 3.16, 3.17
- semantic gap **semantic_unverified_derivation**: Air has 7 variables (u,v,w,p,ρ,T,q) and 7 equations (continuity, 3 momentum, state (3.7), energy, humidity (3.17)); seawater has 7 variables (u,v,w,p,ρ,T,S) and 7 equations (continuity, 3 momentum, energy, state (3.6), salt (3.16)). (3.6, 3.7, 3.16, 3.17; changes_requested)
- audit reason: The item is a pure bookkeeping/closure question: it counts variables and equations for the air and seawater sets. All four equations it relies on (3.6, 3.7, 3.16, 3.17) are kernel-verified definitional records, and the item's expressions are just the equation names, so there is no expression mismatch. The keyed option B (7/7 for both sets) is consistent with the listed variables and equations, and the distractors are correctly classified as miscounts. The Lean-required hypotheses for these equations are formalization/domain caveats that the count does not depend on, so no material precondition is missing; the derivation is not claimed to be Lean-proved, which is a gap rather than a defect.

### qb2::base3::mc — pass_with_gaps (multiChoice, 3.5) — coverage: full

- used verified equations: 3.6, 3.7, 3.16, 3.17
- semantic gap **semantic_unverified_derivation**: Air set has seven variables (u,v,w,p,ρ,T,q) and seven equations (continuity, three momentum, state (3.7), energy, humidity (3.17)); seawater set has seven variables (u,v,w,p,ρ,T,S) and seven equations (continuity, three momentum, energy, state (3.6), salt (3.16)); air uses (3.7) not (3.6); seawater uses (3.16) not (3.17). (3.6, 3.7, 3.16, 3.17; changes_requested)
- audit reason: The item is a qualitative closure-counting question that cites verified equations (3.6), (3.7), (3.16), (3.17) by number; the cited formulas match the kernel-verified raw_latex, and the key (A, B) with rationale correctly classifies C and D as false (air uses (3.7), seawater uses (3.16)). The Lean-required hypotheses for these equations are either pure encoding caveats (real-valuedness, scalar Laplacian parameter, totalized division, unshown predicate) or physical-domain conditions (R>0, T>0, linearized-EOS validity) that the item never evaluates, so their absence from the public stem does not change the truth or uniqueness of the key. No material wrong expression, missing premise, or overclaim was found; the only gap is that the closure claim is not kernel-derived under a semantically reviewed formalization, which is a pass_with_gaps rather than a fail.

### c27::qb1::base — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.18, 3.19, 3.21, 3.22, 3.24
- audit gap **public_evidence_invalid**: 3.19 hk_46ac438472dc 采用体积守恒近似 div_u = 0(即 (3.19) 本身,由 |rho'| << rho0 的 Boussinesq 量级论证支持)
- audit gap **public_evidence_invalid**: 3.21 hk_7e9c0e29f4f9 rho0 != 0
- audit gap **public_evidence_invalid**: 3.22 hk_c22a25e3fafa rho0 != 0
- audit gap **public_evidence_invalid**: 3.24 hk_0f4f04f90cad rho0 != 0
- semantic gap **semantic_unverified_derivation**: The smallness |ρ′|≪ρ0 licenses replacing ρ by ρ0 wherever it appears as a factor, while retaining ρ′ only where it multiplies g (the buoyancy term) and in the density equation. (3.18, 3.19, 3.24; changes_requested)
- audit reason: The item is a qualitative question about the Boussinesq density decomposition and its consequences. It uses verified equations 3.18 (density decomposition with |ρ′|≪ρ0), 3.19 (incompressibility div u = 0), and 3.24 (buoyancy term −ρ′g/ρ0), all of which match the item's statements. The public stem states ρ0 > 0 and |ρ′|≪ρ0, covering the nonzero-denominator and smallness preconditions. The Lean formalizations are definitional only and do not prove the full derivation, but the item does not overclaim a Lean-verified derivation; the qualitative claim is supported by the source and consistent with the verified expressions.

### c27::qb1::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.18
- semantic gap **semantic_unverified_derivation**: The 100% atmospheric density range does not invalidate the Boussinesq decomposition, because most of the variation is hydrostatic (assigned to the reference state) and tropospheric wind-driving density variations are ≲5%, so |ρ'| ≪ ρ0 still holds. (3.18; changes_requested)
- audit reason: The item is a trap/counterexample whose displayed statement is intentionally false; the reference answer correctly restores the verified decomposition (3.18), ρ = ρ0 + ρ' with |ρ'| ≪ ρ0, and the correction is consistent with the kernel-verified definitional record. The only Lean-required hypotheses attached to (3.18) are encoding caveats (explicit ε, scalarization of ρ'), which do not change the scientific truth or the key, so they are marked applicable:false. The physical justification (hydrostatic reference state, ~5% tropospheric wind-driving variations) is textbook-level and not Lean-proved, but the item does not claim Lean proved it, so this is a tracked gap rather than a defect. No material missing precondition, wrong expression, or overclaim was found.

### c27::qb1::sc — pass_with_gaps (singleChoice, 3.7) — coverage: full

- used verified equations: 3.18
- semantic gap **semantic_unverified_derivation**: The relative density difference between fresh water (S=0) and seawater (S=34.7) is less than 2%, so |ρ′| ≪ ρ0 holds and the Boussinesq decomposition ρ = ρ0 + ρ′ remains justified. (3.18; changes_requested)
- audit reason: The item is a qualitative single-choice question about the Boussinesq decomposition (3.18), which is kernel-verified; the item's expression ρ = ρ0 + ρ′ with |ρ′| ≪ ρ0 matches the verified raw_latex. The keyed option A correctly states that the fresh-to-seawater relative density difference is under 2% and that the decomposition remains justified, while B, C, and D are correctly identified as false distractors. The Lean record for (3.18) carries changes_requested semantic review only for the formalization of ≪ via an explicit ε, which is a proof-structure caveat and does not affect the item's scientific claim. No material missing precondition, wrong expression, or overclaim was found.

### c27::qb2::base — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 023, 3.18, 3.19
- audit gap **public_evidence_invalid**: 3.19 hk_46ac438472dc 采用体积守恒近似 div_u = 0(即 (3.19) 本身,由 |rho'| << rho0 的 Boussinesq 量级论证支持)
- audit gap **public_evidence_invalid**: 3.19 hk_270b8c03e10d `happrox : div_u = 0`, stated as an exact equality rather than an approximate relation with an error bound or small parameter.
- semantic gap **semantic_unverified_derivation**: Expanding ∂ρ/∂t + ∇·(ρu) = 0 with ρ = ρ0 + ρ′ gives the three groups listed, and the stated ordering retains only ρ0∇·u, yielding ∇·u = 0. (023, 3.18, 3.19; changes_requested)
- semantic gap **semantic_unverified_derivation**: The retained equation is physically volume conservation (mass conservation with nearly constant density), and sound waves are eliminated from the model. (3.19; changes_requested)
- audit reason: The item's three term groups reproduce the kernel-verified expanded continuity equation 023 exactly, the density decomposition and smallness condition match 3.18, and the retained result matches the verified incompressibility constraint 3.19. The public stem states the needed preconditions (constant ρ0>0, |ρ′|≪ρ0, and the relative-variation ordering condition), so the ordering argument that drops the second and third groups is well posed. The remaining source-unclear hypotheses are Lean encoding devices (ε-parameter, scalar ρ′, internal group names) or belong to the unused (3.1) identity, so they are not material. The derivation is not kernel-verified as a derivation (3.18/3.19 carry changes_requested), which is an evidence gap rather than a defect in the item as written.

### c27::qb2::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 023, 3.18, 3.19
- audit gap **public_evidence_invalid**: 3.19 hk_46ac438472dc 采用体积守恒近似 div_u = 0(即 (3.19) 本身,由 |rho'| << rho0 的 Boussinesq 量级论证支持)
- audit gap **public_evidence_invalid**: 3.19 hk_270b8c03e10d `happrox : div_u = 0`, stated as an exact equality rather than an approximate relation with an error bound or small parameter.
- semantic gap **semantic_unverified_derivation**: With |ρ′| ≪ ρ0, the ρ′ divergence group is negligible compared with the ρ0 divergence group, and the material-derivative group of ρ′ is of the same order as or smaller than the ρ′ divergence group, so only ρ0 div u = 0 remains. (023, 3.18, 3.19; changes_requested)
- audit reason: The item is an intentionally false trap statement about retaining the ρ′ divergence group. Its corrected expression and explanation match the kernel-verified expanded continuity equation (023), density split (3.18), and incompressibility result (3.19). The public stem states ρ0 > 0, ρ = ρ0 + ρ′, and |ρ′| ≪ ρ0, so the relevant smallness precondition is present. The derivation is source-supported but not kernel-verified as a derivation because the Lean records for 3.18 and 3.19 have changes_requested semantic status; this is an evidence gap, not a material defect in the item.

### c27::qb2::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 023, 3.18, 3.19
- semantic gap **semantic_unverified_derivation**: Under |ρ′| ≪ ρ0 and relative density variations no larger than relative velocity variations, the ρ′ divergence group and the material-derivative group of ρ′ are negligible compared with the ρ0 divergence group, leaving ρ0 ∇·u = 0, i.e. ∇·u = 0. (023, 3.18, 3.19; changes_requested)
- semantic gap **semantic_unverified_derivation**: The reduced continuity equation means mass conservation becomes volume conservation and eliminates the compressibility mechanism needed for sound waves. (3.19; changes_requested)
- audit reason: The item's statement and rationale use the verified expanded continuity equation 023 together with the verified density decomposition 3.18 and incompressibility constraint 3.19; all displayed expressions match the Lean records, and the public statement explicitly carries the Boussinesq preconditions (constant ρ0 > 0, |ρ′| ≪ ρ0, relative density variations no larger than relative velocity variations). The ordering argument and the volume-conservation/sound-wave interpretation are textbook-supported but not kernel-proved derivations (3.18 and 3.19 have changes_requested semantic reviews and Lean assumes div u = 0 as happrox), which is a semantic-evidence gap rather than a defect in the item as written. No material missing precondition, wrong expression, or overclaim was found.

### c27::qb2::sc — pass_with_gaps (singleChoice, 3.7) — coverage: full

- used verified equations: 023, 3.19
- semantic gap **semantic_unverified_derivation**: Retaining only the dominant group ρ0(∂u/∂x+∂v/∂y+∂w/∂z) of the expanded continuity equation and dividing by ρ0>0 gives ∂u/∂x+∂v/∂y+∂w/∂z=0 (option A); the ρ′ divergence group and the material derivative of ρ′ are negligible under |ρ′|≪ρ0 and the stated ordering. (023, 3.19; changes_requested)
- audit reason: The item uses the kernel-verified expanded continuity equation (eq023) and the verified incompressibility constraint (3.19). Keyed option A matches (3.19) exactly, and the stem publicly states the needed preconditions (constant ρ0>0, |ρ′|≪ρ0, relative density variations no larger than relative velocity variations), so dividing the retained ρ0-divergence group by ρ0 is legitimate. The distractors B, C, D are correctly classified as non-dominant or non-reduced forms, and no option is algebraically equivalent to A. The only gap is that Lean declares div u = 0 as a postulate rather than proving the ordering argument, which is a semantic-evidence gap, not a defect in the item.

### c27::qb2::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 023, 3.18, 3.19
- audit gap **public_evidence_invalid**: 3.19 hk_46ac438472dc 采用体积守恒近似 div_u = 0(即 (3.19) 本身,由 |rho'| << rho0 的 Boussinesq 量级论证支持)
- audit gap **public_evidence_invalid**: 3.19 hk_270b8c03e10d `happrox : div_u = 0`, stated as an exact equality rather than an approximate relation with an error bound or small parameter.
- semantic gap **semantic_unverified_derivation**: Retaining only the ρ0 divergence group and dividing by ρ0 > 0 gives ∇·u = 0 (option A). (023, 3.19; changes_requested)
- semantic gap **semantic_unverified_derivation**: The ρ′ divergence group is dropped because |ρ′| ≪ ρ0 makes it much smaller than the ρ0 group (option B false). (023, 3.18; changes_requested)
- semantic gap **semantic_unverified_derivation**: The reduced equation eliminates sound waves, which rely on compressibility (option D). (3.19; changes_requested)
- audit reason: The item uses the kernel-verified expanded continuity equation 023, the density split 3.18, and the incompressibility constraint 3.19; option A matches 3.19 exactly, and the stem publicly states ρ0 > 0, |ρ′| ≪ ρ0, and the relative-variation ordering that the scaling argument needs. Option B is correctly rejected because the ρ′ divergence group is smaller than the ρ0 group, and options C and D are correct qualitative consequences of the reduced equation. The only gaps are that the Lean records for 3.18/3.19 carry changes_requested semantic reviews and Lean treats div u = 0 as a postulate rather than a derived theorem, so the derivation claims are source-supported but not kernel-proved; this is an evidence gap, not a defect in the item as written.

### c27::qb3::base1 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.18, 3.19, 3.20, 3.21, 3.22
- semantic gap **semantic_unverified_derivation**: Replacing \rho by \rho_0 in the horizontal momentum equations and reducing the Newtonian viscous stress terms using the reduced continuity equation yields the x- and y-momentum equations with \nu\nabla^2 u and \nu\nabla^2 v. (3.18, 3.19, 3.20, 3.21, 3.22; changes_requested)
- audit reason: The item uses verified equations 3.18, 3.19, 3.20, 3.21, and 3.22. All expressions match the kernel-verified Lean formulas, including the signs and factors in the x- and y-momentum equations. The public stem states \rho_0>0, |\rho'|\ll\rho_0, and the reduced continuity equation, covering the relevant nonzero-denominator and modeling preconditions. The derivation is source-supported but not kernel-verified as a derivation (Lean records list it as future work), which is a gap rather than a material defect.

### qb3::base1::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.21, 3.22, 3.20
- semantic gap **semantic_unverified_derivation**: Substituting Newtonian stresses into the momentum equations and dividing by ρ0 yields viscous terms ν∇²u and ν∇²v with ν = μ/ρ0, not μ∇²u and μ∇²v. (3.21, 3.22, 3.20; passed)
- audit reason: The item is a trap/counterexample: the displayed statement (viscous terms μ∇²u, μ∇²v without dividing by ρ0) is intentionally false, and the reference answer's correction matches the kernel-verified equations 3.21 and 3.22 exactly (ν∇²u, ν∇²v with ν = μ/ρ0, and the 1/ρ0 pressure-gradient factor). The stress form in the rationale is consistent with verified equation 3.20. The only unstated Lean side condition is ρ0 ≠ 0, which is a standard reference-density condition that does not affect the truth of the trap or the correction, so it is not material. No overclaim: the item does not assert Lean proved the derivation, only the correct mathematical conclusion.

### qb3::base1::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 3.21, 3.22
- audit gap **public_evidence_invalid**: 3.21 hk_7e9c0e29f4f9 rho0 != 0
- audit gap **public_evidence_invalid**: 3.22 hk_c22a25e3fafa rho0 != 0
- semantic gap **semantic_unverified_derivation**: Using the reduced continuity equation and dividing by ρ0 produces viscous terms ν∇²u and ν∇²v with ν=μ/ρ0 in the horizontal momentum equations. (3.21, 3.22; passed)
- audit reason: The item's true/false claim is directly supported by verified equations (3.21) and (3.22), which contain the viscous terms ν∇²u and ν∇²v with ν=μ/ρ0. The public statement includes the Boussinesq density decomposition, |ρ'|≪ρ0, Newtonian fluid, reduced continuity equation, and ν=μ/ρ0, and the assumptions state ρ0>0, so the nonzero-denominator condition is satisfied. The only gap is that Lean does not formalize the derivation of these terms from the stress tensor, but the item does not overclaim that Lean proved the derivation; the verified expressions themselves match.

### qb3::base1::sc — pass_with_gaps (singleChoice, 3.7) — coverage: full

- used verified equations: 3.21, 3.22
- semantic gap **semantic_unverified_derivation**: After substituting Newtonian stresses and dividing by ρ0, the viscous terms in the reduced horizontal momentum equations are ν∇²u and ν∇²v with ν = μ/ρ0. (3.21, 3.22; passed)
- audit reason: The item asks which viscous terms appear in the reduced horizontal momentum equations. Verified equations (3.21) and (3.22) display +ν∇²u and +ν∇²v respectively, matching keyed option B; options A, C, and D are correctly identified as wrong in the rationale. The public stem states ρ0 > 0 and ν = μ/ρ0, covering the nonzero-denominator and definitional preconditions needed for the used equations. The only Lean derivation caveat is that the records are definitional rather than derivational, which does not affect the correctness of the keyed option.

### qb3::base1::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 3.18, 3.19, 3.20, 3.21, 3.22, 3.23
- semantic gap **semantic_unverified_derivation**: In the horizontal momentum equations, ρ appears only as a factor in front of the left-hand side, so ρ′ may be neglected there and ρ replaced by ρ0. (3.18, 3.21, 3.22; changes_requested)
- semantic gap **semantic_unverified_derivation**: The Newtonian stress components are proportional to μ times velocity gradients, and the reduced continuity equation simplifies the diagonal components to τ^{xx}=2μ ∂u/∂x and τ^{yy}=2μ ∂v/∂y. (3.19, 3.20; changes_requested)
- semantic gap **semantic_unverified_derivation**: After dividing the momentum equations by ρ0 and defining ν=μ/ρ0, the viscous terms in the x- and y-momentum equations are ν∇²u and ν∇²v. (3.21, 3.22; passed)
- semantic gap **semantic_unverified_derivation**: The pressure-gradient terms in the reduced horizontal momentum equations are −(1/ρ0)∂p/∂x and −(1/ρ0)∂p/∂y, with p the full pressure; D is incorrect because the horizontal gradient acts on the perturbation pressure p′. (3.21, 3.22, 3.23; passed)
- audit reason: The item uses verified equations (3.18), (3.19), (3.20), (3.21), (3.22), and (3.23). The keyed options A, B, and C match the verified expressions and the public stem states the needed Boussinesq, continuity, and ρ0 > 0 conditions. Option D is correctly classified as incorrect because the verified pressure splitting (3.23) makes the horizontal pressure gradient act on p′, not the full pressure. No material missing precondition or key contradiction was found; the only gaps are Lean encoding caveats and non-kernel-verified derivation steps, which do not make the item defective.

### c27::qb3::base2 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.4
- semantic gap **semantic_unverified_derivation**: After the horizontal momentum equations are reduced to Boussinesq form, the next equation to simplify is the z-momentum equation (3.4), because there ρ multiplies g so the buoyancy term ρ′g cannot be dropped the way ρ′ was dropped in front of the horizontal acceleration. (3.4; passed)
- audit reason: The item is a qualitative identification question: it asks which equation is simplified next after the horizontal momentum equations and why. It uses only verified equation (3.4), whose Lean record (semantic review passed) is exactly the z-momentum equation with the ρg term, so the stated reason (ρ multiplies g, hence ρ′g cannot be dropped) is consistent with the verified expression. No formula is asserted beyond naming (3.4), so no expression mismatch or missing denominator condition affects the key. The ordering claim is a textbook narrative step not kernel-proved, which is a tracked gap rather than a defect, and the item does not overclaim Lean verification.

### qb3::base2::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.18, 3.23, 3.24
- semantic gap **semantic_unverified_derivation**: Replacing rho by rho0 in the gravitational term of the z-momentum equation would delete the buoyancy force rho' g; the correct treatment retains rho' in the gravitational term, subtracts the hydrostatic reference pressure p0(z) with dp0/dz = -rho0 g, and divides by rho0, leaving -rho' g/rho0 in the vertical momentum equation. (3.18, 3.23, 3.24; changes_requested)
- audit reason: This is an intentionally false trap item: the displayed statement claims rho may be replaced by rho0 everywhere in the z-momentum equation, and the reference answer correctly identifies this as wrong. The corrected expression in the reference answer, dw/dt - f_* u = -(1/rho0)∂p'/∂z - rho' g/rho0 + nu ∇²w, matches the kernel-verified Lean statement of (3.24) exactly, and the hydrostatic splitting matches (3.23). The explanation that replacing rho by rho0 in the gravitational term would delete the buoyancy term rho' g is mathematically correct and consistent with the verified equations. The only Lean-required hypothesis not stated publicly is rho0 != 0, which is a harmless denominator condition (rho0 is the constant reference density, positive by definition) and does not affect the truth of the trap statement or the correction.

### qb3::base2::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 3.24, 3.21, 3.22
- semantic gap **semantic_unverified_derivation**: The z-momentum equation is the next simplification target and retains ρ′g/ρ0 as the buoyancy term, while the horizontal equations contain no buoyancy term. (3.24, 3.21, 3.22; passed)
- audit reason: The item is a qualitative multiple-choice question about the Boussinesq-reduced momentum equations. Verified equations 3.21, 3.22 and 3.24 confirm that the buoyancy term −ρ′g/ρ0 appears only in the z-momentum equation, so keyed options A and C are correct and distractors B and D are false. The public stem states ρ0>0 (hence ρ0≠0) and the Boussinesq decomposition, covering the Lean-required nonzero-denominator hypothesis. No material defect found.

### c27::qb4::base1 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.18, 3.23, 3.24
- semantic gap **semantic_unverified_derivation**: Replacing \rho by \rho_0 on the left-hand side is justified by |\rho'|/\rho_0\ll 1, while \rho'g on the right-hand side is retained; subtracting the hydrostatic pressure p_0(z) yields the buoyancy term -\rho'g/\rho_0 in (3.24). (3.18, 3.23, 3.24; changes_requested)
- audit reason: The item uses verified equations (3.18), (3.23), and (3.24); the density split, hydrostatic pressure decomposition, and reduced vertical momentum equation with buoyancy term -\rho'g/\rho_0 all match the Lean records. The public stem states \rho_0>0, g>0, and |\rho'|\ll\rho_0, so the nonzero-denominator and smallness preconditions are present. The derivation is source-supported but not kernel-proved, which is a tracked gap rather than a material defect.

### qb4::base1::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.18, 3.23, 3.24
- semantic gap **semantic_unverified_derivation**: The rho_0 g part is balanced by dp_0/dz = -rho_0 g, while rho'g remains as buoyancy; dividing by rho_0 gives the corrected vertical momentum equation with -rho'g/rho_0. (3.23, 3.24; passed)
- audit reason: This is a trap/counterexample item whose displayed statement is intentionally false. The corrected expression in the reference answer matches the kernel-verified Lean equation (3.24) exactly, including the retained buoyancy term -rho'g/rho_0, and the pressure splitting matches (3.23). The explanation of why rho'g cannot be dropped (hydrostatic cancellation of rho_0 g, buoyancy retention) is mathematically correct and consistent with the verified records. The only Lean-required hypothesis not stated publicly is rho_0 != 0, which is a standard background condition for the Boussinesq reference density and does not affect the truth or uniqueness of the trap item's key.

### qb4::base1::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 3.23, 3.24
- audit gap **public_evidence_invalid**: 3.24 hk_0f4f04f90cad rho0 != 0
- semantic gap **semantic_unverified_derivation**: The reference-density part $\rho_0 g$ is balanced by the hydrostatic pressure gradient $dp_0/dz=-\rho_0 g$, leaving the buoyancy term $-\rho'g/\rho_0$ after division by $\rho_0$. (3.23, 3.24; passed)
- audit reason: The T/F statement uses verified equations 3.23 and 3.24: the pressure splitting $p=p_0+p'$ with $p_0=P_0-\rho_0 g z$ matches exactly, and the reduced vertical momentum equation contains the buoyancy term $-\rho'g/\rho_0$ with the correct sign and factor. The public statement explicitly gives the Boussinesq split, $|\rho'|\ll\rho_0$, and $\rho_0>0$, covering the nonzero-denominator condition needed for division by $\rho_0$. The rationale's hydrostatic-cancellation explanation is source-supported and consistent with the verified records; no material defect found.

### qb4::base1::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 3.23, 3.24
- semantic gap **semantic_unverified_derivation**: The reference part $\rho_0 g$ is balanced by the hydrostatic pressure gradient $dp_0/dz=-\rho_0 g$, and after division by $\rho_0$ the remaining buoyancy term is $-\rho'g/\rho_0$. (3.23, 3.24; passed)
- audit reason: The item's keyed options A, C, D rest on the verified pressure splitting (3.23) and the verified Boussinesq z-momentum equation (3.24): the hydrostatic background $p_0=P_0-\rho_0 g z$ gives $dp_0/dz=-\rho_0 g$ (C), and the buoyancy term in 3.24 is exactly $-\rho'g/\rho_0$ (D), while the left-hand-side density factor is replaced by $\rho_0$ under $|\rho'|/\rho_0\ll1$ (A). Option B is correctly rejected because $\rho'g$ is the retained buoyancy term. The public stem states $\rho_0>0$, so the Lean side condition $\rho_0\ne0$ for 3.24 is satisfied publicly. No material defect found; the only gap is that the cancellation step is not kernel-proved (definitional records only), which is a coverage note, not a defect.

### c27::qb4::base2 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.23, 3.21, 3.22, 3.19, 3.25
- audit gap **public_evidence_invalid**: 3.19 hk_46ac438472dc 采用体积守恒近似 div_u = 0(即 (3.19) 本身,由 |rho'| << rho0 的 Boussinesq 量级论证支持)
- audit gap **public_evidence_invalid**: 3.19 hk_270b8c03e10d `happrox : div_u = 0`, stated as an exact equality rather than an approximate relation with an error bound or small parameter.
- semantic gap **semantic_unverified_derivation**: Because p0(z) depends only on z, its x- and y-derivatives vanish, so it contributes nothing to the horizontal pressure-gradient terms and may be subtracted from the reduced horizontal momentum equations. (3.23, 3.21, 3.22; passed)
- semantic gap **semantic_unverified_derivation**: Using volume continuity to eliminate the middle term and replacing ρ by ρ0 in the remaining factor gives ρ0 C_v dT/dt = k_T ∇²T, equivalently dT/dt = κ_T ∇²T with κ_T = k_T/(ρ0 C_v). (3.19, 3.25; blocked)
- audit reason: The item uses verified equations (3.23), (3.21), (3.22), (3.19), and (3.25). Its expressions match the verified Lean formulas, and the public stem explicitly states ρ0>0 (hence ρ0≠0), C_v>0, smoothness, the volume-continuity equation, and the definition of κ_T. The derivations are source-supported but not kernel-verified as derivations, and (3.25) has a blocked semantic review; these are evidence gaps rather than contradictions or missing material preconditions.

### qb4::base2::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.23, 3.21, 3.22
- semantic gap **semantic_unverified_derivation**: Because $p_0(z)$ depends only on $z$, $\partial p_0/\partial x=\partial p_0/\partial y=0$, so subtracting $p_0$ does not alter the horizontal pressure gradients in the reduced $x$ and $y$ momentum equations. (3.23, 3.21, 3.22; passed)
- audit reason: The trap statement is intentionally false, and the reference answer correctly identifies that $p_0(z)=P_0-\rho_0 g z$ from verified equation (3.23) has zero $x$- and $y$-derivatives, so subtracting it leaves the horizontal pressure-gradient terms in verified equations (3.21) and (3.22) unchanged. The item's expressions match the verified formulas, and no material precondition is missing for this qualitative correction. The Lean records are definitional rather than a formal derivation of the subtraction step, but the item does not overclaim kernel verification.

### qb4::base2::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 3.23, 3.21, 3.22
- semantic gap **semantic_unverified_derivation**: Since p0 depends only on z, its horizontal derivatives vanish, so subtracting p0 does not change the horizontal pressure gradients and p0 is dynamically inactive in the reduced horizontal momentum equations. (3.23, 3.21, 3.22; passed)
- audit reason: The item's statement uses the verified pressure splitting (3.23) with p0(z)=P0−ρ0gz and the verified horizontal momentum equations (3.21)–(3.22), whose pressure-gradient terms are −(1/ρ0)∂p/∂x and −(1/ρ0)∂p/∂y. Because p0 depends only on z, ∂p0/∂x=∂p0/∂y=0, so subtracting p0 leaves the horizontal pressure gradients unchanged and p0 is dynamically inactive there; the keyed answer true and the rationale are correct. The only unstated Lean side condition is ρ0≠0, which is not material for this qualitative invariance claim (the item does not evaluate or divide by ρ0). No material defect found.

### qb4::base2::sc — pass_with_gaps (singleChoice, 3.7) — coverage: full

- used verified equations: 3.23, 3.21, 3.22
- semantic gap **semantic_unverified_derivation**: p0(z) can be subtracted from the reduced horizontal momentum equations because it has no x- or y-derivatives and is dynamically inactive there. (3.23, 3.21, 3.22; passed)
- audit reason: The item uses verified equations 3.23, 3.21 and 3.22. The quoted hydrostatic pressure matches 3.23 exactly, and the horizontal momentum equations contain only horizontal pressure gradients, so p0(z) contributes no horizontal derivative and is dynamically inactive. The keyed option A is correct and the rationale correctly rejects B, C and D. The unstated ρ0≠0 condition is not material because the item makes no division or numerical claim and only uses the qualitative absence of horizontal derivatives of p0.

### qb4::base2::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 3.19, 3.23, 3.25
- semantic gap **semantic_unverified_derivation**: Volume continuity eliminates the middle term in the energy equation, leaving ρC_v dT/dt = k_T∇²T, and κ_T = k_T/(ρ0C_v) (3.19, 3.25; blocked)
- semantic gap **semantic_unverified_derivation**: p0(z) has zero horizontal derivatives and is dynamically inactive in the reduced horizontal momentum equations (3.23; passed)
- audit reason: The item's keyed options A, B, C rest on verified equations 3.23 (p0(z)=P0−ρ0gz, hence zero horizontal derivatives), 3.19 (div u = 0, stated verbatim in the public stem), and 3.25 (dT/dt=κ_T∇²T with κ_T=k_T/(ρ0C_v)). All expressions match the Lean records, the public stem states ρ0>0, constant C_v, k_T, and the continuity equation, and option D is correctly rejected since p0 has no horizontal gradient. The only gaps are that the Lean records are definitional (no kernel proof of the energy-equation reduction) and 3.25's semantic review is blocked, which are evidence gaps rather than defects in the item as written.

### c27::qb5::base1 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.25
- semantic gap **semantic_unverified_derivation**: Replacing the density factor in front of the first term of the energy equation by rho_0 and defining kappa_T = k_T/(rho_0 C_v) gives dT/dt = kappa_T nabla^2 T, which is isomorphic to the salt equation. (3.25; blocked)
- suggested fix: Optionally add a verified Lean statement for the salt equation and its isomorphism with (3.25), or reword the answer to say the temperature equation has the same advection-diffusion form as the salt equation.
- audit reason: The item's mathematical content is the temperature advection-diffusion equation dT/dt = kappa_T nabla^2 T, which matches the kernel-verified Lean formula for (3.25) exactly. The public stem states the Boussinesq constant-reference-density replacement and the definition kappa_T = k_T/(rho_0 C_v), so the main preconditions are present; the only gap is that the isomorphism-with-salt-equation claim is not itself kernel-verified, which is a minor evidence gap rather than a false statement.

### qb5::base1::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: The temperature equation dT/dt = kappa_T ∇²T is isomorphic to the salt equation dS/dt = kappa_S ∇²S regardless of whether kappa_T = kappa_S; equality of diffusivities is only needed to merge them into a single density equation. (3.25, 3.26; blocked)
- audit reason: The item is a deliberately false trap whose corrected answer matches the verified (3.25) temperature equation and the verified (3.26) advection–diffusion form; the structural isomorphism claim (same advection–diffusion structure with independent diffusivities kappa_T and kappa_S) is correct and does not require equal diffusivities. No used equation's expression is misstated, and the item's key/rationale correctly identifies the false premise. The only gap is that Lean does not kernel-verify the isomorphism/merge derivation (semantic review of 3.25 is blocked), which is a coverage gap rather than a defect.

### qb5::base1::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 3.25
- semantic gap **semantic_unverified_derivation**: Replacing the density factor by rho0 and defining kappa_T = k_T/(rho0 C_v) yields dT/dt = kappa_T nabla^2 T, structurally identical to the salt equation. (3.25; blocked)
- audit reason: The item's only mathematical content is the reduced temperature equation dT/dt = kappa_T nabla^2 T, which matches kernel-verified equation (3.25) exactly, and the structural comparison with the salt advection-diffusion equation is a qualitative statement supported by the source. The public statement supplies the Boussinesq/constant-rho0 setting and the definition of kappa_T, so no material precondition is missing. The semantic review of (3.25) is blocked, so the derivation is not kernel-certified, but the item does not overclaim a Lean proof; this is a coverage/evidence gap rather than a defect.

### qb5::base1::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 3.25
- semantic gap **semantic_unverified_derivation**: The Boussinesq-reduced temperature equation is dT/dt = κ_T∇²T, structurally isomorphic to the salt equation, with no buoyancy source in the temperature equation and no advective term dropped. (3.25; blocked)
- audit reason: The item's keyed options A and B rest on verified equation 3.25, dT/dt = κ_T∇²T, which matches the item's expression exactly; the public stem states the Boussinesq constant-ρ0 reduction and the definition κ_T = k_T/(ρ0 C_v). Options C and D are correctly classified as false: the buoyancy term ρ′g appears in the vertical momentum equation (3.24), not the temperature equation, and the material derivative retains advection. The only gap is that the semantic review of 3.25 is blocked, so the derivation claim is not kernel-verified, but the item does not overclaim a Lean proof and the verified expression itself is correct.

### c27::qb5::base2 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: Combining the salt equation, the reduced temperature equation, and the equation of state under κ_S = κ_T = κ gives dρ'/dt = κ ∇²ρ'. (3.25, 3.26; blocked)
- audit reason: The item's mathematical content is the qualitative distinction between molecular and turbulent diffusivities and the resulting density equation dρ'/dt = κ∇²ρ', which matches the kernel-verified equation 3.26. The public stem states the equal-diffusivity assumption κ_S = κ_T = κ and the Boussinesq/equation-of-state context, so no material precondition is missing for the item's claim. The Lean records do not prove the merger derivation itself, but the item does not overclaim a kernel proof; this is a coverage/evidence gap rather than a mathematical defect.

### qb5::base2::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: Under molecular diffusion κ_S ≠ κ_T, so the equality assumption is invalid; equal eddy diffusivities (κ_S = κ_T ≈ 10⁻² m²/s) apply to turbulence-dominated diffusion, and the molecular difference produces double-diffusive features such as salt fingers. (3.25, 3.26; blocked)
- audit reason: This is a deliberately false trap item: the displayed statement claims κ_S = κ_T for molecular diffusion, and the reference answer correctly identifies this as false, noting that molecular salt and heat diffusivities differ substantially (producing double-diffusive features such as salt fingers) while equal eddy diffusivities apply to turbulence-dominated diffusion. The item's use of the temperature and density diffusion equations is consistent with kernel-verified (3.25) and (3.26), which carry separate diffusivities κ_T and κ. No expression mismatch, missing material precondition, or overclaim is present; the qualitative correction is supported by the source and does not assert a Lean-proved derivation.

### qb5::base2::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: Combining the salt equation, the temperature equation (3.25), and the equation of state under κ_S = κ_T = κ yields dρ′/dt = κ∇²ρ′ (3.26), which is distinct from mass conservation. (3.25, 3.26; blocked)
- audit reason: The item's merged density equation dρ′/dt = κ∇²ρ′ matches the kernel-verified (3.26) exactly, and the invoked temperature equation (3.25) matches its verified raw LaTeX. The public statement explicitly states the Boussinesq approximation, κ_S = κ_T = κ, and the equation of state, so the key preconditions are present. The asserted derivation is source-supported but not kernel-verified as a derivation (semantic review of 3.25/3.26 is blocked/changes_requested), which is an evidence gap rather than a material defect. No wrong expression, missing material precondition, or overclaim was found.

### qb5::base2::sc — pass_with_gaps (singleChoice, 3.7) — coverage: full

- used verified equations: 3.26, 3.25, 3.18
- semantic gap **semantic_unverified_derivation**: Combining the salt and temperature equations with the equation of state under κ_S = κ_T = κ yields dρ′/dt = κ∇²ρ′ (3.25, 3.26, 3.18; blocked)
- audit reason: The keyed option A reproduces kernel-verified equation 3.26 exactly, and the stem states the Boussinesq approximation and the equal-diffusivity condition κ_S = κ_T = κ on which the merge relies. Distractors B (gradient instead of Laplacian), C (dropping the advective term) and D (importing the buoyancy term from the vertical momentum equation) are correctly classified as wrong in the rationale. The only Lean-required hypotheses not in the public stem are encoding artifacts (ε-parameterization, scalarization, continuity decomposition) or belong to equations the item does not use, so no material precondition is missing. The merge derivation itself is not kernel-proved (3.26 semantic review is changes_requested), which is a recorded evidence gap rather than a defect in the item.

### qb5::base2::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: The merged density equation dρ′/dt = κ∇²ρ′ is obtained by merging the energy and salt-conservation equations with the equation of state, and is not the mass-conservation equation. (3.25, 3.26; blocked)
- audit reason: The item is a qualitative multiple-choice question about the regime dependence of κ_S = κ_T and the status of the merged density equation. Its only formula, option D's dρ′/dt = κ∇²ρ′, matches kernel-verified eq. 3.26 exactly, and the stem's premise (merging the temperature and salt equations) is consistent with verified eq. 3.25. The keyed options A, B, C are qualitative statements about molecular vs. turbulent diffusivities and the commonly adopted eddy value 10⁻² m²/s, which are not contradicted by any verified Lean record; D is correctly classified as false because the density equation is not mass conservation. No material missing precondition, wrong expression, or overclaim was found; the only gap is that the Lean records are definitional and semantically unreviewed for 3.25/3.26, which does not make the item defective.

### c27::qb6::base1 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.18, 3.19, 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: Using div u = 0 and replacing ρ by ρ0 in the heat budget yields dT/dt = κ_T ∇²T with κ_T = k_T/(ρ0 C_v). (3.19, 3.25; blocked)
- semantic gap **semantic_unverified_derivation**: With κ_S = κ_T = κ and a linearized equation of state, the heat and salt budgets combine into dρ'/dt = κ ∇²ρ'. (3.18, 3.25, 3.26; blocked)
- audit reason: The item's expressions are exactly the verified 3.18, 3.19, 3.25 and 3.26: the Boussinesq split with |ρ'|≪ρ0, the incompressibility constraint used to drop the divergence term, the thermal diffusion equation, and the target density equation dρ'/dt = κ∇²ρ'. All scientific preconditions the claim relies on (ρ0>0, small perturbation, linearized equation of state, equal turbulent diffusivities, volume-conservation form of continuity) are stated in the public stem or the item's stated assumptions, and the reference answer correctly notes the reduction fails for molecular diffusion where κ_S≠κ_T. The only gaps are evidence-level: the combination step is not kernel-verified as a derivation (3.25 blocked, 3.26 changes_requested), which is a pass_with_gaps rather than a defect, and the remaining source_unclear_hypotheses are Lean encoding caveats.

### qb6::base1::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: Combining the heat and salt budgets into dρ'/dt = κ∇²ρ' requires equal diffusivities κ_S = κ_T = κ; unequal molecular diffusivities do not permit the single-equation reduction. (3.25, 3.26; blocked)
- audit reason: The item is an intentionally false trap: it asserts that unequal heat and salt diffusivities still allow a single density equation because only their sum enters. The verified equations 3.25 and 3.26 give the separate thermal and density diffusion forms, and the reference answer correctly states that the single density equation requires κ_S = κ_T = κ. No expression mismatch or material missing precondition affects the key; the only gap is that Lean does not formally prove the equal-diffusivity reduction, which is a coverage gap rather than a defect in the item.

### qb6::base1::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: With equal turbulent diffusivities κ_S = κ_T = κ, the heat and salt budgets combine via the linearized equation of state into the single density equation dρ'/dt = κ∇²ρ'. (3.25, 3.26; blocked)
- audit reason: The item's density equation dρ'/dt = κ∇²ρ' exactly matches the kernel-verified (3.26), and the public statement explicitly states all relevant preconditions: Boussinesq approximation with constant ρ0>0, |ρ'|≪ρ0, linearized equation of state, and equal turbulent diffusivities κ_S=κ_T=κ. The derivation claim (combining heat and salt budgets into a single density equation) is supported by the source and the verified expression, though Lean does not formally prove the derivation because (3.25) is semantically blocked. No material defects found; the item is correct as written.

### qb6::base1::sc — pass_with_gaps (singleChoice, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: Equal turbulent diffusivities κ_S=κ_T=κ allow the heat and salt budgets to be combined, via the linearized equation of state, into the single density equation dρ'/dt=κ∇²ρ'. (3.25, 3.26; blocked)
- audit reason: The item is a conceptual single-choice question whose keyed option B (equal turbulent diffusivities κ_S=κ_T=κ) is the standard and correct condition for reducing the heat and salt budgets to the single density equation (3.26), which is kernel-verified as a definitional statement matching the item's expression dρ'/dt=κ∇²ρ'. The public stem states the Boussinesq setting, ρ0>0, |ρ'|≪ρ0, and the linearized equation of state, so no material precondition is missing; the remaining source_unclear_hypotheses for (3.18) are Lean encoding caveats (explicit ε, scalarization) that do not affect the answer. The derivation from the heat/salt budgets to (3.26) is not kernel-verified (3.25 blocked, 3.26 changes_requested), so kernel_verified_derivation is false, but the item does not overclaim Lean proof and the key/rationale correctly classify all four options. No material defect found; the harness may record a semantic-evidence gap.

### qb6::base1::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 3.19, 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: The reduction uses the volume-conservation form of the continuity equation to eliminate the divergence term in the heat budget (Option A). (3.19, 3.25; blocked)
- semantic gap **semantic_unverified_derivation**: Equal turbulent diffusivities κ_S = κ_T = κ allow the heat and salt budgets to be combined with the linearized equation of state into one density equation (Option C). (3.25, 3.26; blocked)
- audit reason: The item uses verified equations (3.19), (3.25), and (3.26). The stem's target equation dρ'/dt = κ∇²ρ' matches (3.26) exactly. Option A correctly references the volume-conservation continuity equation (3.19) to eliminate the divergence term, and Option C correctly states the equal-diffusivity condition consistent with (3.25) and (3.26). Options B and D are correctly identified as false. The public stem states the Boussinesq approximation with |ρ'|≪ρ0, which is the key precondition. No material defects found; the Lean derivations are not formally verified but the item's claims are qualitative and consistent with the verified expressions.

### c27::qb6::base2 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.18, 3.21, 3.22, 3.23, 3.24
- semantic gap **semantic_unverified_derivation**: Because the original total density and total pressure no longer appear in the reduced equations, the primes on ρ′ and p′ can be dropped without ambiguity. (3.18, 3.21, 3.22, 3.23, 3.24; changes_requested)
- audit reason: The item is a qualitative statement of the Boussinesq replacement rule and prime-dropping convention. Its description matches the verified equations 3.18, 3.21, 3.22, 3.23, and 3.24: ρ is replaced by ρ0 except in the buoyancy term and density-variation equation, and the reduced equations contain only ρ′ and p′. The Lean-required ρ0 ≠ 0 conditions are not stated publicly, but they are harmless for this qualitative item and do not affect the key. No material defect or overclaim was found.

### qb6::base2::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.24, 3.23, 3.18
- audit gap **public_evidence_invalid**: 3.24 hk_0f4f04f90cad rho0 != 0
- semantic gap **semantic_unverified_derivation**: Splitting -\rho g = -\rho_0 g - \rho' g and absorbing -\rho_0 g into the hydrostatic reference pressure leaves the buoyancy term -\rho' g/\rho_0; replacing \rho by \rho_0 in front of g would eliminate buoyancy. (3.24, 3.23, 3.18; changes_requested)
- audit reason: This is a trap item whose displayed statement is intentionally false; the reference answer's correction (retain \rho' in front of g to give buoyancy -\rho' g/\rho_0, use \rho_0 elsewhere) matches the kernel-verified z-momentum equation 3.24 and the pressure splitting 3.23 exactly. The density decomposition 3.18 is also verified. The only Lean-required hypothesis for 3.24 is rho0 != 0, which is satisfied by the public statement's constant reference density \rho_0>0. The remaining source_unclear_hypotheses for 3.18 are pure Lean encoding caveats (explicit epsilon, scalarization) that do not affect the item's qualitative claim. No material defect found.

### qb6::base2::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 3.18, 3.23, 3.24
- audit gap **public_evidence_invalid**: 3.18 hk_921307527c49 Smallness is replaced by the exact inequality |rhop| ≤ eps * rho0 rather than qualitative/asymptotic relation ≪.
- audit gap **public_evidence_invalid**: 3.24 hk_0f4f04f90cad rho0 != 0
- semantic gap **semantic_unverified_derivation**: After eliminating total density and total pressure, the reduced Boussinesq equations contain only ρ′ and p′, so dropping the primes is unambiguous and ρ, p then denote perturbation density and perturbation (dynamic) pressure, with total pressure entering only through the equation of state. (3.18, 3.23, 3.24; changes_requested)
- audit reason: The item is a purely conventional/notational true statement about the Boussinesq reduction. The verified records 3.18 (ρ = ρ0 + ρ′ with |ρ′| ≪ ρ0), 3.23 (p = p0(z) + p′ with hydrostatic background) and 3.24 (vertical momentum containing only ∂p′/∂z and ρ′g/ρ0) confirm that the reduced equations contain only perturbation variables, so dropping primes is unambiguous and the key 'true' is correct. The public statement already states ρ0 > 0 and |ρ′| ≪ ρ0, covering the only relevant preconditions; the remaining source_unclear_hypotheses for 3.18 are Lean scalarization/ε-encoding artifacts that do not affect the claim. No expression mismatch, missing material precondition, or overclaim is present.

### qb6::base2::sc — pass_with_gaps (singleChoice, 3.7) — coverage: full

- used verified equations: 3.18, 3.19, 3.21, 3.22, 3.24, 3.26
- semantic gap **semantic_unverified_derivation**: The density perturbation is retained in front of gravitational acceleration and in the energy equation, which becomes a density equation. (3.24, 3.26; changes_requested)
- semantic gap **semantic_unverified_derivation**: The horizontal momentum equations use ρ0 as the inertial factor and the continuity equation reduces to the volume-conservation form with no density perturbation. (3.19, 3.21, 3.22; changes_requested)
- audit reason: The item is a qualitative single-choice question about the Boussinesq approximation. Its keyed option B is supported by verified equations 3.24 (buoyancy term −ρ′g/ρ0) and 3.26 (density-diffusion equation), while the distractors are correctly rejected using verified 3.19, 3.21, and 3.22. The public stem states ρ0>0 and |ρ′|≪ρ0, covering the relevant nonzero-denominator and smallness conditions. No material expression, precondition, or key-uniqueness defect was found.

### c28::qb1::base — pass_with_gaps (qa, 3.8) — coverage: full

- used verified equations: 3.27, 3.28
- audit gap **public_evidence_invalid**: 3.28 hk_bcdf3e06ee57 The dependence of T, u, v, w, and κ_T on (t, x, y, z) and the required differentiability are omitted.
- semantic gap **semantic_unverified_derivation**: Using volume conservation, the advective terms in (3.27) can be rewritten as ∂(uT)/∂x+∂(vT)/∂y+∂(wT)/∂z, and the diffusive terms as ∂(κ_T∂T/∂x)/∂x+∂(κ_T∂T/∂y)/∂y+∂(κ_T∂T/∂z)/∂z, yielding the conservative form (3.28) with flux q=(uT,vT,wT)−κ_T∇T. (3.27, 3.28; blocked)
- audit reason: The item uses verified equations (3.27) and (3.28), and its displayed advective and conservative forms match the verified raw LaTeX exactly. The public stem states the Boussinesq/volume-conservation setting, constant κ_T, and sufficient smoothness needed for the product and divergence manipulations. The derivation is source-supported but not kernel-verified as a derivation because the Lean records are definitional and (3.28) has blocked semantic review; this is an evidence gap, not a material defect in the item.

### c28::qb1::trap — pass_with_gaps (counterexample, 3.8) — coverage: full

- used verified equations: 3.27, 3.28
- semantic gap **semantic_unverified_derivation**: Volume conservation converts the advective terms to ∂(uT)/∂x+∂(vT)/∂y+∂(wT)/∂z, and moving κ_T∇²T to the left gives minus signs on the diffusive divergence terms, so the claimed plus-sign conservative form is false. (3.27, 3.28; blocked)
- audit reason: The item is an intentional trap: the displayed plus-sign conservative form is false, and the reference answer's corrected form with minus signs on the diffusive divergence terms matches verified equation (3.28), while the starting equation matches verified (3.27). The public stem states the Boussinesq/volume-conservation and constant-κ_T setting needed for the manipulation. The remaining Lean hypotheses are formalization/encoding caveats, not material scientific preconditions, and the derivation is source-supported though not kernel-verified as a derivation.

### c28::qb1::tf — pass_with_gaps (trueFalse, 3.8) — coverage: full

- used verified equations: 3.27, 3.28
- audit gap **public_evidence_invalid**: 3.27 hk_7d83938ea8fa The Laplacian and each first partial derivative are taken as primitive independent scalar parameters rather than derived from a differentiable field T.
- audit gap **public_evidence_invalid**: 3.28 hk_bcdf3e06ee57 The dependence of T, u, v, w, and κ_T on (t, x, y, z) and the required differentiability are omitted.
- semantic gap **semantic_unverified_derivation**: Under volume conservation and constant κ_T, the advective temperature equation (3.27) is mathematically equivalent to ∂T/∂t + ∇·[(uT,vT,wT) − κ_T∇T] = 0, i.e. the conservative flux form (3.28). (3.27, 3.28; blocked)
- audit reason: The item uses verified equations (3.27) and (3.28), and its displayed advective equation and flux-form expression match the verified raw LaTeX exactly. The public statement explicitly includes the Boussinesq/constant-ρ0 context, volume conservation, constant κ_T, and sufficient smoothness, so no material precondition is missing. The equivalence derivation is source-supported but not kernel-verified as a derivation because the Lean records are definitional and semantically blocked; this is an evidence gap, not a defect in the item's mathematical claim.

### c28::qb1::sc — pass_with_gaps (singleChoice, 3.8) — coverage: full

- used verified equations: 3.27, 3.28
- audit gap **public_evidence_invalid**: 3.27 hk_7d83938ea8fa The Laplacian and each first partial derivative are taken as primitive independent scalar parameters rather than derived from a differentiable field T.
- audit gap **public_evidence_invalid**: 3.28 hk_bcdf3e06ee57 The dependence of T, u, v, w, and κ_T on (t, x, y, z) and the required differentiability are omitted.
- semantic gap **semantic_unverified_derivation**: With constant κ_T and volume conservation, the temperature equation (3.27) can be rewritten as ∂T/∂t + ∇·q = 0 with q = (uT,vT,wT) − κ_T∇T. (3.27, 3.28; blocked)
- audit reason: The item uses verified equations (3.27) and (3.28). The stem's temperature equation matches (3.27) exactly, and expanding ∇·q for option B, q = (uT,vT,wT) − κ_T∇T, reproduces (3.28) with constant κ_T, so the keyed option and the rationale's classification of the distractors (wrong diffusive sign in A, reversed advective sign in C, missing T factor in D) are correct. The public stem states the Boussinesq/constant-ρ0 setting, volume conservation, constant κ_T, and sufficient smoothness, covering the relevant Lean hypotheses; the remaining source_unclear entries are Lean encoding caveats. No material defect found; the derivation is source-supported but not kernel-proved, which is a gap note rather than a failure.

### c28::qb1::mc — pass_with_gaps (multiChoice, 3.8) — coverage: full

- used verified equations: 3.27, 3.28
- semantic gap **semantic_unverified_derivation**: Volume conservation converts u∂T/∂x+v∂T/∂y+w∂T/∂z into ∂(uT)/∂x+∂(vT)/∂y+∂(wT)/∂z, so the advective flux is (uT,vT,wT) and the conservative form is algebraically equivalent to (3.27). (3.27, 3.28; blocked)
- semantic gap **semantic_unverified_derivation**: The diffusive flux is −κ_T∇T (option B is false) and no variable-diffusivity assumption is required (option D is false). (3.28; blocked)
- audit reason: The item uses verified equations (3.27) and (3.28): the stem reproduces (3.27) exactly, and the keyed flux decomposition q = (uT,vT,wT) − κ_T∇T expands to the verified conservative form (3.28) with the correct diffusive sign, so A and C are true while B and D are correctly rejected. The public stem states the Boussinesq/constant-ρ0 setting, volume conservation, and constant κ_T, which are the preconditions the rewriting needs; the remaining Lean hypotheses are encoding caveats or smoothness conditions that no option depends on. The derivation itself is textbook-supported but not kernel-proved (semantic reviews blocked), which is a coverage gap rather than a defect.

### c28::qb2::base1 — pass_with_gaps (qa, 3.8) — coverage: full

- used verified equations: 3.29, 3.30
- semantic gap **semantic_unverified_derivation**: Integrating ∂T/∂t+∇·q=0 over a fixed volume V and applying the divergence theorem to q gives d/dt∫_V T dV + ∫_S q·n dS = 0, so the rate of change of volume-integrated temperature is determined entirely by the net surface flux. (3.29, 3.30; blocked)
- audit reason: The item states the divergence theorem exactly as verified equation (3.29) and the integrated conservation law exactly as verified equation (3.30) (with the source's d t typo corrected to dV, as the item's assumptions note). The public stem states the fixed volume, closed bounding surface, outward unit normal, and the conservative flux form ∂T/∂t+∇·q=0 on which the derivation relies. The only Lean-required hypotheses for (3.29) are pure encoding caveats (definitional intdiv = intflux, scalar-parameter integrals), marked applicable:false. The derivation step is source-supported but not kernel-proved (semantic review blocked for 3.29), which is an evidence gap rather than a defect, so the item passes.

### qb2::base1::trap — pass_with_gaps (counterexample, 3.8) — coverage: full

- used verified equations: 3.29, 3.30
- semantic gap **semantic_unverified_derivation**: Integrating ∂T/∂t + ∇·q = 0 over fixed V and applying the divergence theorem gives d/dt∫_V T dV + ∫_S q·n dS = 0, so the rate of change equals minus the outward flux. (3.29, 3.30; blocked)
- audit reason: The item is an intentional trap: the displayed statement has the wrong sign, and the reference answer's correction d/dt∫_V T dV + ∫_S q·n dS = 0 matches kernel-verified equation 3.30, with the divergence-theorem step matching 3.29. The public stem states the fixed volume, closed surface with outward normal, and conservative flux form, so no material precondition is missing. The only gap is that 3.29's Lean record is semantically blocked (scalar abstraction), so the derivation is not kernel-verified as a chain, but this is a proof-structure caveat, not a defect in the item's math.

### qb2::base1::tf — pass_with_gaps (trueFalse, 3.8) — coverage: full

- used verified equations: 3.30, 3.29
- semantic gap **semantic_unverified_derivation**: Integrating ∂T/∂t + ∇·q = 0 over a fixed volume and applying the divergence theorem gives d/dt∫_V T dV + ∫_S q·n dS = 0. (3.29, 3.30; blocked)
- audit reason: The T/F statement is exactly the verified equation (3.30) with the source's typographical d t corrected to dV, and the rationale's divergence-theorem step is the verified (3.29). The public statement explicitly supplies the fixed volume, closed surface with outward normal, conservative flux form, and volume element, so no material precondition is missing. The only gap is that the derivation chain is not kernel-proved because (3.29) has semantic review blocked, which is a coverage gap rather than a defect in the item.

### qb2::base1::sc — pass_with_gaps (singleChoice, 3.8) — coverage: full

- used verified equations: 3.29, 3.30
- semantic gap **semantic_unverified_derivation**: Integrating ∂T/∂t + ∇·q = 0 over a fixed volume and applying the divergence theorem yields d/dt∫_V T dV + ∫_S q·n dS = 0 (option B). (3.29, 3.30; blocked)
- audit reason: The item's keyed option B is exactly the kernel-verified integrated conservation statement (3.30), and the divergence theorem invoked in the rationale matches (3.29) with the correct outward-normal sign. The public stem states the fixed volume, closed surface with outward normal, and the conservative flux form, so no material precondition is missing. The distractors A, C and D are correctly classified as wrong (sign error, volume integral of q·n, and swapped volume/surface roles). The only gap is that Lean does not prove the derivation step itself (3.29 is semantically blocked and the records are definitional), which is a coverage gap, not a defect.

### qb2::base1::mc — pass_with_gaps (multiChoice, 3.8) — coverage: full

- used verified equations: 3.29, 3.30
- semantic gap **semantic_unverified_derivation**: Integrating ∂T/∂t + ∇·q = 0 over the fixed volume and applying the divergence theorem gives d/dt ∫_V T dV + ∫_S q·n dS = 0 (option C), not the minus sign of option B. (3.29, 3.30; blocked)
- audit reason: The item uses verified equations (3.29) and (3.30). Option A is the divergence theorem exactly as in (3.29), and option C matches the verified sign structure of (3.30); option B's minus sign is correctly identified as wrong. Option D (dV = dx dy dz) is the standard volume element and is consistent with the verified (3.29) raw_latex, which writes dx dy dz. The public stem states the fixed volume, closed surface with outward normal, and the conservative flux equation, so no material precondition is missing; the only Lean caveats are encoding artifacts (scalar-parameter integrals, definitional wrap) that do not affect the key.

### c28::qb2::base2 — pass_with_gaps (qa, 3.8) — coverage: full

- used verified equations: 3.28, 3.30
- audit gap **public_evidence_invalid**: 3.28 hk_1849448e7032 The physical conservation context and the role of volume conservation in deriving the conservative form are not represented.
- semantic gap **semantic_unverified_derivation**: Because the fixed-volume evolution equation d/dt∫_V T dV + ∫_S q·n dS = 0 involves only the surface flux, knowing the flux values on the closed surface S is sufficient to compute the evolution of the average temperature inside V, without knowing the detailed interior temperature distribution. (3.30; passed)
- audit reason: The item uses the verified conservative flux form (3.28) and the verified integrated conservation equation (3.30). Its flux decomposition q = (uT,vT,wT) - κ_T∇T matches (3.28) in signs and factors, and the fixed-volume balance d/dt∫_V T dV + ∫_S q·n dS = 0 matches (3.30). The public assumptions state the Boussinesq approximation, fixed volume with closed surface and outward normal, and the meaning of κ_T and (u,v,w), covering the relevant preconditions. The remaining source-unclear hypotheses are Lean encoding caveats (scalar-parameter abstraction, definitional wraps) that do not affect the item's scientific claim, and the sufficiency conclusion is a direct, non-overclaiming reading of the verified (3.30).

### qb2::base2::mc — pass_with_gaps (multiChoice, 3.8) — coverage: full

- used verified equations: 3.28, 3.30
- semantic gap **semantic_unverified_derivation**: Integrating ∂T/∂t + ∇·q = 0 over the fixed volume V and applying the divergence theorem gives d/dt∫_V T dV + ∫_S q·n dS = 0, so the evolution of the average temperature depends only on surface flux values. (3.28, 3.30; blocked)
- audit reason: The item uses the verified conservative flux form (3.28) and the verified integrated balance (3.30). Option A correctly identifies the advective flux (uT,vT,wT); option B is wrong because the diffusive flux is −κ_T∇T; option C follows directly from (3.30) since the fixed-volume evolution depends only on the surface flux; option D contradicts it. The stem states the fixed volume, closed surface with outward normal, and the flux form, so no material precondition is missing; the remaining source-unclear hypotheses are Lean encoding caveats, not scientific conditions.

### c29::qb1::base — pass_with_gaps (qa, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- audit gap **public_evidence_invalid**: 3.34 hk_adcafda9cd29 dx != 0
- audit gap **public_evidence_invalid**: 3.35 hk_ceb574b3d1bc dx != 0
- semantic gap **semantic_unverified_derivation**: Integrating ∂T/∂t + ∂q/∂x = 0 over the cell gives d/dt∫T dx + q_{i+1/2} − q_{i−1/2} = 0, and dividing by Δx_i with the cell-average definition yields dT̄_i/dt + (q_{i+1/2} − q_{i−1/2})/Δx_i = 0. (3.31, 3.33, 3.34, 3.35; blocked)
- audit reason: The item uses verified equations 3.31–3.35, and every displayed expression matches the kernel-verified raw LaTeX, including the face-flux ordering and the minus sign in the diffusive flux. The only Lean-required side condition, Δx_i ≠ 0, is stated publicly and more strongly as Δx_i = x_{i+1/2} − x_{i−1/2} > 0. The remaining source-unclear entries are pure Lean encoding caveats (scalarized fields, definitional wrappers) and do not affect the mathematics. The derivation is the standard textbook integration and is source-supported, though Lean only records the resulting balances definitionally, so kernel_verified_derivation is false; this is an evidence gap, not a defect in the item.

### c29::qb1::trap — pass_with_gaps (counterexample, 3.9) — coverage: full

- used verified equations: 3.31, 3.33, 3.34, 3.35
- semantic gap **semantic_unverified_derivation**: Exact integration of ∂T/∂t + ∂q/∂x = 0 over the cell gives d/dt∫T dx + q_{i+1/2} − q_{i−1/2} = 0, and dividing by Δx_i with the cell average gives dT̄_i/dt + (q_{i+1/2} − q_{i−1/2})/Δx_i = 0. (3.31, 3.33, 3.34, 3.35; blocked)
- audit reason: This is an intentionally false trap item: the displayed sum of face fluxes is wrong, and the reference answer correctly replaces it with the verified difference form of equations 3.33 and 3.35, using the verified cell-average definition 3.34 and local balance 3.31. The public stem states the cell width Δx_i and the exact-integration setting, so the nonzero-denominator condition is satisfied. The only gap is that Lean does not kernel-verify the integration derivation itself (semantic_status changes_requested), which is a coverage/evidence gap rather than a defect in the item's corrected mathematics.

### c29::qb1::tf — pass_with_gaps (trueFalse, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- audit gap **public_evidence_invalid**: 3.34 hk_adcafda9cd29 dx != 0
- audit gap **public_evidence_invalid**: 3.35 hk_ceb574b3d1bc dx != 0
- semantic gap **semantic_unverified_derivation**: Exact integration of ∂T/∂t + ∂q/∂x = 0 over a finite cell and division by Δx_i yields dT̄_i/dt + (q_{i+1/2} − q_{i−1/2})/Δx_i = 0. (3.31, 3.32, 3.33, 3.34, 3.35; blocked)
- audit reason: The item uses verified equations 3.31–3.35, and its flux, cell-average, and face-flux-difference expressions match the Lean raw formulas exactly. The only relevant Lean side condition, Δx_i ≠ 0, is stated publicly as Δx_i > 0. The derivation is source-supported but not kernel-proved, which is a tracked evidence gap rather than a defect in the true/false claim.

### c29::qb1::sc — pass_with_gaps (singleChoice, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- semantic gap **semantic_unverified_derivation**: Exact integration of (3.31) over the cell and division by Δx_i yields dT̄_i/dt + (q_{i+1/2} − q_{i−1/2})/Δx_i = 0, i.e. option B. (3.31, 3.33, 3.34, 3.35; blocked)
- audit reason: The item uses the verified local balance (3.31), flux (3.32), integrated balance (3.33), cell average (3.34), and finite-volume balance (3.35). Keyed option B is exactly (3.35), and the distractors A, C, D have the wrong sign, sum, or denominator. The public stem states the cell width Δx_i (positive), so the nonzero-denominator condition is satisfied; the remaining source_unclear_hypotheses are Lean encoding caveats that do not affect the algebra. The derivation is not kernel-proved as a chain (semantic reviews of 3.31/3.33/3.34 are changes_requested/blocked), but the item does not overclaim Lean proof, so this is a gap rather than a material defect.

### c29::qb1::mc — pass_with_gaps (multiChoice, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- audit gap **public_evidence_invalid**: 3.32 hk_2993e6fdc287 Tx is modeled as an independent real argument rather than as the partial derivative of a differentiable field T.
- semantic gap **semantic_unverified_derivation**: Integrating ∂T/∂t + ∂q/∂x = 0 over the cell gives d/dt∫T dx + q_{i+1/2} − q_{i-1/2} = 0 (option A). (3.31, 3.33; changes_requested)
- semantic gap **semantic_unverified_derivation**: Dividing the integrated balance by Δx_i and using the cell-average definition gives dT̄_i/dt + (q_{i+1/2} − q_{i-1/2})/Δx_i = 0 (option C). (3.33, 3.34, 3.35; blocked)
- suggested fix: Optional: state explicitly in the stem that the cell width satisfies Δx_i > 0 (or Δx_i ≠ 0) so the division by Δx_i in the cell-average definition and option C is fully licensed.
- audit reason: The item is a multi-choice question on the exact cell-integrated balance, the cell-average evolution equation, and the flux decomposition. Options A, C and D reproduce verified equations (3.33), (3.35) and (3.32) exactly, and the keyed set {A, C, D} is correct while B's sum-instead-of-difference is a genuine false distractor. The only Lean-required side condition is Δx_i ≠ 0, which is implicit in the stem's cell width and does not affect the truth or uniqueness of any option, so it is non-material. The Leibniz/division derivations are source-supported but not kernel-verified (semantic_status changes_requested on 3.31/3.33/3.34), which is an evidence gap rather than a defect in the item as written.

### c29::qb2::base — pass_with_gaps (qa, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- audit gap **required_hypothesis_unchecked**: 3.32 hk_79ac3562c29c All quantities are modeled as unstructured real scalars, omitting the source's T = T(x,t) field dependence.
- audit gap **required_hypothesis_unchecked**: 3.32 hk_2993e6fdc287 Tx is modeled as an independent real argument rather than as the partial derivative of a differentiable field T.
- audit gap **required_hypothesis_unchecked**: 3.32 hk_212f58362c34 For rfl to prove the displayed equivalence, gfd03_eq32 must have a transparent definition equal to q = u * T - kappa * Tx; its declaration is not included in the audit material.
- audit gap **public_evidence_invalid**: 3.33 hk_a246fe44e001 Interpreting `dint` as denoting `d/dt ∫_{x_{i-1/2}}^{x_{i+1/2}} T dx`; this interpretation is not encoded in Lean.
- audit gap **public_evidence_invalid**: 3.33 hk_f81dacc279e2 Treating both cell-face heat fluxes as unconstrained real scalars with no formal link to temperature, position, time, or cell index.
- semantic gap **semantic_unverified_derivation**: Integrating the conservative equation exactly over the cell gives the cell balance, which is exact but unclosed because it mixes the cell average with interface fluxes depending on local continuous values. (3.31, 3.32, 3.33, 3.34, 3.35; blocked)
- audit reason: The item uses the verified local balance (3.31), flux (3.32), integrated balance (3.33), cell average (3.34), and finite-volume balance (3.35), and all displayed expressions match the verified formulas. The only Lean-required side condition is Δx_i ≠ 0, which is implicit in the cell width and does not affect the qualitative exact-but-unclosed claim. The derivation is not kernel-verified, but the item does not overclaim a Lean proof; its explanation is consistent with the verified definitional records.

### c29::qb2::trap — pass_with_gaps (counterexample, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- audit gap **public_evidence_invalid**: 3.32 hk_79ac3562c29c All quantities are modeled as unstructured real scalars, omitting the source's T = T(x,t) field dependence.
- audit gap **public_evidence_invalid**: 3.33 hk_f81dacc279e2 Treating both cell-face heat fluxes as unconstrained real scalars with no formal link to temperature, position, time, or cell index.
- semantic gap **semantic_unverified_derivation**: Exact integration of the conservation law over the cell gives the exact relation dT̄_i/dt + (q_{i+1/2} − q_{i−1/2})/Δx_i = 0, but this relation is not closed because the interface fluxes depend on local continuous values not recoverable from the cell average. (3.31, 3.32, 3.33, 3.34, 3.35; blocked)
- audit reason: The trap item's corrected statement uses verified equations 3.31–3.35, and all displayed expressions match the kernel-verified formulas exactly. The reference answer correctly explains that exact cell integration yields an exact but unclosed relation whose interface fluxes depend on local continuous values, so an approximation is required. The only unstated Lean side condition is Δx_i ≠ 0, which is a harmless denominator caveat for this qualitative trap and does not affect the key. No material defect or overclaim was found.

### c29::qb2::tf — pass_with_gaps (trueFalse, 3.9) — coverage: full

- used verified equations: 3.35, 3.33, 3.34, 3.32, 3.31
- semantic gap **semantic_unverified_derivation**: The cell equation is obtained by exact integration of the conservative temperature equation over the cell, so it carries no discretization error. (3.31, 3.33, 3.34, 3.35; blocked)
- semantic gap **semantic_unverified_derivation**: The equation is exact but not closed, because the interface fluxes depend on the local continuous temperature field while the equation is written for the cell average. (3.32, 3.33, 3.34, 3.35; blocked)
- audit reason: The item's statement reproduces the verified finite-volume balance (3.35) exactly, and its supporting claims rest on the verified integrated balance (3.33), cell-average definition (3.34), flux definition (3.32) and local balance (3.31). The qualitative conclusion — exact integration but unclosed because interface fluxes depend on the local continuous field while the equation is for the cell average — is consistent with those verified statements. The only Lean-required side condition (Δx_i ≠ 0) is a standard grid-width condition that cannot change the truth of the qualitative claim, and the remaining source-unclear entries are pure Lean encoding caveats. No material defect found; the derivation is source-supported but not kernel-proved, which is a gap rather than a failure.

### c29::qb2::sc — pass_with_gaps (singleChoice, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- audit gap **public_evidence_invalid**: 3.32 hk_79ac3562c29c All quantities are modeled as unstructured real scalars, omitting the source's T = T(x,t) field dependence.
- audit gap **public_evidence_invalid**: 3.33 hk_a246fe44e001 Interpreting `dint` as denoting `d/dt ∫_{x_{i-1/2}}^{x_{i+1/2}} T dx`; this interpretation is not encoded in Lean.
- audit gap **public_evidence_invalid**: 3.33 hk_f81dacc279e2 Treating both cell-face heat fluxes as unconstrained real scalars with no formal link to temperature, position, time, or cell index.
- semantic gap **semantic_unverified_derivation**: Exact integration of ∂T/∂t + ∂q/∂x = 0 over the cell gives dT̄_i/dt + (q_{i+1/2} − q_{i−1/2})/Δx_i = 0, which is exact but unclosed because the interface fluxes depend on the local continuous field. (3.31, 3.32, 3.33, 3.34, 3.35; blocked)
- audit reason: The item uses verified equations (3.31)–(3.35), and its displayed local balance, flux, cell average, and integrated cell equation match the Lean raw formulas. The keyed option B correctly distinguishes exact integration from closure: the interface fluxes depend on the local continuous field and must be approximated from cell averages. The only Lean-required nonzero-width condition is implicit in the stated cell width and does not affect the qualitative answer; the remaining source-unclear entries are Lean encoding caveats.

### c29::qb2::mc — pass_with_gaps (multiChoice, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- semantic gap **semantic_unverified_derivation**: Exact integration of ∂T/∂t + ∂q/∂x = 0 over the cell gives dT̄_i/dt + (q_{i+1/2} − q_{i−1/2})/Δx_i = 0, which is exact but unclosed because the interface fluxes depend on the local continuous field, not on T̄_i alone. (3.31, 3.32, 3.33, 3.34, 3.35; blocked)
- audit reason: The item uses verified equations (3.31)–(3.35); the displayed conservative equation, flux q = uT − κ_T ∂T/∂x, cell average, and integrated balance all match the Lean raw_latex exactly. The keyed options A, C, D are correct: the cell equation is an exact integral identity, it is unclosed because the interface fluxes depend on the local continuous field rather than on T̄_i alone, and averaging discards sub-Δx_i scales so interface fluxes must be approximated. Option B is correctly rejected. The only Lean caveats are encoding artifacts (scalarized fluxes, definitional wrappers) that do not affect the item's mathematical content; the derivation from (3.31) to (3.35) is not kernel-verified, which is a coverage gap rather than a defect.

### c29::qb3::base1 — pass_with_gaps (qa, 3.9) — coverage: full

- used verified equations: 044, 3.36, 3.37
- semantic gap **semantic_unverified_derivation**: Dividing the exact cell balance by Δt_n and using the definition of the time-averaged flux yields (3.37), which remains exact until a flux scheme is introduced. (044, 3.36, 3.37; changes_requested)
- audit reason: The item uses the verified cell balance (044), the time-averaged flux definition (3.36) and the resulting discrete balance (3.37); all three expressions match the Lean raw_latex exactly, including signs and denominators. The public stem states the cell width Δx_i and the time interval length Δt_n, so the divisions are well defined, and the reference answer correctly notes that the equation is still exact and that approximation enters only when a flux scheme expresses q̂ in terms of cell averages. The only gap is that Lean records these as definitional predicates with semantic_status changes_requested rather than a proved derivation, which is an evidence gap, not a defect in the item.

### qb3::base1::trap — pass_with_gaps (counterexample, 3.9) — coverage: full

- used verified equations: 044, 3.36, 3.37
- audit gap **public_evidence_invalid**: 3.36 hk_32fdf1471d24 No explicit extra hypothesis is added, but universal real division implicitly includes the degenerate dtn = 0 case absent from the source.
- semantic gap **semantic_unverified_derivation**: Substituting ∫q dt = Δt_n q̂ into the exact time-integrated cell balance and dividing by Δt_n yields the discrete averaged-quantity equation, which is still exact; approximation enters only when q̂ is computed from cell averages by a flux scheme. (044, 3.36, 3.37; changes_requested)
- audit reason: The trap item asserts that replacing the time integral by Δt_n q̂ introduces a discretization approximation, and its reference answer correctly refutes this using the verified definition (3.36) together with the verified time-integrated balance (eq044) and discrete balance (3.37). All three expressions match the kernel-verified Lean formulas exactly, and the corrected statement in the reference answer is the verified (3.37). The only unstated Lean side condition is Δx_i ≠ 0, which is a grid-parameter convention and does not affect the truth of the identity claim; the remaining source-unclear entries are Lean encoding caveats. No material defect found.

### qb3::base1::tf — pass_with_gaps (trueFalse, 3.9) — coverage: full

- used verified equations: 3.36, 3.37, 044
- semantic gap **semantic_unverified_derivation**: The displayed equation is exact as written (obtained from the exact time-integrated cell balance by the identity ∫q dt = Δt_n q̂ and division by Δt_n), and becomes a discretized scheme only once q̂ is approximated in terms of the cell averages T̄. (044, 3.36, 3.37; changes_requested)
- audit reason: The item's equation is exactly (3.37) with q̂ defined by (3.36), and it is algebraically the verified (044) divided by Δt_n using the exact identity ∫q dt = Δt_n q̂; no truncation is involved, so the key 'true' and the rationale are correct. The public statement explicitly assumes Δt_n ≠ 0 and Δx_i ≠ 0, covering the only nonzero-denominator hypotheses required by the used equations (044, 3.36, 3.37). The remaining source_unclear_hypotheses are Lean encoding caveats (scalar integral parameter, totalized division) that do not change the scientific content. The derivation is source-supported but not kernel-proved (semantic review changes_requested), which is a gap, not a defect.

### qb3::base1::sc — pass_with_gaps (singleChoice, 3.9) — coverage: full

- used verified equations: 044, 3.36, 3.37
- audit gap **public_evidence_invalid**: 044 hk_1fbd9a3d0d8e Require the finite-cell width to be positive, or at minimum nonzero: 0 < dx (or dx ≠ 0), so division by Δx_i is faithful to the source.
- audit gap **public_evidence_invalid**: 3.36 hk_32fdf1471d24 No explicit extra hypothesis is added, but universal real division implicitly includes the degenerate dtn = 0 case absent from the source.
- semantic gap **semantic_unverified_derivation**: Substituting the exact identity ∫_{t^n}^{t^{n+1}} q dt = Δt_n q̂ into the cell balance (044) yields the exact averaged equation (3.37); discretization error enters only when q̂ is approximated from the cell averages T̄. (044, 3.36, 3.37; changes_requested)
- audit reason: The item uses the verified cell balance (044), the time-averaged flux definition (3.36) and the averaged discrete balance (3.37); all three expressions match the kernel-verified raw_latex exactly. The only Lean-required side conditions (Δx_i ≠ 0, Δt_n ≠ 0) are stated in the public stem/assumptions, and the remaining source-unclear entries are pure Lean encoding caveats (scalar-parameter identification of the integral) that do not affect the key. Option A is literally correct: the substitution ∫q dt = Δt_n q̂ is an exact identity, so the averaged equation is exact and error enters only when q̂ is approximated from T̄; B, C and D are correctly classified as false by the rationale. No material defect found.

### qb3::base1::mc — pass_with_gaps (multiChoice, 3.9) — coverage: full

- used verified equations: 044, 3.36, 3.37
- audit gap **public_evidence_invalid**: 044 hk_1fbd9a3d0d8e Require the finite-cell width to be positive, or at minimum nonzero: 0 < dx (or dx ≠ 0), so division by Δx_i is faithful to the source.
- semantic gap **semantic_unverified_derivation**: Substituting ∫q dt = Δt_n q̂ and dividing by Δt_n yields (T̄_i^{n+1}−T̄_i^n)/Δt_n + (q̂_{i+1/2}−q̂_{i−1/2})/Δx_i = 0, which is still exact. (044, 3.36, 3.37; changes_requested)
- audit reason: The item uses verified eq044, eq3.36 and eq3.37; the stem's cell balance and time-averaged flux definitions match the verified raw_latex exactly, and option A's derived form matches eq3.37. The stem publicly states Δt_n>0 and Δx_i>0, covering the nonzero-denominator conditions flagged in the Lean records. Option C is a correct qualitative statement about closure by a flux scheme, while B and D are correctly classified as false (the difference of cell averages is exact, and interfaces need not be midpoints). No material missing precondition, wrong expression, or key ambiguity was found; the only gap is that Lean's definitional records do not prove the derivation, which is a harness-tracked gap rather than an item defect.

### c29::qb3::base2 — pass_with_gaps (qa, 3.9) — coverage: full

- used verified equations: 3.37, 3.35, 3.36, 3.34
- audit gap **public_evidence_invalid**: 3.34 hk_adcafda9cd29 dx != 0
- audit gap **public_evidence_invalid**: 3.35 hk_ceb574b3d1bc dx != 0
- audit gap **public_evidence_invalid**: 3.36 hk_32fdf1471d24 No explicit extra hypothesis is added, but universal real division implicitly includes the degenerate dtn = 0 case absent from the source.
- semantic gap **semantic_unverified_derivation**: The time-integrated cell equation (3.37) is obtained by integrating the cell balance (3.35) over [t^n, t^{n+1}] and dividing by Δt_n, using only local Δx_i and Δt_n, so non-uniform grids and time steps are admissible; the only geometric requirement is topological interleaving of nodes and interfaces (each cell bounded by its adjacent interfaces), not midpoint placement. (3.35, 3.36, 3.37, 3.34; blocked)
- audit reason: The item's displayed equation is literally the kernel-verified (3.37), and its narrative uses the verified (3.35), (3.36), (3.34) forms without alteration. The public stem explicitly states the only preconditions the formulas need — positive cell widths Δx_i and positive time steps Δt_n — covering the Lean-required nonzero denominators (hdx, dtn≠0). The remaining source_unclear_hypotheses for 3.36 are Lean encoding caveats (scalar qint, totalized division) that do not affect the qualitative claim about non-uniform grids and topological interleaving. No derivation is overclaimed as Lean-proved; the semantic-review status is changes_requested, so kernel_verified_derivation is false, which is a gap rather than a defect.

### qb3::base2::trap — pass_with_gaps (counterexample, 3.9) — coverage: full

- used verified equations: 3.33, 3.34, 3.35, 3.36, 3.37
- audit gap **public_evidence_invalid**: 3.34 hk_adcafda9cd29 dx != 0
- audit gap **public_evidence_invalid**: 3.35 hk_ceb574b3d1bc dx != 0
- audit gap **public_evidence_invalid**: 3.36 hk_32fdf1471d24 No explicit extra hypothesis is added, but universal real division implicitly includes the degenerate dtn = 0 case absent from the source.
- semantic gap **semantic_unverified_derivation**: The time-integrated cell equation uses only the local cell width Δx_i and local interval Δt_n, so non-uniform grids and time steps are admissible and interfaces need only be topologically interleaved with nodes, not placed at midpoints. (3.33, 3.34, 3.35, 3.36, 3.37; blocked)
- audit reason: This is a deliberately false trap item: the quoted equation is exactly the verified discrete balance (3.37), and the reference answer correctly rejects the claim that uniformity and midpoint interfaces are required. The correction is consistent with the verified definitional records (3.33)–(3.37), and the public assumptions state positive cell widths and time-step lengths, covering the nonzero-denominator conditions. The remaining Lean caveats are pure encoding artifacts (scalar placeholders for integrals and fluxes) and do not affect the item's key. No material defect found.

### qb3::base2::tf — pass_with_gaps (trueFalse, 3.9) — coverage: full

- used verified equations: 3.37, 3.35, 3.36, 3.33, 3.34
- audit gap **public_evidence_invalid**: 3.34 hk_adcafda9cd29 dx != 0
- audit gap **public_evidence_invalid**: 3.35 hk_ceb574b3d1bc dx != 0
- audit gap **public_evidence_invalid**: 3.36 hk_32fdf1471d24 No explicit extra hypothesis is added, but universal real division implicitly includes the degenerate dtn = 0 case absent from the source.
- semantic gap **semantic_unverified_derivation**: The derivation of the time-integrated finite-volume equation (3.37) uses only the local cell width Δx_i and local interval length Δt_n, so it remains valid for non-uniform grids and time steps provided nodes and interfaces are topologically interleaved. (3.37, 3.35, 3.36, 3.33, 3.34; blocked)
- audit reason: The item is a true/false statement whose displayed equation is exactly the verified (3.37), and whose rationale invokes only the verified local quantities Δx_i (3.35/3.34) and Δt_n (3.36) plus the topological interleaving of interfaces (3.33). The public assumptions explicitly state positive cell widths and positive time steps, covering the nonzero-denominator hypotheses (hdx, Δt_n≠0) that the Lean records require. The remaining source_unclear_hypotheses are pure Lean encoding caveats (scalar integrals/fluxes) that do not affect the scientific claim. The derivation is not kernel-verified under a semantically reviewed formalization, but the item does not overclaim Lean proof, so this is a coverage gap rather than a defect.

### qb3::base2::sc — pass_with_gaps (singleChoice, 3.9) — coverage: full

- used verified equations: 3.37, 3.33, 3.34, 3.35, 3.36
- semantic gap **semantic_unverified_derivation**: The derivation of the time-integrated finite-volume equation uses only local lengths Δx_i and Δt_n and the topological ordering of nodes and interfaces; uniformity and midpoint placement are not required. (3.33, 3.34, 3.35, 3.36, 3.37; blocked)
- audit reason: The stem's equation matches verified (3.37), and the verified definitions (3.33)–(3.36) use only local cell widths, local time steps, and adjacent interface indices, with no uniformity or midpoint condition. Option C correctly states the topological interleaving requirement, while A, B, and D impose conditions not present in the verified formulas. The nonzero-denominator side conditions are not stated publicly, but they are implicit in the physical grid/time-step setup and do not affect the qualitative answer or make any option false or non-unique.

### qb3::base2::mc — pass_with_gaps (multiChoice, 3.9) — coverage: full

- used verified equations: 3.37, 3.35, 3.36, 3.33, 3.34
- audit gap **public_evidence_invalid**: 3.34 hk_adcafda9cd29 dx != 0
- audit gap **public_evidence_invalid**: 3.35 hk_ceb574b3d1bc dx != 0
- audit gap **public_evidence_invalid**: 3.36 hk_32fdf1471d24 No explicit extra hypothesis is added, but universal real division implicitly includes the degenerate dtn = 0 case absent from the source.
- semantic gap **semantic_unverified_derivation**: The derivation of the time-integrated finite-volume balance uses only the local lengths Δx_i and Δt_n, so non-uniform cell widths and time steps are admissible (options A and B). (3.33, 3.34, 3.35, 3.36, 3.37; blocked)
- semantic gap **semantic_unverified_derivation**: The only geometric requirement is that nodes and interfaces be topologically interleaved so each cell is bounded by its adjacent interfaces (option D), and interface positions need not be midpoints (option C false). (3.33, 3.34; blocked)
- audit reason: The stem's equation is exactly the verified (3.37), and the item's claims rest on the verified definitional records (3.33)–(3.37), all of which use only local Δx_i and Δt_n with no uniformity or midpoint requirement. The public assumptions explicitly state positive cell widths and time steps and the interleaving of nodes and interfaces, covering the Lean-required nonzero denominators (hdx) and the topological condition behind option D. Options A, B, D are correct and C is correctly rejected, matching the key. The only gaps are that Lean's derivations from (3.31) are not formalized and several records carry changes_requested/blocked semantic status, which is an evidence gap rather than a defect in the item.

### c29::qb4::base — pass_with_gaps (qa, 3.9) — coverage: full

- used verified equations: 3.37, 3.36, 3.35
- semantic gap **semantic_unverified_derivation**: Summing the equations of cells i−1 and i cancels the shared interface flux q̂_{i−1/2}, leaving only outer-boundary fluxes, implying local conservation of heat between the two cells. (3.37, 3.35; changes_requested)
- audit reason: The item's update is exactly verified equation (3.37) multiplied by Δx_i Δt_n, with the sign convention of (3.35) and the time-averaged flux of (3.36). The cancellation of q̂_{i−1/2} between cells i−1 and i is a direct algebraic consequence of the shared, uniquely defined interface flux and common time step, and the physical interpretation (local conservation, no net heat exchange between the two cells) is correct. The only Lean-required side condition (Δx_i ≠ 0) is irrelevant because the item uses the undivided form, and the remaining source_unclear_hypotheses are Lean encoding caveats. No material defect found.

### c29::qb4::trap — pass_with_gaps (counterexample, 3.9) — coverage: full

- used verified equations: 3.37, 3.36, 3.35
- semantic gap **semantic_unverified_derivation**: Adding the cell i−1 and cell i updates cancels the shared interface flux −Δt_n q̂_{i-1/2} + Δt_n q̂_{i-1/2} exactly, leaving only the outer fluxes, so the scheme is locally conservative. (3.37, 3.36; changes_requested)
- audit reason: The trap statement is intentionally false and the reference answer correctly identifies the error: (3.37) with the time-averaged interface flux (3.36) assigns one value q̂_{i-1/2} to the shared face, so the −Δt_n q̂_{i-1/2} term in cell i−1 and the +Δt_n q̂_{i-1/2} term in cell i cancel exactly when the two updates are added, leaving only the outer fluxes. The item's update equation matches (3.37) after multiplying by Δx_i Δt_n, and the corrected expression in the reference answer matches the verified formula. The only Lean-required hypotheses (Δx_i ≠ 0, Δt_n ≠ 0) are irrelevant to the cancellation argument, which holds for any common Δt_n and any cell widths, so their absence from the public stem is not material. No overclaim of Lean verification is made.

### c29::qb4::tf — pass_with_gaps (trueFalse, 3.9) — coverage: full

- used verified equations: 3.35, 3.36, 3.37
- semantic gap **semantic_unverified_derivation**: Adding the cell i−1 and cell i equations eliminates the shared interface flux q̂_{i-1/2} exactly, leaving only the outer-interface fluxes. (3.35, 3.36, 3.37; changes_requested)
- audit reason: The item's update equation is exactly (3.37) multiplied by Δx_i Δt_n, and the shared-flux cancellation follows by elementary algebra from the verified finite-volume balance (3.35)/(3.37) with the time-averaged flux (3.36). The statement explicitly assumes the shared single flux value and the common time step Δt_n, which are the only conditions the cancellation needs; the Lean side conditions (Δx≠0, Δt_n≠0) are not material because the item never divides by them. No expression mismatch, missing material precondition, or overclaim is present, so the true key is correct.

### c29::qb4::sc — pass_with_gaps (singleChoice, 3.9) — coverage: full

- used verified equations: 3.37, 044
- semantic gap **semantic_unverified_derivation**: Adding the equations for cells i−1 and i cancels the shared interface flux q̂_{i−1/2}, leaving only the outer fluxes q̂_{i−3/2} and q̂_{i+1/2}. (3.37, 044; changes_requested)
- audit reason: The item's update equation is exactly the multiplied form of the kernel-verified finite-volume balance (3.37) (and of the time-integrated balance 044), with matching signs. Summing the i−1 and i equations cancels the shared q̂_{i−1/2} term and leaves q̂_{i−3/2} and q̂_{i+1/2}, so key B is correct and the rationale correctly classifies A, C, D. The only Lean-required side condition (Δx_i ≠ 0) is not exercised because the item works with the undivided form, so its omission is not material. No overclaim: the item asserts only the elementary algebraic cancellation, not a Lean-proved derivation.

### c29::qb4::mc — pass_with_gaps (multiChoice, 3.9) — coverage: full

- used verified equations: 3.35, 3.36, 3.37
- semantic gap **semantic_unverified_derivation**: The flux q̂_{i-1/2} appears with opposite signs in the equations for cells i−1 and i, so it cancels when those two equations are added. (3.35, 3.37; changes_requested)
- semantic gap **semantic_unverified_derivation**: The cancellation of shared interface fluxes requires the two adjacent cells to be advanced with the same time step Δt_n. (3.35, 3.36, 3.37; changes_requested)
- audit reason: The item's update is exactly the Δx_i·Δt_n multiple of the verified finite-volume balance (3.35)/(3.37) with time-averaged interface fluxes (3.36), and the signs match. Options A, C and D are correct consequences of the shared, single-valued interface flux and the common time step; B is correctly identified as false. The only Lean-required side condition (Δx_i ≠ 0) is a harmless denominator caveat that does not affect the qualitative cancellation claims, and the remaining source-unclear entries are pure Lean encoding artifacts.

### c29::qb5::base — pass_with_gaps (qa, 3.9) — coverage: full

- used verified equations: 3.31, 3.33, 3.35, 3.38
- audit gap **public_evidence_invalid**: 3.33 hk_a246fe44e001 Interpreting `dint` as denoting `d/dt ∫_{x_{i-1/2}}^{x_{i+1/2}} T dx`; this interpretation is not encoded in Lean.
- audit gap **public_evidence_invalid**: 3.38 hk_9d2e317e2c00 `dintdt` is stipulated to be an arbitrary real scalar representing d/dt∫T dx, without any formal link to T, time differentiation, or the interval endpoints.
- audit gap **public_evidence_invalid**: 3.38 hk_ae0919a4f178 `qL` and `qR` are arbitrary real scalars with no modeled connection to the specified boundary fluxes.
- semantic gap **semantic_unverified_derivation**: Summing the cell balances over all cells cancels interior interface fluxes pairwise and yields the global budget d/dt∫T dx = q_{1/2} − q_{m+1/2}. (3.33, 3.35, 3.38; blocked)
- audit reason: The item uses the verified local balance (3.31), cell balance (3.33/3.35), and domain-integrated balance (3.38); all displayed expressions match the verified formulas, including the sign convention q_{1/2} − q_{m+1/2}. The telescoping cancellation argument is source-supported and does not assert a stronger claim than the verified endpoint balance. The only Lean-required side condition is Δx_i ≠ 0 for the divided form, which is immaterial because the item's derivation multiplies by Δx_i and the final integral budget does not depend on division. No material missing precondition, key ambiguity, or overclaim is present.

### c29::qb5::trap — pass_with_gaps (counterexample, 3.9) — coverage: full

- used verified equations: 3.35, 3.38
- semantic gap **semantic_unverified_derivation**: Summing the cell equations (3.35) over i=1..m cancels every interior interface flux pairwise (each q_{i+1/2} appears with opposite signs in adjacent cells), leaving only q_{1/2} and q_{m+1/2}, hence d/dt∫_{x_{1/2}}^{x_{m+1/2}} T dx = q_{1/2} − q_{m+1/2} (3.38), for any uniquely defined interface flux estimate. (3.35, 3.38; blocked)
- audit reason: The item is a trap/counterexample whose corrected claim is exactly verified eq. 3.38, obtained by telescoping the verified cell balance 3.35; the reference answer's expressions match the Lean raw_latex in signs and factors. The only Lean-required hypothesis on the used equations is Δx_i ≠ 0, which is immaterial here because the item's claim is about the algebraic cancellation of interface fluxes and never evaluates a division by Δx_i. The remaining source_unclear_hypotheses for 3.38 are pure Lean encoding caveats (scalar parameters standing for d/dt∫T dx and the boundary fluxes), not scientific preconditions. No overclaim: the item does not assert that Lean proved the telescoping, only the textbook-level algebraic fact.

### c29::qb5::tf — pass_with_gaps (trueFalse, 3.9) — coverage: full

- used verified equations: 3.33, 3.38
- semantic gap **semantic_unverified_derivation**: Summing the cell equations over all cells cancels every interior interface flux pairwise and leaves the global budget d/dt∫_{x_{1/2}}^{x_{m+1/2}} T dx = q_{1/2} - q_{m+1/2}. (3.33, 3.38; blocked)
- audit reason: The true/false statement uses the verified integrated cell balance (3.33) and domain-integrated balance (3.38), and both displayed expressions match the Lean raw formulas exactly. The public statement explicitly supplies the key cancellation premise that each interface flux is a single unique value shared by adjacent cells. The telescoping derivation is elementary and source-supported, though not kernel-certified as a derivation because the relevant Lean records are definitional with changes_requested/blocked semantic reviews. No material expression, precondition, key, or overclaim defect is present.

### c29::qb5::sc — pass_with_gaps (singleChoice, 3.9) — coverage: full

- used verified equations: 3.33, 3.38
- audit gap **public_evidence_invalid**: 3.38 hk_9d2e317e2c00 `dintdt` is stipulated to be an arbitrary real scalar representing d/dt∫T dx, without any formal link to T, time differentiation, or the interval endpoints.
- semantic gap **semantic_unverified_derivation**: Summing the cell balances (3.33) over i=1..m cancels interior interface fluxes pairwise and leaves d/dt∫_{x_{1/2}}^{x_{m+1/2}} T dx = q_{1/2} - q_{m+1/2}, which is conserved when q_{1/2}=q_{m+1/2}=0. (3.33, 3.38; blocked)
- audit reason: The item's keyed option A reproduces the kernel-verified domain balance (3.38) exactly, and the summation step relies on the verified cell balance (3.33) with the same sign convention; the public stem states the shared-flux condition that makes interior fluxes cancel. Distractors B (sign reversal), C (false claim that boundary fluxes cancel) and D (sum instead of difference) are correctly classified by the rationale. The only Lean caveats are scalar-encoding artifacts (dintdt, qL/qR as unconstrained reals), which do not affect the scientific truth of the keyed statement; the derivation is not kernel-certified (semantic review changes_requested/blocked), which is a coverage gap rather than a defect.

### c29::qb5::mc — pass_with_gaps (multiChoice, 3.9) — coverage: full

- used verified equations: 3.33, 3.35, 3.38
- audit gap **public_evidence_invalid**: 3.33 hk_f81dacc279e2 Treating both cell-face heat fluxes as unconstrained real scalars with no formal link to temperature, position, time, or cell index.
- audit gap **public_evidence_invalid**: 3.38 hk_ae0919a4f178 `qL` and `qR` are arbitrary real scalars with no modeled connection to the specified boundary fluxes.
- semantic gap **semantic_unverified_derivation**: Summing the cell equations over all cells cancels every interior interface flux pairwise, leaving only the boundary fluxes q_{1/2} and q_{m+1/2} (option A). (3.33, 3.35; changes_requested)
- semantic gap **semantic_unverified_derivation**: The global budget is d/dt∫_{x_{1/2}}^{x_{m+1/2}} T dx = q_{1/2} - q_{m+1/2}, so total heat is conserved when the domain is insulated (option B). (3.38; blocked)
- semantic gap **semantic_unverified_derivation**: The global budget holds for any flux evaluation, provided each interface flux is uniquely defined (option D), and does not require a particular consistent flux formula (option C false). (3.33, 3.35, 3.38; blocked)
- audit reason: The item's summation argument rests on the verified finite-volume balances (3.33)/(3.35) and the verified domain-integrated balance (3.38), and options A, B and D reproduce those expressions exactly (including the sign convention q_{1/2} - q_{m+1/2}). The only Lean-required side condition (nonzero cell width) is satisfied by the public statement of nondegenerate cells, and the remaining source_unclear_hypotheses are pure Lean encoding caveats that do not affect the algebraic cancellation or the key. The keyed set {A, B, D} is consistent with the rationale, and C is correctly rejected because no flux formula is needed. No material defect found; the derivation is not kernel-proved (semantic reviews are changes_requested/blocked), which is a coverage gap rather than an error.

### c30::qb1::base — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.1
- audit gap **public_evidence_invalid**: 4.1 hk_b2b19b1ed9db Each turbulent velocity variable u is defined as the sum of its mean <u> and its fluctuation u'.
- audit gap **public_evidence_invalid**: 4.1 hk_af2f6ab5a82b <u'> = 0 by definition of the averaging operation.
- audit reason: The item is a qualitative definitional question about the Reynolds decomposition. Its stated decomposition u=⟨u⟩+u′ and zero-mean fluctuation condition match verified equation 4.1 and its explicit assumptions. The time-averaging convention is described qualitatively and does not assert a formula or derivation beyond the verified definitional content.

### c30::qb1::sc — pass_with_gaps (singleChoice, 4.1) — coverage: full

- used verified equations: 4.1
- audit gap **public_evidence_invalid**: 4.1 hk_af2f6ab5a82b <u'> = 0 by definition of the averaging operation.
- audit reason: The item is a conceptual single-choice question about the Reynolds decomposition (4.1): the keyed option A states u = ⟨u⟩ + u′ with ⟨u′⟩ = 0 and the intermediate averaging-interval convention, matching the verified definitional record and its explicit assumptions. Distractors B, C, D are correctly classified as false by the rationale (nonzero fluctuation mean, instantaneous mean, and over-long interval respectively). No formula beyond (4.1) is used, so the blocked/changes_requested status of the momentum-equation records (4.3–4.6, 005) is irrelevant here, and no material precondition is missing from the public stem.

### c30::qb1::mc — pass_with_gaps (multiChoice, 4.1) — coverage: full

- used verified equations: 4.1
- audit gap **public_evidence_invalid**: 4.1 hk_af2f6ab5a82b <u'> = 0 by definition of the averaging operation.
- audit reason: The item is a qualitative multiple-choice question about the Reynolds decomposition. Its only mathematical expression, u = ⟨u⟩ + u′, matches verified equation (4.1), and the two explicit definitional hypotheses for (4.1) are stated in the public stem/options. Options A, B, and C are consistent with the verified definition and standard temporal-averaging interpretation, while D is correctly rejected. No material missing precondition, expression mismatch, or overclaim is present.

### c30::qb2::base1 — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.1, 4.2
- semantic gap **semantic_unverified_derivation**: Expanding uv and applying linearity, idempotence/fixedness of mean fields, and zero-mean fluctuations yields ⟨uv⟩ = ⟨u⟩⟨v⟩ + ⟨u′v′⟩, so ⟨uv⟩ ≠ ⟨u⟩⟨v⟩ in general. (4.1, 4.2; changes_requested)
- audit reason: The item uses verified equations 4.1 and 4.2. Its decomposition and final identity ⟨uv⟩ = ⟨u⟩⟨v⟩ + ⟨u′v′⟩ match the verified raw formulas exactly, and the public stem explicitly states linearity, idempotence/fixedness of mean fields, extraction of mean fields from averages, and zero-mean fluctuations, covering all required hypotheses for 4.2. The derivation is supported by the source and the verified expression; the only gap is that the Lean record for 4.2 is not fully semantically reviewed, which is an evidence gap rather than a defect in the item.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.2
- audit gap **public_evidence_invalid**: 4.2 hk_b2f93ecf98c8 \langle \langle u \rangle \langle v \rangle \rangle = \langle u \rangle \langle v \rangle and \langle \langle u \rangle v ^ {\prime} \rangle = \langle u \rangle \langle v ^ {\prime} \rangle, with the analogous identity for \langle v \rangle u ^ {\prime}.
- semantic gap **semantic_unverified_derivation**: Expanding uv = (⟨u⟩+u′)(⟨v⟩+v′), averaging term by term, and using ⟨u′⟩=⟨v′⟩=0 and mean-field extraction gives ⟨uv⟩ = ⟨u⟩⟨v⟩ + ⟨u′v′⟩, so the stated equality ⟨uv⟩ = ⟨u⟩⟨v⟩ fails whenever ⟨u′v′⟩ ≠ 0. (4.2; changes_requested)
- audit reason: The trap item's corrected identity ⟨uv⟩ = ⟨u⟩⟨v⟩ + ⟨u′v′⟩ matches verified equation 4.2 exactly, and the reference answer correctly identifies the dropped covariance term as the flaw. All hypotheses required by 4.2 (linearity, zero-mean fluctuations, mean-field invariance/extraction) are stated in the public stem, and 4.2's semantic review passed. No material defect found.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.1) — coverage: full

- used verified equations: 4.1, 4.2
- semantic gap **semantic_unverified_derivation**: Expanding uv under Reynolds decomposition, applying linear averaging and mean-field extraction, and using zero-mean fluctuations makes the cross terms vanish and yields ⟨uv⟩ = ⟨u⟩⟨v⟩ + ⟨u′v′⟩. (4.1, 4.2; changes_requested)
- audit reason: The item uses the verified Reynolds decomposition (4.1) and product-average identity (4.2). Its final expression matches 4.2 exactly, and the public statement explicitly supplies linearity, mean-field invariance/extraction, and zero-mean fluctuations, which are the conditions needed for the cross terms to vanish. No material missing premise, expression mismatch, or key contradiction was found.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.1) — coverage: full

- used verified equations: 4.2
- semantic gap **semantic_unverified_derivation**: Expanding uv with the Reynolds decomposition and averaging term by term gives ⟨uv⟩ = ⟨u⟩⟨v⟩ + ⟨u′v′⟩, with cross terms vanishing because ⟨u′⟩ = ⟨v′⟩ = 0. (4.2; changes_requested)
- audit reason: The item uses only verified equation 4.2, and the keyed option B exactly matches the verified identity ⟨uv⟩ = ⟨u⟩⟨v⟩ + ⟨u′v′⟩. The public stem explicitly states linear averaging, mean-field invariance/pull-out, and zero-mean fluctuations, covering all required hypotheses for 4.2. The rationale correctly classifies the distractors, and equation 4.2 has passed semantic review with a kernel-verified derivation.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.1) — coverage: full

- used verified equations: 4.1, 4.2
- semantic gap **semantic_unverified_derivation**: Expanding uv with the Reynolds decomposition, applying linearity and mean-field extraction, and using zero-mean fluctuations yields <uv>=<u><v>+<u'v'>; the cross terms vanish because <u'>=<v'>=0. (4.1, 4.2; changes_requested)
- audit reason: The item uses only the verified Reynolds decomposition (4.1) and product-average identity (4.2). Option A matches (4.2) exactly, option B correctly identifies the zero-mean fluctuation reason the cross terms vanish, and option C is the general statement that <uv> need not equal <u><v> because <u'v'> is generally nonzero. Option D is correctly rejected since the identity holds without requiring uncorrelated fluctuations. All relevant averaging hypotheses are stated in the public stem, and no material precondition or key defect is present.

### c30::qb2::base2 — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.3, 4.4
- semantic gap **semantic_unverified_derivation**: Averaging the flux-form x-momentum equation term by term and commuting the average with derivatives gives equation (4.3). (4.3; blocked)
- semantic gap **semantic_unverified_derivation**: Applying the product-average identity to ⟨uu⟩, ⟨vu⟩, and ⟨wu⟩ and moving the fluctuation-correlation terms to the right-hand side yields equation (4.4). (4.4; changes_requested)
- audit reason: The item uses verified equations (4.3) and (4.4), and the reference answer's expressions match the verified raw_latex term by term, including signs, Coriolis terms, pressure gradient, viscosity, and the three Reynolds-stress divergence terms. The public stem explicitly states incompressibility, sufficient differentiability, linear/idempotent/derivative-commuting averaging, mean-field extraction, the product-average rule, zero mean fluctuations, and ρ0≠0 with constants independent of the averaging variable, so no material precondition is missing. The Lean semantic reviews for (4.3) and (4.4) are blocked/changes_requested and the theorems assume scalarized/downstream premises, so kernel_verified_derivation is false; this is an evidence gap rather than a defect in the item's mathematical content. No overclaim, key ambiguity, or expression error is present.

### qb2::base2::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.3, 4.4, 4.2, 4.1
- audit gap **public_evidence_invalid**: 4.3 hk_920dd2b1d35e \frac{du}{dt} = \frac{\partial u}{\partial t} + u\frac{\partial u}{\partial x} + v\frac{\partial u}{\partial y} + w\frac{\partial u}{\partial z}
- semantic gap **semantic_unverified_derivation**: Averaging the flux-form x-momentum equation gives (4.3), and expanding the convective products via the product-average rule yields (4.4) with the three Reynolds-stress divergence terms on the right-hand side. (4.3, 4.4, 4.2; blocked)
- audit reason: The trap item's corrected claim matches the kernel-verified expressions of (4.3) and (4.4): the three Reynolds-stress divergence terms −∂⟨u′u′⟩/∂x − ∂⟨u′v′⟩/∂y − ∂⟨u′w′⟩/∂z appear on the right-hand side, and the product-average identity (4.2) justifies the expansion. The public stem states all relevant preconditions (incompressibility, linear idempotent averaging commuting with derivatives, mean-field extraction, zero-mean fluctuations, product-average rule, ρ0≠0, constant coefficients, sufficient differentiability). The Lean derivations are not semantically verified (blocked/changes_requested, with downstream equations assumed), so kernel_verified_derivation is false, but the item does not overclaim Lean proof and the source-supported derivation is correct; no material defect.

### qb2::base2::tf — pass_with_gaps (trueFalse, 4.1) — coverage: full

- used verified equations: 4.4, 4.3, 4.2, 4.1
- semantic gap **semantic_unverified_derivation**: Averaging the flux-form x-momentum equation (4.3) and expanding the three convective products with the product-average identity yields (4.4), i.e. the original form plus the three Reynolds-stress divergence terms on the right-hand side. (4.4, 4.3, 4.2, 4.1; blocked)
- audit reason: The item's statement uses verified equations 4.1–4.4; the three Reynolds-stress divergence terms with minus signs match the verified raw_latex of (4.4) exactly, and the public statement explicitly supplies the incompressibility, Reynolds decomposition, zero-mean fluctuations, product-average rule, linear/idempotent averaging commuting with derivatives, mean-field extraction identities, constant coefficients with ρ0≠0, and sufficient differentiability. All relevant required hypotheses are stated in the public text; the remaining Lean entries are pure proof-structure caveats. The derivation is source-supported but not kernel-verified (semantic review changes_requested/blocked, Lean assumes the decomposed equation), which is a semantic/evidence gap rather than a material defect in the item as written.

### qb2::base2::sc — pass_with_gaps (singleChoice, 4.1) — coverage: full

- used verified equations: 4.4, 4.2, 4.1
- semantic gap **semantic_unverified_derivation**: Splitting ⟨uu⟩, ⟨vu⟩, ⟨wu⟩ via the product-average rule and moving the fluctuation covariances to the right-hand side yields the three terms in option A with minus signs. (4.4, 4.2, 4.1; changes_requested)
- audit reason: The keyed option A reproduces verbatim the three fluctuation-covariance divergence terms on the right-hand side of kernel-verified equation (4.4), with the correct minus signs and derivative directions; the stem's product-average rule and Reynolds decomposition match verified (4.2) and (4.1). The public stem states all the preconditions the item relies on: incompressibility, zero-mean fluctuations, linear idempotent averaging commuting with derivatives, mean-field factorization, the product-average rule, constant f, f_*, ρ0≠0, ν, and sufficient differentiability. Distractors B (wrong pairs), C (wrong sign) and D (mean-product terms already on the left) are correctly classified by the rationale. The Lean derivation of (4.4) is not kernel-verified (semantic review changes_requested, flux decompositions assumed), which is a recorded evidence gap rather than a defect in the item.

### qb2::base2::mc — pass_with_gaps (multiChoice, 4.1) — coverage: full

- used verified equations: 4.3, 4.4, 4.2, 4.1
- audit gap **public_evidence_invalid**: 4.3 hk_920dd2b1d35e \frac{du}{dt} = \frac{\partial u}{\partial t} + u\frac{\partial u}{\partial x} + v\frac{\partial u}{\partial y} + w\frac{\partial u}{\partial z}
- semantic gap **semantic_unverified_derivation**: Averaging the flux-form x-momentum equation term by term gives (4.3). (4.3; blocked)
- semantic gap **semantic_unverified_derivation**: Expanding the convective products and moving the fluctuation covariances to the right-hand side yields the three Reynolds-stress divergences of (4.4). (4.4, 4.2; changes_requested)
- audit reason: The item is a multi-choice question about the averaged x-momentum equation. Option A reproduces the verified (4.3) exactly, option B reproduces the three fluctuation-covariance divergences of the verified (4.4) with the correct minus signs, and option C is a correct structural restatement; option D is correctly identified as false since zero-mean fluctuations do not imply zero covariance. The public stem states all the preconditions the used equations rely on (incompressibility, linear idempotent averaging commuting with derivatives, mean-field extraction, constant f, f_*, ρ0≠0, ν, zero-mean fluctuations, product-average rule, sufficient differentiability), so no material precondition is missing. The Lean derivations of (4.3)/(4.4) are not kernel-verified (semantic review blocked/changes_requested, premises assumed), but the item asserts no stronger claim than the source-supported derivation, so this is a gap rather than a defect.

### c30::qb3::base1 — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 005, 4.1, 4.2, 4.4
- audit gap **public_evidence_invalid**: 4.1 hk_b2b19b1ed9db Each turbulent velocity variable u is defined as the sum of its mean <u> and its fluctuation u'.
- audit gap **public_evidence_invalid**: 4.1 hk_af2f6ab5a82b <u'> = 0 by definition of the averaging operation.
- audit gap **public_evidence_invalid**: 4.2 hk_cd5552c5ce37 \langle u ^ {\prime} \rangle = 0 and \langle v ^ {\prime} \rangle = 0.
- audit gap **public_evidence_invalid**: 4.4 hk_3190af1ba21a v = ⟨v⟩ + v′ and w = ⟨w⟩ + w′, in addition to u = ⟨u⟩ + u′.
- audit gap **public_evidence_invalid**: 4.4 hk_86e8d7376c53 ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0.
- semantic gap **semantic_unverified_derivation**: Because ν is constant, ν∇²⟨u⟩ can be written as ∂x(ν∂x⟨u⟩)+∂y(ν∂y⟨u⟩)+∂z(ν∂z⟨u⟩), and combining with the three fluctuation-divergence terms gives ∂x(ν∂x⟨u⟩−⟨u′u′⟩)+∂y(ν∂y⟨u⟩−⟨u′v′⟩)+∂z(ν∂z⟨u⟩−⟨u′w′⟩). (005, 4.4; blocked)
- semantic gap **semantic_unverified_derivation**: The quantities −⟨u′u′⟩, −⟨u′v′⟩, −⟨u′w′⟩ are called Reynolds stresses and enter the mean momentum balance as flux-divergence terms analogous to viscous stresses. (005, 4.4; blocked)
- audit reason: The item's reference answer uses verified equations 005, 4.1, 4.2, and 4.4: the grouped flux-divergence expression matches 005 exactly, the Reynolds decomposition and product-average identity match 4.1 and 4.2, and the regrouping of ν∇²⟨u⟩ with the fluctuation divergences is algebraically identical to the RHS of 4.4 under constant ν. All relevant physical and smoothness preconditions (incompressibility, Boussinesq with ρ0≠0, constant ν, linear averaging commuting with derivatives, sufficient smoothness, zero-mean fluctuations) are stated in the public stem/assumptions. The Lean semantic reviews for 005 and 4.4 are blocked/changes_requested, so kernel_verified_derivation is false, but the item makes no overclaim beyond the source-supported algebraic regrouping and terminology; no material defect found.

### qb3::base1::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.4, 005
- audit gap **public_evidence_invalid**: 005 hk_2872ae5c87c3 No field differentiability, derivative existence, averaging operation, or Reynolds-stress relation is supplied.
- audit gap **public_evidence_invalid**: 4.4 hk_3190af1ba21a v = ⟨v⟩ + v′ and w = ⟨w⟩ + w′, in addition to u = ⟨u⟩ + u′.
- audit gap **public_evidence_invalid**: 4.4 hk_86e8d7376c53 ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0.
- audit gap **public_evidence_invalid**: 4.4 hk_eed80174a302 The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a.
- audit gap **public_evidence_invalid**: 4.4 hk_b178b0deffcc The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist.
- semantic gap **semantic_unverified_derivation**: The fluctuation terms are divergences of Reynolds stresses and combine with the viscous term as ∂x(ν∂x⟨u⟩−⟨u′u′⟩)+∂y(ν∂y⟨u⟩−⟨u′v′⟩)+∂z(ν∂z⟨u⟩−⟨u′w′⟩), not by adding undifferentiated correlations to ν∇²⟨u⟩. (4.4, 005; blocked)
- audit reason: This is an intentionally false trap item: the quoted fluctuation terms match verified equation (4.4), and the reference answer's corrected combined form matches the verified flux combinations in equation 005 exactly, including signs. The public assumptions state constant ν, linear averaging commuting with derivatives, zero-mean fluctuations, and sufficient smoothness, covering the relevant hypotheses. The derivation is not kernel-verified (semantic review blocked), but the item does not overclaim Lean proof and the correction is mathematically right, so the item passes with a derivation-evidence gap.

### qb3::base1::tf — pass_with_gaps (trueFalse, 4.1) — coverage: full

- used verified equations: 005, 4.4
- semantic gap **semantic_unverified_derivation**: Because ν is constant, ν∂_z²⟨u⟩ = ∂_z(ν∂_z⟨u⟩); adding −∂_z⟨u′w′⟩ gives ∂_z(ν∂_z⟨u⟩ − ⟨u′w′⟩). (005, 4.4; blocked)
- audit reason: The item's statement is the elementary algebraic combination of the vertical viscous term ν∂_z²⟨u⟩ and the vertical Reynolds-stress term −∂_z⟨u′w′⟩ from the verified x-momentum equation (4.4), and the resulting expression ∂_z(ν∂_z⟨u⟩ − ⟨u′w′⟩) matches the z-component flux combination in verified equation 005 exactly. The only public precondition the combination needs is constant ν, which the statement explicitly gives; smoothness of the fields is a standard regularity caveat that does not affect the truth of the identity. The Lean records for 005 and 4.4 are semantically blocked/changes_requested, so the derivation is not kernel-proved, but the item asserts only the elementary product-rule step, not a stronger claim. No material defect found.

### qb3::base1::sc — pass_with_gaps (singleChoice, 4.1) — coverage: full

- used verified equations: 4.4, 005
- semantic gap **semantic_unverified_derivation**: The averaged x-momentum equation contains ν∂_z²⟨u⟩ − ∂_z⟨u′w′⟩, which with constant ν equals ∂_z(ν∂_z⟨u⟩ − ⟨u′w′⟩), so option B is correct. (4.4, 005; blocked)
- audit reason: The item's keyed option B, ∂_z(ν∂_z⟨u⟩ − ⟨u′w′⟩), matches the verified vertical flux combination in equation 005 and the vertical terms of equation 4.4 (ν∂_z²⟨u⟩ − ∂_z⟨u′w′⟩) under constant ν. The public stem states all relevant preconditions: incompressibility, ρ0 ≠ 0, constant ν, the Reynolds decomposition with zero-mean fluctuations, linearity/derivative-commutation/idempotence/mean-pull-out of the averaging operator, and sufficient differentiability. Distractors A, C, D are correctly rejected for sign or derivative-placement errors. The derivation is not kernel-verified (semantic review changes_requested), but the item makes no overclaim beyond the verified expressions.

### qb3::base1::mc — pass_with_gaps (multiChoice, 4.1) — coverage: full

- used verified equations: 005, 4.4
- semantic gap **semantic_unverified_derivation**: Each Reynolds-stress divergence −∂_i⟨u′u_i′⟩ combines with the corresponding viscous term ∂_i(ν∂_i⟨u⟩) to give ∂_i(ν∂_i⟨u⟩ − ⟨u′u_i′⟩), and the three correlations cannot be summed without spatial derivatives. (005, 4.4; blocked)
- audit reason: The item's keyed options A–C reproduce verbatim the three flux combinations of verified equation 005, and the fluctuation terms in the stem match the Reynolds-stress divergences of verified equation 4.4; option D is correctly rejected because the correlations carry spatial derivatives. The public stem states all relevant preconditions (incompressibility, constant ρ0≠0, constant ν, full Reynolds decomposition with zero-mean fluctuations, linear idempotent averaging commuting with derivatives with mean-field pull-out, and sufficient differentiability), so no material premise is missing. The remaining source-unclear hypotheses are Lean encoding caveats (scalarized derivative parameters, definitional wraps, assumed product-average premises) that do not affect the item's truth or key. The derivation is not kernel-verified as a derivation because the semantic reviews are blocked/changes_requested, but the item asserts no stronger claim than the verified expressions support.

### c30::qb3::base2 — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 005
- semantic gap **semantic_unverified_derivation**: The Reynolds stresses enter the mean momentum equation as additional stresses, and the averaged turbulent flow behaves as a non-Newtonian fluid because the turbulent stress is not proportional to the mean strain rate in Newtonian form. (4.4, 005; blocked)
- semantic gap **semantic_unverified_derivation**: Applying the same Reynolds averaging to the y- and z-momentum equations yields the corresponding averaged equations with Reynolds-stress terms −⟨u′v′⟩, −⟨v′v′⟩, −⟨v′w′⟩ and −⟨u′w′⟩, −⟨v′w′⟩, −⟨w′w′⟩. (4.5, 4.6; blocked)
- audit reason: The item is qualitative but uses the verified Reynolds decomposition, product-average identity, averaged momentum equations, and Reynolds-stress flux terms. Its listed Reynolds-stress terms match equations 4.4–4.6 and 005, and the public stem states the relevant incompressibility, Boussinesq/ρ0≠0, constant-ν, smoothness, linearity, derivative-commutation, idempotence, mean-field factorization, zero-mean fluctuation, and material-derivative conditions. The Lean semantic reviews are not passed, so the averaging derivations are not kernel-verified as derivations, but the item does not overclaim that Lean proved them and its qualitative non-Newtonian interpretation is consistent with the verified expressions.

### qb3::base2::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.4, 4.5, 4.6, 005
- audit gap **public_evidence_invalid**: 005 hk_2872ae5c87c3 No field differentiability, derivative existence, averaging operation, or Reynolds-stress relation is supplied.
- audit gap **public_evidence_invalid**: 4.4 hk_3190af1ba21a v = ⟨v⟩ + v′ and w = ⟨w⟩ + w′, in addition to u = ⟨u⟩ + u′.
- audit gap **public_evidence_invalid**: 4.4 hk_86e8d7376c53 ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0.
- audit gap **public_evidence_invalid**: 4.4 hk_eed80174a302 The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a.
- audit gap **public_evidence_invalid**: 4.4 hk_b178b0deffcc The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist.
- audit gap **public_evidence_invalid**: 4.5 hk_f950f0c28b7d Angle brackets denote averaging over turbulent fluctuations.
- audit gap **public_evidence_invalid**: 4.5 hk_c65da2f81ecf u=<u>+u', v=<v>+v', w=<w>+w', with <u'>=<v'>=<w'>=0 and <q'> = 0, so <ab>=<a><b>+<a'b'> for the needed velocity products.
- audit gap **public_evidence_invalid**: 4.5 hk_71bf951e679d Turbulent averaging commutes with temporal and spatial differentiation: <∂q/∂x_i>=∂<q>/∂x_i.
- audit gap **public_evidence_invalid**: 4.5 hk_3349f567543c ∂u/∂x + ∂v/∂y + ∂w/∂z = 0.
- audit gap **public_evidence_invalid**: 4.5 hk_a55e27089a48 The kinematic viscosity coefficient ν is spatially constant.
- audit gap **public_evidence_invalid**: 4.5 hk_099ca05effc1 No differentiability, PDE-domain, or regularity assumptions accompany the partial derivatives appearing in the textbook equation.
- audit gap **public_evidence_invalid**: 4.6 hk_c52a492dc0ff ⟨q′⟩ = 0 and ⟨q⟩ is independent of the turbulent-fluctuation average, so cross terms such as ⟨⟨a⟩ b′⟩ vanish.
- audit gap **public_evidence_invalid**: 4.6 hk_54cea7e8a904 ⟨∂_t q⟩ = ∂_t⟨q⟩ and ⟨∂_{x_i} F⟩ = ∂_{x_i}⟨F⟩ for the smooth fields involved.
- audit gap **public_evidence_invalid**: 4.6 hk_226c479bf7de Linear terms such as f_*u, ∂p/∂z, and ρ average by replacing each field by its mean.
- audit gap **public_evidence_invalid**: 4.6 hk_39efa167d404 ν is spatially constant (or moved inside each derivative by the displayed flux convention), so ν∇²⟨w⟩ can be written as ∂_x(ν∂_x⟨w⟩) + ∂_y(ν∂_y⟨w⟩) + ∂_z(ν∂_z⟨w⟩).
- audit gap **public_evidence_invalid**: 4.6 hk_63014750b705 ρ0 ≠ 0 and the Boussinesq reference-density normalization applies to the pressure-gradient term.
- audit gap **public_evidence_invalid**: 4.6 hk_20b35c1c4c70 rho0 ≠ 0 is required explicitly for the algebraic cancellation of the reference density.
- semantic gap **semantic_unverified_derivation**: Adding Reynolds stresses to viscous stresses does not make the averaged turbulent flow obey the same Newtonian viscous stress law, because the Reynolds stress is a velocity-fluctuation correlation rather than a constant-viscosity mean-strain-rate term. (4.4, 4.5, 4.6, 005; blocked)
- audit reason: The item is a deliberately false trap statement, and its reference answer correctly rejects the claim that Reynolds stresses are Newtonian viscous stresses with the same constant viscosity. The verified equations 4.4, 4.5, 4.6, and 005 show the viscous mean-gradient terms and the fluctuation-correlation stresses as distinct terms, matching the item's correction. The public assumptions state the relevant incompressibility, constant-viscosity, nonzero-reference-density, linear-averaging, derivative-commutation, and smoothness conditions. No material expression, precondition, or key defect was found.

### qb3::base2::tf — pass_with_gaps (trueFalse, 4.1) — coverage: full

- used verified equations: 4.4, 005
- audit gap **public_evidence_invalid**: 005 hk_2872ae5c87c3 No field differentiability, derivative existence, averaging operation, or Reynolds-stress relation is supplied.
- audit gap **public_evidence_invalid**: 4.4 hk_3190af1ba21a v = ⟨v⟩ + v′ and w = ⟨w⟩ + w′, in addition to u = ⟨u⟩ + u′.
- audit gap **public_evidence_invalid**: 4.4 hk_86e8d7376c53 ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0.
- audit gap **public_evidence_invalid**: 4.4 hk_eed80174a302 The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a.
- audit gap **public_evidence_invalid**: 4.4 hk_b178b0deffcc The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist.
- semantic gap **semantic_unverified_derivation**: The averaged momentum equations contain both viscous stresses (e.g. ν∂⟨u⟩/∂z) and Reynolds stresses (e.g. −⟨u′w′⟩), and because the latter are fluctuation correlations rather than mean-gradient viscous stresses, the mean turbulent flow is described as non-Newtonian. (4.4, 005; blocked)
- audit reason: The item is a qualitative true/false statement whose mathematical content is the presence of both viscous and Reynolds-stress terms in the Reynolds-averaged momentum equations. Verified equations (4.4) and 005 confirm exactly the displayed viscous term ν∂⟨u⟩/∂z and Reynolds-stress term −⟨u′w′⟩, and the public assumptions state incompressibility, Boussinesq with ρ0≠0, constant ν, linear averaging commuting with derivatives, and sufficient smoothness. The 'non-Newtonian' characterization is a textbook interpretation rather than a kernel-verified derivation, but it is not contradicted by the verified records and the item makes no stronger formal claim. No material missing precondition or expression mismatch was found.

### qb3::base2::sc — pass_with_gaps (singleChoice, 4.1) — coverage: full

- used verified equations: 4.4, 005
- semantic gap **semantic_unverified_derivation**: Reynolds stresses add to the viscous stresses but do not have the Newtonian viscous form, so the averaged turbulent flow is described as non-Newtonian. (4.4, 005; blocked)
- audit reason: The item is a qualitative single-choice question whose keyed option C is supported by the verified Reynolds-averaged momentum equation (4.4) and the verified flux combinations in record 005: Reynolds stresses appear as additional terms such as $-\langle u'w'\rangle$ and are not proportional to mean-velocity gradients in the Newtonian viscous form. The distractors are correctly classified as false. No material expression, precondition, or key-uniqueness defect was found; the Lean derivation is not semantically verified, but the item does not overclaim a kernel-verified derivation.

### qb3::base2::mc — pass_with_gaps (multiChoice, 4.1) — coverage: full

- used verified equations: 4.4, 4.5, 4.6
- audit gap **public_evidence_invalid**: 4.6 hk_20b35c1c4c70 rho0 ≠ 0 is required explicitly for the algebraic cancellation of the reference density.
- semantic gap **semantic_unverified_derivation**: Reynolds stresses act as additional frictional stresses in the mean momentum balance and are not Newtonian stresses proportional to the mean strain rate with the same constant ν. (4.4; changes_requested)
- semantic gap **semantic_unverified_derivation**: Applying the same averaging procedure to the y- and z-momentum equations yields corresponding averaged equations containing the appropriate Reynolds-stress terms. (4.5, 4.6; blocked)
- audit reason: The item is a qualitative multiple-choice question about the Reynolds stresses and the averaged momentum equations. Its keyed options A, C, and D are consistent with the verified expressions (4.4), (4.5), and (4.6): the fluctuation-correlation divergences appear alongside the viscous terms, are not of Newtonian form proportional to the mean strain rate with the same ν, and the same averaging yields corresponding equations for the y- and z-momentum components. Option B is correctly rejected. The public assumptions state incompressibility, constant ν, linear averaging commuting with derivatives, zero-mean fluctuations, sufficient smoothness, and ρ0 ≠ 0, covering the relevant scientific preconditions. The Lean derivations are not kernel-verified (semantic review blocked/changes_requested), but the item makes no stronger derivation claim than the verified expressions support, so this is a gap rather than a material defect.

### c30::qb4::base1 — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.5
- audit gap **public_evidence_invalid**: 4.5 hk_099ca05effc1 No differentiability, PDE-domain, or regularity assumptions accompany the partial derivatives appearing in the textbook equation.
- semantic gap **semantic_unverified_derivation**: Averaging the y-momentum equation and using ⟨uv⟩=⟨u⟩⟨v⟩+⟨u′v′⟩ (and similarly for vv and wv) gives (4.5), whose diffusive-flux part contains the three Reynolds-stress terms −⟨u′v′⟩, −⟨v′v′⟩, −⟨v′w′⟩. (4.5; blocked)
- audit reason: The item uses only verified equation (4.5), and its reference answer reproduces the verified raw_latex exactly, including the sign of the pressure term on the left and the three grouped viscous-minus-Reynolds-stress divergences; the three Reynolds-stress terms −⟨u′v′⟩, −⟨v′v′⟩, −⟨v′w′⟩ are correctly identified. The public stem states the decisive preconditions: Boussinesq with ρ0≠0, constant ν, zero-mean fluctuations, averaging commuting with derivatives, the product-average identity, and sufficient smoothness. The Lean theorem for (4.5) is a definitional record with semantic review blocked, so kernel_verified_derivation is false, but the item does not overclaim a Lean proof and the source-supported averaging step is the textbook derivation; this is a semantic/evidence gap, not a material defect.

### qb4::base1::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.5
- semantic gap **semantic_unverified_derivation**: Averaging the y-momentum equation produces all three Reynolds-stress divergences $-\partial_x\langle u'v'\rangle-\partial_y\langle v'v'\rangle-\partial_z\langle v'w'\rangle$, grouped with the viscous fluxes in (4.5); the claim that only the y-derivative of $\langle v'v'\rangle$ appears is false. (4.5; blocked)
- audit reason: The item is a trap/counterexample: the displayed statement is intentionally false, and the reference answer's corrected expression matches the kernel-verified raw_latex of (4.5) exactly, including all three Reynolds-stress divergences and their grouping with the viscous fluxes. The public stem states the Boussinesq approximation with constant $\rho_0\neq 0$ and constant $\nu$, which are the material preconditions for (4.5). The remaining Lean-required hypotheses (Reynolds decomposition, averaging commutation, differentiability) are not needed to decide the item's claim about which terms appear, and the semantic-review entries are Lean encoding caveats. No material defect found.

### qb4::base1::tf — pass_with_gaps (trueFalse, 4.1) — coverage: full

- used verified equations: 4.5
- audit gap **public_evidence_invalid**: 4.5 hk_f950f0c28b7d Angle brackets denote averaging over turbulent fluctuations.
- audit gap **public_evidence_invalid**: 4.5 hk_c65da2f81ecf u=<u>+u', v=<v>+v', w=<w>+w', with <u'>=<v'>=<w'>=0 and <q'> = 0, so <ab>=<a><b>+<a'b'> for the needed velocity products.
- audit gap **public_evidence_invalid**: 4.5 hk_71bf951e679d Turbulent averaging commutes with temporal and spatial differentiation: <∂q/∂x_i>=∂<q>/∂x_i.
- audit gap **public_evidence_invalid**: 4.5 hk_099ca05effc1 No differentiability, PDE-domain, or regularity assumptions accompany the partial derivatives appearing in the textbook equation.
- semantic gap **semantic_unverified_derivation**: Averaging the y-momentum equation and applying ⟨ab⟩=⟨a⟩⟨b⟩+⟨a′b′⟩ to uv, vv, and wv yields the three fluctuation-correlation divergences −∂⟨u′v′⟩/∂x, −∂⟨v′v′⟩/∂y, −∂⟨v′w′⟩/∂z, grouped with the viscous fluxes as in (4.5). (4.5; blocked)
- audit reason: The item's T/F statement concerns only the three Reynolds-stress divergences in the verified equation (4.5), and those terms match the kernel-verified raw_latex exactly, including signs and grouping with the viscous fluxes. The public statement explicitly supplies the Boussinesq/constant-ρ0≠0, constant-ν, Reynolds-decomposition, zero-mean-fluctuation, averaging-commutation, and smoothness conditions that the claim relies on. The Lean derivation for (4.5) is semantically blocked and assumes the scalarized balance, so kernel_verified_derivation is false, but the item does not overclaim a Lean proof; this is a harness gap rather than a material defect.

### qb4::base1::sc — pass_with_gaps (singleChoice, 4.1) — coverage: full

- used verified equations: 4.5
- audit gap **public_evidence_invalid**: 4.5 hk_099ca05effc1 No differentiability, PDE-domain, or regularity assumptions accompany the partial derivatives appearing in the textbook equation.
- semantic gap **semantic_unverified_derivation**: Option A is exactly the RHS diffusive-flux part of the averaged y-momentum equation (4.5), with ⟨u′v′⟩ in x, ⟨v′v′⟩ in y, ⟨v′w′⟩ in z. (4.5; blocked)
- audit reason: The item asks to identify the RHS diffusive-flux part of the averaged y-momentum equation (4.5). Option A reproduces verbatim the three flux-divergence terms of the kernel-verified raw_latex for (4.5), with the correct Reynolds-stress correlations ⟨u′v′⟩, ⟨v′v′⟩, ⟨v′w′⟩ in the x, y, z directions; distractors B, C, D are correctly classified as wrong in the rationale. The public stem states the key preconditions (ρ0≠0, constant ν, zero-mean fluctuations, averaging commuting with derivatives, the product-average identity, smoothness). The Lean semantic review of (4.5) is blocked, so no kernel-verified derivation is claimed, but the item asserts only the displayed expression, which matches; no material defect.

### c30::qb4::base2 — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.6
- semantic gap **semantic_unverified_derivation**: Averaging the z-momentum equation with Reynolds decomposition and derivative-commuting averaging yields (4.6) with the three viscous-minus-Reynolds-stress divergences. (4.6; changes_requested)
- audit reason: The item asks for the Reynolds-averaged z-momentum equation (4.6), and its reference answer reproduces the kernel-verified raw_latex of (4.6) exactly, including the −f_*⟨u⟩ Coriolis term, the −(1/ρ0)∂⟨p⟩/∂z pressure term, the −g⟨ρ⟩ buoyancy term, and the three viscous-minus-Reynolds-stress divergences. All material preconditions the Lean record relies on (ρ0 ≠ 0, constant ν, Boussinesq reference density, zero-mean fluctuations, the product-average identity, and averaging commuting with derivatives) are stated verbatim in the public stem. The remaining source_unclear_hypotheses are Lean encoding caveats (scalarized derivative/closure parameters, auxiliary names sx/sy/sz) that do not alter the scientific content. No material defect found; the derivation is not kernel-proved under a passed semantic review, which is a gap rather than a failure.

### qb4::base2::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.6
- audit gap **public_evidence_invalid**: 4.6 hk_c52a492dc0ff ⟨q′⟩ = 0 and ⟨q⟩ is independent of the turbulent-fluctuation average, so cross terms such as ⟨⟨a⟩ b′⟩ vanish.
- audit gap **public_evidence_invalid**: 4.6 hk_54cea7e8a904 ⟨∂_t q⟩ = ∂_t⟨q⟩ and ⟨∂_{x_i} F⟩ = ∂_{x_i}⟨F⟩ for the smooth fields involved.
- audit gap **public_evidence_invalid**: 4.6 hk_226c479bf7de Linear terms such as f_*u, ∂p/∂z, and ρ average by replacing each field by its mean.
- semantic gap **semantic_unverified_derivation**: In (4.6) the buoyancy term −g⟨ρ⟩ is on the right-hand side, not the left; the left-hand side contains the mean advective divergence, −f_*⟨u⟩, and −(1/ρ0)∂⟨p⟩/∂z; the right-hand side contains −g⟨ρ⟩ plus the three viscous-minus-Reynolds-stress divergences. (4.6; changes_requested)
- audit reason: The item is an intentional trap: it asserts that −g⟨ρ⟩ sits on the left of (4.6), and the reference answer correctly says this is false and reproduces the verified raw_latex of (4.6) with −g⟨ρ⟩ on the right-hand side and the three viscous-minus-Reynolds-stress divergences. All public preconditions the verified equation depends on (ρ0≠0, constant ν, Boussinesq, Reynolds decomposition with zero-mean fluctuations, averaging commuting with derivatives, constant f_* and g) are stated in the public assumptions. The only gaps are Lean encoding caveats (scalarized derivatives, auxiliary scalars) and the semantic review status 'changes_requested', which do not affect the truth of the item's claim.

### qb4::base2::tf — pass_with_gaps (trueFalse, 4.1) — coverage: full

- used verified equations: 4.6
- semantic gap **semantic_unverified_derivation**: Equation (4.6) places $-g\langle\rho\rangle$ on the right-hand side and the three Reynolds-stress terms enter with minus signs inside the directional divergences grouped with the viscous fluxes. (4.6; changes_requested)
- audit reason: The item is a true/false statement about the placement of the buoyancy term and the three Reynolds-stress divergences in the Reynolds-averaged z-momentum equation (4.6). The quoted expressions match the kernel-verified raw_latex of (4.6) exactly, including the minus signs and the grouping with the viscous fluxes. The public statement explicitly states the Boussinesq approximation with constant $\rho_0\neq 0$ and constant $\nu$, covering the material nonzero-denominator and constant-viscosity preconditions. The remaining unstated hypotheses (Reynolds decomposition, averaging commutation, smoothness) are standard background for the textbook equation and do not change the truth of the T/F claim; the Lean semantic review is 'changes_requested' but only for formalization-encoding caveats, not for the displayed expression.

### qb4::base2::sc — pass_with_gaps (singleChoice, 4.1) — coverage: full

- used verified equations: 4.6
- semantic gap **semantic_unverified_derivation**: Option A is the complete right-hand side of the averaged z-momentum equation (4.6). (4.6; changes_requested)
- audit reason: The item uses verified equation (4.6), and option A reproduces its right-hand side exactly: buoyancy $-g\langle\rho\rangle$ plus the three flux divergences with $\langle u'w'\rangle$, $\langle v'w'\rangle$, $\langle w'w'\rangle$. The public stem states all relevant preconditions (Boussinesq, $\rho_0\neq 0$, constant $\nu$, averaging commutation, zero-mean fluctuations, product-average identity, smoothness). Distractors B, C, D are correctly identified as wrong in the rationale. The Lean semantic review is changes_requested only for proof-structure encoding caveats, not for the expression itself.

### qb4::base2::mc — pass_with_gaps (multiChoice, 4.1) — coverage: full

- used verified equations: 4.6
- semantic gap **semantic_unverified_derivation**: The averaged z-momentum equation (4.6) has $-f_*\langle u\rangle$ and $-\frac{1}{\rho_0}\partial\langle p\rangle/\partial z$ on the left, $-g\langle\rho\rangle$ on the right, and the grouped viscous-minus-Reynolds-stress flux terms on the right. (4.6; changes_requested)
- audit reason: The item uses the kernel-verified equation (4.6). Options A, B, and D match its verified raw_latex exactly (signs, $1/\rho_0$, $-g\langle\rho\rangle$ placement, and the grouped $\nu\partial-\langle\cdot\rangle$ flux terms), while C is correctly keyed false because the buoyancy term is on the right-hand side. The public stem states the Boussinesq/constant-$\rho_0\neq0$, constant-$\nu$, derivative-commuting averaging, zero-mean fluctuation, and product-average preconditions; the only unstated item is generic smoothness, which is not material for this structural question. The Lean semantic review of (4.6) is changes_requested, so the derivation is not kernel-verified, but the item asserts no derivation beyond the verified displayed equation, so this is a gap rather than a defect.

### c31::qb1::base — pass_with_gaps (qa, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- audit gap **public_evidence_invalid**: 4.8 hk_bcc5f1ae2f32 In the density equation, molecular diffusion of heat and salt is replaced by dispersion due to unresolved turbulent and subgrid motions.
- semantic gap **semantic_unverified_derivation**: Because the model grid cannot resolve motions shorter than the mesh size, unresolved turbulent and sub-grid motions must be represented through sub-grid scale parameterization so that their aggregate effect on the larger resolved flow is included. (4.7a, 4.7b, 4.7c, 4.8, 4.10; blocked)
- semantic gap **semantic_unverified_derivation**: The primary effect of unresolved motions is dissipation, so the simplest closure replaces molecular viscosity ν by a much larger eddy viscosity defined in terms of turbulence and grid properties, following Boussinesq. (4.7a, 4.7b, 4.7c, 4.10; blocked)
- audit reason: The item is a qualitative conceptual question about sub-grid parameterization and the Boussinesq-type eddy-viscosity closure. Its claims are consistent with the verified eddy-viscosity momentum equations 4.7a–c, the eddy-diffusivity density closure 4.8, and the Smagorinsky grid-dependent eddy viscosity 4.10; no conflicting formula or keyed expression is asserted. The Lean-required hypotheses for those equations are not applicable because the item does not derive or display the equations, only describes the closure qualitatively. The derivation claims are source-supported but not kernel-verified derivations, which is a gap rather than a material defect.

### c31::qb1::trap — pass_with_gaps (counterexample, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- semantic gap **semantic_unverified_derivation**: The simplest closure replaces molecular viscosity ν by a much larger eddy viscosity defined in terms of turbulence and grid properties, not a smaller molecular-only coefficient. (4.7a, 4.7b, 4.7c, 4.8, 4.10; blocked)
- audit reason: The item is an intentionally false trap statement; the reference correction (eddy viscosity much larger than ν, defined by turbulence and grid properties) is consistent with the verified Lean equations 4.7a–c, 4.8, and 4.10. The trap statement itself is deliberately wrong and is correctly identified as such. No material missing precondition affects the qualitative claim, and no overclaim or key contradiction is present. The semantic_review status of the underlying equations is changes_requested/blocked, so kernel_verified_derivation is false, but this is a semantic/evidence gap rather than a defect in the item's qualitative correction.

### c31::qb1::tf — pass_with_gaps (trueFalse, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- semantic gap **semantic_unverified_derivation**: The simplest sub-grid scale closure replaces molecular viscosity ν by a much larger eddy viscosity defined in terms of turbulence and grid properties. (4.7a, 4.7b, 4.7c, 4.8, 4.10; blocked)
- audit reason: The item is a qualitative true/false statement that the simplest sub-grid closure replaces molecular viscosity ν by a much larger eddy viscosity defined from turbulence and grid properties. This is directly supported by the kernel-verified equations 4.7a–c (anisotropic eddy coefficients A and ν_E replacing molecular-plus-Reynolds stresses), 4.8 (eddy-diffusivity flux divergence), and especially 4.10 (Smagorinsky A = Δx Δy sqrt(...), explicitly grid- and gradient-based). No expression mismatch, key contradiction, or overclaim is present; the Lean records' semantic-review caveats concern the formal derivations of the momentum equations, which the item does not assert. The only gaps are that the item does not restate the closure/denominator hypotheses, but since it makes no formula-level or derivation-level claim, these are not material.

### c31::qb1::sc — pass_with_gaps (singleChoice, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- audit gap **public_evidence_invalid**: 4.7a hk_1f79a34a2bda \nu\partial u/\partial x - \langle u'u'\rangle = \mathcal{A}\,\partial u/\partial x, \quad \nu\partial u/\partial y - \langle u'v'\rangle = \mathcal{A}\,\partial u/\partial y, \quad \nu\partial u/\partial z - \langle u'w'\rangle = \nu_E\,\partial u/\partial z.
- audit gap **public_evidence_invalid**: 4.7b hk_716be42581f0 The total molecular-plus-Reynolds y-momentum stresses are parameterized as \nu\partial\langle v\rangle/\partial x-\langle u'v'\rangle = A\partial\langle v\rangle/\partial x, \nu\partial\langle v\rangle/\partial y-\langle v'v'\rangle = A\partial\langle v\rangle/\partial y, and \nu\partial\langle v\rangle/\partial z-\langle v'w'\rangle = \nu_E\partial\langle v\rangle/\partial z.
- audit gap **public_evidence_invalid**: 4.7c hk_6829c4de4586 \nu\partial_x\langle w\rangle-\langle u'w'\rangle \;\widehat{=}\; \mathcal{A}\partial_x\langle w\rangle, \quad \nu\partial_y\langle w\rangle-\langle v'w'\rangle \;\widehat{=}\; \mathcal{A}\partial_y\langle w\rangle, \quad \nu\partial_z\langle w\rangle-\langle w'w'\rangle \;\widehat{=}\; \nu_E\partial_z\langle w\rangle.
- audit gap **public_evidence_invalid**: 4.8 hk_bcc5f1ae2f32 In the density equation, molecular diffusion of heat and salt is replaced by dispersion due to unresolved turbulent and subgrid motions.
- audit gap **public_evidence_invalid**: 4.8 hk_59fa7f583701 Turbulent density fluxes are represented by a gradient closure: q_x = -A rho_x, q_y = -A rho_y, q_z = -kappa_E rho_z.
- semantic gap **semantic_unverified_derivation**: The simplest sub-grid scale parameterization replaces molecular viscosity ν by a much larger eddy viscosity defined in terms of turbulence and grid properties, representing the dissipative effect of unresolved motions (option B). (4.7a, 4.7b, 4.7c, 4.8, 4.10; blocked)
- audit reason: The item is a purely qualitative single-choice question about the simplest sub-grid closure. Its keyed option B is exactly what the kernel-verified equations show: 4.7a–c and 4.8 replace molecular viscosity/diffusion by eddy coefficients A and nu_E inside stress/flux divergences, and 4.10 defines the eddy viscosity from resolved velocity gradients and grid dimensions Δx, Δy — i.e. 'turbulence and grid properties'. Distractors A (ignore unresolved motions), C (smaller, molecular-only eddy viscosity) and D (independent of turbulence and grid properties) are each contradicted by 4.10 and the closure structure, so the key is unique. No formula is asserted, so no expression mismatch or missing denominator/domain precondition can arise; the Lean derivation caveats (h44/h5/h6, hclose, scalarized encoding) are not relied upon by the item.

### c31::qb1::mc — pass_with_gaps (multiChoice, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- semantic gap **semantic_unverified_derivation**: The model cannot resolve motions shorter than the mesh size, so their aggregate effect must be parameterized. (4.7a, 4.7b, 4.7c, 4.8, 4.10; blocked)
- semantic gap **semantic_unverified_derivation**: The primary effect of unresolved turbulence and sub-grid motions is dissipation. (4.8; changes_requested)
- semantic gap **semantic_unverified_derivation**: The molecular viscosity ν is replaced by a much larger eddy viscosity defined in terms of turbulence and grid properties. (4.7a, 4.7b, 4.7c, 4.10; blocked)
- audit reason: The item is a qualitative multiple-choice question about sub-grid parameterization. Its keyed options A, B, and C are consistent with the verified eddy-viscosity momentum equations 4.7a–4.7c, the eddy-diffusivity density term 4.8, and the Smagorinsky eddy coefficient 4.10; option D is correctly identified as false. The item does not assert a specific formula or derivation requiring the missing Lean side conditions, and no material expression, precondition, or key defect was found. The Lean records are marked changes_requested, so the derivation claims are source-supported but not kernel-verified as passed derivations.

### c31::qb2::base1 — pass_with_gaps (qa, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.10
- audit gap **public_evidence_invalid**: 4.7a hk_cb06f584e10e The spatially variable coefficients \mathcal{A} and \nu_E are differentiated together with the velocity gradients rather than pulled outside the derivatives.
- audit gap **public_evidence_invalid**: 4.7b hk_f522a0ebf90d The eddy viscosities are kept inside the spatial derivatives, giving \partial_x(A\partial_x v), \partial_y(A\partial_y v), and \partial_z(\nu_E\partial_z v).
- audit gap **public_evidence_invalid**: 4.7c hk_74d2cd776daa The eddy viscosities are differentiated together with the fluxes rather than held fixed outside the derivatives.
- semantic gap **semantic_unverified_derivation**: Because the unresolved motions and mesh spacing span much longer distances horizontally than vertically, the horizontal eddy viscosity $\mathcal{A}$ covers a larger span of unresolved motions than $\nu_E$, so $\mathcal{A}$ must be significantly larger than $\nu_E$. (4.7a, 4.7b, 4.7c, 4.10; blocked)
- semantic gap **semantic_unverified_derivation**: Because the eddy viscosities depend on flow properties and grid dimensions that may vary from place to place, $\mathcal{A}$ and $\nu_E$ should be spatially varying rather than constants. (4.7a, 4.7b, 4.7c, 4.10; blocked)
- audit reason: The item is qualitative but is grounded in the verified anisotropic eddy-viscosity equations (4.7a–c) and the Smagorinsky-type formula (4.10), which supports the distinction between horizontal $\mathcal{A}$ and vertical $\nu_E$ and the expectation of spatial variation. The item does not reproduce or derive the full momentum equations, so the blocked/changes_requested Lean proof-structure caveats for those equations are not material to its claim. No expression mismatch, missing material precondition, or key contradiction was found; the only gap is that the qualitative inequalities and spatial-variation conclusion are not themselves kernel-verified derivations.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- audit gap **public_evidence_invalid**: 4.10 hk_59db45c57857 \Delta x and \Delta y are the local grid dimensions.
- semantic gap **semantic_unverified_derivation**: The eddy viscosities are spatially varying and must remain inside the derivatives, giving \partial_x(\mathcal{A}\,\partial u/\partial x) etc. rather than \mathcal{A}\,\partial_{xx}u. (4.7a, 4.7b, 4.7c, 4.8, 4.10; blocked)
- audit reason: The item is an intentionally false trap: it asserts that A and nu_E are spatially constant and may be pulled outside derivatives. The reference answer correctly denies this and gives the stress-divergence forms \partial_x(\mathcal{A}\,\partial u/\partial x), \partial_y(\mathcal{A}\,\partial u/\partial y), \partial_z(\nu_E\,\partial u/\partial z), which match the kernel-verified equations 4.7a/b/c (and 4.8 for density). Verified 4.10 supports the rationale that A depends on local flow properties and grid dimensions, hence varies spatially. No material missing precondition affects the trap's truth, and the key/rationale correctly classify the statement as incorrect.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c
- semantic gap **semantic_unverified_derivation**: In an anisotropic grid, horizontal eddy viscosity A is expected to be significantly larger than vertical eddy viscosity nu_E because horizontal unresolved motions and mesh spacing span longer distances than vertical ones. (4.7a, 4.7b, 4.7c; blocked)
- audit reason: The item is a qualitative true/false statement about the anisotropic eddy-viscosity split in the momentum equations. The verified 4.7a, 4.7b and 4.7c confirm that horizontal stresses use A and vertical stresses use nu_E, matching the item's naming, and the stated rationale (longer horizontal unresolved scales and mesh spacing) is the textbook justification. No expression mismatch, missing material precondition, or key contradiction was found; the only gap is that Lean does not prove the magnitude ordering A >> nu_E, which the item phrases as an expectation rather than a theorem.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.10
- audit gap **public_evidence_invalid**: 4.7a hk_cb06f584e10e The spatially variable coefficients \mathcal{A} and \nu_E are differentiated together with the velocity gradients rather than pulled outside the derivatives.
- audit gap **public_evidence_invalid**: 4.7b hk_f522a0ebf90d The eddy viscosities are kept inside the spatial derivatives, giving \partial_x(A\partial_x v), \partial_y(A\partial_y v), and \partial_z(\nu_E\partial_z v).
- audit gap **public_evidence_invalid**: 4.7c hk_74d2cd776daa The eddy viscosities are differentiated together with the fluxes rather than held fixed outside the derivatives.
- audit gap **public_evidence_invalid**: 4.10 hk_59db45c57857 \Delta x and \Delta y are the local grid dimensions.
- semantic gap **semantic_unverified_derivation**: $\mathcal{A}$ is significantly larger than $\nu_E$ because horizontal unresolved motions and mesh spacing span longer distances (4.7a, 4.7b, 4.7c, 4.10; blocked)
- semantic gap **semantic_unverified_derivation**: Both $\mathcal{A}$ and $\nu_E$ may vary spatially because they depend on local flow properties and grid dimensions (4.7a, 4.7b, 4.7c, 4.10; blocked)
- audit reason: The item is qualitative but is grounded in verified equations 4.7a-c and 4.10: the momentum equations distinguish horizontal $\mathcal{A}$ from vertical $\nu_E$, and 4.10 makes $\mathcal{A}$ depend on local velocity derivatives and grid dimensions, supporting spatial variability. The keyed option B is consistent with those verified expressions, and the distractors A, C, and D are correctly rejected. The inequality $\mathcal{A}\gg\nu_E$ is a textbook modeling statement rather than a kernel-verified theorem, so the derivation is not claimed as Lean-proved; no material expression or precondition defect was found.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.10
- audit gap **public_evidence_invalid**: 4.7a hk_cb06f584e10e The spatially variable coefficients \mathcal{A} and \nu_E are differentiated together with the velocity gradients rather than pulled outside the derivatives.
- audit gap **public_evidence_invalid**: 4.7b hk_f522a0ebf90d The eddy viscosities are kept inside the spatial derivatives, giving \partial_x(A\partial_x v), \partial_y(A\partial_y v), and \partial_z(\nu_E\partial_z v).
- audit gap **public_evidence_invalid**: 4.7c hk_74d2cd776daa The eddy viscosities are differentiated together with the fluxes rather than held fixed outside the derivatives.
- audit gap **public_evidence_invalid**: 4.10 hk_59db45c57857 \Delta x and \Delta y are the local grid dimensions.
- semantic gap **semantic_unverified_derivation**: \mathcal{A} is expected to be significantly larger than \nu_E because horizontal unresolved motions and mesh spacing span longer distances. (4.7a, 4.7b, 4.7c, 4.10; blocked)
- semantic gap **semantic_unverified_derivation**: \mathcal{A} and \nu_E may vary spatially because they depend on local flow properties and grid dimensions. (4.7a, 4.7b, 4.7c, 4.10; blocked)
- audit reason: The item is qualitative but is grounded in the verified anisotropic momentum equations (4.7a–c) and the Smagorinsky formula (4.10), which support the keyed statements A and C and contradict B and D. No expression mismatch or material missing precondition was found for the claims actually made. The inequality \mathcal{A}\gg\nu_E is a modeling expectation rather than a kernel-verified derivation, so the derivation evidence is a gap but not a material defect.

### c31::qb2::base2 — pass_with_gaps (qa, 4.2) — coverage: full

- used verified equations: 4.7a
- semantic gap **semantic_unverified_derivation**: Because the momentum budget is built from stress differentials acting as forces, the eddy closure must be written as the divergence of a stress, so spatially varying A and nu_E stay inside the first derivatives, giving the diffusion terms of (4.7a). (4.7a; changes_requested)
- audit reason: The item uses verified equation 4.7a, and its stated diffusion terms ∂x(A∂u/∂x)+∂y(A∂u/∂y)+∂z(ν_E∂u/∂z) match the kernel-verified expression exactly. All scientific preconditions the item relies on — mean incompressibility, the anisotropic closure with A horizontal and ν_E vertical, retention of spatially varying coefficients inside derivatives, and dropping of averaging brackets — are stated in the public stem. The remaining source-unclear entries are Lean encoding caveats (scalarized momentum budget, aggregate closure reassociation) that do not affect the item's truth or key. The derivation is source-supported but not kernel-verified (semantic review changes_requested), which is a gap rather than a defect.

### qb2::base2::trap — pass_with_gaps (counterexample, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c
- audit gap **public_evidence_invalid**: 4.7a hk_cb06f584e10e The spatially variable coefficients \mathcal{A} and \nu_E are differentiated together with the velocity gradients rather than pulled outside the derivatives.
- audit gap **public_evidence_invalid**: 4.7b hk_f522a0ebf90d The eddy viscosities are kept inside the spatial derivatives, giving \partial_x(A\partial_x v), \partial_y(A\partial_y v), and \partial_z(\nu_E\partial_z v).
- audit gap **public_evidence_invalid**: 4.7c hk_74d2cd776daa The eddy viscosities are differentiated together with the fluxes rather than held fixed outside the derivatives.
- semantic gap **semantic_unverified_derivation**: The diffusion terms must be written as stress divergences \partial_x(\mathcal{A}\,\partial u/\partial x)+\partial_y(\mathcal{A}\,\partial u/\partial y)+\partial_z(\nu_E\,\partial u/\partial z); pulling the coefficients outside drops terms proportional to \partial_x\mathcal{A}, \partial_y\mathcal{A}, \partial_z\nu_E. (4.7a, 4.7b, 4.7c; blocked)
- audit reason: This is a deliberately false trap item: the displayed pulled-out form is intentionally wrong, and the reference answer's corrected stress-divergence expression matches the kernel-verified 4.7a–c formulas exactly, including the anisotropic \mathcal{A}/\nu_E placement inside the derivatives. The explanation that pulling coefficients outside drops \partial_x\mathcal{A}, \partial_y\mathcal{A}, \partial_z\nu_E terms is mathematically correct and consistent with the verified equations. The item's claim does not rely on the advective-form incompressibility or buoyancy-normalization hypotheses, so those missing public preconditions are not material here. The only gap is that Lean's semantic review for 4.7a–c is changes_requested/blocked, so the derivation is source-supported but not kernel-verified as a derivation; this is a pass-with-gaps, not a defect.

### qb2::base2::mc — pass_with_gaps (multiChoice, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c
- audit gap **public_evidence_invalid**: 4.7a hk_2cd1a696417f Horizontal eddy stresses use \mathcal{A}, while vertical eddy stresses use \nu_E.
- audit gap **public_evidence_invalid**: 4.7a hk_cb06f584e10e The spatially variable coefficients \mathcal{A} and \nu_E are differentiated together with the velocity gradients rather than pulled outside the derivatives.
- audit gap **public_evidence_invalid**: 4.7a hk_6b0babb5094f Replace bracket-averaged quantities \langle u\rangle,\langle v\rangle,\langle w\rangle,\langle p\rangle by u,v,w,p.
- audit gap **public_evidence_invalid**: 4.7b hk_634dcb675008 The averaged variables are renamed without angle brackets: (\langle u\rangle,\langle v\rangle,\langle w\rangle,\langle p\rangle) -> (u,v,w,p).
- audit gap **public_evidence_invalid**: 4.7b hk_2147e7f9d595 Horizontal momentum fluxes use one eddy viscosity A, whereas vertical fluxes use a distinct eddy viscosity \nu_E.
- audit gap **public_evidence_invalid**: 4.7b hk_f522a0ebf90d The eddy viscosities are kept inside the spatial derivatives, giving \partial_x(A\partial_x v), \partial_y(A\partial_y v), and \partial_z(\nu_E\partial_z v).
- audit gap **public_evidence_invalid**: 4.7c hk_83c362bbfc4c Horizontal diffusion uses the eddy viscosity \mathcal{A}; vertical diffusion uses \nu_E.
- audit gap **public_evidence_invalid**: 4.7c hk_74d2cd776daa The eddy viscosities are differentiated together with the fluxes rather than held fixed outside the derivatives.
- audit gap **public_evidence_invalid**: 4.7c hk_1152dbed4825 \langle w\rangle\mapsto w,\quad \langle u\rangle\mapsto u,\quad \langle v\rangle\mapsto v,\quad \langle p\rangle\mapsto p,\quad \langle\rho\rangle\mapsto\rho.
- semantic gap **semantic_unverified_derivation**: The horizontal diffusion terms have the form ∂x(A ∂u_i/∂x) + ∂y(A ∂u_i/∂y) and the vertical term has the form ∂z(ν_E ∂u_i/∂z), with spatially varying coefficients kept inside the derivatives. (4.7a, 4.7b, 4.7c; blocked)
- semantic gap **semantic_unverified_derivation**: Because the coefficients are spatially varying, they may be pulled outside the derivatives without changing the equations (option C, false). (4.7a, 4.7b, 4.7c; blocked)
- semantic gap **semantic_unverified_derivation**: After the averaged equations are formed, averaged quantities are written without angle brackets (option D, true). (4.7a, 4.7b, 4.7c; blocked)
- audit reason: The item is a qualitative multiple-choice question about the eddy-viscosity closure in (4.7a–c). Options A and B reproduce the kernel-verified stress-divergence terms with A horizontal and ν_E vertical and coefficients inside the derivatives; option C is correctly false because pulling spatially varying coefficients outside the derivatives drops gradient terms; option D matches the verified un-bracketed notation. The key A, B, D and the rationale are consistent with the verified expressions. The Lean semantic review is changes_requested/blocked and the theorems are scalarized, so no kernel-verified derivation is claimed, but the item asserts no derivation beyond the verified expressions and no material precondition is missing for the options as written.

### c31::qb3::base — pass_with_gaps (qa, 4.2) — coverage: full

- used verified equations: 4.8, 4.9
- semantic gap **semantic_unverified_derivation**: Substituting the gradient closure into D rho/Dt = -div q_disp gives equation (4.8), with A horizontal and kappa_E vertical, coefficients kept inside derivatives. (4.8; changes_requested)
- semantic gap **semantic_unverified_derivation**: The linear continuity equation (4.9) is not modified by the eddy-diffusion closure and remains unchanged. (4.9; changes_requested)
- audit reason: The item uses verified equations 4.8 and 4.9. The stated density equation matches the verified 4.8 flux-divergence terms exactly (A horizontal, kappa_E vertical, coefficients inside derivatives), and the continuity equation matches 4.9 verbatim. All relevant source-unclear hypotheses for 4.8 (advective balance, gradient closure, equal horizontal diffusivity/viscosity, distinct kappa_E) are stated in the public stem; the two 4.9 entries are Lean encoding caveats marked non-applicable. The derivation claims are source-supported but not kernel-verified derivations (semantic review changes_requested), which is a gap, not a material defect.

### c31::qb3::trap — pass_with_gaps (counterexample, 4.2) — coverage: full

- used verified equations: 4.8, 4.9
- semantic gap **semantic_unverified_derivation**: The vertical dispersive term in the density equation is ∂_z(κ_E ∂ρ/∂z), not ∂_z(ν_E ∂ρ/∂z), while the horizontal terms use A and the linear continuity equation is unchanged. (4.8, 4.9; changes_requested)
- audit reason: This is an intentionally false trap item: the stem's use of ν_E in the vertical density term is the designed error, and the reference answer's correction ∂_z(κ_E ∂ρ/∂z) with horizontal A matches the kernel-verified equation 4.8 exactly, while the claim that the linear continuity equation (4.9) is unchanged is also correct. The only source-unclear hypotheses for 4.8 are the implicit gradient-closure and advective-balance structure, which are standard modeling background for this qualitative correction and do not affect the truth or uniqueness of the keyed answer; the remaining entries are Lean encoding caveats. No material wrong expression, missing precondition, or overclaim was found.

### c31::qb3::sc — pass_with_gaps (singleChoice, 4.2) — coverage: full

- used verified equations: 4.8
- semantic gap **semantic_unverified_derivation**: Substituting the anisotropic gradient closure q=(-A ρ_x, -A ρ_y, -κ_E ρ_z) into Dρ/Dt = -∇·q yields the RHS of (4.8) with coefficients kept inside the derivatives. (4.8; changes_requested)
- audit reason: The item's keyed option B is literally identical to the kernel-verified expression for equation 4.8 (horizontal A, vertical κ_E, coefficients inside the derivatives). All source-unclear hypotheses for 4.8 (advective balance, gradient closure, equal horizontal diffusivity/viscosity, κ_E ≠ ν_E, spatially varying coefficients) are stated verbatim in the public stem. Distractors A (ν_E), C (coefficients pulled out), and D (swapped coefficients) are correctly classified as false in the rationale. No material defect found; the only gap is that Lean's semantic review for 4.8 is changes_requested, which is a harness-tracked gap, not an item defect.

### c31::qb3::mc — pass_with_gaps (multiChoice, 4.2) — coverage: full

- used verified equations: 4.8, 4.9
- semantic gap **semantic_unverified_derivation**: The eddy-diffusive closure of the density equation retains the eddy coefficients inside the spatial derivatives, giving ∂_x(𝒜∂ρ/∂x)+∂_y(𝒜∂ρ/∂y)+∂_z(κ_E∂ρ/∂z) (eq. 4.8), while the linear continuity equation (4.9) is unmodified. (4.8, 4.9; changes_requested)
- audit reason: The item is a qualitative multi-choice question whose keyed options A, C, D rest on verified equations (4.8) and (4.9): option D reproduces the flux-divergence terms of (4.8) with 𝒜 horizontal and κ_E vertical and coefficients inside the derivatives, and option C states the verified incompressible continuity equation (4.9) unchanged. Option B is correctly rejected because the stem explicitly distinguishes κ_E from ν_E. The public stem states the physical closure assumptions (turbulent/sub-grid dispersion, 𝒜 equal to horizontal eddy viscosity, κ_E distinct from ν_E), and the only unstated items are the implicit gradient-flux closure and Lean encoding caveats, which do not change the truth of any keyed option. No material defect found; the derivation is not kernel-verified (semantic review changes_requested), which is a gap rather than a failure.

### c31::qb4::base — pass_with_gaps (qa, 4.2) — coverage: full

- used verified equations: 4.10
- semantic gap **semantic_unverified_derivation**: The Smagorinsky expression (4.10) is not invariant under horizontal rotation of the coordinate system, yet is widely used in numerical models. (4.10; changes_requested)
- audit reason: The item uses only verified equation 4.10, and its displayed formula matches the Lean raw_latex exactly. The public stem states the grid-dimension and resolved-velocity context, and the dimensional analysis (L^2/T) and the qualitative claims about rotational non-invariance and practical use are consistent with the verified record's derivation summary. No material missing precondition, wrong expression, or overclaim was found.

### c31::qb4::trap — pass_with_gaps (counterexample, 4.2) — coverage: full

- used verified equations: 4.10
- semantic gap **semantic_unverified_derivation**: The Smagorinsky expression (4.10) is built from individual Cartesian velocity-gradient components, not rotational invariants, and therefore fails horizontal rotational invariance. (4.10; changes_requested)
- audit reason: The item is a trap/counterexample whose displayed formula matches verified equation (4.10) exactly, and whose reference answer correctly states that the formula is not rotationally invariant because it uses individual Cartesian gradient components rather than rotational invariants. The Lean derivation note for 4.10 explicitly records that the source notes this lack of horizontal rotational invariance, so the correction is supported. No material missing precondition or overclaim was found; the only semantic-review caveat (changes_requested) concerns the formalization of 4.10 itself, not the item's qualitative claim.

### c31::qb4::tf — pass_with_gaps (trueFalse, 4.2) — coverage: full

- used verified equations: 4.10
- semantic gap **semantic_unverified_derivation**: The Smagorinsky formula (4.10) is not invariant under rotation of the horizontal coordinate system, yet is often used in numerical models. (4.10; changes_requested)
- audit reason: The item's only mathematical content is the Smagorinsky formula (4.10), which matches the kernel-verified raw_latex exactly (prefactor Δx Δy, the three squared terms, and the 1/2 on the symmetric shear combination), and the public statement supplies the grid-dimension and resolved-velocity definitions the formula needs. The keyed claim of non-rotational-invariance is correct: the expression uses individual Cartesian gradient components rather than rotational invariants of the horizontal velocity-gradient tensor, so it is not invariant under horizontal coordinate rotation, while the 'often used in numerical models' remark is a qualitative statement consistent with the source. The Lean record for 4.10 is definitional only and its semantic review is changes_requested, so the invariance remark is not kernel-proved, but the item does not claim Lean proved it and the statement is true as written. No material missing precondition, wrong expression, or overclaim was found.

### c31::qb4::sc — pass_with_gaps (singleChoice, 4.2) — coverage: full

- used verified equations: 4.10
- semantic gap **semantic_unverified_derivation**: The formula multiplies \Delta x\Delta y (dimensions L^2) by a square root of squared velocity gradients (dimensions T^{-1}), giving L^2/T, the dimensions of kinematic viscosity. (4.10; changes_requested)
- semantic gap **semantic_unverified_derivation**: The expression uses individual Cartesian gradient components rather than rotational invariants, so it is not invariant under horizontal coordinate rotation. (4.10; changes_requested)
- audit reason: The item's formula is verbatim the kernel-verified equation 4.10, and the public stem states the only hypothesis the Lean record attaches to it (\Delta x, \Delta y are local horizontal grid dimensions; derivatives of the resolved horizontal velocity). The keyed option B is correct on all three counts: dependence on grid size and velocity gradients, dimensions L^2/T (kinematic viscosity), and non-invariance under horizontal rotation, which the Lean derivation summary for 4.10 explicitly records. Distractors A, C, D are correctly classified as false in the rationale. No material precondition, expression, or key-uniqueness defect was found; the only gap is that the non-invariance claim is source-supported rather than kernel-proved, which does not fail the item.

### c31::qb4::mc — pass_with_gaps (multiChoice, 4.2) — coverage: full

- used verified equations: 4.10
- semantic gap **semantic_unverified_derivation**: A is correct: the prefactor ΔxΔy makes A depend on the local grid dimensions. (4.10; changes_requested)
- semantic gap **semantic_unverified_derivation**: B is correct: ΔxΔy has dimensions L^2 and the square-root factor has dimensions T^{-1}, so A has dimensions L^2/T. (4.10; changes_requested)
- semantic gap **semantic_unverified_derivation**: C is incorrect: the expression uses individual Cartesian velocity-gradient components rather than rotational invariants, so it is not invariant under horizontal coordinate rotation. (4.10; changes_requested)
- semantic gap **semantic_unverified_derivation**: D is correct: the Smagorinsky scheme is widely used in numerical models for sub-grid-scale parameterization of horizontal eddy viscosity. (4.10; changes_requested)
- audit reason: The item's formula is exactly the kernel-verified equation 4.10 (same prefactor ΔxΔy, same three squared gradient terms, same ½ factor), and the stem publicly states the only definitional precondition (Δx, Δy are the local horizontal grid dimensions). All four option classifications in the key (A, B, D true; C false) follow directly from the verified expression: grid dependence is explicit, dimensions are L^2·T^{-1}, the Cartesian-component form is not rotationally invariant, and the derivation summary confirms the scheme's widespread use as a sub-grid-scale parameterization. No material missing precondition, no overclaim, and no key ambiguity; the changes_requested semantic review of 4.10 concerns formalization caveats (scalarized derivatives) that do not affect the item's claims.

### c32::qb1::base — pass_with_gaps (qa, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13, 4.14, 4.15
- semantic gap **semantic_unverified_derivation**: With positive L,U,Omega and T \simeq L/U, the inequality U/L \lesssim \Omega follows from T \gtrsim 1/\Omega (4.11, 4.12; changes_requested)
- semantic gap **semantic_unverified_derivation**: The shallow-domain geometry gives H/L \ll 1 and hence H \ll L for large-scale motions (4.13; changes_requested)
- semantic gap **semantic_unverified_derivation**: The vertical velocity scale W is expected to differ greatly from U (4.13, 4.15; changes_requested)
- audit reason: The item is a qualitative scale-analysis question whose reference answer uses verified equations (4.11), (4.12), (4.13), and (4.15). The stated expressions match the verified formulas, and the public stem states the needed positivity, advective time-scale relation, large-scale geophysical motion, and shallow-domain geometry. The derivation of U/L \lesssim \Omega from T \gtrsim 1/\Omega is source-supported but not kernel-verified under passed semantic review, which is a gap rather than a defect. No material missing precondition or overclaim was found.

### c32::qb1::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13, 4.15
- semantic gap **semantic_unverified_derivation**: From T \gtrsim 1/\Omega with T \simeq L/U and positive L,U,\Omega, one obtains L/U \gtrsim 1/\Omega, hence U/L \lesssim \Omega; therefore the stated U/L \gtrsim \Omega is reversed. (4.11, 4.12; changes_requested)
- semantic gap **semantic_unverified_derivation**: The shallow-domain condition H \ll L remains correct and W is expected to differ greatly from U. (4.13, 4.15; changes_requested)
- audit reason: The item is an intentional trap: the stem reverses the velocity-gradient criterion, and the reference answer correctly restores U/L \lesssim \Omega from verified equations 4.11 and 4.12 using the stated positivity and advective time scale. The shallow-domain condition H \ll L and the qualitative conclusion that W differs greatly from U match verified equations 4.13 and 4.15. All relevant public preconditions (positive L,U,H,\Omega; T \simeq L/U; large-scale shallow geometry) are stated in the stem, and no material defect or overclaim is present.

### c32::qb1::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.11, 4.12
- semantic gap **semantic_unverified_derivation**: Substituting T \simeq L/U into T \gtrsim 1/\Omega gives L/U \gtrsim 1/\Omega; positivity reverses reciprocals to yield U/L \lesssim \Omega. (4.11, 4.12; changes_requested)
- audit reason: The item uses verified equations (4.11) and (4.12), and both displayed expressions match the verified raw LaTeX exactly. The public statement explicitly supplies the two hypotheses the Lean theorem needs: positive L, U, Omega and the advective time scale T \simeq L/U. The reciprocal step is algebraically valid under positivity, and the rationale correctly describes it. The only gap is that the Lean derivation is not semantically reviewed (changes_requested), so kernel_verified_derivation is false; this is an evidence gap, not a material defect, and the item passes with that caveat.

### c32::qb1::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13, 018
- semantic gap **semantic_unverified_derivation**: The criteria are T \gtrsim 1/\Omega and U/L \lesssim \Omega, with the same L and U for both horizontal directions and H \ll L for large-scale motions. (4.11, 4.12, 4.13, 018; changes_requested)
- audit reason: The keyed option A uses verified equations 4.11, 4.12, 4.13 and 018 with matching expressions: T \gtrsim 1/\Omega, U/L \lesssim \Omega, H \ll L, and shared horizontal scales L and U. The public stem states positive scales, T \simeq L/U, large-scale geophysical flow, and a domain much wider than thick, covering the relevant applicability conditions. The distractors reverse or misstate these conditions, and the rationale correctly classifies them. The only gap is that the relevant Lean records have semantic_review.status=changes_requested, so the derivation is not semantically kernel-verified, but the item does not overclaim Lean proof.

### c32::qb1::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13
- semantic gap **semantic_unverified_derivation**: The criteria T \gtrsim 1/\Omega and U/L \lesssim \Omega are equivalent under T \simeq L/U and positive scales (4.11, 4.12; changes_requested)
- semantic gap **semantic_unverified_derivation**: The shallow-domain geometry gives H/L \ll 1, so option D's H/L \gg 1 is false (4.13; changes_requested)
- audit reason: The item is a qualitative scale-analysis multiple-choice question. Its keyed options A, B, C are correct: A is the definition of a scale, B matches verified equations 4.11 and 4.12 under the publicly stated T \simeq L/U and positive scales, and C is the standard horizontal-isotropy/separate-vertical treatment. Option D is correctly rejected because verified equation 4.13 gives H \ll L (H/L \ll 1), not H/L \gg 1. All relevant Lean-required hypotheses for the used equations (T \simeq L/U, L,U,\Omega>0, large-scale shallow domain) are stated in the public stem, and no material defect or overclaim is present.

### c32::qb2::base — pass_with_gaps (qa, 4.3) — coverage: full

- used verified equations: 018, 4.13, 4.14, 4.15
- audit gap **public_evidence_invalid**: 4.14 hk_4cf6ecc988ba The horizontal terms may balance in leading order, i.e. $\partial u/\partial x + \partial v/\partial y = 0$, so only an upper bound on $W/H$ follows.
- semantic gap **semantic_unverified_derivation**: The ordering W/H ≫ U/L is inadmissible because it would force ∂w/∂z = 0 in leading order, making w constant in the vertical and requiring lateral convergence, contradicting the assumed ordering. (018, 4.14; changes_requested)
- semantic gap **semantic_unverified_derivation**: The admissible orderings give W/H ≲ U/L, hence W ≲ (H/L)U, and with H ≪ L and U > 0 this yields W ≪ U. (4.13, 4.14, 4.15; changes_requested)
- audit reason: The item uses the verified scale triple (018) and the verified shallow-aspect-ratio and vertical-velocity equations 4.13, 4.14 and 4.15; all expressions match, and the public stem states L>0, H>0, U>0, W≥0, H≪L, and the derivative-scale estimates O(U/L) and O(W/H) that the Lean theorems require. The inadmissibility argument for W/H ≫ U/L and the composition to W ≪ U are source-supported but not kernel-verified derivations (semantic review is changes_requested), which is an evidence gap rather than a defect in the item. No material missing precondition, wrong expression, or overclaim was found.

### c32::qb2::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 018, 4.13, 4.14, 4.15
- semantic gap **semantic_unverified_derivation**: If W/H ≫ U/L, the leading balance ∂w/∂z = 0 makes w constant in the vertical; with a bottom boundary, lateral convergence is required, contradicting the assumed ordering; hence W/H ≲ U/L and W ≪ U. (018, 4.13, 4.14, 4.15; changes_requested)
- audit reason: The item is a deliberate trap: the displayed statement W/H ≫ U/L is intentionally false, and the reference answer's correction (W/H ≲ U/L, hence W ≲ (H/L)U and W ≪ U) matches the kernel-verified equations 4.14 and 4.15, with the scale terms matching 018 and the shallow aspect ratio matching 4.13. The public stem states the positive scales L>0, H>0, U>0, W≥0, the derivative-scale estimates, and H≪L, so the corrected claim is well-posed. The only unstated Lean hypothesis (horizontal terms may balance in leading order) is not material because the item's key is the upper bound and the inadmissibility of the opposite ordering. No material defect found; the derivation is source-supported but not kernel-verified as a derivation because the semantic reviews are changes_requested.

### c32::qb2::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.13, 4.14, 4.15
- audit gap **public_evidence_invalid**: 4.14 hk_9fa403985053 Horizontal velocity varies on scale $U$ over horizontal length $L$, so $|\partial u/\partial x|$ and $|\partial v/\partial y|$ are $O(U/L)$.
- audit gap **public_evidence_invalid**: 4.14 hk_d295c82e8ee5 Vertical velocity varies on scale $W$ over depth $H$, so $|\partial w/\partial z|$ is $O(W/H)$.
- audit gap **public_evidence_invalid**: 4.14 hk_4cf6ecc988ba The horizontal terms may balance in leading order, i.e. $\partial u/\partial x + \partial v/\partial y = 0$, so only an upper bound on $W/H$ follows.
- audit gap **public_evidence_invalid**: 4.14 hk_ba6fcd55b28b book_gfd_ce60786f-assumption-characteristic_horizontal_derivative_scaling_4_14
- audit gap **public_evidence_invalid**: 4.15 hk_208822c36b58 For nonnegative Q and positive epsilon, Q \lesssim epsilon and epsilon \ll 1 imply Q \ll 1.
- audit gap **public_evidence_invalid**: 4.15 hk_f5cd3e4d922d book_gfd_ce60786f-assumption-asymptotic_order_composition_4_15
- semantic gap **semantic_unverified_derivation**: The admissible continuity-term orderings imply W ≲ (H/L)U and hence W ≪ U. (4.13, 4.14, 4.15; changes_requested)
- audit reason: The item uses verified equations 4.13, 4.14, and 4.15, and its expressions H ≪ L, W ≲ (H/L)U, and W ≪ U match the Lean formulas. The public statement supplies the positive scales, small aspect ratio, derivative-scale assumptions, and the upper-bound interpretation needed for the continuity scaling. The derivation is source-supported but not kernel-verified as a derivation because the relevant semantic reviews are changes_requested; this is an evidence gap rather than a material defect in the item.

### c32::qb2::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 018, 4.13, 4.14, 4.15
- semantic gap **semantic_unverified_derivation**: $W/H \gg U/L$ is inadmissible because it forces $\partial w/\partial z = 0$ with a bottom boundary, requiring lateral convergence; the bound is $W \lesssim (H/L)U$, hence $W \ll U$. (018, 4.13, 4.14, 4.15; changes_requested)
- audit reason: The item uses the verified scale terms U/L, U/L, W/H and the verified consequences H ≪ L, W ≲ (H/L)U, and W ≪ U. The keyed option B correctly identifies the inadmissible ordering W/H ≫ U/L and the resulting bound, while the other options are correctly classified as false. The public stem states the positive scales and derivative-scale assumptions; the only unstated Lean-side condition is the leading-order horizontal-balance caveat, which does not change the key or make the item non-unique. The derivation is source-supported but not kernel-verified as a derivation because the relevant semantic reviews are changes_requested, so this is a pass with an evidence gap rather than a material defect.

### c32::qb2::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 018, 4.13, 4.14, 4.15
- semantic gap **semantic_unverified_derivation**: The case W/H ≫ U/L is inadmissible because it would give ∂w/∂z = 0 at leading order, making w constant in the vertical and forcing lateral convergence. (018, 4.14; changes_requested)
- semantic gap **semantic_unverified_derivation**: The case W/H ≪ U/L is acceptable and gives the leading two-dimensional balance ∂u/∂x + ∂v/∂y = 0. (018, 4.14; changes_requested)
- semantic gap **semantic_unverified_derivation**: The case W/H ∼ U/L is acceptable and implies a three-way balance among the continuity terms. (018; changes_requested)
- audit reason: The item uses the verified continuity scale terms U/L, U/L, W/H and the verified shallow-aspect and vertical-velocity relations H≪L, W≲(H/L)U, and W≪U. The keyed options A, B, and C are consistent with those relations, while D is correctly rejected because it reverses the verified upper bound into a lower bound. The public stem states the positive scales, H≪L, W≥0, and the derivative-scale assumptions; the remaining Lean caveats are formalization or proof-structure issues rather than material defects.

### c32::qb3::base1 — pass_with_gaps (qa, 4.3) — coverage: full

- used verified equations: 4.15, 4.16, 4.17, 4.18
- semantic gap **semantic_unverified_derivation**: Because W≪U and Ω>0, ΩW≪ΩU, so the vertical Coriolis term may be neglected relative to the horizontal Coriolis term. (4.15, 4.18; changes_requested)
- semantic gap **semantic_unverified_derivation**: Matching the pressure-gradient acceleration to the Coriolis scale gives P/(ρ0L)=ΩU and hence P=ρ0ΩLU. (4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: Since rotation remains dominant, the turbulent and sub-grid dissipation terms satisfy A U/L^2≲ΩU and νE U/H^2≲ΩU. (4.17; changes_requested)
- audit reason: The item uses verified equations 4.15, 4.16, 4.17, and 4.18, and its expressions for W≪U, P=ρ0ΩLU, the two dissipation bounds, and ΩW≪ΩU match the Lean records. The public stem states the relevant positivity, nonzero-density, scaling, smoothness, and asymptotic-composition conditions, including the conditions flagged in the source-unclear hypotheses. The derivation claims are source-supported and expression-verified, though the Lean semantic reviews are marked changes_requested, so they are not counted as kernel-verified derivations. No material defect was found.

### qb3::base1::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 4.16, 4.17
- semantic gap **semantic_unverified_derivation**: Matching the horizontal pressure-gradient acceleration P/(ρ0 L) to the Coriolis scale Ω U gives P = ρ0 Ω L U, not ρ0 Ω H U. (4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: The dissipation bounds A U/L^2 ≲ Ω U and ν_E U/H^2 ≲ Ω U are correct as stated. (4.17; changes_requested)
- audit reason: This is an intentional trap item: the displayed statement uses H instead of L in the pressure scale, and the reference answer correctly identifies the error and gives P = ρ0 Ω L U, matching verified equation 4.16. The dissipation bounds match verified equation 4.17. The public stem states ρ0 ≠ 0, L ≠ 0, and that rotation terms are dominant, covering the relevant preconditions. No material defect found; semantic review status is changes_requested for the underlying Lean records, so the derivation is not claimed as kernel-verified.

### qb3::base1::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.16
- semantic gap **semantic_unverified_derivation**: Matching P/(ρ0 L) to Ω U and clearing the nonzero denominator gives P = ρ0 Ω L U (4.16; changes_requested)
- audit reason: The item's only mathematical content is the scaling relation (4.16), P/(ρ0 L) = Ω U ⇒ P = ρ0 Ω L U, which matches the kernel-verified raw_latex exactly. The public statement explicitly supplies the two nonzero-denominator conditions ρ0 ≠ 0 and L ≠ 0 and frames the relation as a scaling requirement, so no material precondition is missing. The qualitative remark that the dynamic pressure is much smaller than the hydrostatic pressure is a standard scale-comparison statement consistent with the section's scaling discussion and does not contradict any verified record. The derivation is not kernel-verified as a derivation (semantic review changes_requested), but the item makes no overclaim about Lean proof, so this is a tracked gap rather than a defect.

### qb3::base1::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.16
- semantic gap **semantic_unverified_derivation**: Matching the pressure-gradient acceleration P/(ρ0 L) to the Coriolis scale ΩU gives P = ρ0 Ω L U. (4.16; changes_requested)
- audit reason: The item uses verified equation (4.16), and keyed option B exactly matches P = ρ0 Ω L U. The public stem states the needed nonzero denominators ρ0 ≠ 0 and L ≠ 0 and the scaling premise that pressure-gradient acceleration is matched to the Coriolis terms. The rationale correctly distinguishes the distractors, and no material precondition or key ambiguity is present.

### qb3::base1::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 4.15, 4.16, 4.17, 4.18
- audit gap **public_evidence_invalid**: 4.16 hk_eba6b157831e In the scaling estimate, the pressure-gradient acceleration P/(\rho_0 L) has the same scale as the rotation terms, namely \Omega U.
- semantic gap **semantic_unverified_derivation**: W ≪ U implies ΩW ≪ ΩU, so the vertical Coriolis term is negligible against the horizontal Coriolis term. (4.15, 4.18; changes_requested)
- semantic gap **semantic_unverified_derivation**: Matching P/(ρ0L) to ΩU gives P = ρ0ΩLU. (4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: Dissipation cannot dominate the Coriolis term, giving both weak inequalities in option C. (4.17; changes_requested)
- audit reason: The keyed options A, B, and C match the kernel-verified expressions for 4.15/4.18, 4.16, and 4.17, and the public stem states the relevant positivity, nonzero-density, scaling, smoothness, and dissipation-order conditions. Option D is correctly rejected because the dynamic pressure scale is not asserted to exceed the basic hydrostatic pressure. The Lean derivations are not fully semantically reviewed, but the item does not overclaim a kernel-verified derivation, so no material defect remains.

### c32::qb3::base2 — pass_with_gaps (qa, 4.3) — coverage: full

- used verified equations: 4.11, 4.13, 4.15, 4.16, 4.18, 4.19
- audit gap **public_evidence_invalid**: 4.16 hk_6b0a5786d937 \rho_0 \neq 0 and L \neq 0 so that P/(\rho_0 L) is defined and multiplication by \rho_0 L is valid.
- audit gap **public_evidence_invalid**: 4.16 hk_1393fa79cc74 rho0 ≠ 0 and L ≠ 0 (explicit in Lean; required algebraically when clearing the denominator and implicit in the physical division).
- semantic gap **semantic_unverified_derivation**: The inertial terms W/T, UW/L, and W^2/H are subdominant to ΩU under T ≳ 1/Ω, W ≪ U, and H ≪ L. (4.11, 4.13, 4.15; changes_requested)
- semantic gap **semantic_unverified_derivation**: The vertical Coriolis term ΩU is negligible against the vertical pressure-gradient scale P/(ρ0 H) because P = ρ0 Ω L U gives ratio H/L ≪ 1. (4.13, 4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: The vertical dissipation terms A W/L^2 and ν_E W/H^2 are bounded by ΩW ≪ ΩU and are therefore negligible. (4.15, 4.18; changes_requested)
- semantic gap **semantic_unverified_derivation**: Dropping the subdominant inertial, Coriolis, and dissipation terms leaves the hydrostatic balance 0 = -(1/ρ0)∂p/∂z - gρ/ρ0. (4.19; blocked)
- audit reason: The item uses verified equations 4.11, 4.13, 4.15, 4.16, 4.18, and 4.19, and its displayed expressions and final hydrostatic balance match the verified Lean formulas. The public stem states the key scale orderings, nonzero denominators, pressure scale, and asymptotic-neglect premise needed for the argument. The Lean semantic reviews are changes_requested or blocked, so the derivation is not kernel-verified as a derivation, but the item does not overclaim Lean verification and the source-supported scaling argument is mathematically consistent. No material wrong expression, missing premise, or key contradiction was found.

### qb3::base2::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 4.13, 4.15, 4.16, 4.18, 4.19
- audit gap **public_evidence_invalid**: 4.19 hk_bf08f1a9bdbf Terms much smaller than the retained leading-order vertical balance may be dropped in the asymptotic limit.
- semantic gap **semantic_unverified_derivation**: With P = rho0 Omega L U, the ratio of the vertical Coriolis term Omega U to the vertical pressure-gradient term P/(rho0 H) is H/L, which is much less than one because H << L; hence Omega U is negligible and the leading-order vertical balance contains only the vertical pressure gradient and buoyancy. (4.13, 4.15, 4.16, 4.18, 4.19; blocked)
- audit reason: The trap statement is intentionally false, and the reference answer correctly identifies the error: using verified equation 4.16, P = rho0 Omega L U, the ratio of the vertical Coriolis term Omega U to the vertical pressure-gradient term P/(rho0 H) is H/L, which is much less than one by verified equation 4.13, H << L. The corrected leading-order balance matches verified equation 4.19, and the item's public stem states the key nonzero denominators rho0 != 0 and L != 0. The derivation is not kernel-verified under a semantically reviewed formalization because the relevant Lean records carry changes_requested/blocked semantic status, but this is an evidence gap rather than a material defect in the item as written.

### qb3::base2::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.11, 4.15, 4.18
- semantic gap **semantic_unverified_derivation**: From T ≳ 1/Ω we get W/T ≲ ΩW, and from W ≪ U we get ΩW ≪ ΩU; hence W/T ≲ ΩW ≪ ΩU. (4.11, 4.15, 4.18; changes_requested)
- audit reason: The true/false statement uses verified (4.11) T ≳ 1/Ω, verified (4.15) W ≪ U, and the verified right-hand inequality ΩW ≪ ΩU of (4.18). All expressions match the Lean raw_latex, and the public statement explicitly supplies the needed positivity/nonnegativity conditions U>0, H>0, L>0, W≥0, Ω>0, plus T ≳ 1/Ω and W ≪ U. The rationale's chain W/T ≲ ΩW ≪ ΩU is a valid elementary consequence; the only gap is that the Lean records are marked changes_requested, so the derivation is not kernel-verified, which is a coverage note rather than a defect in the item.

### qb3::base2::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.16
- semantic gap **semantic_unverified_derivation**: Substituting P = ρ0 Ω L U gives P/(ρ0 H) = Ω L U / H, so the ratio Ω U / (P/(ρ0 H)) = H/L, which is much less than one since H ≪ L. (4.16; changes_requested)
- audit reason: The item uses verified equation (4.16), P = ρ0 Ω L U, and the public stem states the needed nonzero denominators ρ0 ≠ 0, L ≠ 0, H ≠ 0. The algebra P/(ρ0 H) = Ω L U / H and the ratio Ω U / (P/(ρ0 H)) = H/L are correct, and the keyed option A matches. The rationale correctly classifies the distractors (B is the reciprocal, C is W/U, D would require equal scales). No material missing precondition or overclaim; the Lean semantic-review caveats for (4.16) are encoding artifacts that do not affect the item's truth or key.

### qb3::base2::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 4.11, 4.13, 4.15, 4.16, 4.18
- semantic gap **semantic_unverified_derivation**: A is correct: T ≳ 1/Ω gives W/T ≲ ΩW, and W ≪ U gives ΩW ≪ ΩU. (4.11, 4.15; changes_requested)
- semantic gap **semantic_unverified_derivation**: B is correct: with P = ρ0ΩLU, the ratio ΩU/(P/(ρ0H)) = H/L ≪ 1, so the vertical Coriolis term is negligible against the vertical pressure gradient. (4.13, 4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: C is correct: the dissipation terms satisfy A W/L², ν_E W/H² ≲ ΩW ≪ ΩU. (4.15, 4.18; changes_requested)
- semantic gap **semantic_unverified_derivation**: D is incorrect because it reverses the true ordering; the pressure-gradient term dominates the vertical Coriolis term. (4.13, 4.16; changes_requested)
- audit reason: The item uses verified equations 4.11, 4.13, 4.15, 4.16, and 4.18, and its expressions and scale orderings match the Lean records. The keyed options A, B, and C are correct, while D is correctly rejected. The missing positivity conditions are not material because the item states the relevant nonzero denominators and uses the scale inequalities directly rather than deriving them. The Lean derivations are not semantically reviewed as passed, so they are not claimed as kernel-verified derivations, but this is an evidence gap rather than a defect in the item.

### c32::qb4::base1 — pass_with_gaps (qa, 4.3) — coverage: full

- used verified equations: 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19
- audit gap **public_evidence_invalid**: 4.19 hk_bf08f1a9bdbf Terms much smaller than the retained leading-order vertical balance may be dropped in the asymptotic limit.
- semantic gap **semantic_unverified_derivation**: Inertial, horizontal-advection, vertical-advection and vertical-Coriolis terms are small compared with the vertical pressure-gradient scale, so only pressure gradient and buoyancy remain (hydrostatic balance 4.19). (4.12, 4.13, 4.14, 4.15, 4.16, 4.19; blocked)
- semantic gap **semantic_unverified_derivation**: Dissipation terms in the vertical momentum equation are negligible: substituting W for U gives A W/L² and ν_E W/H² ≲ ΩW ≪ ΩU. (4.17, 4.18, 4.15; changes_requested)
- audit reason: The item uses verified equations 4.12–4.19; the hydrostatic balance, pressure scale, and dissipation scalings match the Lean raw_latex exactly, and the public stem states the needed positivity/nonzero conditions (Ω>0, L>0, H>0, U>0, W≥0, ρ0≠0) plus the eddy-coefficient variation scales. The reference answer correctly frames the reduction as leading-order asymptotic rather than exact, avoiding the blocked exact-vanishing encoding in the 4.19 Lean record. No material missing precondition or overclaim was found; the only gap is that the derivation chain is source-supported but not kernel-verified as a derivation (semantic review blocked/changes_requested), which the harness records as a gap rather than a failure.

### qb4::base1::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 4.13, 4.16, 4.19
- audit gap **public_evidence_invalid**: 4.19 hk_bf08f1a9bdbf Terms much smaller than the retained leading-order vertical balance may be dropped in the asymptotic limit.
- semantic gap **semantic_unverified_derivation**: With P = ρ0 Ω L U, the ratio of the vertical Coriolis scale ΩU to the vertical pressure-gradient scale P/(ρ0 H) is H/L ≪ 1, so the vertical Coriolis term is negligible and the vertical balance reduces to hydrostatic balance. (4.13, 4.16, 4.19; blocked)
- audit reason: The item is an intentionally false trap statement, and its reference correction is mathematically right: using verified 4.16, P/(ρ0 H) = ΩLU/H, so the ratio ΩU / (P/(ρ0 H)) = H/L, which is ≪ 1 by verified 4.13. The corrected hydrostatic balance matches verified 4.19, and the public stem states the needed nonzero denominators and scale assumptions. No material missing precondition or expression defect was found; the only gap is that the Lean derivation is not semantically reviewed as passed, which is a coverage/evidence gap rather than a defect in the item.

### qb4::base1::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.18, 4.15, 4.17
- semantic gap **semantic_unverified_derivation**: Substituting W for U in the dissipation estimates gives A W/L² and ν_E W/H² ≲ ΩW; since Ω>0 and W≪U, ΩW≪ΩU, so the dissipation terms are negligible compared with the vertical Coriolis scale. (4.18, 4.15, 4.17; changes_requested)
- audit reason: The item uses the verified scaling relations (4.18), (4.15), and (4.17). Its displayed dissipation bounds and the comparison ΩW≪ΩU match the verified expressions, and the public statement includes the decisive Ω>0, H≪L, W≲(H/L)U, and U/L≲Ω assumptions. The derivation is source-supported but not semantically kernel-verified because the relevant Lean records have changes_requested status; this is a gap rather than a material defect.

### qb4::base1::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19
- audit gap **public_evidence_invalid**: 4.14 hk_dbe19a3049a7 $H>0$ and $L>0$, so $H/L$ is defined and multiplying by $H$ preserves the inequality.
- audit gap **public_evidence_invalid**: 4.15 hk_2891a2699373 U > 0, H > 0, and L > 0; W and U denote nonnegative characteristic velocity magnitudes.
- audit gap **public_evidence_invalid**: 4.17 hk_30fbc5a18c0d A and ν_E are smooth enough and vary on the horizontal and vertical scales L and H, so the divergence-form dissipation terms scale as A U/L^2 and ν_E U/H^2.
- semantic gap **semantic_unverified_derivation**: Inertial, vertical Coriolis and dissipation terms are negligible compared with the vertical pressure gradient, leaving only vertical pressure gradient and buoyancy (4.19). (4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19; blocked)
- audit reason: The item's stem states the scaling regime (Ω>0, H≪L, W≲(H/L)U, U/L≲Ω, P=ρ0ΩLU, ρ0≠0, L≠0, H>0, U>0, W≥0) and the keyed option B (vertical pressure gradient and buoyancy) matches verified equation 4.19, with the rationale's neglect arguments matching verified 4.13–4.18. All used expressions match Lean raw_latex, and the material nonzero-denominator/positivity conditions are in the public stem. The only gap is that Lean's 4.19 semantic review is blocked (exact-equality encoding of asymptotic neglect), so the derivation is source-supported but not kernel-verified as a derivation; this is a pass_with_gaps, not a material defect.

### qb4::base1::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19
- audit gap **public_evidence_invalid**: 4.14 hk_dbe19a3049a7 $H>0$ and $L>0$, so $H/L$ is defined and multiplying by $H$ preserves the inequality.
- audit gap **public_evidence_invalid**: 4.15 hk_2891a2699373 U > 0, H > 0, and L > 0; W and U denote nonnegative characteristic velocity magnitudes.
- semantic gap **semantic_unverified_derivation**: The vertical Coriolis term is smaller than the vertical pressure-gradient term by a factor of order H/L. (4.13, 4.16, 4.18; changes_requested)
- semantic gap **semantic_unverified_derivation**: The vertical dissipation terms are negligible rather than of order ΩU. (4.15, 4.17, 4.18; changes_requested)
- semantic gap **semantic_unverified_derivation**: The leading-order vertical balance is 0=-(1/ρ0)∂p/∂z-gρ/ρ0. (4.19; blocked)
- semantic gap **semantic_unverified_derivation**: The vertical acceleration term W/T is of the same order as the vertical pressure gradient. (4.13, 4.14, 4.15, 4.16, 4.18; changes_requested)
- audit reason: The item uses the verified scale relations 4.13–4.19 and the hydrostatic balance 4.19. The keyed options A and C match the verified expressions and scale comparisons, while B and D are correctly rejected. The Lean records have changes_requested or blocked semantic-review status, so the derivations are not claimed as kernel-verified derivations, but this is an evidence gap rather than a mathematical defect in the item.

### c32::qb4::base2 — pass_with_gaps (qa, 4.3) — coverage: full

- used verified equations: 4.13, 4.16, 4.19, 4.20
- audit gap **public_evidence_invalid**: 4.19 hk_3f309c0d8875 |f_*| is of order Omega, so |f_* u| has scale Omega U.
- audit gap **public_evidence_invalid**: 4.19 hk_bf08f1a9bdbf Terms much smaller than the retained leading-order vertical balance may be dropped in the asymptotic limit.
- semantic gap **semantic_unverified_derivation**: Setting rho -> 0 removes the buoyancy term from 4.19, leaving 0 = -(1/rho0) partial p/partial z (4.20). (4.19, 4.20; blocked)
- semantic gap **semantic_unverified_derivation**: The candidate vertical Coriolis balance f_* u would give a vertical pressure variation of scale rho0 Omega H U, which is smaller than P = rho0 Omega L U by H/L << 1, so p is nearly z-independent and the hydrostatic balance persists. (4.13, 4.16, 4.19, 4.20; blocked)
- audit reason: The item uses verified equations 4.19, 4.20, 4.16 and 4.13; the displayed hydrostatic balance, homogeneous limit, pressure scale and aspect ratio all match the Lean raw formulas. The public stem states rho0 != 0, the unstratified limit rho -> 0, the established pressure scale P = rho0 Omega L U, H << L, and the vertical Coriolis scale Omega U, so the relevant preconditions are public. The scale comparison rho0 Omega H U << rho0 Omega L U follows from H << L and supports the qualitative claim that p is nearly z-independent. The Lean derivations are not semantically reviewed as passed, so kernel_verified_derivation is false, but the item does not overclaim Lean proof and no material defect was found.

### qb4::base2::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 4.13, 4.16, 4.20
- audit gap **public_evidence_invalid**: 4.16 hk_6b0a5786d937 \rho_0 \neq 0 and L \neq 0 so that P/(\rho_0 L) is defined and multiplication by \rho_0 L is valid.
- audit gap **public_evidence_invalid**: 4.16 hk_1393fa79cc74 rho0 ≠ 0 and L ≠ 0 (explicit in Lean; required algebraically when clearing the denominator and implicit in the physical division).
- semantic gap **semantic_unverified_derivation**: The candidate vertical Coriolis balance f_* u produces a vertical pressure variation of scale ρ0 Ω H U, whose ratio to P = ρ0 Ω L U is H/L ≪ 1, so p is nearly z-independent and the hydrostatic balance (4.20) persists. (4.13, 4.16, 4.20; changes_requested)
- audit reason: This is a trap item whose displayed statement is intentionally false; the reference answer correctly identifies the error. The corrected expressions match verified Lean equations: P = ρ0 Ω L U (4.16), H ≪ L (4.13), and the unstratified hydrostatic balance 0 = -(1/ρ0)∂p/∂z (4.20). The ratio ρ0 Ω H U / P = H/L ≪ 1 is algebraically correct given the publicly stated ρ0 ≠ 0 and L ≠ 0, so the vertical pressure variation is negligible and the hydrostatic balance does not fail. No material missing precondition or overclaim was found; the only gaps are Lean proof-structure caveats and the absence of a kernel-verified derivation, which do not make the item defective.

### qb4::base2::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.19, 4.20, 4.16, 4.18
- audit gap **public_evidence_invalid**: 4.19 hk_3f309c0d8875 |f_*| is of order Omega, so |f_* u| has scale Omega U.
- semantic gap **semantic_unverified_derivation**: Setting rho -> 0 removes the buoyancy term from (4.19), leaving the hydrostatic balance (4.20); the candidate vertical Coriolis pressure variation rho0*Omega*H*U is smaller than P = rho0*Omega*L*U by H/L << 1, so p is nearly z-independent. (4.19, 4.20, 4.16, 4.18; blocked)
- audit reason: The item's statement and rationale use verified equations (4.19), (4.20), (4.16) and the ordering from (4.18); the displayed expressions match the Lean raw_latex exactly, including the sign and 1/rho0 factor. The public statement explicitly supplies the decisive preconditions rho0 != 0, rho -> 0, H << L, and P = rho0*Omega*L*U, so the H/L << 1 comparison is well posed. The only unstated Lean side conditions (L != 0, Omega > 0) are harmless for an order-of-magnitude comparison and do not change the truth of the T/F claim. The derivation is source-supported but not semantically kernel-verified (4.19/4.20 are changes_requested/blocked), which is a gap rather than a defect; the item does not overclaim Lean proof.

### qb4::base2::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.16, 4.20, 4.19
- audit gap **required_hypothesis_unchecked**: 4.16 hk_eba6b157831e In the scaling estimate, the pressure-gradient acceleration P/(\rho_0 L) has the same scale as the rotation terms, namely \Omega U.
- audit gap **public_evidence_invalid**: 4.19 hk_3f309c0d8875 |f_*| is of order Omega, so |f_* u| has scale Omega U.
- semantic gap **semantic_unverified_derivation**: Integrating the candidate vertical Coriolis balance f_* u over depth H gives a vertical pressure variation of scale ρ0 Ω H U, which is smaller than P = ρ0 Ω L U by H/L ≪ 1, so p is nearly z-independent and leaves 0 = -(1/ρ0) ∂p/∂z. (4.16, 4.20; changes_requested)
- audit reason: The item uses verified equations 4.16 (P = ρ0 Ω L U) and 4.20 (0 = -(1/ρ0) ∂p/∂z), with 4.19 as the unstratified parent balance. The keyed option B correctly gives the vertical pressure variation scale ρ0 Ω H U, which is smaller than P by H/L ≪ 1, and the rationale correctly classifies the distractors. The public stem states ρ0 ≠ 0, ρ→0, H ≪ L, and the pressure scale; the only unstated Lean side condition is L ≠ 0, which is harmless because L is a positive horizontal length scale in the stated large-scale regime. No material defect or overclaim was found.

### qb4::base2::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 4.16, 4.19, 4.20
- semantic gap **semantic_unverified_derivation**: The buoyancy term -gρ/ρ0 vanishes in the limit ρ→0. (4.19; blocked)
- semantic gap **semantic_unverified_derivation**: The candidate vertical Coriolis balance f_* u gives a vertical pressure variation of scale ρ0 Ω H U, much smaller than P = ρ0 Ω L U because H ≪ L. (4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: Because the vertical Coriolis balance is negligible, p is nearly z-independent and 0 = -(1/ρ0) ∂p/∂z holds in the limit. (4.19, 4.20; blocked)
- audit reason: The item uses verified equations 4.16, 4.19 and 4.20. The pressure scale P = ρ0 Ω L U, the buoyancy term -gρ/ρ0, and the unstratified limit equation 0 = -(1/ρ0)∂p/∂z all match the verified expressions. The public stem states ρ0 ≠ 0, ρ→0, H ≪ L and the pressure scale, so the keyed options A, B and D are correct and C is correctly rejected. The Lean derivations for 4.19/4.20 are not semantically passed, so no kernel-verified derivation is claimed, but this is an evidence gap rather than a material defect in the item.

### c33::qb1::base1 — pass_with_gaps (qa, 4.4) — coverage: partial

- used verified equations: 4.21c, 4.21d
- used unverified equations: 4.21a
- **minor/unverified_math**: The item cites equation (4.21a) for the x-momentum equation, which textbook-lean records only as source_only (no separate verified node); however the identical formula is kernel-verified inside the 4.21c record, so the mathematical content is covered. → fix: Optionally cite (4.21c) instead of (4.21a), or add a verified 4.21a node.
- audit gap **public_evidence_invalid**: 4.21c hk_4755c1d50c35 All fields and derivative values are represented as unrestricted real scalars without a spatial-temporal domain or regularity assumptions
- semantic gap **semantic_unverified_derivation**: The horizontal momentum equations predict u and v with advection, Coriolis deflection, pressure-gradient forcing and eddy-viscous diffusion; the hydrostatic relation determines the vertical pressure gradient from density; continuity constrains the three-dimensional velocity field. (4.21c, 4.21d; blocked)
- suggested fix: No change required; optionally replace the citation (4.21a) with (4.21c) or add a verified 4.21a node in textbook-lean.
- audit reason: The reference answer reproduces the kernel-verified 4.21c momentum equations (x, y and hydrostatic z) and the verified 4.21d continuity equation exactly, with correct Coriolis signs, 1/ρ0 pressure terms and A/ν_E diffusion terms. The public stem states the Boussinesq setting with ρ0>0 (hence ρ0≠0) and the item's assumptions state sufficient differentiability, so the only Lean-required hypotheses that are scientific (ρ0≠0, smoothness) are publicly present; the remaining source-unclear entries are scalar-abstraction or prior-predicate encoding caveats. The qualitative role description is supported by the source and does not overclaim a Lean-proved derivation. The only gap is that (4.21a) is not separately kernel-verified, but its formula is verified within 4.21c, so this is a minor coverage note.

### qb1::base1::trap — pass_with_gaps (counterexample, 4.4) — coverage: full

- used verified equations: 4.21c, 4.21d
- semantic gap **semantic_unverified_derivation**: The statement is incorrect because it assigns the same sign to the horizontal Coriolis terms; the corrected system has $-fv$ in x-momentum and $+fu$ in y-momentum, with hydrostatic vertical balance and incompressible continuity. (4.21c, 4.21d; blocked)
- audit reason: This is a trap item: the displayed statement is intentionally false, and the reference answer correctly restores the verified 4.21c signs ($-fv$ in x-momentum, $+fu$ in y-momentum), the hydrostatic vertical balance, and the verified 4.21d continuity equation. The public stem states constant $\rho_0>0$, covering the nonzero-density condition; the remaining Lean hypotheses are proof-structure or scalar-abstraction caveats not needed for this sign check. No material missing precondition or overclaim was found.

### qb1::base1::mc — pass_with_gaps (multiChoice, 4.4) — coverage: partial

- used verified equations: 4.21c, 4.21d
- used unverified equations: 4.21a
- audit gap **public_evidence_invalid**: 4.21c hk_4755c1d50c35 All fields and derivative values are represented as unrestricted real scalars without a spatial-temporal domain or regularity assumptions
- audit reason: The item is a recapitulation multiple-choice question whose keyed options A, B, C restate the kernel-verified 4.21c record (x-momentum -fv, y-momentum +fu, hydrostatic 0 = -∂_z p - ρg), and whose rejection of D matches the verified 4.21d continuity equation ∂_x u + ∂_y v + ∂_z w = 0. The public stem states constant ρ0 > 0 and constant g, so the nonzero-denominator condition ρ0 ≠ 0 is satisfied publicly. The only unverified citation is 4.21a, but the item's keyed claims about the x-momentum Coriolis term are directly confirmed by the verified 4.21c record, so there is no coverage gap. No derivation beyond restating the displayed equations is asserted, and the rationale correctly classifies every option.

### c33::qb1::base2 — pass_with_gaps (qa, 4.4) — coverage: partial

- used verified equations: 4.21e, 4.21c, 4.21d
- used unverified equations: 4.21a
- audit gap **public_evidence_invalid**: 4.21c hk_f218b374f4fa \rho_0 \neq 0
- audit gap **public_evidence_invalid**: 4.21c hk_67949404a962 rho0 ≠ 0 (recorded, but not explicit in the source)
- audit gap **public_evidence_invalid**: 4.21e hk_543c3938296c u, v, w, and rho are differentiable enough for the product rule and divergence to apply.
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- audit gap **public_evidence_invalid**: 4.21e hk_cefad2827ce9 The 4.21 system is a recapitulation of equations already simplified by the Boussinesq approximation and preceding developments, rather than a newly introduced primitive equation.
- audit gap **public_evidence_invalid**: 4.21e hk_ad934187bde3 Sufficient differentiability of the physical fields for the displayed partial derivatives to exist; abstracted away by treating derivative values as real parameters.
- semantic gap **semantic_unverified_derivation**: The five equations (4.21a–e) form a closed system for u, v, w, p, rho, and this closed set is called the primitive equations. (4.21e, 4.21c, 4.21d; blocked)
- audit reason: The reference answer reproduces the kernel-verified density equation 4.21e exactly and correctly identifies A and kappa_E as horizontal and vertical eddy diffusivities. The public assumptions state the Boussinesq setting, rho0 > 0, hydrostatic vertical momentum, incompressible continuity, and sufficient differentiability. The closure/primitive-equations statement is qualitative and source-supported, though not kernel-proved because the momentum/continuity records have changes_requested semantic reviews and 4.21a is unverified; this is a coverage/evidence gap rather than a material mathematical defect.

### qb1::base2::trap — pass_with_gaps (counterexample, 4.4) — coverage: partial

- used verified equations: 4.21e
- used unverified equations: 4.21a
- audit gap **public_evidence_invalid**: 4.21e hk_543c3938296c u, v, w, and rho are differentiable enough for the product rule and divergence to apply.
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- audit gap **public_evidence_invalid**: 4.21e hk_ad934187bde3 Sufficient differentiability of the physical fields for the displayed partial derivatives to exist; abstracted away by treating derivative values as real parameters.
- semantic gap **semantic_unverified_derivation**: In (4.21e) the horizontal diffusion terms carry $\mathcal{A}$ and the vertical diffusion term carries $\kappa_E$; the five equations (4.21a–e) form a closed system for $u,v,w,p,\rho$. (4.21e; passed)
- audit reason: This is a deliberately false trap item: the stem misassigns $\mathcal{A}$ to the vertical diffusion term, and the reference answer correctly identifies the error and gives the corrected density equation, which matches the kernel-verified 4.21e (semantic review passed) term for term, including $\partial_z(\kappa_E\partial_z\rho)$. The closure claim (five equations for $u,v,w,p,\rho$) is a correct counting statement and is not contradicted by any verified record. The public assumptions state the Boussinesq setting, the eddy-coefficient status, and sufficient differentiability, so no material precondition is missing for the claim actually made. The only unstated Lean hypotheses (flux-form parent balance, scalar abstraction) are proof-structure caveats that do not affect the item's truth or key.

### qb1::base2::tf — pass_with_gaps (trueFalse, 4.4) — coverage: partial

- used verified equations: 4.21e, 4.21c, 4.21d
- used unverified equations: 4.21a
- audit gap **public_evidence_invalid**: 4.21c hk_f218b374f4fa \rho_0 \neq 0
- audit gap **public_evidence_invalid**: 4.21c hk_67949404a962 rho0 ≠ 0 (recorded, but not explicit in the source)
- audit gap **public_evidence_invalid**: 4.21e hk_543c3938296c u, v, w, and rho are differentiable enough for the product rule and divergence to apply.
- audit gap **public_evidence_invalid**: 4.21e hk_ad934187bde3 Sufficient differentiability of the physical fields for the displayed partial derivatives to exist; abstracted away by treating derivative values as real parameters.
- semantic gap **semantic_unverified_derivation**: Equation (4.21e) has horizontal diffusion with coefficient A and vertical diffusion with coefficient κ_E, and the five equations (4.21a–e) form a closed system for u,v,w,p,ρ. (4.21e, 4.21c, 4.21d; blocked)
- audit reason: The T/F statement uses verified equations 4.21e, 4.21c, and 4.21d. The verified 4.21e expression has horizontal A diffusion and vertical κ_E diffusion exactly as stated, and the verified 4.21c/4.21d records supply the momentum and continuity equations completing the five-equation system for u,v,w,p,ρ. The public assumptions state constant ρ0>0 and sufficient differentiability, covering the material preconditions; the remaining source-unclear entries are Lean proof-structure caveats or non-material encoding hypotheses. No material defect or overclaim was found.

### qb1::base2::mc — pass_with_gaps (multiChoice, 4.4) — coverage: partial

- used verified equations: 4.21e, 4.21c, 4.21d
- used unverified equations: 4.21a
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- semantic gap **semantic_unverified_derivation**: The five equations (4.21a–e) correspond to the five unknowns u, v, w, p, ρ, so the system is closed (option D is false). (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item's keyed options A, B, C are exactly the structure of the kernel-verified equation 4.21e (material derivative on the left; 𝒜 horizontal and κ_E vertical diffusion on the right), and the closure claim in the rationale is consistent with the verified 4.21c–e system in the five unknowns u, v, w, p, ρ. The public stem states constant ρ0>0 and constant g, covering the nonzero-denominator condition ρ0≠0 that the Lean formalization of 4.21c requires. The remaining source-unclear hypotheses are either Lean scalar-abstraction/proof-structure caveats (marked applicable:false) or differentiability conditions that the item does not rely on for its structural claims. No material defect found.

### c33::qb2::base1 — pass_with_gaps (qa, 4.4) — coverage: full

- used verified equations: 032, 4.22a, 4.21c, 4.21d
- semantic gap **semantic_unverified_derivation**: Expanding the conservative flux terms by the product rule gives the non-conservative advective terms plus u times the velocity divergence, and incompressibility eliminates the divergence term, so the conservative and non-conservative advective forms are equivalent. (032, 4.21c, 4.21d; blocked)
- audit reason: The item's conservative x-momentum equation matches the kernel-verified flux-form LHS (032) and RHS (4.22a) exactly, and the non-conservative advective terms and continuity equation match 4.21c and 4.21d. The public stem states the material preconditions: constant reference density ρ0>0 (so 1/ρ0 is defined) and sufficient differentiability of the velocity components. The product-rule/continuity equivalence is supported by the source derivation, though Lean does not kernel-verify the derivation itself because 4.21c/4.21d have changes_requested semantic review; this is an evidence gap, not a defect in the item. No material missing precondition, wrong expression, or overclaim was found.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.4) — coverage: full

- used verified equations: 4.21d, 4.21c, 4.22a
- audit gap **public_evidence_invalid**: 4.21d hk_8004de158163 The identifiers `ux`, `vy`, and `wz` are externally interpreted as ∂u/∂x, ∂v/∂y, and ∂w/∂z; Lean itself treats them as arbitrary real numbers.
- audit gap **public_evidence_invalid**: 4.21d hk_675d69881c9f The meaning of `gfd04_eq9` and the content of `incompressible_continuity_4_9` are unavailable from the supplied material.
- semantic gap **semantic_unverified_derivation**: Expanding ∂(uu)/∂x+∂(vu)/∂y+∂(wu)/∂z by the product rule gives u∂u/∂x+v∂u/∂y+w∂u/∂z+u(∂u/∂x+∂v/∂y+∂w/∂z), and incompressible continuity makes the last term zero, so the conservative and non-conservative x-momentum advective terms are equal. (4.21d, 4.21c, 4.22a; blocked)
- audit reason: The item uses the verified continuity equation 4.21d and the verified x-momentum advective/flux expressions from 4.21c/4.22a. The public statement explicitly supplies the Boussinesq constant reference density ρ0>0, sufficient differentiability, and incompressible continuity, so the product-rule identity and cancellation are valid. The rationale is algebraically correct and the keyed answer true is consistent. The only gap is that the Lean derivation is not semantically reviewed as passed, which is a coverage/evidence gap rather than a mathematical defect.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.4) — coverage: full

- used verified equations: 4.22a, 032, 4.21c
- semantic gap **semantic_unverified_derivation**: Option B is the conservative x-momentum equation (4.22a): flux-divergence advective terms, −fv Coriolis, and ν_E vertical diffusion. (032, 4.22a, 4.21c; blocked)
- audit reason: Option B's left-hand side matches the kernel-verified flux-form LHS (032) and its right-hand side matches the verified (4.22a) RHS, including the −fv Coriolis sign and ν_E vertical diffusion. The public stem states ρ0>0, sufficient differentiability, and incompressibility, covering the relevant source-unclear hypotheses for the used equations. Distractors A (non-conservative form), C (wrong Coriolis sign), and D (A instead of ν_E vertically) are correctly classified in the rationale. The derivation is not kernel-verified as a derivation (semantic_review changes_requested on 4.22a/4.21c), but the item makes no overclaim beyond the verified expression identification.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.4) — coverage: full

- used verified equations: 032, 4.22a, 4.21c
- semantic gap **semantic_unverified_derivation**: The conservative advective terms of (4.22a) are \partial(uu)/\partial x+\partial(vu)/\partial y+\partial(wu)/\partial z, the Coriolis term is -fv, the pressure-gradient term is -(1/\rho_0)\partial p/\partial x, and the vertical diffusion term is \partial_z(\nu_E\partial_z u). (032, 4.22a, 4.21c; blocked)
- audit reason: The item is a component-identification multiple-choice question about the conservative x-momentum equation. Option A matches the verified flux-form advective terms (032), option C matches the verified pressure-gradient term in 4.22a, and the false options B and D are correctly rejected because the verified Coriolis term is -fv and the vertical diffusion term uses \nu_E rather than \mathcal{A}. The public stem states \rho_0>0, sufficient differentiability, and incompressibility, covering the relevant nonzero-denominator and smoothness conditions. The 4.22a/4.21c records carry changes_requested semantic status, but the item asserts no derivation beyond the verified expressions, so this is an evidence gap rather than a material defect.

### c33::qb2::base2 — pass_with_gaps (qa, 4.4) — coverage: full

- used verified equations: 4.22b, 4.22c, 4.21c, 4.21d, 4.21e
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- semantic gap **semantic_unverified_derivation**: Applying the product rule to the flux terms produces the non-conservative advective terms plus a term proportional to the velocity divergence; incompressible continuity sets that term to zero, so the flux forms are equivalent to the non-conservative forms, with Coriolis, pressure-gradient and eddy-viscosity/diffusivity terms unchanged. (4.22b, 4.22c, 4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item's conservative y-momentum and density equations match the verified 4.22b and 4.22c right-hand sides exactly, and the conservative left-hand sides are the correct product-rule rewrites of the verified 4.21c/4.21e advective terms using the verified continuity equation 4.21d. The public stem states the Boussinesq approximation with rho_0>0, sufficient differentiability of u, v, w, rho, p, and the incompressible continuity condition, covering the relevant source-unclear hypotheses. The asserted derivation (product rule plus continuity) is source-supported but not kernel-verified because the relevant Lean records carry changes_requested/blocked semantic status; this is an evidence gap, not a defect in the item.

### qb2::base2::tf — pass_with_gaps (trueFalse, 4.4) — coverage: full

- used verified equations: 4.22c
- semantic gap **semantic_unverified_derivation**: The conservative density equation (4.22c) has advective terms ∂(uρ)/∂x+∂(vρ)/∂y+∂(wρ)/∂z and vertical diffusion term ∂_z(κ_E∂_zρ). (4.22c; changes_requested)
- audit reason: The item is a true/false statement about the structure of the conservative density equation (4.22c). The verified 4.22c raw_latex confirms the vertical diffusion term ∂_z(κ_E∂_zρ) and the horizontal diffusion terms, and the flux-form advective terms ∂(uρ)/∂x+∂(vρ)/∂y+∂(wρ)/∂z are the conservative LHS supported by the derivation summary. The public statement explicitly includes the Boussinesq approximation with ρ0>0, sufficient differentiability, and incompressible continuity, covering the relevant source_unclear_hypotheses (hk_e40e21dfabaa, hk_953dc5227848). No material missing precondition, wrong expression, or overclaim was found; the key (true) is consistent with the verified equation.

### qb2::base2::sc — pass_with_gaps (singleChoice, 4.4) — coverage: full

- used verified equations: 4.22c, 4.21e, 4.21d
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- semantic gap **semantic_unverified_derivation**: Option A is the conservative (flux-form) density equation (4.22c), obtained from the non-conservative form (4.21e) by the product rule and incompressible continuity (4.21d); option B is the non-conservative form; C and D misassign the diffusivities. (4.22c, 4.21e, 4.21d; changes_requested)
- audit reason: The item asks to identify the conservative density equation (4.22c). Option A's right-hand side is exactly the kernel-verified 4.22c diffusion operator (𝒜 horizontal, κ_E vertical), and its flux-form left-hand side is the conservative rewrite of the verified 4.21e using the verified continuity 4.21d. The stem publicly states the Boussinesq/constant-ρ0 setting, sufficient differentiability, and incompressibility, covering the relevant source-unclear hypotheses; the remaining entries are Lean encoding caveats. The rationale correctly classifies B as the non-conservative form and C/D as misassigned diffusivities, so the key is unique and consistent.

### qb2::base2::mc — pass_with_gaps (multiChoice, 4.4) — coverage: full

- used verified equations: 4.22b, 4.22c, 4.21c, 4.21e
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- semantic gap **semantic_unverified_derivation**: The conservative y-momentum equation (4.22b) contains +fu and vertical diffusion ∂_z(ν_E ∂_z v), not κ_E. (4.22b, 4.21c; blocked)
- semantic gap **semantic_unverified_derivation**: The conservative density equation (4.22c) has flux-form advective terms ∂(uρ)/∂x+∂(vρ)/∂y+∂(wρ)/∂z and vertical diffusion ∂_z(κ_E ∂_z ρ), not 𝒜. (4.22c, 4.21e; changes_requested)
- audit reason: The item's keyed options A and C match the verified expressions: 4.21c/4.22b carry +fu and ∂_z(ν_E ∂_z v), and 4.21e/4.22c carry the flux-form advective terms and ∂_z(κ_E ∂_z ρ). The public stem states the Boussinesq setting with ρ0>0, sufficient differentiability, and incompressible continuity, covering the relevant source-unclear hypotheses (ρ0≠0, product-rule smoothness). The distractors B and D are correctly classified false because they swap ν_E/κ_E with κ_E/𝒜. The only gap is that the Lean derivations for 4.22b/4.22c are not semantically passed, which is a coverage gap rather than a defect in the item.

### c34::qb1::base — pass_with_gaps (qa, 4.5) — coverage: partial

- used verified equations: 038, 4.23, 4.24
- used unverified equations: 4.21a
- semantic gap **semantic_unverified_derivation**: Dividing the eight-term scale sequence by Omega U yields 1/(Omega T), U/(Omega L), U/(Omega L), (WL/UH)(U/(Omega L)), 1, P/(rho0 Omega L U), A/(Omega L^2), nu_E/(Omega H^2) (038, 4.23, 4.24; changes_requested)
- semantic gap **semantic_unverified_derivation**: The first two ratios are the temporal Rossby number Ro_T = 1/(Omega T) and the Rossby number Ro = U/(Omega L) (4.23, 4.24; changes_requested)
- audit reason: The item's eight-term scale sequence matches kernel-verified equation 038 exactly, and the two identified ratios match the verified definitions 4.23 (Ro_T = 1/(Omega T)) and 4.24 (Ro = U/(Omega L)). All nonzero-denominator and positivity conditions the Lean records require (Omega>0, T>0, L>0, H>0, rho0>0, U>0) plus the three scaling assumptions are stated verbatim in the public stem. The only derivation is term-by-term division of the verified sequence, which is elementary and correct; the semantic-review status of the records is changes_requested, so the derivation is not claimed as kernel-verified, but no material defect exists.

### c34::qb1::trap — pass_with_gaps (counterexample, 4.5) — coverage: full

- used verified equations: 4.23, 4.24
- audit gap **public_evidence_invalid**: 4.23 hk_56e613d880d0 Omega != 0
- audit gap **public_evidence_invalid**: 4.23 hk_5b02ad0457e5 T != 0
- audit gap **public_evidence_invalid**: 4.23 hk_c49aaf7c0f4f Horizontal velocity components have a common nonzero characteristic scale U > 0.
- audit gap **public_evidence_invalid**: 4.23 hk_d0d15a25f0bc The local temporal acceleration scales as |\partial u/\partial t| \sim U/T.
- audit gap **public_evidence_invalid**: 4.23 hk_a9b6c6fbf704 The Coriolis acceleration scales as |f v| \sim \Omega U, with |f| taken on the order of \Omega.
- audit gap **public_evidence_invalid**: 4.23 hk_b4ff13cbe3c8 T, U, and \Omega are nonzero, with T>0, U>0, and \Omega>0.
- audit gap **public_evidence_invalid**: 4.23 hk_3b938b2c0cb9 An auxiliary common velocity scale U is introduced and required to be nonzero, although it is not present in equation (4.23).
- audit gap **public_evidence_invalid**: 4.24 hk_fbe7d0121ffe Omega != 0
- audit gap **public_evidence_invalid**: 4.24 hk_7f7a5c5dae1e L != 0
- audit gap **public_evidence_invalid**: 4.24 hk_856ec55201b7 With characteristic velocity U and horizontal length scale L, advective acceleration scales as U^2/L and Coriolis acceleration as Omega U.
- audit gap **public_evidence_invalid**: 4.24 hk_785750b62fa5 U > 0 and Omega > 0 are nonzero characteristic scales.
- semantic gap **semantic_unverified_derivation**: Dividing the local-acceleration scale U/T by the Coriolis scale ΩU gives 1/(ΩT), so Ro_T = 1/(ΩT). (4.23; changes_requested)
- semantic gap **semantic_unverified_derivation**: Dividing the advective scale U^2/L by the Coriolis scale ΩU gives U/(ΩL), so Ro = U/(ΩL). (4.24; changes_requested)
- audit reason: This is an intentionally false trap item: the displayed statement inverts both dimensionless ratios, and the reference answer correctly restores Ro_T = 1/(ΩT) and Ro = U/(ΩL), matching verified equations 4.23 and 4.24. All relevant nonzero/positive scale conditions (Ω>0, T>0, L>0, U>0) and the three term scales are stated in the public assumptions, so no material precondition is missing. The derivation is source-supported and algebraically correct, though Lean's semantic review for 4.23/4.24 is changes_requested, so kernel_verified_derivation is recorded false as a gap rather than a defect.

### c34::qb1::tf — pass_with_gaps (trueFalse, 4.5) — coverage: full

- used verified equations: 4.23, 4.24
- semantic gap **semantic_unverified_derivation**: Dividing U/T by ΩU gives Ro_T = 1/(ΩT), and dividing U²/L by ΩU gives Ro = U/(ΩL). (4.23, 4.24; changes_requested)
- audit reason: The T/F statement uses only verified equations 4.23 and 4.24, and both displayed expressions Ro_T = 1/(ΩT) and Ro = U/(ΩL) match the kernel-verified raw_latex exactly, as do the two cancellation steps in the rationale. The public statement explicitly supplies the positivity/nonzero scale conditions (Ω>0, T>0, L>0, U>0) that the semantic review flagged as implicit, so no material precondition is missing. The only gap is that the Lean derivations carry semantic_status=changes_requested, so kernel_verified_derivation is false; this is an evidence gap, not a defect in the item.

### c34::qb1::sc — pass_with_gaps (singleChoice, 4.5) — coverage: full

- used verified equations: 4.23, 4.24
- semantic gap **semantic_unverified_derivation**: Ro_T = (U/T)/(ΩU) = 1/(ΩT) and Ro = (U^2/L)/(ΩU) = U/(ΩL) (4.23, 4.24; changes_requested)
- audit reason: The item uses verified equations 4.23 and 4.24, and option B's expressions Ro_T = 1/(ΩT) and Ro = U/(ΩL) match the kernel-verified formulas exactly. The public stem states all relevant positivity/nonzero scale conditions (Ω>0, T>0, L>0, U>0) and the three term scales, so the required hypotheses are satisfied publicly. The rationale correctly classifies the distractors as reciprocal or mis-cancelled variants. The only gap is that the Lean derivations carry changes_requested semantic status, which is a harness-tracked evidence gap rather than a defect in the item.

### c34::qb1::mc — pass_with_gaps (multiChoice, 4.5) — coverage: full

- used verified equations: 038, 4.23, 4.24
- semantic gap **semantic_unverified_derivation**: Dividing the local-acceleration scale U/T by the Coriolis scale Omega U gives 1/(Omega T) (option A). (038, 4.23; changes_requested)
- semantic gap **semantic_unverified_derivation**: Dividing the advective scale U^2/L by the Coriolis scale Omega U gives U/(Omega L) (option B). (038, 4.24; changes_requested)
- semantic gap **semantic_unverified_derivation**: Dividing the vertical-advection scale WU/H by Omega U gives W/(Omega H), not WL/(UH) (option C is false). (038; changes_requested)
- semantic gap **semantic_unverified_derivation**: Dividing the Coriolis scale Omega U by itself gives 1, not Omega U (option D is false). (038; changes_requested)
- audit reason: The item uses verified equations 038, 4.23 and 4.24. The stem's scale list matches 038 exactly, and the keyed options A and B reproduce the verified ratios 1/(Omega T) and U/(Omega L) obtained by dividing U/T and U^2/L by Omega U. The public stem states all positivity/nonzero scale conditions (Omega, T, L, H, rho0, U > 0) that the divisions and cancellations require, and the rationale correctly classifies the false distractors C and D. Semantic review of 4.23/4.24 is changes_requested, so the derivations are not counted as kernel-verified, but this is an evidence gap rather than a defect in the item.

### c34::qb2::base1 — pass_with_gaps (qa, 4.5) — coverage: full

- used verified equations: 038, 4.25
- semantic gap **semantic_unverified_derivation**: WL/(UH) is generally of the order of the Rossby number, and P/(ρ0 Ω L U) is of order unity; the last two ratios measure horizontal and vertical friction relative to the Coriolis term, with only the vertical-friction ratio named as Ek = ν_E/(ΩH²). (038, 4.25; changes_requested)
- audit reason: The item uses the verified scale-term list (038) and the verified Ekman-number definition (4.25); the stated ratios WL/(UH) and P/(ρ0 Ω L U) are the correct dimensionless forms obtained by dividing the verified terms by ΩU, and Ek = ν_E/(ΩH²) matches exactly. The public stem explicitly states Ω≠0 and H≠0, the only denominators the Ekman definition needs; the remaining 038 side conditions (L≠0, ρ0≠0, U≠0) are not needed for the item's qualitative order-of-magnitude claims and are not material. The numerical illustration (Ek ≈ 1.4×10⁻² for ν_E=10⁻², Ω=7.3×10⁻⁵, H=100) is arithmetically correct, and the qualitative statement that small Ek permits neglect of friction except in boundary layers is a standard scaling remark consistent with the verified definition. No material defect found; the semantic-review 'changes_requested' statuses are formalization side-condition caveats, not contradictions with the item.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.5) — coverage: full

- used verified equations: 4.25
- audit gap **public_evidence_invalid**: 4.25 hk_a3e40c2d569b Omega != 0
- audit gap **public_evidence_invalid**: 4.25 hk_cb93f8bdf09e H != 0
- semantic gap **semantic_unverified_derivation**: A small Ekman number indicates dissipative terms may be negligible in the interior, but vertical friction must be retained because it creates an important boundary layer. (4.25; changes_requested)
- audit reason: The item is a trap/counterexample whose corrected claim uses the kernel-verified Ekman-number definition (4.25), and the displayed expression matches exactly. The public reference answer explicitly states the nonzero-denominator conditions Omega != 0 and H != 0, so the Lean-required hypotheses for 4.25 are satisfied publicly. The remaining source-unclear entries for 4.25 are pure Lean encoding caveats about an auxiliary U and do not affect the item's truth. The qualitative boundary-layer correction is consistent with the verified definition and does not overclaim a Lean-proved derivation.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.5) — coverage: full

- used verified equations: 4.25
- semantic gap **semantic_unverified_derivation**: Ek = ν_E/(Ω H²) is the ratio of the vertical-friction scale to the Coriolis scale, and is small for geophysical flows even with ν_E = 10⁻² m²/s. (4.25; changes_requested)
- audit reason: The item's only mathematical content is the definition Ek = ν_E/(Ω H²), which matches kernel-verified equation 4.25 exactly, and the statement publicly states the two nonzero denominators Ω≠0 and H≠0 that the formula requires. The remaining Lean hypotheses for 4.25 concern an auxiliary velocity scale U introduced only in the formalization and are not used by the item, so they are non-applicable proof-structure caveats. The qualitative claim that Ek is small for geophysical flows is an order-of-magnitude statement consistent with the verified definition and the rationale's arithmetic (Ek ≈ 1.4×10⁻² for the quoted values). No material defect found.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.5) — coverage: full

- used verified equations: 4.25, 038
- audit gap **public_evidence_invalid**: 038 hk_55a3415842ab If the subsequent dimensionless-ratio sequence were also to be represented, Omega != 0 and U != 0 would additionally be required.
- audit gap **public_evidence_invalid**: 4.25 hk_a3e40c2d569b Omega != 0
- audit gap **public_evidence_invalid**: 4.25 hk_cb93f8bdf09e H != 0
- semantic gap **semantic_unverified_derivation**: The vertical-friction ratio ν_E/(Ω H²) is named the Ekman number, so option B is correct. (4.25, 038; changes_requested)
- audit reason: The item's keyed option B states exactly the kernel-verified Ekman-number definition Ek = ν_E/(Ω H²) from equation 4.25, and the vertical-friction ratio ν_E U/H² divided by the Coriolis scale ΩU from equation 038 reduces to the same expression. The public assumptions state Ω≠0 and H≠0, the only denominators the keyed formula needs; the remaining source-unclear hypotheses concern the auxiliary U encoding or unused entries of 038 and are non-material. The distractors A, C and D are correctly classified as wrong by the rationale (wrong length scale or wrong interpretation). No material defect found.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.5) — coverage: full

- used verified equations: 038, 4.24, 4.25
- semantic gap **semantic_unverified_derivation**: WL/(UH) is generally of the order of the Rossby number (038, 4.24; changes_requested)
- semantic gap **semantic_unverified_derivation**: P/(rho0 Omega L U) is of order unity (038; changes_requested)
- semantic gap **semantic_unverified_derivation**: Small Ek does not permit dropping the vertical friction term because it creates an important boundary layer (4.25; changes_requested)
- audit reason: The item uses the verified scale list (038) and the verified definitions of the Rossby number (4.24) and Ekman number (4.25). The ratios WL/(UH) and P/(rho0 Omega L U) are exactly the quotients of the verified scale terms by Omega U, and the keyed options A, B and D are consistent with the verified definitions and the standard scaling argument, while C is correctly rejected. The stem states Omega != 0 and H != 0; the remaining nonzero-scale conditions (L, rho0, T) are not needed to decide any option, since the item makes only order-of-magnitude statements. No material defect found; the boundary-layer retention claim is qualitative and not overclaimed as a Lean derivation.

### c34::qb2::base2 — pass_with_gaps (qa, 4.5) — coverage: full

- used verified equations: 4.24, 4.25, 4.26
- semantic gap **semantic_unverified_derivation**: Writing Re=UL/ν_E as (U/(ΩL))·(ΩH²/ν_E)·(L/H)² and substituting Ro and Ek gives Re=(Ro/Ek)(L/H)². (4.24, 4.25, 4.26; changes_requested)
- semantic gap **semantic_unverified_derivation**: For geophysical flows Ro is of order unity or slightly less, Ek≪1 and H/L≪1, so Re is extremely large. (4.26; changes_requested)
- audit reason: The item uses the verified definitions of Ro and Ek and the verified identity Re=(Ro/Ek)(L/H)^2, with all expressions matching Lean. The public stem explicitly states Ω≠0, L≠0, H≠0 and ν_E≠0, covering the nonzero-denominator conditions needed for the algebra. The qualitative geophysical conclusion follows from the stated scaling regime and does not overclaim a kernel-verified asymptotic theorem. The semantic-review caveats concern Lean encoding details and do not create a material defect in this item.

### qb2::base2::trap — pass_with_gaps (counterexample, 4.5) — coverage: full

- used verified equations: 4.24, 4.25, 4.26
- semantic gap **semantic_unverified_derivation**: Substituting the definitions gives Re=(Ro/Ek)(L/H)^2, so the claimed factor (H/L)^2 is false. (4.24, 4.25, 4.26; changes_requested)
- audit reason: The trap statement is intentionally false, and the reference answer correctly identifies the error: verified equations 4.24, 4.25, and 4.26 give Re=(Ro/Ek)(L/H)^2, not (Ro/Ek)(H/L)^2. The public stem states that all scales are nonzero, covering the required denominators Ω, L, H, and ν_E. The derivation is source-supported and expression-verified, though the Lean records have semantic_status changes_requested, so kernel_verified_derivation is false; this is an evidence gap rather than a defect in the item.

### qb2::base2::tf — pass_with_gaps (trueFalse, 4.5) — coverage: full

- used verified equations: 4.24, 4.25, 4.26
- semantic gap **semantic_unverified_derivation**: Re = (Ro/Ek)(L/H)^2 follows from the definitions of Re, Ro and Ek. (4.24, 4.25, 4.26; changes_requested)
- semantic gap **semantic_unverified_derivation**: Because Ro is of order unity or slightly less, Ek << 1 and H/L << 1, Re is extremely large. (4.26; changes_requested)
- audit reason: The item uses the verified definitions of Ro (4.24) and Ek (4.25) and the verified identity (4.26); the displayed expressions match the Lean raw formulas exactly. The public statement explicitly says all scales are nonzero, covering the denominator conditions Ω≠0, L≠0, H≠0 and ν_E≠0 required by those equations. The algebraic derivation is correct, and the qualitative conclusion that Re is extremely large follows from Ro ≲ 1, Ek ≪ 1 and H/L ≪ 1. The only gap is that the semantic review status of the used equations is changes_requested, so the derivation is not credited as kernel-verified; this is an evidence gap, not a defect in the item.

### qb2::base2::sc — pass_with_gaps (singleChoice, 4.5) — coverage: full

- used verified equations: 4.24, 4.25, 4.26
- semantic gap **semantic_unverified_derivation**: Substituting the definitions gives Re = (Ro/Ek)(L/H)^2, so A is correct. (4.24, 4.25, 4.26; changes_requested)
- audit reason: The item uses the verified definitions of Ro (4.24), Ek (4.25), and the verified identity (4.26). Option A matches the verified expression exactly, and the public stem states that all scales are nonzero, covering the required denominator conditions. The other options are correctly identified as false by the rationale. No material defect was found.

### qb2::base2::mc — pass_with_gaps (multiChoice, 4.5) — coverage: full

- used verified equations: 4.24, 4.25, 4.26
- semantic gap **semantic_unverified_derivation**: Re = (Ro/Ek)(L/H)^2 follows from the definitions of Re, Ro and Ek, and hence Re is extremely large for geophysical flows since Ro ≲ 1, Ek ≪ 1 and H/L ≪ 1. (4.24, 4.25, 4.26; changes_requested)
- audit reason: The item uses the verified definitions of Ro (4.24) and Ek (4.25) and the verified identity (4.26) Re=(Ro/Ek)(L/H)^2. Option A matches the verified expression exactly, option B is the inverted (false) form, and the stem's 'all scales nonzero' covers the nonzero-denominator hypotheses (Omega, L, H, nuE) required by the used equations. Option C's qualitative conclusion (Re extremely large when Ro≲1, Ek≪1, H/L≪1) is a correct scaling consequence of the verified identity, and option D is correctly keyed false. No material missing precondition, wrong expression, or overclaim was found; the only gap is that the derivation is not kernel-verified under semantic review (changes_requested), which is a tracked gap rather than a defect.

### c34::qb2::base3 — pass_with_gaps (qa, 4.5) — coverage: full

- used verified equations: 4.27, 4.24
- semantic gap **semantic_unverified_derivation**: The ratio of the buoyancy term to the pressure-gradient term is Ro · gHΔρ/(ρ0U²), which defines Ri = gHΔρ/(ρ0U²). (4.27, 4.24; changes_requested)
- audit reason: The item uses verified equations 4.27 (Richardson number) and 4.24 (Rossby number), and both expressions match the Lean-verified formulas exactly. All nonzero denominator conditions (ρ0, Ω, L, U, H) are explicitly stated in the public stem, and the scale-comparison nature of the derivation is clear from the wording. The derivation is supported by the source and the Lean derivation summary, though the semantic review status for 4.27 is changes_requested (recommendation approve), so kernel_verified_derivation is recorded as false; this is a semantic/evidence gap, not a material defect. No material missing preconditions, wrong expressions, or overclaims were found.

### qb2::base3::trap — pass_with_gaps (counterexample, 4.5) — coverage: full

- used verified equations: 4.27, 4.24
- semantic gap **semantic_unverified_derivation**: The hydrostatic scale ratio gHΔρ/P with P ~ ρ0ΩLU equals Ro·gHΔρ/(ρ0U²), so the Richardson number is gHΔρ/(ρ0U²), not gHΔρ/(ρ0ΩLU); and Ri may be much less than, on the order of, or much greater than unity. (4.27, 4.24; changes_requested)
- audit reason: This is an intentionally false trap item: the displayed Ri = gHΔρ/(ρ0ΩLU) is deliberately wrong, and the reference answer correctly identifies it as Ro·Ri and gives the kernel-verified definition Ri = gHΔρ/(ρ0U²) (equation 4.27) using Ro = U/(ΩL) (equation 4.24). All nonzero denominators the correction relies on (ρ0, Ω, L, U, H) are stated in the public stem, and the qualitative claim that Ri may be ≪1, ~1, or ≫1 is consistent with the scale-comparison definition. No material missing precondition, wrong expression, or overclaim was found; the only gap is that the Lean derivation is not semantically reviewed as a derivation, which does not make the item defective.

### qb2::base3::tf — pass_with_gaps (trueFalse, 4.5) — coverage: full

- used verified equations: 4.27
- audit gap **public_evidence_invalid**: 4.27 hk_a9e2b1b6ceea Dimensionless ratios are estimated by comparing characteristic term magnitudes, disregarding order-unity coefficients.
- semantic gap **semantic_unverified_derivation**: The Richardson number is defined as gHΔρ/(ρ0U^2) from the hydrostatic scale ratio, and for geophysical flows its value may be much less than, on the order of, or much greater than unity, depending on whether stratification effects are negligible, important or dominant. (4.27; changes_requested)
- audit reason: The item uses verified equation 4.27, and its Richardson number expression gHΔρ/(ρ0U^2) matches the Lean raw_latex exactly. The public statement explicitly includes the key nonzero denominators ρ0≠0, U≠0, H≠0, L≠0, and Ω≠0, and frames the ratio as an order-of-magnitude scale comparison. The qualitative claim that Ri may be much less than, on the order of, or much greater than unity corresponding to negligible, important, or dominant stratification is consistent with the verified definition and standard scale analysis. No material defect found.

### qb2::base3::sc — pass_with_gaps (singleChoice, 4.5) — coverage: full

- used verified equations: 4.27, 4.24
- semantic gap **semantic_unverified_derivation**: The ratio gHΔρ/P with P ~ ρ0ΩLU equals Ro·gHΔρ/(ρ0U²), so the Richardson number is gHΔρ/(ρ0U²). (4.27, 4.24; changes_requested)
- audit reason: Option B is exactly the kernel-verified Richardson number 4.27, and the rationale's intermediate step uses the verified Rossby number 4.24 correctly: gHΔρ/(ρ0ΩLU) = Ro·gHΔρ/(ρ0U²). The public stem explicitly states all nonzero denominators (ρ0, Ω, L, U, H) and the scaling P ~ ρ0ΩLU, so no material precondition is missing. The distractors are correctly classified (A is Ro·Ri, C is the reciprocal, D has the wrong denominator). The only gap is that the derivation is not kernel-verified as a derivation (semantic review changes_requested), which is a harness gap, not an item defect.

### qb2::base3::mc — pass_with_gaps (multiChoice, 4.5) — coverage: full

- used verified equations: 4.27, 4.24
- semantic gap **semantic_unverified_derivation**: The hydrostatic scale ratio equals $Ro\cdot gH\Delta\rho/(\rho_0U^2)$, which defines $Ri=gH\Delta\rho/(\rho_0U^2)$; B is $Ro\cdot Ri$, not $Ri$. (4.27, 4.24; changes_requested)
- audit reason: The item uses the verified Richardson-number definition (4.27) and Rossby-number definition (4.24). Option A matches 4.27 exactly, option B is correctly identified as $Ro\cdot Ri$ rather than $Ri$, and the qualitative statements C and D are consistent with the verified definition and rationale. The public stem states the relevant nonzero denominators and scaling assumptions, and no material defect or overclaim was found.

### c35::qb1::base — pass_with_gaps (qa, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e, 4.7c
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: Equations (4.21) contain first-order time derivatives of u, v, and ρ, so u, v, ρ are state variables requiring initial conditions, while w and p have no time derivative and are diagnostic (4.21c, 4.21d, 4.21e; blocked)
- semantic gap **semantic_unverified_derivation**: Retaining a non-hydrostatic formalism introduces ∂w/∂t (see 4.7c), so w becomes a state variable requiring an initial condition (4.7c; blocked)
- audit reason: The item is a qualitative classification question whose claims are directly readable from the verified 4.21c (x/y-momentum with ∂u/∂t, ∂v/∂t and hydrostatic z-momentum without ∂w/∂t), 4.21d (continuity without ∂w/∂t), 4.21e (density equation with ∂ρ/∂t), and 4.7c (non-hydrostatic vertical momentum with ∂w/∂t). All expressions match the verified Lean records, and the reference answer's caveat that pressure determination is treated separately is consistent. The only Lean-required hypotheses (ρ0 ≠ 0, scalarization/closure caveats) do not affect the state-versus-diagnostic classification, so no material precondition is missing. The 4.21c and 4.7c semantic reviews are blocked, so no kernel-verified derivation is claimed; this is an evidence gap, not a defect in the item.

### c35::qb1::trap — pass_with_gaps (counterexample, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e, 4.7c
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: In the hydrostatic equations (4.21) w and p have no time derivative and are diagnostic; retaining the non-hydrostatic formalism introduces ∂w/∂t in (4.7c), so w becomes a state variable requiring an initial condition, while p remains diagnostic. (4.21c, 4.21d, 4.21e, 4.7c; blocked)
- audit reason: The item is a deliberately false trap statement whose correction is right: the verified 4.21c–e contain no ∂w/∂t (so w and p are diagnostic in the hydrostatic set), while the verified 4.7c explicitly begins with ∂w/∂t, making w a state variable requiring an initial condition in the non-hydrostatic formalism. The item's expressions match the verified Lean formulas, and the reference answer's correction is consistent with them. The only Lean-required hypotheses (ρ0 ≠ 0, diffusion closures, averaged continuity, scalarization caveats) belong to derivations the item does not perform, so they are non-applicable proof-structure caveats rather than material missing preconditions. The derivation is not kernel-verified (4.7c/4.21c semantic review is blocked), which is a coverage gap, not a defect in the item's claim.

### c35::qb1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: u, v, and ρ each require an initial condition because their equations contain first-order time derivatives, whereas w and p have no time derivative and are diagnostic. (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item's qualitative claim is supported by the verified 4.21c, 4.21d, and 4.21e records: x- and y-momentum contain ∂u/∂t and ∂v/∂t, the density equation contains ∂ρ/∂t, and continuity and hydrostatic z-momentum contain no time derivatives of w or p. The unverified 4.21a/4.21b labels are not needed because the same momentum content is present in verified 4.21c. No material missing precondition or expression mismatch affects the true/false key; the only gap is that the Lean derivation is not semantically reviewed as a derivation, which is a coverage gap rather than a defect.

### c35::qb1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: Equations (4.21) contain first-order time derivatives of u, v, and ρ, so these three fields are state variables needing initial conditions; w and p have no time derivative and are diagnostic. (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item is a qualitative classification of the hydrostatic system (4.21). The verified 4.21c–e records confirm ∂u/∂t, ∂v/∂t, and ∂ρ/∂t appear while w and p have no time derivatives, so key B is correct and the rationale correctly classifies the distractors. The only unverified components are 4.21a–b (horizontal momentum), which are not needed to distinguish the options since 4.21c already contains the x/y momentum time derivatives. No material missing precondition or overclaim was found; the Lean semantic-review caveats on 4.21c/d are proof-structure issues not affecting the item's claim.

### c35::qb1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e, 4.7c
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: In the hydrostatic formalism (4.21), u, v, ρ carry first-order time derivatives and therefore require initial conditions, while w and p have no time derivative and are diagnostic. (4.21c, 4.21d, 4.21e; blocked)
- semantic gap **semantic_unverified_derivation**: In the non-hydrostatic formalism, (4.7c) contains ∂w/∂t, so w becomes a state variable requiring an initial condition. (4.7c; blocked)
- audit reason: The item is a purely qualitative classification of state versus diagnostic variables, and every keyed option is directly readable from the kernel-verified displays: 4.21c/4.21e contain ∂u/∂t, ∂v/∂t, ∂ρ/∂t, 4.21d and the 4.21c vertical balance contain no ∂w/∂t or ∂p/∂t, and 4.7c begins with ∂w/∂t. Option D is correctly rejected since p has no time derivative in either formalism. The Lean-required hypotheses (ρ0 ≠ 0, averaged continuity, eddy-viscosity closure, flux-form parent balance) belong only to the recapitulation derivations and are not used by the classification, so their absence from the public stem is not material. No expression mismatch, key ambiguity, or overclaim was found.

### c35::qb2::base1 — pass_with_gaps (qa, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: The standard hyperbolic/parabolic/elliptic classification applies to a single second-order linear PDE and determines which boundary segments require data via characteristics. (4.21c, 4.21d, 4.21e; blocked)
- semantic gap **semantic_unverified_derivation**: The coupled GFD system (4.21) is not a single second-order equation, so the standard classification cannot be applied directly to it. (4.21c, 4.21d, 4.21e; blocked)
- semantic gap **semantic_unverified_derivation**: The equation type can change with the solution itself because information is carried by both advection and wave propagation, so required boundary conditions can change over time. (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item is a qualitative conceptual question about PDE classification and the coupled GFD system (4.21). It uses the verified equations 4.21c–e only to identify the system as coupled (momentum, continuity, density), and its expressions are consistent with the verified Lean records. The reference answer's claims about characteristics, boundary data, and solution-dependent type change are standard textbook statements supported by the source structure, not contradicted by any verified equation. No material missing precondition or overclaim was found; the only gaps are that the classification theorem itself and the solution-dependent type-change claim are not kernel-verified, which is acceptable for a qualitative item.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: The standard hyperbolic/parabolic/elliptic classification of second-order PDEs cannot be applied once and for all to the coupled GFD system (4.21), and the number/type of boundary conditions may change with the evolving solution. (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item is an intentionally false trap about applying standard second-order PDE classification to the coupled GFD system (4.21). The verified Lean records 4.21c–e confirm that (4.21) is a coupled system of momentum, continuity, and density equations, so the reference answer's correction is qualitatively consistent with the verified math. No expression mismatch, key contradiction, or material missing precondition affects the trap's truth value; the item does not rely on a Lean-verified derivation of the classification claim, and it does not overclaim that Lean proved it.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: The classification of the coupled GFD system (4.21) cannot be fixed once and for all; its type can change with the solution, and because information travels by both advection and waves, the number and type of required boundary conditions can change over time. (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item is a qualitative true/false statement about the coupled GFD system (4.21), whose verified components 4.21c–e are correctly referenced without any altered expression. No formula, sign, factor, or domain condition is asserted that could conflict with the verified Lean records, and the item makes no algebraic derivation that would require the blocked/changes_requested side conditions (rho0≠0, differentiability, flux-form balance) to be stated publicly. The claim that boundary-condition count/type can vary with the solution is a textbook-level qualitative statement supported by the source rationale, not a kernel-verified derivation, and the item does not overclaim Lean verification. No material defect found; the only gap is that the qualitative classification claim itself is not kernel-verified, which is a coverage note rather than a failure.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: The standard hyperbolic/parabolic/elliptic classification of a single second-order PDE cannot be applied once and for all to the coupled GFD system (4.21), because the system is coupled and its type can change with the solution as advection and wave propagation enter or leave through the same boundary segment at different times. (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item is a qualitative single-choice question about why the standard second-order PDE classification cannot fix boundary conditions for the coupled GFD system (4.21). It uses the verified coupled system components 4.21c–e only qualitatively; no formula is misstated, and the keyed option B correctly captures the coupled, solution-dependent-type rationale while the distractors are correctly classified as false. The Lean-required hypotheses for 4.21c–e (ρ0≠0, differentiability, flux-form parent balance) belong to algebraic recapitulation steps the item does not perform, so they are not material preconditions here. No material defect found; confidence is medium because the classification claim itself is qualitative and not kernel-verified as a derivation.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: The GFD system (4.21) is coupled and more complicated than a single second-order equation, so the standard single-PDE classification does not apply directly. (4.21c, 4.21d, 4.21e; blocked)
- semantic gap **semantic_unverified_derivation**: The type of the GFD system can change with the solution itself because information is carried by both advection and wave propagation. (4.21c, 4.21d, 4.21e; blocked)
- semantic gap **semantic_unverified_derivation**: Because the solution is unknown before boundary conditions are imposed, the required number and type of boundary conditions cannot be fixed a priori. (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item is a qualitative multiple-choice question about boundary conditions for the coupled GFD system (4.21). It uses the verified 4.21c–e records only to establish that 4.21 is a coupled system, which is consistent with the verified components. Options A, C, and D are qualitatively correct under the public stem, and B is correctly identified as false. No material expression mismatch, missing precondition, or key contradiction was found. The derivation claims are source-supported but not kernel-verified, which is a coverage gap rather than a material defect.

### qb3::base2::tf — needs_lean_formalization (trueFalse, 4.6) — coverage: none

- used unverified equations: leapfrog scheme ũ^{n+1} = ũ^{n−1} + 2Δt Q^n, explicit Euler starting step ũ^1 = ũ^0 + Δt Q(t^0, ũ^0)
- **material/unverified_math**: The item's entire mathematical content—the leapfrog update, the explicit Euler starting step, the Δt→0 limit, and the consistency of the first leapfrog step—is not covered by any kernel-verified equation in the supplied Lean records. The verified list contains only section 4.6 boundary-condition equations (4.28–4.37), none of which is used by this item. → fix: Add a kernel-verified Lean record for the leapfrog scheme and its starting-value consistency (or move the item to a section whose verified equations include the leapfrog scheme), then re-run the gate.
- suggested fix: Provide a kernel-verified Lean theorem for the leapfrog scheme with explicit Euler initialization (including the Δt→0 limit and the 2Δt consistency of the first step), or relocate the item to a section where the leapfrog scheme is verified.
- audit reason: The true/false statement concerns the leapfrog scheme's second starting value and the consistency of its first step, but the supplied kernel-verified equations are exclusively the section 4.6 boundary conditions (4.28–4.37), none of which the item uses. No expression or precondition check against verified Lean is possible, and the item's derivation is not kernel-verified. No contradiction was found, but coverage is missing, so the verdict is needs_lean_formalization.

### c35::qb4::base1 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.28, 4.29
- audit gap **public_evidence_invalid**: 4.29 hk_ca5bbe1098af ∂b/∂t = 0.
- audit gap **public_evidence_invalid**: 4.29 hk_5c495586d5e5 Along a fluid trajectory, dz/dt = w.
- audit gap **public_evidence_invalid**: 4.29 hk_d3d8781931a5 Along the same fluid trajectory, dx/dt = u and dy/dt = v.
- audit reason: The item uses verified equations 4.28 and 4.29. Its expressions match the Lean formulas, and the public stem states the surface geometry, immobility, impermeability, differentiability, and trajectory relations needed for the derivation. The equivalence between the normal-velocity condition and d(z-b)/dt = 0 is supported by the verified derivations, with no material missing precondition or overclaim.

### qb4::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.28
- audit gap **public_evidence_invalid**: 4.28 hk_b6fd3eb92823 The bottom is not crossed by the flow and is immobile, so the fluid velocity normal to it vanishes.
- audit reason: The item uses verified equation 4.28. Keyed option B exactly matches w = u ∂b/∂x + v ∂b/∂y, and the public stem states the bottom geometry, immobility, no-penetration condition, and sufficient differentiability. The rationale correctly identifies the sign errors in A and C and the flat-bottom special case for D.

### qb4::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.28, 4.29
- audit gap **public_evidence_invalid**: 4.29 hk_ca5bbe1098af ∂b/∂t = 0.
- audit gap **public_evidence_invalid**: 4.29 hk_5c495586d5e5 Along a fluid trajectory, dz/dt = w.
- audit gap **public_evidence_invalid**: 4.29 hk_d3d8781931a5 Along the same fluid trajectory, dx/dt = u and dy/dt = v.
- audit reason: The item uses verified equations 4.28 and 4.29. Option A reproduces 4.28 exactly, option B matches the verified material condition with the stated b_t = 0, and option C is the correct flat-bottom specialization; option D is correctly rejected since 4.28 constrains only the normal velocity. All Lean-required hypotheses for 4.28 and 4.29 (surface definition, impermeability, differentiability, b_t = 0, trajectory kinematics) are stated in the public stem or assumptions, and both equations are semantically reviewed and passed, so the keyed derivation is kernel-supported.

### c35::qb4::base2 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- audit gap **public_evidence_invalid**: 4.30 hk_54f667e4a831 The free-surface boundary is the level set F = z - eta(x, y, t) = 0.
- audit gap **public_evidence_invalid**: 4.30 hk_06ec6c1d82fe An implicit pointwise interpretation that all scalar parameters and derivatives are evaluated at the same point on the free surface `z = eta(x, y, t)`.
- audit gap **public_evidence_invalid**: 4.30 hk_b0f2d5757379 An implicit definition of `gfd04_material_derivative` as the Eulerian directional derivative `F_t + u*F_x + v*F_y + w*F_z`, together with the substitution `F_t = -eta_t`, `F_x = -eta_x`, `F_y = -eta_y`, and `F_z = 1`.
- audit gap **public_evidence_invalid**: 4.31 hk_a1b58f980075 The free surface is represented by z = η(x,y,t), so η is independent of z and ∂η/∂z = 0.
- audit gap **public_evidence_invalid**: 4.31 hk_9152b31a8d14 Along a fluid trajectory, d/dt = ∂/∂t + u ∂/∂x + v ∂/∂y + w ∂/∂z, and dz/dt = w.
- semantic gap **semantic_unverified_derivation**: Expanding d(z-eta)/dt=0 along a trajectory with dz/dt=w and ∂eta/∂z=0 yields w = eta_t + u eta_x + v eta_y at z=eta. (4.30, 4.31; blocked)
- audit reason: The item uses verified equations 4.30 and 4.31; its material-surface condition and final kinematic boundary condition match the Lean raw formulas exactly, including the sign of the eta_t term. The public stem states the single-valued free surface, material-surface assumption, sufficient differentiability, ∂eta/∂z=0, and the trajectory expansion, so no material precondition is missing. The derivation is source-supported but not kernel-verified (4.31 semantic review blocked), which is a coverage gap rather than a defect in the item.

### qb4::base2::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- audit gap **public_evidence_invalid**: 4.30 hk_b0f2d5757379 An implicit definition of `gfd04_material_derivative` as the Eulerian directional derivative `F_t + u*F_x + v*F_y + w*F_z`, together with the substitution `F_t = -eta_t`, `F_x = -eta_x`, `F_y = -eta_y`, and `F_z = 1`.
- audit gap **public_evidence_invalid**: 4.31 hk_9152b31a8d14 Along a fluid trajectory, d/dt = ∂/∂t + u ∂/∂x + v ∂/∂y + w ∂/∂z, and dz/dt = w.
- semantic gap **semantic_unverified_derivation**: Expanding d(z-η)/dt = 0 along a trajectory gives w - η_t - uη_x - vη_y = 0, hence w = η_t + uη_x + vη_y at z=η; omitting η_t is valid only for a time-independent surface. (4.30, 4.31; blocked)
- audit reason: This is a deliberately false trap item: the displayed statement omits η_t, and the reference answer's correction w = η_t + uη_x + vη_y at z=η matches verified equation 4.31 exactly, with the expansion of d(z-η)/dt = 0 matching 4.30. The public stem states the material-surface condition, the single-valued surface (overturning waves excluded), the material-derivative expansion with dz/dt = w, and sufficient differentiability, so all relevant source-unclear hypotheses are publicly present. The only remaining caveats are Lean proof-structure artifacts (h30 packaging, scalar-parameter encoding), which are non-material. The derivation is source-supported but not kernel-verified as a derivation because 4.30/4.31 semantic reviews are changes_requested/blocked; this is a gap, not a defect, and the item does not overclaim Lean proof.

### qb4::base2::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.31
- semantic gap **semantic_unverified_derivation**: The material-surface condition d(z−η)/dt = 0 expands to w − η_t − uη_x − vη_y = 0, giving w = η_t + uη_x + vη_y at z = η. (4.31; blocked)
- audit reason: The T/F statement reproduces verified equation 4.31 exactly (w = η_t + uη_x + vη_y at z = η), and the public statement supplies the material-surface condition, exclusion of overturning waves (single-valued z = η, ∂η/∂z = 0), and sufficient differentiability. The remaining Lean-required hypotheses are either standard material-derivative definitions or pure formalization caveats (h30 packaging, scalar-parameter encoding) that do not affect the scientific truth. The derivation is source-supported but not kernel-verified because 4.31's semantic review is blocked; this is a gap, not a defect, and the key (true) is correct.

### qb4::base2::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.31
- semantic gap **semantic_unverified_derivation**: Expanding d(z−η)/dt = 0 at the material free surface gives w = η_t + u η_x + v η_y, so option B is the kinematic boundary condition. (4.31; blocked)
- audit reason: The item is a single-choice question on the free-surface kinematic boundary condition, and its keyed option B reproduces verified equation 4.31 exactly (w = η_t + u η_x + v η_y at z = η). The public stem states the single-valued surface, the material-surface condition, and sufficient differentiability, which are the substantive preconditions; the remaining Lean hypotheses are either implicit in the stated graph form or pure formalization caveats. The rationale correctly classifies the distractors (A omits η_t, C has wrong advection signs, D omits horizontal advection). The only gap is that the Lean derivation for 4.31 is semantically blocked, so kernel_verified_derivation is false, but the item makes no overclaim beyond the verified expression.

### qb4::base2::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- audit gap **public_evidence_invalid**: 4.30 hk_06ec6c1d82fe An implicit pointwise interpretation that all scalar parameters and derivatives are evaluated at the same point on the free surface `z = eta(x, y, t)`.
- semantic gap **semantic_unverified_derivation**: The free-surface kinematic condition follows from d(z-eta)/dt=0 evaluated at z=eta (option A). (4.30, 4.31; blocked)
- semantic gap **semantic_unverified_derivation**: If eta is independent of t and horizontally uniform, the condition reduces to w=0 at z=eta (option C). (4.31; blocked)
- audit reason: The item uses verified equations 4.30 and 4.31. Option A matches the material-surface condition d(z−η)/dt=0 at z=η, option B reproduces the verified kinematic condition with correct signs and factors, and option C follows by setting η_t=η_x=η_y=0. Option D is correctly rejected because the condition constrains only the normal velocity, not tangential motion. The public stem states the material-surface premise, the single-valued free surface (overturning waves excluded), and sufficient differentiability; the remaining Lean-required hypotheses are either stated or are pure formalization caveats. The semantic-review status of 4.30/4.31 is blocked/changes_requested, so no kernel-verified derivation is claimed, but this is an evidence gap rather than a defect in the item.

### c35::qb5::base1 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.28, 4.31
- audit gap **public_evidence_invalid**: 4.31 hk_9152b31a8d14 Along a fluid trajectory, d/dt = ∂/∂t + u ∂/∂x + v ∂/∂y + w ∂/∂z, and dz/dt = w.
- semantic gap **semantic_unverified_derivation**: Under the rigid-lid approximation, the free-surface condition w = ∂η/∂t + u ∂η/∂x + v ∂η/∂y reduces to w = 0 because the surface is treated as fixed. (4.31; blocked)
- audit reason: The item uses verified Eqs. (4.28) and (4.31), and its stated reductions to w = 0 at a flat impermeable bottom and under the rigid-lid approximation match those equations. The public stem states the flat-bottom, impermeable, rigid-lid, and Cartesian-frame conditions needed for the qualitative answer. The only semantic-review caveats concern Lean proof structure and do not affect the item's mathematical claim.

### qb5::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.28, 4.30
- semantic gap **semantic_unverified_derivation**: For a flat bottom, w = u b_x + v b_y reduces to w = 0; under the rigid-lid approximation the free-surface kinematic condition also reduces to w = 0. (4.28, 4.30; changes_requested)
- audit reason: The item's claim is a direct specialization of verified equations 4.28 and 4.30: setting b_x = b_y = 0 in the bottom kinematic condition gives w = 0, and the rigid-lid approximation (η fixed) reduces d(z−η)/dt = 0 to w = 0 at the surface. No expression mismatch, no material missing precondition, and the key (true) is consistent with the verified formulas. The only gap is that the 4.30 derivation is not kernel-verified (semantic review changes_requested), which is a coverage note rather than a defect.

### qb5::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.28, 4.30, 4.31
- semantic gap **semantic_unverified_derivation**: For a flat bottom b is constant, so w = u b_x + v b_y reduces to w = 0; under the rigid-lid approximation the free-surface kinematic condition also reduces to w = 0. (4.28, 4.30, 4.31; blocked)
- audit reason: The item is a qualitative single-choice question about kinematic boundary conditions. The keyed option B (w=0 at both flat bottom and rigid lid) is directly supported by verified equations 4.28 (flat bottom reduces to w=0), 4.30 and 4.31 (rigid-lid approximation sets η constant, reducing the free-surface condition to w=0). The rationale correctly classifies distractors A, C, and D. No material missing precondition or overclaim was found; the semantic-review caveats on 4.30/4.31 are Lean proof-structure issues that do not affect the item's qualitative claim.

### qb5::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.28, 4.30, 4.31
- semantic gap **semantic_unverified_derivation**: Under the rigid-lid approximation the free-surface kinematic condition (4.31) reduces to w=0, dropping ∂η/∂t (option B true, option D false). (4.31, 4.30; blocked)
- audit reason: The item is a qualitative multi-choice question whose keyed options A and B follow directly from the kernel-verified equations 4.28 (w = u∂b/∂x + v∂b/∂y at the bottom, which vanishes for a flat bottom) and 4.31 (w = ∂η/∂t + u∂η/∂x + v∂η/∂y at z=η, which reduces to w=0 under the rigid lid η≡0). Distractors C and D are correctly classified as false by the rationale. The Lean semantic-review caveats on 4.30/4.31 are proof-structure/encoding issues that do not affect the truth of the keyed statements, and no material precondition is missing for this qualitative claim.

### c35::qb5::base2 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- audit gap **public_evidence_invalid**: 4.30 hk_f98039d186fb Excluding overturning waves, the free surface is single-valued and can be written as z = eta(x, y, t).
- audit gap **public_evidence_invalid**: 4.30 hk_54f667e4a831 The free-surface boundary is the level set F = z - eta(x, y, t) = 0.
- audit gap **public_evidence_invalid**: 4.30 hk_839a081b3988 The free surface is a material surface: a boundary function F vanishes identically for fluid parcels remaining on it, so dF/dt = 0 along that boundary.
- audit gap **public_evidence_invalid**: 4.31 hk_3f9a5eb859f9 There is no appreciable mass penetration across the free surface, so it is a material surface.
- audit gap **public_evidence_invalid**: 4.31 hk_a1b58f980075 The free surface is represented by z = η(x,y,t), so η is independent of z and ∂η/∂z = 0.
- semantic gap **semantic_unverified_derivation**: Because the free surface is z = η(x,y,t), the kinematic condition must be imposed at a location that changes in time and depends on the flow itself, making it a moving-boundary problem. (4.30, 4.31; blocked)
- audit reason: The item is a qualitative boundary-condition question whose only mathematical content is the free-surface kinematic condition (4.30/4.31) and the impermeability condition at a vertical wall. The public stem states the single-valued free surface z = η(x,y,t) and the material-surface/no-penetration content, and the reference answer's claims (moving boundary; zero normal horizontal velocity at a vertical wall) are consistent with the verified expressions and with the textbook derivation summaries. No formula is misquoted, no keyed option is contradicted, and the remaining source_unclear_hypotheses for 4.30/4.31 are Lean encoding caveats or smoothness conditions the item's qualitative claim does not rely on. The only gap is that Lean's semantic review for 4.30/4.31 is changes_requested/blocked, so the derivation is not kernel-credited; this is an evidence gap, not a defect in the item.

### qb5::base2::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- audit gap **public_evidence_invalid**: 4.30 hk_f98039d186fb Excluding overturning waves, the free surface is single-valued and can be written as z = eta(x, y, t).
- audit gap **public_evidence_invalid**: 4.30 hk_54f667e4a831 The free-surface boundary is the level set F = z - eta(x, y, t) = 0.
- audit gap **public_evidence_invalid**: 4.31 hk_a1b58f980075 The free surface is represented by z = η(x,y,t), so η is independent of z and ∂η/∂z = 0.
- semantic gap **semantic_unverified_derivation**: The free surface z = η(x,y,t) is a moving boundary, so the kinematic condition is imposed on a moving boundary rather than at a fixed height. (4.30; changes_requested)
- semantic gap **semantic_unverified_derivation**: At a vertical lateral wall, impermeability requires the normal component of the horizontal velocity to vanish, not the tangential component. (4.30, 4.31; blocked)
- audit reason: The item is a qualitative trap about boundary conditions. Its reference answer correctly rejects the false premise: the free surface z = η(x,y,t) is a moving/material boundary, consistent with verified Eq. (4.30), and impermeability at a vertical wall requires the normal, not tangential, horizontal velocity to vanish. No expression mismatch, material missing precondition, key contradiction, or overclaim is present; the only gaps are Lean proof-structure caveats and non-material omissions of smoothness/material-surface wording that do not affect the qualitative correction.

### qb5::base2::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.30
- audit gap **public_evidence_invalid**: 4.30 hk_f98039d186fb Excluding overturning waves, the free surface is single-valued and can be written as z = eta(x, y, t).
- semantic gap **semantic_unverified_derivation**: Because the free surface is z = η(x,y,t) with η varying in time and depending on the flow, the kinematic boundary condition is imposed on a moving boundary, making it a moving-boundary problem. (4.30; changes_requested)
- audit reason: The item is a qualitative true/false statement about the free-surface kinematic condition (4.30): the surface is the level set z = η(x,y,t) and the condition is imposed there, which is exactly the verified material-surface statement. The public statement already supplies the single-valued graph form z = η(x,y,t) and the time/flow dependence of η, so the moving-boundary conclusion follows without any formula mismatch. The only unstated items are the material-surface/no-penetration clause and the pointwise material-derivative definition, which are not needed to decide this qualitative claim and do not change its truth. The semantic review of (4.30) is changes_requested, so Lean is not credited with the derivation, but the item makes no stronger claim than the verified statement supports.

### qb5::base2::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- audit gap **public_evidence_invalid**: 4.30 hk_f98039d186fb Excluding overturning waves, the free surface is single-valued and can be written as z = eta(x, y, t).
- audit gap **public_evidence_invalid**: 4.30 hk_54f667e4a831 The free-surface boundary is the level set F = z - eta(x, y, t) = 0.
- audit gap **public_evidence_invalid**: 4.31 hk_a1b58f980075 The free surface is represented by z = η(x,y,t), so η is independent of z and ∂η/∂z = 0.
- semantic gap **semantic_unverified_derivation**: A genuine free surface makes the kinematic boundary condition a moving-boundary problem because the condition is imposed at z=η(x,y,t), which changes in time and depends on the flow. (4.30, 4.31; blocked)
- audit reason: The item is qualitative and uses the verified free-surface statements 4.30 and 4.31: the condition is evaluated at z=η(x,y,t), so it is a moving-boundary problem. The keyed options A, B, and D are correct, while C is correctly rejected because impermeability constrains the normal, not tangential, horizontal velocity at a vertical wall. No material expression, precondition, or key defect was found; the semantic-review caveats are formalization/derivation-evidence gaps rather than defects in the item's qualitative answer.

### c35::qb6::base1 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.32, 4.33
- semantic gap **semantic_unverified_derivation**: Integrating hydrostatic balance from z=0 to z=eta with constant rho_0 and using p_sea(z=eta)=p_atm,sea level gives p_sea(z=0)=p_atm,sea level + rho_0 g eta. (4.32, 4.33; changes_requested)
- audit reason: The item uses verified equations 4.32 and 4.33. Its interface pressure condition and reference-level hydrostatic result match the verified expressions, and the public stem states the relevant physical approximations, upward z convention, constant density over 0 <= z <= eta, and sea-level atmospheric-pressure approximation. The derivation of 4.33 is source-supported but not kernel-verified as a derivation because its semantic review is changes_requested; this is an evidence gap, not a material defect in the item.

### qb6::base1::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.32, 4.33
- semantic gap **semantic_unverified_derivation**: Integrating dp/dz = -rho_0 g downward from z=eta to z=0 with p_sea(z=eta)=p_atm,sea level gives p_sea(z=0) = p_atm,sea level + rho_0 g eta (plus sign). (4.32, 4.33; changes_requested)
- audit reason: The item is an intentional trap: the displayed minus sign is false, and the reference answer's corrected expression p_sea(z=0) = p_atm,sea level + rho_0 g eta matches verified equation 4.33, while the interface condition p_atm = p_sea matches verified 4.32. All physical preconditions the correction relies on (neglected surface tension and normal viscous traction, negligible interface inertia, z positive upward, constant rho_0 over 0<=z<=eta, sea-level atmospheric pressure approximation) are stated in the public stem. The only gap is that 4.33's semantic review is changes_requested, so the derivation is not kernel-verified as a derivation; this is a pass_with_gaps evidence note, not a material defect.

### qb6::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.32, 4.33
- semantic gap **semantic_unverified_derivation**: Pressure continuity at the interface, together with hydrostatic balance and constant $\rho_0$ over $0\le z\le\eta$, implies $p_{\mathrm{sea}}(z=0)=p_{\mathrm{atm,sea\,level}}+\rho_0 g\eta$. (4.32, 4.33; changes_requested)
- audit reason: The true/false statement uses verified equations 4.32 and 4.33, and both displayed expressions match the Lean formulas, including the plus sign in the hydrostatic translation. The public statement explicitly includes the neglected surface tension, normal viscous traction, interface inertia, upward $z$, hydrostatic balance, constant $\rho_0$ over the stated interval, and sea-level atmospheric-pressure approximation. The derivation is source-supported, though the semantic review status of 4.33 is changes_requested, so Lean derivation verification is not claimed; this is a gap rather than a material defect.

### qb6::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.32, 4.33
- semantic gap **semantic_unverified_derivation**: Pressure continuity at z=eta gives p_sea(z=eta)=p_atm,sea level; integrating hydrostatic balance downward with constant rho0 adds rho0*g*eta, so p_sea(z=0)=p_atm,sea level + rho0*g*eta (option B). (4.32, 4.33; changes_requested)
- audit reason: The item uses verified equations 4.32 and 4.33. Option B matches 4.33 exactly (plus sign, rho0*g*eta), and the rationale's pressure-continuity step matches 4.32. All physical preconditions the key relies on (negligible surface tension and normal viscous traction, negligible interface inertia, z positive upward, hydrostatic pressure with constant rho0 over 0<=z<=eta, atmospheric pressure at z=eta approximated by its sea-level value) are stated in the public stem, so no material missing premise. The derivation is source-supported but not kernel-verified because 4.33's semantic review is changes_requested; this is an evidence gap, not a defect in the item.

### qb6::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.32, 4.33
- semantic gap **semantic_unverified_derivation**: B follows by integrating dp/dz=-rho g downward from z=eta to z=0 with constant rho0. (4.32, 4.33; changes_requested)
- audit reason: The item uses verified equations 4.32 and 4.33. Option A matches the verified pressure-continuity condition, and option B matches the verified hydrostatic translation to z=0 with the correct plus sign. The public stem states the relevant physical and modeling preconditions, including neglect of surface tension and normal viscous traction, negligible interface inertia, upward z, hydrostatic pressure, constant rho0 over 0<=z<=eta, and sea-level atmospheric pressure approximation. C has the wrong sign and D contradicts the explicit rho0 g eta term, so the key A,B and rationale are consistent.

### c35::qb7::base1 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.34
- audit gap **public_evidence_invalid**: 4.34 hk_642dce509eb2 $\tau^x$ and $\tau^y$ are the interfacial stress components exerted by the atmosphere onto the sea.
- semantic gap **semantic_unverified_derivation**: Continuity of tangential stress at the air-sea interface, together with the neglected surface-slope approximation, gives the ocean-side surface shear conditions rho_0 nu_E du/dz = tau^x and rho_0 nu_E dv/dz = tau^y. (4.34; changes_requested)
- audit reason: The item uses verified equation 4.34 and reproduces both surface shear conditions exactly. The public stem states the relevant physical and modeling preconditions, including constant rho_0 > 0, constant nu_E, tangential stress continuity, the meaning of tau^x and tau^y, and the neglected surface-slope approximation. The qualitative statements about no-slip at a fixed solid boundary and velocity/tangential-stress continuity at a moving interface are consistent with the supplied boundary-condition context. The only gap is that the semantic review for 4.34 requested changes, so the derivation is not counted as kernel-verified, but the item does not overclaim Lean verification.

### qb7::base1::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.34
- semantic gap **semantic_unverified_derivation**: At a moving air-sea interface the full velocity need not vanish; the correct ocean-side conditions are the tangential-stress continuity relations (4.34), and no-slip applies only at a fixed solid boundary. (4.34; changes_requested)
- audit reason: This is a trap item whose displayed statement is intentionally false; the reference answer correctly identifies the no-slip clause as the false premise and gives the corrected ocean-side conditions, which match verified equation 4.34 exactly (rho0*nuE*du/dz = tau^x, rho0*nuE*dv/dz = tau^y). The public stem states tangential-stress continuity and the atmospheric-stress identification; the neglected surface-slope approximation is implicit in the displayed shear-flux form and is not material to the qualitative no-slip vs. moving-interface distinction. The Lean theorem for 4.34 has semantic_review changes_requested, so kernel_verified_derivation is false, but the item does not overclaim a Lean derivation. No material defect found.

### qb7::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.34
- semantic gap **semantic_unverified_derivation**: Matching the ocean-side vertical eddy-viscous shear flux to the atmospheric wind stress, with surface-slope contributions neglected, yields rho_0 nu_E du/dz = tau^x and rho_0 nu_E dv/dz = tau^y at the surface. (4.34; changes_requested)
- audit reason: The item uses verified equation 4.34, and its two surface shear relations match the kernel-verified expression exactly. The public statement supplies the relevant physical preconditions: constant rho_0>0 and nu_E, tangential-stress continuity, atmospheric stress orientation, and neglect of surface-slope contributions. The only unstated Lean-side item is the definitional identification of vertical shear stresses with rho_0 nu_E du/dz and rho_0 nu_E dv/dz, which is a formalization/encoding caveat rather than a material scientific precondition. The derivation is source-supported but not semantically verified in Lean, which is a gap rather than a defect.

### qb7::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.34
- semantic gap **semantic_unverified_derivation**: Tangential-stress continuity with the atmospheric wind stress, with surface-slope contributions neglected, gives the ocean-side surface shear conditions \rho_0\nu_E(\partial u/\partial z)|_{surface}=\tau^x and \rho_0\nu_E(\partial v/\partial z)|_{surface}=\tau^y (option A), while no-slip holds at a fixed solid boundary. (4.34; changes_requested)
- audit reason: The item's keyed option A reproduces verified equation 4.34 exactly (same signs, factors \rho_0\nu_E, and vertical shear derivatives), and the public stem states all the physical preconditions the Lean theorem needs: \rho_0>0, constant \nu_E, tangential-stress continuity, the atmosphere-onto-sea meaning of \tau^x,\tau^y, and the neglected surface-slope approximation. Option B's sign reversal is correctly rejected, and the no-slip-at-a-fixed-wall clause is a standard viscous condition not contradicted by any verified record. The only gap is that 4.34's semantic review is changes_requested, so the derivation is not kernel-verified; this is an evidence gap, not a material defect, and the item's claim does not overreach the verified expression.

### qb7::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.34
- semantic gap **semantic_unverified_derivation**: Tangential-stress continuity at the moving air-sea interface, with surface-slope contributions neglected, gives the ocean-side surface shear conditions rho_0 nu_E du/dz = tau^x and rho_0 nu_E dv/dz = tau^y. (4.34; changes_requested)
- audit reason: The item uses verified equation 4.34. Option B matches its signs, factors, and surface evaluation exactly, and the public stem states the Boussinesq rho_0>0, constant nu_E, tangential-stress continuity, atmospheric stress orientation, and neglected surface-slope assumptions. Option A is the standard fixed-wall no-slip condition, option C is correctly rejected because a moving interface does not require zero full velocity, and option D correctly states the physical premise from which B follows. The only gap is that Lean's semantic review of 4.34 requested changes, so the derivation is source-supported but not credited as kernel-verified; this does not make the item defective.

### c35::qb7::base2 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.35
- semantic gap **semantic_unverified_derivation**: The wind stress is parameterized as a quadratic bulk law in the 10 m wind, with C_d approximately 0.0015 over the sea; this is empirical, not derived from the governing equations. (4.35; changes_requested)
- audit reason: The item uses verified equation 4.35, and the reference answer matches its formula exactly: tau^x = C_d rho_air U_10 u_10 and tau^y = C_d rho_air U_10 v_10 with U_10 = sqrt(u_10^2+v_10^2). The public stem states the quadratic dependence, the definition of U_10, and the approximate drag coefficient 0.0015 over the sea, so no material precondition is missing. The item correctly characterizes the law as empirical rather than derived, consistent with the Lean derivation summary. No material defect was found.

### qb7::base2::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.35
- semantic gap **semantic_unverified_derivation**: The quadratic wind-stress law is τ = C_d ρ_air U_10 (u_10, v_10); replacing U_10 by U_10^2 makes the stress cubic in wind speed, so the trap statement is false. (4.35; changes_requested)
- audit reason: The item is a deliberate trap: the displayed statement wrongly uses U_10^2, and the reference answer corrects it to τ^x = C_d ρ_air U_10 u_10, τ^y = C_d ρ_air U_10 v_10, which matches the kernel-verified raw_latex of equation 4.35 exactly. The public stem states U_10 = sqrt(u_10^2+v_10^2), ρ_air, and C_d ≈ 0.0015 over the sea, so no precondition is missing. The explanation that U_10^2 would make the stress cubic in wind speed is correct. Equation 4.35's semantic review is changes_requested, so Lean is not credited with proving a derivation, but the item asserts no derivation beyond the verified expression, so this is a gap rather than a defect.

### qb7::base2::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.35
- semantic gap **semantic_unverified_derivation**: D: the wind stress is a quadratic function of the 10 m wind vector, so each stress component is proportional to the wind speed times the corresponding wind component (4.35; changes_requested)
- audit reason: The item uses only verified equation 4.35, and option A reproduces it exactly (τ = C_d ρ_air U_10 (u_10, v_10)); the stem publicly states U_10 = sqrt(u_10^2+v_10^2), ρ_air, and C_d ≈ 0.0015 over the sea, matching the Lean assumptions. Option C is correctly rejected as cubic (U_10^2 u_10), and D's description of the quadratic structure is consistent with 4.35. The only gap is that 4.35's semantic review is changes_requested, so the structural/derivation claim in D is source-supported but not kernel-verified — a non-material evidence gap, not a defect.

### c35::qb8::base1 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.36
- audit gap **public_evidence_invalid**: 4.36 hk_44fe8f968bbd At the air-sea interface the vertical heat flux is prescribed by a law F(T_sea, T_air, u_10, cloudiness, moisture, ...), determined from observations or exchange laws.
- audit gap **public_evidence_invalid**: 4.36 hk_78e69737eb4c The vertical turbulent heat flux in the ocean is represented as -κ_T ∂T/∂z.
- audit gap **public_evidence_invalid**: 4.36 hk_5fcd9c6dcdd9 The prescribed air-sea heat flux F is set equal to the ocean-side diffusive heat flux evaluated at the actual sea surface z = η.
- semantic gap **semantic_unverified_derivation**: For a scalar advection–diffusion equation, Dirichlet prescribes the value, Neumann prescribes the gradient (diffusive flux), and Cauchy/Robin prescribes the total advective-plus-diffusive flux uT - κ_T ∂T/∂x, which is zero at an insulating boundary. (4.36; changes_requested)
- audit reason: The item is a qualitative classification of boundary-condition types for an advection–diffusion scalar, and its only quantitative content is the one-dimensional total-flux expression uT - κ_T ∂T/∂x, whose diffusive part matches the kernel-verified 4.36 (-κ_T ∂T/∂z at z = η) up to the harmless 1-D coordinate relabeling. No keyed option or derivation contradicts the verified formula, and the public stem states the advection-plus-diffusion setting and the flux interpretation. The classification itself is not kernel-verified and 4.36's semantic review is changes_requested, so the derivation is recorded as source-supported but not kernel-verified; this is a coverage/evidence gap, not a material defect.

### qb8::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.36
- audit gap **public_evidence_invalid**: 4.36 hk_78e69737eb4c The vertical turbulent heat flux in the ocean is represented as -κ_T ∂T/∂z.
- semantic gap **semantic_unverified_derivation**: A Cauchy/Robin condition prescribes the total advective-plus-diffusive flux uT - κ_T ∂T/∂x, and at an insulating boundary this total flux is zero. (4.36; changes_requested)
- audit reason: The item is a qualitative true/false statement about Cauchy/Robin boundary conditions for a scalar advection–diffusion equation. Its flux expression uT - κ_T ∂T/∂x is consistent with the verified diffusive flux form in 4.36 and the stated one-dimensional assumptions; the insulating-boundary zero-flux claim is a standard consequence of prescribing total flux. No material missing precondition, wrong expression, or key contradiction was found. The only gap is that the general total-flux statement is not itself kernel-verified, but it does not overclaim a Lean derivation.

### qb8::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.36
- semantic gap **semantic_unverified_derivation**: Prescribing uT − κ_T ∂T/∂x at the boundary is a Cauchy/Robin (mixed) condition, while prescribing T is Dirichlet, prescribing ∂T/∂x is Neumann, and prescribing κ_T ∂T/∂x is Neumann-type. (4.36; changes_requested)
- audit reason: The item is a qualitative classification of boundary-condition types for a scalar advection–diffusion equation. Its keyed option C (prescribing uT − κ_T ∂T/∂x) is the total advective-plus-diffusive flux, the one-dimensional analogue of the verified surface flux condition −κ_T ∂T/∂z = F in (4.36), and the rationale correctly labels A as Dirichlet, B as Neumann, and D as a Neumann-type diffusive-flux condition. No expression mismatch, missing material precondition, or key ambiguity was found; the only gap is that Lean does not formally prove the classification, which is not a material defect.

### qb8::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.36
- audit gap **public_evidence_invalid**: 4.36 hk_44fe8f968bbd At the air-sea interface the vertical heat flux is prescribed by a law F(T_sea, T_air, u_10, cloudiness, moisture, ...), determined from observations or exchange laws.
- audit gap **public_evidence_invalid**: 4.36 hk_78e69737eb4c The vertical turbulent heat flux in the ocean is represented as -κ_T ∂T/∂z.
- audit gap **public_evidence_invalid**: 4.36 hk_5fcd9c6dcdd9 The prescribed air-sea heat flux F is set equal to the ocean-side diffusive heat flux evaluated at the actual sea surface z = η.
- audit reason: The item is a qualitative multiple-choice question about boundary-condition types. Its keyed statements are consistent with the verified surface heat-flux condition (4.36), which is a Neumann-type prescription of the diffusive flux, and with the standard distinction that Dirichlet prescribes the variable value while Neumann prescribes the gradient/flux. No keyed option asserts a conflicting formula, and the rationale correctly classifies the false distractor D. No material missing precondition or overclaim is present.

### c35::qb8::base2 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.36
- audit gap **public_evidence_invalid**: 4.36 hk_44fe8f968bbd At the air-sea interface the vertical heat flux is prescribed by a law F(T_sea, T_air, u_10, cloudiness, moisture, ...), determined from observations or exchange laws.
- audit gap **public_evidence_invalid**: 4.36 hk_78e69737eb4c The vertical turbulent heat flux in the ocean is represented as -κ_T ∂T/∂z.
- audit gap **public_evidence_invalid**: 4.36 hk_5fcd9c6dcdd9 The prescribed air-sea heat flux F is set equal to the ocean-side diffusive heat flux evaluated at the actual sea surface z = η.
- semantic gap **semantic_unverified_derivation**: The ocean-side gradient-diffusion heat flux at z=η is equated to the empirical exchange function F, and evaluating at z=0 instead of z=η is an acceptable simplification because its error is much smaller than the heat-flux error. (4.36; changes_requested)
- audit reason: The item uses verified equation 4.36, and the reference answer reproduces its gradient-diffusion flux, evaluation at z=η, and empirical exchange function F with the correct argument list. The public answer also states the source-level assumptions that F is prescribed rather than derived and that replacing z=η by z=0 is an acceptable approximation. No material expression, precondition, or key defect was found; the only evidence gap is that the z=0 simplification is not kernel-verified as a derivation.

### qb8::base2::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.36
- semantic gap **semantic_unverified_derivation**: The exchange function F is not derived from the governing equations; it is a prescribed empirical exchange law, so the corrected statement equates the ocean-side diffusive heat flux at z=η to a prescribed F. (4.36; changes_requested)
- audit reason: The item is an intentionally false trap: the displayed statement claims F is derived from the governing equations, and the reference answer correctly identifies this as false. The corrected expression in the reference answer matches verified equation 4.36 exactly (sign, κ_T factor, evaluation at z=η, and argument list of F), and the Lean derivation summary for 4.36 confirms that F is a prescribed empirical exchange law rather than a derived quantity. The public stem states the flux form and the matching at z=η; the only unstated item is the empirical status of F, which is precisely the point the trap tests and is supplied by the reference answer, so it is not a material missing premise. No wrong expression, key contradiction, or overclaim is present.

### qb8::base2::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.36
- semantic gap **semantic_unverified_derivation**: Evaluating the heat-flux matching condition at z=0 instead of z=η introduces an error much smaller than the error in the heat-flux estimate itself. (4.36; changes_requested)
- audit reason: The item's mathematical content is exactly the verified equation 4.36: the ocean-side gradient-diffusion heat flux -κ_T ∂T/∂z evaluated at z=η equated to the empirical exchange function F with the listed arguments. All three required hypotheses for 4.36 are explicitly present in the public statement, and the expression matches the Lean raw_latex. The secondary claim about the z=0 simplification being a much smaller error is a textbook prose statement, not a Lean-derived result, but the item does not overclaim it as a kernel-verified derivation. No material defect found; the only gap is that 4.36's semantic review is changes_requested, which the harness may record as a gap rather than a failure.

### qb8::base2::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.36
- audit gap **public_evidence_invalid**: 4.36 hk_44fe8f968bbd At the air-sea interface the vertical heat flux is prescribed by a law F(T_sea, T_air, u_10, cloudiness, moisture, ...), determined from observations or exchange laws.
- audit gap **public_evidence_invalid**: 4.36 hk_78e69737eb4c The vertical turbulent heat flux in the ocean is represented as -κ_T ∂T/∂z.
- audit gap **public_evidence_invalid**: 4.36 hk_5fcd9c6dcdd9 The prescribed air-sea heat flux F is set equal to the ocean-side diffusive heat flux evaluated at the actual sea surface z = η.
- semantic gap **semantic_unverified_derivation**: The exchange function F is prescribed from observations or exchange laws rather than derived from the governing equations (option C is false). (4.36; changes_requested)
- semantic gap **semantic_unverified_derivation**: Imposing the heat-flux condition at z=0 instead of z=eta introduces an error much smaller than the error in the heat-flux estimate itself (option D is true). (4.36; changes_requested)
- audit reason: The item is a qualitative multi-choice question whose only mathematical content is the gradient-diffusion form of the ocean-side heat flux and the empirical status/arguments of the exchange function F, both taken from verified Eq. (4.36). Option A matches the verified expression $-\kappa_T \partial T/\partial z$ exactly, and options B, C, D are correctly classified by the key and rationale against the recorded source assumptions (F prescribed from observations, depending on T_sea, T_air, u_10, cloudiness, moisture; z=0 simplification error much smaller than the flux error). No keyed option contradicts Lean, and no material precondition is missing for this qualitative item. The only gap is that the Lean theorem for 4.36 is not semantically reviewed as passed, so the derivation claims are source-supported but not kernel-verified derivations; this is a coverage gap, not a defect.

### c35::qb8::base3 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.37
- semantic gap **semantic_unverified_derivation**: Differentiating ρ = -αT + βS with respect to z and multiplying by the common diffusivity ν_E yields ν_E ∂ρ/∂z = -α ν_E ∂T/∂z + β ν_E ∂S/∂z; this is only a flux relation and requires separately prescribed T and S fluxes to serve as a boundary condition. (4.37; changes_requested)
- audit reason: The item uses verified equation 4.37, and the reference answer reproduces it exactly (same signs, factors, and common diffusivity ν_E). All four source_unclear_hypotheses for 4.37 (linearized EOS, α/β constant in z, common ν_E, differentiability at a common boundary point) are stated verbatim in the public stem, so no material precondition is missing. The derivation claim (differentiate EOS, multiply by ν_E, note the need for separate T and S flux prescriptions) is supported by the source derivation summary; the Lean theorem's semantic review is changes_requested, so kernel_verified_derivation is false, but this is a semantic/evidence gap rather than a defect in the item as written.

### qb8::base3::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.37
- semantic gap **semantic_unverified_derivation**: Differentiating rho = -alpha T + beta S with respect to z (alpha, beta constant) and multiplying by the common diffusivity nu_E gives nu_E ∂rho/∂z = -alpha nu_E ∂T/∂z + beta nu_E ∂S/∂z, so the claimed plus sign on the temperature term is wrong. (4.37; changes_requested)
- audit reason: The item is a deliberate trap: the displayed boundary condition has the wrong sign on the temperature term, and the reference answer's correction $\nu_E\partial\rho/\partial z=-\alpha\nu_E\partial T/\partial z+\beta\nu_E\partial S/\partial z$ matches kernel-verified Eq. (4.37) exactly. The public stem states the linearized EOS, constant alpha/beta, and the common diffusivity nu_E, which are the substantive preconditions the sign argument needs; the only unstated item is differentiability in z, which is a routine technical condition that cannot change the sign conclusion. The derivation is source-supported and the expression is kernel-verified, though the Lean record for 4.37 carries a changes_requested semantic review, so kernel_verified_derivation is recorded as false (evidence gap only).

### qb8::base3::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.37
- semantic gap **semantic_unverified_derivation**: Differentiating ρ = -αT + βS with respect to z with constant α and β gives ∂ρ/∂z = -α∂T/∂z + β∂S/∂z; multiplying by the common diffusivity ν_E gives the stated weighted sum of temperature and salinity fluxes. (4.37; changes_requested)
- audit reason: The item uses verified equation 4.37 and reproduces its expression exactly, including signs, factors, and the common diffusivity ν_E. The public statement explicitly supplies the linearized state equation, constant α and β, differentiability of T, S, and ρ, the common diffusivity, and evaluation at a common boundary point, covering all relevant source-unclear hypotheses. The rationale's differentiation step is supported by the source derivation summary; although semantic review of 4.37 is changes_requested, the item does not overclaim a Lean-verified derivation, so this is a gap rather than a material defect.

### qb8::base3::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.37
- semantic gap **semantic_unverified_derivation**: Differentiating rho = -alpha T + beta S with respect to z and multiplying by nu_E gives nu_E ∂rho/∂z = -alpha nu_E ∂T/∂z + beta nu_E ∂S/∂z. (4.37; changes_requested)
- audit reason: The item uses verified equation 4.37, and keyed option A reproduces its signs and factors exactly. The public stem states the linearized state equation, constant alpha and beta, a common diffusivity nu_E, and differentiability of T, S, rho, covering the relevant hypotheses. The rationale correctly classifies the distractors by sign errors. The only gap is that 4.37's semantic review is changes_requested, so the derivation is not kernel-verified, but the expression itself matches and no material defect exists.

### qb8::base3::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.37
- audit gap **public_evidence_invalid**: 4.37 hk_dbc8563c3759 \rho = -\alpha T + \beta S
- audit gap **public_evidence_invalid**: 4.37 hk_bac182803d90 The linearized expansion coefficients \alpha and \beta are constant with respect to z.
- audit gap **public_evidence_invalid**: 4.37 hk_23a01e1c84ed The same turbulent diffusivity \nu_E multiplies the vertical derivatives of \rho, T, and S.
- semantic gap **semantic_unverified_derivation**: The density flux is the weighted sum -alpha nu_E dT/dz + beta nu_E dS/dz, obtained by differentiating the linearized EOS and multiplying by the common diffusivity nu_E. (4.37; changes_requested)
- audit reason: The item is a multi-choice question about the density boundary condition, and its keyed options A, B, C restate exactly the verified equation 4.37 and its recorded assumptions: the linearized EOS rho = -alpha T + beta S with alpha, beta constant in z, a common turbulent diffusivity nu_E, and the weighted flux sum -alpha nu_E dT/dz + beta nu_E dS/dz. Option D is correctly rejected because 4.37 is only a flux relation and the derivation notes that separate temperature and salt flux prescriptions are needed to make it a boundary condition. The only unstated Lean hypothesis is differentiability of T, S, rho in z, which is a technical side condition that does not affect the truth or uniqueness of any option. No material defect found.

### c36::qb1::base — pass_with_gaps (qa, 4.7) — coverage: full

- used verified equations: 4.38, 4.39, 4.40
- audit gap **public_evidence_invalid**: 4.38 hk_82ffeeecd491 Grid node m is placed exactly on the boundary.
- audit gap **public_evidence_invalid**: 4.39 hk_590ccd88399d Two grid nodes straddle the boundary x_b, with one slightly inside and the other slightly outside the domain.
- audit gap **public_evidence_invalid**: 4.39 hk_cd30db88f94c \tilde{T}_1 = T(x_1) and \tilde{T}_2 = T(x_2) for the local Taylor-expansion analysis.
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- audit gap **public_evidence_invalid**: 4.40 hk_22a6a9ff3546 In the boundary gradient approximation, neglect the $O(\Delta x^2)$ term $(\Delta x^2/24)\,\partial^3T/\partial x^3|_{x_b}$.
- semantic gap **semantic_unverified_derivation**: Taylor-expanding the smooth field about x_b and subtracting gives (T̃2 − T̃1)/Δx ≃ ∂T/∂x|_{x_b} + (Δx²/24) ∂³T/∂x³|_{x_b}, a second-order approximation. (4.39; changes_requested)
- semantic gap **semantic_unverified_derivation**: Neglecting the O(Δx²) term and substituting into −κ_T ∂T/∂x = q_b yields T̃1 = T̃2 + Δx q_b/κ_T. (4.39, 4.40; changes_requested)
- audit reason: The item uses verified equations 4.38, 4.39, and 4.40, and all displayed expressions match the kernel-verified formulas. The public stem states the relevant preconditions: Δx ≠ 0, κ_T ≠ 0, symmetric node placement at x_b ± Δx/2, sufficient smoothness for the Taylor expansion, and neglect of the O(Δx²) truncation term. The derivation is source-supported but not semantically kernel-verified as a derivation because the semantic reviews for 4.39 and 4.40 requested changes; this is a gap, not a material defect in the item as written.

### c36::qb1::trap — pass_with_gaps (counterexample, 4.7) — coverage: full

- used verified equations: 4.39, 4.40
- semantic gap **semantic_unverified_derivation**: From the second-order straddling-node gradient and the flux condition -κ_T ∂T/∂x = q_b, one obtains T̃_2 - T̃_1 ≃ -Δx q_b/κ_T, hence T̃_1 = T̃_2 + Δx q_b/κ_T; the claimed minus sign is wrong. (4.39, 4.40; changes_requested)
- audit reason: The trap item intentionally states the wrong sign, and its reference answer correctly derives T̃_1 = T̃_2 + Δx q_b/κ_T, matching verified equation 4.40 and the leading-order form of 4.39. The public stem states the symmetric node placement, smoothness for the second-order expansion, Δx ≠ 0, κ_T ≠ 0, and the flux condition -κ_T ∂T/∂x = q_b, so no material precondition is missing. The derivation is source-supported but not kernel-verified as a derivation because 4.39 and 4.40 have semantic_review.status=changes_requested; this is an evidence gap, not a defect in the item's corrected claim.

### c36::qb1::tf — pass_with_gaps (trueFalse, 4.7) — coverage: full

- used verified equations: 4.38
- audit gap **public_evidence_invalid**: 4.38 hk_079596629e7d The boundary condition prescribes the value T_b for the numerical variable tilde{T} at the boundary.
- audit gap **public_evidence_invalid**: 4.38 hk_82ffeeecd491 Grid node m is placed exactly on the boundary.
- audit reason: The item uses only verified equation 4.38, whose expression tilde{T}_m = T_b matches the Lean raw LaTeX exactly. Both required hypotheses (boundary condition prescribes T_b for tilde{T}, and node m is placed exactly on the boundary) are explicitly stated in the public statement, along with the uniform-grid and Δx ≠ 0 conditions. The semantic review for 4.38 passed, and the derivation claim (no interpolation needed) is directly supported by the kernel-verified theorem. No material defects found.

### c36::qb1::sc — pass_with_gaps (singleChoice, 4.7) — coverage: full

- used verified equations: 4.39, 4.40
- audit gap **public_evidence_invalid**: 4.39 hk_73df587182b3 T is at least five times differentiable in a neighborhood of x_b.
- semantic gap **semantic_unverified_derivation**: The centered difference gives (T̃2 - T̃1)/Δx ≈ ∂T/∂x|_{x_b}; with -κ_T ∂T/∂x = q_b, this becomes T̃2 - T̃1 ≈ -Δx q_b/κ_T, so T̃1 = T̃2 + Δx q_b/κ_T. (4.39, 4.40; changes_requested)
- audit reason: The item uses verified equations 4.39 and 4.40. The keyed option B, T̃1 = T̃2 + Δx q_b/κ_T, matches the verified raw_latex of 4.40 exactly, and the rationale's sign derivation from the centered difference and the flux condition is correct. The public stem states Δx ≠ 0, κ_T ≠ 0, the symmetric node placement, the flux condition, and the second-order centered approximation, covering the relevant source-unclear hypotheses. The only gap is that 4.39/4.40 carry changes_requested semantic review status, so kernel_verified_derivation is false, but this is an evidence gap rather than a material defect in the item.

### c36::qb1::mc — pass_with_gaps (multiChoice, 4.7) — coverage: full

- used verified equations: 4.38, 4.39, 4.40, 4.44
- audit gap **public_evidence_invalid**: 4.38 hk_079596629e7d The boundary condition prescribes the value T_b for the numerical variable tilde{T} at the boundary.
- audit gap **public_evidence_invalid**: 4.38 hk_82ffeeecd491 Grid node m is placed exactly on the boundary.
- audit gap **public_evidence_invalid**: 4.39 hk_590ccd88399d Two grid nodes straddle the boundary x_b, with one slightly inside and the other slightly outside the domain.
- audit gap **public_evidence_invalid**: 4.39 hk_3b62caae541e The nodes are x_1 = x_b - \Delta x/2 and x_2 = x_b + \Delta x/2.
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- audit gap **public_evidence_invalid**: 4.40 hk_b6655f228dd6 $-\kappa_T(\partial T/\partial x) = q_b$ at the boundary
- audit gap **public_evidence_invalid**: 4.40 hk_22a6a9ff3546 In the boundary gradient approximation, neglect the $O(\Delta x^2)$ term $(\Delta x^2/24)\,\partial^3T/\partial x^3|_{x_b}$.
- audit gap **public_evidence_invalid**: 4.44 hk_61322e762188 x_m is the ending grid node and lies exactly at the boundary.
- audit gap **public_evidence_invalid**: 4.44 hk_f55abc82de1e The two-point difference approximates the derivative at x_m to first order, so the remaining O(\Delta x) error is suppressed in the \simeq notation.
- semantic gap **semantic_unverified_derivation**: A one-sided difference with the node on the boundary is only first-order accurate, so the straddling-node placement is preferred for flux conditions. (4.44, 4.39; blocked)
- semantic gap **semantic_unverified_derivation**: Substituting the centered gradient into $-\kappa_T \partial T/\partial x = q_b$ yields $\tilde{T}_1 = \tilde{T}_2 + \Delta x\, q_b/\kappa_T$. (4.39, 4.40; changes_requested)
- audit reason: The item uses verified equations 4.38, 4.39, 4.40, and 4.44. All keyed options A, C, and D match the verified expressions, and the public stem states the relevant nonzero spacing, nonzero diffusivity, symmetric straddling-node placement, and Taylor smoothness conditions. Option B is correctly identified as false because the one-sided difference is only first-order accurate. The derivation claims are source-supported but not kernel-verified as derivations due to semantic-review status, which is a gap rather than a material defect.

### c36::qb2::base1 — pass_with_gaps (qa, 4.7) — coverage: full

- used verified equations: 4.39, 4.41, 4.42, 4.43
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- audit gap **public_evidence_invalid**: 4.41 hk_0cabd8743a61 T(x) is sufficiently smooth near x_b to admit a local Taylor expansion through the second derivative, with a remainder.
- audit gap **public_evidence_invalid**: 4.41 hk_1a38efb65acd The symmetric average is retained through its second-order, O(\Delta x^2), curvature term and higher-order terms are dropped.
- audit gap **public_evidence_invalid**: 4.42 hk_692ba2961bae Terms of order Delta x^2, namely (Delta x^2/24) partial^3 T/partial x^3 and (Delta x^2/8) partial^2 T/partial x^2, are omitted.
- audit gap **public_evidence_invalid**: 4.43 hk_5fd28cc83b30 \kappa_b = \kappa_T \quad \text{(or } \kappa_b \text{ denotes the boundary value of } \kappa_T\text{)}
- audit gap **public_evidence_invalid**: 4.43 hk_7362f6ce76ac book_gfd_ce60786f-assumption-boundary_diffusivity_identification_4_43
- semantic gap **semantic_unverified_derivation**: Substituting the symmetric midpoint average (4.41) and centered difference (4.39) into the total flux condition gives (4.42), and solving for \tilde{T}_1 yields (4.43). (4.39, 4.41, 4.42, 4.43; blocked)
- audit reason: The item uses verified equations 4.39, 4.41, 4.42 and 4.43; the midpoint average, centered difference, discrete flux balance and solved expression for \tilde{T}_1 all match the Lean raw_latex exactly (with κ_b explicitly identified as the boundary value of κ_T). The public stem states Δx≠0, symmetric node placement, sufficient smoothness for a second-order Taylor expansion, κ_T≠0, 2κ_T+u_bΔx≠0, and the total flux condition, so no material precondition is missing. The remaining source-unclear hypotheses are either stated publicly or are pure Lean encoding caveats (exact polynomial truncations, scalar derivative placeholders). The derivation is source-supported but not kernel-verified as a derivation because the semantic reviews are changes_requested/blocked; this is a gap, not a defect.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.7) — coverage: full

- used verified equations: 4.42, 4.43
- semantic gap **semantic_unverified_derivation**: Solving 4.42 for \tilde{T}_1 gives \tilde{T}_1=[2q_b\Delta x+(2\kappa_T-u_b\Delta x)\tilde{T}_2]/(2\kappa_T+u_b\Delta x), so the displayed trap formula with +u_b\Delta x in the numerator is wrong. (4.42, 4.43; blocked)
- audit reason: The item is an intentional trap: its displayed formula has the wrong sign, and the reference answer correctly derives the verified 4.43 expression from 4.42. All public preconditions needed by 4.42/4.43 (\Delta x\neq 0, symmetric nodes, second-order Taylor smoothness, nonzero denominator, \kappa_b=\kappa_T) are stated in the stem. The only gaps are Lean proof-structure caveats and the semantic-review status of the underlying equations, which do not make the item defective.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.7) — coverage: full

- used verified equations: 4.43
- semantic gap **semantic_unverified_derivation**: Setting q_b=0 and u_b=0 in the solved boundary relation 4.43 reduces it to \tilde{T}_1=\tilde{T}_2 (4.43; changes_requested)
- suggested fix: Optionally add \kappa_T\neq 0 to the public statement for full strict-policy compliance.
- audit reason: The item's statement is the solved boundary relation 4.43 with q_b=0 and u_b=0 substituted, giving \tilde{T}_1 = (2\kappa_T\tilde{T}_2)/(2\kappa_T) = \tilde{T}_2, which matches the verified 4.43 expression exactly. The public statement already supplies \Delta x\neq 0, smoothness near x_b, dropped O(\Delta x^2) terms, and 2\kappa_T+u_b\Delta x\neq 0; the only unstated condition is \kappa_T\neq 0, which is needed only to cancel the common factor and is a standard physical property of thermal diffusivity, so it is not material. The \kappa_b=\kappa_T source-notation caveat does not apply because the item writes \kappa_T. No material defect found.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.7) — coverage: full

- used verified equations: 4.42, 4.43
- semantic gap **semantic_unverified_derivation**: Substituting the midpoint average and centered difference into the total flux condition and solving gives $(2\kappa_T+u_b\Delta x)\tilde{T}_1=2q_b\Delta x+(2\kappa_T-u_b\Delta x)\tilde{T}_2$, i.e. option A. (4.42, 4.43; blocked)
- audit reason: The item's stem states the total-flux condition, the symmetric node placement, the second-order truncation, smoothness, $\Delta x\neq 0$ and $2\kappa_T+u_b\Delta x\neq 0$, so all Lean-required hypotheses for the used equations 4.42 and 4.43 are public. Solving 4.42 gives exactly option A, matching the verified 4.43 (with the $\kappa_b$/$\kappa_T$ notation caveat being a formalization artifact only). Distractors B, C, D are correctly classified as wrong in the rationale. The only gap is that the Lean derivation is not semantically reviewed/passed, which is an evidence gap rather than a mathematical defect.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.7) — coverage: full

- used verified equations: 4.41, 4.42, 4.43
- semantic gap **semantic_unverified_derivation**: Solving the discrete boundary relation B for \tilde{T}_1 gives option C: \tilde{T}_1=(2q_b\Delta x+(2\kappa_T-u_b\Delta x)\tilde{T}_2)/(2\kappa_T+u_b\Delta x). (4.42, 4.43; blocked)
- semantic gap **semantic_unverified_derivation**: With q_b=0 and u_b=0 the relation reduces to \tilde{T}_1=\tilde{T}_2, so option D (\tilde{T}_1=-\tilde{T}_2) is false. (4.42; blocked)
- audit reason: The item uses verified equations 4.41, 4.42 and 4.43; options A, B and C reproduce those formulas exactly (with the source's \kappa_b typo correctly rendered as \kappa_T), and the keyed set {A,B,C} is correct while D is correctly rejected since q_b=u_b=0 forces \tilde{T}_1=\tilde{T}_2. The public stem states every material precondition the used equations need: Δx≠0, symmetric nodes at x_b±Δx/2, smoothness sufficient for the second-order midpoint extrapolation with higher-order terms dropped, κ_T≠0, and 2κ_T+u_bΔx≠0. Remaining source_unclear_hypotheses are Lean encoding artifacts (exact quadratic/cubic truncations, scalar-parameter encodings, the \kappa_b identification) and are marked non-applicable. The derivation of C from B is elementary and correct, though Lean's semantic review for 4.42/4.43 is not passed, so no kernel-verified derivation is claimed.

### c36::qb2::base2 — pass_with_gaps (qa, 4.7) — coverage: full

- used verified equations: 4.44, 4.39, 4.41
- audit gap **public_evidence_invalid**: 4.39 hk_3b62caae541e The nodes are x_1 = x_b - \Delta x/2 and x_2 = x_b + \Delta x/2.
- audit gap **public_evidence_invalid**: 4.39 hk_73df587182b3 T is at least five times differentiable in a neighborhood of x_b.
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- audit gap **public_evidence_invalid**: 4.41 hk_0cabd8743a61 T(x) is sufficiently smooth near x_b to admit a local Taylor expansion through the second derivative, with a remainder.
- audit gap **public_evidence_invalid**: 4.41 hk_4c536ba9e807 The two nodal values satisfy \tilde{T}_1 = T(x_b - \Delta x/2) and \tilde{T}_2 = T(x_b + \Delta x/2), up to the discretization interpretation of the tilde variables; in particular, x_b lies midway between the two nodes separated by \Delta x.
- audit gap **public_evidence_invalid**: 4.41 hk_1a38efb65acd The symmetric average is retained through its second-order, O(\Delta x^2), curvature term and higher-order terms are dropped.
- audit gap **public_evidence_invalid**: 4.41 hk_5dab4974a45e The two samples are exactly symmetric about the boundary point and separated by dx, encoded by dx = 2*h and the signs in `hplus` and `hminus`.
- audit gap **public_evidence_invalid**: 4.44 hk_753508656abf T(x) is sufficiently smooth near x_m, with at least two continuous derivatives, so that its Taylor expansion about x_m is valid.
- semantic gap **semantic_unverified_derivation**: With x_m on the boundary, the one-sided difference (T̃_m − T̃_{m−1})/Δx is only first-order accurate, and recovering second-order accuracy requires a stencil extending further into the domain. (4.44; blocked)
- semantic gap **semantic_unverified_derivation**: Placing the ending node half a grid step beyond the boundary lets the two straddling nodes give a centered difference that is second-order accurate, so this placement is preferred for a flux condition. (4.39, 4.41; changes_requested)
- audit reason: The item is a qualitative comparison that uses verified equations 4.44 (one-sided difference, first order) and 4.39/4.41 (symmetric straddling nodes, centered difference with Δx²/24 and Δx²/8 leading terms, second order); all expressions match the Lean raw_latex. The public stem states the uniform spacing Δx>0, the node-on-boundary placement, the symmetric straddling placement, and sufficient smoothness of T for the Taylor expansions, so the relevant source-unclear hypotheses are covered publicly. The remaining semantic-review entries are exact Taylor-truncation/encoding artifacts that do not change the scientific claim. The finite-volume remark is qualitative and consistent with the flux-at-interface argument; no material defect found, though the second-order derivation is not kernel-proved (semantic review changes_requested/blocked), which the harness may record as a gap.

### qb2::base2::trap — pass_with_gaps (counterexample, 4.7) — coverage: full

- used verified equations: 4.44
- audit gap **public_evidence_invalid**: 4.44 hk_753508656abf T(x) is sufficiently smooth near x_m, with at least two continuous derivatives, so that its Taylor expansion about x_m is valid.
- audit gap **public_evidence_invalid**: 4.44 hk_f55abc82de1e The two-point difference approximates the derivative at x_m to first order, so the remaining O(\Delta x) error is suppressed in the \simeq notation.
- semantic gap **semantic_unverified_derivation**: With x_m on the boundary and x_m - x_{m-1} = \Delta x, the one-sided difference (\tilde{T}_m-\tilde{T}_{m-1})/\Delta x equals \partial T/\partial x|_{x_m} + (\Delta x/2)\partial^2T/\partial x^2|_{x_m} + O(\Delta x^2), hence is only first-order accurate; second order requires a wider stencil or the half-step-beyond placement. (4.44; blocked)
- audit reason: The item is a deliberate trap: the displayed claim of second-order accuracy for the one-sided difference with x_m on the boundary is intentionally false, and the reference answer correctly gives the Taylor expansion (\Delta x/2)T'' leading error, matching the verified first-order one-sided difference 4.44. The public stem states the uniform grid with \Delta x>0, the node placement on the boundary, and the assumptions list the required smoothness for the Taylor expansion. No material missing precondition, wrong expression, or overclaim was found; the only gap is that Lean's semantic review of 4.44 is blocked, which is a harness-tracked evidence gap rather than an item defect.

### qb2::base2::tf — pass_with_gaps (trueFalse, 4.7) — coverage: full

- used verified equations: 4.39, 4.44
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- audit gap **public_evidence_invalid**: 4.44 hk_f55abc82de1e The two-point difference approximates the derivative at x_m to first order, so the remaining O(\Delta x) error is suppressed in the \simeq notation.
- semantic gap **semantic_unverified_derivation**: With the ending node on the boundary the one-sided difference is only first-order accurate, whereas placing the ending node half a grid step beyond the boundary gives a second-order centered difference, so accuracy is greater. (4.39, 4.44; blocked)
- semantic gap **semantic_unverified_derivation**: In the finite-volume approach the boundary is naturally placed at the interface between grid points where fluxes are evaluated, so the same conclusion holds. (4.39, 4.44; blocked)
- audit reason: The item is a true/false statement whose math component rests on verified equations 4.39 (second-order centered difference with straddling nodes) and 4.44 (first-order one-sided difference with the node on the boundary); the item's expressions and the accuracy comparison match those verified formulas. The public statement explicitly supplies the uniform spacing Δx>0, the smoothness/Taylor assumption, the symmetric node placement x_b ± Δx/2, the nodal identifications, and the flux-type boundary condition, so no material precondition is missing. The finite-volume remark is qualitative and consistent with the source. The only gap is that the accuracy comparison is not a kernel-verified derivation (semantic reviews are changes_requested), which is a pass_with_gaps evidence note rather than a defect.

### qb2::base2::sc — pass_with_gaps (singleChoice, 4.7) — coverage: full

- used verified equations: 4.44, 4.39
- semantic gap **semantic_unverified_derivation**: Taylor expansion about x_m gives (\tilde{T}_m-\tilde{T}_{m-1})/\Delta x = \partial T/\partial x|_{x_m} + (\Delta x/2)\partial^2T/\partial x^2|_{x_m} + O(\Delta x^2), so the one-sided difference is first-order accurate. (4.44; blocked)
- semantic gap **semantic_unverified_derivation**: Placing the ending node half a grid step beyond the boundary allows two straddling nodes to give a second-order centered difference, as in equation 4.39. (4.39; changes_requested)
- audit reason: The item uses verified equations 4.44 and 4.39. The one-sided difference expression matches 4.44, and the rationale's Taylor expansion and second-order centered stencil match 4.39. The public stem states the relevant smoothness orders, symmetric node placement, nodal sampling, and \Delta x>0; the only unstated detail (x_m-x_{m-1}=\Delta x) is implied by the uniform-grid premise and does not affect the key. The keyed option A correctly states first-order accuracy and the half-step-beyond placement, while B, C, and D are correctly rejected. The derivation is source-supported but not kernel-verified as a derivation because the semantic reviews are blocked/changes_requested; this is a gap, not a material defect.

### qb2::base2::mc — pass_with_gaps (multiChoice, 4.7) — coverage: full

- used verified equations: 4.44, 4.39, 4.45
- audit gap **public_evidence_invalid**: 4.39 hk_590ccd88399d Two grid nodes straddle the boundary x_b, with one slightly inside and the other slightly outside the domain.
- audit gap **public_evidence_invalid**: 4.39 hk_3b62caae541e The nodes are x_1 = x_b - \Delta x/2 and x_2 = x_b + \Delta x/2.
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- audit gap **public_evidence_invalid**: 4.44 hk_61322e762188 x_m is the ending grid node and lies exactly at the boundary.
- audit gap **public_evidence_invalid**: 4.44 hk_f55abc82de1e The two-point difference approximates the derivative at x_m to first order, so the remaining O(\Delta x) error is suppressed in the \simeq notation.
- audit gap **public_evidence_invalid**: 4.45 hk_30d117ee9df0 Approximate dT/dx at x_i by a centered linear combination of the symmetric divided differences at distances h and 2h, chosen to be fourth order accurate.
- semantic gap **semantic_unverified_derivation**: With the ending node x_m exactly on the boundary, (\tilde{T}_m-\tilde{T}_{m-1})/\Delta x is only first-order accurate at x_m. (4.44; blocked)
- semantic gap **semantic_unverified_derivation**: Second-order accuracy can be recovered by using a numerical stencil that extends further into the domain. (4.45; changes_requested)
- semantic gap **semantic_unverified_derivation**: Placing the ending node half a grid step beyond the boundary gives greater accuracy than placing it on the boundary. (4.39, 4.44; blocked)
- audit reason: The item is qualitative but its keyed options rest on verified equations 4.44 (first-order one-sided difference), 4.39 (second-order centered difference for the half-step-beyond placement) and 4.45 (wider stencil restoring higher accuracy), all of which match the item's expressions. The public stem states the uniform grid with Δx>0 and the node placements, and the missing smoothness/Taylor-order conditions are not material for these accuracy-order claims. Option D is correctly classified false (finite-volume boundary at the interface). No material wrong expression, missing precondition, or overclaim was found; the only gaps are semantic-review statuses on the underlying derivations, which are evidence gaps rather than defects.

### c36::qb3::base2 — pass_with_gaps (qa, 4.7) — coverage: full

- used verified equations: 4.45
- semantic gap **semantic_unverified_derivation**: The centered fourth-order stencil at x_i uses T~_{i-2}, T~_{i-1}, T~_{i+1}, T~_{i+2}, so at i = m-1 it would require the virtual value T~_{m+1} outside the domain; the formula can therefore be applied only up to i = m-2. (4.45; changes_requested)
- suggested fix: Optionally add to the stem that T is assumed sufficiently smooth for the fourth-order Taylor expansion, to align fully with the Lean hypotheses for (4.45).
- audit reason: The item is a qualitative explanation of why the verified fourth-order centered stencil (4.45), which uses nodes i±1 and i±2, cannot be applied at i=m-1 without a virtual point T~_{m+1}, and how that virtual value is fixed by equivalence with a skewed fourth-order boundary discretization. The node set quoted matches (4.45) exactly, the uniform-grid/nonzero-spacing and symmetric-placement conditions are stated in the public stem, and the remaining Lean hypotheses are either stated or pure encoding caveats. The only gap is that the smoothness/Taylor-order condition for (4.45) is not spelled out publicly, but the item makes no quantitative accuracy claim that depends on it, so it is not material. The derivation is a direct index consequence of the verified stencil rather than an overclaim, though Lean's semantic review for 4.45 is changes_requested, so kernel_verified_derivation is recorded false.

### qb3::base2::trap — pass_with_gaps (counterexample, 4.7) — coverage: full

- used verified equations: 4.45, 4.38
- audit gap **public_evidence_invalid**: 4.45 hk_d2e9098aab5a The sampled values satisfy T_{i+k} = T(x_i + k h) with uniform spacing h = Delta x for k = -2, -1, 0, 1, 2.
- audit gap **public_evidence_invalid**: 4.45 hk_ea2c3573b5a0 dx = h and h ≠ 0, with no positivity condition on h.
- semantic gap **semantic_unverified_derivation**: At i = m-1 the centered fourth-order stencil requires T~_{m+1}, which lies outside the domain and is not supplied by the Dirichlet condition at x_m; the stencil applies only up to i = m-2, and at i = m-1 a virtual value T~_{m+1} must be introduced and fixed by equivalence with a skewed fourth-order boundary discretization. (4.45, 4.38; changes_requested)
- audit reason: The trap statement quotes the verified fourth-order centered stencil 4.45 exactly and is intentionally false; the reference answer correctly identifies that at i = m-1 the stencil needs T~_{m+1}, which the Dirichlet condition 4.38 (fixing only T~_m) does not supply, so the stencil applies only up to i = m-2 and a virtual point is required. The public assumptions state the uniform grid with \Delta x \neq 0 and the node offsets, and the only unstated Lean hypothesis (Taylor smoothness order) is not material for this node-counting counterexample. No wrong expression, key contradiction, or overclaim is present; the virtual-point derivation is source-supported but not kernel-verified, which is a gap rather than a defect.

### qb3::base2::tf — pass_with_gaps (trueFalse, 4.7) — coverage: full

- used verified equations: 4.45
- semantic gap **semantic_unverified_derivation**: The centered fourth-order stencil can be applied up to i = m-2; at i = m-1 the outside virtual value T̃_{m+1} is required and is fixed by requiring the skewed fourth-order boundary discretization to be equivalent to the centered version using that virtual value. (4.45; changes_requested)
- audit reason: The item is a qualitative true/false statement about the support of the verified fourth-order centered stencil (4.45): with nodes at x_i ± Δx and x_i ± 2Δx, the last interior application before the Dirichlet node m is i = m-2, and i = m-1 requires the outside value T̃_{m+1}. The statement matches the verified stencil and the textbook virtual-point closure rationale; the uniform-grid and Δx ≠ 0 conditions are stated publicly. The only unstated Lean hypothesis is Taylor smoothness, which is not material for this support/closure claim, and the exact-polynomial and independent-scalar entries are pure Lean encoding caveats. No material defect found; the derivation is source-supported but not kernel-verified, so the harness may mark pass_with_gaps.

### qb3::base2::sc — pass_with_gaps (singleChoice, 4.7) — coverage: full

- used verified equations: 4.45
- semantic gap **semantic_unverified_derivation**: At i = m-1 the centered fourth-order stencil reaches x_{m+1}, so a virtual value T̃_{m+1} outside the domain is required, fixed by equivalence with a skewed fourth-order boundary discretization. (4.45; changes_requested)
- audit reason: The item is a qualitative boundary-stencil question whose only mathematical dependence is the verified fourth-order centered stencil 4.45, which matches the stem's node set x_i ± Δx and x_i ± 2Δx. At i = m-1 the stencil indeed reaches x_{m+1}, so option B (virtual value fixed by a skewed fourth-order boundary discretization) is the correct key, while A, C, and D are correctly rejected. The missing Δx ≠ 0 and smoothness/Taylor-order conditions are not material because the item makes no formula evaluation or accuracy derivation that could fail in an allowed state; the remaining source-unclear entries are Lean encoding caveats.

### qb3::base2::mc — pass_with_gaps (multiChoice, 4.7) — coverage: full

- used verified equations: 4.45
- audit gap **public_evidence_invalid**: 4.45 hk_d2e9098aab5a The sampled values satisfy T_{i+k} = T(x_i + k h) with uniform spacing h = Delta x for k = -2, -1, 0, 1, 2.
- audit gap **public_evidence_invalid**: 4.45 hk_ea2c3573b5a0 dx = h and h ≠ 0, with no positivity condition on h.
- semantic gap **semantic_unverified_derivation**: The centered fourth-order stencil can be applied up to i = m−2, and at i = m−1 it requires the virtual value T̃_{m+1}. (4.45; changes_requested)
- semantic gap **semantic_unverified_derivation**: The virtual value T̃_{m+1} is determined by requiring a skewed fourth-order discretization near the boundary to have the same effect as the centered version using the virtual value. (4.45; changes_requested)
- audit reason: The item uses the verified fourth-order centered stencil (4.45), whose support at i±1 and i±2 directly supports A (stencil valid up to i=m−2) and B (at i=m−1 it needs T̃_{m+1}). C is the standard virtual-point closure described in the source, and D is correctly rejected because the Dirichlet condition fixes only T̃_m. The public stem states the uniform grid, Δx≠0, and the centered fourth-order stencil; the only unstated Lean hypothesis is the Taylor smoothness order, which is not material for this support-range/closure question. No material defect found.

### c37::qb1::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- semantic gap **semantic_unverified_derivation**: Discretization error is the difference between the exact continuous solution and the exact discrete solution, not the iteratively obtained computer output; the latter gap is iteration error, and finite-digit representation gives rounding error. (4.46; passed)
- audit reason: This is a trap item whose displayed statement is intentionally false; the reference answer's correction matches the kernel-verified definitional record 4.46 (ε_u := ũ − u, exact discrete solution minus exact continuous solution), with the sign convention stated as a difference. The item's separation of discretization, iteration, and rounding error is a qualitative origin-based classification consistent with the verified definition and asserts no unverified formula. No material missing precondition, overclaim, or key ambiguity is present.

### c37::qb1::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- audit reason: The item is a qualitative classification question whose only mathematical content is the definition of discretization error, which matches the kernel-verified equation 4.46 (ε_u := ũ − u). The keyed option B correctly assigns finite-difference approximation to discretization error and early stopping of an iterative solver to iteration error, and the rationale correctly distinguishes modeling, discretization, iteration, and rounding errors. No formula, derivation, or nonzero-denominator precondition from the other verified equations (4.47–4.54, 066) is used, so their source-unclear hypotheses are not applicable. No material defect found.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- audit reason: The item is a qualitative classification question about the four error classes. Its only formula-dependent option (A) reproduces the kernel-verified definition 4.46 (ε_u = ũ − u) exactly, and the definitional hypothesis hk_93bee145563e is stated verbatim in the public option text. Options B, C and D are qualitative statements about iteration, rounding and modeling error that do not rely on any verified equation, and the key (A, C, D) with the rationale correctly classifies B as false. No material missing precondition, wrong expression, or overclaim is present.

### c37::qb2::base2 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- audit reason: The item is a qualitative question about the meaning of consistency, convergence, and stability at fixed step sizes, plus the definition of discretization error. Its only mathematical content is the definition ε_u = ũ − u, which matches the kernel-verified equation 4.46 and its explicit definitional hypothesis; the public stem states that ũ is the exact discretized solution and u the continuous solution. No derivation or formula beyond 4.46 is asserted, so the unverified/blocked status of equations 4.47–4.54 and 066 is irrelevant. No material precondition, expression, or key defect is present.

### qb2::base2::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- semantic gap **semantic_unverified_derivation**: Consistency, convergence, and stability only describe the behavior of the discretization error as Delta t -> 0; at a fixed nonzero step they do not by themselves make the error negligible, so epsilon_u = u_tilde - u must be measured or estimated directly. (4.46; passed)
- audit reason: The trap item is intentionally false and its reference answer correctly identifies the flaw: consistency, convergence, and stability are asymptotic (Delta t -> 0) properties and do not bound the error at a fixed nonzero step. The corrected expression epsilon_u = u_tilde - u matches the kernel-verified, semantically reviewed definitional equation 4.46 exactly, and the public text states the definitional roles of u_tilde and u. No material missing precondition, wrong expression, or overclaim is present.

### qb2::base2::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- semantic gap **semantic_unverified_derivation**: Consistency, convergence, and stability describe discretization-error behavior only as the time step tends to zero; at fixed steps the error epsilon_u = u_tilde - u must be measured or estimated directly. (4.46; passed)
- audit reason: The item is a qualitative single-choice question about the role of consistency, convergence, and stability at fixed step sizes. Its only mathematical content is the definition epsilon_u = u_tilde - u, which matches kernel-verified and semantically approved equation 4.46. The keyed option B correctly states that those properties are asymptotic (Delta t -> 0) and that the fixed-step error must be measured or estimated directly; options A, C, and D are correctly classified as false. No material missing precondition, wrong expression, or overclaim was found.

### qb2::base2::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- semantic gap **semantic_unverified_derivation**: Consistency, convergence, and stability only describe the Delta t -> 0 behavior, so at fixed steps the error must be assessed directly rather than read off from the convergence order. (4.46; passed)
- audit reason: The item is a qualitative multi-choice question whose only formal content is the definition of the discretization error, equation 4.46, which is kernel-verified with semantic review passed and is reproduced verbatim in option B. Options A and D are correct qualitative statements about the Delta t -> 0 scope of consistency/convergence/stability and the need for direct error assessment at fixed steps; option C is correctly identified as false because the convergence order alone does not give the fixed-step error. No keyed option contradicts a verified Lean statement, and no material precondition is missing for the definitional equation used.

### c37::qb3::base1 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 066, 4.46, 4.47
- audit gap **public_evidence_invalid**: 4.47 hk_9d8fe6ad7bd0 The source terms in the error equations are $O(\Delta t)$.
- semantic gap **semantic_unverified_derivation**: Because the error-equation source terms are O(Δt) and the errors respond proportionally, the truncation error is first order, ε_u = O(Δt) ∼ (f Δt/2)‖ũ‖, and halving Δt halves the actual error. (066, 4.46, 4.47; blocked)
- suggested fix: Optionally note in the stem that the prefactor f/2 and the halving statement are the textbook's leading-order estimate rather than a derived consequence, to avoid overclaiming beyond the verified Lean statements.
- audit reason: The item uses verified equations 066, 4.46 and 4.47, and its displayed error equations, error definition and first-order estimate ε_u = O(Δt) ∼ (f Δt/2)‖ũ‖ match the verified Lean expressions exactly. The public stem states the consistency and proportional-response assumptions that 4.47 requires, and the remaining Lean-required entries for 066 are pure encoding caveats. The derivation is not kernel-verified (066 blocked, 4.47 changes_requested, prefactor and halving not derived in Lean), so this is a pass with a semantic/evidence gap rather than a Lean-proved derivation; no material defect was found.

### qb3::base1::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 066, 4.46, 4.47
- audit gap **public_evidence_invalid**: 4.47 hk_cddc9c05c670 The numerical scheme is consistent, so the error-equation source terms vanish as $\Delta t\to0$.
- audit gap **public_evidence_invalid**: 4.47 hk_d836b7ee702b The velocity errors $\epsilon_u$ and $\epsilon_v$ have the same asymptotic order as, and respond proportionally to, the $O(\Delta t)$ source terms.
- semantic gap **semantic_unverified_derivation**: The error equations have O(Δt) source terms, so the truncation error is first order ε_u = O(Δt), not second order. (066, 4.46, 4.47; blocked)
- audit reason: The item is an intentional trap: the displayed statement falsely claims second-order error, while the reference answer correctly states first-order ε_u = O(Δt) ∼ (f Δt/2)‖ũ‖. This matches verified equations 066, 4.46, and 4.47. The public stem states the O(Δt) source terms, consistency, and proportional error response needed for the correction. The only Lean caveats are formalization/encoding artifacts, not scientific preconditions.

### qb3::base1::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 066, 4.46, 4.47
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- audit gap **public_evidence_invalid**: 4.47 hk_d836b7ee702b The velocity errors $\epsilon_u$ and $\epsilon_v$ have the same asymptotic order as, and respond proportionally to, the $O(\Delta t)$ source terms.
- semantic gap **semantic_unverified_derivation**: Consistency makes the O(Δt) source terms vanish as Δt→0, and proportional response gives a first-order truncation error ε_u = O(Δt) ∼ (fΔt/2)‖ũ‖. (066, 4.46, 4.47; blocked)
- audit reason: The T/F statement uses verified equations 066, 4.46 and 4.47: the O(Δt) source terms f²(Δt/2)ũ, f²(Δt/2)ṽ and the first-order estimate ε_u = O(Δt) ∼ (fΔt/2)‖ũ‖ match the kernel-verified formulas exactly. The public statement explicitly states the f-plane, explicit discretization, consistency, proportional response and leading-order scope, so no material precondition is missing. The only Lean caveats (free-scalar encoding, two-sided Big-O filter, definitional wrap) are proof-structure artifacts, not scientific conditions. The derivation is source-supported but not kernel-proved as a derivation (semantic review changes_requested/blocked), which is a gap for the harness to mark, not a defect in the item.

### qb3::base1::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.47
- semantic gap **semantic_unverified_derivation**: The truncation error is first order, $\epsilon_u=\mathcal{O}(\Delta t)\sim\frac{f\Delta t}{2}\|\tilde{\mathbf u}\|$, so halving $\Delta t$ halves the error. (4.47; changes_requested)
- audit reason: The item's keyed option B and rationale reproduce verified equation 4.47 exactly, including the O(Δt) order and the fΔt/2 prefactor. All three source premises of 4.47 (O(Δt) sources, consistency, proportional error response) are stated verbatim in the public stem. The halving claim follows directly from the first-order scaling. The semantic review of 4.47 is changes_requested, so the derivation is not kernel-verified, but the item does not overclaim beyond the verified expression.

### qb3::base1::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.47, 066
- semantic gap **semantic_unverified_derivation**: The O(\Delta t) source terms give a first-order truncation error \epsilon_u = O(\Delta t) ~ (f\Delta t/2)\|\tilde u\|, so halving \Delta t halves the error. (4.47, 066; blocked)
- audit reason: The item's keyed options A, B and D rest on the verified first-order estimate (4.47) and the verified O(\Delta t) source term in the u-error equation (066); option A reproduces the verified expression exactly, B follows from first-order scaling, D restates consistency, and C is correctly rejected since the source is O(\Delta t) not O(\Delta t^2). The stem publicly states the f-plane setting, the O(\Delta t) source order, consistency-driven vanishing, and the proportional error response, so no material precondition is missing. The only gap is that the Lean derivation of 4.47 is not semantically passed (prefactor f/2 not derived), which is a pass_with_gaps evidence note rather than a defect in the item as written.

### c37::qb3::base2 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.47, 4.46
- semantic gap **semantic_unverified_derivation**: The error equations are not solved directly because doing so would be tantamount to solving the exact problem itself; they are used only to read off the order of the source terms. (4.47; changes_requested)
- semantic gap **semantic_unverified_derivation**: The inference that the numerical solution and its truncation error share the same order relies on the equivalence theorem for linear problems; for nonlinear problems no guarantee can be made. (4.47; changes_requested)
- suggested fix: Optionally state explicitly in the stem that the scheme is consistent (error-equation source terms vanish as Δt→0), and note that the f/2 prefactor is quoted from the textbook rather than derived.
- audit reason: The item is a qualitative scope question that quotes the verified first-order estimate (4.47) verbatim and correctly frames the error equation as a source-term order reading rather than a solved equation. The reference answer's claims (error equations not solved directly; order equivalence guaranteed only for linear problems) are consistent with the textbook derivation summaries and do not overclaim Lean verification. The Lean record for 4.47 is changes_requested and notes the f/2 prefactor is not derived, but the item does not assert a derivation of that prefactor, so no material defect arises; the missing explicit consistency statement is a minor omission that does not change the answer.

### qb3::base2::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 066, 4.46, 4.47
- semantic gap **semantic_unverified_derivation**: The error equations are not integrated to compute the actual error; they are used only to read off the order of the source terms. (066, 4.46, 4.47; blocked)
- semantic gap **semantic_unverified_derivation**: The equivalence theorem that the numerical solution and its truncation error share the same order applies to linear problems; for nonlinear problems no such guarantee can be made. (066, 4.46, 4.47; blocked)
- audit reason: The item is a deliberately false trap statement; its reference answer correctly rejects both parts. The corrected error equation and the O(Δt) source-order claim match verified equations 066, 4.46 and 4.47, and the qualitative claims about not integrating the error equations and about the linear-only scope of the equivalence theorem are consistent with the supplied records. The Lean semantic-review caveats for 066 are encoding artifacts, not scientific preconditions that change the trap's truth value.

### qb3::base2::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 066, 4.46, 4.47
- audit gap **public_evidence_invalid**: 4.47 hk_9d8fe6ad7bd0 The source terms in the error equations are $O(\Delta t)$.
- audit gap **public_evidence_invalid**: 4.47 hk_cddc9c05c670 The numerical scheme is consistent, so the error-equation source terms vanish as $\Delta t\to0$.
- audit gap **public_evidence_invalid**: 4.47 hk_d836b7ee702b The velocity errors $\epsilon_u$ and $\epsilon_v$ have the same asymptotic order as, and respond proportionally to, the $O(\Delta t)$ source terms.
- semantic gap **semantic_unverified_derivation**: The error equations are used only to read off the order of the source terms, because solving them directly would be tantamount to solving the exact problem. (066, 4.46, 4.47; blocked)
- semantic gap **semantic_unverified_derivation**: The equivalence theorem guarantees the same order for the numerical solution and its truncation error in linear problems, but no such guarantee can be made for nonlinear problems. (4.46, 4.47; changes_requested)
- audit reason: The true/false item is qualitative and uses the verified error-equation records 066, 4.46 and 4.47 only to support the claims that the error equations are used to read off source-term order and that the order-equivalence theorem is linear-only. The item's assumptions explicitly state consistency and proportional response to O(Δt) source terms, matching the verified 4.47 premises; the remaining Lean caveats for 066 are encoding artifacts, not scientific preconditions. No expression mismatch, key contradiction, or material missing premise was found. The equivalence-theorem claim is not kernel-verified, but it is a standard textbook statement and does not overclaim Lean verification.

### qb3::base2::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 066, 4.46, 4.47
- audit gap **public_evidence_invalid**: 4.47 hk_9d8fe6ad7bd0 The source terms in the error equations are $O(\Delta t)$.
- audit gap **public_evidence_invalid**: 4.47 hk_cddc9c05c670 The numerical scheme is consistent, so the error-equation source terms vanish as $\Delta t\to0$.
- audit gap **public_evidence_invalid**: 4.47 hk_d836b7ee702b The velocity errors $\epsilon_u$ and $\epsilon_v$ have the same asymptotic order as, and respond proportionally to, the $O(\Delta t)$ source terms.
- semantic gap **semantic_unverified_derivation**: The error equations are used only to read off the order of the source terms; the equivalence theorem that the numerical solution and its truncation error share the same order is guaranteed for linear problems but not for nonlinear ones. (066, 4.46, 4.47; blocked)
- audit reason: The item is a qualitative single-choice question about how the error equations are used and the scope of the equivalence theorem. Its keyed option B is consistent with the verified error-equation records (066, 4.46, 4.47): the error equations are used only to read off the order of the O(Δt) source terms, and the equivalence theorem is guaranteed for linear problems but not nonlinear ones. No expression mismatch, missing scientific precondition, or key ambiguity was found; the Lean semantic-review caveats on 066/4.47 are encoding-level and do not affect the qualitative claim.

### qb3::base2::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.47, 066
- audit gap **public_evidence_invalid**: 4.47 hk_9d8fe6ad7bd0 The source terms in the error equations are $O(\Delta t)$.
- semantic gap **semantic_unverified_derivation**: For a linear problem, the equivalence theorem states that the numerical solution and its truncation error share the same order. (4.47; changes_requested)
- semantic gap **semantic_unverified_derivation**: The error equations are used to read off the order of the source terms, which are O(Δt). (4.47, 066; blocked)
- audit reason: The item is a qualitative multiple-choice question about the role of error equations and the linear-only scope of order equivalence. Its keyed options A, B, and D are consistent with the verified 4.47 source-term premise and the qualitative error-equation context; option C is correctly rejected. No material expression, precondition, or key contradiction was found. The only gaps are semantic-review caveats on 4.47/066 and unstated consistency/proportionality hypotheses that are not needed to decide the qualitative options.

### c37::qb4::base — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- semantic gap **semantic_unverified_derivation**: Subtracting the two error equations eliminates u and gives a=(\tilde u_{2\Delta t}-\tilde u_{\Delta t})/[(2^m-1)\Delta t^m]. (4.48, 4.49, 4.50; changes_requested)
- semantic gap **semantic_unverified_derivation**: Substituting back gives the finer-solution error estimate \epsilon_u=(\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1). (4.48, 4.50, 4.51; changes_requested)
- semantic gap **semantic_unverified_derivation**: Subtracting the error estimate from \tilde u_{\Delta t} yields the Richardson-extrapolated value with O(\Delta t^{m+1}) remainder, and it is not exact because higher-order terms are discarded. (4.51, 4.52, 4.53; blocked)
- audit reason: The item uses verified equations 4.48-4.53, and every displayed expression matches the kernel-verified formulas exactly. All material preconditions the Lean theorems need (same a and m at both steps, m>0, \Delta t\ne0, 2^m-1\ne0, common physical time t, leading-error ansatz with higher-order terms discarded) are stated in the public stem. The derivation is source-supported and algebraically correct; the semantic-review statuses (changes_requested/blocked) mean Lean does not provide a semantically verified derivation, which is a recorded evidence gap rather than a defect in the item. No overclaim, key ambiguity, or missing material premise was found.

### c37::qb4::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- audit gap **public_evidence_invalid**: 4.51 hk_b05a168c024c `gfd04_eq48 u uN a m` must supply an exact pointwise power-law equality, applicable at both `dt` and `2 * dt`, rather than only an asymptotic leading-order relation.
- audit gap **public_evidence_invalid**: 4.52 hk_acbd0cae3e32 Higher-order error terms are discarded when estimating a and forming the corrected value.
- audit gap **public_evidence_invalid**: 4.52 hk_181fcbf80463 An exact relation sufficient for the final identity must be encoded in `gfd04_eq48` and in `h51.2`; the supplied source only licenses a leading-order approximation.
- audit gap **public_evidence_invalid**: 4.52 hk_ce00068ee597 The exact definitions of `gfd04_eq48` and `discretization_error_estimate_4_51` are not present in the supplied excerpt, so their exactness cannot be independently verified from the source.
- audit gap **public_evidence_invalid**: 4.53 hk_c805672e8206 \tilde u_{\Delta t}=u+a\Delta t^m+O(\Delta t^{m+1}) and \tilde u_{2\Delta t}=u+a(2\Delta t)^m+O(\Delta t^{m+1}).
- audit gap **public_evidence_invalid**: 4.53 hk_c193ac9c7efe After elimination of the leading a\Delta t^m term, the residual error is of order \Delta t^{m+1}.
- semantic gap **semantic_unverified_derivation**: Subtracting the two leading-error relations gives \tilde u_{2\Delta t}-\tilde u_{\Delta t}=a(2^m-1)\Delta t^m, so the finer-solution error estimate is (\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1). (4.48, 4.49, 4.50, 4.51; changes_requested)
- semantic gap **semantic_unverified_derivation**: Subtracting the estimated error from \tilde u_{\Delta t} cancels the leading a\Delta t^m term but leaves the neglected higher-order terms, giving u=\tilde u_{\Delta t}-(\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1)+\mathcal O(\Delta t^{m+1}). (4.52, 4.53; blocked)
- audit reason: The item is an intentionally false trap about Richardson extrapolation. Its stem states the leading-error ansatz, the same a and m at both steps, m>0, Δt≠0, 2^m−1≠0, and comparison at the same physical time t. The reference answer correctly derives the coefficient estimate and the error estimate from verified equations 4.48–4.51, and correctly states the corrected remainder formula matching verified 4.53. The trap's claim of exactness is properly rejected; no material missing precondition or expression mismatch was found.

### c37::qb4::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- semantic gap **semantic_unverified_derivation**: Subtracting the two error equations gives \tilde u_{2\Delta t}-\tilde u_{\Delta t}=a(2^m-1)\Delta t^m, and dividing by 2^m-1 yields the error estimate (\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1). (4.48, 4.49, 4.50, 4.51; changes_requested)
- audit reason: The item uses verified equations 4.48–4.51, and its stated ansatz, two-step subtraction, and final error estimate match the verified expressions exactly. The public statement explicitly includes the same a and m at both steps, m>0, Δt≠0, 2^m−1≠0, and comparison at the same physical time t, covering the relevant Lean-required hypotheses. The derivation is source-supported and algebraically correct; although semantic review status is changes_requested, no material defect or overclaim is present.

### c37::qb4::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52
- semantic gap **semantic_unverified_derivation**: The finer-solution error estimate is (\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1), so subtracting it from \tilde u_{\Delta t} gives option A. (4.48, 4.49, 4.50, 4.51, 4.52; blocked)
- audit reason: The item uses verified equations 4.48–4.52. Option A exactly matches the verified Richardson-extrapolated expression in 4.52, and the stem publicly states the same a and m at both steps, m>0, Δt≠0, 2^m−1≠0, and comparison at the same physical time t. The rationale correctly identifies the finer-solution error estimate and the sign/denominator errors in the distractors. The only gap is that the Lean derivation records are not semantically passed, so the derivation is not kernel-verified, but the item's mathematical claim and key are correct.

### c37::qb4::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- audit gap **public_evidence_invalid**: 4.52 hk_a2b0f3040397 In equation 4.52, tilde u denotes the Richardson-corrected estimate obtained by subtracting the estimated error from tilde u_Delta t.
- audit gap **public_evidence_invalid**: 4.53 hk_c193ac9c7efe After elimination of the leading a\Delta t^m term, the residual error is of order \Delta t^{m+1}.
- semantic gap **semantic_unverified_derivation**: Option A: subtracting the two leading-error relations and dividing by 2^m-1 gives the estimated error of the finer solution. (4.48, 4.49, 4.50, 4.51; changes_requested)
- semantic gap **semantic_unverified_derivation**: Option C: Richardson extrapolation removes the leading term and leaves an O(\Delta t^{m+1}) remainder. (4.52, 4.53; blocked)
- semantic gap **semantic_unverified_derivation**: Option B is false: the extrapolated value is not exact because higher-order terms are discarded. (4.52, 4.53; blocked)
- semantic gap **semantic_unverified_derivation**: Option D is false: the two solutions must be compared at the same physical time t, not the same time-step index n. (4.49, 4.51; changes_requested)
- audit reason: The item uses verified equations 4.48-4.53. Option A matches the verified 4.51 error estimate, option C matches the verified 4.53 Richardson formula with O(\Delta t^{m+1}) remainder, and the rationale correctly rejects B (not exact) and D (common physical time required). The public stem states the decisive preconditions: same a and m at both steps, m>0, \Delta t\ne0, 2^m-1\ne0, and comparison at the same physical time t. The Lean records for 4.48-4.53 are changes_requested/blocked, so the derivations are not kernel-verified under semantic review, but the item's claims do not overclaim Lean proof and the expressions match the verified statements.

### c37::qb5::base1 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.50 hk_c43a4d8883a2 `gfd04_eq48 u uN a m`: opaque model hypothesis whose quantification over timestep and treatment of higher-order errors are not visible.
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- audit gap **public_evidence_invalid**: 4.52 hk_acbd0cae3e32 Higher-order error terms are discarded when estimating a and forming the corrected value.
- audit gap **public_evidence_invalid**: 4.52 hk_181fcbf80463 An exact relation sufficient for the final identity must be encoded in `gfd04_eq48` and in `h51.2`; the supplied source only licenses a leading-order approximation.
- audit gap **public_evidence_invalid**: 4.53 hk_c805672e8206 \tilde u_{\Delta t}=u+a\Delta t^m+O(\Delta t^{m+1}) and \tilde u_{2\Delta t}=u+a(2\Delta t)^m+O(\Delta t^{m+1}).
- audit gap **public_evidence_invalid**: 4.53 hk_c193ac9c7efe After elimination of the leading a\Delta t^m term, the residual error is of order \Delta t^{m+1}.
- semantic gap **semantic_unverified_derivation**: Subtracting the two leading-error relations eliminates u and gives the two-solution error estimate. (4.48, 4.49, 4.50, 4.51; changes_requested)
- semantic gap **semantic_unverified_derivation**: Subtracting the estimated error from the Δt solution gives the Richardson-extrapolated value with O(Δt^{m+1}) remainder. (4.51, 4.52, 4.53; blocked)
- audit reason: The item uses the verified leading-error, two-step difference, error-estimate, and Richardson-extrapolation equations 4.48–4.53. Its expressions, signs, denominator 2^m−1, common-time comparison, and O(Δt^{m+1}) remainder all match the verified formulas. The public stem states the material conditions m>0, Δt≠0, a≠0, identical a and m at both steps, common physical time, and negligible higher-order terms. The Lean derivations are not semantically approved, so no kernel-verified derivation is claimed, but the item itself states only the supported leading-order approximation and has no material defect.

### qb5::base1::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- semantic gap **semantic_unverified_derivation**: The leading-error ansatz gives \tilde{u}_{2\Delta t}-\tilde{u}_{\Delta t}=a(2^m-1)\Delta t^m, so subtracting the quotient cancels the leading term and leaves O(\Delta t^{m+1}). (4.48, 4.49, 4.50, 4.51, 4.52, 4.53; blocked)
- semantic gap **semantic_unverified_derivation**: The one-order gain holds only while discretization error dominates the rounding-error floor; for the semi-implicit scheme at high resolution saturation occurs and no gain is achieved. (4.53; changes_requested)
- audit reason: The item is an intentional trap: its displayed claim that Richardson extrapolation always raises accuracy by one order is false, and the reference answer correctly states the rounding-error saturation exception for the semi-implicit scheme at high resolution. The expressions used for the leading-error ansatz, two-step differences, coefficient estimate, error estimate, Richardson-extrapolated value, and O(Δt^{m+1}) remainder match verified equations 4.48–4.53. The public stem states the relevant conditions m>0, Δt≠0, a≠0, same a and m at Δt and 2Δt, and comparison at the same physical time t. No material missing precondition or overclaim was found.

### qb5::base1::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 4.51, 4.48, 4.49
- semantic gap **semantic_unverified_derivation**: With m=1, 2^m−1=1, so (4.51) reduces to ε_u = ũ_{2Δt} − ũ_{Δt}. (4.51, 4.48, 4.49; changes_requested)
- audit reason: The item uses verified equations (4.51), (4.48) and (4.49). Setting m=1 in (4.51) gives (ũ_{2Δt}−ũ_{Δt})/(2^1−1) = ũ_{2Δt}−ũ_{Δt}, exactly the item's reduced estimate, and the item's public statement supplies the needed conditions (m=1, same a at both steps, common physical time t). The remaining Lean caveats (Δt≠0, natural-number m, exactness of the ansatz predicate) are proof-structure artifacts that do not affect the truth of the m=1 reduction. No material defect found; the derivation is source-supported though not kernel-verified as a derivation (semantic review changes_requested), which is a gap, not a fail.

### qb5::base1::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- semantic gap **semantic_unverified_derivation**: Subtracting the estimated error (\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1) from \tilde u_{\Delta t} cancels the leading a\Delta t^m term and leaves O(\Delta t^{m+1}). (4.48, 4.49, 4.50, 4.51, 4.52, 4.53; blocked)
- audit reason: The item uses the verified Richardson-extrapolation chain 4.48–4.53. Option B exactly matches the verified formula 4.52, and the stem publicly states the needed conditions m>0, Δt≠0, a≠0, the same a and m at Δt and 2Δt, and comparison at the same physical time t. The distractors are correctly classified in the rationale, and no material missing precondition or key ambiguity was found. The only gap is that the Lean derivations are not semantically passed, which is a pass_with_gaps evidence issue rather than a defect in the item.

### qb5::base1::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- audit gap **public_evidence_invalid**: 4.52 hk_a2b0f3040397 In equation 4.52, tilde u denotes the Richardson-corrected estimate obtained by subtracting the estimated error from tilde u_Delta t.
- audit gap **public_evidence_invalid**: 4.53 hk_c193ac9c7efe After elimination of the leading a\Delta t^m term, the residual error is of order \Delta t^{m+1}.
- semantic gap **semantic_unverified_derivation**: Subtracting the two leading-error relations gives \tilde{u}_{2\Delta t}-\tilde{u}_{\Delta t}=a(2^m-1)\Delta t^m, so dividing by 2^m-1 yields the estimate (4.51). (4.48, 4.49, 4.50, 4.51; changes_requested)
- semantic gap **semantic_unverified_derivation**: Richardson extrapolation cancels the leading term and leaves O(\Delta t^{m+1}), raising accuracy by one order. (4.52, 4.53; blocked)
- audit reason: The item uses verified equations 4.48–4.53. Option A matches the verified 4.51 estimate, option B follows by setting m=1, and option C matches the verified 4.53 O(Δt^{m+1}) remainder. The public stem states the key conditions m>0, Δt≠0, a≠0, shared a and m at both resolutions, and comparison at the same physical time. Option D is correctly rejected because the difference is an estimate, not an exact error value; the rounding-error saturation claim in C is qualitative and does not contradict the verified remainder statement.

### c37::qb5::base2 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.54
- semantic gap **semantic_unverified_derivation**: The three leading-error relations give the two differences, whose ratio is 2^m, yielding m by logarithms and then a from the two-step difference. (4.48, 4.49, 4.50, 4.54; changes_requested)
- audit reason: The item uses the verified leading-error ansatz (4.48), its two-step consequences (4.49), the coefficient formula (4.50), and the three-step order estimate (4.54). All displayed expressions match the verified Lean formulas, and the public stem explicitly states the same a and m at all three steps, m>0, Δt≠0, a≠0, and comparison at the same physical time. The derivation is source-supported and algebraically correct; although the Lean semantic review status is changes_requested, the item does not overclaim kernel-verified derivation and correctly presents the result as an estimate when higher-order terms are negligible.

### qb5::base2::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.54, 4.48, 4.49
- semantic gap **semantic_unverified_derivation**: The three-step formula (4.54) is derived from the leading-error power law ε_u = a Δt^m with the same a and m at Δt, 2Δt, 4Δt, neglecting higher-order terms; hence it is an estimate reliable only at sufficiently fine resolution, not an exact identity at any resolution. (4.54, 4.48, 4.49; changes_requested)
- audit reason: This is a deliberately false trap item: the displayed statement asserts that (4.54) gives the exact truncation order at any resolution, and the reference answer correctly rejects it. The corrected explanation matches the kernel-verified equation (4.54) and its derivation from the leading-error ansatz (4.48)-(4.49), and the Lean derivation summary explicitly records that (4.54) is only an asymptotic estimate when higher-order terms are non-negligible. The public stem states m>0, Δt≠0, a≠0 and same-physical-time comparison, so the nonzero-denominator/domain conditions the formula needs are present. The only unstated item is the exactness of the leading-error ansatz, which is precisely what the item denies, so it is not a material missing premise. No wrong expression, key contradiction, or overclaim is present.

### qb5::base2::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.54
- semantic gap **semantic_unverified_derivation**: The ratio (ũ_{4Δt}−ũ_{2Δt})/(ũ_{2Δt}−ũ_{Δt}) equals 2^m, which is the basis of the order estimate (4.54). (4.48, 4.49, 4.54; changes_requested)
- audit reason: The item uses the verified leading-error ansatz (4.48), its two-step consequences (4.49), and the verified order estimate (4.54). The stated ratio 2^m follows exactly from the differences a(2^m−1)Δt^m and a(2^m−1)2^mΔt^m, and the public statement explicitly supplies every relevant Lean-required condition (same a and m at all three steps, m>0, Δt≠0, a≠0, common physical time t). No expression mismatch, missing material precondition, or overclaim was found; the only gap is that the Lean derivations are not semantically reviewed, which the harness records as a gap rather than a failure.

### qb5::base2::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.54, 4.48
- semantic gap **semantic_unverified_derivation**: The ratio of successive differences is 2^m, so m = log(ratio)/log 2 (option A). (4.48, 4.54; changes_requested)
- audit reason: The item is the three-solution convergence-order estimate, and its keyed option A is literally the kernel-verified formula (4.54) with the same ratio orientation and 1/log 2 prefactor; the stem's leading-error ansatz matches (4.48). All Lean-required hypotheses for 4.54 (m>0, Δt≠0, a≠0, same a and m at the three steps, common physical time t) are stated verbatim in the public stem, so no material precondition is missing. The rationale correctly classifies B (inverted ratio → −m), C (multiplied by log 2) and D (no logarithm → 2^m) as false. The derivation is source-supported and the expression is kernel-verified, though semantic review of 4.54 is 'changes_requested', so kernel_verified_derivation is recorded false as a gap rather than a defect.

### qb5::base2::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.54
- semantic gap **semantic_unverified_derivation**: The ratio of successive differences is 2^m, giving m = (1/log 2) log((ũ_{4Δt} − ũ_{2Δt})/(ũ_{2Δt} − ũ_{Δt})) (4.48, 4.49, 4.54; changes_requested)
- semantic gap **semantic_unverified_derivation**: Solving ũ_{2Δt} − ũ_{Δt} = a(2^m − 1) Δt^m for a gives a = (ũ_{2Δt} − ũ_{Δt})/((2^m − 1) Δt^m) (4.48, 4.49, 4.50; changes_requested)
- semantic gap **semantic_unverified_derivation**: The estimate of m is reliable only when the resolution is sufficiently fine (higher-order terms negligible) (4.48, 4.54; changes_requested)
- audit reason: Options A and B reproduce the kernel-verified formulas (4.54) and (4.50) exactly, and the stem publicly states every Lean-required condition for those equations (m>0, Δt≠0, a≠0, same a and m at Δt, 2Δt, 4Δt, same physical time t). Option C is the correct asymptotic caveat noted in the Lean derivation summary, and option D is correctly rejected because the differences must be taken at the same physical time. The only gaps are semantic-review caveats on 4.50/4.54 (m typed as ℕ, opaque ansatz predicate), which are Lean encoding artifacts rather than scientific preconditions, so the item passes with those recorded as non-material.

### c37::qb6::base1 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.54
- semantic gap **semantic_unverified_derivation**: Subtracting the leading-error ansatz at Δt, 2Δt and 4Δt gives differences whose ratio is 2^m, so m = (1/log 2) log[(ũ_{4Δt}−ũ_{2Δt})/(ũ_{2Δt}−ũ_{Δt})]. (4.48, 4.49, 4.54; changes_requested)
- semantic gap **semantic_unverified_derivation**: The estimate can be applied to nonlinear discretized systems to assess convergence rate and compared with a known theoretical order to verify implementation. (4.54; changes_requested)
- audit reason: The item uses verified equations 4.48, 4.49 and 4.54; the stated power-law ansatz, the two differences and the logarithmic order estimate match the Lean raw_latex exactly. All Lean-required hypotheses for these equations (m>0 positive integer, Δt≠0, a≠0, same a and m at every step, common physical time t) are stated verbatim in the public stem. The derivation is algebraically correct and the diagnostic explanation is consistent with the source; the only gap is that the Lean records carry changes_requested semantic status, which is an evidence gap rather than a defect.

### qb6::base1::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.54, 4.48, 4.49
- semantic gap **semantic_unverified_derivation**: The displayed reciprocal ratio equals 2^{-m}, so the displayed formula returns -m rather than m; the correct estimate uses (ũ_{4Δt}−ũ_{2Δt})/(ũ_{2Δt}−ũ_{Δt}) (4.48, 4.49, 4.54; changes_requested)
- audit reason: This is an intentional trap item: the displayed formula is the reciprocal of verified equation (4.54), and the reference answer correctly diagnoses that it returns -m and supplies the verified orientation. All Lean-required hypotheses for (4.54) (m>0 integer, Δt≠0, a≠0, same a and m at every step, common physical time) are stated in the public stem. No material defect remains; the only gap is that the derivation is not kernel-verified because (4.54) has semantic review status changes_requested.

### qb6::base1::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.54
- semantic gap **semantic_unverified_derivation**: The estimate m = (1/log 2) log((ũ_{4Δt}−ũ_{2Δt})/(ũ_{2Δt}−ũ_{Δt})) is built only from computed solutions and can be used as a convergence-rate diagnostic for nonlinear discretized systems and, when the theoretical order is known, to check implementation correctness. (4.48, 4.49, 4.54; changes_requested)
- audit reason: The item uses the verified leading-error ansatz (4.48), its two-step consequences (4.49), and the verified convergence-order estimate (4.54); the rationale's formula matches Lean exactly. The public statement explicitly supplies the relevant Lean-required conditions m>0, Δt≠0, a≠0, the every-step power-law ansatz, and comparison at the same physical time. The diagnostic/implementation-check claim is a qualitative interpretation supported by the source, not an overclaim of a kernel-proved derivation.

### qb6::base1::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.54
- semantic gap **semantic_unverified_derivation**: Subtracting the ansatz at Δt and 2Δt gives a(2^m−1)Δt^m, and at 2Δt and 4Δt gives a·2^m(2^m−1)Δt^m; the ratio is 2^m, so m = (1/log 2) log(ratio), i.e. option A. (4.48, 4.49, 4.54; changes_requested)
- audit reason: The item's keyed option A is literally the kernel-verified formula (4.54), and the stem's ansatz is (4.48) with the same a, m and step variable. All Lean-required hypotheses for the used equations (m>0 positive integer, Δt≠0, a≠0, same a and m at every step, common physical time t) are stated verbatim in the public stem. The rationale's algebra (ratio of consecutive differences = 2^m) is correct and correctly classifies B, C and D as wrong. The only gap is that the Lean records for 4.48/4.49/4.54 are marked changes_requested, so the derivation is not kernel-verified — an evidence gap, not a mathematical defect.

### qb6::base1::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.54
- semantic gap **semantic_unverified_derivation**: The ratio (ũ_{4Δt}−ũ_{2Δt})/(ũ_{2Δt}−ũ_{Δt}) equals 2^m, so its base-2 logarithm gives m (option A). (4.48, 4.49, 4.54; changes_requested)
- semantic gap **semantic_unverified_derivation**: The reciprocal ratio (ũ_{2Δt}−ũ_{Δt})/(ũ_{4Δt}−ũ_{2Δt}) equals 2^{-m}, so its base-2 logarithm gives −m (option B). (4.48, 4.49, 4.54; changes_requested)
- semantic gap **semantic_unverified_derivation**: The numerically estimated order can be used to assess convergence rates of nonlinear discretized systems (option C). (4.54; changes_requested)
- semantic gap **semantic_unverified_derivation**: If a method should be second order but the numerical estimate reveals only first-order convergence on well-behaved problems, the discretization is necessarily exact and the discrepancy is due to the physical model (option D, false). (4.54; changes_requested)
- audit reason: The item uses the verified leading-error ansatz (4.48), the two-step differences (4.49) and the convergence-order estimate (4.54); the stem states all Lean-required conditions (m>0 positive integer, Δt≠0, a≠0, the ansatz holding at every step, and comparison at the same physical time t), so the ratio 2^m and its reciprocal 2^{-m} are correctly keyed in A and B. Option C is a valid qualitative diagnostic and option D is correctly rejected in the rationale. The only gap is that the Lean records for 4.48–4.54 carry semantic_status changes_requested, so kernel_verified_derivation is false; this is an evidence gap, not a defect in the item's mathematics.

### c37::qb6::base2 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.48, 4.54
- audit gap **public_evidence_invalid**: 4.48 hk_5b950a31fc03 The leading discretization error has the single power-law form a \Delta t^m, where a is an unknown coefficient and m may or may not be known.
- audit gap **public_evidence_invalid**: 4.54 hk_38f522e65e6d The leading error follows the power-law ansatz of (4.48): ε_u(s) = ũ_s − u = a s^m for every step s (gfd04_eq48 u uN a m).
- audit gap **public_evidence_invalid**: 4.54 hk_254560046acd The truncation order is a positive integer: m > 0.
- audit gap **public_evidence_invalid**: 4.54 hk_46c40bc3ae07 The time step is nonzero: Δt ≠ 0.
- audit gap **public_evidence_invalid**: 4.54 hk_ca1bde96cb2c The leading-error coefficient is nonzero: a ≠ 0.
- semantic gap **semantic_unverified_derivation**: A numerical estimate of m from three step sizes that reveals first-order convergence, when the method is designed to be second order on a well-behaved problem, indicates a programming/implementation error rather than a deficiency of the mathematical model. (4.48, 4.54; changes_requested)
- audit reason: The item is a qualitative diagnostic question that relies on the verified leading-error ansatz (4.48) and the three-step convergence-order estimate (4.54). The public assumptions state the power-law form, m>0, Δt≠0, and a≠0, matching the Lean-required hypotheses. The reference answer correctly interprets a discrepancy between theoretical second order and estimated first order as an implementation defect rather than a model deficiency. No material expression, precondition, or key defect was found; the only gap is that the Lean derivation for 4.54 is marked changes_requested, which is a semantic-evidence gap rather than a defect in the item.

### qb6::base2::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.48, 4.54
- semantic gap **semantic_unverified_derivation**: When a method should be second order but the numerical estimate of m shows only first-order convergence on well-behaved problems, the discrepancy is most likely a programming/implementation error rather than an inaccurate physical model. (4.48, 4.54; changes_requested)
- suggested fix: Optionally state in the stem that the estimate is formed under the leading-error power law with Δt≠0 and a≠0, and note that the order estimate is an asymptotic diagnostic.
- audit reason: The item is a qualitative trap about the interpretation of the convergence-order estimate m, which rests on the verified leading-error ansatz (4.48) and the verified order-estimate formula (4.54); no expression is misstated and the reference answer correctly identifies the trap statement as false, attributing the shortfall to implementation rather than modeling. The Lean-only side conditions Δt≠0 and a≠0 are not stated publicly, but they are generic nondegeneracy conditions that cannot change the truth of the qualitative claim, so they are non-material. The derivation is not kernel-proved (both equations have changes_requested semantic review), which is a semantic-evidence gap rather than a defect in the item.

### qb6::base2::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 4.48, 4.54
- audit gap **public_evidence_invalid**: 4.48 hk_5b950a31fc03 The leading discretization error has the single power-law form a \Delta t^m, where a is an unknown coefficient and m may or may not be known.
- audit gap **public_evidence_invalid**: 4.54 hk_38f522e65e6d The leading error follows the power-law ansatz of (4.48): ε_u(s) = ũ_s − u = a s^m for every step s (gfd04_eq48 u uN a m).
- audit gap **public_evidence_invalid**: 4.54 hk_254560046acd The truncation order is a positive integer: m > 0.
- audit gap **public_evidence_invalid**: 4.54 hk_46c40bc3ae07 The time step is nonzero: Δt ≠ 0.
- audit gap **public_evidence_invalid**: 4.54 hk_ca1bde96cb2c The leading-error coefficient is nonzero: a ≠ 0.
- semantic gap **semantic_unverified_derivation**: On well-behaved problems, a method designed to be second order that shows only first-order convergence in the numerical order estimate very likely contains a programming or implementation error. (4.48, 4.54; changes_requested)
- audit reason: The item is a qualitative diagnostic T/F whose mathematical content rests on the verified leading-error ansatz (4.48) and the convergence-order estimate (4.54); the item's assumptions explicitly state the Lean-required domain restrictions m>0 (positive integer), Δt≠0 and a≠0, so no material precondition is missing from the public text. No expression is restated incorrectly, and the keyed answer (true) is consistent with the verified statements and the textbook derivation summaries. The only gap is that both used equations carry semantic_review status changes_requested, so the diagnostic conclusion is source-supported but not kernel-verified as a derivation; this is a pass-with-gaps situation, not a defect, since the item asserts only a 'very likely' diagnostic rather than a stronger mathematical claim.

### qb6::base2::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.54
- semantic gap **semantic_unverified_derivation**: On a well-behaved problem, a method designed to be second order but showing only first-order convergence most likely has a programming or implementation error. (4.48, 4.54; changes_requested)
- audit reason: The item is a qualitative diagnostic question about observed convergence order. It uses the verified leading-error ansatz (4.48) and the three-step order estimate (4.54) only qualitatively, with no altered formula or keyed expression. The missing Lean side conditions (m>0, Δt≠0, a≠0) are not material here because the stem already stipulates a well-behaved problem and a numerical estimate of m, and the keyed explanation does not depend on those edge cases. The rationale correctly distinguishes implementation error from modeling error, rounding, and ill-behaved problems.

### qb6::base2::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.54
- audit gap **public_evidence_invalid**: 4.48 hk_5b950a31fc03 The leading discretization error has the single power-law form a \Delta t^m, where a is an unknown coefficient and m may or may not be known.
- audit gap **public_evidence_invalid**: 4.54 hk_38f522e65e6d The leading error follows the power-law ansatz of (4.48): ε_u(s) = ũ_s − u = a s^m for every step s (gfd04_eq48 u uN a m).
- audit gap **public_evidence_invalid**: 4.54 hk_254560046acd The truncation order is a positive integer: m > 0.
- audit gap **public_evidence_invalid**: 4.54 hk_46c40bc3ae07 The time step is nonzero: Δt ≠ 0.
- audit gap **public_evidence_invalid**: 4.54 hk_ca1bde96cb2c The leading-error coefficient is nonzero: a ≠ 0.
- semantic gap **semantic_unverified_derivation**: On a well-behaved problem, a method designed to be second order that shows only first-order convergence very likely has a programming/implementation error, and the order estimate serves as a diagnostic of the implementation. (4.48, 4.54; changes_requested)
- audit reason: The item is a qualitative diagnostic question whose mathematical content rests on the verified leading-error ansatz (4.48) and the three-step-size order estimate (4.54). The item's assumptions explicitly state the Lean-required conditions m>0, Δt≠0, a≠0, and the leading-error power law, so no material precondition is missing. Options A and C are correct under the stated well-behaved-problem premise, while B and D are correctly rejected; the rationale classifies all four options consistently. No expression mismatch, key ambiguity, or overclaim is present.

### qb6::base3::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- semantic gap **semantic_unverified_derivation**: Adaptive time stepping decreases the step when the error estimate is excessive and increases it when the step is unnecessarily short, but the error estimate is not free: it requires doubling or halving the step and recomputing the solution, and this cost can exceed the gain from a fixed step. (4.48, 4.49, 4.50, 4.51, 4.52, 4.53; blocked)
- audit reason: The item is a deliberately false trap statement about adaptive time stepping. Its reference answer correctly identifies the false premise (that the error estimate is free) and correctly states that the error estimate requires doubling/halving the step and recomputing the solution, which is consistent with the verified two-step error-estimation equations 4.48–4.53. No expression mismatch, missing material precondition, or overclaim is present; the item's qualitative cost claim does not rely on the nonzero-denominator or domain side conditions of the Richardson formulas. The semantic-review status of the underlying equations is changes_requested/blocked, so the derivation is not claimed as kernel-verified, but this is a gap rather than a defect in the item as written.

## Per-item overview

| questionId | kind | section | status | coverage | used verified | defects |
|---|---|---|---|---|---|---|
| c22::qb1::base1 | qa | 3.1 | pass_with_gaps | full | 3.1 | — |
| qb1::base1::trap | counterexample | 3.1 | pass_with_gaps | full | 3.1 | — |
| qb1::base1::tf | trueFalse | 3.1 | pass_with_gaps | full | 3.1 | — |
| qb1::base1::sc | singleChoice | 3.1 | pass | full | 3.1 | — |
| qb1::base1::mc | multiChoice | 3.1 | pass_with_gaps | full | 3.1 | — |
| c22::qb1::base2 | qa | 3.1 | pass_with_gaps | full | 3.1 | — |
| qb1::base2::trap | counterexample | 3.1 | pass_with_gaps | full | 3.1 | — |
| qb1::base2::tf | trueFalse | 3.1 | pass_with_gaps | full | 3.1 | — |
| qb1::base2::sc | singleChoice | 3.1 | pass_with_gaps | full | 3.1 | — |
| qb1::base2::mc | multiChoice | 3.1 | pass | full | 3.1 | — |
| c23::qb1::base1 | qa | 3.2 | pass_with_gaps | full | 3.2, 3.3, 3.4 | — |
| qb1::base1::trap | counterexample | 3.2 | pass_with_gaps | full | 3.4 | — |
| qb1::base1::tf | trueFalse | 3.2 | pass | full | 3.2 | — |
| qb1::base1::sc | singleChoice | 3.2 | pass | full | 3.3 | — |
| qb1::base1::mc | multiChoice | 3.2 | pass_with_gaps | full | 3.2, 3.3, 3.4 | — |
| c23::qb1::base2 | qa | 3.2 | pass | full | 3.2, 3.3, 3.4 | — |
| qb1::base2::trap | counterexample | 3.2 | pass_with_gaps | full | 3.2, 3.3, 3.4 | — |
| qb1::base2::tf | trueFalse | 3.2 | pass | full | 3.2, 3.3, 3.4 | — |
| qb1::base2::sc | singleChoice | 3.2 | pass_with_gaps | full | 3.2, 3.3, 3.4 | — |
| qb1::base2::mc | multiChoice | 3.2 | pass | full | 3.2, 3.3, 3.4 | — |
| c23::qb2::base1 | qa | 3.2 | pass_with_gaps | full | 3.2, 3.3, 3.4, 3.5 | — |
| qb2::base1::trap | counterexample | 3.2 | pass_with_gaps | full | 3.2, 3.3, 3.4 | — |
| qb2::base1::tf | trueFalse | 3.2 | pass_with_gaps | full | 3.2, 3.3, 3.4 | — |
| qb2::base1::sc | singleChoice | 3.2 | pass_with_gaps | full | 3.2, 3.3, 3.4 | — |
| qb2::base1::mc | multiChoice | 3.2 | pass_with_gaps | full | 3.2, 3.3, 3.4 | — |
| c23::qb2::base2 | qa | 3.2 | pass_with_gaps | full | 3.1, 3.2, 3.3, 3.4 | — |
| qb2::base2::trap | counterexample | 3.2 | pass | full | 3.2, 3.3, 3.4 | — |
| qb2::base2::tf | trueFalse | 3.2 | pass_with_gaps | full | 3.2, 3.3, 3.4 | — |
| qb2::base2::sc | singleChoice | 3.2 | pass_with_gaps | full | 3.2, 3.3, 3.4 | — |
| qb2::base2::mc | multiChoice | 3.2 | pass_with_gaps | full | 3.1, 3.2, 3.3, 3.4 | — |
| c24::qb1::base1 | qa | 3.3 | pass | not_applicable | — | — |
| qb1::base1::trap | counterexample | 3.3 | pass | not_applicable | — | — |
| qb1::base1::tf | trueFalse | 3.3 | pass | not_applicable | — | — |
| qb1::base1::sc | singleChoice | 3.3 | pass | full | 3.6, 3.7, 3.8, 3.9 | — |
| qb1::base1::mc | multiChoice | 3.3 | pass_with_gaps | full | 3.6, 3.7 | — |
| c24::qb1::base2 | qa | 3.3 | pass | full | 3.6 | — |
| qb1::base2::trap | counterexample | 3.3 | pass_with_gaps | full | 3.6 | — |
| qb1::base2::tf | trueFalse | 3.3 | pass_with_gaps | full | 3.6 | — |
| qb1::base2::sc | singleChoice | 3.3 | pass | full | 3.6, 3.7 | — |
| qb1::base2::mc | multiChoice | 3.3 | pass_with_gaps | full | 3.6, 3.7 | — |
| c24::qb1::base3 | qa | 3.3 | pass_with_gaps | full | 3.7 | — |
| qb1::base3::trap | counterexample | 3.3 | pass_with_gaps | full | 3.7 | — |
| qb1::base3::tf | trueFalse | 3.3 | pass | full | 3.7 | — |
| qb1::base3::sc | singleChoice | 3.3 | pass | full | 3.7 | — |
| qb1::base3::mc | multiChoice | 3.3 | pass_with_gaps | full | 3.7 | — |
| c24::qb2::base1 | qa | 3.3 | pass_with_gaps | full | 3.8, 3.9 | — |
| qb2::base1::trap | counterexample | 3.3 | pass_with_gaps | full | 3.8, 3.9 | — |
| qb2::base1::tf | trueFalse | 3.3 | pass_with_gaps | full | 3.7, 3.8 | — |
| qb2::base1::sc | singleChoice | 3.3 | pass | full | 3.8 | — |
| qb2::base1::mc | multiChoice | 3.3 | pass_with_gaps | full | 3.8, 3.9 | — |
| c24::qb2::base2 | qa | 3.3 | pass_with_gaps | full | 3.8, 3.9 | — |
| qb2::base2::trap | counterexample | 3.3 | pass_with_gaps | full | 3.8, 3.9 | — |
| qb2::base2::tf | trueFalse | 3.3 | pass_with_gaps | full | 3.8, 3.9 | — |
| qb2::base2::sc | singleChoice | 3.3 | pass_with_gaps | full | 3.8, 3.9 | — |
| qb2::base2::mc | multiChoice | 3.3 | pass_with_gaps | full | 3.8 | — |
| c25::qb1::base | qa | 3.4 | pass_with_gaps | full | 3.10, 011 | — |
| c25::qb1::trap | counterexample | 3.4 | pass_with_gaps | full | 3.10, 3.11 | — |
| c25::qb1::tf | trueFalse | 3.4 | pass | full | 011, 3.10 | — |
| c25::qb1::sc | singleChoice | 3.4 | pass_with_gaps | full | 3.10, 3.11 | — |
| c25::qb1::mc | multiChoice | 3.4 | pass_with_gaps | full | 011, 3.10, 3.11 | — |
| c25::qb2::base1 | qa | 3.4 | pass_with_gaps | full | 011, 3.10, 3.11 | — |
| qb2::base1::trap | counterexample | 3.4 | pass_with_gaps | full | 3.10, 3.11, 011 | — |
| qb2::base1::tf | trueFalse | 3.4 | pass_with_gaps | full | 3.10, 3.11, 011 | — |
| qb2::base1::sc | singleChoice | 3.4 | pass_with_gaps | full | 011, 3.10, 3.11 | — |
| qb2::base1::mc | multiChoice | 3.4 | pass_with_gaps | full | 3.10, 3.11, 011 | — |
| c25::qb2::base2 | qa | 3.4 | pass_with_gaps | full | 3.11, 3.12, 3.13, 3.14, 3.15 | — |
| qb2::base2::trap | counterexample | 3.4 | pass_with_gaps | full | 3.11, 3.12, 3.13, 3.14, 3.15 | — |
| qb2::base2::tf | trueFalse | 3.4 | pass_with_gaps | full | 3.13, 3.14, 3.15, 3.12 | — |
| qb2::base2::sc | singleChoice | 3.4 | pass_with_gaps | full | 3.12, 3.13, 3.14 | — |
| qb2::base2::mc | multiChoice | 3.4 | pass_with_gaps | full | 3.12, 3.13, 3.14, 3.15 | — |
| c26::qb1::base1 | qa | 3.5 | pass_with_gaps | full | 3.16, 3.6 | — |
| qb1::base1::trap | counterexample | 3.5 | pass_with_gaps | full | 3.16 | — |
| qb1::base1::tf | trueFalse | 3.5 | pass | full | 3.16 | — |
| qb1::base1::sc | singleChoice | 3.5 | pass | full | 3.16 | — |
| qb1::base1::mc | multiChoice | 3.5 | pass | full | 3.16 | — |
| c26::qb1::base2 | qa | 3.5 | pass | full | 3.17 | — |
| qb1::base2::trap | counterexample | 3.5 | pass | full | 3.17 | — |
| qb1::base2::tf | trueFalse | 3.5 | pass | full | 3.17 | — |
| qb1::base2::sc | singleChoice | 3.5 | pass | full | 3.17 | — |
| qb1::base2::mc | multiChoice | 3.5 | pass_with_gaps | full | 3.17 | — |
| c26::qb2::base1 | qa | 3.5 | pass_with_gaps | full | 3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.17 | — |
| qb2::base1::trap | counterexample | 3.5 | pass_with_gaps | full | 3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.16, 3.17 | — |
| qb2::base1::tf | trueFalse | 3.5 | pass_with_gaps | full | 3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.17 | — |
| qb2::base1::sc | singleChoice | 3.5 | pass_with_gaps | full | 3.17, 3.16, 3.6 | — |
| qb2::base1::mc | multiChoice | 3.5 | pass | full | 3.7, 3.12, 3.17, 3.16 | — |
| c26::qb2::base2 | qa | 3.5 | pass_with_gaps | full | 3.6, 3.16 | — |
| qb2::base2::trap | counterexample | 3.5 | pass_with_gaps | full | 3.6, 3.7, 3.16 | — |
| qb2::base2::tf | trueFalse | 3.5 | pass_with_gaps | full | 3.6, 3.16 | — |
| qb2::base2::sc | singleChoice | 3.5 | pass_with_gaps | full | 3.16, 3.17, 3.7 | — |
| qb2::base2::mc | multiChoice | 3.5 | pass | full | 3.16, 3.6, 3.17 | — |
| c26::qb2::base3 | qa | 3.5 | pass_with_gaps | full | 3.1, 3.2, 3.3, 3.4, 3.6, 3.7, 3.12, 3.16, 3.17 | — |
| qb2::base3::trap | counterexample | 3.5 | pass_with_gaps | full | 3.6, 3.7, 3.16 | — |
| qb2::base3::tf | trueFalse | 3.5 | pass_with_gaps | full | 3.6, 3.7, 3.16, 3.17 | — |
| qb2::base3::sc | singleChoice | 3.5 | pass_with_gaps | full | 3.6, 3.7, 3.16, 3.17 | — |
| qb2::base3::mc | multiChoice | 3.5 | pass_with_gaps | full | 3.6, 3.7, 3.16, 3.17 | — |
| c27::qb1::base | qa | 3.7 | pass_with_gaps | full | 3.18, 3.19, 3.21, 3.22, 3.24 | — |
| c27::qb1::trap | counterexample | 3.7 | pass_with_gaps | full | 3.18 | — |
| c27::qb1::tf | trueFalse | 3.7 | pass | full | 3.18 | — |
| c27::qb1::sc | singleChoice | 3.7 | pass_with_gaps | full | 3.18 | — |
| c27::qb1::mc | multiChoice | 3.7 | pass | full | 3.18 | — |
| c27::qb2::base | qa | 3.7 | pass_with_gaps | full | 023, 3.18, 3.19 | — |
| c27::qb2::trap | counterexample | 3.7 | pass_with_gaps | full | 023, 3.18, 3.19 | — |
| c27::qb2::tf | trueFalse | 3.7 | pass_with_gaps | full | 023, 3.18, 3.19 | — |
| c27::qb2::sc | singleChoice | 3.7 | pass_with_gaps | full | 023, 3.19 | — |
| c27::qb2::mc | multiChoice | 3.7 | pass_with_gaps | full | 023, 3.18, 3.19 | — |
| c27::qb3::base1 | qa | 3.7 | pass_with_gaps | full | 3.18, 3.19, 3.20, 3.21, 3.22 | — |
| qb3::base1::trap | counterexample | 3.7 | pass_with_gaps | full | 3.21, 3.22, 3.20 | — |
| qb3::base1::tf | trueFalse | 3.7 | pass_with_gaps | full | 3.21, 3.22 | — |
| qb3::base1::sc | singleChoice | 3.7 | pass_with_gaps | full | 3.21, 3.22 | — |
| qb3::base1::mc | multiChoice | 3.7 | pass_with_gaps | full | 3.18, 3.19, 3.20, 3.21, 3.22, 3.23 | — |
| c27::qb3::base2 | qa | 3.7 | pass_with_gaps | full | 3.4 | — |
| qb3::base2::trap | counterexample | 3.7 | pass_with_gaps | full | 3.18, 3.23, 3.24 | — |
| qb3::base2::tf | trueFalse | 3.7 | pass | not_applicable | — | — |
| qb3::base2::sc | singleChoice | 3.7 | pass | not_applicable | — | — |
| qb3::base2::mc | multiChoice | 3.7 | pass_with_gaps | full | 3.24, 3.21, 3.22 | — |
| c27::qb4::base1 | qa | 3.7 | pass_with_gaps | full | 3.18, 3.23, 3.24 | — |
| qb4::base1::trap | counterexample | 3.7 | pass_with_gaps | full | 3.18, 3.23, 3.24 | — |
| qb4::base1::tf | trueFalse | 3.7 | pass_with_gaps | full | 3.23, 3.24 | — |
| qb4::base1::sc | singleChoice | 3.7 | pass | full | 3.24, 3.23 | — |
| qb4::base1::mc | multiChoice | 3.7 | pass_with_gaps | full | 3.23, 3.24 | — |
| c27::qb4::base2 | qa | 3.7 | pass_with_gaps | full | 3.23, 3.21, 3.22, 3.19, 3.25 | — |
| qb4::base2::trap | counterexample | 3.7 | pass_with_gaps | full | 3.23, 3.21, 3.22 | — |
| qb4::base2::tf | trueFalse | 3.7 | pass_with_gaps | full | 3.23, 3.21, 3.22 | — |
| qb4::base2::sc | singleChoice | 3.7 | pass_with_gaps | full | 3.23, 3.21, 3.22 | — |
| qb4::base2::mc | multiChoice | 3.7 | pass_with_gaps | full | 3.19, 3.23, 3.25 | — |
| c27::qb5::base1 | qa | 3.7 | pass_with_gaps | full | 3.25 | — |
| qb5::base1::trap | counterexample | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| qb5::base1::tf | trueFalse | 3.7 | pass_with_gaps | full | 3.25 | — |
| qb5::base1::sc | singleChoice | 3.7 | pass | full | 3.25 | — |
| qb5::base1::mc | multiChoice | 3.7 | pass_with_gaps | full | 3.25 | — |
| c27::qb5::base2 | qa | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| qb5::base2::trap | counterexample | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| qb5::base2::tf | trueFalse | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| qb5::base2::sc | singleChoice | 3.7 | pass_with_gaps | full | 3.26, 3.25, 3.18 | — |
| qb5::base2::mc | multiChoice | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| c27::qb6::base1 | qa | 3.7 | pass_with_gaps | full | 3.18, 3.19, 3.25, 3.26 | — |
| qb6::base1::trap | counterexample | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| qb6::base1::tf | trueFalse | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| qb6::base1::sc | singleChoice | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| qb6::base1::mc | multiChoice | 3.7 | pass_with_gaps | full | 3.19, 3.25, 3.26 | — |
| c27::qb6::base2 | qa | 3.7 | pass_with_gaps | full | 3.18, 3.21, 3.22, 3.23, 3.24 | — |
| qb6::base2::trap | counterexample | 3.7 | pass_with_gaps | full | 3.24, 3.23, 3.18 | — |
| qb6::base2::tf | trueFalse | 3.7 | pass_with_gaps | full | 3.18, 3.23, 3.24 | — |
| qb6::base2::sc | singleChoice | 3.7 | pass_with_gaps | full | 3.18, 3.19, 3.21, 3.22, 3.24, 3.26 | — |
| qb6::base2::mc | multiChoice | 3.7 | pass | full | 3.18, 3.21, 3.22, 3.23, 3.24 | — |
| c28::qb1::base | qa | 3.8 | pass_with_gaps | full | 3.27, 3.28 | — |
| c28::qb1::trap | counterexample | 3.8 | pass_with_gaps | full | 3.27, 3.28 | — |
| c28::qb1::tf | trueFalse | 3.8 | pass_with_gaps | full | 3.27, 3.28 | — |
| c28::qb1::sc | singleChoice | 3.8 | pass_with_gaps | full | 3.27, 3.28 | — |
| c28::qb1::mc | multiChoice | 3.8 | pass_with_gaps | full | 3.27, 3.28 | — |
| c28::qb2::base1 | qa | 3.8 | pass_with_gaps | full | 3.29, 3.30 | — |
| qb2::base1::trap | counterexample | 3.8 | pass_with_gaps | full | 3.29, 3.30 | — |
| qb2::base1::tf | trueFalse | 3.8 | pass_with_gaps | full | 3.30, 3.29 | — |
| qb2::base1::sc | singleChoice | 3.8 | pass_with_gaps | full | 3.29, 3.30 | — |
| qb2::base1::mc | multiChoice | 3.8 | pass_with_gaps | full | 3.29, 3.30 | — |
| c28::qb2::base2 | qa | 3.8 | pass_with_gaps | full | 3.28, 3.30 | — |
| qb2::base2::trap | counterexample | 3.8 | pass | full | 3.28 | — |
| qb2::base2::tf | trueFalse | 3.8 | pass | full | 3.28 | — |
| qb2::base2::sc | singleChoice | 3.8 | pass | full | 3.28 | — |
| qb2::base2::mc | multiChoice | 3.8 | pass_with_gaps | full | 3.28, 3.30 | — |
| c29::qb1::base | qa | 3.9 | pass_with_gaps | full | 3.31, 3.32, 3.33, 3.34, 3.35 | — |
| c29::qb1::trap | counterexample | 3.9 | pass_with_gaps | full | 3.31, 3.33, 3.34, 3.35 | — |
| c29::qb1::tf | trueFalse | 3.9 | pass_with_gaps | full | 3.31, 3.32, 3.33, 3.34, 3.35 | — |
| c29::qb1::sc | singleChoice | 3.9 | pass_with_gaps | full | 3.31, 3.32, 3.33, 3.34, 3.35 | — |
| c29::qb1::mc | multiChoice | 3.9 | pass_with_gaps | full | 3.31, 3.32, 3.33, 3.34, 3.35 | — |
| c29::qb2::base | qa | 3.9 | pass_with_gaps | full | 3.31, 3.32, 3.33, 3.34, 3.35 | — |
| c29::qb2::trap | counterexample | 3.9 | pass_with_gaps | full | 3.31, 3.32, 3.33, 3.34, 3.35 | — |
| c29::qb2::tf | trueFalse | 3.9 | pass_with_gaps | full | 3.35, 3.33, 3.34, 3.32, 3.31 | — |
| c29::qb2::sc | singleChoice | 3.9 | pass_with_gaps | full | 3.31, 3.32, 3.33, 3.34, 3.35 | — |
| c29::qb2::mc | multiChoice | 3.9 | pass_with_gaps | full | 3.31, 3.32, 3.33, 3.34, 3.35 | — |
| c29::qb3::base1 | qa | 3.9 | pass_with_gaps | full | 044, 3.36, 3.37 | — |
| qb3::base1::trap | counterexample | 3.9 | pass_with_gaps | full | 044, 3.36, 3.37 | — |
| qb3::base1::tf | trueFalse | 3.9 | pass_with_gaps | full | 3.36, 3.37, 044 | — |
| qb3::base1::sc | singleChoice | 3.9 | pass_with_gaps | full | 044, 3.36, 3.37 | — |
| qb3::base1::mc | multiChoice | 3.9 | pass_with_gaps | full | 044, 3.36, 3.37 | — |
| c29::qb3::base2 | qa | 3.9 | pass_with_gaps | full | 3.37, 3.35, 3.36, 3.34 | — |
| qb3::base2::trap | counterexample | 3.9 | pass_with_gaps | full | 3.33, 3.34, 3.35, 3.36, 3.37 | — |
| qb3::base2::tf | trueFalse | 3.9 | pass_with_gaps | full | 3.37, 3.35, 3.36, 3.33, 3.34 | — |
| qb3::base2::sc | singleChoice | 3.9 | pass_with_gaps | full | 3.37, 3.33, 3.34, 3.35, 3.36 | — |
| qb3::base2::mc | multiChoice | 3.9 | pass_with_gaps | full | 3.37, 3.35, 3.36, 3.33, 3.34 | — |
| c29::qb4::base | qa | 3.9 | pass_with_gaps | full | 3.37, 3.36, 3.35 | — |
| c29::qb4::trap | counterexample | 3.9 | pass_with_gaps | full | 3.37, 3.36, 3.35 | — |
| c29::qb4::tf | trueFalse | 3.9 | pass_with_gaps | full | 3.35, 3.36, 3.37 | — |
| c29::qb4::sc | singleChoice | 3.9 | pass_with_gaps | full | 3.37, 044 | — |
| c29::qb4::mc | multiChoice | 3.9 | pass_with_gaps | full | 3.35, 3.36, 3.37 | — |
| c29::qb5::base | qa | 3.9 | pass_with_gaps | full | 3.31, 3.33, 3.35, 3.38 | — |
| c29::qb5::trap | counterexample | 3.9 | pass_with_gaps | full | 3.35, 3.38 | — |
| c29::qb5::tf | trueFalse | 3.9 | pass_with_gaps | full | 3.33, 3.38 | — |
| c29::qb5::sc | singleChoice | 3.9 | pass_with_gaps | full | 3.33, 3.38 | — |
| c29::qb5::mc | multiChoice | 3.9 | pass_with_gaps | full | 3.33, 3.35, 3.38 | — |
| c30::qb1::base | qa | 4.1 | pass_with_gaps | full | 4.1 | — |
| c30::qb1::trap | counterexample | 4.1 | pass | full | 4.1 | — |
| c30::qb1::tf | trueFalse | 4.1 | pass | full | 4.1 | — |
| c30::qb1::sc | singleChoice | 4.1 | pass_with_gaps | full | 4.1 | — |
| c30::qb1::mc | multiChoice | 4.1 | pass_with_gaps | full | 4.1 | — |
| c30::qb2::base1 | qa | 4.1 | pass_with_gaps | full | 4.1, 4.2 | — |
| qb2::base1::trap | counterexample | 4.1 | pass_with_gaps | full | 4.2 | — |
| qb2::base1::tf | trueFalse | 4.1 | pass_with_gaps | full | 4.1, 4.2 | — |
| qb2::base1::sc | singleChoice | 4.1 | pass_with_gaps | full | 4.2 | — |
| qb2::base1::mc | multiChoice | 4.1 | pass_with_gaps | full | 4.1, 4.2 | — |
| c30::qb2::base2 | qa | 4.1 | pass_with_gaps | full | 4.3, 4.4 | — |
| qb2::base2::trap | counterexample | 4.1 | pass_with_gaps | full | 4.3, 4.4, 4.2, 4.1 | — |
| qb2::base2::tf | trueFalse | 4.1 | pass_with_gaps | full | 4.4, 4.3, 4.2, 4.1 | — |
| qb2::base2::sc | singleChoice | 4.1 | pass_with_gaps | full | 4.4, 4.2, 4.1 | — |
| qb2::base2::mc | multiChoice | 4.1 | pass_with_gaps | full | 4.3, 4.4, 4.2, 4.1 | — |
| c30::qb3::base1 | qa | 4.1 | pass_with_gaps | full | 005, 4.1, 4.2, 4.4 | — |
| qb3::base1::trap | counterexample | 4.1 | pass_with_gaps | full | 4.4, 005 | — |
| qb3::base1::tf | trueFalse | 4.1 | pass_with_gaps | full | 005, 4.4 | — |
| qb3::base1::sc | singleChoice | 4.1 | pass_with_gaps | full | 4.4, 005 | — |
| qb3::base1::mc | multiChoice | 4.1 | pass_with_gaps | full | 005, 4.4 | — |
| c30::qb3::base2 | qa | 4.1 | pass_with_gaps | full | 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 005 | — |
| qb3::base2::trap | counterexample | 4.1 | pass_with_gaps | full | 4.4, 4.5, 4.6, 005 | — |
| qb3::base2::tf | trueFalse | 4.1 | pass_with_gaps | full | 4.4, 005 | — |
| qb3::base2::sc | singleChoice | 4.1 | pass_with_gaps | full | 4.4, 005 | — |
| qb3::base2::mc | multiChoice | 4.1 | pass_with_gaps | full | 4.4, 4.5, 4.6 | — |
| c30::qb4::base1 | qa | 4.1 | pass_with_gaps | full | 4.5 | — |
| qb4::base1::trap | counterexample | 4.1 | pass_with_gaps | full | 4.5 | — |
| qb4::base1::tf | trueFalse | 4.1 | pass_with_gaps | full | 4.5 | — |
| qb4::base1::sc | singleChoice | 4.1 | pass_with_gaps | full | 4.5 | — |
| qb4::base1::mc | multiChoice | 4.1 | pass | full | 4.5 | — |
| c30::qb4::base2 | qa | 4.1 | pass_with_gaps | full | 4.6 | — |
| qb4::base2::trap | counterexample | 4.1 | pass_with_gaps | full | 4.6 | — |
| qb4::base2::tf | trueFalse | 4.1 | pass_with_gaps | full | 4.6 | — |
| qb4::base2::sc | singleChoice | 4.1 | pass_with_gaps | full | 4.6 | — |
| qb4::base2::mc | multiChoice | 4.1 | pass_with_gaps | full | 4.6 | — |
| c31::qb1::base | qa | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb1::trap | counterexample | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb1::tf | trueFalse | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb1::sc | singleChoice | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb1::mc | multiChoice | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb2::base1 | qa | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.10 | — |
| qb2::base1::trap | counterexample | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| qb2::base1::tf | trueFalse | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c | — |
| qb2::base1::sc | singleChoice | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.10 | — |
| qb2::base1::mc | multiChoice | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.10 | — |
| c31::qb2::base2 | qa | 4.2 | pass_with_gaps | full | 4.7a | — |
| qb2::base2::trap | counterexample | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c | — |
| qb2::base2::tf | trueFalse | 4.2 | pass | full | 4.7a | — |
| qb2::base2::sc | singleChoice | 4.2 | pass | full | 4.7a | — |
| qb2::base2::mc | multiChoice | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c | — |
| c31::qb3::base | qa | 4.2 | pass_with_gaps | full | 4.8, 4.9 | — |
| c31::qb3::trap | counterexample | 4.2 | pass_with_gaps | full | 4.8, 4.9 | — |
| c31::qb3::tf | trueFalse | 4.2 | pass | full | 4.8, 4.9 | — |
| c31::qb3::sc | singleChoice | 4.2 | pass_with_gaps | full | 4.8 | — |
| c31::qb3::mc | multiChoice | 4.2 | pass_with_gaps | full | 4.8, 4.9 | — |
| c31::qb4::base | qa | 4.2 | pass_with_gaps | full | 4.10 | — |
| c31::qb4::trap | counterexample | 4.2 | pass_with_gaps | full | 4.10 | — |
| c31::qb4::tf | trueFalse | 4.2 | pass_with_gaps | full | 4.10 | — |
| c31::qb4::sc | singleChoice | 4.2 | pass_with_gaps | full | 4.10 | — |
| c31::qb4::mc | multiChoice | 4.2 | pass_with_gaps | full | 4.10 | — |
| c32::qb1::base | qa | 4.3 | pass_with_gaps | full | 4.11, 4.12, 4.13, 4.14, 4.15 | — |
| c32::qb1::trap | counterexample | 4.3 | pass_with_gaps | full | 4.11, 4.12, 4.13, 4.15 | — |
| c32::qb1::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.11, 4.12 | — |
| c32::qb1::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.11, 4.12, 4.13, 018 | — |
| c32::qb1::mc | multiChoice | 4.3 | pass_with_gaps | full | 4.11, 4.12, 4.13 | — |
| c32::qb2::base | qa | 4.3 | pass_with_gaps | full | 018, 4.13, 4.14, 4.15 | — |
| c32::qb2::trap | counterexample | 4.3 | pass_with_gaps | full | 018, 4.13, 4.14, 4.15 | — |
| c32::qb2::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.13, 4.14, 4.15 | — |
| c32::qb2::sc | singleChoice | 4.3 | pass_with_gaps | full | 018, 4.13, 4.14, 4.15 | — |
| c32::qb2::mc | multiChoice | 4.3 | pass_with_gaps | full | 018, 4.13, 4.14, 4.15 | — |
| c32::qb3::base1 | qa | 4.3 | pass_with_gaps | full | 4.15, 4.16, 4.17, 4.18 | — |
| qb3::base1::trap | counterexample | 4.3 | pass_with_gaps | full | 4.16, 4.17 | — |
| qb3::base1::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.16 | — |
| qb3::base1::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.16 | — |
| qb3::base1::mc | multiChoice | 4.3 | pass_with_gaps | full | 4.15, 4.16, 4.17, 4.18 | — |
| c32::qb3::base2 | qa | 4.3 | pass_with_gaps | full | 4.11, 4.13, 4.15, 4.16, 4.18, 4.19 | — |
| qb3::base2::trap | counterexample | 4.3 | pass_with_gaps | full | 4.13, 4.15, 4.16, 4.18, 4.19 | — |
| qb3::base2::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.11, 4.15, 4.18 | — |
| qb3::base2::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.16 | — |
| qb3::base2::mc | multiChoice | 4.3 | pass_with_gaps | full | 4.11, 4.13, 4.15, 4.16, 4.18 | — |
| c32::qb4::base1 | qa | 4.3 | pass_with_gaps | full | 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19 | — |
| qb4::base1::trap | counterexample | 4.3 | pass_with_gaps | full | 4.13, 4.16, 4.19 | — |
| qb4::base1::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.18, 4.15, 4.17 | — |
| qb4::base1::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19 | — |
| qb4::base1::mc | multiChoice | 4.3 | pass_with_gaps | full | 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19 | — |
| c32::qb4::base2 | qa | 4.3 | pass_with_gaps | full | 4.13, 4.16, 4.19, 4.20 | — |
| qb4::base2::trap | counterexample | 4.3 | pass_with_gaps | full | 4.13, 4.16, 4.20 | — |
| qb4::base2::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.19, 4.20, 4.16, 4.18 | — |
| qb4::base2::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.16, 4.20, 4.19 | — |
| qb4::base2::mc | multiChoice | 4.3 | pass_with_gaps | full | 4.16, 4.19, 4.20 | — |
| c33::qb1::base1 | qa | 4.4 | pass_with_gaps | partial | 4.21c, 4.21d | unverified_math |
| qb1::base1::trap | counterexample | 4.4 | pass_with_gaps | full | 4.21c, 4.21d | — |
| qb1::base1::tf | trueFalse | 4.4 | pass | full | 4.21c | — |
| qb1::base1::sc | singleChoice | 4.4 | pass | full | 4.21c | — |
| qb1::base1::mc | multiChoice | 4.4 | pass_with_gaps | partial | 4.21c, 4.21d | — |
| c33::qb1::base2 | qa | 4.4 | pass_with_gaps | partial | 4.21e, 4.21c, 4.21d | — |
| qb1::base2::trap | counterexample | 4.4 | pass_with_gaps | partial | 4.21e | — |
| qb1::base2::tf | trueFalse | 4.4 | pass_with_gaps | partial | 4.21e, 4.21c, 4.21d | — |
| qb1::base2::sc | singleChoice | 4.4 | pass | full | 4.21e | — |
| qb1::base2::mc | multiChoice | 4.4 | pass_with_gaps | partial | 4.21e, 4.21c, 4.21d | — |
| c33::qb2::base1 | qa | 4.4 | pass_with_gaps | full | 032, 4.22a, 4.21c, 4.21d | — |
| qb2::base1::trap | counterexample | 4.4 | pass | full | 4.22a, 4.21c, 4.21d | — |
| qb2::base1::tf | trueFalse | 4.4 | pass_with_gaps | full | 4.21d, 4.21c, 4.22a | — |
| qb2::base1::sc | singleChoice | 4.4 | pass_with_gaps | full | 4.22a, 032, 4.21c | — |
| qb2::base1::mc | multiChoice | 4.4 | pass_with_gaps | full | 032, 4.22a, 4.21c | — |
| c33::qb2::base2 | qa | 4.4 | pass_with_gaps | full | 4.22b, 4.22c, 4.21c, 4.21d, 4.21e | — |
| qb2::base2::trap | counterexample | 4.4 | pass | full | 4.22c | — |
| qb2::base2::tf | trueFalse | 4.4 | pass_with_gaps | full | 4.22c | — |
| qb2::base2::sc | singleChoice | 4.4 | pass_with_gaps | full | 4.22c, 4.21e, 4.21d | — |
| qb2::base2::mc | multiChoice | 4.4 | pass_with_gaps | full | 4.22b, 4.22c, 4.21c, 4.21e | — |
| c34::qb1::base | qa | 4.5 | pass_with_gaps | partial | 038, 4.23, 4.24 | — |
| c34::qb1::trap | counterexample | 4.5 | pass_with_gaps | full | 4.23, 4.24 | — |
| c34::qb1::tf | trueFalse | 4.5 | pass_with_gaps | full | 4.23, 4.24 | — |
| c34::qb1::sc | singleChoice | 4.5 | pass_with_gaps | full | 4.23, 4.24 | — |
| c34::qb1::mc | multiChoice | 4.5 | pass_with_gaps | full | 038, 4.23, 4.24 | — |
| c34::qb2::base1 | qa | 4.5 | pass_with_gaps | full | 038, 4.25 | — |
| qb2::base1::trap | counterexample | 4.5 | pass_with_gaps | full | 4.25 | — |
| qb2::base1::tf | trueFalse | 4.5 | pass_with_gaps | full | 4.25 | — |
| qb2::base1::sc | singleChoice | 4.5 | pass_with_gaps | full | 4.25, 038 | — |
| qb2::base1::mc | multiChoice | 4.5 | pass_with_gaps | full | 038, 4.24, 4.25 | — |
| c34::qb2::base2 | qa | 4.5 | pass_with_gaps | full | 4.24, 4.25, 4.26 | — |
| qb2::base2::trap | counterexample | 4.5 | pass_with_gaps | full | 4.24, 4.25, 4.26 | — |
| qb2::base2::tf | trueFalse | 4.5 | pass_with_gaps | full | 4.24, 4.25, 4.26 | — |
| qb2::base2::sc | singleChoice | 4.5 | pass_with_gaps | full | 4.24, 4.25, 4.26 | — |
| qb2::base2::mc | multiChoice | 4.5 | pass_with_gaps | full | 4.24, 4.25, 4.26 | — |
| c34::qb2::base3 | qa | 4.5 | pass_with_gaps | full | 4.27, 4.24 | — |
| qb2::base3::trap | counterexample | 4.5 | pass_with_gaps | full | 4.27, 4.24 | — |
| qb2::base3::tf | trueFalse | 4.5 | pass_with_gaps | full | 4.27 | — |
| qb2::base3::sc | singleChoice | 4.5 | pass_with_gaps | full | 4.27, 4.24 | — |
| qb2::base3::mc | multiChoice | 4.5 | pass_with_gaps | full | 4.27, 4.24 | — |
| c35::qb1::base | qa | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e, 4.7c | — |
| c35::qb1::trap | counterexample | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e, 4.7c | — |
| c35::qb1::tf | trueFalse | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | — |
| c35::qb1::sc | singleChoice | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | — |
| c35::qb1::mc | multiChoice | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e, 4.7c | — |
| c35::qb2::base1 | qa | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | — |
| qb2::base1::trap | counterexample | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | — |
| qb2::base1::tf | trueFalse | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | — |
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
| c35::qb4::base1 | qa | 4.6 | pass_with_gaps | full | 4.28, 4.29 | — |
| qb4::base1::trap | counterexample | 4.6 | pass | full | 4.28 | — |
| qb4::base1::tf | trueFalse | 4.6 | pass | full | 4.28, 4.29 | — |
| qb4::base1::sc | singleChoice | 4.6 | pass_with_gaps | full | 4.28 | — |
| qb4::base1::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.28, 4.29 | — |
| c35::qb4::base2 | qa | 4.6 | pass_with_gaps | full | 4.30, 4.31 | — |
| qb4::base2::trap | counterexample | 4.6 | pass_with_gaps | full | 4.30, 4.31 | — |
| qb4::base2::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.31 | — |
| qb4::base2::sc | singleChoice | 4.6 | pass_with_gaps | full | 4.31 | — |
| qb4::base2::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.30, 4.31 | — |
| c35::qb5::base1 | qa | 4.6 | pass_with_gaps | full | 4.28, 4.31 | — |
| qb5::base1::trap | counterexample | 4.6 | pass | full | 4.28 | — |
| qb5::base1::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.28, 4.30 | — |
| qb5::base1::sc | singleChoice | 4.6 | pass_with_gaps | full | 4.28, 4.30, 4.31 | — |
| qb5::base1::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.28, 4.30, 4.31 | — |
| c35::qb5::base2 | qa | 4.6 | pass_with_gaps | full | 4.30, 4.31 | — |
| qb5::base2::trap | counterexample | 4.6 | pass_with_gaps | full | 4.30, 4.31 | — |
| qb5::base2::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.30 | — |
| qb5::base2::sc | singleChoice | 4.6 | pass | not_applicable | — | — |
| qb5::base2::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.30, 4.31 | — |
| c35::qb6::base1 | qa | 4.6 | pass_with_gaps | full | 4.32, 4.33 | — |
| qb6::base1::trap | counterexample | 4.6 | pass_with_gaps | full | 4.32, 4.33 | — |
| qb6::base1::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.32, 4.33 | — |
| qb6::base1::sc | singleChoice | 4.6 | pass_with_gaps | full | 4.32, 4.33 | — |
| qb6::base1::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.32, 4.33 | — |
| c35::qb6::base2 | qa | 4.6 | pass | not_applicable | — | — |
| qb6::base2::trap | counterexample | 4.6 | pass | not_applicable | — | — |
| qb6::base2::tf | trueFalse | 4.6 | pass | not_applicable | — | — |
| qb6::base2::sc | singleChoice | 4.6 | pass | not_applicable | — | — |
| qb6::base2::mc | multiChoice | 4.6 | pass | not_applicable | — | — |
| c35::qb7::base1 | qa | 4.6 | pass_with_gaps | full | 4.34 | — |
| qb7::base1::trap | counterexample | 4.6 | pass_with_gaps | full | 4.34 | — |
| qb7::base1::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.34 | — |
| qb7::base1::sc | singleChoice | 4.6 | pass_with_gaps | full | 4.34 | — |
| qb7::base1::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.34 | — |
| c35::qb7::base2 | qa | 4.6 | pass_with_gaps | full | 4.35 | — |
| qb7::base2::trap | counterexample | 4.6 | pass_with_gaps | full | 4.35 | — |
| qb7::base2::tf | trueFalse | 4.6 | pass | full | 4.35 | — |
| qb7::base2::sc | singleChoice | 4.6 | pass | full | 4.35 | — |
| qb7::base2::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.35 | — |
| c35::qb7::base3 | qa | 4.6 | pass | not_applicable | — | — |
| qb7::base3::trap | counterexample | 4.6 | pass | not_applicable | — | — |
| qb7::base3::tf | trueFalse | 4.6 | pass | not_applicable | — | — |
| qb7::base3::sc | singleChoice | 4.6 | pass | not_applicable | — | — |
| qb7::base3::mc | multiChoice | 4.6 | pass | not_applicable | — | — |
| c35::qb8::base1 | qa | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base1::trap | counterexample | 4.6 | pass | not_applicable | — | — |
| qb8::base1::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base1::sc | singleChoice | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base1::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.36 | — |
| c35::qb8::base2 | qa | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base2::trap | counterexample | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base2::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base2::sc | singleChoice | 4.6 | pass | full | 4.36 | — |
| qb8::base2::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.36 | — |
| c35::qb8::base3 | qa | 4.6 | pass_with_gaps | full | 4.37 | — |
| qb8::base3::trap | counterexample | 4.6 | pass_with_gaps | full | 4.37 | — |
| qb8::base3::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.37 | — |
| qb8::base3::sc | singleChoice | 4.6 | pass_with_gaps | full | 4.37 | — |
| qb8::base3::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.37 | — |
| c35::qb8::base4 | qa | 4.6 | pass | not_applicable | — | — |
| qb8::base4::trap | counterexample | 4.6 | pass | not_applicable | — | — |
| qb8::base4::tf | trueFalse | 4.6 | pass | not_applicable | — | — |
| qb8::base4::sc | singleChoice | 4.6 | pass | not_applicable | — | — |
| qb8::base4::mc | multiChoice | 4.6 | pass | full | 4.36 | — |
| c36::qb1::base | qa | 4.7 | pass_with_gaps | full | 4.38, 4.39, 4.40 | — |
| c36::qb1::trap | counterexample | 4.7 | pass_with_gaps | full | 4.39, 4.40 | — |
| c36::qb1::tf | trueFalse | 4.7 | pass_with_gaps | full | 4.38 | — |
| c36::qb1::sc | singleChoice | 4.7 | pass_with_gaps | full | 4.39, 4.40 | — |
| c36::qb1::mc | multiChoice | 4.7 | pass_with_gaps | full | 4.38, 4.39, 4.40, 4.44 | — |
| c36::qb2::base1 | qa | 4.7 | pass_with_gaps | full | 4.39, 4.41, 4.42, 4.43 | — |
| qb2::base1::trap | counterexample | 4.7 | pass_with_gaps | full | 4.42, 4.43 | — |
| qb2::base1::tf | trueFalse | 4.7 | pass_with_gaps | full | 4.43 | — |
| qb2::base1::sc | singleChoice | 4.7 | pass_with_gaps | full | 4.42, 4.43 | — |
| qb2::base1::mc | multiChoice | 4.7 | pass_with_gaps | full | 4.41, 4.42, 4.43 | — |
| c36::qb2::base2 | qa | 4.7 | pass_with_gaps | full | 4.44, 4.39, 4.41 | — |
| qb2::base2::trap | counterexample | 4.7 | pass_with_gaps | full | 4.44 | — |
| qb2::base2::tf | trueFalse | 4.7 | pass_with_gaps | full | 4.39, 4.44 | — |
| qb2::base2::sc | singleChoice | 4.7 | pass_with_gaps | full | 4.44, 4.39 | — |
| qb2::base2::mc | multiChoice | 4.7 | pass_with_gaps | full | 4.44, 4.39, 4.45 | — |
| c36::qb3::base1 | qa | 4.7 | pass | not_applicable | — | — |
| qb3::base1::trap | counterexample | 4.7 | pass | not_applicable | — | — |
| qb3::base1::tf | trueFalse | 4.7 | pass | not_applicable | — | — |
| qb3::base1::sc | singleChoice | 4.7 | pass | not_applicable | — | — |
| qb3::base1::mc | multiChoice | 4.7 | pass | not_applicable | — | — |
| c36::qb3::base2 | qa | 4.7 | pass_with_gaps | full | 4.45 | — |
| qb3::base2::trap | counterexample | 4.7 | pass_with_gaps | full | 4.45, 4.38 | — |
| qb3::base2::tf | trueFalse | 4.7 | pass_with_gaps | full | 4.45 | — |
| qb3::base2::sc | singleChoice | 4.7 | pass_with_gaps | full | 4.45 | — |
| qb3::base2::mc | multiChoice | 4.7 | pass_with_gaps | full | 4.45 | — |
| c37::qb1::base | qa | 4.8 | pass | not_applicable | — | — |
| c37::qb1::trap | counterexample | 4.8 | pass_with_gaps | full | 4.46 | — |
| c37::qb1::tf | trueFalse | 4.8 | pass | not_applicable | — | — |
| c37::qb1::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.46 | — |
| c37::qb1::mc | multiChoice | 4.8 | pass | not_applicable | — | — |
| c37::qb2::base1 | qa | 4.8 | pass | not_applicable | — | — |
| qb2::base1::trap | counterexample | 4.8 | pass | not_applicable | — | — |
| qb2::base1::tf | trueFalse | 4.8 | pass | not_applicable | — | — |
| qb2::base1::sc | singleChoice | 4.8 | pass | not_applicable | — | — |
| qb2::base1::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.46 | — |
| c37::qb2::base2 | qa | 4.8 | pass_with_gaps | full | 4.46 | — |
| qb2::base2::trap | counterexample | 4.8 | pass_with_gaps | full | 4.46 | — |
| qb2::base2::tf | trueFalse | 4.8 | pass | full | 4.46 | — |
| qb2::base2::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.46 | — |
| qb2::base2::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.46 | — |
| c37::qb3::base1 | qa | 4.8 | pass_with_gaps | full | 066, 4.46, 4.47 | — |
| qb3::base1::trap | counterexample | 4.8 | pass_with_gaps | full | 066, 4.46, 4.47 | — |
| qb3::base1::tf | trueFalse | 4.8 | pass_with_gaps | full | 066, 4.46, 4.47 | — |
| qb3::base1::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.47 | — |
| qb3::base1::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.47, 066 | — |
| c37::qb3::base2 | qa | 4.8 | pass_with_gaps | full | 4.47, 4.46 | — |
| qb3::base2::trap | counterexample | 4.8 | pass_with_gaps | full | 066, 4.46, 4.47 | — |
| qb3::base2::tf | trueFalse | 4.8 | pass_with_gaps | full | 066, 4.46, 4.47 | — |
| qb3::base2::sc | singleChoice | 4.8 | pass_with_gaps | full | 066, 4.46, 4.47 | — |
| qb3::base2::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.47, 066 | — |
| c37::qb4::base | qa | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| c37::qb4::trap | counterexample | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| c37::qb4::tf | trueFalse | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51 | — |
| c37::qb4::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52 | — |
| c37::qb4::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| c37::qb5::base1 | qa | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| qb5::base1::trap | counterexample | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| qb5::base1::tf | trueFalse | 4.8 | pass_with_gaps | full | 4.51, 4.48, 4.49 | — |
| qb5::base1::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| qb5::base1::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| c37::qb5::base2 | qa | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.54 | — |
| qb5::base2::trap | counterexample | 4.8 | pass_with_gaps | full | 4.54, 4.48, 4.49 | — |
| qb5::base2::tf | trueFalse | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.54 | — |
| qb5::base2::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.54, 4.48 | — |
| qb5::base2::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.54 | — |
| c37::qb6::base1 | qa | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.54 | — |
| qb6::base1::trap | counterexample | 4.8 | pass_with_gaps | full | 4.54, 4.48, 4.49 | — |
| qb6::base1::tf | trueFalse | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.54 | — |
| qb6::base1::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.54 | — |
| qb6::base1::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.54 | — |
| c37::qb6::base2 | qa | 4.8 | pass_with_gaps | full | 4.48, 4.54 | — |
| qb6::base2::trap | counterexample | 4.8 | pass_with_gaps | full | 4.48, 4.54 | — |
| qb6::base2::tf | trueFalse | 4.8 | pass_with_gaps | full | 4.48, 4.54 | — |
| qb6::base2::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.48, 4.54 | — |
| qb6::base2::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.48, 4.54 | — |
| c37::qb6::base3 | qa | 4.8 | pass | not_applicable | — | — |
| qb6::base3::trap | counterexample | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| qb6::base3::tf | trueFalse | 4.8 | pass | not_applicable | — | — |
| qb6::base3::sc | singleChoice | 4.8 | pass | not_applicable | — | — |
| qb6::base3::mc | multiChoice | 4.8 | pass | not_applicable | — | — |

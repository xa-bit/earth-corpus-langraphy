# Lean math verification — ch3-4-lean-gate-v1

Generated: 2027-01-01T16:45:08.703Z · model: `deepseek-v4.1-flash` · snapshot: `296de181da3f` · prompt: `61d38445f395877d`

Scope: **490 items** of 3., 4. · gateOk: **false** · gateStatus: **fail** · coverageComplete: **false**

| status | count |
|---|---:|
| pass | 105 |
| pass_with_gaps | 349 |
| fail | 36 |
| needs_lean_formalization | 0 |
| error | 0 |

## Method

- Loads textbook-lean kernel-verified equations for each item's section (statement, Lean theorem, assumptions with physical vs formalization side-condition flags, limitations, semantic-review status, derivation pointer).
- One Lean-grounded math audit per item: which verified equations are used; expression match; public-stem preconditions vs Lean assumptions; derivation/claim vs verified statement; key/option consistency.
- Deterministic coverage gates: cited equation numbers unknown → fail; math item with no verified use → `needs_lean_formalization` (unless no math dependence); unverified citations alongside verified use → `pass_with_gaps`.
- The gate never passes a math item without a kernel-verified Lean component; failures are routed back to artifact repair (`repair-quality-defects.js`) or generation-prompt fixes.
- Deterministic reconciliation: the harness computes the expected required-hypothesis set from used verified equations; omitted checks become `audit_gaps`, `stated_in_public:true` requires a verbatim `public_evidence` substring in the public stem, and `kernel_verified_derivation` is coerced to false unless every equation it depends on is semantic-reviewed. Source-supported but semantically blocked derivations yield `pass_with_gaps` (`semantic_gaps`), not a full Lean pass.

| section | pass | pass_with_gaps | fail | needs_lean_formalization | error |
|---|---:|---:|---:|---:|---:|
| 3.1 | 3 | 7 | 0 | 0 | 0 |
| 3.2 | 7 | 12 | 1 | 0 | 0 |
| 3.3 | 10 | 12 | 3 | 0 | 0 |
| 3.4 | 1 | 11 | 3 | 0 | 0 |
| 3.5 | 10 | 15 | 0 | 0 | 0 |
| 3.7 | 5 | 43 | 2 | 0 | 0 |
| 3.8 | 2 | 12 | 1 | 0 | 0 |
| 3.9 | 0 | 28 | 2 | 0 | 0 |
| 4.1 | 3 | 23 | 9 | 0 | 0 |
| 4.2 | 4 | 19 | 2 | 0 | 0 |
| 4.3 | 0 | 28 | 2 | 0 | 0 |
| 4.4 | 5 | 14 | 1 | 0 | 0 |
| 4.5 | 0 | 19 | 1 | 0 | 0 |
| 4.6 | 38 | 50 | 2 | 0 | 0 |
| 4.7 | 5 | 13 | 7 | 0 | 0 |
| 4.8 | 12 | 43 | 0 | 0 | 0 |

## Gate findings

### c22::qb1::base1 — pass_with_gaps (qa, 3.1) — coverage: full

- used verified equations: 3.1
- semantic gap **semantic_unverified_derivation**: The three spatial terms are the divergence of the mass flux rho(u,v,w); where net outflow exceeds inflow the local density must decrease (expansion), and where convergence exceeds divergence the local density must increase (compression), with ∂ρ/∂t being exactly the local compression/expansion rate balancing this imbalance. (3.1; changes_requested)
- audit reason: The item's only mathematical content is the continuity equation (3.1), which is kernel-verified and reproduced exactly (same signs, flux-divergence form, three spatial derivatives). The single Lean-required hypothesis (mass conservation adopted as a first principle, hk_28f57a9c1f89) is stated verbatim in the public stem ('Assuming mass is conserved with no sources or sinks'), and the item imposes no incompressibility or steady-state simplification, consistent with the assumptions. The verbal convergence/divergence interpretation is a direct, correct reading of the verified equation's sign structure, not an overclaim. The semantic_review status of changes_requested concerns the Boussinesq expansion identity, which this item does not use, so it is a non-blocking evidence gap rather than a defect.

### qb1::base1::trap — pass_with_gaps (counterexample, 3.1) — coverage: full

- used verified equations: 3.1
- semantic gap **semantic_unverified_derivation**: The continuity equation permits variable density; constant density is an additional incompressibility assumption, not required by mass conservation. (3.1; changes_requested)
- audit reason: The item uses the kernel-verified continuity equation (3.1), and its displayed expression matches the verified raw_latex exactly. The item's claim is a counterexample to the false premise that mass conservation requires constant density; the verified equation explicitly contains ∂ρ/∂t and spatial derivatives of ρu, ρv, ρw, so variable density is permitted. The only Lean hypothesis is mass conservation as a first principle, which is stated in the public stem. No material missing precondition, wrong expression, or key contradiction is present.

### qb1::base1::mc — pass_with_gaps (multiChoice, 3.1) — coverage: full

- used verified equations: 3.1
- semantic gap **semantic_unverified_derivation**: If rho is constant, (3.1) reduces to ∂u/∂x + ∂v/∂y + ∂w/∂z = 0 (option C) (3.1; changes_requested)
- audit reason: The item's continuity equation is verbatim the kernel-verified (3.1), and the only Lean-required hypothesis (mass conservation as a first principle) is stated in the public stem. Option A (dimensional consistency) and option C (constant-density reduction to the incompressibility condition) are both literally correct under the public stem, while B and D are correctly classified as false distractors. The constant-density reduction is elementary algebra on the verified expression; the Lean record's semantic_review status is changes_requested, so no kernel-verified derivation is claimed, which is a gap rather than a defect.

### c22::qb1::base2 — pass_with_gaps (qa, 3.1) — coverage: full

- used verified equations: 3.1
- semantic gap **semantic_unverified_derivation**: The equation is three-dimensional and time-dependent because it contains partial derivatives with respect to x, y, z, and t; hence rho, u, v, w generally depend on x, y, z, and t. (3.1; changes_requested)
- audit reason: The item uses verified equation (3.1) and reproduces it exactly. Its claim that the equation is three-dimensional and time-dependent follows directly from the presence of partial derivatives in x, y, z, and t, and the reference answer correctly notes that no incompressibility or steady-state simplification has been imposed. The only Lean hypothesis is the first-principle mass-conservation premise, which is implicit in the displayed continuity equation and does not create a material gap for this qualitative question.

### qb1::base2::trap — pass_with_gaps (counterexample, 3.1) — coverage: full

- used verified equations: 3.1
- semantic gap **semantic_unverified_derivation**: The continuity equation contains the vertical derivative term ∂(ρw)/∂z, so ρ, u, v, w generally depend on z as well as x, y, t; the claim that they may be treated as functions of (x,y,t) alone is false. (3.1; changes_requested)
- audit reason: The item uses the kernel-verified continuity equation (3.1), and its displayed expression matches the verified raw_latex exactly. The counterexample claim is a direct, correct reading of the verified equation: the term ∂(ρw)/∂z is a genuine vertical derivative, so the assertion that ρ, u, v, w may be treated as functions of (x,y,t) alone is false. No material missing precondition, wrong expression, or key contradiction was found; the only gap is that the qualitative dependence claim is not itself a Lean-proved derivation, which is a coverage note rather than a defect.

### qb1::base2::sc — pass_with_gaps (singleChoice, 3.1) — coverage: full

- used verified equations: 3.1
- audit gap **public_evidence_invalid**: 3.1 hk_28f57a9c1f89 质量守恒作为第一性原理直接采用 (mass conservation adopted directly as a first principle, §3.1)
- audit reason: The item uses the kernel-verified continuity equation (3.1), and its displayed expression matches the verified raw_latex exactly. The only Lean-required hypothesis (mass conservation as a first principle, h31) is stated in the public assumptions as 'Mass is conserved with no sources or sinks.' The keyed option A is correct: the presence of ∂ρ/∂t and the three spatial divergence terms means ρ, u, v, w generally depend on x, y, z, and t, and the rationale correctly classifies each distractor. No material missing precondition, overclaim, or key ambiguity was found.

### qb1::base2::mc — pass_with_gaps (multiChoice, 3.1) — coverage: full

- used verified equations: 3.1
- semantic gap **semantic_unverified_derivation**: The equation is three-dimensional (contains x, y, z derivatives) and time-dependent (contains ∂ρ/∂t); it does not imply independence of z or t. (3.1; changes_requested)
- audit reason: The item's displayed continuity equation is character-for-character the kernel-verified (3.1), and the only Lean-required hypothesis (mass conservation as a first principle, hk_28f57a9c1f89) is satisfied by the public stem's identification of the relation as the continuity equation plus the stated no-source/no-sink assumption. Options A and B are literally correct readings of the displayed equation (derivatives in x, y, z; presence of ∂ρ/∂t), and C and D are correctly classified as false since the equation imposes no such independence. No nonzero-denominator, range, or smoothness condition is involved, so no material precondition is missing. The semantic review status of (3.1) is 'changes_requested', but the item asserts no derivation beyond the verified expression, so no overclaim arises.

### c23::qb1::base1 — fail (qa, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- **material/cited_equation_unknown**: Item cites equation(s) not present in the Lean snapshot: 2.20
- semantic gap **semantic_unverified_derivation**: When Ω = 0 the per-unit-volume momentum equations reduce to the Navier-Stokes equations; for geophysical flows the acceleration terms are augmented with Coriolis terms f_* w − f v, f u, and −f_* u. (3.2, 3.3, 3.4; passed)
- audit reason: The item's mathematical content is the per-unit-volume momentum equations and the Coriolis terms. The x-, y-, and z-equation Coriolis contributions stated in the reference answer exactly match the kernel-verified equations 3.2, 3.3, and 3.4, including signs and the definitions f = 2Ω sin φ and f_* = 2Ω cos φ. The public assumptions state the density, axis orientation, and Coriolis parameter definitions needed for these expressions. The Ω=0 reduction to Navier-Stokes is a qualitative statement consistent with the verified equations and is not an overclaim; no material defect was found.

### qb1::base1::trap — pass_with_gaps (counterexample, 3.2) — coverage: full

- used verified equations: 3.4
- semantic gap **semantic_unverified_derivation**: The vertical momentum equation (3.4) contains the Coriolis term −f_* u, so Coriolis terms appear in all three component equations, not only the horizontal ones. (3.4; passed)
- audit reason: The item is a true/false trap asserting that the vertical momentum equation has no Coriolis term. The reference answer quotes equation (3.4) exactly as kernel-verified (ρ(dw/dt − f_* u) = −∂p/∂z − ρg + stress-divergence), which contains the −f_* u term with f_* = 2Ω cos φ, so the statement is correctly classified as false. The assumptions (axis orientation, definition of f_*) are stated in the item metadata and the expression matches Lean verbatim. No material precondition, expression, or key defect was found.

### qb1::base1::mc — pass_with_gaps (multiChoice, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: Setting Ω = 0 removes all Coriolis terms and leaves the Navier-Stokes equations. (3.2, 3.3, 3.4; passed)
- audit reason: The keyed options A and C match the kernel-verified x- and z-momentum equations (3.2) and (3.4), and option B is correctly rejected because (3.3) contains only f u. Option D follows directly from the verified equations since f = 2Ω sin φ and f_* = 2Ω cos φ vanish at Ω = 0, leaving the standard pressure, gravity and viscous terms. The stem states the coordinate orientation and definitions of f and f_*, and no material precondition is missing.

### qb1::base2::trap — pass_with_gaps (counterexample, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: The effective gravitational force ρg appears only in the z-component equation (3.4) as −ρg, not in the x- and y-component equations (3.2) and (3.3). (3.2, 3.3, 3.4; passed)
- audit reason: The item is a counterexample/trap question about the component momentum equations. Verified equations 3.2 and 3.3 have no gravitational term, while verified equation 3.4 contains −ρg, exactly matching the reference answer and correction. The public assumptions state the upward z-axis and the definition of effective gravity, so the sign and placement of the gravitational term are unambiguous. No material missing precondition, wrong expression, or key contradiction is present.

### c23::qb2::base1 — pass_with_gaps (qa, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4, 3.5
- semantic gap **semantic_unverified_derivation**: The effective gravitational force per unit volume is ρg and appears only in the vertical component equation. (3.2, 3.3, 3.4; passed)
- semantic gap **semantic_unverified_derivation**: The acceleration components are du/dt, dv/dt, dw/dt because acceleration follows a fluid particle, with d/dt given by the material derivative. (3.5; changes_requested)
- audit reason: The item uses the verified momentum equations 3.2–3.4 and the verified material-derivative definition 3.5. Its statements that ρg appears only in the vertical equation and that acceleration is the material derivative match those equations. The only evidence gap is that Lean does not formalize the explanatory derivation of the material derivative, but the item does not overclaim a kernel proof and its mathematical content is correct.

### qb2::base1::trap — pass_with_gaps (counterexample, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: The effective gravitational force ρg is purely vertical and therefore contributes only to the third (vertical) momentum equation, not to the x or y equations. (3.2, 3.3, 3.4; passed)
- audit reason: The item's claim is a true/false trap about whether effective gravity ρg enters all three momentum equations. Verified equations (3.2) and (3.3) contain no gravity term, while (3.4) contains −ρg, so the reference answer correctly identifies the statement as false and locates the gravity term only in the vertical equation. The public statement and assumptions state the Cartesian x, y, z setup with z vertical and effective gravity directed vertically downward, matching the verified expressions. No material missing precondition or overclaim is present.

### qb2::base1::tf — pass_with_gaps (trueFalse, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: Because effective gravity is purely vertical, it appears only in the vertical component of the momentum equations. (3.2, 3.3, 3.4; passed)
- audit reason: The statement uses the verified Cartesian momentum equations (3.2)–(3.4). Their expressions match the claim: no effective-gravity term appears in the x- or y-components, while −ρg appears in the z-component. The public statement also states the Cartesian/z-vertical setting and the definition of effective gravity. The only gap is that Lean verifies the component equations definitionally rather than proving the derivation, which is not a material defect in the item.

### qb2::base1::sc — pass_with_gaps (singleChoice, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: The effective gravitational force ρg is directed vertically downward, so it has no horizontal components and appears only in the vertical (z) equation. (3.2, 3.3, 3.4; passed)
- audit reason: The item relies on the verified Cartesian momentum equations (3.2), (3.3), and (3.4). The verified expressions show no ρg term in the x- or y-momentum equations and a −ρg term only in the z-momentum equation, so option B is correct and the rationale is consistent. No material missing precondition or key ambiguity is present.

### qb2::base1::mc — pass_with_gaps (multiChoice, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: Effective gravity is the sum of true gravity and centrifugal force, is directed vertically downward, and therefore appears only in the vertical component equation. (3.2, 3.3, 3.4; passed)
- audit reason: The item relies on the verified component momentum equations (3.2)–(3.4). Their expressions match the key: no effective-gravity term appears in the x or y equations, while −ρg appears in the z equation. The qualitative statements about effective gravity are consistent with the supplied assumptions and do not contradict the Lean records. No material missing precondition or key ambiguity was found.

### c23::qb2::base2 — pass_with_gaps (qa, 3.2) — coverage: full

- used verified equations: 3.1, 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: The three momentum equations (3.2)–(3.4) provide three equations for u, v, w but also involve p and ρ; conservation of mass (3.1) supplies an equation for ρ, and one additional equation is still required, so the system is not yet closed. (3.1, 3.2, 3.3, 3.4; changes_requested)
- audit reason: The item is qualitative and uses the verified momentum equations (3.2)–(3.4) and mass-conservation equation (3.1) only to count equations and identify the variables p and ρ. The stated expressions and the closure claim are consistent with the verified records and source summaries. The Lean formalization does not prove the closure-count derivation, so this is a pass with a semantic/evidence gap rather than a kernel-verified derivation.

### qb2::base2::tf — pass_with_gaps (trueFalse, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: The Cartesian momentum equations are acceptable for a domain length scale not exceeding 1000 km, whereas planetary-scale domains require spherical coordinates with curvature terms. (3.2, 3.3, 3.4; passed)
- audit reason: The item is a qualitative true/false statement about the validity of the Cartesian momentum equations and the need for spherical coordinates at planetary scales. The verified equations (3.2)-(3.4) are the Cartesian momentum equations with curvature terms absent, and the item's statement is consistent with their stated domain of validity. No expression mismatch, missing material precondition, key contradiction, or overclaim is present.

### qb2::base2::sc — pass_with_gaps (singleChoice, 3.2) — coverage: full

- used verified equations: 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: For a domain comparable to the size of the planet, the x, y and z axes must be replaced by spherical coordinates and curvature terms enter all equations. (3.2, 3.3, 3.4; passed)
- audit reason: The item is a qualitative single-choice question about the validity of Cartesian momentum equations at planetary scales. It implicitly uses the verified Cartesian momentum equations (3.2)-(3.4), whose expressions match the Cartesian form. The keyed option B correctly states that spherical coordinates and curvature terms are required at planetary scales, while the distractors are correctly classified as false. No material missing precondition or overclaim was found; the derivation is qualitative and source-supported rather than kernel-verified, which is acceptable for a pass with gaps.

### qb2::base2::mc — pass_with_gaps (multiChoice, 3.2) — coverage: full

- used verified equations: 3.1, 3.2, 3.3, 3.4
- semantic gap **semantic_unverified_derivation**: The three momentum equations (3.2)–(3.4) involve p and ρ in addition to u, v, w; mass conservation (3.1) provides an equation for ρ, but one additional equation is still required (option D). (3.1, 3.2, 3.3, 3.4; changes_requested)
- audit reason: The item's keyed options A, B, and D are supported by the verified equations 3.1–3.4: the momentum equations explicitly contain p and ρ in addition to u, v, w, and mass conservation (3.1) is an equation for ρ, so the system is not closed by mass conservation alone (D true, C false). Options A and B are qualitative statements about Cartesian coordinate validity that are consistent with the section's focus and do not contradict any verified Lean record. No material missing precondition, wrong expression, or overclaim was found; the only unchecked hypothesis (h31, mass conservation as first principle) is non-material for this qualitative closure question.

### qb1::base1::mc — pass_with_gaps (multiChoice, 3.3) — coverage: full

- used verified equations: 3.6, 3.7
- semantic gap **semantic_unverified_derivation**: The fluid description is not complete until a relation between density and pressure (an equation of state) is provided; hence option D is false. (3.6, 3.7; changes_requested)
- semantic gap **semantic_unverified_derivation**: For an incompressible fluid such as pure water at ordinary pressures and temperatures, ρ = constant serves as the equation of state (option B true). (3.6; changes_requested)
- suggested fix: Optionally add a sentence to the stem noting that the ideal-gas and linearized equations of state are approximations valid at ordinary atmospheric pressures and temperatures, and that air is compressible while water is treated as incompressible, to make the physical regime explicit.
- audit reason: The item is a qualitative multiple-choice question about the role of the equation of state; its keyed options A and B and its rejection of C and D are consistent with the kernel-verified definitional records (3.6) linearized EOS and (3.7) ideal-gas EOS, and no algebraic expression is misstated. The Lean-required side conditions (R>0, T>0, approximation-validity caveats) are not stated in the public stem, but the item never evaluates any formula, so those omissions cannot change the truth of any option and are non-material. The closure claim in the rationale is source-supported but not kernel-verified as a derivation (semantic reviews are changes_requested), which is a tracked evidence gap rather than a defect. No key ambiguity or overclaim is present.

### qb1::base2::trap — pass_with_gaps (counterexample, 3.3) — coverage: full

- used verified equations: 3.6
- semantic gap **semantic_unverified_derivation**: In ρ = ρ0[1 − α(T − T0) + β(S − S0)], α is the coefficient of thermal expansion and β is the coefficient of saline contraction; warmer water is lighter and saltier water is denser. (3.6; changes_requested)
- audit reason: The item is a counterexample/trap question that quotes the verified linear equation of state (3.6) exactly and correctly identifies α as the thermal expansion coefficient and β as the saline contraction coefficient, with warmer water lighter and saltier water denser. The item's assumptions state the linearized, pressure-independent model, and the sign consequences follow directly from the displayed formula. The Lean record's semantic-review caveats are formalization/quantification notes that do not affect this qualitative sign claim, and no material precondition is missing.

### qb1::base2::tf — fail (trueFalse, 3.3) — coverage: full

- used verified equations: 3.6
- **material/missing_premise**: The T/F statement asserts that at fixed salinity an increase in temperature lowers density, but the public statement never states α > 0 (nor β > 0, nor ρ0 ≠ 0). Under the strict public-contract policy, the sign of α is a data-range/positivity condition the keyed claim depends on; with α ≤ 0 the claim is false or vacuous. It appears only in the assumptions metadata, not in the public stem. → fix: Add to the public statement: 'where α > 0 is the coefficient of thermal expansion, β > 0 the coefficient of saline contraction, and ρ0 ≠ 0' (or state 'with α > 0' explicitly in the sentence about temperature).
- semantic gap **semantic_unverified_derivation**: With α > 0, the term −α(T − T0) means that at fixed salinity an increase in T decreases ρ (warmer water is lighter). (3.6; changes_requested)
- suggested fix: Revise the statement to read: 'In the seawater equation of state ρ = ρ0[1 − α(T − T0) + β(S − S0)] with ρ0 ≠ 0, α > 0 and β > 0, density is assumed independent of pressure, and at fixed salinity an increase in temperature lowers the density.'
- audit reason: The item uses verified equation 3.6 and reproduces its expression exactly, including the −α(T−T0) sign. However, the keyed claim that increasing temperature lowers density at fixed salinity depends on α > 0 (and the formula on ρ0 ≠ 0), and these conditions appear only in the assumptions metadata, not in the public T/F statement. Under the strict Chapter 4 public-contract policy this is a material missing_premise, so the item fails as written.

### qb1::base2::mc — fail (multiChoice, 3.3) — coverage: full

- used verified equations: 3.6, 3.7
- **material/missing_premise**: The public stem does not state that α > 0 and β > 0. Option B's truth (warmer water is lighter at fixed salinity) and option C's falsity (saltier water is denser at fixed temperature) depend on the signs of α and β; without them a solver cannot decide B and C from the formula alone. → fix: Add to the stem: 'where α > 0 is the thermal expansion coefficient and β > 0 is the saline contraction coefficient.'
- **material/missing_premise**: Option A asserts that the formula assumes density independent of pressure, but the public stem never states this incompressibility assumption; it appears only in the item's assumptions metadata, which is not public. → fix: State in the stem that the linear equation of state is used under the incompressibility assumption (density independent of pressure), or reword option A to be decidable from the displayed formula.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.6): No encoding of pressure, validity region, dimensions, or an approximation error. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Option A: the seawater formula assumes density independent of pressure (incompressibility). (3.6; changes_requested)
- semantic gap **semantic_unverified_derivation**: Option B: at fixed salinity, an increase in temperature decreases density because of the −α(T−T0) term with α > 0. (3.6; changes_requested)
- semantic gap **semantic_unverified_derivation**: Option C is false: at fixed temperature, an increase in salinity decreases density. (3.6; changes_requested)
- semantic gap **semantic_unverified_derivation**: Option D is false: ρ = p/(RT) is the ideal-gas relation for dry air, not the seawater relation. (3.7, 3.6; changes_requested)
- suggested fix: Revise the stem to read: 'Under the incompressibility assumption (density independent of pressure), the linear seawater equation of state is ρ = ρ0[1 − α(T − T0) + β(S − S0)] with α > 0 and β > 0. Which of the following statements are correct?'
- audit reason: The item uses verified equations 3.6 and 3.7, and the displayed expressions match the Lean records exactly; option D is correctly classified as false. However, the public stem omits the sign conditions α > 0 and β > 0 on which the truth of option B and the falsity of option C depend, and it omits the incompressibility assumption that option A asserts. Under the strict public-contract policy these are material missing premises, so the item fails as written.

### c24::qb1::base3 — pass_with_gaps (qa, 3.3) — coverage: full

- used verified equations: 3.7
- **minor/missing_premise**: The public answer does not explicitly state R > 0, T > 0, positive pressure/density, or the nonzero denominator R*T ≠ 0. These are physical-domain/Lean-total-division caveats, but they do not change the intended textbook answer or make the keyed relation false in the ordinary atmospheric regime. → fix: Optionally add: 'with R > 0, T > 0, and p, ρ > 0 for an actual atmospheric state (so RT ≠ 0).'
- audit gap **public_evidence_invalid**: 3.7 hk_7a85dac6a30b For the dry-air specialization quoted in the source, fix `R = 287 m^2/(s^2 K)` in the appropriate dimensional unit system and restrict to ordinary temperatures and pressures.
- audit gap **public_evidence_invalid**: 3.7 hk_907bb1e15101 Keep explicit that dry-air ideal-gas behavior is an approximation valid only in the stated physical regime, not an exact universal relation.
- suggested fix: Optionally state explicitly that R > 0, T > 0, and p, ρ > 0 for an actual atmospheric state, so RT ≠ 0.
- audit reason: The item uses verified equation 3.7, and its stated relation ρ = p/(RT), value R = 287 m²/(s² K), and identification of T as absolute temperature match the verified expression and the source-supported dry-air specialization. The public answer also states the approximation and ordinary-temperature/pressure regime. The only omissions are explicit positivity/nonzero-denominator caveats, which are minor here because the item asks for the standard atmospheric ideal-gas relation and does not rely on a degenerate R*T = 0 case.

### qb1::base3::trap — fail (counterexample, 3.3) — coverage: full

- used verified equations: 3.7
- **material/missing_premise**: The public stem states that T is the temperature in degrees Celsius, but does not state the Lean-required physical condition that T must be absolute temperature (T > 0) or that R*T ≠ 0. The item's key depends on this missing condition, and the stem as written asserts the false Celsius premise. → fix: State in the public stem that T is absolute temperature (degrees Celsius + 273.15), with T > 0 and R > 0, or explicitly frame the item as asking whether the Celsius interpretation is correct while including the absolute-temperature condition in the correction.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.7): For physical use, require R > 0 and absolute temperature T > 0 (and positive pressure/density for an actual atmospheric state). → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.7): Avoid the R * T = 0 case, or use a partial-division/domain-specific representation rather than Lean's totalized division. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: The statement is incorrect because T in ρ = p/(RT) must be absolute temperature (degrees Celsius + 273.15), not Celsius temperature. (3.7; changes_requested)
- suggested fix: Rewrite the public stem to state that T is absolute temperature (degrees Celsius + 273.15), with T > 0 and R > 0, and then ask whether the Celsius interpretation is correct; or keep the trap wording but explicitly include the absolute-temperature requirement in the public statement and correction.
- audit reason: The item uses verified equation 3.7, and its algebraic expression ρ = p/(RT) matches the Lean raw_latex. However, the public stem asserts that T is in degrees Celsius, while the Lean semantic review requires absolute temperature T > 0 and avoidance of R*T = 0; these conditions are not stated in the public text. Because the item's key depends on the absolute-temperature condition, this is a material missing premise under the strict public-contract policy.

### qb1::base3::mc — pass_with_gaps (multiChoice, 3.3) — coverage: full

- used verified equations: 3.7
- audit gap **public_evidence_invalid**: 3.7 hk_7a85dac6a30b For the dry-air specialization quoted in the source, fix `R = 287 m^2/(s^2 K)` in the appropriate dimensional unit system and restrict to ordinary temperatures and pressures.
- audit reason: The item's keyed options A and B rest on verified equation 3.7 (ρ = p/(RT)) and its dry-air specialization R = 287 m²/(s² K) at ordinary temperatures and pressures; both expressions match the Lean record. Option C is correctly rejected because T is absolute temperature, and option D is correctly rejected because the ideal-gas density depends on pressure. The Lean side conditions R>0, T>0, and R*T≠0 are not spelled out in the public stem, but they are implicit in the stated physical regime (ordinary atmospheric temperatures and pressures, absolute temperature) and cannot change the truth of any option, so they are non-material.

### c24::qb2::base1 — pass_with_gaps (qa, 3.3) — coverage: full

- used verified equations: 3.8, 3.9
- semantic gap **semantic_unverified_derivation**: When q→0 the factor 1+0.608q tends to 1 and the moist relation reduces to the dry-air form ρ=p/(RT). (3.8; changes_requested)
- suggested fix: Optionally add to the stem that R>0, T>0, and m_d+m_v>0 (with q≥0) so the denominators are explicitly nonzero.
- audit reason: The item uses verified equations 3.8 and 3.9, and both its displayed expressions (ρ = p/[RT(1+0.608q)] and q = m_v/(m_d+m_v)) match the kernel-verified raw LaTeX exactly. The stem states the ideal-gas/absolute-temperature setting and the mass-ratio definition of q, so the physical preconditions are implicit in the standard way and no keyed claim is false in an allowed state. The only unstated items are routine positivity/nonzero-denominator conditions that cannot change the answer to this definitional question, and the q→0 reduction is a direct algebraic limit of 3.8 rather than an overclaim. No material defect found; the semantic-review caveats on 3.8/3.9 are recorded as gaps, not failures.

### qb2::base1::tf — pass_with_gaps (trueFalse, 3.3) — coverage: full

- used verified equations: 3.7, 3.8
- semantic gap **semantic_unverified_derivation**: As q -> 0, rho = p/[RT(1+0.608q)] -> p/(RT), the dry-air ideal-gas relation. (3.8, 3.7; changes_requested)
- audit reason: The item uses verified equations (3.8) and (3.7), and both expressions match the Lean raw_latex exactly. The T/F statement is the elementary algebraic limit q->0 of the moist relation, which is correct and does not overclaim a Lean-proved derivation. Missing positivity/domain side conditions (R>0, T>0, q>=0, denominator nonzero) are not material here because the claim is a formal algebraic limit of the displayed expressions and the item explicitly frames moist air as an ideal gas; no keyed option or truth value changes in any allowed state.

### qb2::base1::mc — pass_with_gaps (multiChoice, 3.3) — coverage: full

- used verified equations: 3.8, 3.9
- semantic gap **semantic_unverified_derivation**: The factor 1+0.608q is dimensionless and tends to 1 as q→0, so the moist relation reduces to ρ=p/(RT). (3.8, 3.7; changes_requested)
- audit reason: The item uses verified equations 3.8 and 3.9. Option A matches the verified moist-air density relation exactly, option C matches the verified specific-humidity definition exactly, and option D's q→0 limit is an immediate consequence of 3.8 reducing to 3.7. Option B is correctly identified as false because it divides by dry-air mass alone. The missing explicit positivity/nonzero-denominator conditions are standard physical-domain caveats that do not affect the truth of any keyed option in this conceptual multiple-choice item.

### c24::qb2::base2 — pass_with_gaps (qa, 3.3) — coverage: full

- used verified equations: 3.8, 3.9
- semantic gap **semantic_unverified_derivation**: Adding the moist-air equation of state supplies a relation for density but introduces new variables T and q, so the governing system remains unclosed and additional equations are needed. (3.8, 3.9; changes_requested)
- audit reason: The item is a qualitative closure question that uses the verified moist-air equation of state (3.8) and the specific-humidity definition (3.9); the displayed formula matches the verified raw LaTeX exactly. The closure claim (adding the EOS introduces T and q, so the system remains unclosed) is a textbook-level variable-counting statement, not a Lean-proved derivation, and the Lean records are definitional only with semantic review changes_requested, so kernel_verified_derivation is false. No material precondition is needed for this qualitative claim, and no expression, key, or overclaim defect is present.

### qb2::base2::trap — pass_with_gaps (counterexample, 3.3) — coverage: full

- used verified equations: 3.8, 3.9
- semantic gap **semantic_unverified_derivation**: Adding the moist-air equation of state does not complete the governing equations, because it introduces the new unknowns T and q (or T and S for seawater), so additional equations are still required. (3.8, 3.9; changes_requested)
- audit reason: The item is a qualitative true/false trap about closure of the governing equations. Its only mathematical content is the moist-air equation of state (3.8), which matches the kernel-verified raw_latex exactly, and the specific-humidity variable q from (3.9). The keyed answer (statement is incorrect) follows from the elementary counting argument that adding one equation while introducing two new unknowns T and q cannot close the system; this is supported by the source discussion and is not contradicted by any verified Lean statement. The Lean-required domain/denominator hypotheses for (3.8)/(3.9) are not stated publicly, but they are immaterial here because the item never evaluates the fraction at a degenerate state and the closure claim holds for all physically admissible states. No overclaim of a Lean-proved derivation is made.

### qb2::base2::tf — pass_with_gaps (trueFalse, 3.3) — coverage: full

- used verified equations: 3.8, 3.9
- semantic gap **semantic_unverified_derivation**: Adding the moist-air equation of state rho = p/[RT(1+0.608q)] introduces the new variables T and q, so the governing equations remain incomplete and additional equations are required. (3.8; changes_requested)
- audit reason: The item uses the verified moist-air equation of state (3.8), whose expression matches the Lean raw LaTeX exactly, and treats q as the specific-humidity variable of (3.9). The true/false claim is a simple variable-counting argument: adding one equation while introducing two new unknowns (T and q) leaves the system unclosed, which is correct and does not depend on the domain/denominator caveats attached to (3.8) or (3.9). The Lean record for (3.8) is definitional with semantic review changes_requested, so no kernel-verified derivation is claimed; this is a coverage/evidence gap, not a material defect. No wrong expression, missing material precondition, or key contradiction was found.

### qb2::base2::sc — pass_with_gaps (singleChoice, 3.3) — coverage: full

- used verified equations: 3.8, 3.9
- semantic gap **semantic_unverified_derivation**: Adding the moist-air equation of state rho = p/[RT(1+0.608q)] to the governing equations does not close the system because it introduces T and q as new unknowns, so additional equations are required. (3.8, 3.9; changes_requested)
- audit reason: The item uses the verified moist-air equation of state (3.8) and the specific-humidity definition (3.9). The expression in the stem matches (3.8) exactly. The keyed option C is correct: the equation of state introduces T and q as new unknowns, so the system remains unclosed and additional equations are needed. The Lean-required hypotheses for (3.8) and (3.9) are physical range/denominator conditions that are not applicable to this qualitative closure-counting question, so their omission from the public stem is not material. No overclaim or key ambiguity is present.

### qb2::base2::mc — pass_with_gaps (multiChoice, 3.3) — coverage: full

- used verified equations: 3.8
- semantic gap **semantic_unverified_derivation**: Adding the moist-air equation of state introduces T and q as new variables and does not by itself close the governing equations; additional equations are still needed. (3.8; changes_requested)
- audit reason: The item uses the verified moist-air equation of state (3.8), and its displayed expression matches the kernel-verified raw LaTeX exactly. The keyed options A, B, and D are correct qualitative consequences: the formula contains T and q as new variables, and adding one equation while introducing new unknowns does not close the system. Option C is correctly marked false. The missing physical-domain conditions (R>0, T>0, q>=0) are not material because the item makes no quantitative or sign-dependent claim that could fail in an allowed state; the closure-counting argument is independent of those ranges.

### c25::qb1::base — pass_with_gaps (qa, 3.4) — coverage: full

- used verified equations: 3.10, 011
- semantic gap **semantic_unverified_derivation**: Under the assumption that heat enters only by thermal diffusion, Fourier's law gives Q = (k_T/ρ)∇²T. (3.10; passed)
- audit reason: The item's core mathematical content — the per-unit-mass first law de/dt = Q − W (equation 3.10) and the caloric relation e = C_v T (equation 011) — matches the kernel-verified Lean records exactly, with the material derivative and per-unit-mass/per-unit-time framing stated in the public stem. The Fourier-law diffusive term Q = (k_T/ρ)∇²T is not kernel-verified in the supplied records, but it is a standard constitutive relation explicitly premised in the item's assumptions and does not contradict any verified statement. No material wrong expression, missing precondition, key ambiguity, or overclaim was found.

### c25::qb1::trap — pass_with_gaps (counterexample, 3.4) — coverage: full

- used verified equations: 3.10, 3.11
- audit gap **public_evidence_invalid**: 3.11 hk_edbdf881cfa5 A nonzero-density condition such as rho ≠ 0, or physically 0 < rho, is needed to keep the source divisions well-defined.
- semantic gap **semantic_unverified_derivation**: From Fourier's law the diffusive heat-gain rate per unit mass is Q = (k_T/ρ)∇²T, so Q is proportional to k_T and ∇²T but inversely proportional to ρ. (3.10, 3.11; changes_requested)
- audit reason: The item uses verified equations (3.10) and (3.11). Its expression Q = (k_T/ρ)∇²T matches the verified diffusive term exactly, and the public assumptions state ρ > 0, covering the only relevant denominator condition. The trap claim that Q is proportional to ρ is correctly identified as false, and the reference answer correctly states inverse proportionality to ρ. No material defect remains.

### c25::qb1::sc — pass_with_gaps (singleChoice, 3.4) — coverage: full

- used verified equations: 3.10, 3.11
- audit gap **public_evidence_invalid**: 3.11 hk_edbdf881cfa5 A nonzero-density condition such as rho ≠ 0, or physically 0 < rho, is needed to keep the source divisions well-defined.
- audit reason: The item's energy budget matches verified equation (3.10), and the keyed option B, Q = (k_T/ρ)∇²T, matches the diffusive heat term in verified equation (3.11). The public stem states ρ > 0 and k_T, so the quotient is well-defined; the remaining source-unclear hypotheses for (3.11) concern field-level smoothness and the specific-volume identity, neither of which the item relies on. The distractors are correctly classified as false by the rationale, and no overclaim or key ambiguity is present.

### c25::qb1::mc — pass_with_gaps (multiChoice, 3.4) — coverage: full

- used verified equations: 011, 3.10, 3.11
- semantic gap **semantic_unverified_derivation**: Fourier's law with thermal conductivity k_T and density ρ gives the diffusive heat-gain rate Q = (k_T/ρ)∇²T, so Q is inversely proportional to ρ. (3.11; changes_requested)
- suggested fix: Optionally state explicitly in the stem that ρ > 0 (and that T is the absolute temperature) to align fully with the Lean side conditions for (3.11).
- audit reason: The item uses verified equations 011 (e = C_v T), 3.10 (de/dt = Q − W), and 3.11 (whose diffusive term is (k_T/ρ)∇²T). All keyed options A, B, D match the verified expressions, and the rationale correctly classifies C as false because ρ appears in the denominator. The only Lean-required caveats for 3.11 (explicit ρ≠0, smoothness) are not material here: the item asks only for the algebraic form of Q, and 'density ρ' of a fluid parcel already implies ρ>0. No overclaim or key ambiguity was found.

### c25::qb2::base1 — fail (qa, 3.4) — coverage: full

- used verified equations: 011, 3.10, 3.11
- **material/missing_premise**: The public stem does not state ρ ≠ 0 (or 0 < ρ), although the formula contains divisions by ρ and ρ² and the Lean semantic review for equation 3.11 explicitly requires a nonzero-density condition. Writing 𝔳 = 1/ρ does not itself state that ρ is nonzero. → fix: Add an explicit public assumption such as “with ρ > 0 (in particular ρ ≠ 0)” to the question stem.
- **material/missing_premise**: The public stem does not state smoothness/domain assumptions for the time derivative and Laplacian, although the item presents a field-level PDE and the Lean semantic review for 3.11 lists this as a required condition. → fix: Add a public assumption that T and ρ are sufficiently smooth fields on the relevant space-time domain so that dT/dt, dρ/dt, and ∇²T are defined.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.11): A nonzero-density condition such as rho ≠ 0, or physically 0 < rho, is needed to keep the source divisions well-defined. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.11): If the equation is intended at the field level rather than as an instantaneous scalar predicate, smoothness and domain assumptions are needed for the time derivative and Laplacian. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- audit gap **public_evidence_invalid**: 3.11 hk_65e4fc850ac7 If the second expression is meant to follow from the first through specific volume, the relation d𝔳/dt = -rho^(-2) * dρ/dt must be supplied.
- semantic gap **semantic_unverified_derivation**: Substituting W = p d𝔳/dt and Q = (k_T/ρ)∇²T into C_v dT/dt = Q − W yields C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²) dρ/dt. (011, 3.10, 3.11; changes_requested)
- suggested fix: State explicitly in the public stem that ρ > 0 (hence ρ ≠ 0) and that T and ρ are sufficiently smooth fields on the relevant domain so that dT/dt, dρ/dt, and ∇²T are defined; retain the stated relation d𝔳/dt = −(1/ρ²)dρ/dt.
- audit reason: The item uses verified equations 011, 3.10, and 3.11, and its expressions match the verified formulas, including the sign and p/ρ² factor in the final temperature equation. However, the public stem omits the nonzero-density condition required for the divisions by ρ and ρ², and omits the smoothness/domain assumptions needed for the field-level time derivative and Laplacian; both are listed as required by the Lean semantic review of 3.11 and are material under the strict public-contract policy. The derivation is algebraically correct and source-supported, but Lean's 3.11 review is changes_requested and the specific-volume derivative relation is not formalized, so the derivation is not kernel-verified.

### qb2::base1::trap — pass_with_gaps (counterexample, 3.4) — coverage: full

- used verified equations: 3.10, 3.11, 011
- semantic gap **semantic_unverified_derivation**: Substituting W = p d𝔳/dt with d𝔳/dt = −(1/ρ²) dρ/dt into C_v dT/dt = Q − W gives C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²) dρ/dt (plus sign), so the stated minus sign is wrong. (3.10, 3.11, 011; changes_requested)
- suggested fix: Optionally add 'with ρ ≠ 0' to the public stem for full alignment with the Lean side conditions on 3.11.
- audit reason: The item is a counterexample/trap item whose stated equation carries the wrong sign, and its reference answer correctly derives the plus sign from verified 3.10 (de/dt = Q − W), 011 (e = C_v T) and the verified 3.11 raw_latex, which displays C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²) dρ/dt. The item's own expression check therefore matches the verified formula only in the corrected form, which is exactly what the key asserts. The only Lean-required hypothesis not in the public stem is ρ ≠ 0, which is immaterial here because the item is a sign/algebra check and the reference answer's conclusion is unaffected. The derivation is not kernel-verified as a derivation (3.11 semantic review is changes_requested), but the item does not overclaim Lean proof, so this is a gap rather than a defect.

### qb2::base1::tf — pass_with_gaps (trueFalse, 3.4) — coverage: full

- used verified equations: 3.10, 3.11, 011
- **minor/missing_premise**: The statement does not explicitly state ρ ≠ 0 (or 0 < ρ), though it writes 1/ρ and p/ρ². In the physical context ρ > 0 is implicit and the item's own 𝔳 = 1/ρ supplies the needed relation; no keyed claim changes truth under any physically allowed state. → fix: Optionally add 'with ρ > 0' to the statement.
- semantic gap **semantic_unverified_derivation**: W = p d𝔳/dt, and with d𝔳/dt = −(1/ρ²)dρ/dt, substituting into C_v dT/dt = Q − W with Q = (k_T/ρ)∇²T gives C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²)dρ/dt. (011, 3.10, 3.11; changes_requested)
- suggested fix: Optionally state 'with ρ > 0' explicitly in the statement to satisfy the strict public-contract policy for the divisions by ρ and ρ².
- audit reason: The item's statement is exactly the second line of verified equation 3.11, obtained by substituting e = C_v T (verified 011) into de/dt = Q − W (verified 3.10) and using W = p d𝔳/dt with 𝔳 = 1/ρ, so d𝔳/dt = −(1/ρ²)dρ/dt. All expressions match the kernel-verified formulas with correct signs and factors. The only gap is the implicit ρ ≠ 0 condition, which is physically standard and does not affect the truth of the keyed 'true' answer; the Lean semantic review of 3.11 is changes_requested, so the derivation is not kernel-proved, but the item does not overclaim Lean verification.

### qb2::base1::sc — pass_with_gaps (singleChoice, 3.4) — coverage: full

- used verified equations: 011, 3.10, 3.11
- semantic gap **semantic_unverified_derivation**: With 𝔳 = 1/ρ, d𝔳/dt = −(1/ρ²) dρ/dt, so W = p d𝔳/dt = −(p/ρ²) dρ/dt and Q − W = (k_T/ρ)∇²T + (p/ρ²) dρ/dt, giving option B. (011, 3.10, 3.11; changes_requested)
- audit reason: The item uses verified equations 011 (e = C_v T), 3.10 (de/dt = Q − W), and 3.11 (C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²)dρ/dt). The keyed option B matches the verified second line of (3.11) exactly, and the rationale correctly derives the sign and 1/ρ² factor from 𝔳 = 1/ρ, correctly classifying A (wrong sign) and C, D (missing 1/ρ²) as false. The only Lean caveat is the nonzero-density/field-smoothness side condition, which is not material for this instantaneous algebraic sign question since the stem already writes 𝔳 = 1/ρ and treats ρ as a physical density.

### qb2::base1::mc — pass_with_gaps (multiChoice, 3.4) — coverage: full

- used verified equations: 3.10, 3.11, 011
- semantic gap **semantic_unverified_derivation**: Substituting W = p d𝔳/dt into C_v dT/dt = Q − W gives C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²) dρ/dt (option C). (3.10, 3.11, 011; changes_requested)
- audit reason: The item uses verified equations 3.10, 3.11 and 011. Option A (W = p d𝔳/dt) and option C (C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²)dρ/dt) match the verified expressions exactly, and the rationale correctly rejects B (sign error) and D (dimensions). The only Lean-required caveat is ρ≠0, which is implicit in the physical density context and does not change the truth of any option; the derivation is source-supported though not kernel-verified as a derivation, which is a gap rather than a defect.

### c25::qb2::base2 — fail (qa, 3.4) — coverage: full

- used verified equations: 3.11, 3.12, 3.13, 3.14, 3.15
- **material/missing_premise**: The public stem does not state the physical domain and denominator conditions required by the used equations: ρ ≠ 0 (or ρ > 0), T > 0, ρ₀ > 0, R > 0, C_v > 0, and the differentiability/material-derivative interpretation needed for the field-level derivation. → fix: Add explicit public assumptions such as ρ > 0, T > 0, ρ₀ > 0, R > 0, C_v > 0, and that the fields are sufficiently smooth with d/dt denoting the material derivative and ∇² the Laplacian.
- **material/missing_premise**: The derivation from Eq. (3.11) to Eq. (3.12) uses the continuity relation dρ/dt = −ρ∇·u, but the public stem does not state the continuity equation or the velocity-divergence relation explicitly. → fix: State the continuity equation dρ/dt = −ρ(∂u/∂x + ∂v/∂y + ∂w/∂z) in the public stem before asking for the elimination.
- **material/missing_premise**: The potential-temperature derivation relies on the thermodynamic relation p = ρ R T (or the equivalent relation used to replace RT/ρ by p/ρ²) and on the heat-transfer premise Q = (k_T/ρ)∇²T; these are not stated in the public stem. → fix: State the equation of state p = ρRT and the heat-transfer assumption Q = (k_T/ρ)∇²T in the public stem.
- **minor/overclaim_derivation**: The item presents the potential-temperature cancellation and adiabatic conservation as established consequences, while the corresponding Lean records are definitional and semantically blocked/changes_requested rather than kernel-verified derivations. → fix: Keep the derivation as a textbook derivation, but do not claim kernel verification; optionally add the required hypotheses and note that the Lean records are definitional.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.11): A nonzero-density condition such as rho ≠ 0, or physically 0 < rho, is needed to keep the source divisions well-defined. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.11): If the equation is intended at the field level rather than as an instantaneous scalar predicate, smoothness and domain assumptions are needed for the time derivative and Laplacian. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.11): If the second expression is meant to follow from the first through specific volume, the relation d𝔳/dt = -rho^(-2) * dρ/dt must be supplied. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.13): No additional hypotheses are explicit in Lean; the deficiency is omission of source domain conditions such as T > 0, rho > 0, rho0 > 0, R > 0, and Cv > 0. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.13): The proof relies on Mathlib's totalized real division and Real.rpow conventions outside the physically meaningful domain, and on the unshown definition of gfd03_eq13. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.14): A space-time domain with differentiable scalar fields and with `dtheta/dt`, `dT/dt`, `drho/dt`, and `lapT` denoting the corresponding material derivatives and Laplacian. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.14): Physical domain restrictions such as positivity/nonzeroness of density and absolute temperature and nonzero or positive `Cv`, so that the quotients and powered expression are meaningful in the intended domain. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.14): The model/thermodynamic relations used to move between the first and second lines, and the heat-transfer premise used to obtain the third line. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.14): A clear separation between defining the predicate `gfd03_eq14` and asserting that Eq. (3.14) holds under the required physical hypotheses. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.15): `dthetadt` is treated as an unconstrained real scalar. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.15): The statement relies on an unshown reducible definition of `gfd03_eq15`; its displayed behavior is inferred from the `rfl` proof. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Using continuity dρ/dt = −ρ∇·u in Eq. (3.11) yields Eq. (3.12). (3.11, 3.12; changes_requested)
- semantic gap **semantic_unverified_derivation**: For air, differentiating θ = T(ρ₀/ρ)^{R/C_v} and substituting the temperature equation cancels the density-derivative/divergence term, yielding ρ C_v dθ/dt = k_T(θ/T)∇²T. (3.11, 3.13, 3.14; blocked)
- semantic gap **semantic_unverified_derivation**: When k_T is negligible, dθ/dt = 0. (3.14, 3.15; blocked)
- suggested fix: Add to the public stem: assume ρ > 0, T > 0, ρ₀ > 0, R > 0, C_v > 0, sufficiently smooth fields with d/dt the material derivative and ∇² the Laplacian; state the continuity equation dρ/dt = −ρ∇·u; state p = ρRT and Q = (k_T/ρ)∇²T; and state that k_T = 0 or negligible for the final dθ/dt = 0 conclusion.
- audit reason: The item uses verified Eqs. (3.11)–(3.15), and all displayed expressions match the Lean raw formulas. However, the public stem omits material domain and denominator conditions (ρ > 0, T > 0, ρ₀ > 0, R > 0, C_v > 0, smoothness/material-derivative interpretation), the continuity relation used to obtain Eq. (3.12), and the thermodynamic/heat-transfer premises used in the potential-temperature derivation. Under the strict public-contract policy these missing preconditions are material, so the item fails as written.

### qb2::base2::trap — pass_with_gaps (counterexample, 3.4) — coverage: full

- used verified equations: 3.12, 3.13, 3.14, 3.15
- semantic gap **semantic_unverified_derivation**: Taking the material derivative of θ = T(ρ₀/ρ)^{R/C_v} and using the temperature equation eliminates the divergence term, yielding ρ C_v dθ/dt = k_T(θ/T)∇²T. (3.13, 3.14, 3.12; blocked)
- semantic gap **semantic_unverified_derivation**: When k_T is negligible, dθ/dt = 0, but T is not conserved because ρ C_v dT/dt + p∇·u = 0 leaves dT/dt = -(p/(ρ C_v))∇·u generally nonzero. (3.15, 3.12; changes_requested)
- audit reason: The item uses verified equations (3.12), (3.13), (3.14), and (3.15), and all displayed expressions match the Lean raw_latex. The key claim is correct: the potential-temperature transformation eliminates the divergence term, so dθ/dt = 0 when k_T is negligible, while T still obeys ρ C_v dT/dt + p∇·u = 0 and is generally not conserved. The missing domain/smoothness hypotheses are not material here because the item is a qualitative counterexample about the final claim, not a quantitative derivation whose truth depends on those restrictions. The derivation is not kernel-verified as a derivation because (3.14) and (3.15) have semantic review caveats, but the item does not overclaim Lean proof; this is a pass_with_gaps evidence note rather than a material defect.

### qb2::base2::tf — fail (trueFalse, 3.4) — coverage: full

- used verified equations: 3.12, 3.13, 3.14, 3.15
- **material/missing_premise**: The public statement does not state the physical domain restrictions required by the potential-temperature definition and the potential-temperature equation: T > 0, ρ > 0, ρ₀ > 0, R > 0, and C_v > 0 (or at least the relevant nonzero/positivity conditions). → fix: Add the domain restrictions explicitly to the public statement, e.g. 'for T > 0, ρ > 0, ρ₀ > 0, R > 0, and C_v > 0'.
- **material/missing_premise**: The public statement does not state the differentiability/smoothness assumptions needed for the material derivatives and Laplacian in the temperature and potential-temperature equations. → fix: State that the fields are sufficiently smooth/differentiable on the space-time domain so that d/dt and ∇² are defined.
- **material/missing_premise**: The public statement does not state the thermodynamic relation p = ρRT or the heat-transfer premise used to obtain the potential-temperature equation from the temperature equation. → fix: Add the ideal-gas/thermodynamic relation p = ρRT and the heat-transfer premise (or explicitly state that the displayed potential-temperature equation is assumed) in the public statement.
- **material/missing_premise**: The public statement does not state ρ ≠ 0 (or ρ > 0) needed for the divergence-form temperature equation and the divisions in the potential-temperature expressions. → fix: Add ρ > 0 (or ρ ≠ 0) explicitly to the public statement.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.13): No additional hypotheses are explicit in Lean; the deficiency is omission of source domain conditions such as T > 0, rho > 0, rho0 > 0, R > 0, and Cv > 0. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.13): The proof relies on Mathlib's totalized real division and Real.rpow conventions outside the physically meaningful domain, and on the unshown definition of gfd03_eq13. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.14): A space-time domain with differentiable scalar fields and with `dtheta/dt`, `dT/dt`, `drho/dt`, and `lapT` denoting the corresponding material derivatives and Laplacian. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.14): Physical domain restrictions such as positivity/nonzeroness of density and absolute temperature and nonzero or positive `Cv`, so that the quotients and powered expression are meaningful in the intended domain. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.14): The model/thermodynamic relations used to move between the first and second lines, and the heat-transfer premise used to obtain the third line. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.14): A clear separation between defining the predicate `gfd03_eq14` and asserting that Eq. (3.14) holds under the required physical hypotheses. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.15): `dthetadt` is treated as an unconstrained real scalar. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.15): The statement relies on an unshown reducible definition of `gfd03_eq15`; its displayed behavior is inferred from the `rfl` proof. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Taking the material derivative of θ and using the temperature equation cancels the density-derivative (divergence) term, leaving ρ C_v dθ/dt = k_T(θ/T)∇²T. (3.12, 3.13, 3.14; blocked)
- semantic gap **semantic_unverified_derivation**: When k_T is negligible, dθ/dt = 0, while T still obeys ρ C_v dT/dt + p∇·u = k_T∇²T and changes through the divergence term. (3.12, 3.14, 3.15; blocked)
- suggested fix: Revise the public statement to include: 'Assume T > 0, ρ > 0, ρ₀ > 0, R > 0, C_v > 0, sufficiently smooth fields on the space-time domain, the thermodynamic relation p = ρRT, and the heat-transfer premise used in the temperature equation.' Then retain the true/false claim about the cancellation of the divergence term and the adiabatic limit.
- audit reason: The item uses verified equations (3.12), (3.13), (3.14), and (3.15), and the displayed expressions match the kernel-verified formulas. However, the public statement omits material domain and model preconditions required by the semantic reviews: positivity/nonzero conditions on T, ρ, ρ₀, R, and C_v; differentiability/smoothness for the material derivatives and Laplacian; the thermodynamic relation p = ρRT; and the heat-transfer premise. Under the strict public-contract policy these omissions are material, so the item fails as written.

### qb2::base2::sc — pass_with_gaps (singleChoice, 3.4) — coverage: full

- used verified equations: 3.12, 3.13, 3.14
- semantic gap **semantic_unverified_derivation**: Taking the material derivative of θ and using the temperature equation cancels the density-derivative term, leaving ρ C_v dθ/dt = k_T(θ/T)∇²T. (3.12, 3.13, 3.14; blocked)
- suggested fix: Optionally state in the stem that ρ, T, C_v are nonzero/positive and that fields are smooth, and note that the derivation uses p = ρRT.
- audit reason: The item uses verified equations 3.12, 3.13 and 3.14; the keyed option B is exactly the third line of 3.14, and the distractors are correctly classified (A retains p∇·u, C omits θ/T, D has the wrong sign). The derivation is source-supported but not kernel-verified as a derivation (3.14 semantic review is blocked), which is a gap rather than a material defect. Missing domain/smoothness hypotheses (ρ≠0, T≠0, C_v≠0, differentiability) are not stated publicly, but they do not change the truth or uniqueness of the keyed option in the intended physical regime, so they are recorded as non-material.

### qb2::base2::mc — pass_with_gaps (multiChoice, 3.4) — coverage: full

- used verified equations: 3.12, 3.13, 3.14, 3.15
- semantic gap **semantic_unverified_derivation**: The potential-temperature transformation eliminates the divergence term and gives ρ C_v dθ/dt = k_T(θ/T)∇²T. (3.12, 3.13, 3.14; blocked)
- semantic gap **semantic_unverified_derivation**: When k_T is negligible, dθ/dt = 0, so θ is conserved along fluid parcels. (3.14, 3.15; blocked)
- semantic gap **semantic_unverified_derivation**: When k_T is negligible, the actual temperature T is not conserved because of the divergence term. (3.12; passed)
- semantic gap **semantic_unverified_derivation**: For nearly incompressible water, the divergence term in the temperature equation may be neglected. (3.12; passed)
- audit reason: The item uses the verified divergence-form temperature equation (3.12), the potential-temperature definition (3.13), the transformed equation (3.14), and the adiabatic result (3.15). The keyed options A, B, and D are consistent with those verified expressions, while C is correctly rejected because T still obeys the divergence term. The Lean records for (3.14) and (3.15) are definitional and semantically flagged, so the derivation is not kernel-proved, but the item does not overclaim a Lean proof and no material expression or key defect is present.

### c26::qb1::base1 — pass_with_gaps (qa, 3.5) — coverage: full

- used verified equations: 3.16, 3.6
- audit gap **required_hypothesis_unchecked**: 3.6 hk_be7dbefc1cdd Universal quantification over all real values of the eight quantities.
- audit gap **required_hypothesis_unchecked**: 3.6 hk_5237d3351721 Exact algebraic equality rather than an approximate or conditional model relation.
- audit gap **required_hypothesis_unchecked**: 3.6 hk_db7b2a5326dd Reliance on the unshown but definitionally reducible predicate `gfd03_eq6`, as evidenced by the `rfl` proof.
- audit gap **required_hypothesis_unchecked**: 3.6 hk_7b5bd5c18179 No encoding of pressure, validity region, dimensions, or an approximation error.
- semantic gap **semantic_unverified_derivation**: A seawater parcel conserves its salt content except for redistribution by diffusion, with κ_S playing a role analogous to the heat diffusivity k_T. (3.16; changes_requested)
- audit reason: The item identifies salinity S as the remaining variable and states dS/dt = κ_S ∇²S, which matches the kernel-verified raw_latex of equation (3.16) exactly. The interpretive sentence (salt conserved except for diffusive redistribution, κ_S analogous to k_T) is a qualitative textbook gloss that does not assert a stronger mathematical claim than the verified definitional record. The three source_unclear_hypotheses for (3.16) are Lean proof-structure/encoding caveats (real-valuedness, scalar lapS parameter, no field encoding) that cannot change the answer, so they are marked applicable:false and non-material. No material missing precondition, wrong expression, or overclaim was found; the semantic review status changes_requested is noted but does not make the item defective as written.

### qb1::base2::tf — pass_with_gaps (trueFalse, 3.5) — coverage: full

- used verified equations: 3.17
- semantic gap **semantic_unverified_derivation**: The equation dq/dt = κ_q ∇²q describes specific humidity being redistributed by contact with neighboring parcels of different moisture content. (3.17; passed)
- audit reason: The item uses verified equation (3.17), and its displayed expression dq/dt = κ_q ∇²q matches the kernel-verified formula exactly. The statement's identification of q as specific humidity and κ_q as the moisture diffusion coefficient is consistent with the item's assumptions and the verified record. The physical interpretation in the rationale is source-supported rather than Lean-proved, but it does not overclaim a derivation. No material missing precondition or key contradiction is present.

### qb1::base2::mc — pass_with_gaps (multiChoice, 3.5) — coverage: full

- used verified equations: 3.17
- semantic gap **semantic_unverified_derivation**: A is correct because the equation describes diffusive redistribution of specific humidity by contact with neighboring parcels of different moisture content. (3.17; passed)
- semantic gap **semantic_unverified_derivation**: B is correct because κ_q is described as the analogue of κ_T and κ_S. (3.17; passed)
- semantic gap **semantic_unverified_derivation**: C is false because evaporation and condensation make the moisture budget complicated and are left for more advanced meteorology texts. (3.17; passed)
- semantic gap **semantic_unverified_derivation**: D is false because the equation describes evolution by diffusion and does not require uniform humidity. (3.17; passed)
- audit reason: The item uses the kernel-verified moisture diffusion equation (3.17), and the stem's expression dq/dt = κ_q ∇²q matches the verified raw_latex and Lean declaration exactly. The keyed options A and B are consistent with the equation and its stated interpretation, while C and D are correctly classified as false. No material missing precondition, wrong expression, key ambiguity, or overclaim was found.

### c26::qb2::base1 — pass_with_gaps (qa, 3.5) — coverage: full

- used verified equations: 3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.17
- audit gap **public_evidence_invalid**: 3.1 hk_28f57a9c1f89 质量守恒作为第一性原理直接采用 (mass conservation adopted directly as a first principle, §3.1)
- audit gap **public_evidence_invalid**: 3.7 hk_907bb1e15101 Keep explicit that dry-air ideal-gas behavior is an approximation valid only in the stated physical regime, not an exact universal relation.
- semantic gap **semantic_unverified_derivation**: Because there are seven variables and seven equations, the set is closed. (3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.17; changes_requested)
- suggested fix: Optionally add to the public stem that the ideal-gas relation is used in its physical regime (R>0, T>0, p>0, ρ>0) and that the seven equations are taken as independent, to align fully with the semantic-review caveats on (3.1) and (3.7).
- audit reason: The item is a qualitative counting/closure question that cites exactly the seven kernel-verified equations (3.1, 3.2–3.4, 3.7, 3.12, 3.17), and the cited numbers match the verified Lean records. The closure claim is a standard seven-variable/seven-equation counting statement supported by the source, not a Lean-proved derivation, so it is a pass_with_gaps rather than a fail. The semantic-review caveats on (3.1) and (3.7) concern physical domain restrictions (R>0, T>0, R*T≠0) that do not change the truth of the counting/closure answer, so they are non-material here. No wrong expression, key contradiction, or overclaim is present.

### qb2::base1::trap — pass_with_gaps (counterexample, 3.5) — coverage: full

- used verified equations: 3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.16, 3.17
- semantic gap **semantic_unverified_derivation**: For air the seven variables (u,v,w,p,ρ,T,q) are closed by continuity, three momentum equations, energy, equation of state, and the humidity equation (3.17), not the salt equation (3.16). (3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.16, 3.17; changes_requested)
- audit reason: The item is a counterexample trap whose key claim is that air's seventh variable q is governed by the humidity equation (3.17), not the salt equation (3.16). The kernel-verified records confirm (3.16) is dS/dt = κ_S∇²S (salinity) and (3.17) is dq/dt = κ_q∇²q (moisture), and the other named equations (3.1, 3.2–3.4, 3.7, 3.12) are all verified. No altered expressions are asserted, and the Lean-required caveats for (3.7) and (3.16) are inapplicable because the item only names those equations rather than evaluating or deriving from them. The closure claim is a qualitative equation-counting statement supported by the source and verified equation identities; it is not claimed to be a kernel-verified derivation, and no material defect was found.

### qb2::base1::tf — pass_with_gaps (trueFalse, 3.5) — coverage: full

- used verified equations: 3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.17
- semantic gap **semantic_unverified_derivation**: The seven variables (u,v,w,p,ρ,T,q) are governed by seven equations: continuity (3.1), three momentum equations (3.2)–(3.4), equation of state (3.7), energy equation (3.12), and humidity equation (3.17). (3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.17; changes_requested)
- audit reason: The item is a true/false closure-counting statement that cites exactly the seven verified equations (3.1), (3.2)–(3.4), (3.7), (3.12), and (3.17), all of which are kernel-verified definitional records. The expressions match the Lean records, and the key (true) is consistent with the seven-variable/seven-equation closure. The semantic-review caveats on (3.1) and (3.7) concern physical domain/approximation conditions that do not affect the truth of this counting statement, so no material defect is present.

### qb2::base1::sc — pass_with_gaps (singleChoice, 3.5) — coverage: full

- used verified equations: 3.17, 3.16, 3.6
- semantic gap **semantic_unverified_derivation**: The seventh air variable is specific humidity q, governed by the humidity equation (3.17); (3.16) is the salt equation, (3.6) is the seawater state equation, and there are only three momentum equations. (3.17, 3.16, 3.6; changes_requested)
- audit reason: The item is a qualitative closure-counting question whose keyed answer B (humidity equation 3.17) is consistent with the kernel-verified Lean records: (3.17) is the moisture diffusion equation, (3.16) is the salinity equation, and (3.6) is the salinity-dependent seawater equation of state, so the rationale's classification of every option is correct. No formula is evaluated, so the semantic-review caveats on (3.16) and (3.6) (scalar-parameter Laplacian, universal quantification, exactness) are not relied upon and are not material. The only gap is that the closure-counting derivation is source-supported but not kernel-verified, which is a coverage gap rather than a defect.

### qb2::base1::mc — pass_with_gaps (multiChoice, 3.5) — coverage: full

- used verified equations: 3.17, 3.12, 3.7, 3.16
- semantic gap **semantic_unverified_derivation**: For air the seven variables include q, T, and ρ, governed respectively by (3.17), (3.12), and (3.7); salinity S and (3.16) belong to seawater, not air. (3.17, 3.12, 3.7; changes_requested)
- suggested fix: Optionally add to the stem that the ideal-gas equation of state (3.7) is used in its standard physical regime (R>0, T>0, R*T≠0) to align with the Lean semantic-review caveats; otherwise no change required.
- audit reason: The item is a qualitative multi-choice question whose keyed options A, C, D name q/(3.17), T/(3.12), and ρ/(3.7), all of which are kernel-verified definitional records matching the option text; the distractor B (salinity, 3.16) is correctly excluded for air. The Lean-required caveats for (3.7) (R>0, T>0, R*T≠0, ideal-gas approximation) are not stated in the public stem, but the item asserts no formula evaluation or derivation that depends on them, so they are non-material here. The (3.7) semantic review is changes_requested, so no kernel-verified derivation is claimed; this is a tracked evidence gap rather than a defect. No wrong expression, key contradiction, or overclaim was found.

### c26::qb2::base2 — pass_with_gaps (qa, 3.5) — coverage: full

- used verified equations: 3.6, 3.16
- semantic gap **semantic_unverified_derivation**: Because there are seven variables and seven equations, the set is closed. (3.6, 3.16; changes_requested)
- audit reason: The item is a qualitative closure question that cites the verified equations of state (3.6) and salt budget (3.16) by number; the reference answer's seven variables (u,v,w,p,ρ,T,S) and seven equations (continuity, three momentum, energy, EOS, salt) match the verified Lean statements, and no expression is misstated. The Lean semantic-review caveats for (3.6) and (3.16) concern formalization encoding (scalar Laplacian parameter, exact algebraic equality, no differentiability) and are not relied on by the item's counting claim, so they are non-material. The closure assertion is a qualitative counting statement, not a derivation that Lean proves, so kernel_verified_derivation is false but no overclaim is made. No material missing precondition, wrong expression, or key contradiction was found.

### qb2::base2::trap — pass_with_gaps (counterexample, 3.5) — coverage: full

- used verified equations: 3.6, 3.7, 3.16
- semantic gap **semantic_unverified_derivation**: For seawater the equation of state is (3.6), not (3.7); (3.7) is the air/ideal-gas state equation, so the claimed closure using (3.7) is wrong and replacing it with (3.6) restores seven-variable, seven-equation closure. (3.6, 3.7, 3.16; changes_requested)
- audit reason: The item is a counterexample trap asserting that seawater closure uses equation of state (3.7); the verified Lean records confirm (3.6) is the linearized seawater EOS ρ = ρ0[1 − α(T−T0) + β(S−S0)] and (3.7) is the ideal-gas law ρ = p/(RT), while (3.16) is the salinity diffusion equation dS/dt = κ_S ∇²S. The reference answer correctly identifies (3.7) as the air/ideal-gas equation and (3.6) as the seawater equation, restoring the seven-variable, seven-equation closure. No expression mismatch, missing material precondition, or key contradiction was found; the only gap is that the Lean records are definitional with semantic_status=changes_requested and do not kernel-verify the closure-counting derivation, which is an evidence gap rather than a defect in the item's mathematical content.

### qb2::base2::tf — pass_with_gaps (trueFalse, 3.5) — coverage: full

- used verified equations: 3.6, 3.16
- semantic gap **semantic_unverified_derivation**: The seven variables (u,v,w,p,ρ,T,S) are governed by continuity, three momentum equations, the energy equation, equation of state (3.6), and salt equation (3.16), giving seven equations for seven unknowns. (3.6, 3.16; changes_requested)
- audit reason: The item is a qualitative true/false closure statement citing verified equations (3.6) and (3.16). The cited equation numbers match the kernel-verified records, and the item does not assert a stronger algebraic expression or derivation than the source supports. The Lean semantic-review caveats concern formalization limitations rather than scientific preconditions needed for this closure claim, so no material defect is present.

### c26::qb2::base3 — pass_with_gaps (qa, 3.5) — coverage: full

- used verified equations: 3.1, 3.2, 3.3, 3.4, 3.6, 3.7, 3.12, 3.16, 3.17
- semantic gap **semantic_unverified_derivation**: For air, the seven variables (u,v,w,p,rho,T,q) are matched by seven equations: continuity, three momentum equations, equation of state (3.7), energy equation, and humidity equation. (3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.17; changes_requested)
- semantic gap **semantic_unverified_derivation**: For seawater, the seven variables (u,v,w,p,rho,T,S) are matched by seven equations: continuity, three momentum equations, equation of state (3.6), energy equation, and salt equation. (3.1, 3.2, 3.3, 3.4, 3.6, 3.12, 3.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: In each case the number of equations equals the number of unknowns, so the governing set is complete. (3.1, 3.2, 3.3, 3.4, 3.6, 3.7, 3.12, 3.16, 3.17; changes_requested)
- suggested fix: Optionally clarify that 'complete' means the textbook's closure count (seven equations for seven unknowns), not a proof of independence or well-posedness.
- audit reason: The item uses the verified equations 3.1, 3.2–3.4, 3.6, 3.7, 3.12, 3.16, and 3.17 only by citation and counts seven variables against seven equations in each case. No expression is altered, and the cited equations match the verified list. The Lean records do not prove closure or independence, and several equations have changes_requested semantic review, but the item's claim is a textbook bookkeeping statement rather than a stronger mathematical derivation. No material missing precondition or key contradiction is present.

### qb2::base3::trap — pass_with_gaps (counterexample, 3.5) — coverage: full

- used verified equations: 3.6, 3.7, 3.16
- semantic gap **semantic_unverified_derivation**: For seawater the seven variables (u,v,w,p,ρ,T,S) are governed by seven equations: continuity, three momentum equations, the energy equation, the equation of state (3.6), and the salt equation (3.16), so the seawater set is complete. (3.6, 3.16; changes_requested)
- audit reason: The item is a counterexample/true-false trap about equation closure. It uses only the existence of the verified equations (3.6), (3.7), and (3.16), not their internal formulas, so the expression checks match trivially. The reference answer correctly counts seven seawater equations (continuity, three momentum, energy, (3.6), (3.16)) for seven variables, refuting the false premise of six equations. The Lean-required hypotheses for (3.6), (3.7), and (3.16) are not applicable to a pure equation-count claim, and no material precondition, overclaim, or key inconsistency is present.

### qb2::base3::tf — pass_with_gaps (trueFalse, 3.5) — coverage: full

- used verified equations: 3.6, 3.7, 3.16, 3.17
- semantic gap **semantic_unverified_derivation**: Once the humidity and salt equations are included, both the air set and the seawater set have seven variables governed by seven equations, so the governing set is complete. (3.6, 3.7, 3.16, 3.17; changes_requested)
- suggested fix: Optionally add to the public statement that the equations are the standard approximate model equations (linearized seawater equation of state, ideal-gas air equation of state, and diffusion-type salt/moisture budgets) and that the count assumes the listed equations are independent and applicable, to align the public text with the Lean semantic-review caveats.
- audit reason: The item is a closure/bookkeeping true-false statement that cites verified equations (3.6), (3.7), (3.16), and (3.17) and does not restate any formula incorrectly. The seven-variable/seven-equation count for air and seawater matches the cited equations and the source-supported rationale. The Lean records for (3.6), (3.7), and (3.16) carry semantic-review caveats (linearization, positivity/domain, scalar-Laplacian representation), but these are formalization caveats that do not change the truth of the closure count, and the item makes no derivation claim beyond the textbook bookkeeping. No material wrong expression, missing premise affecting the key, or overclaim was found; the only gap is that Lean does not prove the closure derivation, which is a pass_with_gaps situation rather than a fail.

### qb2::base3::sc — pass_with_gaps (singleChoice, 3.5) — coverage: full

- used verified equations: 3.6, 3.7, 3.16, 3.17
- semantic gap **semantic_unverified_derivation**: Air has 7 variables and 7 equations, and seawater has 7 variables and 7 equations, so both sets are closed. (3.6, 3.7, 3.16, 3.17; changes_requested)
- audit reason: The item is a closure-counting question that uses the verified equations (3.6), (3.7), (3.16), and (3.17) only to count variables and equations. The keyed option B is consistent with the verified equation set: air has (u,v,w,p,rho,T,q) and seven equations, while seawater has (u,v,w,p,rho,T,S) and seven equations. The semantic-review caveats for (3.6) and (3.16) concern formula-level formalization details that the item does not rely on, so they are not material here. No key contradiction, missing material precondition, or overclaim was found.

### c27::qb1::base — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.18, 3.19, 3.21, 3.22, 3.24
- semantic gap **semantic_unverified_derivation**: The smallness |rho'| << rho0 licenses replacing rho by rho0 wherever it appears as a factor, while retaining rho' only where it multiplies g (buoyancy term) and in the density equation. (3.18, 3.19, 3.21, 3.22, 3.24; changes_requested)
- audit reason: The item is a qualitative question about the Boussinesq density decomposition (3.18) and the simplification it licenses. Its expressions match the verified equations: (3.19) gives div u = 0, and (3.21), (3.22), (3.24) use rho0 in the pressure-gradient and viscous terms while retaining rho' only in the buoyancy term -rho'g/rho0. The public stem states rho0 > 0 and |rho'| << rho0, which covers the nonzero-denominator and smallness conditions the used equations need. The only Lean caveats (epsilon parameter, scalarization, the (3.1) identity) are formalization devices not relied on by the item's claim, so no material defect exists.

### c27::qb1::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.18
- semantic gap **semantic_unverified_derivation**: The 100% total density range of the atmosphere does not invalidate the Boussinesq decomposition, because most of the density change is hydrostatic (assigned to the reference state) and tropospheric wind-driving density variations are ≲5%, so |ρ′| ≪ ρ0 still holds. (3.18; changes_requested)
- audit reason: The item is a qualitative counterexample about the applicability of the Boussinesq decomposition (3.18), which is kernel-verified; the quoted expression ρ = ρ0 + ρ′ with |ρ′| ≪ ρ0 matches the verified raw_latex exactly. The reference answer correctly identifies the false premise: the large total atmospheric density range is dominated by the hydrostatic reference state, while tropospheric wind-driving perturbations are ≲5%, so |ρ′| ≪ ρ0 remains justified. The Lean formalization's additional ε/scalarization caveats are proof-structure issues that do not change the truth of the qualitative claim, and the item asserts no Lean-proved derivation, so no material defect arises.

### c27::qb1::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 3.18
- semantic gap **semantic_unverified_derivation**: Density variations within one ocean basin rarely exceed 3 kg/m³, which is small compared with 1028 kg/m³ and supports |ρ′| ≪ ρ0. (3.18; changes_requested)
- audit reason: The T/F statement is a purely observational/order-of-magnitude claim: mean ocean density ≈1028 kg/m³ at 4 °C and S=34.7, and basin-scale density variations ≲3 kg/m³, which is the textbook's numerical support for the Boussinesq smallness relation |ρ′| ≪ ρ0 of verified equation (3.18). The quoted numbers are consistent with (3.18) (3/1028 ≈ 0.003), and the item asserts no formula, derivation, or quantitative inequality beyond the source's qualitative statement. The only Lean caveats for (3.18) (explicit ε, scalarization of ρ′) are formalization devices not needed to decide this qualitative T/F item, so they are non-material. No wrong expression, missing material precondition, or overclaim is present; the key 'true' is correct.

### c27::qb1::sc — pass_with_gaps (singleChoice, 3.7) — coverage: full

- used verified equations: 3.18
- semantic gap **semantic_unverified_derivation**: The relative density difference between fresh water (S=0) and seawater (S=34.7) is less than 2%, so |ρ′| ≪ ρ0 holds and the Boussinesq decomposition ρ = ρ0 + ρ′ remains justified. (3.18; changes_requested)
- audit reason: The item uses only the Boussinesq density decomposition (3.18), which is kernel-verified; the quoted expression ρ = ρ0 + ρ′ with |ρ′| ≪ ρ0 matches the verified raw_latex. The keyed option A correctly states that the fresh-to-seawater relative density difference is under 2% and that the decomposition remains justified, consistent with the verified smallness condition; distractors B, C, D are correctly classified as false in the rationale. The Lean formalization of (3.18) has semantic review changes_requested (explicit ε encoding of ≪), but this is a formalization-device caveat, not a scientific precondition the item relies on, and the item makes no derivation claim that Lean is asserted to have proved. No material defect found; confidence medium because the <2% numerical estimate is a physical fact not kernel-verified.

### c27::qb2::base — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 023, 3.18, 3.19
- audit gap **public_evidence_invalid**: 3.19 hk_46ac438472dc 采用体积守恒近似 div_u = 0(即 (3.19) 本身,由 |rho'| << rho0 的 Boussinesq 量级论证支持)
- audit gap **public_evidence_invalid**: 3.19 hk_270b8c03e10d `happrox : div_u = 0`, stated as an exact equality rather than an approximate relation with an error bound or small parameter.
- semantic gap **semantic_unverified_derivation**: Expanding the continuity equation with ρ = ρ0 + ρ′ gives the three groups in (023); the stated ordering condition makes the third group no larger than the second, and |ρ′| ≪ ρ0 makes the second much smaller than the first, so retaining the first yields ∇·u = 0. (023, 3.18, 3.19; changes_requested)
- semantic gap **semantic_unverified_derivation**: A dynamical consequence is that sound waves, which require compressibility to propagate, are eliminated from the model. (3.19; changes_requested)
- audit reason: The item uses the verified expanded continuity equation (023), the density decomposition (3.18), and the incompressibility constraint (3.19); all expressions match the Lean records, and the public stem states the smallness and relative-variation ordering conditions the ordering argument relies on. The Lean records do not prove the asymptotic derivation (3.19 is a modelling postulate and has changes_requested status), so kernel_verified_derivation is false, but the item's claim is supported by the source and does not overclaim Lean verification. No material missing precondition, wrong expression, or key ambiguity was found.

### c27::qb2::trap — fail (counterexample, 3.7) — coverage: full

- used verified equations: 023, 3.18, 3.19
- **material/missing_premise**: The item's key claim that the material-derivative group Dρ′/Dt is of the same order as or smaller than the ρ′ divergence group relies on the relative-variation condition that density variations are no larger than velocity variations. That condition appears only in the item's assumptions metadata, not in the public question statement. → fix: Add to the public statement that relative temporal and spatial density variations are no larger than the relative velocity-field variations, or otherwise state the condition under which |Dρ′/Dt| is negligible compared with |ρ′∇·u|.
- audit gap **public_evidence_invalid**: 3.19 hk_46ac438472dc 采用体积守恒近似 div_u = 0(即 (3.19) 本身,由 |rho'| << rho0 的 Boussinesq 量级论证支持)
- audit gap **public_evidence_invalid**: 3.19 hk_270b8c03e10d `happrox : div_u = 0`, stated as an exact equality rather than an approximate relation with an error bound or small parameter.
- semantic gap **semantic_unverified_derivation**: With |ρ′| ≪ ρ0, the ρ′ divergence group is negligible compared with the ρ0 divergence group, and the material-derivative group of ρ′ is of the same order as or smaller than the ρ′ divergence group, so only ρ0∇·u = 0 remains. (023, 3.18, 3.19; changes_requested)
- suggested fix: State in the public question that relative temporal and spatial density variations are no larger than the relative velocity-field variations, in addition to |ρ′| ≪ ρ0, before asserting that the material-derivative group is negligible.
- audit reason: The item uses verified equations 023, 3.18, and 3.19, and its expressions match the verified records. However, the decisive order-of-magnitude claim that Dρ′/Dt is of the same order as or smaller than the ρ′ divergence group depends on a relative-variation condition that is not stated in the public question. Under the strict public-contract policy, this missing premise is material because it is needed to justify dropping the material-derivative group and retaining only the ρ0 divergence group.

### c27::qb2::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 023, 3.18, 3.19
- semantic gap **semantic_unverified_derivation**: Under |ρ′| ≪ ρ0 and relative density variations no larger than relative velocity variations, the ρ′ divergence group is much smaller than the ρ0 divergence group and the material-derivative group of ρ′ is of the same order as or smaller than the ρ′ divergence group, so only ρ0 ∇·u = 0 remains, giving ∇·u = 0. (023, 3.18, 3.19; changes_requested)
- semantic gap **semantic_unverified_derivation**: The reduced continuity equation means mass conservation becomes volume conservation and the compressibility mechanism needed for sound waves is eliminated. (3.19; changes_requested)
- audit reason: The T/F statement and rationale use the kernel-verified expanded continuity equation (eq023), the Boussinesq density split (3.18), and the incompressibility constraint (3.19); all expressions match the verified raw LaTeX. The public statement explicitly carries the needed preconditions (constant ρ0>0, |ρ′|≪ρ0, relative density variations no larger than relative velocity variations), and the remaining Lean hypotheses are either stated publicly or are proof-structure caveats not applicable to this qualitative claim. The scaling derivation and the sound-wave-elimination remark are textbook-level and not Lean-proved (semantic review of 3.19 is changes_requested), which is a tracked evidence gap rather than a defect in the item. No material wrong expression, missing premise, or overclaim was found, so the keyed answer true is correct.

### c27::qb2::sc — pass_with_gaps (singleChoice, 3.7) — coverage: full

- used verified equations: 023, 3.19
- semantic gap **semantic_unverified_derivation**: Retaining only the dominant group of the expanded continuity equation (023) leaves ρ0(∂u/∂x+∂v/∂y+∂w/∂z)=0, and dividing by ρ0>0 gives option A. (023, 3.19; changes_requested)
- audit reason: The item uses the kernel-verified expanded continuity equation 023 and the verified incompressibility constraint 3.19. Option A matches 3.19 exactly, and the stem publicly states the Boussinesq split with constant ρ0>0, |ρ′|≪ρ0, and the ordering that relative density variations are no larger than relative velocity variations, which is exactly what justifies dropping the ρ′ divergence and material-derivative groups. The distractors B, C, D are correctly classified as non-dominant or non-reduced forms, and the rationale does not mislabel any option. The only gap is that the asymptotic reduction from 023 to 3.19 is not kernel-verified (3.19's Lean record is a declared postulate with changes_requested semantic review), which is a pass_with_gaps evidence note rather than a material defect.

### c27::qb2::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 023, 3.18, 3.19
- audit gap **public_evidence_invalid**: 3.19 hk_46ac438472dc 采用体积守恒近似 div_u = 0(即 (3.19) 本身,由 |rho'| << rho0 的 Boussinesq 量级论证支持)
- audit gap **public_evidence_invalid**: 3.19 hk_270b8c03e10d `happrox : div_u = 0`, stated as an exact equality rather than an approximate relation with an error bound or small parameter.
- semantic gap **semantic_unverified_derivation**: Retaining only the ρ0 divergence group and dividing by ρ0>0 gives ∇·u=0; the ρ′ divergence group is dropped because |ρ′|≪ρ0. (023, 3.18, 3.19; changes_requested)
- semantic gap **semantic_unverified_derivation**: The simplification eliminates sound waves, which rely on compressibility for propagation. (3.19; changes_requested)
- audit reason: The item uses verified equations 023, 3.18 and 3.19. Option A matches the verified incompressibility constraint, option B is correctly rejected because |ρ′|≪ρ0 makes the ρ′ divergence group smaller than the ρ0 group, and options C and D are correct qualitative consequences of the reduced continuity equation. The public stem states the density split, constant ρ0>0, smallness and relative-variation condition; the remaining Lean caveats are proof-structure or formalization details that do not affect the answer. No material defect or overclaim was found.

### c27::qb3::base1 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.18, 3.19, 3.20, 3.21, 3.22
- semantic gap **semantic_unverified_derivation**: Because rho = rho0 + rho' with |rho'| << rho0, rho may be replaced by rho0 in the horizontal momentum equations. (3.18, 3.21, 3.22; changes_requested)
- semantic gap **semantic_unverified_derivation**: Using the reduced continuity equation, the Newtonian viscous stresses reduce to the stated components and the horizontal momentum equations acquire nu grad^2 u and nu grad^2 v. (3.19, 3.20, 3.21, 3.22; changes_requested)
- audit reason: The item uses the verified density decomposition, reduced continuity equation, Newtonian stress components, and the verified x- and y-momentum equations. The displayed expressions match the Lean records, and the public stem states rho0 > 0, the small-density-perturbation condition, and the reduced continuity equation. The derivation is source-supported but not kernel-verified as a derivation, so this is a pass with a semantic/evidence gap rather than a material defect.

### qb3::base1::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.21, 3.22, 3.20
- semantic gap **semantic_unverified_derivation**: The viscous terms in the horizontal momentum equations are ν∇²u and ν∇²v (not μ∇²u and μ∇²v), because substituting Newtonian stresses and dividing by ρ0 introduces ν=μ/ρ0. (3.21, 3.22, 3.20; passed)
- audit reason: The item is a counterexample/trap question whose reference answer correctly identifies the false premise: the viscous terms must be ν∇²u and ν∇²v after dividing by ρ0, not μ∇²u and μ∇²v. The corrected equations in the reference answer match kernel-verified (3.21) and (3.22) exactly, and the stress form is consistent with verified (3.20). The only unstated Lean side condition is ρ0≠0, which is a standard nonzero-denominator caveat that does not affect the truth of the claim (the item's point is precisely the division by ρ0). No material defect found.

### qb3::base1::tf — fail (trueFalse, 3.7) — coverage: full

- used verified equations: 3.21, 3.22, 3.19
- **material/missing_premise**: The public statement does not explicitly state ρ0 ≠ 0, although the verified horizontal momentum equations 3.21 and 3.22 divide by ρ0 and the item defines ν=μ/ρ0. Under the strict public-contract policy, writing 1/ρ0 or ν=μ/ρ0 is not a statement of ρ0≠0. → fix: Add “with ρ0 > 0 (in particular ρ0 ≠ 0)” to the public statement.
- **material/missing_premise**: Required Lean hypothesis (hrho) not stated in public text for (3.21): rho0 != 0 → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hrho) not stated in public text for (3.22): rho0 != 0 → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Using the reduced continuity equation and dividing the momentum equations by ρ0 produces viscous terms ν∇²u and ν∇²v with ν=μ/ρ0. (3.21, 3.22, 3.19; changes_requested)
- suggested fix: State explicitly in the public stem that ρ0 > 0 (hence ρ0 ≠ 0), and optionally note that the viscous terms follow from the Newtonian stress tensor under the reduced continuity equation.
- audit reason: The item uses verified equations 3.21, 3.22, and 3.19, and the stated viscous terms ν∇²u and ν∇²v match the verified expressions. However, the public statement omits the Lean-required nonzero denominator condition ρ0 ≠ 0 for the horizontal momentum equations, which is material under the strict public-contract policy. The derivation is source-supported but not kernel-verified as a derivation, which is a gap rather than an overclaim.

### qb3::base1::sc — pass_with_gaps (singleChoice, 3.7) — coverage: full

- used verified equations: 3.21, 3.22
- semantic gap **semantic_unverified_derivation**: After substituting Newtonian stresses and dividing by ρ0, the viscous terms in the reduced horizontal momentum equations are ν∇²u and ν∇²v with ν=μ/ρ0. (3.21, 3.22; passed)
- audit reason: The item asks which viscous terms appear in the reduced horizontal momentum equations. Verified equations (3.21) and (3.22) explicitly contain +ν∇²u and +ν∇²v, matching keyed option B; options A, C, and D are correctly identified as false. The public stem states ρ0>0, satisfying the nonzero-denominator condition for both equations. No material missing precondition, wrong expression, or key ambiguity was found.

### qb3::base1::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 3.18, 3.19, 3.20, 3.21, 3.22, 3.23, 3.24
- semantic gap **semantic_unverified_derivation**: In the horizontal momentum equations ρ appears only as a factor in front of the left-hand side, so ρ′ may be neglected and ρ replaced by ρ0 (option A). (3.18, 3.21, 3.22; changes_requested)
- semantic gap **semantic_unverified_derivation**: Newtonian stresses are proportional to μ times velocity gradients, and the reduced continuity equation gives τ^{xx} = 2μ ∂u/∂x, τ^{yy} = 2μ ∂v/∂y (option B). (3.19, 3.20; changes_requested)
- semantic gap **semantic_unverified_derivation**: After dividing by ρ0 and defining ν = μ/ρ0, the viscous terms in the x- and y-momentum equations are ν∇²u and ν∇²v (option C). (3.21, 3.22; passed)
- semantic gap **semantic_unverified_derivation**: The pressure-gradient terms in the reduced horizontal momentum equations are −(1/ρ0)∂p/∂x and −(1/ρ0)∂p/∂y with p the full pressure (option D, keyed false). (3.21, 3.22, 3.23, 3.24; passed)
- audit reason: The item uses verified equations 3.18, 3.19, 3.20, 3.21, 3.22, 3.23 and 3.24. All keyed options A, B, C match the verified expressions: ρ0 multiplies only the LHS (3.21/3.22), Newtonian diagonal stresses are 2μ times the velocity gradients (3.20 pattern), and the viscous terms are ν∇²u, ν∇²v (3.21/3.22). Option D is correctly keyed false because the verified pressure splitting (3.23) makes p0(z) contribute no horizontal gradient, so the horizontal pressure gradient is that of p′. The public stem states ρ0 > 0 (hence ρ0 ≠ 0) and |ρ′| ≪ ρ0, covering the relevant Lean hypotheses; the remaining source-unclear entries are Lean proof-structure caveats for derivations the item does not rely on. No material defect found.

### c27::qb3::base2 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.4, 3.21, 3.22, 3.24
- semantic gap **semantic_unverified_derivation**: After the horizontal momentum equations are reduced to Boussinesq form, the next equation to simplify is the z-momentum equation (3.4), because the density multiplies gravitational acceleration there so the buoyancy term ρ′g cannot be neglected. (3.4, 3.24, 3.21, 3.22; passed)
- audit reason: The item is a qualitative identification question: it asks which equation is simplified next after the horizontal Boussinesq reduction and why. The verified Lean records for (3.4), (3.21), (3.22) and (3.24) confirm the horizontal equations carry ρ0 and ν, and that the Boussinesq z-momentum (3.24) retains the buoyancy term −ρ′g/ρ0, so the reference answer's identification of (3.4) and its stated reason are consistent with the kernel-verified expressions. The only Lean side conditions (ρ0 ≠ 0) are not relied upon by this qualitative claim, and the Lean derivations are definitional records rather than proofs of the reduction program, which the item does not overclaim. No material defect found.

### qb3::base2::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.18, 3.21, 3.22, 3.23, 3.24
- audit gap **public_evidence_invalid**: 3.21 hk_7e9c0e29f4f9 rho0 != 0
- audit gap **public_evidence_invalid**: 3.22 hk_c22a25e3fafa rho0 != 0
- audit gap **public_evidence_invalid**: 3.24 hk_0f4f04f90cad rho0 != 0
- semantic gap **semantic_unverified_derivation**: The correct treatment keeps ρ′ in the gravitational term, subtracts the hydrostatic reference pressure p0(z) with dp0/dz = −ρ0 g, and divides by ρ0, leaving −ρ′g/ρ0 in the vertical momentum equation. (3.18, 3.23, 3.24; changes_requested)
- audit reason: The item is a counterexample/trap question asserting that ρ may be replaced by ρ0 everywhere in the z-momentum equation, including the gravitational term. The verified equations 3.18, 3.23, and 3.24 show that the correct vertical momentum equation retains −ρ′g/ρ0, so the item's claim that the statement is incorrect is supported. The item's expected correction matches the verified 3.24 expression exactly. The public assumptions state ρ0 > 0 constant and |ρ′| ≪ ρ0, covering the relevant nonzero-denominator and smallness conditions. No material defect found.

### qb3::base2::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 3.21, 3.22, 3.24
- semantic gap **semantic_unverified_derivation**: The z-momentum equation is the next equation to be simplified, and ρ′ must be retained in its gravitational term because ρ′g is the buoyancy force. (3.24; passed)
- audit reason: The item's keyed options A and C are consistent with verified equations 3.21, 3.22, and 3.24: the horizontal equations contain no buoyancy term, while the z-momentum equation contains −ρ′g/ρ0 and therefore requires retaining ρ′ in the gravitational term. The public stem states ρ0>0, covering the nonzero-denominator condition for all used equations. Distractors B and D are correctly classified as false, and no material missing precondition or overclaim is present.

### c27::qb4::base1 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.18, 3.23, 3.24
- semantic gap **semantic_unverified_derivation**: Replacing rho by rho0 on the left-hand side changes the term by a relative amount of order |rho'|/rho0 << 1, while rho'g on the right-hand side is not negligible relative to the dynamically relevant pressure gradient. (3.18; changes_requested)
- semantic gap **semantic_unverified_derivation**: Writing p = p0(z) + p' with p0(z) = P0 - rho0 g z gives dp0/dz = -rho0 g, so the rho0 g part of the weight is exactly balanced by the hydrostatic pressure gradient. (3.23; passed)
- semantic gap **semantic_unverified_derivation**: After dividing by rho0, the vertical equation becomes dw/dt - f_*u = -(1/rho0) ∂p'/∂z - rho'g/rho0 + nu ∇²w, with -rho'g/rho0 the buoyancy term that cannot be absorbed into p0(z). (3.23, 3.24; passed)
- audit reason: The item uses verified equations 3.18, 3.23, and 3.24, and its expressions for the density split, hydrostatic pressure decomposition, and reduced vertical momentum equation match the kernel-verified Lean statements exactly. The public stem states rho0 > 0 and g > 0, which covers the nonzero-denominator and sign conditions needed by 3.24. The qualitative Boussinesq argument and the non-absorbability of the buoyancy term are source-supported and consistent with the verified expressions, though the Lean records are definitional and do not formalize the derivations; this is a gap, not a defect. No material missing precondition, wrong expression, or overclaim was found.

### qb4::base1::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.18, 3.23, 3.24
- audit gap **public_evidence_invalid**: 3.24 hk_0f4f04f90cad rho0 != 0
- semantic gap **semantic_unverified_derivation**: With p=p_0(z)+p' and p_0(z)=P_0-\rho_0 g z, the \rho_0 g part is balanced by dp_0/dz=-\rho_0 g, while \rho'g remains as buoyancy; dividing by \rho_0 gives dw/dt-f_*u=-(1/\rho_0)\partial p'/\partial z-\rho'g/\rho_0+\nu\nabla^2 w. (3.18, 3.23, 3.24; changes_requested)
- audit reason: The item is a counterexample/trap item whose key claim is that ρ′g cannot be dropped; it uses verified equations (3.18), (3.23) and (3.24), and the corrected vertical momentum equation in the reference answer matches (3.24) exactly in signs and factors. The public stem states ρ0>0 and |ρ′|≪ρ0, so the division by ρ0 and the smallness premise are explicit. The only Lean-required hypotheses not in the public text are formalization encodings of ≪ (explicit ε, scalarization), which are not scientific conditions the claim depends on. The derivation is source-supported but not kernel-verified as a derivation (3.18 is changes_requested and the Lean records are definitional), which is a tracked gap rather than a defect.

### qb4::base1::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 3.23, 3.24
- audit gap **public_evidence_invalid**: 3.24 hk_0f4f04f90cad rho0 != 0
- semantic gap **semantic_unverified_derivation**: The reference-density part \rho_0 g is balanced by the hydrostatic pressure gradient dp_0/dz = -\rho_0 g, leaving the buoyancy term -\rho' g/\rho_0 in the reduced vertical momentum equation after division by \rho_0. (3.23, 3.24; passed)
- audit reason: The true/false statement uses verified equations (3.23) and (3.24). The pressure splitting p = p_0 + p' with p_0 = P_0 - \rho_0 g z matches (3.23), and the buoyancy term -\rho' g/\rho_0 matches the verified z-momentum equation (3.24) in sign and factor. The public statement includes the Boussinesq assumptions, |\rho'| \ll \rho_0, and \rho_0 > 0, which covers the nonzero-denominator condition. The rationale's hydrostatic-balance explanation is source-supported; Lean does not prove the reduction derivation itself, but the item does not overclaim that it does.

### qb4::base1::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 3.18, 3.23, 3.24
- semantic gap **semantic_unverified_derivation**: The reference part ρ0 g is balanced by the hydrostatic pressure gradient dp0/dz = −ρ0 g, and after division by ρ0 the remaining buoyancy term is −ρ′g/ρ0. (3.23, 3.24; passed)
- audit reason: The item uses verified equations (3.18), (3.23) and (3.24). The stem states ρ0>0, |ρ′|≪ρ0 and p0(z)=P0−ρ0gz, matching the verified expressions, and the keyed options A, C, D are all literally correct: the inertial density factor may be replaced by ρ0, the reference weight is canceled by dp0/dz=−ρ0g, and the surviving buoyancy term after division by ρ0 is −ρ′g/ρ0. Option B is correctly classified as false since ρ′g is the buoyancy term and is not negligible. The only gap is that the Lean records are definitional and do not formalize the derivation, which is a non-material evidence gap rather than a defect.

### c27::qb4::base2 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.19, 3.21, 3.22, 3.23, 3.25
- audit gap **public_evidence_invalid**: 3.19 hk_46ac438472dc 采用体积守恒近似 div_u = 0(即 (3.19) 本身,由 |rho'| << rho0 的 Boussinesq 量级论证支持)
- audit gap **public_evidence_invalid**: 3.19 hk_270b8c03e10d `happrox : div_u = 0`, stated as an exact equality rather than an approximate relation with an error bound or small parameter.
- audit gap **public_evidence_invalid**: 3.21 hk_7e9c0e29f4f9 rho0 != 0
- audit gap **public_evidence_invalid**: 3.22 hk_c22a25e3fafa rho0 != 0
- semantic gap **semantic_unverified_derivation**: Because p_0(z) depends only on z, its x and y derivatives vanish, so it contributes nothing to the horizontal pressure-gradient terms and may be subtracted from the reduced horizontal momentum equations. (3.23, 3.21, 3.22; passed)
- semantic gap **semantic_unverified_derivation**: Using volume continuity eliminates the middle term in the energy equation and replacing ρ by ρ0 gives ρ0 C_v dT/dt = k_T ∇²T, equivalently dT/dt = κ_T ∇²T with κ_T = k_T/(ρ0 C_v). (3.19, 3.25; blocked)
- audit reason: The item uses verified equations (3.19), (3.21), (3.22), (3.23), and (3.25). Its expressions match the verified formulas, and the public stem states the relevant Boussinesq, constant-density, volume-continuity, and thermal-diffusivity assumptions, including ρ0>0. The derivation claims are source-supported and expression-consistent, though Lean does not formalize the derivations and (3.25) has blocked semantic review; this is an evidence gap rather than a material defect in the item as written.

### qb4::base2::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.23, 3.21, 3.22
- semantic gap **semantic_unverified_derivation**: Because p0(z)=P0−ρ0gz depends only on z, ∂p0/∂x=∂p0/∂y=0, so subtracting p0 does not alter the horizontal pressure-gradient terms in the reduced x and y momentum equations. (3.23, 3.21, 3.22; passed)
- audit reason: The item uses the verified pressure-splitting equation 3.23 and the verified horizontal momentum equations 3.21 and 3.22. Its expression p0(z)=P0−ρ0gz matches Lean, and the key correctly observes that p0 has no x- or y-dependence, so subtracting it leaves the horizontal pressure gradients unchanged. The missing explicit rho0≠0 condition is not material because the item makes no division or sign claim depending on it. The derivation is source-supported but not kernel-verified as a derivation, which is a gap rather than a defect.

### qb4::base2::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 3.23, 3.21, 3.22
- semantic gap **semantic_unverified_derivation**: Since p0 depends only on z, its horizontal derivatives vanish, so subtracting it does not change the horizontal pressure gradients and it is dynamically inactive in the reduced horizontal momentum equations. (3.23, 3.21, 3.22; passed)
- audit reason: The item uses the verified pressure splitting (3.23) and the verified horizontal momentum equations (3.21)–(3.22). The stated p0(z)=P0−ρ0gz matches Lean exactly, and the claim that its x- and y-derivatives vanish and that subtracting it leaves the horizontal pressure gradients unchanged is mathematically correct. The nonzero-denominator side conditions of (3.21)–(3.22) are not used by this qualitative claim, so their omission is not material. No overclaim or key inconsistency is present.

### qb4::base2::sc — pass_with_gaps (singleChoice, 3.7) — coverage: full

- used verified equations: 3.23, 3.21, 3.22
- semantic gap **semantic_unverified_derivation**: p0(z) can be subtracted from the reduced horizontal momentum equations because it has no x- or y-derivatives and is dynamically inactive there. (3.23, 3.21, 3.22; passed)
- audit reason: The item uses the verified pressure splitting (3.23) and the verified horizontal momentum equations (3.21)–(3.22). Since p0(z)=P0−ρ0gz depends only on z, its horizontal derivatives vanish, so subtracting it from the horizontal pressure-gradient terms is dynamically inactive; option A is correct and the distractors are correctly classified. The missing rho0≠0 side condition is not material because the item makes no division or sign claim depending on it, and the Lean records are definitional rather than a formalized derivation.

### qb4::base2::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 3.19, 3.23, 3.25
- semantic gap **semantic_unverified_derivation**: Volume continuity eliminates the middle term in the energy equation, leaving ρC_v dT/dt = k_T∇²T, and κ_T = k_T/(ρ0C_v). (3.19, 3.25; blocked)
- semantic gap **semantic_unverified_derivation**: p0(z)=P0−ρ0gz has zero horizontal derivatives and is dynamically inactive in the reduced horizontal momentum equations. (3.23; passed)
- audit reason: The item uses verified equations (3.19), (3.23) and (3.25): the stem's volume continuity matches (3.19), the hydrostatic reference pressure matches (3.23) and has zero horizontal derivatives, and the reduced energy equation/diffusivity are consistent with (3.25) under the stated Boussinesq replacement ρ→ρ0. The public stem states the needed preconditions (Boussinesq, ρ0>0, constant C_v, k_T, volume continuity), and the keyed options A, B, C are correct while D is correctly rejected. The only gap is that Lean does not prove the elimination step in B (3.25 semantic review blocked), which is a semantic-evidence gap rather than a defect in the item's math.

### c27::qb5::base1 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.25
- semantic gap **semantic_unverified_derivation**: Replacing the density factor in front of the first term of the energy equation by rho_0 and defining kappa_T = k_T/(rho_0 C_v) gives dT/dt = kappa_T nabla^2 T, which is isomorphic to the salt equation. (3.25; blocked)
- audit reason: The item's mathematical content is the temperature advection-diffusion equation dT/dt = kappa_T nabla^2 T, which matches the kernel-verified expression (3.25) exactly. The public stem states the Boussinesq constant reference density rho_0 > 0 and the definition kappa_T = k_T/(rho_0 C_v) with constant k_T and C_v, so no material precondition is missing. The claim that the result is isomorphic to the salt equation is a qualitative structural comparison supported by the source, not a kernel-verified derivation; the Lean record for (3.25) is definitional and its semantic review is blocked, so kernel_verified_derivation is false, but this is an evidence gap rather than a material defect in the item as written.

### qb5::base1::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: The temperature equation dT/dt = kappa_T ∇²T is isomorphic to the salt equation dS/dt = kappa_S ∇²S regardless of whether kappa_T = kappa_S; equality of diffusivities is only needed to merge them into a single density equation. (3.25, 3.26; blocked)
- audit reason: The item's temperature equation is literally the verified (3.25) expression and the salt comparison uses the verified (3.26) advection–diffusion structure; no expression mismatch or missing material precondition was found. The key claim (structural isomorphism without requiring kappa_T = kappa_S) is a correct source-level observation and does not overclaim a Lean derivation. The only caveat is that 3.25's semantic review is blocked and 3.26's is changes_requested, so the derivation is not kernel-verified; this is an evidence gap, not a material defect, and the item's claim is not stronger than the verified definitional records support.

### qb5::base1::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 3.25
- semantic gap **semantic_unverified_derivation**: Replacing the density factor in front of the first term of the energy equation by ρ0 and defining κ_T = k_T/(ρ0 C_v) yields dT/dt = κ_T∇²T, which has the same advection–diffusion form as the salt equation. (3.25; blocked)
- audit reason: The item's mathematical content is exactly the verified equation (3.25), dT/dt = κ_T∇²T, with the standard Boussinesq definition κ_T = k_T/(ρ0 C_v); the expression matches the kernel-verified raw_latex. The public statement already states the Boussinesq approximation, constant reference density ρ0, and constant k_T and C_v, so no material precondition is missing. The structural comparison with the salt equation is a qualitative observation about advection–diffusion form, not a Lean-proved derivation; the blocked semantic review of 3.25 is a coverage/evidence gap rather than a contradiction. No wrong expression, key contradiction, or overclaim is present.

### qb5::base1::sc — pass_with_gaps (singleChoice, 3.7) — coverage: full

- used verified equations: 3.25
- semantic gap **semantic_unverified_derivation**: Under the Boussinesq reduction the energy equation becomes dT/dt = kappa_T Laplacian(T), with kappa_T = k_T/(rho_0 C_v); no buoyancy source term appears and advection is retained in the material derivative. (3.25; blocked)
- audit reason: The item's keyed option A is literally the kernel-verified equation (3.25), dT/dt = kappa_T Laplacian(T), and the stem supplies the Boussinesq constant-rho_0 reduction and the definition kappa_T = k_T/(rho_0 C_v) that the formula depends on. Distractors B (gradient instead of Laplacian), C (spurious buoyancy source), and D (dropping advection) are correctly classified as false by the rationale. The only gap is that the Lean record for (3.25) is a definitional predicate whose semantic review is blocked, so no kernel-verified derivation is claimed; this is an evidence gap, not a defect in the item as written.

### qb5::base1::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: The reduced temperature equation is dT/dt = κ_T ∇²T and is structurally isomorphic to the salt/density equation. (3.25, 3.26; blocked)
- audit reason: The item's keyed options A and B rest on verified equations 3.25 and 3.26, whose expressions match the Lean raw_latex exactly (dT/dt = κ_T∇²T and the isomorphic advection-diffusion form for ρ′). The public stem states the Boussinesq reduction, constant ρ0, and constant k_T, C_v, so no material precondition is missing for the used equations. Options C and D are correctly classified as false: the buoyancy term ρ′g appears in the vertical momentum equation (3.24), not the temperature equation, and the material derivative retains advection. The only gap is that the Lean records for 3.25/3.26 are definitional and their semantic review is blocked/changes_requested, so the derivation/isomorphism claim is not kernel-verified; this is an evidence gap, not a defect in the item's math.

### c27::qb5::base2 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- **minor/overclaim_derivation**: The reference answer presents the merger of the salt, temperature, and equation-of-state relations into (3.26) as a derivation, while the Lean records for (3.25) and (3.26) are definitional only and their semantic reviews are blocked/changes_requested. This is a source-supported derivation but not a kernel-verified derivation. → fix: Either soften the wording to 'the textbook combines ... to obtain' or add a kernel-verified derivation record for the merger under κ_S = κ_T = κ.
- semantic gap **semantic_unverified_derivation**: Combining the salt equation, the temperature equation, and the equation of state under κ_S = κ_T = κ gives dρ'/dt = κ ∇²ρ'. (3.25, 3.26; blocked)
- suggested fix: Optionally add a kernel-verified derivation of dρ'/dt = κ∇²ρ' from the salt and temperature equations under κ_S = κ_T = κ, and resolve the semantic review status of (3.25) and (3.26).
- audit reason: The item's mathematical content is the qualitative distinction between molecular and turbulent diffusivities plus the density equation (3.26), whose expression matches the kernel-verified Lean statement exactly. The public assumptions state the Boussinesq setting, the equation-of-state dependence, and the equal-diffusivity/turbulence regime needed for the merger. The only gap is that the merger derivation itself is source-supported but not kernel-verified (semantic reviews blocked/changes_requested), which is a pass-with-gaps evidence issue rather than a material defect in the item as written.

### qb5::base2::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: Under molecular diffusion κ_S ≠ κ_T, so the equality assumption is invalid; equal mixing rates arise for turbulent eddy diffusion where κ_S = κ_T = 10^{-2} m²/s. (3.25, 3.26; blocked)
- audit reason: The item is a counterexample/trap item asserting that κ_S = κ_T holds for molecular diffusion. The verified equations 3.25 (thermal diffusion with κ_T) and 3.26 (density/salt diffusion with κ) show two distinct diffusivities, so the item's claim that molecular diffusion mixes salt and heat at equal rates is correctly identified as false. The reference answer's correction (molecular κ_S ≠ κ_T; turbulent eddy diffusion gives κ_S = κ_T ≈ 10^{-2} m²/s) is consistent with the verified expressions and the textbook's qualitative discussion. No material missing precondition or wrong expression was found; the only gap is that the qualitative molecular-vs-turbulent distinction is not kernel-derived (semantic review blocked/changes_requested on 3.25/3.26), which is a coverage gap rather than a defect.

### qb5::base2::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: Combining the salt equation, temperature equation, and equation of state under κ_S = κ_T = κ yields dρ'/dt = κ∇²ρ'. (3.25, 3.26; blocked)
- audit reason: The item's merged density equation matches the kernel-verified equation (3.26), and the invoked temperature equation matches (3.25). The public statement includes the key equal-diffusivity and Boussinesq/equation-of-state assumptions. The derivation itself is not kernel-proved, but the item's true/false claim is supported by the verified expression and source derivation summary, so no material defect is present.

### qb5::base2::sc — pass_with_gaps (singleChoice, 3.7) — coverage: full

- used verified equations: 3.26, 3.25, 3.18
- semantic gap **semantic_unverified_derivation**: Combining the salt and temperature equations with the equation of state under κ_S = κ_T = κ gives dρ′/dt = κ∇²ρ′ (option A). (3.26, 3.25, 3.18; blocked)
- audit reason: The keyed option A is literally the kernel-verified equation (3.26), dρ′/dt = κ∇²ρ′, and the item's ρ′ = ρ − ρ0 matches the verified density split (3.18). The public stem states the Boussinesq approximation and the equal-diffusivity condition κ_S = κ_T = κ, which are the only preconditions the merged density equation relies on. Distractors B (gradient instead of Laplacian), C (no advection), and D (spurious buoyancy term) are correctly classified as false in the rationale. The combination derivation is not kernel-verified (semantic review of 3.25/3.26 is changes_requested/blocked), which is a coverage gap rather than a defect, since the keyed expression itself is verified.

### qb5::base2::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: The merged density equation dρ'/dt = κ∇²ρ' is obtained by merging the energy and salt-conservation equations with the equation of state, and is not the mass-conservation equation. (3.25, 3.26; blocked)
- audit reason: The item is a qualitative multi-choice question about the κ_S = κ_T assumption; its only formula-level content is the merged density equation dρ'/dt = κ∇²ρ', which matches kernel-verified (3.26) exactly, and the stem's premise of merging the salt and temperature equations is consistent with verified (3.25). Options A, B, C are qualitative statements about molecular vs turbulent diffusivities and the commonly adopted eddy value 10⁻² m²/s, which are not contradicted by any verified Lean record, and D is correctly classified as false since (3.26) is a density-diffusion equation, not mass conservation. No used equation has a material missing precondition (the stem states the Boussinesq setting and the κ_S = κ_T assumption under discussion), and no keyed option contradicts verified Lean. The only gap is that the merge derivation itself is not kernel-verified (semantic review changes_requested/blocked on 3.25/3.26), which is a coverage note rather than a defect in the item as written.

### c27::qb6::base1 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.18, 3.19, 3.25, 3.26
- audit gap **public_evidence_invalid**: 3.19 hk_46ac438472dc 采用体积守恒近似 div_u = 0(即 (3.19) 本身,由 |rho'| << rho0 的 Boussinesq 量级论证支持)
- audit gap **public_evidence_invalid**: 3.19 hk_270b8c03e10d `happrox : div_u = 0`, stated as an exact equality rather than an approximate relation with an error bound or small parameter.
- semantic gap **semantic_unverified_derivation**: Combining the heat and salt budgets with a linearized equation of state and equal turbulent diffusivities κ_S = κ_T = κ yields dρ′/dt = κ∇²ρ′. (3.18, 3.19, 3.25, 3.26; blocked)
- audit reason: The item's expressions match the verified equations (3.18), (3.19), (3.25) and (3.26), and the public stem states the key physical preconditions: Boussinesq with ρ0>0 and |ρ′|≪ρ0, linearized equation of state, equal turbulent diffusivities κ_S=κ_T=κ, and use of the volume-conservation continuity form. The only gaps are Lean-side formalization caveats (explicit ε parameter, scalarization) that do not change the item's answer, and the derivation is source-supported but not kernel-verified because the relevant Lean records carry changes_requested/blocked semantic status; this is a pass_with_gaps rather than a material defect.

### qb6::base1::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: Combining the heat and salt budgets into dρ'/dt = κ∇²ρ' requires κ_S = κ_T = κ; unequal molecular diffusivities do not permit the single-equation reduction, and the claim about a sum of diffusivities is false. (3.25, 3.26; blocked)
- audit reason: The item is a counterexample/T-F trap correctly identifying that the single density equation dρ'/dt = κ∇²ρ' (verified 3.26) requires equal heat and salt diffusivities κ_S = κ_T = κ, and that unequal molecular diffusivities cannot be collapsed into one κ. The item's expressions match verified (3.25) and (3.26) exactly, and the reference answer correctly states the equal-diffusivity requirement and its turbulent-eddy justification. No material missing precondition or overclaim was found; the only gap is that Lean does not prove the reduction derivation (semantic review blocked/changes_requested on 3.25/3.26), which is a coverage note, not a defect in the item's claim.

### qb6::base1::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: With κ_S = κ_T = κ, the heat and salt budgets combine with the linearized equation of state into the single density equation dρ'/dt = κ∇²ρ'. (3.25, 3.26; blocked)
- audit reason: The item's statement is the textbook reduction to the single density equation (3.26), whose expression matches the kernel-verified definitional statement exactly, and it explicitly states the equal-diffusivity condition κ_S = κ_T = κ plus the Boussinesq and linearized-EOS context. No material missing precondition or wrong expression was found. The derivation itself is not kernel-proved (3.25 is semantically blocked and the Lean records are definitional), so this is a pass with an evidence gap rather than a Lean-verified derivation.

### qb6::base1::sc — pass_with_gaps (singleChoice, 3.7) — coverage: full

- used verified equations: 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: Equal turbulent diffusivities κ_S = κ_T = κ allow the heat and salt budgets to be combined into the single density equation dρ'/dt = κ∇²ρ'. (3.25, 3.26; blocked)
- audit reason: The item is a conceptual single-choice question about the assumption enabling the single density equation (3.26). The stem states the Boussinesq approximation, constant ρ0>0, |ρ'|≪ρ0, and linearized equation of state; option B (equal diffusivities κ_S=κ_T=κ) is the correct enabling assumption, and the target equation matches verified (3.26). The Lean derivation of the combination is not kernel-verified (semantic review blocked/changes_requested on 3.25/3.26), but the item does not overclaim a Lean proof, and no material precondition, expression, or key defect exists.

### qb6::base1::mc — pass_with_gaps (multiChoice, 3.7) — coverage: full

- used verified equations: 3.18, 3.19, 3.25, 3.26
- semantic gap **semantic_unverified_derivation**: The reduction uses the volume-conservation form of the continuity equation to eliminate the divergence term in the heat budget (Option A). (3.19, 3.25; blocked)
- semantic gap **semantic_unverified_derivation**: Equal turbulent diffusivities κ_S = κ_T = κ allow the heat and salt budgets to be combined with the linearized equation of state into the single density equation dρ′/dt = κ∇²ρ′ (Option C). (3.25, 3.26; blocked)
- audit reason: The item is a qualitative multi-choice question whose keyed options A and C rest on verified equations 3.19 (volume-conservation continuity), 3.25 (heat budget) and 3.26 (density equation), with the Boussinesq split 3.18 stated in the public stem. Expressions match the verified records, the public stem states the Boussinesq approximation, ρ0>0, |ρ′|≪ρ0 and the diffusivities κ_T, κ_S, and the key correctly classifies B (unequal diffusivities prevent the reduction) and D (linearized EOS is required) as false. The only gaps are that the Lean records for 3.19/3.25/3.26 carry changes_requested semantic status and the combination step is source-supported rather than kernel-proved, which is a pass_with_gaps evidence limitation, not a material defect in the item as written.

### c27::qb6::base2 — pass_with_gaps (qa, 3.7) — coverage: full

- used verified equations: 3.18, 3.19, 3.21, 3.22, 3.23, 3.24
- audit gap **public_evidence_invalid**: 3.19 hk_46ac438472dc 采用体积守恒近似 div_u = 0(即 (3.19) 本身,由 |rho'| << rho0 的 Boussinesq 量级论证支持)
- audit gap **public_evidence_invalid**: 3.21 hk_7e9c0e29f4f9 rho0 != 0
- audit gap **public_evidence_invalid**: 3.22 hk_c22a25e3fafa rho0 != 0
- audit gap **public_evidence_invalid**: 3.24 hk_0f4f04f90cad rho0 != 0
- semantic gap **semantic_unverified_derivation**: Because the original total density and total pressure no longer appear in the reduced equations, the primes on ρ′ and p′ can be dropped without ambiguity. (3.18, 3.19, 3.21, 3.22, 3.23, 3.24; changes_requested)
- audit reason: The item is a qualitative statement of the Boussinesq replacement rule and the prime-dropping convention. The verified equations 3.18, 3.19, 3.21, 3.22, 3.23, and 3.24 consistently support the stated use of ρ0 in the pressure-gradient terms, ρ′ in the buoyancy term, and p′ in the perturbation pressure. The public stem states the constant reference density ρ0>0 and the smallness condition |ρ′|≪ρ0, so the relevant denominator and Boussinesq preconditions are present. The Lean records are definitional rather than derivational, but the item does not overclaim a kernel-verified derivation; no material defect is present.

### qb6::base2::trap — pass_with_gaps (counterexample, 3.7) — coverage: full

- used verified equations: 3.18, 3.23, 3.24
- audit gap **public_evidence_invalid**: 3.24 hk_0f4f04f90cad rho0 != 0
- semantic gap **semantic_unverified_derivation**: Splitting ρ = ρ0 + ρ′ in the gravitational term −ρg gives −ρ0g − ρ′g; the ρ0g part is absorbed into the hydrostatic reference pressure p0(z), leaving −ρ′g as the buoyancy force, so replacing ρ by ρ0 in front of g would eliminate buoyancy. (3.18, 3.23, 3.24; changes_requested)
- audit reason: The item is a counterexample/trap item asserting that the Boussinesq approximation replaces ρ by ρ0 everywhere including in front of g. The verified equations 3.18 (density split), 3.23 (hydrostatic pressure splitting), and 3.24 (z-momentum with buoyancy term −ρ′g/ρ0) directly support the reference answer's correction: the density perturbation must be retained in front of g to produce buoyancy. The public stem states ρ0 > 0 and the hydrostatic reference pressure condition, so the nonzero-denominator and reference-state preconditions are satisfied. No material missing precondition, wrong expression, or overclaim was found; the only gap is that the Lean records are definitional and the derivation is not kernel-verified, which is a coverage note rather than a defect.

### qb6::base2::tf — pass_with_gaps (trueFalse, 3.7) — coverage: full

- used verified equations: 3.18, 3.23, 3.24
- audit gap **public_evidence_invalid**: 3.24 hk_0f4f04f90cad rho0 != 0
- semantic gap **semantic_unverified_derivation**: After the original total density and total pressure have been eliminated, it is customary to drop the primes so that ρ and p denote perturbation density and perturbation (dynamic) pressure, with total pressure entering only through the equation of state. (3.18, 3.23, 3.24; changes_requested)
- audit reason: The item is a qualitative true/false statement about the notational convention of dropping primes in the Boussinesq equations. The verified Lean records 3.18 (ρ = ρ0 + ρ′), 3.23 (p = p0 + p′), and 3.24 (z-momentum containing only p′ and ρ′) confirm that the reduced equations contain only perturbation variables, so the keyed answer true is consistent. The public statement states ρ0 > 0 and |ρ′| ≪ ρ0, covering the relevant denominator/smallness conditions; the remaining source-unclear hypotheses for 3.18 are quantitative formalization caveats not used by this qualitative claim. No material defect found.

### qb6::base2::sc — pass_with_gaps (singleChoice, 3.7) — coverage: full

- used verified equations: 3.18, 3.19, 3.21, 3.22, 3.24, 3.26
- semantic gap **semantic_unverified_derivation**: The density perturbation is retained in front of gravitational acceleration (buoyancy term) and in the energy equation, which becomes a density equation. (3.24, 3.26; changes_requested)
- semantic gap **semantic_unverified_derivation**: The horizontal momentum equations use ρ0 as the inertial factor and the continuity equation reduces to volume-conservation form with no density perturbation. (3.19, 3.21, 3.22; changes_requested)
- audit reason: The item is a qualitative single-choice question about where the Boussinesq density perturbation is retained. The keyed option B is directly supported by verified equations (3.24) (buoyancy term −ρ′g/ρ0) and (3.26) (density diffusion equation), while the distractors are correctly classified using verified (3.19), (3.21), and (3.22), which contain no ρ′. The public stem states the Boussinesq approximation, constant ρ0>0, and |ρ′|≪ρ0, covering the relevant nonzero-denominator and smallness conditions. No material expression, precondition, or key-uniqueness defect was found; the only gaps are Lean proof-structure caveats and the fact that the Lean records are definitional rather than derivational, which do not affect this qualitative item.

### c28::qb1::base — pass_with_gaps (qa, 3.8) — coverage: full

- used verified equations: 3.27, 3.28
- audit gap **public_evidence_invalid**: 3.28 hk_bcdf3e06ee57 The dependence of T, u, v, w, and κ_T on (t, x, y, z) and the required differentiability are omitted.
- semantic gap **semantic_unverified_derivation**: Using volume conservation, the advective terms in (3.27) can be rewritten as ∂(uT)/∂x+∂(vT)/∂y+∂(wT)/∂z, and the diffusive terms as the corresponding divergences, yielding (3.28) and q=(uT,vT,wT)−κ_T∇T. (3.27, 3.28; blocked)
- audit reason: The item uses verified equations (3.27) and (3.28), and its displayed advection-diffusion and conservative forms match the verified raw expressions. The public stem states the Boussinesq/volume-conservation setting, constant κ_T, and sufficient smoothness needed for the manipulation. The derivation is source-supported but not kernel-verified as a derivation because the relevant Lean records are definitional and (3.28) has blocked semantic review; this is an evidence gap, not a defect in the item's mathematical claim.

### c28::qb1::trap — pass_with_gaps (counterexample, 3.8) — coverage: full

- used verified equations: 3.27, 3.28
- semantic gap **semantic_unverified_derivation**: Starting from (3.27) and using volume conservation, the advective terms become ∂(uT)/∂x+∂(vT)/∂y+∂(wT)/∂z, and moving κ_T∇²T to the left gives minus signs on the diffusive divergence terms, so the plus-sign version in the stem is false. (3.27, 3.28; blocked)
- audit reason: The item uses kernel-verified equations (3.27) and (3.28). Its starting advection–diffusion equation matches (3.27), and its corrected conservative form matches (3.28) with the required minus signs on the diffusive divergence terms; the stem's plus-sign version is correctly identified as false. The public stem states the Boussinesq/constant-ρ0, volume-conservation, and constant-κ_T conditions. The Lean records are definitional scalar abstractions with semantic review blocked/changes_requested, so the derivation is not kernel-verified, but the item's sign-correction claim is supported by the source and does not overclaim Lean proof. No material defect found.

### c28::qb1::tf — fail (trueFalse, 3.8) — coverage: full

- used verified equations: 3.27, 3.28
- **material/missing_premise**: The equivalence claim relies on the product rule ∂(uT)/∂x = u∂T/∂x + T∂u/∂x and on ∇·(κ_T∇T) = κ_T∇²T, which require T and (u,v,w) to be sufficiently smooth (C¹ for the product rule, C² for the Laplacian identity). The public statement does not state any smoothness/differentiability condition, and the Lean records for (3.27)/(3.28) explicitly note that derivatives are primitive scalars with no differentiability encoded (semantic review changes_requested/blocked). → fix: Add to the statement: 'Assume T and (u,v,w) are sufficiently smooth (C² in space, C¹ in time) so that the product rule and ∇·(κ_T∇T)=κ_T∇²T apply.'
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.27): The Laplacian and each first partial derivative are taken as primitive independent scalar parameters rather than derived from a differentiable field T. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.28): The dependence of T, u, v, w, and κ_T on (t, x, y, z) and the required differentiability are omitted. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Under volume conservation and constant κ_T, the advective temperature equation (3.27) is mathematically equivalent to ∂T/∂t + ∇·[(uT,vT,wT) − κ_T∇T] = 0, i.e. (3.28). (3.27, 3.28; blocked)
- suggested fix: State in the public statement that T and (u,v,w) are sufficiently smooth (e.g. C² in space and C¹ in time) so that the product rule and ∇·(κ_T∇T)=κ_T∇²T hold; then the true/false key of true is fully supported.
- audit reason: The item uses verified equations (3.27) and (3.28); the expressions match the kernel-verified raw_latex exactly, and the algebraic equivalence (product rule plus constant-κ_T Laplacian identity) is correct. However, the equivalence derivation requires differentiability/smoothness of T and (u,v,w), which is neither stated in the public statement nor encoded in the Lean records (both flagged changes_requested/blocked precisely because derivatives are primitive scalars). Under the strict public-contract policy this missing smoothness premise is material, so the item fails as written.

### c28::qb1::sc — pass_with_gaps (singleChoice, 3.8) — coverage: full

- used verified equations: 3.27, 3.28
- semantic gap **semantic_unverified_derivation**: With q = (uT,vT,wT) − κ_T∇T, the equation ∂T/∂t + ∇·q = 0 reproduces the temperature equation (3.27) under volume conservation and constant κ_T. (3.27, 3.28; blocked)
- audit reason: The item uses verified equations (3.27) and (3.28). The keyed option B, q = (uT,vT,wT) − κ_T∇T, expands under constant κ_T and volume conservation to exactly (3.28), and the stem publicly states the Boussinesq approximation, constant ρ0, volume conservation, and constant κ_T. The distractors are correctly classified (A has the wrong diffusive sign, C reverses the advective flux, D omits the factor T). The only Lean caveats are proof-structure/smoothness notes that do not affect the flux identification, and the derivation is not claimed to be kernel-proved.

### c28::qb1::mc — pass_with_gaps (multiChoice, 3.8) — coverage: full

- used verified equations: 3.27, 3.28
- semantic gap **semantic_unverified_derivation**: Under volume conservation, the advective term u∂T/∂x+v∂T/∂y+w∂T/∂z equals ∂(uT)/∂x+∂(vT)/∂y+∂(wT)/∂z, so the advective flux is (uT,vT,wT) and the conservative form is algebraically equivalent to (3.27). (3.27, 3.28; blocked)
- semantic gap **semantic_unverified_derivation**: The diffusive flux is −κ_T∇T (option B's +κ_T∇T is false). (3.28; blocked)
- audit reason: The item uses verified equations (3.27) and (3.28); the stem reproduces (3.27) exactly and the flux decomposition q = (uT,vT,wT) − κ_T∇T expands to (3.28) with the correct signs, so keyed options A and C are correct and B, D are correctly classified as false. The public stem states the Boussinesq/constant-ρ0 setting, volume conservation, and constant κ_T, which are the conditions the rewriting relies on; the only unstated item is smoothness for the product rule, a standard background condition that does not change the answer. The Lean records for 3.27/3.28 are definitional with semantic review blocked, so the derivation is source-supported but not kernel-proved — a gap, not a defect. No material wrong expression, missing premise, or key ambiguity found.

### c28::qb2::base1 — pass_with_gaps (qa, 3.8) — coverage: full

- used verified equations: 3.29, 3.30
- semantic gap **semantic_unverified_derivation**: Integrating ∂T/∂t + ∇·q = 0 over a fixed volume V and applying the divergence theorem to q gives d/dt∫_V T dV + ∫_S q·n dS = 0, so the rate of change of volume-integrated temperature is determined entirely by the net surface flux. (3.29, 3.30; blocked)
- audit reason: The item states the divergence theorem exactly as verified equation 3.29 and the integrated conservation law exactly as verified equation 3.30, with the fixed-volume, outward-normal, conservative-flux-form and dV = dx dy dz conditions stated publicly in the stem and assumptions. No expression mismatch, missing material precondition, or overclaim is present; the only gap is that Lean records 3.29/3.30 definitionally (semantic review blocked) rather than proving the integration step, which the harness should mark as pass_with_gaps.

### qb2::base1::trap — pass_with_gaps (counterexample, 3.8) — coverage: full

- used verified equations: 3.29, 3.30
- semantic gap **semantic_unverified_derivation**: Integrating ∂T/∂t + ∇·q = 0 over a fixed volume and applying the divergence theorem gives d/dt ∫_V T dV + ∫_S q·n dS = 0, so the rate of change equals minus the outward flux. (3.29, 3.30; blocked)
- audit reason: The item is a sign-trap counterexample using the verified divergence theorem (3.29) and integrated conservation equation (3.30). The reference answer correctly identifies the proposed statement's sign error and states the verified relation d/dt∫_V T dV + ∫_S q·n dS = 0. The public stem states the fixed volume, closed surface, outward normal, and conservative flux form needed for the argument. No material missing precondition or expression mismatch was found; the only gap is that Lean does not prove the derivation itself, which is a semantic-evidence gap rather than an item defect.

### qb2::base1::tf — pass_with_gaps (trueFalse, 3.8) — coverage: full

- used verified equations: 3.28, 3.29, 3.30
- semantic gap **semantic_unverified_derivation**: Integrating ∂T/∂t + ∇·q = 0 over a fixed volume and applying the divergence theorem gives d/dt ∫_V T dV + ∫_S q·n dS = 0. (3.28, 3.29, 3.30; blocked)
- audit reason: The item uses verified equations (3.28), (3.29), and (3.30). The conservative form, divergence theorem with outward normal, and integrated balance all match the verified expressions, and the item correctly notes that the source's dV typo is a typographical error. The only gaps are Lean formalization-structure caveats and the fact that the derivation is not kernel-verified as a derivation, neither of which makes the true/false statement defective.

### qb2::base1::sc — pass_with_gaps (singleChoice, 3.8) — coverage: full

- used verified equations: 3.29, 3.30
- semantic gap **semantic_unverified_derivation**: Integrating ∂T/∂t + ∇·q = 0 over a fixed volume and applying the divergence theorem gives d/dt ∫_V T dV + ∫_S q·n dS = 0 (option B). (3.29, 3.30; blocked)
- audit reason: The item uses the verified integrated conservation statement (3.30) and the divergence theorem (3.29). Option B matches (3.30) exactly in sign and in the placement of the volume and surface integrals, and the rationale correctly classifies A (wrong sign), C (volume integral of q·n), and D (reversed roles). The public stem states the fixed volume, closed surface with outward normal, and the conservative flux form, so no material precondition is missing. The derivation chain is source-supported but not kernel-verified because (3.29) is semantically blocked; this is an evidence gap, not a defect in the item.

### qb2::base1::mc — pass_with_gaps (multiChoice, 3.8) — coverage: full

- used verified equations: 3.29, 3.30
- semantic gap **semantic_unverified_derivation**: Integrating ∂T/∂t + ∇·q = 0 over fixed V and applying the divergence theorem gives d/dt ∫_V T dV + ∫_S q·n dS = 0. (3.29, 3.30; blocked)
- audit reason: The item uses verified equations (3.29) and (3.30). Option A correctly states the divergence theorem, option C matches the verified integrated conservation equation with the correct sign, option B is correctly identified as having the wrong sign, and option D correctly gives dV = dx dy dz (the printed dt in the source is a typo). The public stem states the fixed volume, closed surface, outward normal, and conservative equation, so no material precondition is missing. The derivation is source-supported but not kernel-verified as a derivation (3.29 is blocked), which is a gap rather than a defect.

### c28::qb2::base2 — pass_with_gaps (qa, 3.8) — coverage: full

- used verified equations: 3.28, 3.30
- semantic gap **semantic_unverified_derivation**: Because the fixed-volume evolution equation involves only the surface flux, knowing the flux values on the closed surface is sufficient to compute the evolution of the average temperature inside the volume without knowing the detailed interior temperature distribution. (3.30; passed)
- audit reason: The item uses the verified conservative temperature equation 3.28 and integrated conservation equation 3.30. Its flux decomposition q=(uT,vT,wT)-κ_T∇T and its fixed-volume balance d/dt∫_V T dV+∫_S q·n dS=0 match the verified expressions. The public assumptions state the Boussinesq setting, fixed volume, closed surface, outward normal, and thermal diffusivity; the remaining Lean formalization caveats do not affect the qualitative conclusion. No material defect or overclaim was found.

### qb2::base2::trap — pass_with_gaps (counterexample, 3.8) — coverage: full

- used verified equations: 3.28
- semantic gap **semantic_unverified_derivation**: The diffusive (conductive) flux is -κ_T∇T, with a minus sign so heat flows down the temperature gradient; the proposed +κ_T∇T is wrong. (3.28; blocked)
- audit reason: The item is a counterexample trap asserting the diffusive flux is +κ_T∇T; the reference answer correctly rejects this and states q = (uT,vT,wT) - κ_T∇T. This matches the kernel-verified equation (3.28), whose diffusive terms carry minus signs (-∂(κ_T∂T/∂x)/∂x etc.). The item's assumptions (Boussinesq, conservative flux form, κ_T thermal diffusivity, conductive down-gradient flux) are stated in the public assumptions and are consistent with the verified record. The only Lean caveats are proof-structure abstractions (scalar-parameter divergence terms, omitted differentiability) that the item does not rely on, so no material defect exists.

### qb2::base2::mc — pass_with_gaps (multiChoice, 3.8) — coverage: full

- used verified equations: 3.28, 3.30
- semantic gap **semantic_unverified_derivation**: Integrating the conservative equation over the fixed volume and applying the divergence theorem gives d/dt∫_V T dV + ∫_S q·n dS = 0, so the evolution of the volume-average temperature depends only on surface flux values. (3.28, 3.30; blocked)
- audit reason: The item uses the verified conservative flux form (3.28) and the verified integrated conservation law (3.30). Option A correctly identifies the advective flux (uT,vT,wT); option B is wrong because the diffusive flux is −κ_T∇T; options C and D are correctly classified since (3.30) shows the volume-average evolution depends only on the surface flux. The stem states the fixed volume, closed surface with outward normal, and the conservative Boussinesq equation, so no material precondition is missing. The only gap is that the integration step from (3.28) to (3.30) is not kernel-verified as a derivation (3.28/3.29 semantic review blocked), which is an evidence gap, not a defect.

### c29::qb1::base — pass_with_gaps (qa, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- audit gap **public_evidence_invalid**: 3.34 hk_adcafda9cd29 dx != 0
- audit gap **public_evidence_invalid**: 3.35 hk_ceb574b3d1bc dx != 0
- semantic gap **semantic_unverified_derivation**: Integrating ∂T/∂t + ∂q/∂x = 0 over the cell gives d/dt∫T dx + q_{i+1/2} − q_{i-1/2} = 0, and dividing by Δx_i with the cell-average definition yields dT̄_i/dt + (q_{i+1/2} − q_{i-1/2})/Δx_i = 0. (3.31, 3.33, 3.34, 3.35; blocked)
- audit reason: The item uses verified equations 3.31–3.35, and every displayed expression matches the kernel-verified raw LaTeX exactly (signs, factors, and the flux difference). The only Lean-required side condition, Δx_i ≠ 0, is stated publicly and more strongly as Δx_i = x_{i+1/2} − x_{i-1/2} > 0. The remaining source-unclear hypotheses are Lean proof-structure caveats about scalar parameters, not scientific preconditions, and are marked not applicable. The derivation is source-supported but not kernel-verified as a derivation (semantic reviews changes_requested/blocked), which is a coverage gap rather than a defect in the item's claim.

### c29::qb1::trap — pass_with_gaps (counterexample, 3.9) — coverage: full

- used verified equations: 3.31, 3.33, 3.34, 3.35
- audit gap **required_hypothesis_unchecked**: 3.33 hk_a246fe44e001 Interpreting `dint` as denoting `d/dt ∫_{x_{i-1/2}}^{x_{i+1/2}} T dx`; this interpretation is not encoded in Lean.
- audit gap **required_hypothesis_unchecked**: 3.33 hk_f81dacc279e2 Treating both cell-face heat fluxes as unconstrained real scalars with no formal link to temperature, position, time, or cell index.
- semantic gap **semantic_unverified_derivation**: Exact integration of ∂T/∂t + ∂q/∂x = 0 over the cell gives d/dt∫T dx + q_{i+1/2} − q_{i-1/2} = 0, and dividing by Δx_i with the cell-average definition gives dT̄_i/dt + (q_{i+1/2} − q_{i-1/2})/Δx_i = 0. (3.31, 3.33, 3.34, 3.35; blocked)
- audit reason: The item is a counterexample trap asserting the incorrect sum q_{i+1/2} + q_{i-1/2} in the cell-average balance. The reference answer correctly identifies the flaw and states the verified difference form (3.35), which matches the kernel-verified Lean expression exactly; the integrated form (3.33) and cell-average definition (3.34) also match. The cell width is stated as positive in the public stem, covering the nonzero-denominator side condition. The only gap is that the derivation chain is not kernel-verified under semantically reviewed formalizations (semantic_status changes_requested/blocked), which is a coverage gap rather than a defect in the item's claim.

### c29::qb1::tf — pass_with_gaps (trueFalse, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- audit gap **public_evidence_invalid**: 3.34 hk_adcafda9cd29 dx != 0
- audit gap **public_evidence_invalid**: 3.35 hk_ceb574b3d1bc dx != 0
- semantic gap **semantic_unverified_derivation**: Integrating ∂q/∂x over the cell gives q_{i+1/2} − q_{i−1/2}; dividing by Δx_i and using the cell-average definition yields dT̄_i/dt + (q_{i+1/2} − q_{i−1/2})/Δx_i = 0. (3.31, 3.33, 3.34, 3.35; blocked)
- audit reason: The item is a true/false statement asserting the standard finite-volume identity: integrating ∂q/∂x over the cell gives q_{i+1/2} − q_{i−1/2}, and dividing by Δx_i with the cell-average definition yields dT̄_i/dt + (q_{i+1/2} − q_{i−1/2})/Δx_i = 0. This matches verified equations 3.31, 3.32, 3.33, 3.34 and 3.35 exactly, and the public statement explicitly gives Δx_i > 0, satisfying the nonzero-denominator side condition. The derivation is source-supported but not kernel-proved (semantic reviews are changes_requested and the Lean records are definitional), which is a gap rather than a defect; no overclaim is made since the item only states the identity. Key = true is correct.

### c29::qb1::sc — pass_with_gaps (singleChoice, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- audit gap **public_evidence_invalid**: 3.32 hk_2993e6fdc287 Tx is modeled as an independent real argument rather than as the partial derivative of a differentiable field T.
- audit gap **public_evidence_invalid**: 3.34 hk_adcafda9cd29 dx != 0
- audit gap **public_evidence_invalid**: 3.35 hk_ceb574b3d1bc dx != 0
- semantic gap **semantic_unverified_derivation**: Exact integration of ∂T/∂t + ∂q/∂x = 0 over the cell gives d/dt∫T dx + q_{i+1/2} − q_{i-1/2} = 0, and dividing by Δx_i with T̄_i = (1/Δx_i)∫T dx gives dT̄_i/dt + (q_{i+1/2} − q_{i-1/2})/Δx_i = 0 (option B). (3.31, 3.33, 3.34, 3.35; blocked)
- audit reason: The item uses verified equations 3.31, 3.32, 3.33, 3.34 and 3.35; the stem's PDE, flux, cell-average definition and the keyed option B all match the verified raw_latex exactly, including the flux difference q_{i+1/2} − q_{i-1/2} and the 1/Δx_i factor. The only Lean side condition (Δx_i ≠ 0) is satisfied by the public stem's 'width Δx_i > 0'. The distractors A (sum), C (sign) and D (Δx_i²) are correctly identified as false in the rationale. The derivation is not kernel-proved (definitional records, semantic review changes_requested), but the item asserts no stronger claim than the verified expression of (3.35), so this is an evidence gap rather than a defect.

### c29::qb1::mc — pass_with_gaps (multiChoice, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- audit gap **public_evidence_invalid**: 3.33 hk_a246fe44e001 Interpreting `dint` as denoting `d/dt ∫_{x_{i-1/2}}^{x_{i+1/2}} T dx`; this interpretation is not encoded in Lean.
- semantic gap **semantic_unverified_derivation**: Integrating ∂T/∂t + ∂q/∂x = 0 over the cell gives d/dt∫T dx + q_{i+1/2} − q_{i−1/2} = 0 (option A). (3.31, 3.33; changes_requested)
- semantic gap **semantic_unverified_derivation**: Dividing the integrated balance by Δx_i and using T̄_i = (1/Δx_i)∫T dx gives dT̄_i/dt + (q_{i+1/2} − q_{i−1/2})/Δx_i = 0 (option C). (3.33, 3.34, 3.35; blocked)
- audit reason: The item uses verified equations (3.31), (3.32), (3.33), (3.34) and (3.35). Option A reproduces the verified integrated balance (3.33) exactly, option C reproduces the verified cell-average balance (3.35) exactly, and option D correctly identifies the advective and diffusive parts of the verified flux (3.32); option B's sum is the intended false distractor and the rationale classifies all four options correctly. The only Lean-required side condition (Δx_i ≠ 0) is satisfied by the public stem's statement of a cell of width Δx_i > 0, and the remaining source-unclear hypotheses are pure Lean modeling/proof-structure caveats that the item does not rely on. The Leibniz/division derivations are not kernel-verified, but the item asserts only the resulting textbook balances, which are themselves kernel-verified expressions, so this is a tracked evidence gap rather than a defect.

### c29::qb2::base — pass_with_gaps (qa, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- audit gap **required_hypothesis_unchecked**: 3.32 hk_79ac3562c29c All quantities are modeled as unstructured real scalars, omitting the source's T = T(x,t) field dependence.
- audit gap **required_hypothesis_unchecked**: 3.32 hk_2993e6fdc287 Tx is modeled as an independent real argument rather than as the partial derivative of a differentiable field T.
- audit gap **required_hypothesis_unchecked**: 3.32 hk_212f58362c34 For rfl to prove the displayed equivalence, gfd03_eq32 must have a transparent definition equal to q = u * T - kappa * Tx; its declaration is not included in the audit material.
- audit gap **required_hypothesis_unchecked**: 3.33 hk_a246fe44e001 Interpreting `dint` as denoting `d/dt ∫_{x_{i-1/2}}^{x_{i+1/2}} T dx`; this interpretation is not encoded in Lean.
- audit gap **required_hypothesis_unchecked**: 3.33 hk_f81dacc279e2 Treating both cell-face heat fluxes as unconstrained real scalars with no formal link to temperature, position, time, or cell index.
- semantic gap **semantic_unverified_derivation**: Integrating the conservative equation (3.31) with flux (3.32) exactly over the cell yields the exact but unclosed balance (3.35), which mixes the cell average with interface fluxes depending on local continuous values. (3.31, 3.32, 3.33, 3.34, 3.35; blocked)
- audit reason: The item uses verified equations (3.31)–(3.35) with expressions matching the Lean raw_latex exactly, including the cell-average definition and the finite-volume balance. The only Lean-required side condition is Δx_i ≠ 0, which is implicit in the stated cell width and does not affect the qualitative claim. The item's claim is qualitative (exactness of the integrated balance and unclosedness due to local interface fluxes) and is supported by the source derivation summaries; it does not assert a Lean-proved derivation, so the changes_requested semantic status of the definitional records is not a material defect.

### c29::qb2::trap — pass_with_gaps (counterexample, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- semantic gap **semantic_unverified_derivation**: Exact integration of the conservation law over the cell gives the exact relation dT̄_i/dt + (q_{i+1/2} − q_{i−1/2})/Δx_i = 0, but this relation is not closed because the interface fluxes depend on local continuous temperature values not recoverable from the cell average. (3.31, 3.32, 3.33, 3.34, 3.35; blocked)
- audit reason: The item uses verified equations 3.31–3.35, and all displayed expressions match the kernel-verified raw LaTeX exactly. The central claim—that exact cell integration yields an exact but unclosed relation because interface fluxes depend on local continuous values—is supported by the source and derivation summaries and is not contradicted by Lean. The only missing Lean side condition is Δx_i ≠ 0, which is a harmless denominator caveat for this qualitative counterexample and does not affect the truth of the keyed claim. No material defect or overclaim is present.

### c29::qb2::tf — pass_with_gaps (trueFalse, 3.9) — coverage: full

- used verified equations: 3.35, 3.33, 3.34, 3.31, 3.32
- semantic gap **semantic_unverified_derivation**: The cell equation dT̄_i/dt + (q_{i+1/2} − q_{i−1/2})/Δx_i = 0 results from exact integration of ∂T/∂t + ∂q/∂x = 0 over the cell, so it carries no discretization error. (3.31, 3.33, 3.34, 3.35; blocked)
- semantic gap **semantic_unverified_derivation**: The equation is exact but not closed, because the interface fluxes q_{i±1/2} depend on the local continuous temperature field while the equation involves only the cell average T̄_i. (3.32, 3.34, 3.35; blocked)
- audit reason: The T/F statement reproduces the verified finite-volume cell balance 3.35 exactly, and its rationale correctly rests on the verified local balance 3.31, the integrated balance 3.33, the cell-average definition 3.34, and the local flux 3.32. The claim that the equation is exact (no discretization error from integration) but unclosed (fluxes are local quantities while the equation is for the cell average) is supported by the source derivation summaries and is not contradicted by any Lean record. The only Lean-required side conditions are Δx_i ≠ 0, which are implicit in the cell width and do not affect the truth of the qualitative exactness/closure claim. The derivation is not kernel-proved (semantic reviews are changes_requested and the Leibniz step is unformalized), so this is a pass with an evidence gap rather than a Lean-verified derivation.

### c29::qb2::sc — pass_with_gaps (singleChoice, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- audit gap **public_evidence_invalid**: 3.33 hk_f81dacc279e2 Treating both cell-face heat fluxes as unconstrained real scalars with no formal link to temperature, position, time, or cell index.
- semantic gap **semantic_unverified_derivation**: Exact integration of ∂T/∂t + ∂q/∂x = 0 over the cell gives dT̄_i/dt + (q_{i+1/2} − q_{i−1/2})/Δx_i = 0, which is exact but unclosed because the interface fluxes depend on the local continuous field. (3.31, 3.32, 3.33, 3.34, 3.35; blocked)
- audit reason: The item uses the verified local balance (3.31), flux definition (3.32), integrated balance (3.33), cell average (3.34), and finite-volume balance (3.35), and all displayed expressions match the verified formulas. The keyed option B correctly distinguishes exact integration from closure: the cell equation is exact but contains interface fluxes depending on the local continuous field, so they must be approximated from averages. The distractors are correctly classified, and no material missing precondition or overclaim affects the answer. The Lean derivation is not semantically verified as a proof, but the item does not claim Lean proved it; the qualitative claim is supported by the source and verified expressions.

### c29::qb2::mc — pass_with_gaps (multiChoice, 3.9) — coverage: full

- used verified equations: 3.31, 3.32, 3.33, 3.34, 3.35
- audit gap **required_hypothesis_unchecked**: 3.32 hk_79ac3562c29c All quantities are modeled as unstructured real scalars, omitting the source's T = T(x,t) field dependence.
- audit gap **required_hypothesis_unchecked**: 3.32 hk_2993e6fdc287 Tx is modeled as an independent real argument rather than as the partial derivative of a differentiable field T.
- audit gap **required_hypothesis_unchecked**: 3.32 hk_212f58362c34 For rfl to prove the displayed equivalence, gfd03_eq32 must have a transparent definition equal to q = u * T - kappa * Tx; its declaration is not included in the audit material.
- audit gap **required_hypothesis_unchecked**: 3.33 hk_a246fe44e001 Interpreting `dint` as denoting `d/dt ∫_{x_{i-1/2}}^{x_{i+1/2}} T dx`; this interpretation is not encoded in Lean.
- audit gap **required_hypothesis_unchecked**: 3.33 hk_f81dacc279e2 Treating both cell-face heat fluxes as unconstrained real scalars with no formal link to temperature, position, time, or cell index.
- semantic gap **semantic_unverified_derivation**: Exact integration of ∂T/∂t + ∂q/∂x = 0 over the cell gives dT̄_i/dt + (q_{i+1/2} − q_{i−1/2})/Δx_i = 0, which is exact but unclosed because the interface fluxes depend on the local continuous field. (3.31, 3.32, 3.33, 3.34, 3.35; blocked)
- audit reason: The item uses verified equations (3.31)–(3.35), and all displayed expressions match the Lean raw formulas. The keyed options A, C, and D correctly distinguish exactness of the integrated balance from its unclosed interface fluxes and lost sub-grid information; B is correctly rejected. The only unstated Lean side condition is Δx_i ≠ 0, which is implicit in the stated cell width and does not affect the qualitative key.

### c29::qb3::base1 — pass_with_gaps (qa, 3.9) — coverage: full

- used verified equations: 044, 3.36, 3.37
- semantic gap **semantic_unverified_derivation**: Dividing the exact cell balance by Δt_n and using the definition of the time-averaged flux yields (3.37), which remains exact until a flux scheme is introduced. (044, 3.36, 3.37; changes_requested)
- audit reason: The item uses verified equations 044, 3.36 and 3.37, and its displayed expressions match the Lean raw_latex exactly (signs, 1/Δx_i and 1/Δt_n factors). The public stem states the cell width Δx_i and the time interval length Δt_n, covering the nonzero-denominator conditions flagged in the semantic reviews. The asserted derivation is a direct algebraic rewriting of the exact cell balance using the definition of the time-averaged flux, and the claim that the equation stays exact until a flux scheme is introduced is consistent with the definitional Lean records. No material defect found; the only gap is that Lean does not formally prove the derivation step, which is a pass_with_gaps note rather than a failure.

### qb3::base1::trap — pass_with_gaps (counterexample, 3.9) — coverage: full

- used verified equations: 3.36, 3.37, 044
- audit gap **public_evidence_invalid**: 3.36 hk_32fdf1471d24 No explicit extra hypothesis is added, but universal real division implicitly includes the degenerate dtn = 0 case absent from the source.
- semantic gap **semantic_unverified_derivation**: Substituting the definition of the time-averaged flux into the exact time-integrated cell balance and dividing by Δt_n yields the discrete averaged-quantity equation, which is still exact; no discretization approximation is introduced at this step. (3.36, 3.37, 044; changes_requested)
- suggested fix: Optionally state Δx_i ≠ 0 (and Δt_n > 0) explicitly in the public stem to match the Lean side conditions; no mathematical change is required.
- audit reason: The item's claim is a false-premise counterexample built on verified equations 3.36 (definition of the time-averaged flux), 3.37 (discrete balance with time-averaged fluxes) and 044 (time-integrated cell balance). All three expressions match the verified raw LaTeX exactly, and the reference answer's correction — that ∫q dt = Δt_n q̂ is an exact identity so the equation is still exact, with approximation entering only when q̂ is expressed via a flux scheme — is mathematically sound. The only unstated conditions are nonzero Δx_i (and Δt_n, which is stated as >0); these are harmless denominator side conditions that cannot change the truth of the claim, so they are minor. The derivation is not kernel-verified as a derivation (semantic review changes_requested), but the item does not overclaim Lean proof, so this is a gap rather than a defect.

### qb3::base1::tf — fail (trueFalse, 3.9) — coverage: full

- used verified equations: 3.37, 3.36, 044
- **material/missing_premise**: The statement divides by Δt_n and by Δx_i but never states Δt_n ≠ 0 or Δx_i ≠ 0 (or 0 < Δx_i). The Lean records for 044, 3.36 and 3.37 flag these as required/undisclosed conditions (hk_1fbd9a3d0d8e, hk_32fdf1471d24), and the item's own assumption list mentions only Δt_n > 0 in metadata, not in the public statement. Under the strict public-contract policy, writing 1/Δt_n and 1/Δx_i is not a statement of nonvanishing, so the claim 'exact as written' is not well-posed in the allowed degenerate case. → fix: Add to the public statement: 'with Δt_n > 0 and Δx_i ≠ 0 (cell width positive)'.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (044): Require the finite-cell width to be positive, or at minimum nonzero: 0 < dx (or dx ≠ 0), so division by Δx_i is faithful to the source. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.36): No explicit extra hypothesis is added, but universal real division implicitly includes the degenerate dtn = 0 case absent from the source. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: The equation (3.37) is exact as written (obtained from the exact time-integrated cell balance by the exact identity ∫q dt = Δt_n q̂ and division by Δt_n), and becomes a discretized scheme only once q̂ is approximated in terms of the cell averages T̄. (3.37, 3.36, 044; changes_requested)
- suggested fix: State in the public stem: 'Assume Δt_n > 0 and Δx_i ≠ 0 (positive cell width).' Then the exactness claim is well-posed and the item can pass.
- audit reason: The item's expressions match the verified Lean records exactly: (3.37) and (3.36) are reproduced verbatim, and the exactness claim is consistent with the verified undivided balance (044) plus the exact identity ∫q dt = Δt_n q̂. However, the public statement divides by Δt_n and Δx_i without stating Δt_n ≠ 0 or Δx_i ≠ 0, which the Lean records flag as required/undisclosed conditions (hk_1fbd9a3d0d8e, hk_32fdf1471d24); under the strict public-contract policy this is a material missing premise. The derivation is source-supported but not kernel-verified (all three records are changes_requested), which is an evidence gap rather than an overclaim. Fixing the statement to include the nonzero time step and cell width would make the item pass.

### qb3::base1::sc — pass_with_gaps (singleChoice, 3.9) — coverage: full

- used verified equations: 044, 3.36, 3.37
- semantic gap **semantic_unverified_derivation**: Substituting the exact identity ∫_{t^n}^{t^{n+1}} q dt = Δt_n q-hat into the cell balance (044) yields the exact averaged equation (3.37); discretization error enters only when q-hat is approximated as a function of the cell averages T-bar. (044, 3.36, 3.37; changes_requested)
- suggested fix: Optionally state Δx_i > 0 and Δt_n > 0 explicitly in the stem for full fidelity with the Lean side conditions.
- audit reason: The item uses the verified finite-volume balance (044), the time-averaged flux definition (3.36) and the averaged discrete balance (3.37), and all three expressions match the Lean raw_latex exactly. The keyed option A is literally correct: the substitution ∫q dt = Δt_n q-hat is an identity, so (3.37) is exact and error enters only when q-hat is approximated from T-bar; B, C and D are correctly classified as false, and D's uniformity claim is indeed unnecessary since only local interval lengths appear. The only gaps are the implicit nonzero Δx_i and Δt_n, which are harmless for this conceptual exactness question, and the fact that the substitution step is not kernel-proved under a passed semantic review (a gap, not a defect).

### qb3::base1::mc — pass_with_gaps (multiChoice, 3.9) — coverage: full

- used verified equations: 044, 3.36, 3.37
- audit gap **public_evidence_invalid**: 044 hk_1fbd9a3d0d8e Require the finite-cell width to be positive, or at minimum nonzero: 0 < dx (or dx ≠ 0), so division by Δx_i is faithful to the source.
- semantic gap **semantic_unverified_derivation**: Substituting ∫q dt = Δt_n q̂ and dividing by Δt_n yields (T̄_i^{n+1}−T̄_i^n)/Δt_n + (q̂_{i+1/2}−q̂_{i−1/2})/Δx_i = 0, which is still exact. (044, 3.36, 3.37; changes_requested)
- semantic gap **semantic_unverified_derivation**: The averaged equation is not closed in terms of T̄ until a flux scheme supplies q̂, and that is where discretization error enters. (3.37; changes_requested)
- audit reason: The item's stem reproduces kernel-verified eq044 exactly, and options A and C rest on the verified definitions 3.36 and 3.37 with matching expressions. The public stem states Δt_n>0 and Δx_i>0, covering the nonzero-denominator side conditions flagged in the Lean records. Options B and D are correctly classified as false (the difference of cell averages is exact, and interfaces need not be midpoints), so the key {A, C} is consistent. The only gap is that the Lean records for 044/3.36/3.37 are definitional with semantic_status changes_requested, so the substitution step is not kernel-proved; this is an evidence gap, not a defect in the item.

### c29::qb3::base2 — pass_with_gaps (qa, 3.9) — coverage: full

- used verified equations: 3.37, 3.35, 3.36, 3.33, 3.34
- audit gap **public_evidence_invalid**: 3.34 hk_adcafda9cd29 dx != 0
- audit gap **public_evidence_invalid**: 3.35 hk_ceb574b3d1bc dx != 0
- audit gap **public_evidence_invalid**: 3.36 hk_32fdf1471d24 No explicit extra hypothesis is added, but universal real division implicitly includes the degenerate dtn = 0 case absent from the source.
- semantic gap **semantic_unverified_derivation**: The time-integrated cell equation (3.37) follows from the finite-volume balance using only local cell width and local time-step length, so non-uniform grids and time steps are admissible; the only geometric requirement is topological interleaving of nodes and interfaces, not midpoint placement. (3.33, 3.34, 3.35, 3.36, 3.37; blocked)
- audit reason: The item uses the verified finite-volume equations (3.33)–(3.37), and its displayed equation matches (3.37) exactly. The public assumptions explicitly state positive cell widths and positive time-step lengths, covering the nonzero-denominator conditions needed for division by Δx_i and Δt_n. The qualitative claim about non-uniform grids and topological interleaving is consistent with the verified definitional records and does not assert a stronger Lean-proved derivation. No material missing precondition, wrong expression, or key contradiction was found.

### qb3::base2::trap — pass_with_gaps (counterexample, 3.9) — coverage: full

- used verified equations: 3.37, 3.35, 3.36, 3.33, 3.34
- audit gap **public_evidence_invalid**: 3.34 hk_adcafda9cd29 dx != 0
- audit gap **public_evidence_invalid**: 3.35 hk_ceb574b3d1bc dx != 0
- audit gap **public_evidence_invalid**: 3.36 hk_32fdf1471d24 No explicit extra hypothesis is added, but universal real division implicitly includes the degenerate dtn = 0 case absent from the source.
- semantic gap **semantic_unverified_derivation**: The finite-volume equation (3.37) is derived using only the local cell width Δx_i and local time step Δt_n; uniformity and midpoint interface placement are not required, only topological interleaving of nodes and interfaces. (3.33, 3.34, 3.35, 3.36, 3.37; blocked)
- audit reason: The item is a counterexample/trap item asserting that the finite-volume balance (3.37) requires a uniform grid and midpoint interfaces. Its displayed equation matches verified 3.37 exactly, and the supporting relations 3.33–3.36 (cell integral over x_{i-1/2} to x_{i+1/2}, cell average with local Δx_i, time-averaged flux with local Δt_n) are all kernel-verified with matching expressions. The public assumptions state positive local Δx_i and Δt_n and topological interleaving of nodes and interfaces, covering the only nonzero-denominator conditions the formulas need; the remaining Lean semantic-review entries are proof-structure caveats not relied on by the claim. The asserted correction (non-uniform grids and time steps admissible; no midpoint requirement) is consistent with the verified statements, so the item's key is correct and no material defect exists.

### qb3::base2::tf — pass_with_gaps (trueFalse, 3.9) — coverage: full

- used verified equations: 3.37, 3.35, 3.36, 3.33, 3.34
- audit gap **public_evidence_invalid**: 3.34 hk_adcafda9cd29 dx != 0
- audit gap **public_evidence_invalid**: 3.35 hk_ceb574b3d1bc dx != 0
- audit gap **public_evidence_invalid**: 3.36 hk_32fdf1471d24 No explicit extra hypothesis is added, but universal real division implicitly includes the degenerate dtn = 0 case absent from the source.
- semantic gap **semantic_unverified_derivation**: The derivation of the time-integrated finite-volume equation (3.37) uses only the local cell width Δx_i and local interval Δt_n, so it remains valid for non-uniform grids and time steps provided nodes and interfaces are logically interleaved. (3.37, 3.35, 3.36, 3.33, 3.34; blocked)
- audit reason: The T/F statement reproduces the verified finite-volume balance (3.37) exactly, and its rationale's reliance on local Δx_i, Δt_n and half-indexed interfaces is consistent with verified (3.33)–(3.36). The public statement explicitly supplies the needed nonzero/positive widths and time steps (Δx_i > 0, Δt_n > 0) and the interleaving condition, so no material precondition is missing. The only gap is that the derivation itself is not kernel-verified under a semantically passed formalization (3.36/3.37 are changes_requested), which is a coverage/evidence gap rather than a defect in the item's claim.

### qb3::base2::sc — pass_with_gaps (singleChoice, 3.9) — coverage: full

- used verified equations: 3.33, 3.34, 3.35, 3.36, 3.37
- audit gap **public_evidence_invalid**: 3.33 hk_a246fe44e001 Interpreting `dint` as denoting `d/dt ∫_{x_{i-1/2}}^{x_{i+1/2}} T dx`; this interpretation is not encoded in Lean.
- audit gap **public_evidence_invalid**: 3.34 hk_adcafda9cd29 dx != 0
- audit gap **public_evidence_invalid**: 3.35 hk_ceb574b3d1bc dx != 0
- audit gap **public_evidence_invalid**: 3.36 hk_32fdf1471d24 No explicit extra hypothesis is added, but universal real division implicitly includes the degenerate dtn = 0 case absent from the source.
- semantic gap **semantic_unverified_derivation**: The derivation of the time-integrated finite-volume equation requires only local cell widths, local time steps, and topological interleaving of nodes and interfaces; uniformity and midpoint placement are not required. (3.33, 3.34, 3.35, 3.36, 3.37; blocked)
- audit reason: The item uses the verified finite-volume balance equations (3.33)-(3.37), whose expressions match the item's equation and whose nonzero cell-width and time-step conditions are stated in the public assumptions. The keyed option C correctly identifies the topological interleaving requirement without uniformity or midpoint placement, while A, B, and D are correctly rejected. The Lean records are definitional rather than a kernel-verified derivation of the grid-topology claim, but the item does not overclaim such a derivation.

### qb3::base2::mc — fail (multiChoice, 3.9) — coverage: full

- used verified equations: 3.37, 3.36, 3.35, 3.34, 3.33, 044
- **material/missing_premise**: The public stem does not state that the cell widths and time-step lengths are nonzero (or positive). The displayed equation divides by Δx_i and Δt_n, and the Lean records for 3.34, 3.35, 044, and 3.36 require or implicitly rely on nonzero denominators. Without this, the equation is not well-defined in the allowed state Δx_i=0 or Δt_n=0, and the keyed claim that arbitrary non-uniform spacing/time steps are admissible is not established. → fix: Add to the public stem: 'Assume each cell width Δx_i and each time-step length Δt_n is positive (in particular nonzero).'
- **material/missing_premise**: The public stem does not state the Lean/semantic-review caveats for the time-averaged flux and integrated balance: that the integral terms are the definite integrals over the indicated time/cell intervals and that the interface fluxes are the corresponding cell-face fluxes. The verified Lean statements treat these as scalar parameters, and the semantic reviews for 3.33 and 3.36 are changes_requested. The item's keyed options A, B, and D rely on the geometric/topological interpretation of these quantities. → fix: State explicitly in the public stem that q-hat is the time average of the interface flux over [t^n,t^{n+1}], that the bar-T terms are cell averages over the indicated cells, and that the interface fluxes are the fluxes at the adjacent cell faces.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (044): Require the finite-cell width to be positive, or at minimum nonzero: 0 < dx (or dx ≠ 0), so division by Δx_i is faithful to the source. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.33): Interpreting `dint` as denoting `d/dt ∫_{x_{i-1/2}}^{x_{i+1/2}} T dx`; this interpretation is not encoded in Lean. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.33): Treating both cell-face heat fluxes as unconstrained real scalars with no formal link to temperature, position, time, or cell index. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hdx) not stated in public text for (3.34): dx != 0 → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hdx) not stated in public text for (3.35): dx != 0 → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.36): Fidelity would require the undisclosed identification of qint with the definite integral of q over [t^n, t^{n+1}], which is not part of the Lean statement. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (3.36): No explicit extra hypothesis is added, but universal real division implicitly includes the degenerate dtn = 0 case absent from the source. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: The time-integrated finite-volume equation is valid for non-uniform cell widths and time steps, and requires only topological interleaving of nodes and interfaces rather than midpoint interfaces. (3.37, 3.36, 3.35, 3.34, 3.33, 044; blocked)
- suggested fix: Add to the public stem: 'Assume each cell width Δx_i and each time-step length Δt_n is positive (hence nonzero), and that the hat-q terms are time averages of the adjacent interface fluxes over [t^n,t^{n+1}].' Then retain the key A, B, D.
- audit reason: The displayed equation matches verified 3.37 and its underlying 3.33–3.36/044 records, and the keyed options A, B, and D are consistent with the intended finite-volume derivation. However, the public stem omits the nonzero/positive denominator conditions for Δx_i and Δt_n, which are required by the Lean records and by the displayed divisions; it also omits the semantic-review caveats identifying the integral and interface-flux quantities. Under the strict public-contract policy these are material missing premises, so the item fails as written.

### c29::qb4::base — pass_with_gaps (qa, 3.9) — coverage: full

- used verified equations: 3.37, 3.35, 3.36
- semantic gap **semantic_unverified_derivation**: Summing the equations of cells i−1 and i cancels the shared interface flux q̂_{i-1/2} because it appears as −Δt_n q̂_{i-1/2} in cell i−1 and +Δt_n q̂_{i-1/2} in cell i, leaving only outer-boundary fluxes; physically this is local conservation of heat between the two cells. (3.37, 3.35, 3.36; changes_requested)
- audit reason: The item's conservative update is exactly verified equation (3.37) multiplied by Δx_i Δt_n, and the shared-interface cancellation follows algebraically from the single uniquely defined q̂_{i-1/2} appearing with opposite signs in the two adjacent cell equations. The physical interpretation (no net loss or gain of heat between the two cells; local conservation) is correct and matches the verified flux-difference structure. The only Lean-required side conditions are nonzero Δx_i and Δt_n, which are harmless for this qualitative cancellation argument and do not affect the key. No material defect or overclaim is present; the derivation is source-supported but not kernel-verified as a derivation, which is a gap rather than a failure.

### c29::qb4::trap — pass_with_gaps (counterexample, 3.9) — coverage: full

- used verified equations: 3.33, 3.35, 3.36, 3.37
- semantic gap **semantic_unverified_derivation**: Adding the cell i−1 and cell i updates cancels the shared interface term −Δt_n q̂_{i-1/2} + Δt_n q̂_{i-1/2} exactly, leaving only the outer fluxes q̂_{i-3/2} and q̂_{i+1/2} (local conservation). (3.33, 3.35, 3.36, 3.37; changes_requested)
- audit reason: The item is a true/false trap whose keyed answer (the statement is incorrect) is correct: the finite-volume update is exactly (3.37) multiplied by Δx_i Δt_n, and (3.33)/(3.35)/(3.36) confirm that a single time-averaged flux q̂_{i-1/2} is assigned to the shared interface and used with the same Δt_n by both adjacent cells, so the outflow of cell i−1 and inflow of cell i cancel pairwise. All expressions match the verified Lean raw_latex with the same signs and flux ordering. The only Lean-required side conditions (Δx_i ≠ 0, Δt_n ≠ 0) are non-material here because the claim concerns the sign structure of the flux terms, not the value of a divided quantity, and the remaining source-unclear entries are Lean proof-structure caveats that do not affect the cancellation argument. No overclaim: the item asserts only the algebraic cancellation, not a Lean-proved derivation.

### c29::qb4::tf — pass_with_gaps (trueFalse, 3.9) — coverage: full

- used verified equations: 3.37, 3.35, 3.36
- semantic gap **semantic_unverified_derivation**: Adding the cell i−1 and cell i equations eliminates the shared interface flux q̂_{i−1/2} exactly, leaving only the outer-interface fluxes. (3.37; changes_requested)
- audit reason: The statement is the multiplied form of the verified discrete finite-volume balance (3.37), with the same sign convention as (3.35)/(3.36). The claimed cancellation is exact algebra: cell i−1 contributes −Δt_n q̂_{i−1/2} and cell i contributes +Δt_n q̂_{i−1/2}, so the shared flux drops out when the two equations are added. No division by Δx_i or Δt_n is performed, so the Lean side conditions (dx ≠ 0, dtn ≠ 0) are not needed for the claim, and no overclaim about a Lean-proved derivation is made.

### c29::qb4::sc — pass_with_gaps (singleChoice, 3.9) — coverage: full

- used verified equations: 3.37, 3.36
- semantic gap **semantic_unverified_derivation**: Adding the cell i−1 and cell i updates cancels the shared flux q̂_{i-1/2}, leaving q̂_{i-3/2} and q̂_{i+1/2} (3.37; changes_requested)
- audit reason: The item's update is exactly verified (3.37) multiplied by Δx_i Δt_n, with matching flux signs, and q̂ is the verified (3.36) time-averaged flux. Adding the i−1 and i equations cancels the shared q̂_{i-1/2} and leaves q̂_{i-3/2} and q̂_{i+1/2}, so key B is correct and the rationale correctly classifies A, C, D. The only Lean side conditions (Δx_i≠0, Δt_n≠0) are not needed because the item works in the multiplied form and never divides; no material precondition is missing. The derivation is elementary and source-supported, though not kernel-verified as a derivation (semantic review changes_requested), which is a gap rather than a defect.

### c29::qb4::mc — pass_with_gaps (multiChoice, 3.9) — coverage: full

- used verified equations: 3.37, 3.35, 3.36
- semantic gap **semantic_unverified_derivation**: The flux q̂_{i-1/2} appears with opposite signs in the equations for cells i−1 and i, so it cancels when those two equations are added. (3.37; changes_requested)
- semantic gap **semantic_unverified_derivation**: Because the shared interface flux cancels pairwise, the heat leaving one cell across an interface is exactly the heat entering its neighbor, so there is no net loss or gain of heat between cells. (3.37, 3.35; changes_requested)
- semantic gap **semantic_unverified_derivation**: The cancellation of shared interface fluxes requires the two adjacent cells to be advanced with the same time step Δt_n. (3.37; changes_requested)
- audit reason: The item's update equation is exactly verified (3.37) multiplied by Δx_i Δt_n, and the flux sign convention matches (3.35)/(3.36). Options A, C, D are correct under the stated common time step and single shared interface flux; B is correctly identified as false. The only Lean-required side conditions (Δx_i ≠ 0, Δt_n ≠ 0) are harmless for this qualitative conservation claim, and the semantic-review caveats on 3.36/3.37 are proof-structure notes, not defects in the item's math.

### c29::qb5::base — pass_with_gaps (qa, 3.9) — coverage: full

- used verified equations: 3.31, 3.33, 3.35, 3.38
- semantic gap **semantic_unverified_derivation**: Summing the cell equations (3.35) over i=1,…,m and multiplying by Δx_i cancels all interior interface fluxes pairwise, leaving d/dt∫_{x_{1/2}}^{x_{m+1/2}} T dx = q_{1/2} − q_{m+1/2} (3.38). (3.35, 3.33, 3.38; blocked)
- semantic gap **semantic_unverified_derivation**: The global budget holds regardless of the particular formula used to estimate interface fluxes from cell-averaged temperatures, because it uses only that each interface flux is uniquely defined. (3.35, 3.38; blocked)
- audit reason: The item uses verified equations (3.31), (3.33), (3.35) and (3.38); the cell balance, the integrated balance and the domain budget all match the verified raw LaTeX with identical signs and factors. The public stem states the cell geometry (so Δx_i > 0, satisfying the Lean nonzero-width side condition) and the unique-interface-flux assumption that the pairwise cancellation requires. The derivation is the standard telescoping sum and its endpoint result matches verified (3.38); Lean does not kernel-prove the summation step (semantic review of 3.33/3.38 is changes_requested/blocked), so kernel_verified_derivation is recorded false, but the item makes no stronger claim than the source supports. No material missing precondition, wrong expression, or overclaim was found.

### c29::qb5::trap — pass_with_gaps (counterexample, 3.9) — coverage: full

- used verified equations: 3.35, 3.38
- audit gap **required_hypothesis_unchecked**: 3.38 hk_9d2e317e2c00 `dintdt` is stipulated to be an arbitrary real scalar representing d/dt∫T dx, without any formal link to T, time differentiation, or the interval endpoints.
- audit gap **required_hypothesis_unchecked**: 3.38 hk_ae0919a4f178 `qL` and `qR` are arbitrary real scalars with no modeled connection to the specified boundary fluxes.
- semantic gap **semantic_unverified_derivation**: Summing the cell equations cancels every interior interface flux pairwise because each q_{i+1/2} appears with opposite signs in adjacent cells, leaving only q_{1/2} and q_{m+1/2}; this requires only that each interface flux be uniquely defined, not any particular flux formula. (3.35, 3.38; blocked)
- audit reason: The item's cell equation and global budget match the kernel-verified finite-volume balance (3.35) and domain-integrated balance (3.38). The counterexample's claim—that pairwise cancellation of interior interface fluxes requires only a unique interface flux value, not a specific flux-estimation formula—is supported by the telescoping structure of the verified equations. The only Lean side condition, dx != 0, is a technical denominator condition that does not affect the truth of the qualitative cancellation claim, so it is not material here. No wrong expression, key contradiction, or overclaim was found.

### c29::qb5::tf — pass_with_gaps (trueFalse, 3.9) — coverage: full

- used verified equations: 3.33, 3.38
- semantic gap **semantic_unverified_derivation**: Summing the cell equations over all cells cancels every interior interface flux pairwise and leaves the global budget d/dt∫_{x_{1/2}}^{x_{m+1/2}} T dx = q_{1/2} - q_{m+1/2}. (3.33, 3.38; blocked)
- audit reason: The item's cell balance and global budget match the kernel-verified expressions (3.33) and (3.38) exactly, and the public statement supplies the shared-interface-flux condition needed for pairwise cancellation. The telescoping derivation is source-supported but not kernel-verified as a derivation (both records are definitional with semantic_status changes_requested), which is a coverage gap rather than a defect. No material wrong expression, missing precondition, or overclaim is present.

### c29::qb5::sc — pass_with_gaps (singleChoice, 3.9) — coverage: full

- used verified equations: 3.33, 3.38
- audit gap **public_evidence_invalid**: 3.33 hk_a246fe44e001 Interpreting `dint` as denoting `d/dt ∫_{x_{i-1/2}}^{x_{i+1/2}} T dx`; this interpretation is not encoded in Lean.
- audit gap **public_evidence_invalid**: 3.38 hk_9d2e317e2c00 `dintdt` is stipulated to be an arbitrary real scalar representing d/dt∫T dx, without any formal link to T, time differentiation, or the interval endpoints.
- audit gap **public_evidence_invalid**: 3.38 hk_ae0919a4f178 `qL` and `qR` are arbitrary real scalars with no modeled connection to the specified boundary fluxes.
- semantic gap **semantic_unverified_derivation**: Summing the cell equations (3.33) over all cells cancels interior interface fluxes pairwise and leaves d/dt∫_{x_{1/2}}^{x_{m+1/2}} T dx = q_{1/2} − q_{m+1/2}, so the budget is conserved when q_{1/2}=q_{m+1/2}=0. (3.33, 3.38; blocked)
- audit reason: The item's keyed option A reproduces the kernel-verified equation 3.38 exactly (d/dt∫T dx = q_{1/2} − q_{m+1/2}), and the summation step relies on the verified cell balance 3.33 with the shared-interface-flux assumption stated in the public stem. Distractors B (sign reversal), C (false claim that boundary fluxes cancel), and D (wrong sign and wrong conservation condition) are correctly classified by the rationale. The only gap is that Lean does not prove the telescoping derivation (semantic review blocked), which is a pass_with_gaps evidence note rather than a material defect.

### c29::qb5::mc — pass_with_gaps (multiChoice, 3.9) — coverage: full

- used verified equations: 3.33, 3.35, 3.38
- audit gap **public_evidence_invalid**: 3.33 hk_a246fe44e001 Interpreting `dint` as denoting `d/dt ∫_{x_{i-1/2}}^{x_{i+1/2}} T dx`; this interpretation is not encoded in Lean.
- audit gap **public_evidence_invalid**: 3.33 hk_f81dacc279e2 Treating both cell-face heat fluxes as unconstrained real scalars with no formal link to temperature, position, time, or cell index.
- audit gap **public_evidence_invalid**: 3.38 hk_9d2e317e2c00 `dintdt` is stipulated to be an arbitrary real scalar representing d/dt∫T dx, without any formal link to T, time differentiation, or the interval endpoints.
- audit gap **public_evidence_invalid**: 3.38 hk_ae0919a4f178 `qL` and `qR` are arbitrary real scalars with no modeled connection to the specified boundary fluxes.
- semantic gap **semantic_unverified_derivation**: Summing the cell equations over all cells cancels every interior interface flux pairwise, leaving only the boundary fluxes q_{1/2} and q_{m+1/2}. (3.33, 3.35; changes_requested)
- semantic gap **semantic_unverified_derivation**: The global budget is d/dt ∫_{x_{1/2}}^{x_{m+1/2}} T dx = q_{1/2} - q_{m+1/2}, so total heat content is conserved when the domain is insulated (q=0 at both boundaries). (3.38; blocked)
- semantic gap **semantic_unverified_derivation**: The global budget holds for any flux evaluation, provided each interface flux x_{i+1/2} is uniquely defined; no particular consistent formula is required. (3.33, 3.35, 3.38; blocked)
- audit reason: The item uses verified equations 3.33, 3.35 and 3.38, and its expressions for the cell balance and the summed global budget match the verified raw LaTeX exactly. The stem states the only structural hypothesis the cancellation argument needs — that each interface flux is assigned a single unique value — and the cell-width/nonzero-denominator caveats are implicit in the stated cell geometry. Options A, B and D are correct and C is correctly identified as false, since pairwise cancellation does not depend on any particular flux formula. The Lean records for 3.33/3.35/3.38 are definitional with semantic review changes_requested/blocked, so no kernel-verified derivation is claimed, but the item asserts no stronger claim than the verified expressions support.

### c30::qb1::base — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.1
- audit gap **public_evidence_invalid**: 4.1 hk_b2b19b1ed9db Each turbulent velocity variable u is defined as the sum of its mean <u> and its fluctuation u'.
- audit gap **public_evidence_invalid**: 4.1 hk_af2f6ab5a82b <u'> = 0 by definition of the averaging operation.
- audit reason: The item is a qualitative explanation of the Reynolds decomposition and uses only verified equation 4.1. Its expression u = ⟨u⟩ + u′ matches the kernel-verified raw formula, and both explicit source hypotheses—the decomposition definition and zero-mean fluctuation—are stated in the public question/reference answer. The time-averaging convention is described qualitatively and does not assert a derivation from the blocked momentum equations.

### c30::qb1::sc — pass_with_gaps (singleChoice, 4.1) — coverage: full

- used verified equations: 4.1
- audit gap **public_evidence_invalid**: 4.1 hk_af2f6ab5a82b <u'> = 0 by definition of the averaging operation.
- audit reason: The item is a qualitative single-choice question about the Reynolds decomposition (4.1). The keyed option A states exactly the verified definitional content: u = ⟨u⟩ + u′ with ⟨u′⟩ = 0, plus the standard intermediate temporal-averaging convention. Both required hypotheses of (4.1) are explicitly present in the public stem/options, and no other verified equation is used or needed. Distractors B, C, D are correctly classified as false by the rationale, and no overclaim or missing precondition is present.

### c30::qb1::mc — pass_with_gaps (multiChoice, 4.1) — coverage: full

- used verified equations: 4.1
- audit gap **public_evidence_invalid**: 4.1 hk_af2f6ab5a82b <u'> = 0 by definition of the averaging operation.
- audit reason: The item is a qualitative multiple-choice question about the Reynolds decomposition. Its only mathematical content is equation (4.1), which is kernel-verified and matches the stem exactly; the zero-mean fluctuation condition is explicitly stated in option A and is also an explicit source assumption. Options B and C correctly describe the temporal averaging interpretation and the intermediate averaging interval, while D is correctly rejected. No material missing precondition, expression mismatch, or overclaim is present.

### c30::qb2::base1 — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.1, 4.2
- semantic gap **semantic_unverified_derivation**: Expanding uv and applying linearity, mean-field factorization, and zero-mean fluctuations yields ⟨uv⟩ = ⟨u⟩⟨v⟩ + ⟨u′v′⟩, so the average of a product is not generally the product of the averages. (4.1, 4.2; changes_requested)
- audit reason: The item uses the verified Reynolds decomposition (4.1) and product-average identity (4.2). Its expression ⟨uv⟩ = ⟨u⟩⟨v⟩ + ⟨u′v′⟩ matches the verified formula, and the public stem explicitly states linearity, zero-mean fluctuations, idempotence, and the mean-field factorization properties needed for the derivation. The only gap is that the Lean derivation for (4.2) is not semantically approved, so kernel_verified_derivation is false, but this is an evidence gap rather than a material defect in the item.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.1, 4.2
- semantic gap **semantic_unverified_derivation**: Expanding uv and averaging term by term gives \langle uv\rangle=\langle u\rangle\langle v\rangle+\langle u'v'\rangle, so the stated equality \langle uv\rangle=\langle u\rangle\langle v\rangle is false in general. (4.1, 4.2; changes_requested)
- audit reason: The item uses verified equations 4.1 and 4.2. Its Reynolds decomposition and corrected product-average identity match the verified expressions, and the public stem states the linearity, mean-field invariance/pull-out, and zero-mean fluctuation conditions needed for the derivation. The counterexample correctly identifies that the covariance term \langle u'v'\rangle need not vanish, so the claimed equality is false in general.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.1) — coverage: full

- used verified equations: 4.1, 4.2
- semantic gap **semantic_unverified_derivation**: Under Reynolds decomposition with linear averaging, mean fields invariant under averaging and pullable out of averages, and zero mean fluctuations, the cross terms vanish and <uv>=<u><v>+<u'v'>. (4.1, 4.2; changes_requested)
- audit reason: The item uses verified equations 4.1 and 4.2. Its Reynolds decomposition and final identity <uv>=<u><v>+<u'v'> match the verified expressions exactly. The public statement explicitly states linear averaging, mean-field invariance/pull-out, and zero mean fluctuations, covering the relevant hypotheses for 4.2. No material missing precondition, wrong expression, or overclaim is present.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.1) — coverage: full

- used verified equations: 4.2
- semantic gap **semantic_unverified_derivation**: Expanding uv with the Reynolds decomposition and averaging term by term gives <uv> = <u><v> + <u'v'>; the cross terms vanish because <u'>=<v'>=0. (4.2; changes_requested)
- audit reason: The item uses the kernel-verified Reynolds product-average identity (4.2), and keyed option B matches it exactly. The public stem states the needed linearity, mean-field invariance/pull-out, and zero-mean fluctuation conditions. The rationale correctly classifies the distractors, and no material precondition or derivation overclaim is present.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.1) — coverage: full

- used verified equations: 4.2
- semantic gap **semantic_unverified_derivation**: The cross terms vanish because <u'>=<v'>=0, and the product-average identity holds for any zero-mean fluctuations, not only uncorrelated ones. (4.2; changes_requested)
- audit reason: The item uses the verified product-average identity (4.2), and option A matches it exactly. The public stem states the linearity, mean-field invariance/pull-out, and zero-mean fluctuation conditions needed for the cross terms to vanish. Option B is correct, C follows because the covariance need not vanish, and D is correctly rejected because the identity does not require uncorrelated fluctuations. No material missing premise or key inconsistency was found.

### c30::qb2::base2 — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.3, 4.4, 4.2
- semantic gap **semantic_unverified_derivation**: Averaging the flux-form x-momentum equation term by term and commuting the average with derivatives gives (4.3) (4.3; blocked)
- semantic gap **semantic_unverified_derivation**: Applying the product-average identity to the double velocity averages in (4.3) and moving fluctuation terms to the right-hand side yields (4.4) (4.4, 4.3, 4.2; blocked)
- audit reason: The item uses verified equations (4.3), (4.4), and (4.2), and the reference answer's expressions match the verified raw_latex term by term, including signs, coefficients, and the three Reynolds-stress divergence terms. The public stem states the relevant physical and mathematical preconditions: incompressibility, differentiability, linearity/idempotence of averaging, commutation with derivatives, mean-field factorization, zero mean fluctuations, the product-average rule, constant coefficients, and ρ0 ≠ 0. The derivation is source-supported but not kernel-verified as a derivation because the Lean records are blocked/changes_requested and assume downstream or scalarized premises; this is an evidence gap, not a material defect in the item as written.

### qb2::base2::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.3, 4.4, 4.2
- semantic gap **semantic_unverified_derivation**: Averaging the flux-form x-momentum equation gives (4.3), and expanding the convective products via the product-average rule and moving fluctuation terms to the right-hand side yields (4.4) with the three Reynolds-stress divergence terms. (4.3, 4.4, 4.2; blocked)
- audit reason: The item is a counterexample to the claim that the averaged x-momentum equation has no extra terms. It uses verified equations (4.3), (4.4), and the product-average identity (4.2); the three Reynolds-stress divergence terms and their signs match the verified raw_latex for (4.4). All relevant preconditions (incompressibility, linear idempotent averaging commuting with derivatives, mean-field factorization, zero-mean fluctuations, ρ0≠0, constant coefficients, sufficient differentiability) are stated in the public stem. The Lean derivation is not semantically verified (blocked/changes_requested, with decomposed flux terms assumed), but the item's claim is source-supported and does not overclaim Lean verification, so this is a gap rather than a defect.

### qb2::base2::tf — pass_with_gaps (trueFalse, 4.1) — coverage: full

- used verified equations: 4.3, 4.4, 4.2
- semantic gap **semantic_unverified_derivation**: Averaging the flux-form x-momentum equation (4.3) and applying the product-average identity (4.2) to the three convective products, then moving the fluctuation covariances to the right-hand side, yields (4.4) with the three additional Reynolds-stress divergence terms. (4.3, 4.4, 4.2; blocked)
- audit reason: The true/false statement uses the kernel-verified equations (4.3), (4.4) and (4.2); the three additional right-hand terms −∂⟨u′u′⟩/∂x − ∂⟨u′v′⟩/∂y − ∂⟨u′w′⟩/∂z match the verified raw_latex for (4.4) exactly in sign and form. The public statement explicitly supplies every relevant precondition the derivation needs: incompressibility, Reynolds decomposition with zero-mean fluctuations, linear idempotent averaging commuting with derivatives, mean-field extraction, constant f, f_*, ρ0≠0, ν, sufficient differentiability, and the product-average rule. The derivation is source-supported but not kernel-verified as a derivation (Lean assumes the decomposed equation as h44 and the flux decompositions), which is a semantic/evidence gap rather than a defect in the item's claim. No material missing premise, wrong expression, or overclaim was found.

### qb2::base2::sc — pass_with_gaps (singleChoice, 4.1) — coverage: full

- used verified equations: 4.4, 4.2, 4.1
- semantic gap **semantic_unverified_derivation**: Applying the product-average rule to ⟨uu⟩, ⟨vu⟩, ⟨wu⟩ and moving the fluctuation covariances to the right-hand side yields the three Reynolds-stress divergence terms in option A. (4.4, 4.2, 4.1; changes_requested)
- audit reason: The item's keyed option A reproduces verbatim the three Reynolds-stress divergence terms on the right-hand side of kernel-verified equation (4.4), with the correct minus signs and fluctuation pairs (u′u′, u′v′, u′w′). The stem publicly states every precondition the used equations rely on: incompressibility, Reynolds decomposition with zero-mean fluctuations, linear idempotent averaging commuting with derivatives, mean-field factorization, the product-average rule, constant f, f_*, ρ0≠0, ν, and sufficient differentiability. Distractors B (wrong pairs), C (wrong sign), and D (mean-product terms already on the left) are correctly classified by the rationale. The derivation is not kernel-verified (Lean assumes the scalarized balance and decompositions, semantic review changes_requested), but the item asserts no stronger claim than the verified expression, so this is a gap rather than a defect.

### qb2::base2::mc — pass_with_gaps (multiChoice, 4.1) — coverage: full

- used verified equations: 4.3, 4.4
- semantic gap **semantic_unverified_derivation**: Averaging the flux-form x-momentum equation term by term gives equation (4.3) (4.3; blocked)
- semantic gap **semantic_unverified_derivation**: Expanding the convective products and moving fluctuation covariances to the right-hand side yields the three Reynolds-stress divergence terms in (4.4) (4.4; changes_requested)
- audit reason: The item uses verified equations (4.3) and (4.4). Option A matches the verified flux-form averaged x-momentum equation, and option B matches the verified Reynolds-stress divergence terms on the right-hand side of (4.4). The public stem states the relevant averaging, decomposition, zero-mean, product-average, constant-coefficient, nonzero-density, incompressibility, and differentiability conditions. Option C is a correct structural restatement, while option D is correctly rejected because zero-mean fluctuations do not imply zero covariance. The Lean derivations are not semantically verified, but the item does not overclaim that Lean proved the derivation.

### c30::qb3::base1 — fail (qa, 4.1) — coverage: full

- used verified equations: 005, 4.1, 4.2, 4.4
- **material/missing_premise**: The public stem does not state the mean-field factorization/idempotence property needed to derive ⟨uv⟩=⟨u⟩⟨v⟩+⟨u′v′⟩ and the grouped Reynolds-stress form; it states linearity and zero-mean fluctuations but not that mean fields factor out of averages or that ⟨⟨a⟩⟩=⟨a⟩. → fix: Add to the public stem that the averaging operator is idempotent on mean fields and that mean fields factor out of averages, e.g. ⟨⟨a⟩b′⟩=⟨a⟩⟨b′⟩ and ⟨⟨a⟩⟨b⟩⟩=⟨a⟩⟨b⟩.
- **material/missing_premise**: Required Lean hypothesis (L) not stated in public text for (4.2): \langle \langle u \rangle \langle v \rangle \rangle = \langle u \rangle \langle v \rangle and \langle \langle u \rangle v ^ {\prime} \rangle = \langle u \rangle \langle v ^ {\prime} \rangle, with the analogous identity for \langle v \rangle u ^ {\prime}. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hW) not stated in public text for (4.4): The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- audit gap **public_evidence_invalid**: 4.1 hk_b2b19b1ed9db Each turbulent velocity variable u is defined as the sum of its mean <u> and its fluctuation u'.
- audit gap **public_evidence_invalid**: 4.1 hk_af2f6ab5a82b <u'> = 0 by definition of the averaging operation.
- audit gap **public_evidence_invalid**: 4.2 hk_cd5552c5ce37 \langle u ^ {\prime} \rangle = 0 and \langle v ^ {\prime} \rangle = 0.
- audit gap **public_evidence_invalid**: 4.4 hk_3190af1ba21a v = ⟨v⟩ + v′ and w = ⟨w⟩ + w′, in addition to u = ⟨u⟩ + u′.
- audit gap **public_evidence_invalid**: 4.4 hk_86e8d7376c53 ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0.
- semantic gap **semantic_unverified_derivation**: Combining the three fluctuation-divergence terms with the viscous terms gives ∂x(ν∂x⟨u⟩−⟨u′u′⟩)+∂y(ν∂y⟨u⟩−⟨u′v′⟩)+∂z(ν∂z⟨u⟩−⟨u′w′⟩). (005, 4.4; blocked)
- semantic gap **semantic_unverified_derivation**: The quantities −⟨u′u′⟩, −⟨u′v′⟩, and −⟨u′w′⟩ are Reynolds stresses and act as additional turbulent frictional stresses. (4.2, 4.4; changes_requested)
- suggested fix: State explicitly in the public stem that the averaging operator is idempotent on mean fields and that mean fields factor out of averages, in addition to linearity, zero-mean fluctuations, and derivative commutation.
- audit reason: The item uses verified equations 005, 4.1, 4.2, and 4.4, and its displayed flux-divergence expression and Reynolds-stress identification match the verified formulas. However, the public stem omits the mean-field factorization/idempotence condition required to derive the product-average identity and the grouped form, which is a material missing premise under the Chapter 4 strict policy. The Lean semantic reviews for the used equations are also not passed, so the derivation cannot be treated as kernel-verified.

### qb3::base1::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.4, 005
- audit gap **public_evidence_invalid**: 005 hk_2872ae5c87c3 No field differentiability, derivative existence, averaging operation, or Reynolds-stress relation is supplied.
- audit gap **public_evidence_invalid**: 4.4 hk_3190af1ba21a v = ⟨v⟩ + v′ and w = ⟨w⟩ + w′, in addition to u = ⟨u⟩ + u′.
- audit gap **public_evidence_invalid**: 4.4 hk_86e8d7376c53 ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0.
- audit gap **public_evidence_invalid**: 4.4 hk_eed80174a302 The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a.
- audit gap **public_evidence_invalid**: 4.4 hk_b178b0deffcc The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist.
- semantic gap **semantic_unverified_derivation**: The fluctuation terms are divergences of Reynolds stresses and cannot be absorbed by adding undifferentiated correlations to ν∇²⟨u⟩; with constant ν the correct combined form is the three flux divergences. (4.4, 005; blocked)
- audit reason: The item uses the verified Reynolds-stress divergence terms from (4.4) and the verified combined flux form in equation 005. The item's expressions match those records, and the public assumptions state constant ν, linear averaging commuting with derivatives, smoothness, and ρ0 ≠ 0. The reference answer correctly rejects the proposed undifferentiated addition and gives the correct divergence form; no material defect or overclaim was found.

### qb3::base1::tf — fail (trueFalse, 4.1) — coverage: full

- used verified equations: 4.4, 005
- **material/missing_premise**: The public statement gives only constant ν, but the item's use of the Reynolds-averaged equation and the identity ∂_z(ν∂_z⟨u⟩ - ⟨u'w'⟩) relies on the Reynolds decomposition, zero-mean fluctuations, linear averaging commuting with derivatives, and sufficient smoothness/differentiability of the mean and fluctuating fields. These are present only in metadata/Lean hypotheses, not in the public statement. → fix: Add to the public statement that the flow is incompressible/Boussinesq with a Reynolds decomposition u=⟨u⟩+u′, zero-mean fluctuations, linear averaging commuting with spatial derivatives, and sufficient smoothness for the displayed derivatives to exist.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (005): No field differentiability, derivative existence, averaging operation, or Reynolds-stress relation is supplied. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hU) not stated in public text for (4.4): v = ⟨v⟩ + v′ and w = ⟨w⟩ + w′, in addition to u = ⟨u⟩ + u′. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hV) not stated in public text for (4.4): ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hW) not stated in public text for (4.4): The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h3) not stated in public text for (4.4): The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Because ν is constant, ν∂_z²⟨u⟩ = ∂_z(ν∂_z⟨u⟩); adding -∂_z⟨u'w'⟩ gives ∂_z(ν∂_z⟨u⟩ - ⟨u'w'⟩). (4.4, 005; blocked)
- suggested fix: State in the public stem that the flow is incompressible/Boussinesq, that u=⟨u⟩+u′ with zero-mean fluctuations, that averaging is linear and commutes with spatial derivatives, and that the mean and fluctuating fields are sufficiently smooth for the displayed derivatives to exist; retain the constant-ν condition.
- audit reason: The item's algebraic expression matches verified equations 4.4 and 005: with constant ν, the vertical viscous term and -∂_z⟨u'w'⟩ combine exactly as stated. However, under the strict Chapter 4 public-contract policy, the public statement omits material Reynolds-averaging and smoothness hypotheses that the used equations and derivation rely on; these appear only in assumptions metadata. The derivation is source-supported but not kernel-verified under a semantically passed formalization, so the item fails on the missing public preconditions.

### qb3::base1::sc — fail (singleChoice, 4.1) — coverage: full

- used verified equations: 4.4, 005
- **material/missing_premise**: The public stem states only that ν is constant; it does not state the smoothness/differentiability needed for the displayed derivatives, nor the linear averaging/commutation and mean-fluctuation decomposition (⟨u′⟩=0, ⟨⟨a⟩⟩=⟨a⟩) that the sign and divergence-placement claim relies on. Under the strict Chapter 4 pilot policy these are material omissions. → fix: Add to the public stem: assume the mean and fluctuating fields are sufficiently smooth for the displayed derivatives to exist, the averaging operator is linear and commutes with spatial derivatives, and the Reynolds decomposition u=⟨u⟩+u′ with ⟨u′⟩=0 holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (005): No field differentiability, derivative existence, averaging operation, or Reynolds-stress relation is supplied. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hU) not stated in public text for (4.4): v = ⟨v⟩ + v′ and w = ⟨w⟩ + w′, in addition to u = ⟨u⟩ + u′. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hV) not stated in public text for (4.4): ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hW) not stated in public text for (4.4): The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h3) not stated in public text for (4.4): The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: With constant ν, ν∂z²⟨u⟩ − ∂z⟨u′w′⟩ equals ∂z(ν∂z⟨u⟩ − ⟨u′w′⟩), so option B is the correct combination. (4.4, 005; blocked)
- suggested fix: Add to the public stem: 'Assume the mean and fluctuating velocity fields are sufficiently smooth for the displayed derivatives to exist, the averaging operator is linear and commutes with spatial derivatives, and u = ⟨u⟩ + u′ with ⟨u′⟩ = 0.'
- audit reason: The item uses verified equations (4.4) and (005): the vertical viscous term ν∂z²⟨u⟩ and the Reynolds-stress term −∂z⟨u′w′⟩ combine to ∂z(ν∂z⟨u⟩ − ⟨u′w′⟩), so option B matches the kernel-verified flux expression and the rationale correctly rejects A, C, and D. However, the public stem states only that ν is constant and omits the smoothness/differentiability, linear-averaging/commutation, and mean-fluctuation decomposition conditions that the sign and divergence-placement claim relies on; under the strict Chapter 4 pilot policy these are material missing premises.

### qb3::base1::mc — pass_with_gaps (multiChoice, 4.1) — coverage: full

- used verified equations: 005, 4.4
- semantic gap **semantic_unverified_derivation**: The three fluctuation terms combine componentwise with the viscous terms to give ∂_x(ν∂_x⟨u⟩−⟨u′u′⟩), ∂_y(ν∂_y⟨u⟩−⟨u′v′⟩), ∂_z(ν∂_z⟨u⟩−⟨u′w′⟩) (options A–C). (005, 4.4; blocked)
- semantic gap **semantic_unverified_derivation**: The correlations cannot be added as undifferentiated stresses to ν∇²⟨u⟩ (option D false). (4.4; changes_requested)
- audit reason: Options A–C reproduce verbatim the three flux combinations of kernel-verified equation 005 (and the RHS structure of 4.4), and option D is correctly rejected because 4.4 keeps the Reynolds-stress correlations under spatial derivatives. The stem states constant ν, and the remaining Lean hypotheses (averaging linearity/commutation, smoothness) are derivation-side conditions for 4.3→4.4 that the item does not assert, so their absence from the public stem is not material here. No expression mismatch, key ambiguity, or overclaim was found.

### c30::qb3::base2 — fail (qa, 4.1) — coverage: full

- used verified equations: 4.1, 4.2, 4.4, 4.5, 4.6
- **material/missing_premise**: The item relies on the Reynolds product-average identity and mean-field factorization, but the public stem does not state that the averaging operator is idempotent on mean fields or that mean fields factor out of averages, e.g. ⟨⟨u⟩⟨v⟩⟩ = ⟨u⟩⟨v⟩ and ⟨⟨u⟩v′⟩ = ⟨u⟩⟨v′⟩. → fix: Add to the public stem that the averaging operator is idempotent on mean fields and that mean fields factor out of averages, or explicitly state the product-average identity ⟨ab⟩ = ⟨a⟩⟨b⟩ + ⟨a′b′⟩.
- **material/missing_premise**: The item's extension of the averaging procedure to the y- and z-momentum equations relies on the material-derivative expansion and the unaveraged momentum equations, but the public stem does not state the material-derivative definition or the unaveraged momentum equations being averaged. → fix: State the material-derivative definition and the relevant unaveraged momentum equations, or explicitly state that the averaging is applied to the standard incompressible Boussinesq momentum equations in flux form.
- **material/missing_premise**: Required Lean hypothesis (L) not stated in public text for (4.2): ⟨⟨u⟩⟨v⟩⟩ = ⟨u⟩⟨v⟩ and ⟨⟨u⟩v′⟩ = ⟨u⟩⟨v′⟩, with the analogous identity for ⟨v⟩u′. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hW) not stated in public text for (4.4): The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hdvdt) not stated in public text for (4.5): d/dt = ∂/∂t + u∂/∂x + v∂/∂y + w∂/∂z. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h324) not stated in public text for (4.6): Use the unaveraged z-momentum component from equations (3.22)–(3.24), in flux form with Coriolis term -f_* u, pressure gradient, buoyancy, and viscous diffusion. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- audit gap **public_evidence_invalid**: 4.1 hk_b2b19b1ed9db Each turbulent velocity variable u is defined as the sum of its mean <u> and its fluctuation u'.
- audit gap **public_evidence_invalid**: 4.1 hk_af2f6ab5a82b <u'> = 0 by definition of the averaging operation.
- audit gap **public_evidence_invalid**: 4.2 hk_cd5552c5ce37 \langle u ^ {\prime} \rangle = 0 and \langle v ^ {\prime} \rangle = 0.
- audit gap **public_evidence_invalid**: 4.4 hk_3190af1ba21a v = ⟨v⟩ + v′ and w = ⟨w⟩ + w′, in addition to u = ⟨u⟩ + u′.
- audit gap **public_evidence_invalid**: 4.4 hk_86e8d7376c53 ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0.
- audit gap **public_evidence_invalid**: 4.5 hk_c65da2f81ecf u=<u>+u', v=<v>+v', w=<w>+w', with <u'>=<v'>=<w'>=0 and <q'> = 0, so <ab>=<a><b>+<a'b'> for the needed velocity products.
- audit gap **public_evidence_invalid**: 4.6 hk_c52a492dc0ff ⟨q′⟩ = 0 and ⟨q⟩ is independent of the turbulent-fluctuation average, so cross terms such as ⟨⟨a⟩ b′⟩ vanish.
- semantic gap **semantic_unverified_derivation**: The Reynolds stresses enter the mean momentum equation as additional stresses, and because they are not proportional to the mean strain rate in Newtonian form, the averaged turbulent flow behaves as a non-Newtonian fluid. (4.2, 4.4; changes_requested)
- semantic gap **semantic_unverified_derivation**: Applying the same Reynolds averaging to the y- and z-momentum equations yields the corresponding averaged equations with the listed Reynolds-stress terms. (4.5, 4.6; blocked)
- suggested fix: Add to the public stem: the averaging operator is idempotent on mean fields and mean fields factor out of averages (or state ⟨ab⟩ = ⟨a⟩⟨b⟩ + ⟨a′b′⟩); the material derivative is ∂/∂t + u∂/∂x + v∂/∂y + w∂/∂z; and the averaging is applied to the standard incompressible Boussinesq momentum equations in flux form.
- audit reason: The item uses verified equations (4.1), (4.2), (4.4), (4.5), and (4.6), and its listed Reynolds-stress terms match the verified expressions. However, the public stem omits material hypotheses needed for the product-average and mean-field factorization steps, and it does not state the material-derivative/unaveraged momentum equations used to extend the averaging to the y- and z-momentum equations. Under the strict Chapter 4 public-contract policy, these missing premises make the item defective as written.

### qb3::base2::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.4, 005
- audit gap **public_evidence_invalid**: 005 hk_2872ae5c87c3 No field differentiability, derivative existence, averaging operation, or Reynolds-stress relation is supplied.
- audit gap **public_evidence_invalid**: 4.4 hk_eed80174a302 The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a.
- audit gap **public_evidence_invalid**: 4.4 hk_b178b0deffcc The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist.
- semantic gap **semantic_unverified_derivation**: Adding Reynolds stresses to viscous stresses does not make them Newtonian viscous stresses; the averaged turbulent flow behaves as a non-Newtonian fluid. (4.4, 005; blocked)
- audit reason: The item is a qualitative counterexample asserting that Reynolds stresses are not Newtonian viscous stresses. Verified equations (4.4) and 005 show the viscous term ν∂⟨u⟩/∂z and the Reynolds-stress term −⟨u′w′⟩ as distinct summands, so the item's contrast matches the verified expressions. The public assumptions state incompressibility, Boussinesq with ρ0≠0, constant ν, linear averaging commuting with derivatives, and sufficient smoothness, covering the relevant preconditions. No material missing premise, wrong expression, or overclaim was found; the Lean records are definitional and semantic review is not passed, so no kernel-verified derivation is claimed, but the item does not assert one.

### qb3::base2::tf — pass_with_gaps (trueFalse, 4.1) — coverage: full

- used verified equations: 4.4, 005
- audit gap **public_evidence_invalid**: 005 hk_2872ae5c87c3 No field differentiability, derivative existence, averaging operation, or Reynolds-stress relation is supplied.
- audit gap **public_evidence_invalid**: 4.4 hk_eed80174a302 The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a.
- audit gap **public_evidence_invalid**: 4.4 hk_b178b0deffcc The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist.
- semantic gap **semantic_unverified_derivation**: The averaged equations contain both viscous stresses such as ν∂z⟨u⟩ and Reynolds stresses such as −⟨u′w′⟩, and the latter are fluctuation correlations rather than mean-gradient viscous stresses, so the mean turbulent flow is described as non-Newtonian. (4.4, 005; blocked)
- audit reason: The item is a qualitative true/false statement about the Reynolds-averaged momentum equations. Its expressions ν∂z⟨u⟩ and −⟨u′w′⟩ match verified equations 4.4 and 005, and the public assumptions state the relevant incompressibility, Boussinesq, constant-ν, linear-averaging, and smoothness conditions. The non-Newtonian interpretation is a standard qualitative consequence of Reynolds stresses being fluctuation correlations rather than mean-gradient viscous stresses; no material wrong expression, missing precondition, or key contradiction was found. The Lean semantic review is not fully passed, so the derivation is not kernel-verified, but the item does not overclaim a formal derivation.

### qb3::base2::sc — fail (singleChoice, 4.1) — coverage: full

- used verified equations: 4.4, 005
- **material/missing_premise**: The public stem does not state the Reynolds decomposition u = ⟨u⟩ + u′ (and v, w) with zero-mean fluctuations ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0 and mean-field factorization ⟨⟨u⟩v′⟩ = ⟨u⟩⟨v′⟩, which the verified equation (4.4) and its required hypotheses (hk_3190af1ba21a, hk_86e8d7376c53) depend on. Under the strict Chapter 4 pilot policy, these mean-field-factorization conditions must appear in the public stem, not only in assumptions metadata. → fix: Add to the public stem: 'Assume the Reynolds decomposition u = ⟨u⟩ + u′ (and similarly for v, w) with ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0 and ⟨⟨u⟩v′⟩ = ⟨u⟩⟨v′⟩.'
- **material/missing_premise**: Required Lean hypothesis (hU) not stated in public text for (4.4): v = ⟨v⟩ + v′ and w = ⟨w⟩ + w′, in addition to u = ⟨u⟩ + u′. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hV) not stated in public text for (4.4): ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- audit gap **public_evidence_invalid**: 005 hk_2872ae5c87c3 No field differentiability, derivative existence, averaging operation, or Reynolds-stress relation is supplied.
- audit gap **public_evidence_invalid**: 4.4 hk_eed80174a302 The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a.
- audit gap **public_evidence_invalid**: 4.4 hk_b178b0deffcc The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist.
- semantic gap **semantic_unverified_derivation**: The Reynolds stresses add to the viscous stresses but do not have the Newtonian viscous form, so the mean flow is governed by a different frictional law and is described as non-Newtonian. (4.4, 005; blocked)
- suggested fix: Add the Reynolds decomposition and mean-field factorization assumptions explicitly to the public stem (e.g., 'Assume u = ⟨u⟩ + u′ with ⟨u′⟩ = 0 and ⟨⟨u⟩v′⟩ = ⟨u⟩⟨v′⟩ for the velocity components'), and repeat them in the assumptions metadata. No change to the key or options is needed.
- audit reason: The item is a qualitative single-choice question whose keyed option C correctly reflects the verified expressions (4.4) and 005: Reynolds-stress terms such as −⟨u′w′⟩ are additive to the viscous term ν∂⟨u⟩/∂z but are not proportional to mean-velocity gradients, so the averaged flow is described as non-Newtonian. The distractors A, B, D are correctly classified as false. However, under the strict Chapter 4 public-contract policy, the public stem omits the Reynolds decomposition and mean-field factorization hypotheses (⟨u′⟩ = 0, ⟨⟨u⟩v′⟩ = ⟨u⟩⟨v′⟩) that the verified equation (4.4) and its required hypotheses depend on; this is a material missing_premise defect. The Lean records for 4.4 and 005 also carry semantic_status=changes_requested/blocked, so kernel_verified_derivation is false, though this is an evidence gap rather than a contradiction of the item's claim.

### qb3::base2::mc — fail (multiChoice, 4.1) — coverage: full

- used verified equations: 4.4, 4.5, 4.6
- **material/missing_premise**: The public stem does not state the physical and mathematical preconditions needed for the Reynolds-averaged momentum equations: incompressibility, Boussinesq approximation with constant reference density ρ0 ≠ 0, constant kinematic viscosity ν, linear averaging commuting with derivatives, sufficient smoothness/differentiability, and the Reynolds decomposition with zero-mean fluctuations. These conditions are present only in metadata assumptions, not in the public question text. → fix: Add the relevant preconditions to the public stem, e.g.: 'Assume incompressible flow under the Boussinesq approximation with constant reference density ρ0 ≠ 0 and constant kinematic viscosity ν; assume a linear Reynolds averaging operator commuting with time and spatial derivatives, sufficiently smooth mean and fluctuating fields, and the Reynolds decomposition with zero-mean fluctuations.'
- **material/missing_premise**: Required Lean hypothesis (hU) not stated in public text for (4.4): v = ⟨v⟩ + v′ and w = ⟨w⟩ + w′, in addition to u = ⟨u⟩ + u′. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hV) not stated in public text for (4.4): ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hW) not stated in public text for (4.4): The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h3) not stated in public text for (4.4): The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h322) not stated in public text for (4.5): Angle brackets denote averaging over turbulent fluctuations. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h322) not stated in public text for (4.5): u=<u>+u', v=<v>+v', w=<w>+w', with <u'>=<v'>=<w'>=0 and <q'> = 0, so <ab>=<a><b>+<a'b'> for the needed velocity products. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hdvdt) not stated in public text for (4.5): Turbulent averaging commutes with temporal and spatial differentiation: <∂q/∂x_i>=∂<q>/∂x_i. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hdvdt) not stated in public text for (4.5): d/dt = ∂/∂t + u∂/∂x + v∂/∂y + w∂/∂z. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hclose) not stated in public text for (4.5): ∂u/∂x + ∂v/∂y + ∂w/∂z = 0. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (nu) not stated in public text for (4.5): The kinematic viscosity coefficient ν is spatially constant. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.5): No differentiability, PDE-domain, or regularity assumptions accompany the partial derivatives appearing in the textbook equation. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h324) not stated in public text for (4.6): Use the unaveraged z-momentum component from equations (3.22)–(3.24), in flux form with Coriolis term -f_* u, pressure gradient, buoyancy, and viscous diffusion. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h324) not stated in public text for (4.6): ⟨q′⟩ = 0 and ⟨q⟩ is independent of the turbulent-fluctuation average, so cross terms such as ⟨⟨a⟩ b′⟩ vanish. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hdwdt) not stated in public text for (4.6): ⟨∂_t q⟩ = ∂_t⟨q⟩ and ⟨∂_{x_i} F⟩ = ∂_{x_i}⟨F⟩ for the smooth fields involved. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h324) not stated in public text for (4.6): Linear terms such as f_*u, ∂p/∂z, and ρ average by replacing each field by its mean. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (nu) not stated in public text for (4.6): ν is spatially constant (or moved inside each derivative by the displayed flux convention), so ν∇²⟨w⟩ can be written as ∂_x(ν∂_x⟨w⟩) + ∂_y(ν∂_y⟨w⟩) + ∂_z(ν∂_z⟨w⟩). → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hrho0) not stated in public text for (4.6): ρ0 ≠ 0 and the Boussinesq reference-density normalization applies to the pressure-gradient term. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.6): All derivative and divergence expressions are replaced by independent real parameters, with no differentiability or averaging-commutation hypotheses encoded. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.6): rho0 ≠ 0 is required explicitly for the algebraic cancellation of the reference density. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Applying the same averaging procedure to the y- and z-momentum equations yields corresponding averaged equations containing the appropriate Reynolds-stress terms. (4.5, 4.6; blocked)
- suggested fix: Revise the public stem to state the required model and averaging assumptions explicitly, including incompressibility, Boussinesq approximation with ρ0 ≠ 0, constant ν, linear averaging commuting with derivatives, sufficient smoothness, and the Reynolds decomposition with zero-mean fluctuations.
- audit reason: The item is qualitative and its keyed statements are consistent with the verified Reynolds-averaged momentum equations 4.4–4.6: Reynolds stresses appear as additional terms, they are not Newtonian viscous stresses proportional to the mean strain rate with the same ν, and the same averaging applies to the y- and z-momentum equations. However, the public stem states none of the material preconditions required by the used equations, including incompressibility, Boussinesq/ρ0 ≠ 0, constant ν, linear derivative-commuting averaging, smoothness, and the Reynolds decomposition with zero-mean fluctuations. Under the strict Chapter 4 public-contract policy, these missing premises are material and the item fails as written.

### c30::qb4::base1 — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.5
- audit gap **public_evidence_invalid**: 4.5 hk_099ca05effc1 No differentiability, PDE-domain, or regularity assumptions accompany the partial derivatives appearing in the textbook equation.
- semantic gap **semantic_unverified_derivation**: Averaging the y-momentum equation and using ⟨uv⟩=⟨u⟩⟨v⟩+⟨u′v′⟩ (and similarly for vv and wv) gives the displayed equation (4.5), whose three Reynolds-stress terms are −⟨u′v′⟩, −⟨v′v′⟩, −⟨v′w′⟩ inside the directional divergences. (4.5; blocked)
- audit reason: The item asks for the Reynolds-averaged y-momentum equation (4.5) and its three Reynolds-stress terms. The reference answer reproduces the kernel-verified raw_latex of (4.5) term for term, including the pressure-gradient sign and the three grouped viscous-minus-stress divergences, and correctly identifies −⟨u′v′⟩, −⟨v′v′⟩, −⟨v′w′⟩. The public stem states all material preconditions the formula depends on: Boussinesq with ρ0≠0, constant ν, zero-mean fluctuations, derivative-commuting averaging, the product-average identity, and sufficient smoothness. The Lean theorem for (4.5) is semantically blocked, so the averaging derivation is not kernel-verified, but the item asserts only the verified expression and its stress terms, not a stronger derivation claim.

### qb4::base1::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.5
- audit gap **public_evidence_invalid**: 4.5 hk_f950f0c28b7d Angle brackets denote averaging over turbulent fluctuations.
- audit gap **public_evidence_invalid**: 4.5 hk_c65da2f81ecf u=<u>+u', v=<v>+v', w=<w>+w', with <u'>=<v'>=<w'>=0 and <q'> = 0, so <ab>=<a><b>+<a'b'> for the needed velocity products.
- audit gap **public_evidence_invalid**: 4.5 hk_71bf951e679d Turbulent averaging commutes with temporal and spatial differentiation: <∂q/∂x_i>=∂<q>/∂x_i.
- audit gap **public_evidence_invalid**: 4.5 hk_099ca05effc1 No differentiability, PDE-domain, or regularity assumptions accompany the partial derivatives appearing in the textbook equation.
- semantic gap **semantic_unverified_derivation**: Averaging the y-momentum equation produces all three Reynolds-stress divergences −∂⟨u′v′⟩/∂x − ∂⟨v′v′⟩/∂y − ∂⟨v′w′⟩/∂z, grouped with the viscous fluxes in (4.5); hence the claim that only −∂⟨v′v′⟩/∂y appears is false. (4.5; blocked)
- audit reason: The item is a counterexample trap about the Reynolds-stress terms of the averaged y-momentum equation (4.5). The verified raw_latex of (4.5) contains exactly the three grouped flux terms ∂/∂x(ν∂⟨v⟩/∂x − ⟨u′v′⟩) + ∂/∂y(ν∂⟨v⟩/∂y − ⟨v′v′⟩) + ∂/∂z(ν∂⟨v⟩/∂z − ⟨v′w′⟩), so the reference answer's correction matches Lean verbatim and the false premise (only −∂⟨v′v′⟩/∂y) is indeed false. The public stem states ρ0 ≠ 0, constant ν, the Reynolds decomposition with zero-mean fluctuations and ⟨ab⟩=⟨a⟩⟨b⟩+⟨a′b′⟩, derivative-commutation of averaging, and sufficient smoothness, covering the relevant source-unclear hypotheses of (4.5). The Lean semantic review of (4.5) is blocked, so kernel_verified_derivation is false, but the item asserts no derivation beyond reading the verified expression, so no overclaim defect arises.

### qb4::base1::tf — fail (trueFalse, 4.1) — coverage: full

- used verified equations: 4.5
- **material/missing_premise**: The public statement does not state the Reynolds decomposition/zero-mean-fluctuation condition, the commutation of averaging with derivatives, or the differentiability/smoothness needed for the derivation asserted in the rationale; under the strict Chapter 4 pilot policy these are material for a claim that the terms arise by averaging. → fix: Add to the public statement: Reynolds decomposition u=⟨u⟩+u′ etc. with zero-mean fluctuations, averaging commutes with time and spatial derivatives, and the fields are sufficiently smooth for the displayed derivatives to exist.
- **minor/overclaim_derivation**: The rationale presents the averaging derivation as established, while the Lean record for (4.5) is a scalarized definitional theorem with semantic review blocked and does not kernel-verify the derivation. → fix: Either soften the rationale to state the expression matches (4.5) without claiming a kernel-verified derivation, or rely on the source derivation summary only.
- **material/missing_premise**: Required Lean hypothesis (h322) not stated in public text for (4.5): Angle brackets denote averaging over turbulent fluctuations. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h322) not stated in public text for (4.5): u=<u>+u', v=<v>+v', w=<w>+w', with <u'>=<v'>=<w'>=0 and <q'> = 0, so <ab>=<a><b>+<a'b'> for the needed velocity products. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hdvdt) not stated in public text for (4.5): Turbulent averaging commutes with temporal and spatial differentiation: <∂q/∂x_i>=∂<q>/∂x_i. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hdvdt) not stated in public text for (4.5): d/dt = ∂/∂t + u∂/∂x + v∂/∂y + w∂/∂z. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hclose) not stated in public text for (4.5): ∂u/∂x + ∂v/∂y + ∂w/∂z = 0. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.5): No differentiability, PDE-domain, or regularity assumptions accompany the partial derivatives appearing in the textbook equation. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Averaging the y-momentum equation and applying ⟨ab⟩=⟨a⟩⟨b⟩+⟨a′b′⟩ to uv, vv, and wv yields exactly the three fluctuation-correlation divergences, grouped with the viscous fluxes as in (4.5). (4.5; blocked)
- suggested fix: State in the public stem that the Reynolds decomposition with zero-mean fluctuations is used, that averaging commutes with time and spatial derivatives, and that the fields are sufficiently smooth for the displayed derivatives to exist; keep the expression claim as is.
- audit reason: The item's expression matches the kernel-verified raw form of (4.5): the three negative Reynolds-stress divergences −∂⟨u′v′⟩/∂x, −∂⟨v′v′⟩/∂y, −∂⟨v′w′⟩/∂z grouped with ν∂⟨v⟩/∂x_i are exactly as displayed. However, the public statement omits the Reynolds decomposition/zero-mean-fluctuation condition, the averaging–derivative commutation, and the smoothness/differentiability assumptions that the asserted averaging derivation relies on; under the strict Chapter 4 pilot policy these are material missing premises. The Lean record for (4.5) is also a scalarized definitional theorem with semantic review blocked, so the rationale's derivation claim is not kernel-verified.

### qb4::base1::sc — pass_with_gaps (singleChoice, 4.1) — coverage: full

- used verified equations: 4.5
- semantic gap **semantic_unverified_derivation**: Option A is exactly the right-hand side of (4.5): the x-flux carries ⟨u′v′⟩, the y-flux carries ⟨v′v′⟩, and the z-flux carries ⟨v′w′⟩; B omits x and z Reynolds-stress divergences; C uses wrong correlations; D misassigns correlations. (4.5; blocked)
- audit reason: The item asks only to identify the diffusive-flux part on the right-hand side of the averaged y-momentum equation (4.5). Option A reproduces the kernel-verified raw_latex of (4.5) term by term, with the correct Reynolds-stress correlations ⟨u′v′⟩, ⟨v′v′⟩, ⟨v′w′⟩ in the x, y, z directions. The public stem states the Boussinesq setting, ρ0≠0, constant ν, derivative-commuting Reynolds averaging, zero-mean fluctuations, and the product-average identity, covering the relevant hypotheses; the remaining Lean caveats are proof-structure/scalarization issues not affecting the displayed expression. The rationale correctly classifies the distractors B, C, D. No material defect found; the blocked semantic review of (4.5) is a coverage gap only, not an overclaim by the item.

### qb4::base1::mc — pass_with_gaps (multiChoice, 4.1) — coverage: full

- used verified equations: 4.5
- semantic gap **semantic_unverified_derivation**: A is the left-hand side of (4.5); B is the Reynolds-stress part on the RHS with minus signs; D is the grouped viscous-plus-Reynolds flux form; C is false because the fluctuation correlations enter with a minus sign. (4.5; blocked)
- audit reason: The item uses only verified equation (4.5), and options A, B, and D match its raw_latex term-for-term (LHS advective divergence with f⟨u⟩ and −(1/ρ0)∂⟨p⟩/∂y; minus-signed Reynolds-stress divergences; grouped ν∂⟨v⟩/∂x_i − ⟨u_i′v′⟩ flux form), while C is correctly identified as false. The public stem states ρ0≠0, constant ν, derivative-commuting Reynolds averaging, zero-mean fluctuations, and the product-average identity, covering the material preconditions; only a generic smoothness caveat is unstated, which is not material for a structural/sign question. The Lean semantic review of (4.5) is blocked (scalarized derivatives, assumed h322), so kernel_verified_derivation is false, but the item asserts no derivation beyond reading the verified displayed equation, so this is a gap rather than a defect.

### c30::qb4::base2 — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.6
- semantic gap **semantic_unverified_derivation**: Averaging the z-momentum equation under the stated Reynolds-averaging rules yields (4.6) with the buoyancy term −g⟨ρ⟩ on the right-hand side and the three Reynolds-stress terms inside the directional divergences. (4.6; changes_requested)
- audit reason: The item asks for the Reynolds-averaged z-momentum equation (4.6), and its reference answer reproduces the kernel-verified raw_latex for (4.6) term by term, including the Coriolis, pressure-gradient, buoyancy, viscous, and Reynolds-stress terms. The public stem states the Boussinesq approximation, ρ0 ≠ 0, constant ν, and the Reynolds-averaging rules (zero mean fluctuations, product identity, commutation with derivatives), covering the material preconditions. The Lean semantic review for (4.6) is changes_requested, so the derivation is not kernel-verified as a derivation, but the item does not overclaim a Lean proof and the expression itself is verified; no material defect was found.

### qb4::base2::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.6
- audit gap **public_evidence_invalid**: 4.6 hk_c52a492dc0ff ⟨q′⟩ = 0 and ⟨q⟩ is independent of the turbulent-fluctuation average, so cross terms such as ⟨⟨a⟩ b′⟩ vanish.
- audit gap **public_evidence_invalid**: 4.6 hk_54cea7e8a904 ⟨∂_t q⟩ = ∂_t⟨q⟩ and ⟨∂_{x_i} F⟩ = ∂_{x_i}⟨F⟩ for the smooth fields involved.
- audit gap **public_evidence_invalid**: 4.6 hk_226c479bf7de Linear terms such as f_*u, ∂p/∂z, and ρ average by replacing each field by its mean.
- semantic gap **semantic_unverified_derivation**: In (4.6) the buoyancy term −g⟨ρ⟩ sits on the right-hand side, while the left-hand side contains the mean advective divergence, −f_*⟨u⟩, and −(1/ρ0)∂⟨p⟩/∂z; the right-hand side also contains the three viscous-minus-Reynolds-stress divergences. (4.6; changes_requested)
- audit reason: The item is a counterexample/trap question about the placement of the buoyancy term in the Reynolds-averaged z-momentum equation (4.6). The verified raw_latex for (4.6) places −g⟨ρ⟩ on the right-hand side after the equals sign, with the mean advective divergence, −f_*⟨u⟩, and −(1/ρ0)∂⟨p⟩/∂z on the left, and the three viscous-minus-Reynolds-stress divergences on the right — exactly matching the reference answer and expectedCorrection. All relevant Lean-required hypotheses for (4.6) (ρ0≠0, constant ν, Boussinesq, zero-mean fluctuations, averaging commuting with derivatives, constant f_* and g) are stated in the public assumptions. The Lean derivation is not semantically reviewed (changes_requested), but the item does not claim a Lean-verified derivation, only the displayed equation form, which is kernel-verified; no material defect found.

### qb4::base2::tf — fail (trueFalse, 4.1) — coverage: full

- used verified equations: 4.6
- **material/missing_premise**: The public statement does not state the Reynolds-averaging structural conditions the claim relies on: zero-mean fluctuations with the product rule $\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$, and that averaging commutes with time/spatial derivatives for sufficiently smooth fields. Under the strict Chapter 4 pilot policy these source-unclear hypotheses (hk_c52a492dc0ff, hk_54cea7e8a904, hk_226c479bf7de) must appear in the public stem, not only in assumptions metadata. → fix: Add to the statement: 'with Reynolds decomposition $u=\langle u\rangle+u'$, zero-mean fluctuations, $\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$, and averaging commuting with time and spatial derivatives for sufficiently smooth fields'.
- **material/missing_premise**: Required Lean hypothesis (h324) not stated in public text for (4.6): ⟨q′⟩ = 0 and ⟨q⟩ is independent of the turbulent-fluctuation average, so cross terms such as ⟨⟨a⟩ b′⟩ vanish. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hdwdt) not stated in public text for (4.6): ⟨∂_t q⟩ = ∂_t⟨q⟩ and ⟨∂_{x_i} F⟩ = ∂_{x_i}⟨F⟩ for the smooth fields involved. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h324) not stated in public text for (4.6): Linear terms such as f_*u, ∂p/∂z, and ρ average by replacing each field by its mean. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Averaging the z-momentum equation produces (4.6) with $-g\langle\rho\rangle$ on the RHS and the three Reynolds-stress divergences grouped with the viscous fluxes. (4.6; changes_requested)
- suggested fix: Rewrite the statement to include the Reynolds decomposition with zero-mean fluctuations, the product-average identity $\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$, and the assumption that averaging commutes with time and spatial derivatives for sufficiently smooth fields, in addition to the existing Boussinesq, $\rho_0\neq 0$ and constant $\nu$ conditions.
- audit reason: The item's mathematical content matches the kernel-verified raw_latex of (4.6): $-g\langle\rho\rangle$ on the RHS and the three minus-signed Reynolds-stress divergences grouped with the viscous fluxes, and the statement does state Boussinesq, $\rho_0\neq 0$ and constant $\nu$. However, under the strict Chapter 4 public-contract policy the statement omits the Reynolds-averaging structural hypotheses (zero-mean fluctuations with the product rule, and averaging commuting with derivatives for smooth fields) that the claim depends on, and the Lean semantic review for (4.6) is changes_requested, so the derivation is not kernel-verified. The missing public preconditions are material, so the item fails as written.

### qb4::base2::mc — fail (multiChoice, 4.1) — coverage: full

- used verified equations: 4.6, 005
- **material/missing_premise**: The public stem does not state the smoothness/differentiability condition needed for the displayed partial derivatives and for averaging to commute with them; the Lean records for 4.6 and 005 explicitly flag missing differentiability/derivative-existence hypotheses. → fix: Add to the public stem: 'Assume the mean and fluctuating fields are sufficiently smooth that all displayed partial derivatives exist and averaging commutes with them.'
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (005): The formalization replaces partial derivatives of the mean field by arbitrary real scalar parameters, effectively assuming that derivative values can be treated as unconstrained inputs. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (005): No field differentiability, derivative existence, averaging operation, or Reynolds-stress relation is supplied. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.6): All derivative and divergence expressions are replaced by independent real parameters, with no differentiability or averaging-commutation hypotheses encoded. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: The averaged z-momentum equation (4.6) has the stated left/right placement of Coriolis, pressure, buoyancy, and Reynolds-stress terms, and the viscous and Reynolds-stress contributions group as in D. (4.6, 005; blocked)
- suggested fix: Add an explicit public assumption that the mean and fluctuating fields are sufficiently smooth for all displayed partial derivatives to exist and for Reynolds averaging to commute with them; then retain the current key A, B, D.
- audit reason: The keyed options A, B, and D match the verified raw expressions for (4.6) and the flux pattern in 005, and C is correctly false. However, under the strict Chapter 4 public-contract policy, the stem omits the smoothness/differentiability condition required for the displayed derivatives and derivative-commutation step, and the Lean semantic reviews for 4.6 and 005 explicitly flag this gap. That missing premise is material for this derivation-based item.

### c31::qb1::base — pass_with_gaps (qa, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- semantic gap **semantic_unverified_derivation**: Because the model grid cannot resolve motions shorter than the mesh size, unresolved turbulent and sub-grid motions must be represented through sub-grid scale parameterization so that their aggregate effect on the larger resolved flow is included. (4.7a, 4.7b, 4.7c, 4.8; blocked)
- semantic gap **semantic_unverified_derivation**: Their primary effect is dissipation, so the simplest closure replaces the molecular viscosity ν by a much larger eddy viscosity defined in terms of turbulence and grid properties. (4.7a, 4.7b, 4.7c, 4.10; blocked)
- semantic gap **semantic_unverified_derivation**: This super-viscosity represents the Reynolds stresses and unresolved motions, following the crude approach first proposed by Boussinesq. (4.7a, 4.7b, 4.7c; blocked)
- audit reason: The item is a qualitative explanation of why finite-resolution models need sub-grid parameterization and of the Boussinesq-type eddy-viscosity closure. It does not restate or derive any specific formula, so there is no expression mismatch with the verified equations 4.7a–c, 4.8, or 4.10. The verified records support the qualitative eddy-viscosity and grid-dependent closure ideas, and the item makes no overstrong formal derivation claim. The semantic reviews are not all passed, so Lean does not prove the explanatory derivation, but that is an evidence gap rather than a material defect in this qualitative item.

### c31::qb1::trap — pass_with_gaps (counterexample, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- semantic gap **semantic_unverified_derivation**: The simplest closure replaces molecular viscosity ν by a much larger eddy viscosity defined in terms of turbulence and grid properties rather than solely from molecular properties. (4.7a, 4.7b, 4.7c, 4.8, 4.10; blocked)
- audit reason: The item is a qualitative counterexample about the simplest sub-grid closure. The verified equations 4.7a–c, 4.8 and 4.10 confirm that eddy coefficients A, ν_E and κ_E replace molecular ν and that the Smagorinsky coefficient 4.10 depends on grid dimensions and velocity gradients, not molecular properties. The item's claim that the eddy viscosity is much smaller and molecular-only is therefore correctly identified as false, and the reference answer's correction is consistent with the verified records. No material expression, precondition, or key defect was found; the only gap is that the 'much larger' comparison is a textbook modeling statement not kernel-verified, which is a coverage note rather than a defect.

### c31::qb1::tf — pass_with_gaps (trueFalse, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- semantic gap **semantic_unverified_derivation**: The simplest sub-grid scale closure replaces molecular viscosity ν by a much larger eddy viscosity defined in terms of turbulence and grid properties. (4.7a, 4.7b, 4.7c, 4.8, 4.10; blocked)
- audit reason: The true/false item is a qualitative statement about the eddy-viscosity closure. Verified equations 4.7a–4.7c, 4.8 and 4.10 show replacement of molecular viscosity/diffusion by anisotropic eddy coefficients and a grid-based Smagorinsky coefficient, so the keyed answer true is consistent. The item does not assert a specific formula or derivation, so the Lean proof-structure caveats and unreviewed derivation status are not material defects.

### c31::qb1::sc — pass_with_gaps (singleChoice, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- semantic gap **semantic_unverified_derivation**: The simplest sub-grid scale parameterization replaces molecular viscosity ν by a much larger eddy viscosity defined in terms of turbulence and grid properties, representing the dissipative effect of unresolved motions. (4.7a, 4.7b, 4.7c, 4.8, 4.10; blocked)
- audit reason: The item is a qualitative single-choice question about the simplest sub-grid scale parameterization. The keyed option B (eddy viscosity replacing molecular ν, defined from turbulence and grid properties) matches the verified equations 4.7a–c, 4.8, and especially 4.10 (Smagorinsky A = Δx Δy sqrt(...)), which explicitly depends on grid dimensions and velocity gradients. Distractors A, C, and D are correctly false: A ignores unresolved effects, C reverses the size and definition, and D removes the turbulence/grid dependence. No explicit formula or derivation is asserted, so the Lean semantic-review caveats on 4.7a–c and 4.8 do not make the item defective; the qualitative claim is supported by the verified expressions.

### c31::qb1::mc — pass_with_gaps (multiChoice, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- semantic gap **semantic_unverified_derivation**: The simplest closure replaces ν by a much larger eddy viscosity defined from turbulence and grid properties (option C). (4.7a, 4.7b, 4.7c, 4.10; blocked)
- semantic gap **semantic_unverified_derivation**: The primary effect of unresolved turbulence and sub-grid motions is dissipation (option B). (4.7a, 4.7b, 4.7c, 4.8; blocked)
- audit reason: The item is a qualitative multiple-choice question about sub-grid parameterization. Its keyed options A, B, C are consistent with the verified equations 4.7a–c (eddy-viscosity replacement of molecular viscosity), 4.8 (eddy diffusivity), and 4.10 (Smagorinsky grid-based eddy viscosity); option D is correctly false. No formula is asserted, so the Lean-required hypotheses (mean incompressibility, anisotropic closure, ρ0≠0, etc.) are not relied upon and their absence from the public stem is not material. The derivation claims are source-supported but not kernel-verified as derivations (semantic review changes_requested/blocked), which is a gap rather than a defect.

### c31::qb2::base1 — pass_with_gaps (qa, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- semantic gap **semantic_unverified_derivation**: $\mathcal{A}$ is expected to be significantly larger than $\nu_E$ because horizontal unresolved motions and mesh spacing span much longer distances than vertical ones. (4.7a, 4.7b, 4.7c, 4.10; blocked)
- semantic gap **semantic_unverified_derivation**: $\mathcal{A}$ and $\nu_E$ should be expected to exhibit spatial variations rather than being constants because they depend on local flow properties and grid dimensions. (4.7a, 4.7b, 4.7c, 4.8, 4.10; blocked)
- audit reason: The item is qualitative and uses the verified anisotropic eddy-viscosity structure of 4.7a–c, the spatially varying coefficient form of 4.8, and the local grid/flow dependence of 4.10. The stated expressions and the qualitative claims ($\mathcal{A}\gg\nu_E$ and spatial variability) are consistent with those verified equations, and no material missing precondition or key contradiction was found. The Lean records do not prove the inequality or the general spatial-variability claim, so the derivation is source-supported but not kernel-verified; this is a gap rather than a defect.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- audit gap **public_evidence_invalid**: 4.7a hk_cb06f584e10e The spatially variable coefficients \mathcal{A} and \nu_E are differentiated together with the velocity gradients rather than pulled outside the derivatives.
- audit gap **public_evidence_invalid**: 4.7b hk_f522a0ebf90d The eddy viscosities are kept inside the spatial derivatives, giving \partial_x(A\partial_x v), \partial_y(A\partial_y v), and \partial_z(\nu_E\partial_z v).
- audit gap **public_evidence_invalid**: 4.7c hk_74d2cd776daa The eddy viscosities are differentiated together with the fluxes rather than held fixed outside the derivatives.
- audit gap **public_evidence_invalid**: 4.10 hk_59db45c57857 \Delta x and \Delta y are the local grid dimensions.
- semantic gap **semantic_unverified_derivation**: Because the eddy viscosities depend on local flow properties and grid dimensions, they vary spatially and cannot be pulled outside the spatial derivatives; the momentum budget must retain them inside first derivatives. (4.7a, 4.7b, 4.7c, 4.10; blocked)
- audit reason: The item is a counterexample/trap asserting that eddy viscosities are spatially constant and may be pulled outside derivatives. Verified equations 4.7a-c and 4.8 display the stress-divergence form with A and nu_E inside the first derivatives, and 4.10 shows A depends on local grid dimensions and velocity gradients, so the item's correction is consistent with the verified expressions. The item does not rely on the incompressibility, buoyancy, or density-closure hypotheses of those equations, so their omission from the public stem is not material. No expression mismatch, key contradiction, or overclaim was found; the derivation is source-supported but not kernel-verified as a derivation, which is a gap rather than a defect.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- semantic gap **semantic_unverified_derivation**: In an anisotropic model grid, horizontal eddy viscosity \mathcal{A} is expected to be significantly larger than vertical eddy viscosity \nu_E because horizontal unresolved motions and mesh spacing span longer distances than vertical ones. (4.7a, 4.7b, 4.7c, 4.8, 4.10; blocked)
- audit reason: The item is a qualitative true/false claim about anisotropic eddy viscosities. The verified momentum equations 4.7a–4.7c consistently use \mathcal{A} for horizontal and \nu_E for vertical diffusion, and 4.10 shows horizontal grid-scale dependence, so the keyed true statement is consistent with the verified mathematics. No material missing precondition or contradictory expression was found. The only gap is that Lean does not formally prove the qualitative inequality \mathcal{A}\gg\nu_E, which is a non-material evidence gap rather than a defect in the item.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.10
- audit gap **public_evidence_invalid**: 4.7a hk_cb06f584e10e The spatially variable coefficients \mathcal{A} and \nu_E are differentiated together with the velocity gradients rather than pulled outside the derivatives.
- audit gap **public_evidence_invalid**: 4.7b hk_f522a0ebf90d The eddy viscosities are kept inside the spatial derivatives, giving \partial_x(A\partial_x v), \partial_y(A\partial_y v), and \partial_z(\nu_E\partial_z v).
- audit gap **public_evidence_invalid**: 4.7c hk_74d2cd776daa The eddy viscosities are differentiated together with the fluxes rather than held fixed outside the derivatives.
- audit gap **public_evidence_invalid**: 4.10 hk_59db45c57857 \Delta x and \Delta y are the local grid dimensions.
- semantic gap **semantic_unverified_derivation**: $\mathcal{A}$ is significantly larger than $\nu_E$ because horizontal unresolved motions and mesh spacing span longer distances. (4.7a, 4.7b, 4.7c, 4.10; blocked)
- semantic gap **semantic_unverified_derivation**: Both $\mathcal{A}$ and $\nu_E$ may vary spatially because they depend on local flow properties and grid dimensions. (4.7a, 4.7b, 4.7c, 4.10; blocked)
- audit reason: The item uses the verified anisotropic momentum equations 4.7a–4.7c and the verified Smagorinsky formula 4.10. The keyed option B correctly states the anisotropic distinction, the larger horizontal coefficient, and spatial variability; the other options are correctly rejected. The only gap is that the inequality $\mathcal{A}\gg\nu_E$ and the spatial-variability claim are not kernel-verified derivations, but they are supported by the source/Lean expressions and do not create a material defect in this qualitative item.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.10
- semantic gap **semantic_unverified_derivation**: A is expected to be significantly larger than nu_E because horizontal unresolved motions and mesh spacing span longer distances. (4.7a, 4.7b, 4.7c, 4.10; blocked)
- semantic gap **semantic_unverified_derivation**: A and nu_E may vary spatially because they depend on local flow properties and grid dimensions. (4.10, 4.7a, 4.7b, 4.7c; blocked)
- audit reason: The item is qualitative but is grounded in verified equations 4.7a-c and 4.10: the momentum equations show the anisotropic A/nu_E structure, and the Smagorinsky formula shows A depends on local velocity derivatives and grid dimensions, supporting spatial variability. Option A is a modeling expectation consistent with the anisotropic grid and the verified structure, and option C is directly supported by 4.10 and the stress-divergence form. No keyed option contradicts the verified expressions, and the rationale correctly classifies the distractors. The derivation-level semantic reviews are changes_requested, so the item should not be described as kernel-proved, but no material defect was found.

### c31::qb2::base2 — fail (qa, 4.2) — coverage: full

- used verified equations: 4.7a
- **material/missing_premise**: The public stem never states the mean incompressibility condition \partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0 (Lean h44) that is required to write the averaged momentum budget in the advective form of (4.7a); it appears only in the item's assumptions metadata. → fix: Add to the public stem: 'Assume the mean flow is incompressible, \partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0, so the averaged budget takes the advective form of (4.7a).'
- **material/missing_premise**: The public stem does not state the anisotropic downgradient eddy-viscosity closure (molecular-plus-Reynolds stresses parameterized as A\partial u/\partial x, A\partial u/\partial y, \nu_E\partial u/\partial z) that Lean requires as hclose; without it the diffusion terms of (4.7a) are not determined by the stem. → fix: Add to the public stem: 'Assume the molecular-plus-Reynolds stresses are closed by a downgradient eddy-viscosity parameterization with horizontal coefficient \mathcal{A} and vertical coefficient \nu_E.'
- **material/missing_premise**: Required Lean hypothesis (h44) not stated in public text for (4.7a): \partial u/\partial x + \partial v/\partial y + \partial w/\partial z = 0 → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hclose) not stated in public text for (4.7a): \nu\partial u/\partial x - \langle u'u'\rangle = \mathcal{A}\,\partial u/\partial x, \quad \nu\partial u/\partial y - \langle u'v'\rangle = \mathcal{A}\,\partial u/\partial y, \quad \nu\partial u/\partial z - \langle u'w'\rangle = \nu_E\,\partial u/\partial z. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- audit gap **public_evidence_invalid**: 4.7a hk_2cd1a696417f Horizontal eddy stresses use \mathcal{A}, while vertical eddy stresses use \nu_E.
- semantic gap **semantic_unverified_derivation**: Because the momentum budget is built from stress differentials acting as forces, the eddy closure must be written as the divergence of a stress, so with spatially varying coefficients the diffusion terms are \partial_x(A\partial_x u)+\partial_y(A\partial_y u)+\partial_z(\nu_E\partial_z u) on the right-hand side of (4.7a). (4.7a; changes_requested)
- suggested fix: Add to the public stem: 'Assume the mean flow is incompressible (\partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0) and that the molecular-plus-Reynolds stresses are closed by a downgradient eddy-viscosity parameterization with horizontal coefficient \mathcal{A} and vertical coefficient \nu_E.'
- audit reason: The item's diffusion terms match the kernel-verified 4.7a exactly (A inside the horizontal derivatives, nu_E inside the vertical one), and the bracket-dropping convention is stated publicly. However, under the strict Chapter 4 public-contract policy the stem omits two Lean-required hypotheses of 4.7a: mean incompressibility (h44) needed for the advective form, and the anisotropic downgradient eddy closure (hclose) that produces the stress-divergence terms. Both are material missing premises, so the item fails as written even though no expression is wrong.

### qb2::base2::trap — pass_with_gaps (counterexample, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c
- semantic gap **semantic_unverified_derivation**: The diffusion terms must be written as \partial_x(\mathcal{A}\,\partial u/\partial x)+\partial_y(\mathcal{A}\,\partial u/\partial y)+\partial_z(\nu_E\,\partial u/\partial z); pulling the coefficients outside drops terms proportional to \partial_x\mathcal{A}, \partial_y\mathcal{A}, \partial_z\nu_E. (4.7a, 4.7b, 4.7c; blocked)
- audit reason: The item is a counterexample/trap whose false premise is the pulled-out form and whose reference answer gives the stress-divergence form. That corrected form matches the kernel-verified 4.7a–c exactly, and the Lean assumptions explicitly record that the spatially varying coefficients are differentiated with the gradients. The item does not assert a derivation beyond the verified expression, and the hypotheses it relies on (coefficients inside derivatives, anisotropic A/ν_E) are stated in the public stem. The Lean semantic review is changes_requested/blocked and the formalization is scalarized, so the product-rule derivation is not kernel-verified, but this is an evidence gap rather than a defect in the item as written.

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
- semantic gap **semantic_unverified_derivation**: Pulling spatially varying coefficients outside the derivatives changes the equations because gradient terms are dropped. (4.7a, 4.7b, 4.7c; blocked)
- audit reason: The item uses the verified diffusion-term structure of equations 4.7a–c. Options A and B match the verified expressions exactly, option C is correctly rejected because the spatially varying coefficients remain inside the derivatives, and option D matches the stated convention of dropping averaging brackets. The unused incompressibility and buoyancy-normalization hypotheses do not affect the item's key or rationale.

### c31::qb3::base — pass_with_gaps (qa, 4.2) — coverage: full

- used verified equations: 4.8, 4.9
- semantic gap **semantic_unverified_derivation**: Substituting the gradient closure into D rho/Dt = -div q_disp gives equation (4.8) with A horizontal and kappa_E vertical, coefficients inside the derivatives. (4.8; changes_requested)
- semantic gap **semantic_unverified_derivation**: The linear continuity equation (4.9) is not modified by the eddy-diffusion closure and remains unchanged. (4.9; changes_requested)
- audit reason: The item uses verified equations 4.8 and 4.9. Its displayed density equation matches the verified 4.8 flux divergence exactly (A horizontal, kappa_E vertical, coefficients inside derivatives) and its continuity statement matches 4.9 verbatim, with the correct claim that 4.9 is unchanged. All source-unclear hypotheses for 4.8 (advective balance, gradient closure, equal horizontal diffusivity/viscosity, kappa_E != nu_E, spatially varying coefficients) are stated in the public stem, and the 4.9 entries are non-applicable Lean proof-structure caveats. The substitution derivation is not kernel-proved (semantic review changes_requested), but the item does not overclaim Lean verification and the elementary substitution is correct as written.

### c31::qb3::trap — fail (counterexample, 4.2) — coverage: full

- used verified equations: 4.8, 4.9
- **material/missing_premise**: The public statement asserts that the vertical eddy diffusivity for heat and salt is taken equal to nu_E, but the verified 4.8 requires kappa_E distinct from nu_E. The public stem does not state the kappa_E != nu_E condition that the reference answer relies on. → fix: State explicitly in the public stem that the vertical eddy diffusivity for density is kappa_E and that kappa_E differs from the vertical eddy viscosity nu_E.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.8): The vertical eddy diffusivity for density is kappa_E, distinct from the vertical eddy viscosity nu_E. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: The vertical term in the density equation is \partial_z(\kappa_E\,\partial\rho/\partial z), not \partial_z(\nu_E\,\partial\rho/\partial z), while the horizontal terms use \mathcal{A} and the linear continuity equation is unchanged. (4.8, 4.9; changes_requested)
- suggested fix: Rewrite the public stem to state that the vertical eddy diffusivity for density is kappa_E, with kappa_E != nu_E, and that the horizontal diffusivity is A; then the counterexample claim that the vertical term is \partial_z(\nu_E\,\partial\rho/\partial z) is clearly false against verified 4.8.
- audit reason: The item uses verified equations 4.8 and 4.9. The reference answer's corrected expression matches 4.8 exactly, and the claim that the linear continuity equation is unchanged matches 4.9. However, the public stem asserts the false premise that the vertical eddy diffusivity equals nu_E, while the verified 4.8 requires kappa_E distinct from nu_E; the public text does not state the kappa_E != nu_E condition on which the correction depends. This is a material missing premise under the strict Chapter 4 policy.

### c31::qb3::sc — pass_with_gaps (singleChoice, 4.2) — coverage: full

- used verified equations: 4.8
- semantic gap **semantic_unverified_derivation**: Replacing molecular diffusion by gradient-type turbulent dispersion with horizontal diffusivity A and vertical diffusivity κ_E yields the RHS of (4.8) as ∂x(A ρ_x)+∂y(A ρ_y)+∂z(κ_E ρ_z). (4.8; changes_requested)
- audit reason: The item is a single-choice question whose keyed option B reproduces the kernel-verified raw_latex of equation 4.8 exactly (horizontal coefficient A inside ∂x and ∂y, vertical coefficient κ_E inside ∂z), and the three distractors are each genuinely false (ν_E instead of κ_E; coefficients pulled outside derivatives; swapped coefficients). The stem publicly states the two physical premises the formula depends on (replacement of molecular diffusion by turbulent/sub-grid dispersion, and a gradient-type flux closure), and the remaining 4.8 hypotheses (A = horizontal eddy diffusivity, κ_E = vertical eddy diffusivity, flux-divergence structure) are definitional/structural and do not change the truth of any option. No material missing precondition, no overclaim, and no key ambiguity; the only gap is that the 4.8 semantic review is changes_requested, which is a harness-tracked evidence gap rather than an item defect.

### c31::qb3::mc — pass_with_gaps (multiChoice, 4.2) — coverage: full

- used verified equations: 4.8, 4.9
- semantic gap **semantic_unverified_derivation**: The eddy coefficients are kept inside the spatial derivatives, giving terms such as ∂_x(A ∂ρ/∂x) and ∂_z(κ_E ∂ρ/∂z). (4.8; changes_requested)
- semantic gap **semantic_unverified_derivation**: The linear continuity equation is not modified by the eddy-diffusion closure. (4.9; changes_requested)
- audit reason: The item's keyed options A, C, and D are supported by verified equations 4.8 and 4.9: 4.8 uses horizontal diffusivity A and vertical diffusivity kappa_E with coefficients retained inside the derivatives, and 4.9 is the unchanged incompressible continuity equation. Option B is correctly rejected because kappa_E is distinct from nu_E. The public stem states the relevant modeling choices, and the remaining Lean hypotheses are either implicit closure structure not needed to decide the qualitative options or proof-structure caveats.

### c31::qb4::base — pass_with_gaps (qa, 4.2) — coverage: full

- used verified equations: 4.10
- semantic gap **semantic_unverified_derivation**: The Smagorinsky expression (4.10) is not invariant under horizontal rotation of the coordinate system, yet is widely used in numerical models. (4.10; changes_requested)
- audit reason: The item uses only verified equation 4.10, and its displayed formula matches the kernel-verified expression exactly. The public stem states the grid-dimension and resolved-velocity context needed for the formula. The qualitative claims about dependence, dimensions, rotational non-invariance, and practical use are consistent with the verified record and its derivation summary; the semantic-review caveat is a gap in Lean derivation evidence, not a contradiction in the item.

### c31::qb4::trap — pass_with_gaps (counterexample, 4.2) — coverage: full

- used verified equations: 4.10
- semantic gap **semantic_unverified_derivation**: The Smagorinsky expression (4.10) is built from individual Cartesian velocity-gradient components (\partial u/\partial x, \partial v/\partial y, \partial u/\partial y + \partial v/\partial x) rather than from rotational invariants, so it is not invariant under rotation of the horizontal axes. (4.10; changes_requested)
- audit reason: The item is a counterexample/trap item whose stem reproduces verified equation (4.10) exactly, and whose key correctly identifies that the formula is written in individual Cartesian velocity-gradient components rather than rotational invariants, hence is not rotationally invariant. The only Lean-required hypothesis for (4.10) (\Delta x, \Delta y are local grid dimensions) is stated verbatim in the public stem. The non-invariance conclusion is a direct inspection of the kernel-verified expression and is corroborated by the Lean derivation record's own note; no material missing precondition, wrong expression, or overclaim was found. The semantic_review status of (4.10) is changes_requested, so kernel_verified_derivation is recorded false, but this is an evidence gap rather than a defect in the item.

### c31::qb4::tf — pass_with_gaps (trueFalse, 4.2) — coverage: full

- used verified equations: 4.10
- semantic gap **semantic_unverified_derivation**: The Smagorinsky formula is built from individual Cartesian velocity-gradient components rather than rotational invariants, so it is not invariant under horizontal coordinate rotation, yet it is often used in numerical models. (4.10; changes_requested)
- audit reason: The item's only mathematical content is the Smagorinsky formula (4.10), which matches the kernel-verified expression exactly, and the public statement supplies the grid-dimension meaning of Δx, Δy. The non-invariance claim is a correct direct observation about the displayed Cartesian gradient components (the expression is not a rotational invariant of the velocity-gradient tensor), and the 'often used in numerical models' clause is a qualitative remark consistent with the source note in the Lean record. No material missing precondition, wrong expression, or overclaim was found; the only gap is that the non-invariance statement is not itself a kernel-verified derivation, which is a gap rather than a defect.

### c31::qb4::mc — pass_with_gaps (multiChoice, 4.2) — coverage: full

- used verified equations: 4.10
- semantic gap **semantic_unverified_derivation**: The formula is not invariant under horizontal coordinate rotation because it uses individual Cartesian velocity-gradient components rather than rotational invariants. (4.10; changes_requested)
- semantic gap **semantic_unverified_derivation**: The formula is widely used in numerical models for sub-grid-scale parameterization of horizontal eddy viscosity. (4.10; changes_requested)
- audit reason: The item uses only verified equation 4.10, and the stem reproduces its expression exactly. Option A (grid dependence) and option B (dimensions L^2/T: ΔxΔy has L^2 and the square-root factor has T^{-1}) are correct; option C is correctly marked false because the formula uses Cartesian gradient components and is not rotationally invariant; option D is a qualitative usage claim supported by the source context. No material missing precondition, key contradiction, or overclaim was found.

### c32::qb1::base — pass_with_gaps (qa, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13, 4.14, 4.15
- semantic gap **semantic_unverified_derivation**: With positive L, U, Omega and T ≃ L/U, the inequality U/L ≲ Omega follows from T ≳ 1/Omega (4.11, 4.12; changes_requested)
- semantic gap **semantic_unverified_derivation**: H/L ≪ 1 implies H ≪ L for large-scale geophysical motions (4.13; changes_requested)
- semantic gap **semantic_unverified_derivation**: W is expected to differ greatly from U (W ≪ U) (4.13, 4.14, 4.15; changes_requested)
- audit reason: The item is a qualitative scale-analysis question whose reference answer uses verified equations 4.11–4.15 with matching expressions (T ≳ 1/Ω, U/L ≲ Ω, H/L ≪ 1, H ≪ L, W ≪ U). The public stem states the key preconditions (positive scales, T ≃ L/U, large-scale motion, domain much wider than thick). The only unstated hypotheses are the standard derivative-scale estimates for 4.14, which the item does not explicitly derive or rely on quantitatively, so they are not material. All used equations have semantic_status changes_requested, so kernel_verified_derivation is false, but the item does not overclaim Lean verification; this is a pass with evidence gaps.

### c32::qb1::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13, 4.15
- semantic gap **semantic_unverified_derivation**: From T \gtrsim 1/\Omega with T \simeq L/U and positive L,U,\Omega, one obtains L/U \gtrsim 1/\Omega, hence U/L \lesssim \Omega; therefore the stated U/L \gtrsim \Omega is reversed. (4.11, 4.12; changes_requested)
- semantic gap **semantic_unverified_derivation**: The shallow-domain condition H \ll L remains correct and the vertical velocity scale W is expected to differ greatly from U. (4.13, 4.15; changes_requested)
- audit reason: The item is a counterexample/trap item whose key correctly identifies the reversed velocity-gradient criterion. It uses verified equations 4.11, 4.12, 4.13 and 4.15; the expressions match the verified raw LaTeX, and the public stem states the positive scales, the advective time scale T ≃ L/U, and the shallow condition H ≪ L needed for the reciprocal step. The reference answer's derivation U/L ≲ Ω is exactly the source-supported direction, and the qualitative W ≪ U consequence is consistent with 4.15. The only gap is that the Lean derivations carry semantic_status changes_requested, so kernel_verified_derivation is false, but the item does not overclaim Lean verification and no material defect is present.

### c32::qb1::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.11, 4.12
- semantic gap **semantic_unverified_derivation**: Substituting T \simeq L/U into T \gtrsim 1/\Omega gives L/U \gtrsim 1/\Omega; positivity reverses reciprocals to yield U/L \lesssim \Omega. (4.11, 4.12; changes_requested)
- audit reason: The true/false statement uses verified equations (4.11) and (4.12), whose expressions match the item exactly. The public statement explicitly supplies the two source-unclear hypotheses the derivation needs: positivity of L, U, Omega and the advective scaling T \simeq L/U. The reciprocal step is algebraically valid and the rationale correctly derives U/L \lesssim \Omega. The only gap is that Lean's semantic review for these equations is changes_requested, so the derivation is source-supported but not kernel-verified as a derivation; this is an evidence gap, not a defect in the item.

### c32::qb1::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13
- semantic gap **semantic_unverified_derivation**: The criteria are T \gtrsim 1/\Omega and U/L \lesssim \Omega, with H \ll L for large-scale motions. (4.11, 4.12, 4.13; changes_requested)
- audit reason: The item uses verified equations 4.11, 4.12, and 4.13, and the keyed option A reproduces their expressions exactly. The public stem states positive scales, T \simeq L/U, and the shallow-domain condition, so the relevant hypotheses are present. The rationale correctly rejects the reversed inequalities and the H \gg L option. The only gap is that the Lean records are marked changes_requested, so the combined derivation is not semantically kernel-verified; this is a pass-with-gaps rather than a material defect.

### c32::qb1::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13
- semantic gap **semantic_unverified_derivation**: The criteria T \gtrsim 1/\Omega and U/L \lesssim \Omega are equivalent given T \simeq L/U and positive scales (4.11, 4.12; changes_requested)
- semantic gap **semantic_unverified_derivation**: The shallow-domain geometry gives H/L \ll 1, hence H \ll L, not H/L \gg 1 (4.13; changes_requested)
- audit reason: The item's keyed options A, B, C are correct: A is the definition of a scale, B matches verified equations 4.11 and 4.12 with the public stem supplying T \simeq L/U and positive scales, and C is the standard horizontal-isotropy/separate-vertical treatment. Option D is correctly rejected because verified equation 4.13 gives H/L \ll 1, not H/L \gg 1. All relevant Lean-required hypotheses for the used equations are stated in the public stem. The derivations are source-supported but not kernel-verified derivations because semantic review is changes_requested; this is an evidence gap, not a material defect.

### c32::qb2::base — pass_with_gaps (qa, 4.3) — coverage: full

- used verified equations: 018, 4.13, 4.14, 4.15
- audit gap **public_evidence_invalid**: 4.14 hk_4cf6ecc988ba The horizontal terms may balance in leading order, i.e. $\partial u/\partial x + \partial v/\partial y = 0$, so only an upper bound on $W/H$ follows.
- audit gap **public_evidence_invalid**: 4.15 hk_2891a2699373 U > 0, H > 0, and L > 0; W and U denote nonnegative characteristic velocity magnitudes.
- audit gap **public_evidence_invalid**: 4.15 hk_208822c36b58 For nonnegative Q and positive epsilon, Q \lesssim epsilon and epsilon \ll 1 imply Q \ll 1.
- audit gap **public_evidence_invalid**: 4.15 hk_f5cd3e4d922d book_gfd_ce60786f-assumption-asymptotic_order_composition_4_15
- semantic gap **semantic_unverified_derivation**: The ordering W/H ≫ U/L is inadmissible because it would force ∂w/∂z = 0 in leading order and contradict the bottom-boundary/lateral-convergence requirement. (018; changes_requested)
- semantic gap **semantic_unverified_derivation**: The admissible orderings give W/H ≲ U/L, hence W ≲ (H/L)U. (018, 4.14; changes_requested)
- semantic gap **semantic_unverified_derivation**: Combining W ≲ (H/L)U with H ≪ L and U > 0 yields W ≪ U. (4.13, 4.14, 4.15; changes_requested)
- audit reason: The item uses the verified scale triple (018) and the verified shallow-aspect-ratio and vertical-velocity results (4.13, 4.14, 4.15). Its expressions match the Lean statements, and the public stem states the positive scales, derivative-scale assumptions, leading-order horizontal-balance possibility, and H ≪ L needed for the bound. The inadmissibility argument is a physical asymptotic argument rather than a kernel-verified derivation, but it is consistent with the verified scale relations and does not overclaim Lean proof. No material missing precondition or key contradiction was found.

### c32::qb2::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 018, 4.13, 4.14, 4.15
- audit gap **public_evidence_invalid**: 4.14 hk_4cf6ecc988ba The horizontal terms may balance in leading order, i.e. $\partial u/\partial x + \partial v/\partial y = 0$, so only an upper bound on $W/H$ follows.
- audit gap **public_evidence_invalid**: 4.15 hk_208822c36b58 For nonnegative Q and positive epsilon, Q \lesssim epsilon and epsilon \ll 1 imply Q \ll 1.
- audit gap **public_evidence_invalid**: 4.15 hk_f5cd3e4d922d book_gfd_ce60786f-assumption-asymptotic_order_composition_4_15
- semantic gap **semantic_unverified_derivation**: If W/H >> U/L, the leading balance is ∂w/∂z = 0, which is inconsistent with a bottom boundary and lateral convergence; hence W/H >> U/L is inadmissible. (018, 4.14; changes_requested)
- semantic gap **semantic_unverified_derivation**: The admissible ordering gives W/H ≲ U/L, hence W ≲ (H/L)U, and with H << L this yields W << U. (4.13, 4.14, 4.15; changes_requested)
- audit reason: The item uses the verified continuity scale terms U/L, U/L, W/H and the verified shallow-aspect and vertical-velocity bounds (4.13)-(4.15). Its expressions and public preconditions match those records, including L>0, H>0, U>0, W>=0, H<<L, and the derivative-scale assumptions. The inadmissibility argument is a physical consistency argument rather than a kernel-verified Lean derivation, but it is source-supported and does not overclaim Lean verification. No material expression, precondition, key, or overclaim defect was found.

### c32::qb2::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.13, 4.14, 4.15
- semantic gap **semantic_unverified_derivation**: The admissible orderings imply $W/H\lesssim U/L$, hence $W\lesssim (H/L)U$ and, with $H\ll L$, $W\ll U$. (4.13, 4.14, 4.15; changes_requested)
- audit reason: The item uses verified equations 4.13, 4.14, and 4.15, and its expressions $H\ll L$, $W\lesssim (H/L)U$, and $W\ll U$ match the Lean records. The public statement supplies the positive scales, nonnegative $W$, small aspect ratio, and derivative-scale assumptions needed for the bound. The rationale's exclusion of the $W/H\gg U/L$ case is a qualitative physical argument not separately kernel-verified, but it does not contradict the verified statements and the keyed conclusion follows from the verified scale relations. No material missing precondition or expression defect was found.

### c32::qb2::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 018, 4.13, 4.14, 4.15
- semantic gap **semantic_unverified_derivation**: $W/H \gg U/L$ is inadmissible because it forces $\partial w/\partial z = 0$ with a bottom boundary, requiring lateral convergence; the bound is $W \lesssim (H/L)U$, hence $W \ll U$. (018, 4.13, 4.14, 4.15; changes_requested)
- audit reason: The item uses verified equations 018, 4.13, 4.14, and 4.15. Its scale terms, shallow aspect ratio, vertical-velocity bound, and consequence W ≪ U match the verified expressions, and the public stem states the relevant positive scales, derivative-scale assumptions, and bottom-boundary condition. The keyed option B correctly identifies the inadmissible ordering and the resulting bound; the rationale correctly classifies the distractors. The only gap is that the qualitative inadmissibility derivation is not kernel-verified under a passed semantic review, which is a coverage/evidence gap rather than a material defect.

### c32::qb2::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 018, 4.13, 4.14, 4.15
- semantic gap **semantic_unverified_derivation**: The case $W/H \gg U/L$ is inadmissible because it would give $\partial w/\partial z = 0$ at leading order, making $w$ constant in the vertical and forcing lateral convergence. (018, 4.14; changes_requested)
- semantic gap **semantic_unverified_derivation**: The case $W/H \ll U/L$ is acceptable and gives the leading two-dimensional balance $\partial u/\partial x + \partial v/\partial y = 0$. (018, 4.14; changes_requested)
- semantic gap **semantic_unverified_derivation**: The case $W/H \sim U/L$ is acceptable and implies a three-way balance among the continuity terms. (018; changes_requested)
- audit reason: The item uses the verified continuity scale terms and the verified shallow-aspect and vertical-velocity bounds. Its keyed options A, B, and C are consistent with those scale relations, while D is correctly rejected because the verified result is an upper bound $W\lesssim (H/L)U$, not a lower bound. The public stem states the relevant positive scales, $H\ll L$, and derivative-scale assumptions; the remaining Lean caveats are formalization or proof-structure issues rather than material defects in the item.

### c32::qb3::base1 — fail (qa, 4.3) — coverage: full

- used verified equations: 4.15, 4.16, 4.17, 4.18
- **material/missing_premise**: The public stem does not state the positive/nonnegative scale conditions U>0, H>0, L>0 and W,U≥0 required by the verified 4.15 derivation, nor the small-aspect-ratio condition H/L≪1 used to obtain W≪U. → fix: Add explicit public assumptions U>0, H>0, L>0, W≥0, U≥0, and H/L≪1 (or state the shallow aspect-ratio regime) before invoking W≪U.
- **material/missing_premise**: The public stem does not state the derivative-scale assumptions (horizontal derivatives ~1/L, vertical derivatives ~1/H), the horizontal Coriolis scale f v ~ ΩU, or the smoothness/variation-scale assumptions on A and ν_E needed for the 4.17 dissipation bounds. → fix: State publicly that horizontal velocity scales as U, horizontal derivatives as 1/L, vertical derivatives as 1/H, the horizontal Coriolis term scales as ΩU, and A and ν_E vary on scales L and H.
- **material/missing_premise**: The public stem does not state Ω>0, which is required to multiply W≪U by Ω and preserve the strict inequality ΩW≪ΩU in 4.18. → fix: Add Ω>0 to the public assumptions.
- **material/missing_premise**: Required Lean hypothesis (hU) not stated in public text for (4.15): U > 0, H > 0, and L > 0; W and U denote nonnegative characteristic velocity magnitudes. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h14) not stated in public text for (4.15): For nonnegative Q and positive epsilon, Q \lesssim epsilon and epsilon \ll 1 imply Q \ll 1. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.15): book_gfd_ce60786f-assumption-asymptotic_order_composition_4_15 → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hDh) not stated in public text for (4.17): Horizontal velocity scales as U, horizontal spatial derivatives as 1/L, and vertical derivatives as 1/H. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hC) not stated in public text for (4.17): The horizontal Coriolis term -f v scales as Ω U. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hDv) not stated in public text for (4.17): A and ν_E are smooth enough and vary on the horizontal and vertical scales L and H, so the divergence-form dissipation terms scale as A U/L^2 and ν_E U/H^2. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.17): book_gfd_ce60786f-assumption-characteristic_scales_4_17 → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hO) not stated in public text for (4.18): Omega > 0 → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.18): book_gfd_ce60786f-assumption-rotation_rate_positive_4_18 → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- audit gap **public_evidence_invalid**: 4.17 hk_6bcbe44a080d Both horizontal and vertical dissipation are at most of the order of the Coriolis term.
- semantic gap **semantic_unverified_derivation**: Because W ≪ U, multiplying by the rotation rate gives ΩW ≪ ΩU, so the vertical Coriolis term may be neglected relative to the horizontal Coriolis term. (4.15, 4.18; changes_requested)
- semantic gap **semantic_unverified_derivation**: Matching the pressure-gradient acceleration to the Coriolis scale gives P/(ρ0L)=ΩU and hence P=ρ0ΩLU. (4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: Turbulent and sub-grid dissipation cannot dominate the Coriolis force, so A U/L^2 and ν_E U/H^2 are bounded by ΩU. (4.17; changes_requested)
- suggested fix: Add to the public stem: U>0, H>0, L>0, W≥0, U≥0, H/L≪1, Ω>0, horizontal derivatives scale as 1/L, vertical derivatives as 1/H, the horizontal Coriolis term scales as ΩU, and A and ν_E vary on scales L and H; retain ρ0≠0 and L≠0.
- audit reason: The item uses verified equations 4.15–4.18, and its displayed expressions for W≪U, P=ρ0ΩLU, and the dissipation bounds match the Lean raw formulas. However, the public stem omits material Lean-required hypotheses: positive/nonnegative scale conditions and H/L≪1 for 4.15, derivative-scale and eddy-coefficient variation assumptions for 4.17, and Ω>0 for 4.18. Under the Chapter 4 strict public-contract policy these omissions make the derivation and key insufficiently supported as written.

### qb3::base1::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 4.16, 4.17
- semantic gap **semantic_unverified_derivation**: Matching P/(\rho_0 L) to \Omega U gives P = \rho_0 \Omega L U, not \rho_0 \Omega H U (4.16; changes_requested)
- audit reason: The item is a counterexample/trap: the stem asserts the wrong pressure scale P = ρ0 Ω H U, and the reference answer correctly identifies the flaw and restores P = ρ0 Ω L U, matching verified equation (4.16), while the dissipation bounds match verified (4.17). The public stem states ρ0 ≠ 0, L ≠ 0, and the dominant-rotation premise, so the correction is well-posed. No material defect found; the only gap is that Lean's semantic review for (4.16) is changes_requested, which is a formalization caveat, not an error in the item's math.

### qb3::base1::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.16
- semantic gap **semantic_unverified_derivation**: Matching P/(\rho_0 L) to \Omega U and clearing the nonzero denominator gives P = \rho_0 \Omega L U. (4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: The resulting dynamic pressure is much smaller than the basic hydrostatic pressure due to the weight of the fluid. (4.16; changes_requested)
- audit reason: The item uses only verified equation (4.16), and its expression P/(\rho_0 L) = \Omega U \Rightarrow P = \rho_0 \Omega L U matches the verified raw_latex exactly. The public statement explicitly states the two nonzero-denominator conditions \rho_0 \neq 0 and L \neq 0 and frames the relation as a scaling requirement, so no material precondition is missing. The qualitative remark that the dynamic pressure is much smaller than hydrostatic pressure is a standard scaling observation and does not overclaim a kernel-verified derivation. The only gap is that the Lean semantic review for (4.16) is changes_requested, so the derivation is not kernel-verified as a derivation; this is an evidence gap, not a defect in the item as written.

### qb3::base1::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.16
- semantic gap **semantic_unverified_derivation**: Matching the pressure-gradient acceleration P/(ρ0 L) to the Coriolis scale Ω U gives P = ρ0 Ω L U (option B). (4.16; changes_requested)
- audit reason: The item's keyed option B, P = ρ0 Ω L U, is exactly the expression in kernel-verified equation 4.16, and the stem publicly states the needed nonzero denominators (ρ0 ≠ 0, L ≠ 0) plus the scaling premise that rotation terms are among the dominant terms. The distractors are correctly classified: A uses H instead of L, C lacks a velocity factor, and D is the inertial scale. The only caveat is that 4.16's semantic review is changes_requested (exact-equality formalization of an order-of-magnitude scaling), so the derivation is not marked kernel-verified, but the item does not overclaim beyond the verified expression.

### qb3::base1::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 4.15, 4.16, 4.17
- audit gap **public_evidence_invalid**: 4.16 hk_6b0a5786d937 \rho_0 \neq 0 and L \neq 0 so that P/(\rho_0 L) is defined and multiplication by \rho_0 L is valid.
- audit gap **public_evidence_invalid**: 4.16 hk_1393fa79cc74 rho0 ≠ 0 and L ≠ 0 (explicit in Lean; required algebraically when clearing the denominator and implicit in the physical division).
- semantic gap **semantic_unverified_derivation**: W ≪ U implies ΩW ≪ ΩU, so the vertical Coriolis term is negligible against the horizontal Coriolis term. (4.15; changes_requested)
- semantic gap **semantic_unverified_derivation**: Matching P/(ρ0 L) to ΩU gives P = ρ0 Ω L U. (4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: Dissipation cannot dominate the Coriolis force, giving A U/L^2 ≲ ΩU and ν_E U/H^2 ≲ ΩU. (4.17; changes_requested)
- audit reason: The keyed options A, B, and C reproduce the kernel-verified expressions (4.15), (4.16), and (4.17), and the stem explicitly states W ≪ U, ρ0 ≠ 0, L ≠ 0, and that rotation terms remain dominant. Option D is correctly rejected because the dynamic pressure scale is not asserted to exceed the basic hydrostatic pressure. The Lean records for the used equations are marked changes_requested, so the derivations are not kernel-verified as derivations, but no material expression, precondition, or key defect was found.

### c32::qb3::base2 — pass_with_gaps (qa, 4.3) — coverage: full

- used verified equations: 4.11, 4.13, 4.15, 4.16, 4.18, 4.19
- semantic gap **semantic_unverified_derivation**: The inertial terms W/T, UW/L, W^2/H are subdominant to the vertical pressure-gradient term (4.11, 4.15, 4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: The vertical Coriolis term \Omega U is negligible against P/(\rho_0 H) because \rho_0 \Omega H U/P \sim H/L \ll 1 (4.13, 4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: The dissipation terms are negligible and only pressure gradient and buoyancy remain, giving 4.19 (4.18, 4.19; blocked)
- suggested fix: Optionally state \Omega>0 explicitly in the public stem to align fully with the Lean hypothesis for 4.18.
- audit reason: The item uses verified equations 4.11, 4.13, 4.15, 4.16, 4.18, and 4.19, and all displayed expressions match the Lean records. The public stem states the key scale orderings, nonzero denominators, pressure scale, and asymptotic reduction. The missing explicit \Omega>0 condition is not material because the item only uses the already-stated W \ll U ordering and does not derive \Omega W \ll \Omega U. The derivation is source-supported but not kernel-verified as a derivation because the semantic reviews are changes_requested or blocked; this is a gap, not a material defect.

### qb3::base2::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 4.13, 4.16, 4.19
- audit gap **public_evidence_invalid**: 4.16 hk_6b0a5786d937 \rho_0 \neq 0 and L \neq 0 so that P/(\rho_0 L) is defined and multiplication by \rho_0 L is valid.
- audit gap **public_evidence_invalid**: 4.16 hk_1393fa79cc74 rho0 ≠ 0 and L ≠ 0 (explicit in Lean; required algebraically when clearing the denominator and implicit in the physical division).
- audit gap **public_evidence_invalid**: 4.19 hk_bf08f1a9bdbf Terms much smaller than the retained leading-order vertical balance may be dropped in the asymptotic limit.
- semantic gap **semantic_unverified_derivation**: With P = ρ0 Ω L U, the ratio of the vertical Coriolis term Ω U to the vertical pressure-gradient term P/(ρ0 H) is H/L ≪ 1, so Ω U is negligible and the leading-order vertical balance contains only the pressure gradient and buoyancy. (4.13, 4.16, 4.19; blocked)
- audit reason: The item uses verified equations 4.16 (P = ρ0 Ω L U), 4.13 (H ≪ L), and 4.19 (hydrostatic balance). The ratio Ω U / (P/(ρ0 H)) = H/L ≪ 1 is algebraically correct, and the public stem states the needed nonzero denominators ρ0 ≠ 0, L ≠ 0, H ≠ 0 and the scaling premises W ≪ U, T ≳ 1/Ω, H ≪ L. The keyed conclusion that the vertical Coriolis term is negligible and only pressure gradient plus buoyancy remain is consistent with the verified hydrostatic balance. No material defect was found; the only gap is that the Lean derivation is not semantically review-passed, which is a coverage note rather than an item defect.

### qb3::base2::tf — fail (trueFalse, 4.3) — coverage: full

- used verified equations: 4.11, 4.15, 4.18
- **material/missing_premise**: The item asserts ΩW ≪ ΩU from W ≪ U, which requires Ω > 0 to preserve the strict inequality. The public statement lists W ≪ U, T ≳ 1/Ω, H ≪ L, ρ0 ≠ 0, L ≠ 0, H ≠ 0, and P = ρ0ΩLU, but never states Ω > 0. The Lean record for (4.18) explicitly requires Ω > 0 (hO) and the semantic review flags 'rotation_rate_positive_4_18' as an additional assumption. Without Ω > 0 the strict inequality ΩW ≪ ΩU is not guaranteed (e.g. Ω < 0 reverses it, Ω = 0 makes both sides zero). → fix: Add 'Ω > 0' to the public statement (and to the assumptions list), e.g. 'with Ω > 0, W ≪ U, T ≳ 1/Ω, ...'.
- **material/missing_premise**: Required Lean hypothesis (hO) not stated in public text for (4.18): Omega > 0 → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.18): book_gfd_ce60786f-assumption-rotation_rate_positive_4_18 → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: From T ≳ 1/Ω we get W/T ≲ ΩW, and from W ≪ U we get ΩW ≪ ΩU; hence W/T ≲ ΩW ≪ ΩU. (4.11, 4.15, 4.18; changes_requested)
- suggested fix: State 'Ω > 0' explicitly in the public statement (and assumptions), e.g. 'In the vertical momentum equation for large-scale geophysical flow with Ω > 0, W ≪ U, T ≳ 1/Ω, H ≪ L, ρ0 ≠ 0, L ≠ 0, H ≠ 0, and pressure scale P = ρ0ΩLU, ...'.
- audit reason: The item's expressions match verified (4.11) T ≳ 1/Ω, (4.15) W ≪ U, and the right-hand inequality ΩW ≪ ΩU of (4.18), and the rationale's chain W/T ≲ ΩW ≪ ΩU is source-supported. However, the claim ΩW ≪ ΩU from W ≪ U requires Ω > 0, which the Lean record for (4.18) explicitly requires (hO) and the semantic review flags, yet the public statement never states it. Under the strict Chapter 4 public-contract policy this is a material missing premise, so the item fails as written.

### qb3::base2::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.16
- semantic gap **semantic_unverified_derivation**: Substituting P = rho0 Omega L U gives P/(rho0 H) = Omega L U/H, so the ratio Omega U / (P/(rho0 H)) = H/L. (4.16; changes_requested)
- audit reason: The item uses the verified pressure scale P = rho0 Omega L U from equation 4.16. Substitution gives P/(rho0 H) = Omega L U/H and hence the ratio Omega U / (P/(rho0 H)) = H/L, so option A is correct and the distractors are correctly classified. The public stem states the needed nonzero denominators rho0, L, and H, and no material missing precondition or overclaim is present.

### qb3::base2::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 4.11, 4.13, 4.15, 4.16, 4.18
- semantic gap **semantic_unverified_derivation**: The first term W/T cannot exceed \Omega W, which is much less than \Omega U. (4.11, 4.15; changes_requested)
- semantic gap **semantic_unverified_derivation**: The vertical Coriolis term \Omega U is much smaller than the vertical pressure-gradient term P/(\rho_0 H), since their ratio is H/L \ll 1. (4.13, 4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: The dissipation terms satisfy \mathcal{A}W/L^2,\ \nu_E W/H^2 \lesssim \Omega W \ll \Omega U. (4.15, 4.18; changes_requested)
- audit reason: The item directly uses verified equations 4.11, 4.13, 4.15, 4.16, and 4.18, and its expressions match the verified formulas. The keyed options A, B, and C are supported by the stated inequalities and the pressure-scale ratio, while D reverses the true ordering. The Lean records carry changes_requested semantic-review caveats, so the combined derivations are not kernel-verified under semantic review, but no material mathematical defect or overclaim is present.

### c32::qb4::base1 — pass_with_gaps (qa, 4.3) — coverage: full

- used verified equations: 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19
- audit gap **public_evidence_invalid**: 4.19 hk_bf08f1a9bdbf Terms much smaller than the retained leading-order vertical balance may be dropped in the asymptotic limit.
- semantic gap **semantic_unverified_derivation**: The first four vertical-momentum terms are much smaller than ΩU because U/L≲Ω, H≪L, and W≲(H/L)U (4.12, 4.13, 4.14, 4.15; changes_requested)
- semantic gap **semantic_unverified_derivation**: The vertical Coriolis term is small compared with the vertical pressure-gradient scale: ρ0ΩHU/P ~ H/L ≪ 1 (4.13, 4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: Substituting W for U in the dissipation estimates gives AW/L² and ν_E W/H² ≲ ΩW ≪ ΩU, so dissipation is negligible (4.17, 4.18, 4.15; changes_requested)
- semantic gap **semantic_unverified_derivation**: Only the vertical pressure gradient and buoyancy remain, yielding the hydrostatic balance 0=-(1/ρ0)∂p/∂z-gρ/ρ0 as a leading-order asymptotic reduction (4.19; blocked)
- audit reason: The item uses verified equations 4.12–4.19; all expressions (U/L≲Ω, H≪L, W≲(H/L)U, P=ρ0ΩLU, the dissipation scales, and the hydrostatic balance with correct signs and 1/ρ0 factors) match the Lean records. All material preconditions (Ω>0, L>0, H>0, U>0, W≥0, ρ0≠0, eddy-coefficient variation scales) are stated in the public stem, and the item explicitly frames the result as an asymptotic leading-order reduction rather than an exact identity, avoiding the exact-equality overclaim flagged in the 4.19 semantic review. The derivations are not kernel-verified (semantic status changes_requested/blocked), so kernel_verified_derivation is false, but the item's claims do not exceed the source-supported, kernel-verified expressions; this is a pass with semantic-evidence gaps rather than a material defect.

### qb4::base1::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 4.13, 4.16, 4.19
- audit gap **public_evidence_invalid**: 4.19 hk_bf08f1a9bdbf Terms much smaller than the retained leading-order vertical balance may be dropped in the asymptotic limit.
- semantic gap **semantic_unverified_derivation**: With P=ρ0ΩLU, the ratio of the vertical Coriolis scale ΩU to the vertical pressure-gradient scale P/(ρ0H) is ρ0ΩHU/P = H/L ≪ 1, so the vertical Coriolis term is dropped and the vertical balance reduces to the hydrostatic balance (4.19). (4.13, 4.16, 4.19; blocked)
- audit reason: The item is a counterexample trap whose math is the elementary ratio ρ0ΩHU/P = H/L ≪ 1, using verified (4.13) H≪L and verified (4.16) P=ρ0ΩLU, and whose reference answer states the verified hydrostatic balance (4.19) with matching signs and factors. All material preconditions the ratio needs (ρ0≠0, L≠0, H≪L, asymptotic dropping of smaller terms) are stated in the public stem/assumptions. The Lean record for (4.19) is semantically blocked because it encodes exact vanishing of neglected terms, so the derivation to (4.19) is not kernel-verified, but the item's claim is the standard asymptotic reduction and is not overclaimed; this is an evidence gap, not a defect.

### qb4::base1::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.18, 4.15, 4.17
- semantic gap **semantic_unverified_derivation**: Substituting W for U in the dissipation estimates (4.17) gives A W/L^2 and ν_E W/H^2 ≲ Ω W; since Ω>0 and W≪U, ΩW≪ΩU, so the dissipation terms are negligible compared with the vertical Coriolis scale (4.18). (4.18, 4.17, 4.15; changes_requested)
- audit reason: The item's statement reproduces the kernel-verified expression of (4.18) verbatim (both dissipation bounds and the chain ΩW ≪ ΩU), and its rationale correctly invokes (4.17) with W substituted for U plus W ≪ U from (4.15) and Ω > 0. The public stem explicitly states Ω>0, H≪L, W≲(H/L)U, U/L≲Ω, ρ0≠0 and L≠0, covering the decisive Lean-required hypotheses (notably Ω>0, the only source-unclear hypothesis for 4.18). The remaining unchecked hypotheses belong to (4.15)/(4.17) and are either standard scaling background or not needed for the truth of the T/F claim, so no material defect exists; the derivation is source-supported but not kernel-verified as a derivation (semantic review changes_requested), which is a gap, not a failure.

### qb4::base1::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19
- audit gap **public_evidence_invalid**: 4.14 hk_dbe19a3049a7 $H>0$ and $L>0$, so $H/L$ is defined and multiplying by $H$ preserves the inequality.
- audit gap **public_evidence_invalid**: 4.15 hk_2891a2699373 U > 0, H > 0, and L > 0; W and U denote nonnegative characteristic velocity magnitudes.
- semantic gap **semantic_unverified_derivation**: Inertial terms are much smaller than \Omega U; vertical Coriolis is smaller than the pressure gradient by \rho_0\Omega H U/P \sim H/L \ll 1; dissipation terms satisfy \mathcal{A}W/L^2, \nu_E W/H^2 \lesssim \Omega W \ll \Omega U; hence only vertical pressure gradient and buoyancy remain, giving 0 = -(1/\rho_0)\,\partial p/\partial z - g\rho/\rho_0. (4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19; blocked)
- audit reason: The item's stem states the verified scaling inequalities 4.12–4.16 and the keyed option B matches the verified hydrostatic Boussinesq balance 4.19, with the rationale's dissipation comparisons matching 4.17–4.18 and the vertical Coriolis comparison following from 4.16 and 4.13. All public preconditions the item relies on (\Omega>0, H>0, L>0, U>0, W\ge0, \rho_0\neq0, L\neq0, H\ll L, W\lesssim(H/L)U, U/L\lesssim\Omega, P=\rho_0\Omega L U) are stated in the stem. The derivation is source-supported but not kernel-verified (4.19 semantic review is blocked), which is a semantic/evidence gap rather than a material defect; no wrong expression, missing material precondition, or key ambiguity was found.

### qb4::base1::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 4.13, 4.14, 4.15, 4.16, 4.18, 4.19
- semantic gap **semantic_unverified_derivation**: The vertical Coriolis term is smaller than the vertical pressure-gradient term by a factor of order H/L. (4.13, 4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: The vertical dissipation terms are negligible rather than of order ΩU. (4.18, 4.15; changes_requested)
- semantic gap **semantic_unverified_derivation**: The leading-order vertical balance is 0=-(1/ρ0)∂p/∂z-gρ/ρ0. (4.19, 4.18, 4.15, 4.13; blocked)
- semantic gap **semantic_unverified_derivation**: The vertical acceleration term W/T is much smaller than the vertical pressure gradient. (4.13, 4.14, 4.15, 4.16; changes_requested)
- audit reason: The item uses verified equations 4.13, 4.14, 4.15, 4.16, 4.18, and 4.19. The keyed options A and C match the verified scale ordering and hydrostatic balance, while B and D are correctly rejected. The public stem states the decisive nonzero denominators and scale assumptions, including ρ0≠0, L≠0, Ω>0, H≪L, W≲(H/L)U, and U/L≲Ω. The Lean records are not semantically passed, so the derivations are not claimed as kernel-verified derivations, but no material defect in the item's mathematical content was found.

### c32::qb4::base2 — pass_with_gaps (qa, 4.3) — coverage: full

- used verified equations: 4.13, 4.16, 4.19, 4.20
- audit gap **public_evidence_invalid**: 4.19 hk_3f309c0d8875 |f_*| is of order Omega, so |f_* u| has scale Omega U.
- semantic gap **semantic_unverified_derivation**: Setting rho -> 0 removes the buoyancy term from the hydrostatic balance, leaving 0 = -(1/rho_0) partial p/partial z. (4.19, 4.20; blocked)
- semantic gap **semantic_unverified_derivation**: The candidate vertical Coriolis balance f_* u would give a vertical pressure variation of scale rho_0 Omega H U, which is smaller than P = rho_0 Omega L U by H/L << 1, so p is nearly z-independent and the hydrostatic balance persists. (4.13, 4.16, 4.19, 4.20; blocked)
- suggested fix: Optionally state explicitly that L > 0 (and that the pressure scale is used as an order-of-magnitude scale) to align fully with the Lean side conditions; no material correction is required.
- audit reason: The item uses the verified hydrostatic balances (4.19) and (4.20), the pressure scale (4.16), and the shallow aspect ratio (4.13); all expressions match the Lean raw formulas. The public stem states rho_0 != 0, rho -> 0, the established pressure scale, H << L, and the vertical Coriolis scale Omega U, so the key scale comparison is supported. The Lean records are marked changes_requested and the derivation is not kernel-verified as a derivation, but the item does not overclaim Lean proof; this is an evidence gap rather than a material defect.

### qb4::base2::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 4.13, 4.16, 4.20
- audit gap **public_evidence_invalid**: 4.16 hk_6b0a5786d937 \rho_0 \neq 0 and L \neq 0 so that P/(\rho_0 L) is defined and multiplication by \rho_0 L is valid.
- audit gap **public_evidence_invalid**: 4.16 hk_1393fa79cc74 rho0 ≠ 0 and L ≠ 0 (explicit in Lean; required algebraically when clearing the denominator and implicit in the physical division).
- semantic gap **semantic_unverified_derivation**: The candidate vertical Coriolis balance produces a vertical pressure variation of scale $\rho_0\Omega H U$, whose ratio to $P=\rho_0\Omega L U$ is $H/L\ll 1$. (4.13, 4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: In the unstratified limit the hydrostatic balance reduces to $0=-(1/\rho_0)\,\partial p/\partial z$, so the hydrostatic balance does not fail. (4.20; changes_requested)
- audit reason: The item uses verified equations 4.13, 4.16, and 4.20. Its pressure scale and unstratified hydrostatic balance match the Lean expressions, and the decisive ratio $\rho_0\Omega H U/P=H/L\ll1$ follows directly from the stated $H\ll L$ and $P=\rho_0\Omega L U$. The public stem states the material nonzero denominators $\rho_0\neq0$ and $L\neq0$ and the unstratified limit. The derivation is not claimed to be kernel-verified, but the item's mathematical conclusion is supported by the verified expressions and source derivation.

### qb4::base2::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.16, 4.19, 4.20
- semantic gap **semantic_unverified_derivation**: Setting ρ→0 removes the buoyancy term from (4.19), and the vertical Coriolis pressure variation of scale ρ0 Ω H U is negligible compared with P = ρ0 Ω L U because H≪L, so the hydrostatic balance persists as (4.20). (4.16, 4.19, 4.20; blocked)
- audit reason: The item's expressions match verified (4.16), (4.19), and (4.20): the pressure scale P = ρ0 Ω L U, the hydrostatic balance with buoyancy, and its unstratified limit. The public statement explicitly gives ρ0 ≠ 0, ρ→0, H≪L, and P = ρ0 Ω L U, so the decisive preconditions are stated; the missing L≠0 is harmless because the item never divides by L. The asymptotic argument (vertical Coriolis pressure variation ρ0 Ω H U ≪ P) is supported by the source derivation summaries, though the semantic reviews are changes_requested/blocked, so kernel_verified_derivation is false and the harness may mark a semantic gap rather than a material defect.

### qb4::base2::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.16, 4.20, 4.19
- semantic gap **semantic_unverified_derivation**: Integrating the candidate vertical Coriolis balance f_* u over depth H gives a vertical pressure variation of scale ρ0 Ω H U, which is smaller than P = ρ0 Ω L U by H/L << 1, so p is nearly z-independent. (4.16, 4.20; changes_requested)
- audit reason: The item uses verified equations 4.16 (P = ρ0 Ω L U) and 4.20 (0 = -(1/ρ0) ∂p/∂z in the unstratified limit), and the keyed option B correctly gives the vertical pressure variation scale ρ0 Ω H U, which is smaller than P by H/L << 1. All public preconditions (ρ0 ≠ 0, ρ → 0, H << L, f_* u scale Ω U) are stated in the stem, and the rationale correctly classifies the distractors. The only gap is that the Lean derivations for 4.16 and 4.20 have semantic_status changes_requested, so kernel_verified_derivation is false, but this does not make the item defective.

### qb4::base2::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 4.16, 4.19, 4.20
- semantic gap **semantic_unverified_derivation**: The buoyancy term -gρ/ρ0 vanishes in the limit ρ→0. (4.19; blocked)
- semantic gap **semantic_unverified_derivation**: The candidate vertical Coriolis balance f_* u gives a vertical pressure variation of scale ρ0 Ω H U, which is much smaller than P = ρ0 Ω L U because H ≪ L. (4.16; changes_requested)
- semantic gap **semantic_unverified_derivation**: Because the vertical Coriolis balance is negligible, p is nearly z-independent and 0 = -(1/ρ0) ∂p/∂z holds in the limit. (4.19, 4.20; blocked)
- audit reason: The item uses verified equations 4.16, 4.19, and 4.20. The pressure scale P = ρ0 Ω L U matches 4.16, the buoyancy term -gρ/ρ0 matches 4.19, and the limit equation 0 = -(1/ρ0)∂p/∂z matches 4.20. The keyed options A, B, and D are correct under the stated stem: ρ→0 kills the buoyancy term, the vertical Coriolis pressure variation scales as ρ0 Ω H U = P·(H/L) ≪ P, and the hydrostatic balance persists with p nearly z-independent. Option C is correctly classified as false. The Lean semantic reviews are changes_requested/blocked, so kernel_verified_derivation is false, but the item's claims are supported by the verified expressions and source derivations; no material defect was found.

### c33::qb1::base1 — fail (qa, 4.4) — coverage: partial

- used verified equations: 4.21c, 4.21d
- used unverified equations: 4.21a
- **material/missing_premise**: The public stem does not state the differentiability/smoothness assumptions needed for the displayed partial derivatives and eddy-viscous divergence terms in 4.21c and 4.21d; the Lean records list this as a source-unclear hypothesis (hk_4755c1d50c35 and related smoothness caveats). Under the strict Chapter 4 pilot policy, this is material because the item's formulas and interpretive claims rely on those derivatives existing. → fix: Add to the public stem: 'Assume the fields u, v, w, p, ρ, 𝒜, and ν_E are sufficiently differentiable that all displayed partial derivatives exist.'
- **minor/unverified_math**: Equation 4.21a is cited in the item but is not kernel-verified (source_only); however, the item's displayed horizontal momentum equations are covered by the verified 4.21c record, so this is a coverage note rather than a material defect. → fix: Optionally cite 4.21c instead of 4.21a, or add a verified 4.21a record.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.21c): All fields and derivative values are represented as unrestricted real scalars without a spatial-temporal domain or regularity assumptions → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: The horizontal momentum equations predict u and v with advection, Coriolis deflection, pressure-gradient forcing, and eddy-viscous diffusion; the hydrostatic relation determines the vertical pressure gradient from density; continuity constrains the three-dimensional velocity field. (4.21c, 4.21d; blocked)
- suggested fix: Add to the public stem: 'Assume the fields u, v, w, p, ρ, 𝒜, and ν_E are sufficiently differentiable that all displayed partial derivatives exist.' Optionally replace the 4.21a citation with 4.21c or add a verified 4.21a record.
- audit reason: The item's displayed horizontal momentum equations, hydrostatic vertical balance, and incompressible continuity equation match the verified 4.21c and 4.21d records, and the nonzero reference density ρ0>0 is stated publicly. However, the public stem omits the differentiability/smoothness assumptions required for the displayed partial derivatives and eddy-viscous terms, which the Lean records flag as source-unclear hypotheses; under the strict Chapter 4 pilot policy this is a material missing premise. Equation 4.21a is unverified but its content is covered by 4.21c, so that is only a minor coverage note.

### qb1::base1::mc — pass_with_gaps (multiChoice, 4.4) — coverage: partial

- used verified equations: 4.21c, 4.21d
- used unverified equations: 4.21a
- semantic gap **semantic_unverified_derivation**: A and B give the correct horizontal Coriolis terms, and C is the hydrostatic vertical balance (4.21c); D is false because the incompressible continuity equation (4.21d) is ∂_x u + ∂_y v + ∂_z w = 0, not equal to ρ. (4.21c, 4.21d; blocked)
- audit reason: The item is a direct reading of the recapitulated Boussinesq system: verified 4.21c displays -fv in x-momentum, +fu in y-momentum, and 0 = -∂p/∂z - ρg, and verified 4.21d displays ∂u/∂x + ∂v/∂y + ∂w/∂z = 0, so keyed options A, B, C are correct and D is correctly rejected. The public stem states constant ρ0 > 0 (hence ρ0 ≠ 0) and constant g, covering the only material denominator condition; the remaining Lean hypotheses are proof-structure caveats not used by the item. The 4.21c semantic review is blocked, so no kernel-verified derivation is claimed, but the item asserts no derivation beyond the displayed equations. No material defect found.

### c33::qb1::base2 — pass_with_gaps (qa, 4.4) — coverage: partial

- used verified equations: 4.21e, 4.21c, 4.21d
- used unverified equations: 4.21a
- **minor/unverified_math**: Equation 4.21a (primitive horizontal x-momentum) is cited in the item but is only source_only in textbook-lean, not kernel-verified. The item's substantive formula (4.21e) and the other components (4.21c, 4.21d) are verified, so this is a coverage gap rather than a false statement. → fix: Optionally formalize 4.21a in textbook-lean; no change to the item text is required.
- audit gap **public_evidence_invalid**: 4.21c hk_f218b374f4fa \rho_0 \neq 0
- audit gap **public_evidence_invalid**: 4.21c hk_67949404a962 rho0 ≠ 0 (recorded, but not explicit in the source)
- audit gap **public_evidence_invalid**: 4.21e hk_543c3938296c u, v, w, and rho are differentiable enough for the product rule and divergence to apply.
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- audit gap **public_evidence_invalid**: 4.21e hk_ad934187bde3 Sufficient differentiability of the physical fields for the displayed partial derivatives to exist; abstracted away by treating derivative values as real parameters.
- semantic gap **semantic_unverified_derivation**: The five equations (4.21a–e) form a closed system for the five variables u, v, w, p, rho, and this closed set is called the primitive equations. (4.21e, 4.21c, 4.21d; blocked)
- audit reason: The item's density equation matches the kernel-verified 4.21e exactly, and its qualitative references to the momentum equations (4.21c) and incompressible continuity (4.21d) are consistent with the verified records. The public stem states the Boussinesq/constant-rho0>0 and differentiability preconditions, and the closure/primitive-equations claim is a qualitative statement supported by the source. The only gap is that 4.21a is source_only (unverified), which is a minor coverage note, not a material defect.

### qb1::base2::trap — pass_with_gaps (counterexample, 4.4) — coverage: partial

- used verified equations: 4.21e
- used unverified equations: 4.21a
- audit gap **public_evidence_invalid**: 4.21e hk_543c3938296c u, v, w, and rho are differentiable enough for the product rule and divergence to apply.
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- audit gap **public_evidence_invalid**: 4.21e hk_ad934187bde3 Sufficient differentiability of the physical fields for the displayed partial derivatives to exist; abstracted away by treating derivative values as real parameters.
- semantic gap **semantic_unverified_derivation**: In (4.21e), A multiplies the horizontal derivatives of rho while the vertical term is partial_z(kappa_E partial_z rho); the five equations (4.21a-e) form a closed system for u,v,w,p,rho. (4.21e; passed)
- audit reason: The item is a counterexample/trap item whose key claim is that the vertical diffusion coefficient in (4.21e) is kappa_E, not A. The verified 4.21e expression matches the item's expected correction exactly, and the public assumptions state the Boussinesq setting, the allowed variability of A and kappa_E, and sufficient differentiability. The closure remark (five equations for u,v,w,p,rho) is a qualitative count that does not rely on the unverified 4.21a expression. No material missing precondition or overclaim was found.

### qb1::base2::tf — pass_with_gaps (trueFalse, 4.4) — coverage: partial

- used verified equations: 4.21e, 4.21c, 4.21d
- used unverified equations: 4.21a
- audit gap **public_evidence_invalid**: 4.21c hk_f218b374f4fa \rho_0 \neq 0
- audit gap **public_evidence_invalid**: 4.21c hk_67949404a962 rho0 ≠ 0 (recorded, but not explicit in the source)
- audit gap **public_evidence_invalid**: 4.21e hk_543c3938296c u, v, w, and rho are differentiable enough for the product rule and divergence to apply.
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- audit gap **public_evidence_invalid**: 4.21e hk_ad934187bde3 Sufficient differentiability of the physical fields for the displayed partial derivatives to exist; abstracted away by treating derivative values as real parameters.
- semantic gap **semantic_unverified_derivation**: Equation (4.21e) has horizontal diffusion with coefficient A and vertical diffusion with coefficient kappa_E, and the five equations (4.21a–e) form a closed system for u,v,w,p,rho. (4.21e, 4.21c, 4.21d; blocked)
- audit reason: The item's substantive mathematical content is the coefficient placement in (4.21e), which matches the kernel-verified raw_latex exactly (A horizontal, kappa_E vertical), and the closure count of five equations for u,v,w,p,rho, which is consistent with verified 4.21c–e plus source-only 4.21a. The public assumptions state the Boussinesq constant rho0>0, sufficient differentiability, and the eddy-coefficient parameterization, covering the relevant source-unclear hypotheses for the used equations. The closure claim is not kernel-proved (4.21c/4.21d semantic reviews are changes_requested), but the item asserts no derivation beyond the displayed structure, so this is a tracked evidence gap rather than an overclaim. No material defect found.

### qb1::base2::mc — pass_with_gaps (multiChoice, 4.4) — coverage: partial

- used verified equations: 4.21e, 4.21c, 4.21d
- used unverified equations: 4.21a
- audit gap **public_evidence_invalid**: 4.21e hk_543c3938296c u, v, w, and rho are differentiable enough for the product rule and divergence to apply.
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- audit gap **public_evidence_invalid**: 4.21e hk_ad934187bde3 Sufficient differentiability of the physical fields for the displayed partial derivatives to exist; abstracted away by treating derivative values as real parameters.
- semantic gap **semantic_unverified_derivation**: The five equations (4.21a–e) correspond to the five unknowns u, v, w, p, ρ, so the system is closed (option D is false). (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item's keyed options A, B, C are literal restatements of the kernel-verified equation 4.21e (advective left-hand side with material derivative, horizontal coefficient 𝒜, vertical coefficient κ_E), and the closure claim in the rationale matches the verified 4.21c–e expressions in the five unknowns u, v, w, p, ρ. The public stem states the Boussinesq recapitulation context, constant ρ0>0 (so ρ0≠0), constant g, and sufficient differentiability, covering the applicable source-unclear hypotheses; the remaining Lean hypotheses are proof-structure caveats of derivations the item does not assert. No expression mismatch, missing material precondition, or overclaim was found.

### c33::qb2::base1 — pass_with_gaps (qa, 4.4) — coverage: full

- used verified equations: 032, 4.22a, 4.21c, 4.21d
- semantic gap **semantic_unverified_derivation**: Expanding the conservative flux terms by the product rule gives the non-conservative advective terms plus u times the velocity divergence, and incompressibility eliminates the divergence term, so the conservative and non-conservative advective forms are equivalent. (032, 4.21c, 4.21d, 4.22a; blocked)
- audit reason: The item uses the verified flux-form x-momentum LHS (032), the verified RHS (4.22a), the non-conservative advective terms of (4.21c), and the verified continuity equation (4.21d). All expressions match the Lean records, and the public stem states the needed preconditions: constant reference density ρ0>0 (so 1/ρ0 is defined) and sufficient differentiability of the velocity components and density. The product-rule/continuity equivalence is supported by the source and derivation summaries; although the relevant Lean records carry changes_requested semantic status so the derivation is not counted as kernel-verified, the item does not overclaim Lean verification. No material defect found.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.4) — coverage: full

- used verified equations: 4.22a, 4.21c, 4.21d
- audit gap **public_evidence_invalid**: 4.21c hk_4755c1d50c35 All fields and derivative values are represented as unrestricted real scalars without a spatial-temporal domain or regularity assumptions
- audit gap **public_evidence_invalid**: 4.21d hk_8004de158163 The identifiers `ux`, `vy`, and `wz` are externally interpreted as ∂u/∂x, ∂v/∂y, and ∂w/∂z; Lean itself treats them as arbitrary real numbers.
- semantic gap **semantic_unverified_derivation**: Applying the product rule to \partial(uu)/\partial x+\partial(vu)/\partial y+\partial(wu)/\partial z yields u\partial u/\partial x+v\partial u/\partial y+w\partial u/\partial z+u(\partial u/\partial x+\partial v/\partial y+\partial w/\partial z), so the equivalence with the non-conservative form requires \nabla\cdot\mathbf{u}=0 and is not a product-rule-only identity. (4.22a, 4.21c, 4.21d; blocked)
- audit reason: The item is a counterexample/trap item whose key correctly denies that the flux divergence equals the non-conservative advective terms by the product rule alone. The expressions used (the flux terms of 4.22a/032, the advective terms of 4.21c, and continuity 4.21d) all match the kernel-verified records, and the stated expansion with the extra u\nabla\cdot\mathbf{u} term is exactly what the verified 4.22a/4.22b/4.22c derivation summaries assert. The only Lean-required hypotheses touching the used terms are differentiability for the product rule and the incompressibility condition, both of which appear in the public text; the \rho_0\ne0 and diffusion-scalar caveats belong to terms the item does not use. The derivation is not kernel-verified as a derivation (semantic_status=changes_requested on 4.21c/4.21d/4.22a), which is an evidence gap only, not a defect in the item's claim.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.4) — coverage: full

- used verified equations: 4.21d, 4.22a
- semantic gap **semantic_unverified_derivation**: Expanding the conservative x-momentum flux terms by the product rule gives the advective terms plus u times the velocity divergence, which vanishes by incompressible continuity, so the two forms are equal. (4.21d, 4.22a; changes_requested)
- audit reason: The item asserts the standard product-rule identity ∂(uu)/∂x+∂(vu)/∂y+∂(wu)/∂z = u∂u/∂x+v∂u/∂y+w∂u/∂z + u(∂u/∂x+∂v/∂y+∂w/∂z), which vanishes under the verified incompressible continuity equation 4.21d; the expression matches the verified flux-form x-momentum LHS (4.22a/032). The public statement explicitly supplies the needed preconditions: constant reference density ρ0>0 (so 1/ρ0 is defined), sufficiently differentiable velocity components for the product rule, and the incompressible continuity equation. The key (true) and rationale are correct. The only gap is that the Lean semantic review for 4.21d/4.22a is changes_requested (scalarization caveats), so kernel_verified_derivation is false, but this is an evidence gap rather than a mathematical defect.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.4) — coverage: full

- used verified equations: 4.22a, 032, 4.21c, 4.21d
- semantic gap **semantic_unverified_derivation**: Option B is the conservative x-momentum equation (4.22a): flux-divergence advective terms, −fv Coriolis, pressure gradient with 1/ρ0, horizontal A-diffusion, vertical νE-diffusion. (4.22a, 032, 4.21c, 4.21d; blocked)
- audit reason: The keyed option B exactly matches the kernel-verified flux-form LHS (032) and the verified 4.22a RHS, including the −fv Coriolis sign, the 1/ρ0 pressure gradient, horizontal A-diffusion and vertical νE-diffusion. The public stem states the Boussinesq constant reference density ρ0>0 (so 1/ρ0 is defined), sufficient differentiability, and incompressible continuity, covering the relevant source-unclear hypotheses. Distractors A (non-conservative advective form of 4.21c), C (wrong Coriolis sign) and D (A instead of νE vertically) are correctly classified in the rationale. The only gap is that the 4.22a/4.21c Lean records have semantic_review status changes_requested, so the derivation is not kernel-verified as a derivation; this is an evidence gap, not a defect in the item.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.4) — coverage: full

- used verified equations: 032, 4.22a, 4.21c
- semantic gap **semantic_unverified_derivation**: The conservative x-momentum equation (4.22a) has advective terms ∂(uu)/∂x+∂(vu)/∂y+∂(wu)/∂z, Coriolis term -fv, pressure-gradient term -1/ρ0 ∂p/∂x, and vertical diffusion term ∂_z(ν_E ∂_z u); hence A and C are correct and B and D are false. (032, 4.22a, 4.21c; blocked)
- audit reason: The item is a component-identification multiple-choice question on the conservative x-momentum equation (4.22a). Option A matches the kernel-verified flux-form LHS (032) exactly, option C matches the verified pressure-gradient term -1/ρ0 ∂p/∂x of 4.22a, option B's +fv is contradicted by the verified -fv in 4.21c, and option D's ∂_z(A ∂_z u) is contradicted by the verified ∂_z(ν_E ∂_z u) in 4.22a. The public stem states ρ0>0 (so 1/ρ0 is well defined), sufficient differentiability, and incompressibility, covering the relevant Lean-required hypotheses; the remaining source_unclear entries are Lean proof-structure caveats not used by the item. No material defect found.

### c33::qb2::base2 — pass_with_gaps (qa, 4.4) — coverage: full

- used verified equations: 4.22b, 4.22c, 4.21c, 4.21d, 4.21e
- audit gap **public_evidence_invalid**: 4.21e hk_1a829ce0d18a Before using incompressibility, rho satisfies the flux-form balance d(rho)/dt? No—partial_t rho + div(rho u) = diffusion.
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- audit gap **public_evidence_invalid**: 4.21e hk_aa0330b2c0d3 The conservative/product-expanded flux balance `hflux`, introduced as a hypothesis rather than appearing explicitly in equation (4.21e).
- semantic gap **semantic_unverified_derivation**: Applying the product rule to the conservative flux terms produces the non-conservative advective terms plus a term proportional to ∂u/∂x+∂v/∂y+∂w/∂z; incompressible continuity sets that term to zero, so the flux forms are equivalent to the non-conservative forms. (4.22b, 4.22c, 4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item's conservative y-momentum and density equations match the verified 4.22b and 4.22c right-hand sides and the verified 4.21c/4.21e non-conservative forms, with the continuity equation 4.21d stated publicly. The public stem states the Boussinesq approximation, constant ρ0>0 (so ρ0≠0), and sufficient differentiability of u,v,w,ρ, covering the relevant source-unclear hypotheses. The asserted product-rule/continuity equivalence is supported by the Lean derivation summaries, though semantic review status is changes_requested so kernel_verified_derivation is recorded false; this is an evidence gap, not a material defect. No wrong expression, missing material precondition, or overclaim was found.

### qb2::base2::tf — pass_with_gaps (trueFalse, 4.4) — coverage: full

- used verified equations: 4.22c, 4.21e, 4.21d
- semantic gap **semantic_unverified_derivation**: The conservative density equation (4.22c) has advective terms ∂(uρ)/∂x+∂(vρ)/∂y+∂(wρ)/∂z and vertical diffusion term ∂_z(κ_E∂_zρ). (4.22c, 4.21e, 4.21d; changes_requested)
- audit reason: The item's statement matches verified 4.22c (vertical diffusion term ∂_z(κ_E∂_zρ)) and is consistent with verified 4.21e and 4.21d for the flux-form advective terms. The public stem states the Boussinesq/constant ρ0>0 context, sufficient differentiability, and incompressible continuity, covering the relevant smoothness and model preconditions. The only gap is that the Lean derivation for 4.22c/4.21d is marked changes_requested, so kernel_verified_derivation is false, but the item does not overclaim a Lean proof and the mathematical content is correct.

### qb2::base2::sc — pass_with_gaps (singleChoice, 4.4) — coverage: full

- used verified equations: 4.22c, 4.21e, 4.21d
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- semantic gap **semantic_unverified_derivation**: Option A is the conservative density equation (4.22c): flux-form advection with horizontal diffusivity 𝒜 and vertical diffusivity κ_E; B is the non-conservative advective form; C and D swap the diffusivity coefficients. (4.22c, 4.21e, 4.21d; changes_requested)
- audit reason: The item asks to identify the conservative density equation (4.22c). Option A's right-hand side exactly matches the kernel-verified 4.22c diffusion operator (horizontal 𝒜, vertical κ_E), and its flux-form left-hand side is the conservative rewrite of verified 4.21e using the publicly stated continuity 4.21d. The public stem states the Boussinesq approximation with ρ0>0, sufficient differentiability, and incompressible continuity, covering the relevant source-unclear hypotheses. Distractors B (non-conservative form), C (wrong vertical coefficient), and D (wrong horizontal coefficient) are correctly classified in the rationale. No material defect found; the only gap is that 4.22c's semantic review is changes_requested, which is a formalization caveat rather than an item error.

### qb2::base2::mc — pass_with_gaps (multiChoice, 4.4) — coverage: full

- used verified equations: 4.22b, 4.22c, 4.21c, 4.21e
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- semantic gap **semantic_unverified_derivation**: The conservative y-momentum equation (4.22b) contains +fu and vertical diffusion ∂_z(ν_E ∂_z v), not κ_E. (4.22b, 4.21c; blocked)
- semantic gap **semantic_unverified_derivation**: The conservative density equation (4.22c) has flux-form advective terms ∂(uρ)/∂x+∂(vρ)/∂y+∂(wρ)/∂z and vertical diffusion ∂_z(κ_E ∂_z ρ), not 𝒜. (4.22c, 4.21e; changes_requested)
- audit reason: The item is a multi-choice classification of the conservative y-momentum (4.22b) and density (4.22c) equations. The keyed options A (+fu) and C (flux-form advective terms) match the kernel-verified raw_latex of 4.21c/4.22b and 4.21e/4.22c, and the distractors B (κ_E in momentum) and D (𝒜 in density) are correctly false since the verified expressions use ν_E and κ_E respectively. The public stem states the Boussinesq approximation with ρ0>0, sufficient differentiability, and incompressible continuity, covering the relevant Lean side conditions (ρ0≠0, product-rule smoothness). The 4.21c/4.22b/4.22c records carry changes_requested semantic review, so no kernel-verified derivation is claimed, but the item asserts no derivation beyond reading off displayed terms, so no material defect exists.

### c34::qb1::base — pass_with_gaps (qa, 4.5) — coverage: partial

- used verified equations: 038, 4.23, 4.24
- used unverified equations: 4.21a
- semantic gap **semantic_unverified_derivation**: Dividing the eight-term scale sequence by Omega U yields 1/(Omega T), U/(Omega L), U/(Omega L), (WL/UH)(U/(Omega L)), 1, P/(rho0 Omega L U), A/(Omega L^2), and nu_E/(Omega H^2). (038, 4.23, 4.24; changes_requested)
- audit reason: The item uses the kernel-verified scale sequence 038 and the verified definitions 4.23 and 4.24; all eight terms and both normalized ratios match exactly. The public stem explicitly states the positivity/nonzero conditions Omega>0, T>0, L>0, H>0, rho0>0, U>0 and the three scaling assumptions, covering the relevant source-unclear hypotheses. The only derivation check is marked kernel_verified_derivation=false because the Lean records are changes_requested, but the item makes no overclaim and the algebra is correct.

### c34::qb1::trap — pass_with_gaps (counterexample, 4.5) — coverage: full

- used verified equations: 4.23, 4.24
- audit gap **public_evidence_invalid**: 4.23 hk_56e613d880d0 Omega != 0
- audit gap **public_evidence_invalid**: 4.23 hk_5b02ad0457e5 T != 0
- audit gap **public_evidence_invalid**: 4.23 hk_c49aaf7c0f4f Horizontal velocity components have a common nonzero characteristic scale U > 0.
- audit gap **public_evidence_invalid**: 4.23 hk_d0d15a25f0bc The local temporal acceleration scales as |\partial u/\partial t| \sim U/T.
- audit gap **public_evidence_invalid**: 4.23 hk_a9b6c6fbf704 The Coriolis acceleration scales as |f v| \sim \Omega U, with |f| taken on the order of \Omega.
- audit gap **public_evidence_invalid**: 4.23 hk_b4ff13cbe3c8 T, U, and \Omega are nonzero, with T>0, U>0, and \Omega>0.
- audit gap **public_evidence_invalid**: 4.23 hk_59a204eb4972 Ro_T is defined as the dimensionless ratio of the local time-rate scale to the Coriolis acceleration scale.
- audit gap **public_evidence_invalid**: 4.23 hk_3b938b2c0cb9 An auxiliary common velocity scale U is introduced and required to be nonzero, although it is not present in equation (4.23).
- audit gap **public_evidence_invalid**: 4.24 hk_fbe7d0121ffe Omega != 0
- audit gap **public_evidence_invalid**: 4.24 hk_7f7a5c5dae1e L != 0
- audit gap **public_evidence_invalid**: 4.24 hk_b4fbab259544 The Rossby number is formed as an order-of-magnitude comparison of advective acceleration with Coriolis acceleration.
- audit gap **public_evidence_invalid**: 4.24 hk_856ec55201b7 With characteristic velocity U and horizontal length scale L, advective acceleration scales as U^2/L and Coriolis acceleration as Omega U.
- audit gap **public_evidence_invalid**: 4.24 hk_785750b62fa5 U > 0 and Omega > 0 are nonzero characteristic scales.
- semantic gap **semantic_unverified_derivation**: Dividing the local-acceleration scale U/T by the Coriolis scale ΩU gives 1/(ΩT), so Ro_T = 1/(ΩT). (4.23; changes_requested)
- semantic gap **semantic_unverified_derivation**: Dividing the advective scale U^2/L by the Coriolis scale ΩU gives U/(ΩL), so Ro = U/(ΩL). (4.24; changes_requested)
- audit reason: The item is a trap/counterexample whose statement claims Ro_T = ΩT and Ro = ΩL/U, and whose reference answer correctly identifies these as reciprocals of the verified definitions Ro_T = 1/(ΩT) (4.23) and Ro = U/(ΩL) (4.24). All required nonzero/positivity and scaling hypotheses (Ω>0, T>0, L>0, U>0; scales U/T, U^2/L, ΩU; Coriolis as reference) are stated in the public assumptions, so no material precondition is missing. The algebra in the reference answer is correct and the classification of the statement as false is right. The only gap is that the Lean derivations for 4.23/4.24 carry semantic_review.status = changes_requested, so kernel_verified_derivation is false; this is an evidence gap, not a defect in the item.

### c34::qb1::tf — pass_with_gaps (trueFalse, 4.5) — coverage: full

- used verified equations: 4.23, 4.24
- semantic gap **semantic_unverified_derivation**: Dividing U/T by ΩU cancels U and gives 1/(ΩT), while dividing U²/L by ΩU cancels one factor of U and gives U/(ΩL). (4.23, 4.24; changes_requested)
- audit reason: The true/false statement uses verified equations 4.23 and 4.24, and both expressions Ro_T=1/(ΩT) and Ro=U/(ΩL) match the kernel-verified raw_latex exactly. The public statement explicitly supplies Ω>0, T>0, L>0, U>0 and the three scaling assumptions U/T, U²/L, and ΩU, so the relevant nonzero-denominator and positivity hypotheses are stated publicly. The rationale's cancellation derivation is algebraically correct; although the Lean semantic reviews are changes_requested, the item asserts only the elementary ratio definitions and does not overclaim a kernel-verified derivation.

### c34::qb1::sc — pass_with_gaps (singleChoice, 4.5) — coverage: full

- used verified equations: 4.23, 4.24
- semantic gap **semantic_unverified_derivation**: Ro_T = (U/T)/(ΩU) = 1/(ΩT) and Ro = (U^2/L)/(ΩU) = U/(ΩL). (4.23, 4.24; changes_requested)
- audit reason: The item uses verified equations 4.23 and 4.24, and option B's expressions Ro_T = 1/(ΩT) and Ro = U/(ΩL) match the kernel-verified formulas exactly. The public stem states all relevant positivity and scale assumptions (Ω>0, T>0, L>0, U>0, and the three term scales), so no material precondition is missing. The rationale correctly classifies the distractors as reciprocal or mis-cancelled variants. The only gap is that the semantic review status for 4.23/4.24 is changes_requested, so the derivation is not marked kernel-verified, but this is an evidence gap rather than a defect in the item.

### c34::qb1::mc — pass_with_gaps (multiChoice, 4.5) — coverage: full

- used verified equations: 038, 4.23, 4.24
- audit gap **public_evidence_invalid**: 038 hk_55a3415842ab If the subsequent dimensionless-ratio sequence were also to be represented, Omega != 0 and U != 0 would additionally be required.
- audit gap **public_evidence_invalid**: 4.23 hk_b4ff13cbe3c8 T, U, and \Omega are nonzero, with T>0, U>0, and \Omega>0.
- audit gap **public_evidence_invalid**: 4.24 hk_856ec55201b7 With characteristic velocity U and horizontal length scale L, advective acceleration scales as U^2/L and Coriolis acceleration as Omega U.
- audit gap **public_evidence_invalid**: 4.24 hk_785750b62fa5 U > 0 and Omega > 0 are nonzero characteristic scales.
- semantic gap **semantic_unverified_derivation**: A: (U/T)/(ΩU) = 1/(ΩT) (038, 4.23; changes_requested)
- semantic gap **semantic_unverified_derivation**: B: (U^2/L)/(ΩU) = U/(ΩL) (038, 4.24; changes_requested)
- semantic gap **semantic_unverified_derivation**: C is incorrect: (WU/H)/(ΩU) = W/(ΩH), not WL/(UH) (038; changes_requested)
- semantic gap **semantic_unverified_derivation**: D is incorrect: (ΩU)/(ΩU) = 1, not ΩU (038; changes_requested)
- audit reason: The item uses verified equations 038, 4.23 and 4.24. The public stem states all positive characteristic scales (Ω, T, L, H, ρ0, U > 0), which supply every nonzero-denominator and positivity condition the Lean records require for these equations. Options A and B match the verified expressions 1/(ΩT) and U/(ΩL), and the rationale correctly classifies C and D as false by direct cancellation. The only gap is that the Lean records carry semantic_status changes_requested, so kernel_verified_derivation is false; this is an evidence gap, not a material defect.

### c34::qb2::base1 — fail (qa, 4.5) — coverage: full

- used verified equations: 038, 4.25
- **material/missing_premise**: The item uses the ratio P/(rho_0 Omega L U) and the scale ratio WL/(UH), but the public stem states only Omega != 0 and H != 0. It does not state rho_0 != 0, L != 0, U != 0, or T != 0, which are required for the rational expressions and the comparison with the Coriolis scale to be well-defined. → fix: Add to the public stem: assume rho_0 != 0, L != 0, U != 0, and T != 0 (and, if positive characteristic scales are intended, state the relevant positivity assumptions).
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (038): Conventional interpretation of the rational expressions requires T != 0, L != 0, H != 0, and rho0 != 0 (or rho0*L != 0). → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (038): If the subsequent dimensionless-ratio sequence were also to be represented, Omega != 0 and U != 0 would additionally be required. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: The ratio WL/(UH) is generally on the order of the Rossby number itself, and P/(rho_0 Omega L U) is on the order of unity. (038, 4.24; changes_requested)
- semantic gap **semantic_unverified_derivation**: A small Ek indicates that dissipative terms may be negligible in the momentum equation but must still be retained because vertical friction produces an important boundary layer. (4.25; changes_requested)
- suggested fix: State in the public stem that rho_0 != 0, L != 0, U != 0, and T != 0 (and any intended positivity assumptions), in addition to Omega != 0 and H != 0; optionally phrase the order-of-magnitude and boundary-layer statements explicitly as scaling interpretations rather than exact consequences.
- audit reason: The item correctly uses the verified scale-ratio equation 038 and the verified Ekman-number definition 4.25, and its displayed expressions match those records. However, the public stem omits material denominator/nonzero conditions needed for the ratios it asks about, notably rho_0 != 0, L != 0, U != 0, and T != 0; under the strict Chapter 4 public-contract policy this is a material missing-premise defect. The qualitative order-of-magnitude and boundary-layer claims are also not kernel-verified derivations, though that alone would be a gap rather than a fail.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.5) — coverage: full

- used verified equations: 4.25
- audit gap **public_evidence_invalid**: 4.25 hk_a3e40c2d569b Omega != 0
- audit gap **public_evidence_invalid**: 4.25 hk_cb93f8bdf09e H != 0
- audit reason: The item is a qualitative counterexample about the Ekman number; its only mathematical content is the definition Ek = nu_E/(Omega H^2), which matches kernel-verified equation (4.25) exactly. The public statement explicitly supplies the nonzero-denominator conditions Omega != 0 and H != 0 that the Lean theorem requires, and the remaining semantic-review entries for (4.25) are Lean proof-structure artifacts (an auxiliary U) not used by the item. The claim that small Ek does not license dropping vertical friction is a physical/qualitative point, not a formula assertion, and is consistent with the verified definition and the item's stated correction. No material defect found.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.5) — coverage: full

- used verified equations: 4.25
- semantic gap **semantic_unverified_derivation**: Ek = ν_E/(Ω H²) measures vertical friction relative to the Coriolis term, and with ν_E = 10⁻² m²/s, Ω = 7.3×10⁻⁵ s⁻¹, H = 100 m, Ek ≈ 1.4×10⁻², which is small. (4.25; changes_requested)
- audit reason: The item's only mathematical content is the definition Ek = ν_E/(Ω H²), which matches kernel-verified equation 4.25 exactly, and the statement explicitly supplies the two nonzero-denominator conditions Ω≠0 and H≠0 that the Lean theorem requires. The numerical check is arithmetically correct (10⁻²/(7.3×10⁻⁵·10⁴) ≈ 1.4×10⁻²), so the keyed answer 'true' is supported. The remaining Lean hypotheses (auxiliary U, U≠0) are proof-structure artifacts of the formalization and are not used by the item. No material defect found.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.5) — coverage: full

- used verified equations: 4.25
- audit gap **public_evidence_invalid**: 4.25 hk_a3e40c2d569b Omega != 0
- audit gap **public_evidence_invalid**: 4.25 hk_cb93f8bdf09e H != 0
- audit reason: The item uses the kernel-verified definition (4.25), Ek = ν_E/(Ω H²), and the keyed option B reproduces it exactly. The public assumptions state the needed nonzero denominators Ω ≠ 0 and H ≠ 0, and the rationale correctly identifies the vertical-friction ratio as the Ekman number while rejecting the L-based and horizontal-friction distractors. The remaining Lean hypotheses concern an auxiliary U introduced only in the formalization and are not applicable to this item.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.5) — coverage: full

- used verified equations: 038, 4.24, 4.25
- semantic gap **semantic_unverified_derivation**: WL/(UH) is generally on the order of the Rossby number. (038, 4.24; changes_requested)
- semantic gap **semantic_unverified_derivation**: P/(rho_0 Omega L U) is on the order of unity. (038; changes_requested)
- semantic gap **semantic_unverified_derivation**: A small Ekman number does not permit dropping vertical friction because it creates an important boundary layer. (4.25; changes_requested)
- audit reason: The item uses the verified scale list (038), Rossby-number definition (4.24), and Ekman-number definition (4.25). The expressions WL/(UH), P/(rho_0 Omega L U), and Ek = nu_E/(Omega H^2) match the verified formulas, and the keyed options A, B, and D are consistent with the scaling statements and the small-but-retained Ekman-number discussion. The public stem states Omega != 0 and H != 0; the remaining nonzero/positivity conditions are not material to the qualitative multiple-choice claims. No material defect or overclaim was found, though the order-of-magnitude and boundary-layer claims are not kernel-verified derivations.

### c34::qb2::base2 — pass_with_gaps (qa, 4.5) — coverage: full

- used verified equations: 4.24, 4.25, 4.26
- semantic gap **semantic_unverified_derivation**: Writing Re = UL/ν_E as (U/(Ω L))(Ω H^2/ν_E)(L/H)^2 and substituting Ro and Ek gives Re = (Ro/Ek)(L/H)^2. (4.24, 4.25, 4.26; changes_requested)
- semantic gap **semantic_unverified_derivation**: For geophysical flows Ro is of order unity or slightly less, Ek << 1 and H/L << 1, so Re is extremely large even with eddy viscosity. (4.26; changes_requested)
- audit reason: The item uses the verified definitions of Ro and Ek and the verified identity 4.26, and its expressions match the Lean raw formulas exactly. All nonzero denominator conditions needed for the divisions (Ω, L, H, ν_E) are stated explicitly in the public stem. The algebraic derivation is supported by the source and kernel-verified expression, though the Lean records have changes_requested semantic status so the derivation is not counted as semantically verified; this is a gap, not a material defect. The qualitative large-Re conclusion follows from the stated geophysical regimes and does not overclaim a formal inequality.

### qb2::base2::trap — pass_with_gaps (counterexample, 4.5) — coverage: full

- used verified equations: 4.24, 4.25, 4.26
- semantic gap **semantic_unverified_derivation**: Substituting the definitions gives Re = (Ro/Ek)(L/H)^2, so the claimed factor (H/L)^2 is incorrect. (4.24, 4.25, 4.26; changes_requested)
- audit reason: The item uses the verified definitions of Ro and Ek and the verified identity 4.26, whose expression is Re = (Ro/Ek)(L/H)^2. The public statement explicitly says all scales are nonzero, covering the required denominators Ω, L, H, and ν_E. The item correctly identifies the reciprocal aspect-ratio factor as false, and no material missing premise or overclaim is present.

### qb2::base2::tf — pass_with_gaps (trueFalse, 4.5) — coverage: full

- used verified equations: 4.24, 4.25, 4.26
- semantic gap **semantic_unverified_derivation**: The algebraic identity Re=(Ro/Ek)(L/H)^2 follows from the definitions, and since Ro is of order unity or slightly less, Ek≪1 and H/L≪1, Re is extremely large. (4.24, 4.25, 4.26; changes_requested)
- audit reason: The item uses the verified definitions of Ro and Ek and the verified identity 4.26; the displayed expressions match exactly. The public statement explicitly says all scales are nonzero, covering the denominator conditions Ω≠0, L≠0, H≠0, ν_E≠0. The algebraic derivation is correct, and the qualitative conclusion that Re is extremely large follows from the stated Ro, Ek and aspect-ratio regimes. No material defect was found; the only gap is that the semantic review status is changes_requested, so the derivation is not credited as kernel-verified.

### qb2::base2::sc — pass_with_gaps (singleChoice, 4.5) — coverage: full

- used verified equations: 4.24, 4.25, 4.26
- semantic gap **semantic_unverified_derivation**: Substituting the definitions gives Re = (Ro/Ek)(L/H)^2, so A is correct. (4.24, 4.25, 4.26; changes_requested)
- audit reason: The item is a pure algebraic identity using the verified definitions of Ro (4.24), Ek (4.25) and the verified identity (4.26). The stem explicitly states all scales nonzero, covering the Lean-required nonzero denominators Ω, L, H, ν_E, and the keyed option A matches the verified expression exactly; distractors B, C, D are correctly false. The only gap is that the derivation is not semantically reviewed (changes_requested), which is a tracked gap rather than a material defect.

### qb2::base2::mc — pass_with_gaps (multiChoice, 4.5) — coverage: full

- used verified equations: 4.24, 4.25, 4.26
- semantic gap **semantic_unverified_derivation**: A is the correct algebraic identity: Re=(Ro/Ek)(L/H)^2. (4.24, 4.25, 4.26; changes_requested)
- semantic gap **semantic_unverified_derivation**: Because Ro is of order unity or slightly less while Ek<<1 and H/L<<1, the Reynolds number of geophysical flows is extremely large. (4.26; changes_requested)
- audit reason: The item uses the verified definitions of Ro and Ek and the verified identity 4.26. Option A matches the verified expression, while B inverts the aspect-ratio factor. The public stem states that all scales are nonzero, covering the denominator conditions needed for the formulas. Option C follows from the stated regime Ro of order unity or less, Ek<<1, and H/L<<1, while D is false because small Ek increases Ro/Ek. The semantic-review status of 4.26 is changes_requested, so the derivation is not claimed as semantically verified, but no material defect in the item was found.

### c34::qb2::base3 — pass_with_gaps (qa, 4.5) — coverage: full

- used verified equations: 4.27, 4.24
- semantic gap **semantic_unverified_derivation**: The ratio of the buoyancy term to the pressure-gradient term is Ro · gHΔρ/(ρ0U²), which defines Ri = gHΔρ/(ρ0U²). (4.27, 4.24; changes_requested)
- semantic gap **semantic_unverified_derivation**: For geophysical flows Ri may be much less than, on the order of, or much greater than unity, corresponding respectively to stratification effects being negligible, important, or dominant. (4.27; changes_requested)
- audit reason: The item uses verified equations 4.27 and 4.24. The reference answer's Ri = gHΔρ/(ρ0U²) matches equation 4.27 exactly, and the Ro = U/(ΩL) substitution matches equation 4.24. All nonzero-denominator conditions (ρ0, Ω, L, U, H) are explicitly stated in the public stem, and the scale-comparison interpretation is stated. The combined derivation is not kernel-verified because equation 4.24's semantic review is changes_requested, but this is a semantic/evidence gap rather than a material defect, and the qualitative stratification interpretation is consistent with the verified definition.

### qb2::base3::trap — pass_with_gaps (counterexample, 4.5) — coverage: full

- used verified equations: 4.24, 4.27
- semantic gap **semantic_unverified_derivation**: The hydrostatic scale ratio gHΔρ/P equals Ro·gHΔρ/(ρ0U²), so the Richardson number is gHΔρ/(ρ0U²), not gHΔρ/(ρ0ΩLU). (4.24, 4.27; changes_requested)
- semantic gap **semantic_unverified_derivation**: Ri may be much less than, on the order of, or much greater than unity depending on whether stratification is negligible, important, or dominant. (4.27; changes_requested)
- audit reason: The item is a counterexample trap: it correctly identifies the claimed expression gHΔρ/(ρ0ΩLU) as Ro·Ri rather than Ri, using the verified definitions Ro = U/(ΩL) (4.24) and Ri = gHΔρ/(ρ0U²) (4.27). The public stem states the nonzero denominators ρ0, Ω, L, U, H, and the reference answer correctly rejects both the wrong definition and the claim that Ri is always much less than unity. The derivation is not kernel-verified under a semantically passed formalization, but the item does not overclaim Lean verification and the mathematical content is correct.

### qb2::base3::tf — pass_with_gaps (trueFalse, 4.5) — coverage: full

- used verified equations: 4.27
- semantic gap **semantic_unverified_derivation**: The Richardson number is defined as gHΔρ/(ρ0U²) from the hydrostatic scale ratio, and for geophysical flows its value may be much less than, on the order of, or much greater than unity, depending on whether stratification effects are negligible, important or dominant. (4.27; changes_requested)
- audit reason: The item's only mathematical content is the definition of the Richardson number, which matches kernel-verified equation 4.27 exactly (gHΔρ/(ρ0U²)). The public statement explicitly supplies the nonzero denominators ρ0, U, H, Ω, L that the Lean record requires, and the qualitative interpretation of Ri ≪ 1, ~1, ≫ 1 as negligible/important/dominant stratification is the standard scale-comparison reading of that definition. No material missing precondition, wrong expression, or overclaim was found; the semantic review for 4.27 passed.

### qb2::base3::sc — pass_with_gaps (singleChoice, 4.5) — coverage: full

- used verified equations: 4.27, 4.24
- semantic gap **semantic_unverified_derivation**: The ratio gHΔρ/P with P ~ ρ0ΩLU equals Ro·gHΔρ/(ρ0U²), so the Richardson number is gHΔρ/(ρ0U²). (4.27, 4.24; changes_requested)
- audit reason: The item's keyed option B is exactly the kernel-verified Richardson number definition 4.27, and the rationale's use of Ro = U/(ΩL) matches verified equation 4.24. The public stem explicitly states all nonzero denominators (ρ0, Ω, L, U, H) and the scaling P ~ ρ0ΩLU, so no material precondition is missing. The algebraic ratio gHΔρ/P = Ro·gHΔρ/(ρ0U²) is correct, and the distractors are correctly classified (A is Ro·Ri, C is the reciprocal, D has the wrong denominator). The only gap is that 4.24's semantic review is changes_requested, so the derivation is not kernel-verified as a derivation; this is a semantic-evidence gap, not a defect in the item.

### qb2::base3::mc — pass_with_gaps (multiChoice, 4.5) — coverage: full

- used verified equations: 4.27, 4.24
- semantic gap **semantic_unverified_derivation**: The hydrostatic scale ratio equals Ro·gHΔρ/(ρ0U²), which defines Ri=gHΔρ/(ρ0U²); B is Ro·Ri, not Ri. (4.27, 4.24; changes_requested)
- audit reason: The item uses the kernel-verified Richardson-number definition (4.27) and the Rossby-number definition (4.24). Option A matches 4.27 exactly, while B is correctly identified as Ro·Ri rather than Ri. The public stem states the nonzero denominators rho0, Omega, L, U, and H, and the qualitative claims in C and D are consistent with the verified definition and its interpretation. No material defect was found.

### c35::qb1::base — pass_with_gaps (qa, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e, 4.7c
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: Equations (4.21) contain first-order time derivatives of u, v, and ρ, so u, v, ρ are state variables requiring initial conditions, while w and p have no time derivative and are diagnostic (4.21c, 4.21d, 4.21e; blocked)
- semantic gap **semantic_unverified_derivation**: Retaining a non-hydrostatic formalism makes ∂w/∂t appear (see 4.7c), so w passes from diagnostic to state variable and requires an initial condition (4.7c; blocked)
- audit reason: The item is a qualitative classification question whose claims are read directly off kernel-verified expressions: 4.21c displays ∂u/∂t and ∂v/∂t with 0 = -∂p/∂z - ρg (no ∂w/∂t, no ∂p/∂t), 4.21d has no time derivative, 4.21e displays ∂ρ/∂t, and 4.7c displays ∂w/∂t. All four expressions match the item's statements, and the item makes no algebraic derivation or quantitative claim that would require the blocked semantic reviews of 4.21c/4.7c or the unverified 4.21a/4.21b. The Lean-required side conditions (ρ0 ≠ 0, closure/averaging hypotheses, scalarization caveats) belong to derivations the item does not perform, so they are not material here. The only gap is that the classification is not itself a kernel-verified derivation (semantic reviews blocked), which the harness records as a gap rather than a defect.

### c35::qb1::trap — pass_with_gaps (counterexample, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e, 4.7c
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: In the hydrostatic equations (4.21), w and p have no time derivative and are diagnostic; retaining the non-hydrostatic formalism introduces ∂w/∂t in (4.7c), so w becomes a state variable requiring an initial condition, while p remains diagnostic. (4.21c, 4.21d, 4.21e, 4.7c; blocked)
- audit reason: The item is a qualitative counterexample about diagnostic versus state variables. The verified equations 4.21c, 4.21d, and 4.21e contain no ∂w/∂t or ∂p/∂t, while verified 4.7c explicitly contains ∂w/∂t, so the item's correction (w becomes a state variable requiring an initial condition in the non-hydrostatic formalism, while p remains diagnostic) is consistent with the kernel-verified expressions. No expression mismatch, missing material precondition, key ambiguity, or overclaim was found; the only gap is that the Lean derivations for 4.7c and 4.21c are semantically blocked, which is a coverage/evidence gap rather than a defect in the item as written.

### c35::qb1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: u, v, and ρ each require an initial condition because their equations contain first-order time derivatives, whereas w and p have no time derivative and are diagnostic. (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The T/F statement is a direct qualitative reading of the hydrostatic system (4.21): the verified 4.21c record shows ∂u/∂t and ∂v/∂t in the horizontal momentum equations and the hydrostatic z-momentum 0 = -∂p/∂z - ρg with no ∂w/∂t, verified 4.21d continuity has no time derivative, and verified 4.21e has ∂ρ/∂t. Thus u, v, ρ are prognostic and w, p diagnostic, matching the key. The only gaps are that 4.21a/b are source-only nodes and 4.21c is semantically blocked, but the item asserts no derivation beyond reading the displayed equations, and no missing precondition changes the truth of the statement.

### c35::qb1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: Equations (4.21) contain first-order time derivatives of u, v, and ρ, so these three fields are state variables needing initial conditions; w and p have no time derivative and are diagnostic. (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item is a qualitative prognostic/diagnostic classification of the hydrostatic system (4.21). Verified 4.21c and 4.21d contain no time derivatives of w or p, and verified 4.21e contains ∂ρ/∂t; the unverified 4.21a–b contain ∂u/∂t and ∂v/∂t. Thus option B is correct and the rationale correctly classifies the distractors. No material missing precondition or overclaim was found; the only gap is that 4.21a–b are not kernel-verified, which is a coverage note rather than a contradiction.

### c35::qb1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e, 4.7c
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: In the hydrostatic formalism u, v, ρ are state variables (first-order time derivatives in 4.21) while w and p are diagnostic (no time derivative). (4.21c, 4.21d, 4.21e; blocked)
- semantic gap **semantic_unverified_derivation**: In the non-hydrostatic formalism w becomes a state variable because 4.7c contains ∂w/∂t. (4.7c; blocked)
- semantic gap **semantic_unverified_derivation**: Pressure p is diagnostic in all formalisms and never a state variable. (4.21c, 4.7c; blocked)
- suggested fix: Optionally cite 4.21a/4.21b explicitly in the stem (or note that the horizontal momentum equations carry ∂u/∂t and ∂v/∂t) so the state-variable claim for u and v rests on kernel-verified text rather than source-only equations.
- audit reason: The item is a qualitative classification question whose keyed options are read directly off the kernel-verified expressions: 4.21c (0 = -∂p/∂z - ρg), 4.21d (continuity), and 4.21e (∂ρ/∂t + advection = diffusion) show that u, v, ρ carry time derivatives while w and p do not, and 4.7c begins with ∂w/∂t, so w becomes a state variable in the non-hydrostatic formalism. No option asserts a formula, sign, or factor that could conflict with Lean, and the rationale correctly marks D as false since p has no time derivative in either formalism. The Lean-required hypotheses (ρ0 ≠ 0, averaged continuity, eddy-viscosity closure, scalarization caveats) belong to derivations the item does not perform, so their absence from the public stem is not material. The only gap is that 4.21a/4.21b (the ∂u/∂t, ∂v/∂t carriers) are source-only and 4.21c/4.21d/4.7c carry changes_requested/blocked semantic reviews, so no kernel-verified derivation is claimed; this is a coverage/evidence gap, not a defect.

### c35::qb2::base1 — pass_with_gaps (qa, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: The standard hyperbolic/parabolic/elliptic classification applies to a single second-order linear PDE and determines boundary-data requirements through characteristics, but cannot be applied once and for all to the coupled GFD system (4.21). (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item is a qualitative question about PDE classification and boundary conditions. It correctly refers to the coupled GFD system (4.21), whose verified components 4.21c–e confirm that it is a coupled system rather than a single second-order equation. No formula, sign, or keyed expression is asserted, and the reference answer is consistent with the verified structure. The Lean records do not formally prove the qualitative classification claim, but the item does not overclaim a kernel-verified derivation.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: The standard hyperbolic/parabolic/elliptic classification of second-order PDEs cannot be applied once and for all to the coupled GFD system (4.21), and the number/type of boundary conditions may change with the evolving solution. (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item is a qualitative counterexample about the coupled system (4.21); it uses the verified components 4.21c–e only to identify the system as coupled and does not assert any formula or derivation that conflicts with Lean. The cited 4.21a–b are unverified, but the item's claim does not depend on their specific expressions. No material missing precondition, wrong expression, or overclaim was found; the classification/boundary-condition claim is source-supported but not kernel-verified, which is a coverage gap rather than a defect.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: The classification of the coupled GFD system (4.21) cannot be established once and for all; its type can change with the solution, and because information travels by both advection and waves, the number and type of required boundary conditions can change over time with the solution. (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item is a qualitative true/false statement about the coupled GFD system (4.21), not a formula-level derivation. It uses the verified component equations 4.21c–e only as the coupled system, and no expression, sign, or factor is contradicted. The Lean-required hypotheses for 4.21c–e are not applicable because the item does not perform the algebraic cancellations, product-rule expansions, or flux decompositions those hypotheses support. The claim that the system's type and boundary-condition count can change with the solution is source-supported qualitative reasoning; it is not kernel-verified as a derivation, but the item does not overclaim Lean verification. No material defect found.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: The standard hyperbolic/parabolic/elliptic classification of a single second-order PDE cannot be applied once and for all to the coupled GFD system (4.21), because the system is coupled and its type can change with the solution as advection and wave propagation enter or leave through the same boundary segment at different times. (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item is a qualitative single-choice question about why standard second-order PDE classification cannot fix boundary conditions for the coupled GFD system (4.21). The verified Lean records for 4.21c, 4.21d, and 4.21e confirm the coupled system structure, and the keyed option B is consistent with the source-supported qualitative claim. No expression mismatch, key contradiction, or material missing precondition was found for this qualitative use. The Lean records do not kernel-verify the qualitative classification derivation itself, but the item does not overclaim that they do.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: The GFD system (4.21) is coupled and more complicated than a single second-order equation, so the standard single-equation classification does not apply directly; its type can change with the solution because information is carried by both advection and wave propagation. (4.21c, 4.21d, 4.21e; blocked)
- audit reason: The item is a qualitative multiple-choice question about boundary-condition classification for the coupled GFD system (4.21). The verified equations 4.21c–e confirm that (4.21) is a coupled system of momentum, continuity, and density equations mixing advective and diffusive transport, which supports the keyed options A, C, and D and the rejection of B. No formula is misstated, and the item does not rely on any algebraic derivation whose Lean-required hypotheses (ρ0≠0, smoothness, flux balance) would need to be stated publicly. The only gap is that 4.21c/4.21d have blocked/changes_requested semantic review, so kernel_verified_derivation is false, but the item makes no formal derivation claim beyond the qualitative classification, so this is a pass with a semantic-evidence gap rather than a material defect.

### c35::qb4::base1 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.28, 4.29
- audit gap **public_evidence_invalid**: 4.29 hk_ca5bbe1098af ∂b/∂t = 0.
- audit gap **public_evidence_invalid**: 4.29 hk_5c495586d5e5 Along a fluid trajectory, dz/dt = w.
- audit gap **public_evidence_invalid**: 4.29 hk_d3d8781931a5 Along the same fluid trajectory, dx/dt = u and dy/dt = v.
- audit reason: The item uses verified equations 4.28 and 4.29, and its expressions match the verified raw_latex exactly: w = u b_x + v b_y at the bottom and d(z-b)/dt = 0 with b_t = 0. All required hypotheses for these two equations, including differentiability and the trajectory relations dx/dt = u, dy/dt = v, dz/dt = w, are stated in the public stem or assumptions. Both derivations are supported by source and kernel-verified with semantic review passed, and no material precondition or overclaim defect was found.

### qb4::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.28, 4.29
- audit gap **public_evidence_invalid**: 4.29 hk_ca5bbe1098af ∂b/∂t = 0.
- audit gap **public_evidence_invalid**: 4.29 hk_5c495586d5e5 Along a fluid trajectory, dz/dt = w.
- audit gap **public_evidence_invalid**: 4.29 hk_d3d8781931a5 Along the same fluid trajectory, dx/dt = u and dy/dt = v.
- audit reason: The item uses verified equations 4.28 and 4.29. Option A matches 4.28 exactly, option B matches the verified material condition 4.29 with the stated immobile-bottom condition ∂b/∂t=0, and option C is the correct flat-bottom specialization. Option D is correctly rejected because impermeability constrains only normal velocity, not tangential velocity. The public stem states the relevant differentiability and fixed-bottom conditions, and the key/rationale are consistent.

### c35::qb4::base2 — fail (qa, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- **material/missing_premise**: The public stem does not explicitly state the pointwise evaluation convention or the material-derivative expansion F_t+uF_x+vF_y+wF_z with F=z-eta, both of which are required by the semantic review of equation 4.30 and are used in the item's derivation. → fix: Add to the public stem: all derivatives are evaluated at the same point on z=eta, and along a fluid trajectory d/dt = partial_t + u partial_x + v partial_y + w partial_z with dz/dt=w.
- **material/missing_premise**: The public stem does not explicitly state that eta is independent of z (eta_z=0), which is needed to eliminate the w eta_z term in the derivation of 4.31. → fix: State explicitly that because the surface is the graph z=eta(x,y,t), eta has no z-dependence and partial eta/partial z=0.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.30): An implicit pointwise interpretation that all scalar parameters and derivatives are evaluated at the same point on the free surface `z = eta(x, y, t)`. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.30): An implicit definition of `gfd04_material_derivative` as the Eulerian directional derivative `F_t + u*F_x + v*F_y + w*F_z`, together with the substitution `F_t = -eta_t`, `F_x = -eta_x`, `F_y = -eta_y`, and `F_z = 1`. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (etat) not stated in public text for (4.31): The free surface is represented by z = eta(x,y,t), so eta is independent of z and partial eta/partial z = 0. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h30) not stated in public text for (4.31): Along a fluid trajectory, d/dt = partial/partial t + u partial/partial x + v partial/partial y + w partial/partial z, and dz/dt = w. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- audit gap **public_evidence_invalid**: 4.30 hk_54f667e4a831 The free-surface boundary is the level set F = z - eta(x, y, t) = 0.
- semantic gap **semantic_unverified_derivation**: Expanding d(z-eta)/dt=0 along a trajectory gives w - eta_t - u eta_x - v eta_y = 0, hence w = eta_t + u eta_x + v eta_y at z=eta. (4.30, 4.31; blocked)
- suggested fix: Add to the public stem: all derivatives are evaluated at the same point on z=eta; along a fluid trajectory d/dt = partial_t + u partial_x + v partial_y + w partial_z with dz/dt=w; and because z=eta(x,y,t), eta is independent of z so partial eta/partial z=0.
- audit reason: The item uses verified equations 4.30 and 4.31, and its expressions match the kernel-verified formulas. However, under the strict Chapter 4 public-contract policy, the stem omits material hypotheses required by the semantic review of 4.30 and by the derivation of 4.31: pointwise evaluation on z=eta, the explicit material-derivative expansion, and eta_z=0. These omissions make the derivation incomplete as publicly stated, so the item fails.

### qb4::base2::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- semantic gap **semantic_unverified_derivation**: Expanding d(z-η)/dt = 0 along a trajectory gives w - η_t - uη_x - vη_y = 0, hence w = η_t + uη_x + vη_y at z = η; omitting η_t is valid only for a time-independent surface. (4.30, 4.31; blocked)
- audit reason: The item is a counterexample trap about the free-surface kinematic condition. Its corrected expression w = η_t + uη_x + vη_y at z = η matches the kernel-verified raw statement of Eq. (4.31), and the material-surface premise matches Eq. (4.30). The public stem states the material-surface, single-valued free-surface, and differentiability conditions; the omitted trajectory-derivative expansion is standard and does not change the truth of the counterexample. The derivation is source-supported but not kernel-verified under a semantically passed formalization because Eq. (4.31) has semantic review blocked; this is a coverage/evidence gap, not a material defect in the item.

### qb4::base2::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- semantic gap **semantic_unverified_derivation**: The material-surface condition d(z−η)/dt = 0 expands to w − η_t − uη_x − vη_y = 0 because ∂η/∂z = 0 and dz/dt = w; rearranging gives w = η_t + uη_x + vη_y at z = η. (4.30, 4.31; blocked)
- audit reason: The true/false statement reproduces the kernel-verified Eq. (4.31) exactly, and the rationale's starting point matches the verified material-surface condition Eq. (4.30). The public statement already carries the decisive preconditions (single-valued free surface with overturning waves excluded, material surface, sufficient differentiability near the surface, evaluation at z = η); the remaining unstated items (η independent of z, the material-derivative expansion) are standard definitional content of the material-surface condition and do not change the truth of the keyed answer. The derivation is source-supported but not semantically kernel-verified (4.31 review blocked, 4.30 changes_requested), which is a recorded evidence gap rather than a defect in the item.

### qb4::base2::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.31
- semantic gap **semantic_unverified_derivation**: Expanding d(z−η)/dt = 0 at the free surface gives w = η_t + u η_x + v η_y, so option B is the kinematic boundary condition. (4.31; blocked)
- audit reason: The item asks for the free-surface kinematic boundary condition and keys option B, which reproduces the kernel-verified expression of equation 4.31 exactly (w = η_t + u η_x + v η_y at z = η). The stem publicly states the decisive preconditions: single-valued surface z = η(x,y,t) with overturning waves excluded, material-surface treatment, and sufficient differentiability of η and the velocity components. The distractors are correctly classified (A omits η_t, C has wrong advection signs, D omits horizontal advection). The only gap is that the Lean derivation of 4.31 is semantically blocked, so kernel_verified_derivation is false, but the item asserts no stronger claim than the verified expression and source derivation.

### qb4::base2::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- audit gap **public_evidence_invalid**: 4.30 hk_06ec6c1d82fe An implicit pointwise interpretation that all scalar parameters and derivatives are evaluated at the same point on the free surface `z = eta(x, y, t)`.
- semantic gap **semantic_unverified_derivation**: The condition follows from d(z-η)/dt=0 evaluated at z=η. (4.30; changes_requested)
- semantic gap **semantic_unverified_derivation**: The condition is w = ∂η/∂t + u∂η/∂x + v∂η/∂y at z=η. (4.30, 4.31; blocked)
- semantic gap **semantic_unverified_derivation**: If η is independent of t and horizontally uniform, the condition reduces to w=0 at z=η. (4.31; blocked)
- audit reason: The item uses the verified free-surface material condition (4.30) and kinematic condition (4.31). The keyed options A, B, and C match those expressions and the stated material-surface, non-overturning, and differentiability assumptions; D is correctly rejected because tangential motion is allowed. The semantic-review caveats concern Lean proof structure and do not make the item's mathematical claims false or non-unique.

### c35::qb5::base1 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.28, 4.31
- audit gap **public_evidence_invalid**: 4.31 hk_3f9a5eb859f9 There is no appreciable mass penetration across the free surface, so it is a material surface.
- semantic gap **semantic_unverified_derivation**: Under the rigid-lid approximation (η displacement neglected), the free-surface condition w = ∂η/∂t + u ∂η/∂x + v ∂η/∂y reduces to w = 0. (4.31; blocked)
- audit reason: The item uses verified equations 4.28 (bottom kinematic condition) and 4.31 (free-surface kinematic condition), and its stated expressions match the Lean raw_latex exactly. The reductions to w = 0 for a flat bottom and for the rigid-lid approximation are direct algebraic specializations of those verified expressions. The public stem states the physical preconditions (flat impermeable bottom, rigid-lid free surface, material-surface condition), and no keyed claim overreaches the verified/source-supported content. The blocked semantic review of 4.31 is a Lean proof-structure caveat, not a defect in the item's qualitative statement.

### qb5::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.28, 4.30, 4.31
- audit gap **public_evidence_invalid**: 4.31 hk_a1b58f980075 The free surface is represented by z = η(x,y,t), so η is independent of z and ∂η/∂z = 0.
- semantic gap **semantic_unverified_derivation**: Under the rigid-lid approximation the free-surface kinematic condition reduces to w = 0. (4.30, 4.31; blocked)
- audit reason: The item's claim is the flat-bottom specialization of verified Eq. (4.28) (b_x = b_y = 0 gives w = 0) and the rigid-lid specialization of the free-surface kinematic condition (4.30)/(4.31) with η ≡ 0, which also gives w = 0. Expressions match the verified raw_latex, and the public statement supplies the physical preconditions (flat, impermeable bottom; rigid-lid free surface). The semantic-review caveats on 4.30/4.31 concern Lean proof structure and do not affect this qualitative reduction, so no material defect exists.

### qb5::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.28, 4.30, 4.31
- semantic gap **semantic_unverified_derivation**: Under the rigid-lid approximation the free surface is treated as fixed, so its kinematic condition reduces to w = 0. (4.30, 4.31; blocked)
- audit reason: The item uses verified equations 4.28, 4.30 and 4.31. Option B is correct: a flat impermeable bottom gives w=0 from 4.28, and the rigid-lid approximation fixes η so the free-surface kinematic condition 4.31 reduces to w=0. The distractors are correctly classified, and no material precondition or overclaim affects the qualitative answer.

### qb5::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.28, 4.30, 4.31
- semantic gap **semantic_unverified_derivation**: Under the rigid-lid approximation, the free-surface kinematic condition reduces to w=0 (option B), dropping ∂η/∂t (contradicting option D). (4.31; blocked)
- audit reason: The item is a qualitative multiple-choice question whose keyed options A and B follow directly from verified Eqs. (4.28) and (4.31): setting bottom slopes to zero in (4.28) gives w=0, and setting η≡0 (rigid lid) in (4.31) gives w=0 while dropping ∂η/∂t, so distractors C and D are correctly classified as false. No expression mismatch, no material missing precondition (the stem states flat, impermeable bottom and rigid-lid free surface), and no overclaim: the item does not assert a Lean-proved derivation of (4.31), whose semantic review is blocked, but only the direct substitution consequence of the verified statement. The only gap is that the Lean derivation of (4.31) is not semantically verified, which is a harness-level gap, not a defect in the item.

### c35::qb5::base2 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- audit gap **public_evidence_invalid**: 4.30 hk_f98039d186fb Excluding overturning waves, the free surface is single-valued and can be written as z = eta(x, y, t).
- audit gap **public_evidence_invalid**: 4.30 hk_54f667e4a831 The free-surface boundary is the level set F = z - eta(x, y, t) = 0.
- audit gap **public_evidence_invalid**: 4.30 hk_839a081b3988 The free surface is a material surface: a boundary function F vanishes identically for fluid parcels remaining on it, so dF/dt = 0 along that boundary.
- audit gap **public_evidence_invalid**: 4.31 hk_3f9a5eb859f9 There is no appreciable mass penetration across the free surface, so it is a material surface.
- audit gap **public_evidence_invalid**: 4.31 hk_a1b58f980075 The free surface is represented by z = η(x,y,t), so η is independent of z and ∂η/∂z = 0.
- semantic gap **semantic_unverified_derivation**: For a genuine free surface the boundary is z = η(x,y,t), so the kinematic condition must be imposed at a location that changes in time and depends on the flow itself; this is a moving-boundary problem. (4.30, 4.31; blocked)
- audit reason: The item is a qualitative boundary-condition question whose mathematical content is the moving-boundary nature of the free-surface kinematic condition (verified equations 4.30 and 4.31) and the impermeability condition at a vertical lateral wall. The item's description of the free surface as z = η(x,y,t) and of the condition being imposed at a flow-dependent, time-varying location matches the verified expressions, and the zero-normal-velocity statement at a vertical wall is the standard impermeability condition consistent with the verified no-penetration assumptions. No formula, sign, or factor is misstated, and no material precondition is missing for a qualitative claim. The semantic review status of 4.30/4.31 is changes_requested/blocked, so Lean is not credited with a kernel-verified derivation, but the item makes no derivation claim beyond what the source supports; this is a coverage/evidence gap, not a defect.

### qb5::base2::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- audit gap **public_evidence_invalid**: 4.30 hk_f98039d186fb Excluding overturning waves, the free surface is single-valued and can be written as z = eta(x, y, t).
- audit gap **public_evidence_invalid**: 4.30 hk_54f667e4a831 The free-surface boundary is the level set F = z - eta(x, y, t) = 0.
- audit gap **public_evidence_invalid**: 4.30 hk_839a081b3988 The free surface is a material surface: a boundary function F vanishes identically for fluid parcels remaining on it, so dF/dt = 0 along that boundary.
- audit gap **public_evidence_invalid**: 4.31 hk_3f9a5eb859f9 There is no appreciable mass penetration across the free surface, so it is a material surface.
- semantic gap **semantic_unverified_derivation**: The free surface z = η(x,y,t) is a moving boundary, so the kinematic condition is imposed on a moving boundary rather than at a fixed height. (4.30, 4.31; blocked)
- semantic gap **semantic_unverified_derivation**: At a vertical lateral wall, impermeability requires the normal component of the horizontal velocity to vanish, not the tangential component. (4.30, 4.31; blocked)
- audit reason: The item is a qualitative true/false trap about boundary conditions. Its two claims are (i) that the free surface z = η(x,y,t) is a moving boundary, which is exactly the content of the kernel-verified material-surface condition 4.30 and the kinematic condition 4.31, and (ii) that impermeability at a vertical wall constrains the normal, not tangential, horizontal velocity, a standard kinematic fact. The reference answer correctly identifies both parts of the stated claim as false and gives the correct corrections. No formula is misstated, no keyed option is contradicted, and the item does not overclaim a Lean derivation; the semantic-review caveats on 4.30/4.31 concern the formal expansion of the material derivative, which the item does not perform.

### qb5::base2::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.30
- audit gap **public_evidence_invalid**: 4.30 hk_f98039d186fb Excluding overturning waves, the free surface is single-valued and can be written as z = eta(x, y, t).
- semantic gap **semantic_unverified_derivation**: Because the free surface is at z = η(x,y,t), which varies in time and depends on the flow, the kinematic boundary condition is a moving-boundary problem. (4.30; changes_requested)
- audit reason: The item is a qualitative true/false statement about the moving-boundary nature of the free-surface kinematic condition. It uses verified equation 4.30, whose surface representation z = η(x,y,t) and material condition d(z−η)/dt = 0 at the free surface directly support the claim that the boundary location changes in time and depends on the flow. No algebraic expression is asserted, so there is no wrong-expression defect. The Lean semantic review for 4.30 is changes_requested, so the derivation is not kernel-verified under a semantically reviewed formalization, but this is an evidence gap rather than a material defect; the item's key (true) and rationale are consistent with the verified statement.

### qb5::base2::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- audit gap **public_evidence_invalid**: 4.30 hk_f98039d186fb Excluding overturning waves, the free surface is single-valued and can be written as z = eta(x, y, t).
- audit gap **public_evidence_invalid**: 4.30 hk_54f667e4a831 The free-surface boundary is the level set F = z - eta(x, y, t) = 0.
- audit gap **public_evidence_invalid**: 4.30 hk_06ec6c1d82fe An implicit pointwise interpretation that all scalar parameters and derivatives are evaluated at the same point on the free surface `z = eta(x, y, t)`.
- audit gap **public_evidence_invalid**: 4.31 hk_a1b58f980075 The free surface is represented by z = η(x,y,t), so η is independent of z and ∂η/∂z = 0.
- semantic gap **semantic_unverified_derivation**: A genuine free surface makes the kinematic boundary condition a moving-boundary problem because the condition is imposed at z=η(x,y,t), which changes in time and depends on the flow. (4.30, 4.31; blocked)
- audit reason: The item is a qualitative multiple-choice question about the free-surface kinematic condition and impermeability at vertical walls. Its keyed statements A and B match the verified free-surface equations 4.30 and 4.31, and D correctly states the zero-normal-velocity condition at an impermeable vertical wall; C is correctly rejected because impermeability constrains the normal, not tangential, component. No material missing precondition or overclaim affects the key. The semantic-review caveats on 4.30/4.31 concern the formal derivation of the expanded kinematic condition, which the item does not assert.

### c35::qb6::base1 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.32, 4.33
- semantic gap **semantic_unverified_derivation**: Integrating hydrostatic balance from z=0 to z=eta with constant rho_0 and using p_sea(z=eta)=p_atm,sea level gives p_sea(z=0)=p_atm,sea level + rho_0 g eta. (4.32, 4.33; changes_requested)
- audit reason: The item uses verified equations 4.32 and 4.33. Its pressure-continuity statement and hydrostatic integration match the verified expressions, and the public stem states the relevant physical approximations, sign convention, constant-density range, and atmospheric-pressure approximation. The derivation of 4.33 is not kernel-verified as a derivation because its semantic review is changes_requested, but the item does not overclaim Lean verification and no material mathematical defect is present.

### qb6::base1::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.32, 4.33
- semantic gap **semantic_unverified_derivation**: Pressure continuity at $z=\eta$ and hydrostatic integration with $z$ positive upward give $p_{\mathrm{sea}}(z=0)=p_{\mathrm{atm,sea\,level}}+\rho_0 g\eta$, so the claimed minus sign is false. (4.32, 4.33; changes_requested)
- audit reason: The item uses verified equations 4.32 and 4.33. Its pressure-continuity premise and corrected hydrostatic result match the verified expressions, including the decisive plus sign. The public stem states the relevant physical and hydrostatic preconditions, and the item correctly identifies the claimed minus sign as false. The derivation is source-supported but not counted as kernel-verified because equation 4.33 has changes_requested semantic review; this is an evidence gap rather than a material defect in the item.

### qb6::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.32, 4.33
- semantic gap **semantic_unverified_derivation**: Pressure continuity at the interface plus hydrostatic balance with constant rho_0 and sea-level atmospheric pressure implies p_sea(z=0)=p_atm,sea level + rho_0 g eta. (4.32, 4.33; changes_requested)
- audit reason: The true/false statement uses verified equations 4.32 and 4.33, and both expressions match the kernel-verified formulas, including the plus sign in rho_0 g eta. The public statement explicitly includes the relevant physical approximations and hydrostatic assumptions, including constant rho_0 over 0 <= z <= eta and sea-level atmospheric pressure. The derivation is source-supported, though the semantic review status for 4.33 is changes_requested, so Lean derivation verification is not claimed. No material defect was found.

### qb6::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.32, 4.33
- semantic gap **semantic_unverified_derivation**: Pressure continuity at z=eta and hydrostatic integration with constant rho_0 give p_sea(z=0) = p_atm,sea level + rho_0 g eta. (4.32, 4.33; changes_requested)
- audit reason: The item uses verified equations 4.32 and 4.33. The keyed option B exactly matches the verified expression p_sea(z=0) = p_atm,sea level + rho_0 g eta, and the public stem states the relevant interface, hydrostatic, constant-density, upward-z, and atmospheric-pressure approximations. The rationale correctly identifies the sign and rejects the distractors. Although the Lean derivation for 4.33 is not counted as kernel-verified because its semantic review is changes_requested, the item does not overclaim a Lean proof and the mathematical content is correct.

### qb6::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.32, 4.33
- semantic gap **semantic_unverified_derivation**: B follows by integrating dp/dz = -rho g downward from z=eta to z=0 with constant rho_0, giving p_sea(z=0) = p_atm,sea level + rho_0 g eta. (4.32, 4.33; changes_requested)
- audit reason: The item uses verified equations 4.32 and 4.33. Option A matches the verified pressure-continuity statement at the interface, and option B matches the verified expression p_sea(z=0) = p_atm,sea level + rho_0 g eta with the correct sign and factor. All physical preconditions the Lean theorems rely on (neglect of surface tension and normal viscous traction, negligible interface inertia, z positive upward, hydrostatic balance, constant rho_0 over 0<=z<=eta, atmospheric pressure approximated by its sea-level value) are stated in the public stem, so no material missing premise. C is the wrong-sign distractor and D contradicts the explicit rho_0 g eta term, so the key {A, B} and rationale are consistent. The only gap is that Lean's derivation of 4.33 has semantic review changes_requested, which is a harness-tracked gap, not an item defect.

### qb6::base2::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.28
- semantic gap **semantic_unverified_derivation**: In the viscous case the no-slip condition (zero velocity) holds at a fixed solid boundary; in the inviscid approximation with negligible boundary layer only impermeability is imposed and slip is allowed. (4.28; passed)
- audit reason: The item is a qualitative single-choice question on boundary conditions at a fixed impermeable solid boundary. Its keyed option B correctly states viscous no-slip and inviscid impermeability-with-slip, which is consistent with the kernel-verified kinematic no-penetration condition (4.28) and with the textbook's boundary-condition discussion. No formula is misstated, no material precondition is missing (the only unstated condition is a technical differentiability side condition that does not affect the qualitative answer), and the rationale correctly classifies the distractors. The no-slip/inviscid-slip contrast is not itself a kernel-verified derivation, but the item makes no stronger mathematical claim than the source supports.

### c35::qb7::base1 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.34
- audit gap **public_evidence_invalid**: 4.34 hk_642dce509eb2 $\tau^x$ and $\tau^y$ are the interfacial stress components exerted by the atmosphere onto the sea.
- semantic gap **semantic_unverified_derivation**: Continuity of tangential stress at the air-sea interface, with surface-slope contributions neglected, gives the ocean-side surface shear conditions rho_0 nu_E du/dz = tau^x and rho_0 nu_E dv/dz = tau^y. (4.34; changes_requested)
- audit reason: The item uses verified equation 4.34 and reproduces its two surface shear-stress equalities exactly. The public stem states the Boussinesq reference density rho_0>0, constant eddy viscosity, tangential-stress continuity, the meaning of tau^x and tau^y, and the neglected surface-slope approximation. The only caveat is that the Lean semantic review for 4.34 is marked changes_requested, so the derivation is not counted as kernel-verified, but this is an evidence gap rather than a material defect in the item.

### qb7::base1::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.34
- semantic gap **semantic_unverified_derivation**: At a moving air-sea interface the full velocity need not vanish; the correct conditions are continuity of velocity and tangential stress, giving the ocean-side shear conditions (4.34) with generally nonzero surface velocity. (4.34; changes_requested)
- audit reason: The item is a counterexample/trap item whose mathematical content is the surface shear-stress condition (4.34) plus the qualitative claim that no-slip does not apply at a moving air-sea interface. The two shear relations in the stem match the kernel-verified raw_latex of 4.34 exactly, and the public stem states the tangential-stress continuity, the meaning of tau^x/tau^y, and the vertical-shear representation. The false premise (full velocity vanishing at the moving interface) is correctly identified as false, and the reference answer's correction is consistent with the verified expression. The only gap is that the Lean derivation of 4.34 has semantic_review changes_requested, so kernel_verified_derivation is false; this is a semantic/evidence gap, not a material defect in the item.

### qb7::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.34
- semantic gap **semantic_unverified_derivation**: Matching the ocean-side vertical eddy-viscous shear flux to the atmospheric wind stress, with surface-slope contributions neglected, yields rho_0 nu_E du/dz = tau^x and rho_0 nu_E dv/dz = tau^y at the surface. (4.34; changes_requested)
- audit reason: The item uses verified equation 4.34, and its two surface shear-stress expressions match the kernel-verified formula exactly. The public statement explicitly supplies the relevant physical and modeling conditions: constant rho_0>0 and nu_E, tangential-stress continuity, atmospheric-to-sea stress orientation, and neglected surface-slope contributions. The only semantic-review caveats concern auxiliary Lean variables and formalization-domain details, not a missing scientific premise or an overclaim in the item.

### qb7::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.34
- semantic gap **semantic_unverified_derivation**: Tangential-stress continuity with the atmospheric stress gives the positive-sign ocean-side surface shear conditions rho_0 nu_E du/dz = tau^x and rho_0 nu_E dv/dz = tau^y. (4.34; changes_requested)
- audit reason: The item uses verified equation 4.34, and keyed option A reproduces its positive-sign surface shear conditions exactly. The public stem states the relevant physical preconditions: constant Boussinesq rho_0 > 0, constant nu_E, tangential-stress continuity, atmospheric stress orientation, and neglect of surface-slope contributions. The rationale correctly rejects the sign-reversed option B, the slip/no-slip confusion in C, and the unwarranted surface-velocity-vanishing condition in D. The only gap is that the Lean derivation for 4.34 is not semantically approved, which is an evidence gap rather than a material defect in the item.

### qb7::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.34
- semantic gap **semantic_unverified_derivation**: Tangential-stress continuity with the atmospheric wind stress, together with neglected surface-slope contributions, gives the ocean-side surface shear conditions rho0*nuE*du/dz = tau^x and rho0*nuE*dv/dz = tau^y. (4.34; changes_requested)
- audit reason: The item uses verified equation 4.34. Option B matches its expressions exactly, and the public stem states the tangential-stress continuity, atmospheric stress definition, and neglected surface-slope approximation needed for the surface shear conditions. Option A is the standard fixed-wall no-slip condition, option C is correctly rejected because a moving interface does not require zero full velocity, and option D correctly states the physical basis for B. The only gap is that the 4.34 derivation is not kernel-verified because its semantic review requested changes, but the item does not overclaim Lean proof of that derivation.

### c35::qb7::base2 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.35
- semantic gap **semantic_unverified_derivation**: The bulk wind-stress parameterization is an empirical closure relation, not a relation derived from the governing equations. (4.35; changes_requested)
- audit reason: The item uses verified equation 4.35 and reproduces its two component formulas exactly, including the definition of U_10. The public stem states the quadratic dependence and the 10 m wind-speed definition, and the reference answer correctly gives C_d approximately 0.0015 for wind over the sea. The only caveat is that the Lean semantic review for 4.35 is changes_requested, so the empirical-closure remark is source-supported but not a kernel-verified derivation; this does not make the item defective.

### qb7::base2::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.35
- semantic gap **semantic_unverified_derivation**: The quadratic wind-stress law is τ^x = C_d ρ_air U_10 u_10 and τ^y = C_d ρ_air U_10 v_10; replacing U_10 by U_10^2 would make the stress cubic in wind speed. (4.35; changes_requested)
- audit reason: The item is a counterexample/trap item about the bulk wind-stress parameterization (4.35). Its stated correct expressions τ^x = C_d ρ_air U_10 u_10 and τ^y = C_d ρ_air U_10 v_10, with U_10 = sqrt(u_10^2 + v_10^2) and C_d ≈ 0.0015, match the kernel-verified raw_latex of 4.35 exactly, and the public stem states the relevant definitions (U_10, ρ_air, C_d). The false premise (U_10^2 factor) is correctly identified as false, and the reference answer's observation that U_10^2 would make the stress cubic is a correct dimensional/power-counting consequence of the verified expression. No material missing precondition, wrong expression, or key contradiction was found; the only gap is that Lean's semantic review of 4.35 is changes_requested and the derivation is not kernel-proved, which is a coverage note rather than a defect in the item's mathematical content.

### qb7::base2::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.35
- semantic gap **semantic_unverified_derivation**: D: the wind stress is a quadratic function of the 10 m wind vector, so each stress component is proportional to the wind speed times the corresponding wind component. (4.35; changes_requested)
- audit reason: The item uses only verified equation 4.35. Option A reproduces the kernel-verified raw_latex exactly, option B restates the stated C_d ≈ 0.0015 over the sea, and option D correctly describes the quadratic structure U_{10}·u_{10}, U_{10}·v_{10}; option C is the intended false distractor (U_{10}^2 instead of U_{10}) and the key correctly excludes it. The stem publicly states the wind-speed definition, air density, drag coefficient and quadratic parameterization, so no material precondition is missing. Equation 4.35's semantic review is changes_requested, so no kernel-verified derivation is claimed, but the item asserts no derivation beyond the verified expression itself.

### c35::qb8::base1 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.36
- audit gap **public_evidence_invalid**: 4.36 hk_44fe8f968bbd At the air-sea interface the vertical heat flux is prescribed by a law F(T_sea, T_air, u_10, cloudiness, moisture, ...), determined from observations or exchange laws.
- audit gap **public_evidence_invalid**: 4.36 hk_78e69737eb4c The vertical turbulent heat flux in the ocean is represented as -κ_T ∂T/∂z.
- audit gap **public_evidence_invalid**: 4.36 hk_5fcd9c6dcdd9 The prescribed air-sea heat flux F is set equal to the ocean-side diffusive heat flux evaluated at the actual sea surface z = η.
- semantic gap **semantic_unverified_derivation**: For a scalar advection–diffusion equation, Dirichlet prescribes the value, Neumann prescribes the gradient (diffusive flux), and Cauchy/Robin prescribes the total advective-plus-diffusive flux uT − κ_T ∂T/∂x; an insulating boundary has total flux zero. (4.36; changes_requested)
- audit reason: The item is a qualitative classification of boundary-condition types for an advection–diffusion scalar, with the one-dimensional total-flux expression uT − κ_T ∂T/∂x and the insulating case (total flux zero). The only verified equation used, 4.36, matches the item's diffusive-flux structure (−κ_T ∂T/∂z at z = η) with no sign or factor conflict, and the item's public stem states the advection–diffusion setting and the flux example. The classification itself is not a kernel-verified derivation (4.36's semantic review is changes_requested), so kernel_verified_derivation is false, but this is a source-supported qualitative claim rather than an overclaim, and no material missing precondition or key contradiction was found.

### qb8::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.36
- semantic gap **semantic_unverified_derivation**: A Cauchy/Robin boundary condition prescribes the total advective-plus-diffusive flux, and for an insulating boundary this total flux is zero. (4.36; changes_requested)
- audit reason: The item is a qualitative true/false statement about Cauchy/Robin boundary conditions for an advection–diffusion scalar. It uses the verified surface heat-flux equation 4.36 only as background for the diffusive-flux form -κ_T ∂T/∂z; the item's total advective-plus-diffusive flux expression and zero-flux insulating-boundary claim are consistent with that verified expression and do not contradict it. No material missing precondition, wrong expression, or key contradiction was found. The derivation is not kernel-verified as a standalone theorem, but the item does not overclaim Lean verification.

### qb8::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.36
- semantic gap **semantic_unverified_derivation**: Option C (prescribing uT - κ_T ∂T/∂x) is the Cauchy/Robin (mixed) condition; A is Dirichlet, B and D are Neumann-type. (4.36; changes_requested)
- audit reason: The item is a qualitative single-choice classification of boundary-condition types. Its keyed option C (prescribing the total advective-plus-diffusive flux uT - κ_T ∂T/∂x) is the standard Cauchy/Robin mixed condition, and the distractors A (Dirichlet), B (Neumann gradient), and D (diffusive-flux Neumann) are correctly classified in the rationale. The verified equation 4.36 is a flux-type (Neumann) surface condition consistent with this classification; no expression mismatch, key ambiguity, or material missing precondition was found. The only caveat is that 4.36's semantic review is changes_requested and the item does not rely on its specific empirical law F, so the derivation is not Lean-proved, but this does not make the item defective.

### c35::qb8::base2 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.36
- audit gap **public_evidence_invalid**: 4.36 hk_44fe8f968bbd At the air-sea interface the vertical heat flux is prescribed by a law F(T_sea, T_air, u_10, cloudiness, moisture, ...), determined from observations or exchange laws.
- audit gap **public_evidence_invalid**: 4.36 hk_78e69737eb4c The vertical turbulent heat flux in the ocean is represented as -κ_T ∂T/∂z.
- audit gap **public_evidence_invalid**: 4.36 hk_5fcd9c6dcdd9 The prescribed air-sea heat flux F is set equal to the ocean-side diffusive heat flux evaluated at the actual sea surface z = η.
- semantic gap **semantic_unverified_derivation**: Evaluating the flux-matching condition at z=0 instead of z=η is acceptable because the introduced error is much smaller than the error in the heat-flux estimate itself. (4.36; changes_requested)
- audit reason: The item is a qualitative QA about the air–sea heat-flux boundary condition and uses verified equation 4.36. The reference answer reproduces the verified expression exactly (minus sign, κ_T, evaluation at z=η, argument list of F) and states all three source-explicit premises (F prescribed empirically, gradient-diffusion form, matching at z=η) plus the z=0 simplification rationale. No material missing precondition, wrong expression, or overclaim was found; the only gap is that the z=0 error claim is source-supported but not kernel-verified, which does not make the item defective.

### qb8::base2::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.36
- semantic gap **semantic_unverified_derivation**: The exchange function F is not derived from the governing equations; it is an empirical law prescribed from observations or exchange laws, and the corrected statement equates the ocean-side diffusive heat flux at z=η to this prescribed F. (4.36; changes_requested)
- audit reason: The item uses verified equation 4.36, and its expression matches the verified formula exactly, including the minus sign, evaluation at z=η, and the argument list of F. The item's central claim—that F is a prescribed empirical exchange law rather than derived from the governing equations—is directly supported by the verified 4.36 record and its derivation summary. No material missing precondition, wrong expression, key ambiguity, or overclaim was found; the semantic review status of 4.36 is changes_requested, but the item does not assert a Lean-verified derivation, so this is a tracked gap rather than a defect.

### qb8::base2::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.36
- semantic gap **semantic_unverified_derivation**: Evaluating the heat-flux matching condition at z=0 instead of z=η introduces an error much smaller than the error in the heat-flux estimate itself. (4.36; changes_requested)
- audit reason: The item uses verified equation 4.36 and reproduces its flux-matching expression, including the minus sign, evaluation at z=η, and the listed arguments of F. The public statement also states the relevant source premises: the gradient-diffusion flux form, the empirical exchange function, and evaluation at the actual surface. The z=0 error-comparison clause is source-supported but not kernel-verified as a derivation; this is a coverage/evidence gap rather than a material defect in the item as written.

### qb8::base2::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.36
- audit gap **public_evidence_invalid**: 4.36 hk_44fe8f968bbd At the air-sea interface the vertical heat flux is prescribed by a law F(T_sea, T_air, u_10, cloudiness, moisture, ...), determined from observations or exchange laws.
- audit gap **public_evidence_invalid**: 4.36 hk_78e69737eb4c The vertical turbulent heat flux in the ocean is represented as -κ_T ∂T/∂z.
- audit gap **public_evidence_invalid**: 4.36 hk_5fcd9c6dcdd9 The prescribed air-sea heat flux F is set equal to the ocean-side diffusive heat flux evaluated at the actual sea surface z = η.
- semantic gap **semantic_unverified_derivation**: The exchange function F is prescribed from observations or exchange laws, not derived from the governing equations (option C is false). (4.36; changes_requested)
- semantic gap **semantic_unverified_derivation**: Imposing the heat-flux condition at z=0 instead of z=eta introduces an error much smaller than the error in the heat-flux estimate itself (option D). (4.36; changes_requested)
- audit reason: The item's keyed options A, B and D align with verified Eq. (4.36): the gradient-diffusion flux form, the argument list of F, and the z=0 simplification are all stated in the verified record, and option C is correctly marked false because F is prescribed rather than derived. No expression mismatch or material missing precondition was found. The only gap is that the Lean semantic review for 4.36 is changes_requested, so the derivation claims are source-supported but not kernel-verified derivations; this is a pass_with_gaps situation rather than a material defect.

### c35::qb8::base3 — fail (qa, 4.6) — coverage: full

- used verified equations: 4.37
- **material/missing_premise**: The public stem does not state that T, S, and rho are differentiable in z at the boundary point, nor that the derivatives are evaluated at one common boundary point. The derivation differentiates the state equation and evaluates the resulting flux relation at a boundary, so these conditions are required under the strict Chapter 4 pilot policy. → fix: Add to the public stem: 'Assume T, S, and rho are differentiable in z at the boundary point, and evaluate all derivatives at that same boundary point.'
- **material/missing_premise**: Required Lean hypothesis (h_eos) not stated in public text for (4.37): The fields T, S, and \rho are differentiable in z over the region or boundary where the relation is applied. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.37): `drho`, `dT`, and `dS` denote derivative values at one common boundary point, despite their Lean type being unrestricted real numbers. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Differentiating rho = -alpha T + beta S with respect to z and multiplying by the common diffusivity nu_E yields the density flux relation 4.37. (4.37; changes_requested)
- suggested fix: Add to the question stem: 'Assume T, S, and rho are differentiable in z at the boundary point, and evaluate all derivatives at that same boundary point.'
- audit reason: The item uses verified equation 4.37, and its displayed flux relation matches the verified expression exactly, including signs and the common diffusivity factor. However, the public stem omits the required differentiability of T, S, and rho in z and the common-boundary-point evaluation condition, both of which are source-unclear Lean hypotheses for 4.37 and are needed for the stated differentiation/evaluation derivation. Under the strict Chapter 4 pilot policy this is a material missing premise, so the item fails as written.

### qb8::base3::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.37
- semantic gap **semantic_unverified_derivation**: Differentiating rho = -alpha T + beta S with respect to z and multiplying by the common diffusivity nu_E gives nu_E ∂rho/∂z = -alpha nu_E ∂T/∂z + beta nu_E ∂S/∂z, so the plus-sign temperature term is incorrect. (4.37; changes_requested)
- audit reason: The item is a counterexample/trap question whose false statement has a plus sign on the temperature term, and whose reference answer correctly identifies the sign error and gives the corrected relation matching kernel-verified equation 4.37 exactly. The public stem states the linearized EOS, constant alpha and beta, and common diffusivity nu_E, which are the material preconditions for the sign check. The only unstated conditions (differentiability in z, common boundary point) are harmless for a sign-structure counterexample and do not change the truth of the keyed correction. The derivation is source-supported and the corrected expression is kernel-verified, though Lean's semantic review is changes_requested because the theorem assumes the differentiated form; this is a gap, not a defect in the item's claim.

### qb8::base3::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.37
- semantic gap **semantic_unverified_derivation**: Differentiating ρ = -αT + βS with respect to z (constant α, β) and multiplying by the common diffusivity ν_E gives ν_E ∂ρ/∂z = -α ν_E ∂T/∂z + β ν_E ∂S/∂z. (4.37; changes_requested)
- audit reason: The item's statement reproduces verified equation 4.37 exactly (same signs, factors, and common diffusivity ν_E), and the public statement explicitly supplies every precondition the Lean record requires: the linearized EOS ρ = -αT + βS, constant α and β, differentiability of T, S, ρ, a common diffusivity ν_E, and evaluation at a common boundary point. The rationale's derivation (differentiate the EOS in z, multiply by ν_E) is elementary and correct under those stated assumptions. The only gap is that Lean's semantic review of 4.37 is changes_requested (it assumes the differentiated form), so kernel_verified_derivation is false; this is an evidence gap, not a defect in the item as written.

### qb8::base3::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.37
- semantic gap **semantic_unverified_derivation**: Option A follows directly from differentiating rho = -alpha T + beta S with respect to z and multiplying by nu_E. (4.37; changes_requested)
- audit reason: The item uses verified equation 4.37, and keyed option A matches its signs and common nu_E factor exactly. The public stem states the linearized state equation, constant alpha and beta, differentiability of T, S, and rho, and the common turbulent diffusivity, covering the relevant hypotheses. The rationale correctly classifies the distractors by their sign errors. The only gap is that the derivation is not semantically kernel-verified because 4.37 has changes_requested review status, which is a pass-with-gaps evidence issue rather than a material defect.

### qb8::base3::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.37
- audit gap **public_evidence_invalid**: 4.37 hk_dbc8563c3759 \rho = -\alpha T + \beta S
- audit gap **public_evidence_invalid**: 4.37 hk_bac182803d90 The linearized expansion coefficients \alpha and \beta are constant with respect to z.
- audit gap **public_evidence_invalid**: 4.37 hk_23a01e1c84ed The same turbulent diffusivity \nu_E multiplies the vertical derivatives of \rho, T, and S.
- semantic gap **semantic_unverified_derivation**: The density flux is the weighted sum -α ν_E ∂T/∂z + β ν_E ∂S/∂z, obtained by differentiating the linearized state equation and multiplying by the common diffusivity ν_E. (4.37; changes_requested)
- audit reason: The item's keyed options A, B, C and the rationale reproduce verified equation 4.37 exactly, including the signs, the common diffusivity ν_E, and the linearized state equation with z-constant α and β. The public options state the linearized EOS, the z-constancy of α and β, and the equal-diffusivity assumption; the only unstated Lean side conditions are differentiability and pointwise evaluation, which are harmless for this qualitative multiple-choice item and do not change any keyed option. Option D is correctly classified as false because the flux relation alone is not a complete boundary condition. No material defect found; the semantic-review caveat on 4.37 is noted but does not make the item defective.

### qb8::base4::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.36
- audit gap **public_evidence_invalid**: 4.36 hk_5fcd9c6dcdd9 The prescribed air-sea heat flux F is set equal to the ocean-side diffusive heat flux evaluated at the actual sea surface z = η.
- semantic gap **semantic_unverified_derivation**: A tracer receives a condition of the same Dirichlet/Neumann/Cauchy type as temperature and salinity; zero total flux is common when there is no tracer input; Neumann and Cauchy/Robin conditions are also admissible; the tracer obeys an advection–diffusion equation and requires a boundary condition. (4.36; changes_requested)
- audit reason: The item is a qualitative multiple-choice question about admissible boundary-condition types for an advected–dispersed tracer. Its keyed options A and B are consistent with the kernel-verified flux-matching boundary condition 4.36 (a Neumann-type condition equating a prescribed surface flux to the ocean-side gradient-diffusion flux), and the stem states the tracer is advected and dispersed, which justifies requiring a boundary condition and rules out D. Distractors C (only Dirichlet) and D (no boundary condition) are correctly classified as false. No expression mismatch, missing material precondition, or overclaim was found; the only gap is that the general classification claim is not itself Lean-proved (4.36 semantic review is changes_requested), which is a coverage/evidence gap rather than a defect.

### c36::qb1::base — fail (qa, 4.7) — coverage: full

- used verified equations: 4.38, 4.39, 4.40
- **material/missing_premise**: The public stem does not state that the nodal values used in the Taylor analysis satisfy tilde{T}_1 = T(x_1) and tilde{T}_2 = T(x_2), nor does it state the exact cubic-truncation/no-higher-order-remainder condition required by the semantic review of (4.39). → fix: Add to the public stem that the two nodal values are identified with the smooth field at the symmetric nodes and that the Taylor expansion is truncated exactly through the cubic term for the displayed approximation.
- **material/missing_premise**: The public stem does not state the semantic-review condition that the neglected cubic-derivative term vanishes exactly, rather than merely being O(Δx^2), nor that the derivative placeholders are treated as independent real scalars. → fix: State explicitly that the displayed relation is obtained after setting the cubic-derivative truncation term to zero, or rephrase the item as an asymptotic approximation and align the Lean semantic review accordingly.
- **material/missing_premise**: Required Lean hypothesis (hplus) not stated in public text for (4.39): \tilde{T}_1 = T(x_1) and \tilde{T}_2 = T(x_2) for the local Taylor-expansion analysis. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.39): The two node values are exactly the cubic Taylor truncations T_b ± h*Tp + h^2/2*Tpp ± h^3/6*Tppp, with no higher-order terms. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.40): An exact boundary-gradient expansion `(Tt2 - Tt1) / dx = dTdx + (dx^2 / 24) * d3Tdx3` with no higher-order remainder. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.40): Exact vanishing of the neglected cubic-derivative term `(dx^2 / 24) * d3Tdx3 = 0`, rather than its having only second-order size or being dropped asymptotically. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.40): `dTdx` and `d3Tdx3` are treated as independent real scalars rather than derivatives of a common temperature function. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- audit gap **public_evidence_invalid**: 4.38 hk_82ffeeecd491 Grid node m is placed exactly on the boundary.
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- audit gap **public_evidence_invalid**: 4.40 hk_22a6a9ff3546 In the boundary gradient approximation, neglect the $O(\Delta x^2)$ term $(\Delta x^2/24)\,\partial^3T/\partial x^3|_{x_b}$.
- semantic gap **semantic_unverified_derivation**: Taylor-expanding the smooth field about x_b and subtracting gives the second-order boundary-gradient approximation (4.39). (4.39; changes_requested)
- semantic gap **semantic_unverified_derivation**: Neglecting the O(Δx^2) term and substituting into -κ_T ∂T/∂x = q_b yields tilde{T}_1 = tilde{T}_2 + Δx q_b/κ_T. (4.39, 4.40; changes_requested)
- suggested fix: Add the missing public assumptions: tilde{T}_1 = T(x_1), tilde{T}_2 = T(x_2), exact Taylor truncation through the cubic term, and either exact vanishing of the cubic-derivative term or an explicit asymptotic-approximation formulation; also state that the derivative placeholders are treated as independent real scalars if that is the intended Lean interpretation.
- audit reason: The item uses verified equations (4.38), (4.39), and (4.40), and its displayed expressions match the Lean formulas. However, the public stem omits material hypotheses required by the semantic review of (4.39) and (4.40): identification of the nodal values with T(x_1), T(x_2), exact cubic truncation, exact vanishing of the neglected term, and the scalar-parameter interpretation. Under the strict Chapter 4 public-contract policy, these omissions make the item defective as written.

### c36::qb1::trap — fail (counterexample, 4.7) — coverage: full

- used verified equations: 4.39, 4.40
- **material/missing_premise**: The public stem does not state that T is sufficiently smooth (Taylor order) for the centered-difference expansion used in 4.39, nor that the O(Δx²) truncation term is neglected in passing to 4.40. Under the strict Chapter 4 pilot policy these are material omissions for a derivation-based item. → fix: Add to the stem: 'Assume T is sufficiently smooth near x_b for the centered Taylor expansion, and neglect the O(Δx²) truncation term.'
- **material/missing_premise**: Required Lean hypothesis (hplus) not stated in public text for (4.39): \tilde{T}_1 = T(x_1) and \tilde{T}_2 = T(x_2) for the local Taylor-expansion analysis. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hplus) not stated in public text for (4.39): T is at least five times differentiable in a neighborhood of x_b. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hplus) not stated in public text for (4.39): Terms of order O(Δx^4) in the divided difference are neglected after retaining the leading O(Δx^2) truncation term. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.39): The two node values are exactly the cubic Taylor truncations T_b ± h*Tp + h^2/2*Tpp ± h^3/6*Tppp, with no higher-order terms. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (htrunc) not stated in public text for (4.40): In the boundary gradient approximation, neglect the O(Δx^2) term (Δx^2/24) ∂^3T/∂x^3|_{x_b}. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.40): An exact boundary-gradient expansion (Tt2 - Tt1) / dx = dTdx + (dx^2 / 24) * d3Tdx3 with no higher-order remainder. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.40): Exact vanishing of the neglected cubic-derivative term (dx^2 / 24) * d3Tdx3 = 0, rather than its having only second-order size or being dropped asymptotically. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.40): dTdx and d3Tdx3 are treated as independent real scalars rather than derivatives of a common temperature function. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: From the centered difference (T̃2 − T̃1)/Δx ≃ ∂T/∂x and −κ_T ∂T/∂x = q_b, one obtains T̃1 = T̃2 + Δx q_b/κ_T, so the claimed minus sign is wrong. (4.39, 4.40; changes_requested)
- suggested fix: State in the stem that T is sufficiently smooth near x_b for the centered Taylor expansion and that the O(Δx²) truncation term is neglected, then keep the corrected relation T̃1 = T̃2 + Δx q_b/κ_T.
- audit reason: The item uses verified equations 4.39 and 4.40; the corrected relation T̃1 = T̃2 + Δx q_b/κ_T matches 4.40 exactly and the sign algebra is right. However, the public stem omits the Taylor-smoothness condition and the explicit neglect of the O(Δx²) truncation term that the derivation relies on, which under the strict Chapter 4 pilot policy is a material missing_premise. Additionally, both used equations carry semantic_review.status=changes_requested, so no kernel-verified derivation can be claimed.

### c36::qb1::tf — pass_with_gaps (trueFalse, 4.7) — coverage: full

- used verified equations: 4.38
- audit gap **public_evidence_invalid**: 4.38 hk_079596629e7d The boundary condition prescribes the value T_b for the numerical variable tilde{T} at the boundary.
- audit gap **public_evidence_invalid**: 4.38 hk_82ffeeecd491 Grid node m is placed exactly on the boundary.
- audit reason: The item uses only verified equation 4.38, and its expression tilde{T}_m = T_b matches the Lean-verified formula exactly. The public statement includes the relevant boundary-prescription and boundary-node-placement conditions, as well as the nonzero uniform-grid spacing. The rationale is consistent with the verified direct boundary-node implementation and makes no unsupported derivation claim.

### c36::qb1::sc — fail (singleChoice, 4.7) — coverage: full

- used verified equations: 4.39, 4.40
- **material/missing_premise**: The public stem does not state the smoothness/Taylor-order condition (T sufficiently differentiable near x_b) or the exact Taylor-truncation/neglect-of-O(Δx²) hypothesis that the centered-difference derivation of 4.39 relies on; these are source_unclear_hypotheses of the used equation 4.39. → fix: Add to the stem: 'Assume T is sufficiently smooth near x_b for the centered Taylor expansion (through the required order), and that the O(Δx²) truncation term is neglected.'
- **material/missing_premise**: Required Lean hypothesis (hplus) not stated in public text for (4.39): \tilde{T}_1 = T(x_1) and \tilde{T}_2 = T(x_2) for the local Taylor-expansion analysis. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hplus) not stated in public text for (4.39): T is at least five times differentiable in a neighborhood of x_b. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.39): The two node values are exactly the cubic Taylor truncations T_b ± h*Tp + h^2/2*Tpp ± h^3/6*Tppp, with no higher-order terms. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.40): An exact boundary-gradient expansion `(Tt2 - Tt1) / dx = dTdx + (dx^2 / 24) * d3Tdx3` with no higher-order remainder. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.40): Exact vanishing of the neglected cubic-derivative term `(dx^2 / 24) * d3Tdx3 = 0`, rather than its having only second-order size or being dropped asymptotically. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.40): `dTdx` and `d3Tdx3` are treated as independent real scalars rather than derivatives of a common temperature function. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: The centered difference gives (T̃2 − T̃1)/Δx ≃ ∂T/∂x|_{x_b}; with −κ_T ∂T/∂x = q_b this becomes T̃2 − T̃1 ≃ −Δx q_b/κ_T, so T̃1 = T̃2 + Δx q_b/κ_T. (4.39, 4.40; changes_requested)
- suggested fix: State in the public stem that T is sufficiently smooth near x_b for the centered Taylor expansion and that the O(Δx²) truncation term is neglected, and note that the relation is the second-order discrete approximation rather than an exact identity.
- audit reason: The item uses verified equations 4.39 and 4.40; the keyed option B (T̃1 = T̃2 + Δx q_b/κ_T) matches the verified 4.40 expression and the sign algebra is correct. However, the public stem omits the smoothness/Taylor-order and truncation hypotheses that the centered-difference derivation of 4.39 depends on (source_unclear_hypotheses hk_73df587182b3, hk_81d6e0eecbc0, hk_375771e1c8e2, hk_261636b256b4, hk_91f4e2995e75), which under the strict Chapter 4 pilot policy is a material missing_premise. Additionally, both used equations carry semantic_review.status=changes_requested, so the derivation is not kernel-verified under a semantically reviewed formalization.

### c36::qb1::mc — pass_with_gaps (multiChoice, 4.7) — coverage: full

- used verified equations: 4.38, 4.39, 4.40, 4.44
- audit gap **public_evidence_invalid**: 4.38 hk_079596629e7d The boundary condition prescribes the value T_b for the numerical variable tilde{T} at the boundary.
- audit gap **public_evidence_invalid**: 4.38 hk_82ffeeecd491 Grid node m is placed exactly on the boundary.
- audit gap **public_evidence_invalid**: 4.39 hk_590ccd88399d Two grid nodes straddle the boundary x_b, with one slightly inside and the other slightly outside the domain.
- audit gap **public_evidence_invalid**: 4.39 hk_3b62caae541e The nodes are x_1 = x_b - \Delta x/2 and x_2 = x_b + \Delta x/2.
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- audit gap **public_evidence_invalid**: 4.40 hk_b6655f228dd6 $-\kappa_T(\partial T/\partial x) = q_b$ at the boundary
- audit gap **public_evidence_invalid**: 4.40 hk_22a6a9ff3546 In the boundary gradient approximation, neglect the $O(\Delta x^2)$ term $(\Delta x^2/24)\,\partial^3T/\partial x^3|_{x_b}$.
- audit gap **public_evidence_invalid**: 4.40 hk_261636b256b4 Exact vanishing of the neglected cubic-derivative term `(dx^2 / 24) * d3Tdx3 = 0`, rather than its having only second-order size or being dropped asymptotically.
- audit gap **public_evidence_invalid**: 4.44 hk_61322e762188 x_m is the ending grid node and lies exactly at the boundary.
- audit gap **public_evidence_invalid**: 4.44 hk_f55abc82de1e The two-point difference approximates the derivative at x_m to first order, so the remaining O(\Delta x) error is suppressed in the \simeq notation.
- semantic gap **semantic_unverified_derivation**: A one-sided difference with the node on the boundary is only first-order accurate, so the straddling-node placement is preferred for flux conditions. (4.44, 4.39; blocked)
- semantic gap **semantic_unverified_derivation**: Substituting the centered gradient into -κ_T ∂T/∂x = q_b yields T̃_1 = T̃_2 + Δx q_b/κ_T. (4.39, 4.40; changes_requested)
- audit reason: The item uses verified equations 4.38, 4.39, 4.40, and 4.44. The keyed options A, C, and D match the verified expressions, while B is correctly rejected because the one-sided boundary difference is only first-order. The public stem states the relevant nonzero spacing, nonzero diffusivity, smoothness/Taylor, and boundary-placement conditions. No material missing premise, wrong expression, or key contradiction was found.

### c36::qb2::base1 — pass_with_gaps (qa, 4.7) — coverage: full

- used verified equations: 4.39, 4.41, 4.42, 4.43
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- audit gap **public_evidence_invalid**: 4.41 hk_0cabd8743a61 T(x) is sufficiently smooth near x_b to admit a local Taylor expansion through the second derivative, with a remainder.
- audit gap **public_evidence_invalid**: 4.41 hk_1a38efb65acd The symmetric average is retained through its second-order, O(\Delta x^2), curvature term and higher-order terms are dropped.
- audit gap **public_evidence_invalid**: 4.42 hk_692ba2961bae Terms of order Delta x^2, namely (Delta x^2/24) partial^3 T/partial x^3 and (Delta x^2/8) partial^2 T/partial x^2, are omitted.
- audit gap **public_evidence_invalid**: 4.43 hk_5fd28cc83b30 \kappa_b = \kappa_T \quad \text{(or } \kappa_b \text{ denotes the boundary value of } \kappa_T\text{)}
- audit gap **public_evidence_invalid**: 4.43 hk_7362f6ce76ac book_gfd_ce60786f-assumption-boundary_diffusivity_identification_4_43
- semantic gap **semantic_unverified_derivation**: Substituting the symmetric midpoint average and centered difference into the total flux condition gives the discrete boundary relation, and solving yields the stated expression for \tilde{T}_1. (4.39, 4.41, 4.42, 4.43; blocked)
- audit reason: The item uses verified equations 4.39, 4.41, 4.42 and 4.43; all expressions match the Lean raw formulas, and the public stem states the decisive conditions Δx≠0, κ_T≠0, 2κ_T+u_bΔx≠0, symmetric nodes, sufficient smoothness for the Taylor expansion, and the κ_b=κ_T identification. The algebra solving 4.42 for \tilde{T}_1 is correct. The only gap is that the Lean semantic reviews for these equations are changes_requested/blocked, so the derivation is not kernel-verified as a derivation; this is a harness gap, not a material defect in the item.

### qb2::base1::trap — fail (counterexample, 4.7) — coverage: full

- used verified equations: 4.42, 4.43
- **material/wrong_expression**: The item's stated formula for \tilde{T}_1 has the wrong sign on the advective contribution to the \tilde{T}_2 coefficient: it uses (2\kappa_T+u_b\Delta x) instead of the verified (2\kappa_b-u_b\Delta x). → fix: Use \tilde{T}_1=[2q_b\Delta x+(2\kappa_b-u_b\Delta x)\tilde{T}_2]/[2\kappa_T+u_b\Delta x].
- **material/missing_premise**: The public stem does not state the nonzero-denominator condition 2\kappa_T+u_b\Delta x\neq 0 required to solve 4.42 for \tilde{T}_1, nor the identification \kappa_b=\kappa_T (boundary diffusivity) needed to match verified 4.43. → fix: Add to the public stem: assume 2\kappa_T+u_b\Delta x\neq 0 and \kappa_b=\kappa_T (or define \kappa_b as the boundary value of \kappa_T).
- **material/missing_premise**: Required Lean hypothesis (hden) not stated in public text for (4.43): 2\kappa_T + u_b \Delta x \neq 0 → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hkb) not stated in public text for (4.43): \kappa_b = \kappa_T (or \kappa_b denotes the boundary value of \kappa_T) → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.43): book_gfd_ce60786f-assumption-boundary_diffusivity_identification_4_43 → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- suggested fix: State the corrected formula with (2\kappa_b-u_b\Delta x) in the numerator, and add the public assumptions 2\kappa_T+u_b\Delta x\neq 0 and \kappa_b=\kappa_T.
- audit reason: The item uses verified equations 4.42 and 4.43. Its starting flux relation matches 4.42, but its claimed solved formula for \tilde{T}_1 has the wrong sign on the advective term in the \tilde{T}_2 coefficient, contradicting verified 4.43 (which has 2\kappa_b-u_b\Delta x). The public stem also omits the required nonzero-denominator condition 2\kappa_T+u_b\Delta x\neq 0 and the \kappa_b=\kappa_T identification. The reference answer correctly diagnoses the sign error, but the item as posed is defective.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.7) — coverage: full

- used verified equations: 4.43
- semantic gap **semantic_unverified_derivation**: Setting q_b=0 and u_b=0 in the solved boundary relation 4.43 reduces it to \tilde{T}_1=\tilde{T}_2 (4.43; changes_requested)
- suggested fix: Optionally add \kappa_T\neq 0 to the public statement for full alignment with the Lean side conditions.
- audit reason: The item uses only the verified solved boundary relation 4.43, and its displayed expression matches the Lean-verified formula (with \kappa_b read as \kappa_T, as the item itself writes). The public statement explicitly supplies \Delta x\neq 0 and 2\kappa_T+u_b\Delta x\neq 0, and the reduction at q_b=0, u_b=0 gives \tilde{T}_1=\tilde{T}_2 provided \kappa_T\neq 0, which is implicit in the physical diffusivity and does not change the truth of the keyed answer. The only unstated Lean caveat (\kappa_b=\kappa_T identification) is moot because the item's own expression already uses \kappa_T. No material defect found; the derivation is not kernel-credited because 4.43's semantic review is changes_requested, which is a gap rather than a failure.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.7) — coverage: full

- used verified equations: 4.42, 4.43
- semantic gap **semantic_unverified_derivation**: Substituting the midpoint average and centered difference into the total flux condition and solving gives (2κ_T+u_bΔx)T̃_1 = 2q_bΔx + (2κ_T−u_bΔx)T̃_2, i.e. option A. (4.42, 4.43; blocked)
- audit reason: The item uses verified equations 4.42 and 4.43. Option A is exactly the solved form of the discrete total-flux balance, and the stem publicly states every condition the solve needs: Δx≠0, symmetric nodes x_b±Δx/2, second-order midpoint extrapolation with higher-order terms dropped, and 2κ_T+u_bΔx≠0 (κ_T≠0 is implicit in the stated flux condition). The distractors B, C, D are genuinely false (wrong advective sign, wrong denominator sign, pure-diffusive relation), so the key is unique. The only gap is that the Lean derivation for 4.42/4.43 is not semantically reviewed (changes_requested/blocked), so kernel_verified_derivation is false; this is an evidence gap, not a defect in the item.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.7) — coverage: full

- used verified equations: 4.41, 4.42, 4.43
- semantic gap **semantic_unverified_derivation**: Solving the discrete boundary relation B for T̃_1 gives option C. (4.42, 4.43; blocked)
- semantic gap **semantic_unverified_derivation**: With q_b=0 and u_b=0 the relation reduces to T̃_1=T̃_2 (so D is false). (4.42; blocked)
- audit reason: The item uses verified equations 4.41, 4.42 and 4.43; options A, B and C reproduce those expressions exactly (with κ_T used consistently in place of the source's κ_b), and the key correctly excludes D since q_b=u_b=0 gives T̃_1=T̃_2. The public stem states all material preconditions the used equations need: Δx≠0, symmetric nodes x_b±Δx/2, smoothness sufficient for the second-order extrapolation with higher-order terms dropped, κ_T≠0, and 2κ_T+u_bΔx≠0. The only Lean caveats are proof-structure scalar-parameterization notes and the κ_b/κ_T identification, neither of which affects this item. Semantic review of 4.42/4.43 is changes_requested, so the derivation is not counted as kernel-verified, but the item's own algebra is correct and no overclaim is made.

### c36::qb2::base2 — fail (qa, 4.7) — coverage: full

- used verified equations: 4.44, 4.39, 4.41
- **material/missing_premise**: The public stem does not state that T is sufficiently smooth near the boundary for the Taylor expansions underlying the first-order and second-order accuracy claims (4.39, 4.41, 4.44). Under the strict Chapter 4 pilot policy, this smoothness/Taylor-order condition is material because the item's accuracy claims rely on it. → fix: Add to the public stem: 'Assume T is sufficiently smooth near the boundary (e.g. at least five times differentiable) so that the Taylor expansions underlying the difference approximations are valid.'
- **material/missing_premise**: The public stem says only that 'two nodes straddle the boundary' in case (ii); it does not state the symmetric placement x_1 = x_b - \Delta x/2, x_2 = x_b + \Delta x/2 required for the centered difference to be second-order accurate (4.39, 4.41). Without symmetry the centered difference is only first-order accurate, so the keyed claim is not established by the public stem. → fix: State explicitly in the public stem that in case (ii) the two nodes are placed symmetrically at x_b \pm \Delta x/2 (one half-step inside and one half-step outside the boundary).
- **material/missing_premise**: Required Lean hypothesis (hdx) not stated in public text for (4.39): The nodes are x_1 = x_b - \Delta x/2 and x_2 = x_b + \Delta x/2. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hplus) not stated in public text for (4.39): \tilde{T}_1 = T(x_1) and \tilde{T}_2 = T(x_2) for the local Taylor-expansion analysis. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hplus) not stated in public text for (4.39): T is at least five times differentiable in a neighborhood of x_b. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hplus) not stated in public text for (4.41): T(x) is sufficiently smooth near x_b to admit a local Taylor expansion through the second derivative, with a remainder. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hdx) not stated in public text for (4.41): The two nodal values satisfy \tilde{T}_1 = T(x_b - \Delta x/2) and \tilde{T}_2 = T(x_b + \Delta x/2), up to the discretization interpretation of the tilde variables; in particular, x_b lies midway between the two nodes separated by \Delta x. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.41): The two samples are exactly symmetric about the boundary point and separated by dx, encoded by dx = 2*h and the signs in `hplus` and `hminus`. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (Ttm) not stated in public text for (4.44): \tilde{T}_m = T(x_m) and \tilde{T}_{m-1} = T(x_{m-1}). → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h) not stated in public text for (4.44): T(x) is sufficiently smooth near x_m, with at least two continuous derivatives, so that its Taylor expansion about x_m is valid. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: In case (i), the one-sided difference (\tilde{T}_m-\tilde{T}_{m-1})/\Delta x approximates \partial T/\partial x at x_m only to first order. (4.44; blocked)
- semantic gap **semantic_unverified_derivation**: In case (ii), placing the ending node half a grid step beyond the boundary lets the two straddling nodes give a centered difference that is second-order accurate. (4.39, 4.41; changes_requested)
- suggested fix: Add to the public stem: 'Assume T is sufficiently smooth near the boundary (at least five times differentiable) so that the Taylor expansions are valid,' and specify that in case (ii) the two nodes are placed symmetrically at x_b \pm \Delta x/2.
- audit reason: The item's expressions match the verified equations 4.44, 4.39 and 4.41: the one-sided difference is first-order and the symmetric straddling difference is second-order. However, under the strict Chapter 4 pilot policy the public stem omits the smoothness/Taylor-order condition needed for the accuracy claims and omits the symmetric placement x_b \pm \Delta x/2 that makes the centered difference second-order; without symmetry the keyed second-order claim is false. These are material missing premises, so the item fails as written.

### qb2::base2::trap — pass_with_gaps (counterexample, 4.7) — coverage: full

- used verified equations: 4.44
- audit gap **public_evidence_invalid**: 4.44 hk_753508656abf T(x) is sufficiently smooth near x_m, with at least two continuous derivatives, so that its Taylor expansion about x_m is valid.
- audit gap **public_evidence_invalid**: 4.44 hk_f55abc82de1e The two-point difference approximates the derivative at x_m to first order, so the remaining O(\Delta x) error is suppressed in the \simeq notation.
- semantic gap **semantic_unverified_derivation**: Taylor expansion of T(x_{m-1}) about x_m gives (\tilde{T}_m-\tilde{T}_{m-1})/\Delta x = \partial T/\partial x|_{x_m} + (\Delta x/2)\partial^2T/\partial x^2|_{x_m} + O(\Delta x^2), so the one-sided difference is first-order, not second-order. (4.44; blocked)
- audit reason: The item is a counterexample trap whose mathematical content is the order of accuracy of the one-sided difference (\tilde{T}_m-\tilde{T}_{m-1})/\Delta x with x_m on the boundary, which is exactly verified equation 4.44. The item's expression matches 4.44, and its Taylor expansion (leading error (\Delta x/2)T'' = O(\Delta x), hence first-order) is correct, so the false premise is properly refuted and the reference answer's claim that a wider stencil or half-step-beyond placement is needed for second order is consistent with the verified centered stencil 4.39. The public stem states the uniform grid with \Delta x>0 and the boundary node placement, and the reference answer supplies the Taylor smoothness context. The only gap is that Lean's derivation of 4.44 is semantically blocked (it assumes zero discretization error), so kernel_verified_derivation is false; this is an evidence gap, not a defect in the item.

### qb2::base2::tf — pass_with_gaps (trueFalse, 4.7) — coverage: full

- used verified equations: 4.39, 4.40, 4.41, 4.42, 4.44
- audit gap **public_evidence_invalid**: 4.39 hk_73df587182b3 T is at least five times differentiable in a neighborhood of x_b.
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- audit gap **public_evidence_invalid**: 4.40 hk_b6655f228dd6 $-\kappa_T(\partial T/\partial x) = q_b$ at the boundary
- audit gap **public_evidence_invalid**: 4.40 hk_22a6a9ff3546 In the boundary gradient approximation, neglect the $O(\Delta x^2)$ term $(\Delta x^2/24)\,\partial^3T/\partial x^3|_{x_b}$.
- audit gap **public_evidence_invalid**: 4.41 hk_0cabd8743a61 T(x) is sufficiently smooth near x_b to admit a local Taylor expansion through the second derivative, with a remainder.
- audit gap **public_evidence_invalid**: 4.41 hk_1a38efb65acd The symmetric average is retained through its second-order, O(\Delta x^2), curvature term and higher-order terms are dropped.
- audit gap **public_evidence_invalid**: 4.42 hk_8c1d6d77c22a q_b = u_b T(x_b) - kappa_T (partial T / partial x)|_{x_b}
- audit gap **public_evidence_invalid**: 4.42 hk_692ba2961bae Terms of order Delta x^2, namely (Delta x^2/24) partial^3 T/partial x^3 and (Delta x^2/8) partial^2 T/partial x^2, are omitted.
- audit gap **public_evidence_invalid**: 4.44 hk_753508656abf T(x) is sufficiently smooth near x_m, with at least two continuous derivatives, so that its Taylor expansion about x_m is valid.
- audit gap **public_evidence_invalid**: 4.44 hk_f55abc82de1e The two-point difference approximates the derivative at x_m to first order, so the remaining O(\Delta x) error is suppressed in the \simeq notation.
- semantic gap **semantic_unverified_derivation**: With the ending node on the boundary, the one-sided difference is only first-order accurate; with the node half a grid step beyond, the straddling nodes give a second-order centered difference, so accuracy is greater. (4.39, 4.44; blocked)
- semantic gap **semantic_unverified_derivation**: In the finite-volume approach the boundary is naturally placed at the interface between grid points where fluxes are evaluated, and imposing a flux condition replaces the boundary flux calculation by the imposed value. (4.40, 4.42; blocked)
- audit reason: The T/F statement is a qualitative accuracy/placement claim that matches the verified equations 4.39, 4.40, 4.41, 4.42 and 4.44: the straddling-node difference is second-order while the boundary-node one-sided difference is first-order, and the finite-volume flux balance is evaluated at the interface. The public statement supplies the uniform grid with Δx>0, the flux-type boundary condition, and the smoothness needed for the Taylor expansions, so no material precondition is missing for this qualitative claim. The Lean semantic reviews for 4.39–4.44 are changes_requested/blocked, so the accuracy comparison is not kernel-proved as a derivation, but the item does not overclaim Lean verification and the source derivation summaries support it; this is a pass_with_gaps rather than a fail.

### qb2::base2::sc — pass_with_gaps (singleChoice, 4.7) — coverage: full

- used verified equations: 4.44, 4.39, 4.41
- audit gap **required_hypothesis_unchecked**: 4.41 hk_0cabd8743a61 T(x) is sufficiently smooth near x_b to admit a local Taylor expansion through the second derivative, with a remainder.
- audit gap **required_hypothesis_unchecked**: 4.41 hk_4c536ba9e807 The two nodal values satisfy \tilde{T}_1 = T(x_b - \Delta x/2) and \tilde{T}_2 = T(x_b + \Delta x/2), up to the discretization interpretation of the tilde variables; in particular, x_b lies midway between the two nodes separated by \Delta x.
- audit gap **required_hypothesis_unchecked**: 4.41 hk_1a38efb65acd The symmetric average is retained through its second-order, O(\Delta x^2), curvature term and higher-order terms are dropped.
- audit gap **required_hypothesis_unchecked**: 4.41 hk_c45b888c67cb T1 and T2 are exact values of a quadratic expansion about the same midpoint, with zero higher-order remainder.
- audit gap **required_hypothesis_unchecked**: 4.41 hk_5dab4974a45e The two samples are exactly symmetric about the boundary point and separated by dx, encoded by dx = 2*h and the signs in `hplus` and `hminus`.
- audit gap **required_hypothesis_unchecked**: 4.41 hk_c70160d79611 The second derivative at the midpoint is a single scalar Tpp shared by both expansions; the first derivative Tp cancels identically.
- audit gap **required_hypothesis_unchecked**: 4.41 hk_30a7bdef4aaa The approximate nodal quantities tilde T1 and tilde T2 are treated as exact quadratic sample values rather than as discretized or extrapolated approximations.
- audit gap **public_evidence_invalid**: 4.39 hk_590ccd88399d Two grid nodes straddle the boundary x_b, with one slightly inside and the other slightly outside the domain.
- audit gap **public_evidence_invalid**: 4.39 hk_3b62caae541e The nodes are x_1 = x_b - \Delta x/2 and x_2 = x_b + \Delta x/2.
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- audit gap **public_evidence_invalid**: 4.44 hk_753508656abf T(x) is sufficiently smooth near x_m, with at least two continuous derivatives, so that its Taylor expansion about x_m is valid.
- audit gap **public_evidence_invalid**: 4.44 hk_f55abc82de1e The two-point difference approximates the derivative at x_m to first order, so the remaining O(\Delta x) error is suppressed in the \simeq notation.
- semantic gap **semantic_unverified_derivation**: Taylor expansion about x_m gives (\tilde{T}_m-\tilde{T}_{m-1})/\Delta x=\partial T/\partial x|_{x_m}+(\Delta x/2)\partial^2T/\partial x^2|_{x_m}+O(\Delta x^2), so the one-sided difference is first-order accurate. (4.44; blocked)
- semantic gap **semantic_unverified_derivation**: Placing the ending node half a grid step beyond the boundary gives two straddling nodes and a second-order centered difference. (4.39, 4.41; changes_requested)
- audit reason: The item's one-sided difference matches verified equation 4.44, and its Taylor-expansion rationale is correct: the backward difference is first-order accurate at x_m. The preferred half-step-beyond placement and second-order centered difference are consistent with verified equations 4.39 and 4.41. The public stem states Δx>0, the on-boundary placement, and the smoothness/Taylor condition, so no material precondition is missing. The keyed option A is correct and the distractors B, C, D are correctly classified as false; the only gaps are semantic-review statuses on the underlying Lean derivations, which do not make the item defective.

### qb2::base2::mc — pass_with_gaps (multiChoice, 4.7) — coverage: full

- used verified equations: 4.44, 4.45, 4.39, 4.41
- audit gap **public_evidence_invalid**: 4.39 hk_590ccd88399d Two grid nodes straddle the boundary x_b, with one slightly inside and the other slightly outside the domain.
- audit gap **public_evidence_invalid**: 4.39 hk_3b62caae541e The nodes are x_1 = x_b - \Delta x/2 and x_2 = x_b + \Delta x/2.
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- audit gap **public_evidence_invalid**: 4.41 hk_4c536ba9e807 The two nodal values satisfy \tilde{T}_1 = T(x_b - \Delta x/2) and \tilde{T}_2 = T(x_b + \Delta x/2), up to the discretization interpretation of the tilde variables; in particular, x_b lies midway between the two nodes separated by \Delta x.
- audit gap **public_evidence_invalid**: 4.41 hk_1a38efb65acd The symmetric average is retained through its second-order, O(\Delta x^2), curvature term and higher-order terms are dropped.
- audit gap **public_evidence_invalid**: 4.41 hk_5dab4974a45e The two samples are exactly symmetric about the boundary point and separated by dx, encoded by dx = 2*h and the signs in `hplus` and `hminus`.
- audit gap **public_evidence_invalid**: 4.44 hk_61322e762188 x_m is the ending grid node and lies exactly at the boundary.
- audit gap **public_evidence_invalid**: 4.44 hk_f55abc82de1e The two-point difference approximates the derivative at x_m to first order, so the remaining O(\Delta x) error is suppressed in the \simeq notation.
- audit gap **public_evidence_invalid**: 4.45 hk_30d117ee9df0 Approximate dT/dx at x_i by a centered linear combination of the symmetric divided differences at distances h and 2h, chosen to be fourth order accurate.
- semantic gap **semantic_unverified_derivation**: With the ending node x_m exactly on the boundary, (\tilde{T}_m-\tilde{T}_{m-1})/\Delta x is only first-order accurate at x_m. (4.44; blocked)
- semantic gap **semantic_unverified_derivation**: Second-order accuracy can be recovered by using a numerical stencil that extends further into the domain. (4.45; changes_requested)
- semantic gap **semantic_unverified_derivation**: Placing the ending node half a grid step beyond the boundary gives greater accuracy than placing it on the boundary. (4.39, 4.41; changes_requested)
- suggested fix: Optionally add a sentence to the stem noting that T is sufficiently smooth near the boundary for the Taylor expansions underlying the difference approximations, and that the stencil in B is a wider one-sided stencil; this would align the public text more closely with the Lean side conditions.
- audit reason: The item is a qualitative multi-choice question about boundary-condition node placement. Its keyed options A, B, and C are consistent with the kernel-verified expressions 4.44 (first-order one-sided difference), 4.45 (wider stencil restoring higher order), and 4.39/4.41 (second-order straddling-node approximation), and option D is correctly identified as false because the finite-volume boundary is placed at the interface. The public stem states the uniform grid with \Delta x>0 and the node placements, and no keyed option is contradicted by the verified formulas. The only gaps are that the Lean semantic reviews for 4.39, 4.41, 4.44, and 4.45 are blocked/changes_requested, so the accuracy-order derivations are source-supported but not kernel-verified as derivations; this is a coverage/evidence gap rather than a material defect in the item as written.

### c36::qb3::base2 — fail (qa, 4.7) — coverage: full

- used verified equations: 4.45
- **material/missing_premise**: The public stem states only a uniform grid of spacing $\Delta x$ and does not state $\Delta x \neq 0$, which is required by the verified fourth-order stencil 4.45 and its Taylor expansion. → fix: Add to the public stem: 'with $\Delta x \neq 0$' (or '$\Delta x > 0$').
- **material/missing_premise**: The public stem does not state the smoothness/Taylor-order condition on $T$ needed for the fourth-order centered stencil 4.45 (sufficient differentiability near $x_i$ for symmetric Taylor expansions through fifth order). Under the strict Chapter 4 pilot policy this is material because the item's explanation of the stencil and its truncation relies on it. → fix: Add to the public stem: 'assuming $T$ is sufficiently smooth near the interior nodes (e.g. five times differentiable) so that the fourth-order Taylor expansion is valid'.
- **material/missing_premise**: Required Lean hypothesis (hp1) not stated in public text for (4.45): T(x) is sufficiently smooth near x_i for symmetric Taylor expansions through fifth order to be valid. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.45): Tip1, Tim1, Tip2, and Tim2 equal exact fourth-order Taylor polynomials of Ti with the arbitrary real coefficients dTdx, d2, d3, and d4; no higher-order remainder is present. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.45): dx = h and h ≠ 0, with no positivity condition on h. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- audit gap **public_evidence_invalid**: 4.45 hk_d2e9098aab5a The sampled values satisfy T_{i+k} = T(x_i + k h) with uniform spacing h = Delta x for k = -2, -1, 0, 1, 2.
- semantic gap **semantic_unverified_derivation**: The centered fourth-order stencil at $x_i$ uses $\tilde{T}_{i-2}, \tilde{T}_{i-1}, \tilde{T}_{i+1}, \tilde{T}_{i+2}$, so at $i=m-1$ it would require the virtual value $\tilde{T}_{m+1}$ outside the domain. (4.45; changes_requested)
- suggested fix: State in the public stem that $\Delta x \neq 0$ (or $\Delta x > 0$) and that $T$ is sufficiently smooth near the interior nodes for the fourth-order Taylor expansion (e.g. five times differentiable).
- audit reason: The item uses the verified fourth-order centered stencil 4.45, and its description of the node set ($\tilde{T}_{i-2}, \tilde{T}_{i-1}, \tilde{T}_{i+1}, \tilde{T}_{i+2}$) matches the verified expression. However, the public stem omits two Lean-required conditions for 4.45: $\Delta x \neq 0$ and sufficient smoothness/Taylor order of $T$. Under the strict Chapter 4 pilot policy these are material missing premises, so the item fails as written. The qualitative explanation of the virtual point $\tilde{T}_{m+1}$ is consistent with the source, but the derivation is not kernel-verified because 4.45's semantic review is changes_requested.

### qb3::base2::trap — pass_with_gaps (counterexample, 4.7) — coverage: full

- used verified equations: 4.45, 4.38
- audit gap **public_evidence_invalid**: 4.45 hk_d2e9098aab5a The sampled values satisfy T_{i+k} = T(x_i + k h) with uniform spacing h = Delta x for k = -2, -1, 0, 1, 2.
- audit gap **public_evidence_invalid**: 4.45 hk_30d117ee9df0 Approximate dT/dx at x_i by a centered linear combination of the symmetric divided differences at distances h and 2h, chosen to be fourth order accurate.
- audit gap **public_evidence_invalid**: 4.45 hk_ea2c3573b5a0 dx = h and h ≠ 0, with no positivity condition on h.
- semantic gap **semantic_unverified_derivation**: At i = m-1 the centered fourth-order stencil requires \tilde{T}_{m+1}, which lies outside the domain and is not supplied by the Dirichlet condition at x_m; hence the stencil can be applied only up to i = m-2. (4.45, 4.38; changes_requested)
- audit reason: The item is a counterexample/trap item whose mathematical content is the node dependence of the verified fourth-order centered stencil (4.45) together with the verified Dirichlet boundary relation (4.38). The stencil expression matches Lean exactly, and the claim that i = m-1 requires the out-of-domain value \tilde{T}_{m+1} follows directly from the verified i+2 term; the Dirichlet condition at x_m supplies only \tilde{T}_m. No material missing precondition or overclaim was found: the item does not assert a Lean-proved derivation, and the smoothness/Taylor caveats are not needed for the node-dependence counterexample. The reference answer's description of the virtual point and skewed boundary discretization is consistent with the verified stencil and is not contradicted by any verified record.

### qb3::base2::tf — pass_with_gaps (trueFalse, 4.7) — coverage: full

- used verified equations: 4.45
- audit gap **public_evidence_invalid**: 4.45 hk_ea2c3573b5a0 dx = h and h ≠ 0, with no positivity condition on h.
- semantic gap **semantic_unverified_derivation**: The centered fourth-order stencil can be applied up to i = m-2; at i = m-1 a virtual value T̃_{m+1} outside the domain is required and is determined by requiring a skewed fourth-order boundary discretization to be equivalent to the centered version using the virtual value. (4.45; changes_requested)
- audit reason: The item's claim is a qualitative statement about the domain of applicability of the fourth-order centered stencil (4.45) and the need for a virtual point at i = m-1. The stencil expression matches the verified Lean formula, and the statement that the formula stops at i = m-2 because T̃_{m+1} lies outside the domain is correct. The virtual-point closure description is supported by the source derivation summary, though the semantic review for 4.45 is changes_requested, so the derivation is not kernel-verified under a passed semantic review; this is a gap, not a material defect. No wrong expression, missing material precondition, or overclaim was found.

### qb3::base2::sc — pass_with_gaps (singleChoice, 4.7) — coverage: full

- used verified equations: 4.45
- semantic gap **semantic_unverified_derivation**: At i = m-1 the centered fourth-order stencil reaches x_{m+1}, so a virtual value T̃_{m+1} outside the domain is required, fixed by equivalence with a skewed fourth-order boundary discretization. (4.45; changes_requested)
- audit reason: The item's only mathematical dependence is on the verified fourth-order centered stencil 4.45: at i = m-1 the stencil uses x_{m+1}, which lies outside the domain, so option B (a virtual value fixed by equivalence with a skewed fourth-order boundary discretization) is the correct key, and A, C, D are correctly classified as false. The stencil's node set matches the verified expression, and the missing smoothness/nonzero-Δx hypotheses are not used by this qualitative boundary-closure question. The derivation of the skewed-boundary equivalence is source-supported but not kernel-verified (4.45 semantic review is changes_requested), which is a recorded gap rather than a material defect.

### qb3::base2::mc — fail (multiChoice, 4.7) — coverage: full

- used verified equations: 4.45
- **material/missing_premise**: The public stem does not state Δx ≠ 0 or the smoothness/Taylor-order condition required by the verified fourth-order centered stencil 4.45; the Lean-required hypotheses hk_2be08bc14fa0, hk_ec7d89cfaa9a, and hk_ea2c3573b5a0 are not stated in the public text. → fix: Add to the public stem: uniform grid with Δx ≠ 0, and T sufficiently smooth near the relevant nodes for the fourth-order centered Taylor stencil (or state the exact Taylor-order hypothesis).
- **minor/unsupported_claim**: Option C and the rationale assert a boundary-closure equivalence with a skewed fourth-order discretization, but the supplied Lean records do not kernel-verify that closure procedure; the semantic review for 4.45 is changes_requested. → fix: Either cite/formalize the boundary-closure relation or soften the claim to a description of the standard virtual-point procedure rather than an asserted verified equivalence.
- **material/missing_premise**: Required Lean hypothesis (hp1) not stated in public text for (4.45): T(x) is sufficiently smooth near x_i for symmetric Taylor expansions through fifth order to be valid. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.45): Tip1, Tim1, Tip2, and Tim2 equal exact fourth-order Taylor polynomials of Ti with the arbitrary real coefficients dTdx, d2, d3, and d4; no higher-order remainder is present. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.45): dx = h and h ≠ 0, with no positivity condition on h. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.45): The symbols dTdx, d2, d3, d4 are not required to be derivatives of any actual function T; they are arbitrary real parameters constrained only by the displayed identities. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: The centered fourth-order stencil can be applied up to i = m−2, and at i = m−1 it requires the virtual value T̃_{m+1}. (4.45; changes_requested)
- semantic gap **semantic_unverified_derivation**: The virtual value T̃_{m+1} is determined by requiring a skewed fourth-order discretization near the boundary to have the same effect as the centered version using the virtual value. (4.45; changes_requested)
- suggested fix: State in the public stem that the grid is uniform with Δx ≠ 0 and that T is sufficiently smooth for the fourth-order centered Taylor stencil; optionally add the exact Taylor-order condition and clarify that the virtual-point closure is a standard procedure rather than a kernel-verified equivalence.
- audit reason: The item uses the verified fourth-order centered stencil 4.45, and its support claim (up to i = m−2, requiring T̃_{m+1} at i = m−1) matches the verified expression. However, the public stem omits the Lean-required nonzero grid-spacing and smoothness/Taylor-order hypotheses for 4.45, which are material under the Chapter 4 strict public-contract policy. The boundary-closure equivalence in option C is also not kernel-verified, though that is secondary to the missing public preconditions.

### c37::qb1::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- semantic gap **semantic_unverified_derivation**: Discretization error is the difference between the exact continuous solution and the exact discrete solution, not the iteratively obtained computer output; the latter gap is iteration error and finite-digit arithmetic gives rounding error. (4.46; passed)
- audit reason: The item is a qualitative counterexample about the origin-based classification of numerical errors. Its corrected definition of discretization error matches the kernel-verified definitional record 4.46 (ε_u := ũ − u, with ũ the exact discrete solution and u the continuous solution), and the semantic review for 4.46 passed. The item does not rely on the changes_requested/blocked equations 4.47–4.54 or on 066, so their caveats are irrelevant. No material missing precondition, wrong expression, or overclaim is present.

### c37::qb1::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.46
- semantic gap **semantic_unverified_derivation**: Finite-difference approximation of derivatives produces discretization error; stopping an iterative solver before full convergence produces iteration error (key B). (4.46; passed)
- audit reason: The item is a purely conceptual classification question: it asks which pairing names the error from finite-difference approximation of derivatives and the error from early stopping of an iterative solver. The keyed option B matches the kernel-verified definitional record 4.46 (discretization error = exact discretized solution minus continuous solution, semantic review passed), and the rationale correctly labels the distractors (A swaps the two; C and D misassign rounding and modeling error). No formula, denominator, or data-range precondition is relied upon, so no material missing premise or overclaim arises.

### c37::qb2::base1 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- semantic gap **semantic_unverified_derivation**: The upper inequality (discretization error < modeling error) is necessary because if the discretization error exceeded the modeling error, one could not tell whether the mathematical model is an adequate approximation of the physical system. (4.46; passed)
- semantic gap **semantic_unverified_derivation**: The lower inequality (iteration error < discretization error) is necessary because if the iteration error exceeded the discretization error, one could not claim that the algorithm produced a numerical solution satisfying the discretized equations. (4.46; passed)
- audit reason: The item is a qualitative classification question about the four error classes and the required magnitude hierarchy. Its definition of discretization error matches the kernel-verified equation 4.46 (ε_u := ũ − u), and the other three error classes are standard qualitative categories not requiring formula verification. The hierarchy and its justifications are methodological claims consistent with the source and do not overclaim a Lean-proved derivation. No material missing precondition, wrong expression, or key ambiguity was found.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- audit reason: The item is a qualitative classification of the four error classes. Its keyed option A is exactly the verified definition (4.46), and the rationale correctly distinguishes iteration error from discretization error. Options C and D are standard qualitative statements about rounding and modeling error that do not rely on any unverified formula, and the false distractor B is correctly rejected. No material precondition, expression, or key defect is present.

### c37::qb2::base2 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- audit reason: The item is a qualitative conceptual question about consistency, convergence, stability, and the definition of discretization error. Its only mathematical content is the definition epsilon_u = u_tilde - u, which matches the kernel-verified definitional equation 4.46 exactly, including the sign order and the identification of u_tilde as the exact discretized solution. The item's claim that consistency/convergence/stability describe asymptotic behavior as the step tends to zero and do not by themselves give the fixed-step error size is a standard qualitative statement not contradicted by any verified record. No material precondition is missing and no overclaim of a Lean-verified derivation is made.

### qb2::base2::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- semantic gap **semantic_unverified_derivation**: Consistency, convergence, and stability only describe the discretization error behavior as the time step tends to zero; at a fixed nonzero step they do not by themselves make the error negligible, so the error must be measured or estimated directly via epsilon_u = u_tilde - u. (4.46; passed)
- audit reason: The item is a counterexample/trap question whose mathematical content is the definition of discretization error, equation 4.46, which is kernel-verified and semantically reviewed (passed). The item's expression epsilon_u = u_tilde - u matches the verified definition exactly, and the public stem states the definitional content. The claim that consistency, convergence, and stability concern the Delta t -> 0 limit and do not by themselves bound fixed-step error is a correct qualitative statement consistent with the verified definition; no material missing precondition, wrong expression, or overclaim is present.

### qb2::base2::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- semantic gap **semantic_unverified_derivation**: Consistency, convergence, and stability only describe discretization-error behavior as Delta t tends to zero; at fixed steps the error epsilon_u = u_tilde - u must be measured or estimated directly. (4.46; passed)
- audit reason: The item is a qualitative single-choice question about the role of consistency, convergence, and stability at fixed step sizes. Its only mathematical content is the definition epsilon_u = u_tilde - u, which matches kernel-verified equation 4.46 exactly. The keyed option B correctly states that these properties concern the Delta t -> 0 limit and that the fixed-step error must be measured or estimated directly; options A, C, and D are correctly classified as false. No material missing precondition, wrong expression, or overclaim is present.

### qb2::base2::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- semantic gap **semantic_unverified_derivation**: Consistency, convergence, and stability only provide information on the discretization error behavior as the time step tends to zero; at fixed steps the accuracy relative to the exact solution must be assessed directly, and the convergence order alone does not give the fixed-step error. (4.46; passed)
- audit reason: The item is a qualitative multi-choice question whose only mathematical content is the definitional equation 4.46, which is kernel-verified and semantically reviewed (passed). Option B reproduces 4.46 verbatim, and the keyed options A and D make only qualitative claims about the scope of consistency/convergence/stability at fixed steps, which are consistent with the verified definition and do not assert any unverified formula. Option C is correctly classified as false because the convergence order is an asymptotic trend and does not by itself yield the fixed-step error. No material missing precondition, wrong expression, or overclaim was found.

### c37::qb3::base1 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 066, 4.46, 4.47
- semantic gap **semantic_unverified_derivation**: The error equations have O(Δt) source terms, so the truncation error is first order: ε_u = O(Δt) ∼ (f Δt/2)‖ũ‖. (066, 4.46, 4.47; blocked)
- semantic gap **semantic_unverified_derivation**: Halving Δt divides the actual error by a factor of two, the expected first-order behavior. (4.47; changes_requested)
- audit reason: The item uses verified equations 066, 4.46 and 4.47, and its displayed error equation, error definition, and first-order estimate match the verified expressions. The public stem states consistency, the O(Δt) source scaling, and the proportional-response assumption needed for the first-order conclusion. The only caveats are Lean proof-structure conditions for equation 066 and the fact that the prefactor f/2 and halving consequence are not kernel-verified derivations; these are evidence gaps rather than material defects in the item as written.

### qb3::base1::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 066, 4.46, 4.47
- audit gap **public_evidence_invalid**: 4.47 hk_cddc9c05c670 The numerical scheme is consistent, so the error-equation source terms vanish as $\Delta t\to0$.
- audit gap **public_evidence_invalid**: 4.47 hk_d836b7ee702b The velocity errors $\epsilon_u$ and $\epsilon_v$ have the same asymptotic order as, and respond proportionally to, the $O(\Delta t)$ source terms.
- semantic gap **semantic_unverified_derivation**: The error equations have source terms of order Δt, which vanish as Δt→0 because the scheme is consistent; because the velocity errors respond proportionally to these O(Δt) sources, the truncation error is first order, ε_u = O(Δt) ∼ (f Δt/2)‖ũ‖, not second order. (066, 4.46, 4.47; blocked)
- audit reason: The item's mathematical content uses verified equations 066, 4.46 and 4.47: the error-equation source term f²(Δt/2)ũ + O(Δt²), the definition ε_u = ũ − u, and the first-order estimate ε_u = O(Δt) ∼ (f Δt/2)‖ũ‖ all match the kernel-verified raw_latex. The public statement states the O(Δt) source order, consistency, and the proportional-response premise, so no material precondition is missing. The derivation is source-supported but not kernel-verified as a derivation (066 and 4.47 have changes_requested semantic reviews and 4.47 assumes the scaling as a hypothesis), which is an evidence gap rather than a defect in the item's claim. No wrong expression, key contradiction, or overclaim was found.

### qb3::base1::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 066, 4.46, 4.47
- semantic gap **semantic_unverified_derivation**: The error equations have O(Δt) source terms that vanish as Δt→0 under consistency, and the resulting truncation error is first order, ε_u = O(Δt) ∼ (fΔt/2)‖ũ‖. (066, 4.46, 4.47; blocked)
- audit reason: The item is a true/false statement whose mathematical content is exactly the verified equation 4.47 (ε_u = O(Δt) ∼ (fΔt/2)‖ũ‖) together with the O(Δt) source terms of verified equation 066 and the error definition 4.46; all expressions match the Lean records. The public statement explicitly includes the consistency and O(Δt)-vanishing source-term premises, and the remaining Lean-required hypotheses are either proof-structure caveats (not applicable) or the proportionality premise that the statement itself asserts. The only gap is that the kernel-verified derivations for 066 and 4.47 carry blocked/changes_requested semantic reviews, so Lean cannot be said to have proved the derivation; this is a semantic-evidence gap, not a defect in the item as written.

### qb3::base1::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.47, 066
- semantic gap **semantic_unverified_derivation**: The O(Δt) source terms and proportional error response give first-order truncation error ε_u = O(Δt) ∼ (fΔt/2)‖ũ‖, so halving Δt halves the error. (4.47, 066; blocked)
- audit reason: The item's keyed option B reproduces the kernel-verified equation 4.47 exactly (O(Δt) order and fΔt/2‖ũ‖ prefactor), and the stem publicly states all three hypotheses that 4.47 depends on (O(Δt) sources, consistency, proportional error response). The O(Δt) source scaling is consistent with verified equation 066. The derivation is source-supported but not kernel-verified as a derivation (semantic review changes_requested, prefactor not derived), which is a semantic/evidence gap rather than a material defect; no wrong expression, missing precondition, or key ambiguity was found.

### qb3::base1::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.47, 066
- semantic gap **semantic_unverified_derivation**: The O(Δt) source terms give a first-order truncation error ε_u = O(Δt) ∼ (f Δt/2)‖ũ‖, so halving Δt halves the error. (4.47, 066; blocked)
- audit reason: The item is a qualitative multi-choice question about the order of the truncation error for explicit inertial-oscillation discretization. Option A reproduces the kernel-verified first-order estimate (4.47) verbatim, and the stem's O(Δt) source claim matches the leading term of (066); B and D follow directly from first-order scaling and consistency, while C is correctly rejected. The only Lean caveats (two-sided Δt limit, free-parameter encoding of (066)) are proof-structure issues that do not affect the truth of any option, and the semantic-review 'changes_requested' status on (4.47) concerns the underived f/2 prefactor, which the item merely quotes rather than derives. No material missing precondition, wrong expression, or overclaim was found.

### c37::qb3::base2 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.47, 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- semantic gap **semantic_unverified_derivation**: The error equations are not solved directly because doing so would be tantamount to solving the exact problem itself; they are used only to read off the order of the source terms. (4.46, 4.47; changes_requested)
- semantic gap **semantic_unverified_derivation**: The inference that the numerical solution and its truncation error share the same order relies on the equivalence theorem for linear problems; for nonlinear problems no guarantee can be made. (4.47; changes_requested)
- suggested fix: Optionally state explicitly in the stem that the scheme is consistent (error-equation source terms vanish as Δt→0) to align fully with the Lean hypothesis set.
- audit reason: The item is a qualitative scope question that quotes the verified first-order estimate (4.47) verbatim and correctly attributes the order-equivalence inference to the linear-problem equivalence theorem, with the nonlinear caveat matching the source. The only Lean-required hypothesis not literally in the public stem is consistency of the scheme (source terms vanish as Δt→0), which is implicit in the stem's framing of the estimate as an asymptotic order and does not change the answer. The 4.47 record is changes_requested only because the prefactor f/2 is not derived in the supplied context, which the item does not claim to derive; no material defect or overclaim is present.

### qb3::base2::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 066, 4.46, 4.47
- semantic gap **semantic_unverified_derivation**: The error equations are not integrated to compute the actual error because that would be tantamount to solving the exact problem directly; they are used only to read off the order of the source terms. (066, 4.46, 4.47; blocked)
- semantic gap **semantic_unverified_derivation**: The equivalence theorem that the numerical solution and its truncation error share the same order applies to linear problems; for nonlinear problems no such guarantee can be made. (4.47; changes_requested)
- audit reason: The item is a qualitative counterexample about the error equations and the equivalence theorem. Its quoted error equation matches verified equation 066, its definition of ε_u matches 4.46, and its first-order source-order claim is consistent with 4.47. The reference answer correctly rejects both parts of the statement: direct integration of the error equations is not the intended method, and the order-equivalence guarantee is for linear problems. No material wrong expression, key contradiction, or overclaim was found; the Lean semantic-review caveats concern formalization details not relied on by the item.

### qb3::base2::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 066, 4.46, 4.47
- audit gap **public_evidence_invalid**: 4.47 hk_9d8fe6ad7bd0 The source terms in the error equations are $O(\Delta t)$.
- audit gap **public_evidence_invalid**: 4.47 hk_cddc9c05c670 The numerical scheme is consistent, so the error-equation source terms vanish as $\Delta t\to0$.
- audit gap **public_evidence_invalid**: 4.47 hk_d836b7ee702b The velocity errors $\epsilon_u$ and $\epsilon_v$ have the same asymptotic order as, and respond proportionally to, the $O(\Delta t)$ source terms.
- semantic gap **semantic_unverified_derivation**: The error equations are used only to read off the order of the source terms, because solving them directly would be tantamount to solving the exact problem. (066, 4.46; blocked)
- semantic gap **semantic_unverified_derivation**: The equivalence theorem guarantees the same order for the numerical solution and its truncation error in linear problems, but not in nonlinear problems. (4.46, 4.47; changes_requested)
- audit reason: The true/false item is qualitative and uses the verified error-equation records 066, 4.46 and 4.47 only to support the limited role of the error equations and the O(Δt) source-term order. The public assumptions state consistency and proportional response to the O(Δt) source terms, matching the relevant Lean hypotheses. The linear-only scope of the order-equivalence theorem is supported by the textbook rationale, though the Lean records do not prove that general theorem; this is a semantic-evidence gap rather than a material defect in the item.

### qb3::base2::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 066, 4.46, 4.47, 4.48
- audit gap **public_evidence_invalid**: 4.47 hk_9d8fe6ad7bd0 The source terms in the error equations are $O(\Delta t)$.
- audit gap **public_evidence_invalid**: 4.47 hk_cddc9c05c670 The numerical scheme is consistent, so the error-equation source terms vanish as $\Delta t\to0$.
- audit gap **public_evidence_invalid**: 4.47 hk_d836b7ee702b The velocity errors $\epsilon_u$ and $\epsilon_v$ have the same asymptotic order as, and respond proportionally to, the $O(\Delta t)$ source terms.
- audit gap **public_evidence_invalid**: 4.48 hk_5b950a31fc03 The leading discretization error has the single power-law form a \Delta t^m, where a is an unknown coefficient and m may or may not be known.
- semantic gap **semantic_unverified_derivation**: The error equations are not solved directly; they are used only to read off the order of the source terms. (066, 4.46, 4.47, 4.48; blocked)
- semantic gap **semantic_unverified_derivation**: The equivalence theorem that the numerical solution and its truncation error share the same order is guaranteed for linear problems, but not for nonlinear ones. (4.47, 4.48; changes_requested)
- audit reason: The item is a qualitative single-choice question about how the error equations are used and the scope of the equivalence theorem. Its keyed option B is consistent with the verified records 066, 4.46, 4.47 and 4.48: the error equations are used to read off the order of the O(Δt) source terms, and the equivalence theorem is stated for linear problems only. No expression mismatch, key contradiction, or material missing precondition was found; the Lean semantic-review caveats for 066 and the changes_requested statuses for 4.47/4.48 concern formalization details not relied on by the item's qualitative claim.

### qb3::base2::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.47
- semantic gap **semantic_unverified_derivation**: For a linear problem, the equivalence theorem states that the numerical solution and its truncation error share the same order. (4.47; changes_requested)
- semantic gap **semantic_unverified_derivation**: The error equations are used to read off the order of the source terms, which are O(Δt). (4.47; changes_requested)
- audit reason: The item is a qualitative multiple-choice question about the role of error equations and the linear-only scope of the order equivalence theorem. Option D's claim that the source terms are O(Δt) matches the verified premise of equation 4.47, and options A, B, C are consistent with the textbook's qualitative discussion (A: solving error equations directly is tantamount to solving the exact problem; B: equivalence theorem for linear problems; C: no guarantee for nonlinear problems). No keyed option contradicts a verified Lean statement, and no material precondition is missing because the item does not derive or apply the full 4.47 formula. The Lean record for 4.47 is marked changes_requested, so the derivation is not kernel-verified, but the item does not overclaim a Lean derivation.

### c37::qb4::base — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- semantic gap **semantic_unverified_derivation**: Subtracting the two error equations eliminates u and gives a=(\tilde u_{2\Delta t}-\tilde u_{\Delta t})/[(2^m-1)\Delta t^m]. (4.48, 4.49, 4.50; changes_requested)
- semantic gap **semantic_unverified_derivation**: Substituting back gives the finer-solution error estimate \epsilon_u=(\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1). (4.48, 4.49, 4.50, 4.51; changes_requested)
- semantic gap **semantic_unverified_derivation**: Subtracting the error estimate from \tilde u_{\Delta t} yields the Richardson-extrapolated value with O(\Delta t^{m+1}) remainder, and it is not exact because higher-order terms are discarded. (4.51, 4.52, 4.53; blocked)
- audit reason: The item uses verified equations 4.48-4.53, and every displayed expression matches the Lean raw_latex: the two-step error differences, the coefficient estimate, the finer-solution error estimate, and the Richardson-extrapolated value with O(Δt^{m+1}) remainder. The public stem explicitly states the same a and m at both steps, m>0, Δt≠0, 2^m−1≠0, comparison at the same physical time t, and that higher-order terms are neglected, covering the relevant source-unclear hypotheses. The derivation is source-supported and algebraically correct; the semantic-review statuses (changes_requested/blocked) are evidence gaps rather than contradictions, and the item does not overclaim exactness—it explicitly says the extrapolated value is not exact.

### c37::qb4::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- audit gap **public_evidence_invalid**: 4.52 hk_acbd0cae3e32 Higher-order error terms are discarded when estimating a and forming the corrected value.
- audit gap **public_evidence_invalid**: 4.52 hk_181fcbf80463 An exact relation sufficient for the final identity must be encoded in `gfd04_eq48` and in `h51.2`; the supplied source only licenses a leading-order approximation.
- audit gap **public_evidence_invalid**: 4.53 hk_c805672e8206 \tilde u_{\Delta t}=u+a\Delta t^m+O(\Delta t^{m+1}) and \tilde u_{2\Delta t}=u+a(2\Delta t)^m+O(\Delta t^{m+1}).
- audit gap **public_evidence_invalid**: 4.53 hk_c193ac9c7efe After elimination of the leading a\Delta t^m term, the residual error is of order \Delta t^{m+1}.
- semantic gap **semantic_unverified_derivation**: Subtracting the two leading-error relations gives \tilde u_{2\Delta t}-\tilde u_{\Delta t}=a(2^m-1)\Delta t^m, so the finer-solution error estimate is (\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1). (4.48, 4.49, 4.50, 4.51; changes_requested)
- semantic gap **semantic_unverified_derivation**: Subtracting the estimated error from \tilde u_{\Delta t} cancels the leading a\Delta t^m term but leaves the neglected higher-order terms, giving u=\tilde u_{\Delta t}-(\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1)+\mathcal O(\Delta t^{m+1}). (4.52, 4.53; blocked)
- audit reason: The item uses verified equations 4.48–4.53, and its expressions for the leading-error ansatz, two-step difference, coefficient estimate, Richardson-extrapolated value, and O(Δt^{m+1}) remainder match the verified formulas. The public stem states the decisive conditions: same a and m at both steps, m>0, Δt≠0, 2^m−1≠0, comparison at the same physical time t, and neglect of higher-order terms. The reference answer correctly rejects the claim of exactness and identifies the remaining higher-order error. The only gap is that the relevant Lean derivations are not semantically reviewed as passed, but the item does not overclaim Lean verification.

### c37::qb4::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51
- semantic gap **semantic_unverified_derivation**: Subtracting the two leading-error equations gives \tilde u_{2\Delta t}-\tilde u_{\Delta t}=a(2^m-1)\Delta t^m, and dividing by 2^m-1 yields the finer-solution error estimate. (4.48, 4.49, 4.50, 4.51; changes_requested)
- audit reason: The item uses verified equations 4.48–4.51, and its stated ansatz, subtraction, division, and final error estimate match the verified expressions exactly. The public statement explicitly supplies the same a and m at both steps, m>0, \Delta t\ne0, 2^m-1\ne0, and comparison at the same physical time t, covering the relevant Lean-required hypotheses. The derivation is source-supported and algebraically correct, though the semantic review status is changes_requested, so kernel_verified_derivation is recorded as false rather than overclaimed.

### c37::qb4::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- semantic gap **semantic_unverified_derivation**: The finer-solution error estimate is (\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1), so subtracting it from \tilde u_{\Delta t} gives option A. (4.48, 4.49, 4.50, 4.51, 4.52; blocked)
- audit reason: The item uses verified equations 4.48-4.52. Option A is literally the verified Richardson-extrapolated expression of 4.52, and the stem publicly states the leading-error ansatz with the same a and m, m>0, Δt≠0, 2^m-1≠0, and comparison at the same physical time t, covering the relevant Lean-required hypotheses. The rationale correctly classifies the distractors (wrong sign, wrong denominator, correction applied to the coarser solution). The derivation is source-supported and kernel-verified as an expression, though not certified as a semantically reviewed Lean derivation; that is a gap, not a defect.

### c37::qb4::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- audit gap **public_evidence_invalid**: 4.52 hk_a2b0f3040397 In equation 4.52, tilde u denotes the Richardson-corrected estimate obtained by subtracting the estimated error from tilde u_Delta t.
- audit gap **public_evidence_invalid**: 4.53 hk_c193ac9c7efe After elimination of the leading a\Delta t^m term, the residual error is of order \Delta t^{m+1}.
- semantic gap **semantic_unverified_derivation**: Option A: the estimated error of the finer solution is (\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1). (4.48, 4.49, 4.50, 4.51; changes_requested)
- semantic gap **semantic_unverified_derivation**: Option C: the Richardson-extrapolated value is \tilde u_{\Delta t}-(\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1)+\mathcal O(\Delta t^{m+1}). (4.52, 4.53; blocked)
- semantic gap **semantic_unverified_derivation**: Option B is false because higher-order terms are discarded, so a is only estimated and the result is not exact. (4.48, 4.50, 4.52, 4.53; blocked)
- semantic gap **semantic_unverified_derivation**: Option D is false because cancellation of u requires comparison at the same physical time t, not at the same time-step index n. (4.49, 4.51; changes_requested)
- audit reason: The item uses verified equations 4.48–4.53, and the keyed options A and C match the verified two-step error estimate and Richardson extrapolation expressions, including the O(Δt^{m+1}) remainder. The public stem states the decisive conditions: same a and m at both steps, m>0, Δt≠0, 2^m−1≠0, and comparison at the same physical time t. Options B and D are correctly classified as false. The Lean semantic reviews for the used equations are not all passed, so the derivations are not kernel-verified under semantic review, but this is an evidence gap rather than a mathematical defect in the item.

### c37::qb5::base1 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.52 hk_acbd0cae3e32 Higher-order error terms are discarded when estimating a and forming the corrected value.
- audit gap **public_evidence_invalid**: 4.52 hk_a2b0f3040397 In equation 4.52, tilde u denotes the Richardson-corrected estimate obtained by subtracting the estimated error from tilde u_Delta t.
- audit gap **public_evidence_invalid**: 4.52 hk_181fcbf80463 An exact relation sufficient for the final identity must be encoded in `gfd04_eq48` and in `h51.2`; the supplied source only licenses a leading-order approximation.
- audit gap **public_evidence_invalid**: 4.53 hk_c805672e8206 \tilde u_{\Delta t}=u+a\Delta t^m+O(\Delta t^{m+1}) and \tilde u_{2\Delta t}=u+a(2\Delta t)^m+O(\Delta t^{m+1}).
- audit gap **public_evidence_invalid**: 4.53 hk_c193ac9c7efe After elimination of the leading a\Delta t^m term, the residual error is of order \Delta t^{m+1}.
- semantic gap **semantic_unverified_derivation**: Subtracting the two leading-error relations eliminates u and gives \tilde{u}_{2\Delta t}-\tilde{u}_{\Delta t}=a(2^m-1)\Delta t^m, hence the error estimate and Richardson-extrapolated value. (4.48, 4.49, 4.50, 4.51, 4.52; blocked)
- semantic gap **semantic_unverified_derivation**: Retaining higher-order terms gives remainder \mathcal{O}(\Delta t^{m+1}) and raises the accuracy by one order. (4.53; changes_requested)
- audit reason: The item uses the verified leading-error ansatz and two-step error relations (4.48–4.53), and its expressions for the error estimate and Richardson extrapolation match the verified formulas. The public stem states the decisive conditions: same a and m at both steps, m>0, Δt≠0, a≠0, comparison at the same physical time, and negligible higher-order terms. The derivation is source-supported and algebraically correct; although the Lean semantic reviews are marked changes_requested, that is an evidence gap rather than a defect in the item's mathematics.

### qb5::base1::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- semantic gap **semantic_unverified_derivation**: The leading-error ansatz with the same a and m at \Delta t and 2\Delta t yields the Richardson correction \tilde u_{\Delta t}-(\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1) and a one-order gain (remainder O(\Delta t^{m+1})). (4.48, 4.49, 4.50, 4.51, 4.52, 4.53; blocked)
- semantic gap **semantic_unverified_derivation**: The one-order gain fails at high resolution for the semi-implicit scheme because the discretization error saturates at the rounding-error floor. (4.53; changes_requested)
- audit reason: The item is a counterexample/trap item whose stem reproduces the verified Richardson-extrapolation expressions (4.48-4.53) exactly, including the same a and m at \Delta t and 2\Delta t, m>0, \Delta t\neq0, a\neq0, and comparison at the same physical time t, so all Lean-required data-range and denominator conditions are stated publicly. Its key correctly denies the unconditional one-order gain, which is consistent with the source's own caveat that higher-order terms are discarded and that saturation at the rounding-error floor removes the gain. No expression mismatch, missing material precondition, or overclaim was found; the only gap is that the underlying Lean records are semantically changes_requested/blocked, so the derivation is not kernel-verified as a derivation (tracked as a gap, not a defect).

### qb5::base1::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 4.51, 4.48, 4.49
- semantic gap **semantic_unverified_derivation**: For m=1, (4.51) reduces to ε_u = ũ_{2Δt} − ũ_{Δt} (4.51, 4.48, 4.49; changes_requested)
- audit reason: The item is a true/false statement asserting that setting m=1 in the verified equation (4.51) yields ε_u = ũ_{2Δt} − ũ_{Δt}. The expression matches the Lean-verified raw_latex exactly, and the item's public statement supplies the needed shared-a, m=1, and common-physical-time conditions. The only unstated Lean side condition is Δt≠0, which is immaterial for this algebraic identity. The derivation is not counted as kernel-verified because (4.51) has semantic_review status changes_requested, but this is an evidence gap, not a defect in the item.

### qb5::base1::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- audit gap **public_evidence_invalid**: 4.52 hk_acbd0cae3e32 Higher-order error terms are discarded when estimating a and forming the corrected value.
- audit gap **public_evidence_invalid**: 4.53 hk_c193ac9c7efe After elimination of the leading a\Delta t^m term, the residual error is of order \Delta t^{m+1}.
- semantic gap **semantic_unverified_derivation**: Subtracting the estimated error (ũ_{2Δt} − ũ_{Δt})/(2^m − 1) from ũ_{Δt} cancels the leading aΔt^m term and leaves O(Δt^{m+1}). (4.48, 4.49, 4.50, 4.51, 4.52, 4.53; blocked)
- audit reason: The item uses the verified Richardson-extrapolation relations 4.48–4.53. Option B exactly matches equation 4.52, and the rationale correctly identifies the leading-error cancellation and the O(Δt^{m+1}) remainder. The public stem states the needed m>0, Δt≠0, a≠0, same-a/same-m, and common-time conditions. The derivation is source-supported but not kernel-verified as a derivation because the relevant semantic reviews are not all passed; this is an evidence gap, not a material defect in the item.

### qb5::base1::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- audit gap **public_evidence_invalid**: 4.52 hk_a2b0f3040397 In equation 4.52, tilde u denotes the Richardson-corrected estimate obtained by subtracting the estimated error from tilde u_Delta t.
- audit gap **public_evidence_invalid**: 4.53 hk_c193ac9c7efe After elimination of the leading a\Delta t^m term, the residual error is of order \Delta t^{m+1}.
- semantic gap **semantic_unverified_derivation**: Subtracting the two leading-error relations gives ũ_{2Δt}−ũ_{Δt}=a(2^m−1)Δt^m, so dividing by 2^m−1 yields the estimate (4.51). (4.48, 4.49, 4.50, 4.51; changes_requested)
- semantic gap **semantic_unverified_derivation**: For m=1 the estimate reduces to ũ_{2Δt}−ũ_{Δt}. (4.51; changes_requested)
- semantic gap **semantic_unverified_derivation**: Richardson extrapolation cancels the leading term and leaves O(Δt^{m+1}), but for the semi-implicit scheme at high resolution the error saturates at the rounding-error floor and no gain is achieved. (4.52, 4.53; blocked)
- audit reason: The item uses verified equations 4.48–4.53: option A is exactly (4.51), option B follows from 2^1−1=1, and option C's extrapolation and O(Δt^{m+1}) remainder match (4.52)–(4.53). The stem publicly states every Lean-required condition the keyed options rely on (m>0, Δt≠0, a≠0, same a and m at Δt and 2Δt, comparison at the same physical time t), so no material missing premise remains. Option D is correctly classified as false because the difference is an estimate, not the exact error. The only gap is that the Lean derivations for 4.48–4.53 carry changes_requested/blocked semantic reviews, so kernel_verified_derivation is false; this is an evidence gap, not a defect in the item.

### c37::qb5::base2 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.54
- semantic gap **semantic_unverified_derivation**: The ratio of the two successive differences is 2^m, so taking logarithms gives m=(1/log 2)log((ũ_{4Δt}−ũ_{2Δt})/(ũ_{2Δt}−ũ_{Δt})). (4.48, 4.49, 4.54; changes_requested)
- semantic gap **semantic_unverified_derivation**: With m estimated, a follows from a=(ũ_{2Δt}−ũ_{Δt})/((2^m−1)Δt^m). (4.49, 4.50; changes_requested)
- audit reason: The item uses the verified leading-error ansatz and the verified three-step order and coefficient formulas (4.48, 4.49, 4.50, 4.54). The public stem states the same a and m across all three steps, m>0, Δt≠0, a≠0, and comparison at the same physical time, so the relevant denominator and domain conditions are present. The expressions match the Lean records, and the reference answer correctly presents the result as an estimate when higher-order terms are non-negligible. The only gap is that the Lean derivations are not semantically passed, which is an evidence gap rather than a defect in the item.

### qb5::base2::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.54
- semantic gap **semantic_unverified_derivation**: The ratio (ũ_{4Δt}−ũ_{2Δt})/(ũ_{2Δt}−ũ_{Δt}) equals 2^m under the stated leading-error power law. (4.48, 4.49, 4.54; changes_requested)
- audit reason: The item uses the verified leading-error ansatz (4.48), the two-step differences (4.49), and the order-estimate relation (4.54). The stated ratio is exactly 2^m: the differences are a(2^m−1)Δt^m and a(2^m−1)2^mΔt^m, and the public statement explicitly supplies the same a and m, m>0, Δt≠0, a≠0, and comparison at the same physical time. No material missing precondition or expression mismatch was found; the only gap is that the Lean semantic reviews for the used equations are marked changes_requested, so the derivation is source-supported but not kernel-verified as a derivation.

### qb5::base2::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.54, 4.48, 4.49
- semantic gap **semantic_unverified_derivation**: The ratio of successive differences is 2^m, so m = log(ratio)/log 2. (4.54, 4.48, 4.49; changes_requested)
- audit reason: The item's keyed option A is exactly the kernel-verified formula (4.54), and the stem publicly states all Lean-required hypotheses for (4.54): the leading-error power law with the same a and m at Δt, 2Δt, 4Δt, m>0, Δt≠0, a≠0, and comparison at the same physical time t. The rationale's ratio-2^m derivation is supported by the source derivation summary for (4.54) and (4.49), though semantic review of (4.54) is changes_requested so Lean derivation is not claimed. Distractors B, C, D are correctly classified as false (inverted ratio, wrong log factor, missing log). No material defect found.

### qb5::base2::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.54
- semantic gap **semantic_unverified_derivation**: The ratio of successive differences is 2^m, giving m = (1/log 2) log((ũ_{4Δt} − ũ_{2Δt})/(ũ_{2Δt} − ũ_{Δt})) (4.48, 4.49, 4.54; changes_requested)
- semantic gap **semantic_unverified_derivation**: Solving ũ_{2Δt} − ũ_{Δt} = a(2^m − 1)Δt^m for a gives a = (ũ_{2Δt} − ũ_{Δt})/((2^m − 1)Δt^m) (4.48, 4.49, 4.50; changes_requested)
- audit reason: The item uses verified equations 4.48, 4.49, 4.50 and 4.54. Option A reproduces 4.54 exactly and option B reproduces 4.50 exactly; the stem publicly states the same a and m at Δt, 2Δt, 4Δt, m>0, Δt≠0, a≠0, and comparison at the same physical time t, covering all source-unclear hypotheses of the used equations. Option C (reliability only at sufficiently fine resolution) is consistent with the leading-order ansatz and the unresolved-questions note on 4.54, and option D is correctly rejected because the differences require a common physical time. No material defect found; the semantic-review status of 4.54/4.50 is changes_requested, so the derivation is not claimed as kernel-verified, which is a gap rather than a defect.

### c37::qb6::base1 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.54
- semantic gap **semantic_unverified_derivation**: Subtracting the leading-error ansatz at Δt, 2Δt and 4Δt gives differences whose ratio is 2^m, hence m = (1/log 2) log((ũ_{4Δt}−ũ_{2Δt})/(ũ_{2Δt}−ũ_{Δt})). (4.48, 4.49, 4.54; changes_requested)
- audit reason: The item uses the verified leading-error ansatz (4.48), its two-step differences (4.49), and the convergence-order estimate (4.54). The public stem explicitly states the shared a and m at every step, m>0, Δt≠0, a≠0, and comparison at the same physical time, so the ratio and logarithm derivation is valid and the expression matches 4.54. The derivation is source-supported but not kernel-verified under a semantically passed formalization because the relevant Lean records are marked changes_requested; this is an evidence gap, not a material defect in the item.

### qb6::base1::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.54
- semantic gap **semantic_unverified_derivation**: The displayed reciprocal-ratio formula returns -m, not m; the correct estimate is the ratio of the 4Δt difference to the 2Δt difference. (4.48, 4.49, 4.54; changes_requested)
- audit reason: The item is a counterexample trap: it states the reciprocal-ratio formula and correctly refutes it using the verified leading-error ansatz (4.48), the two-step differences (4.49), and the verified convergence-order estimate (4.54). All public preconditions the Lean theorem needs (m>0 integer, Δt≠0, a≠0, same a and m at every step, same physical time t) are stated verbatim in the stem. The corrected formula in the reference answer matches 4.54 exactly, and the algebra showing the displayed ratio equals 2^{-m} is correct. No material defect found; the only gap is that the Lean derivation for 4.54 carries a changes_requested semantic status, which is a harness-tracked gap rather than an item defect.

### qb6::base1::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 4.48, 4.54
- semantic gap **semantic_unverified_derivation**: The estimate m = (1/log 2) log((ũ_{4Δt}−ũ_{2Δt})/(ũ_{2Δt}−ũ_{Δt})) is built only from computed solutions and can be used to assess the convergence rate of a nonlinear discretized system and to check implementation correctness when the theoretical order is known. (4.48, 4.54; changes_requested)
- audit reason: The item uses the verified leading-error ansatz 4.48 and the verified three-solution order estimate 4.54, and its expressions match the Lean raw formulas. All Lean-required hypotheses for 4.54 (m>0 positive integer, Δt≠0, a≠0, pointwise ansatz at every step, same physical time) are stated in the public T/F statement. The claim that the estimate is a convergence-rate and implementation-correctness diagnostic is a qualitative use of the verified formula and is not overclaimed; the semantic-review caveat on 4.54 is a derivation-evidence gap, not a defect in the item as written.

### qb6::base1::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.54
- semantic gap **semantic_unverified_derivation**: Subtracting the ansatz at Δt and 2Δt gives ũ_{2Δt}−ũ_{Δt}=a(2^m−1)Δt^m, and at 2Δt and 4Δt gives ũ_{4Δt}−ũ_{2Δt}=a2^m(2^m−1)Δt^m; the ratio is 2^m, so m = (1/log 2) log(ratio), i.e. option A. (4.48, 4.49, 4.54; changes_requested)
- audit reason: The item uses verified equations (4.48), (4.49) and (4.54). Option A is literally the kernel-verified formula (4.54), and the public stem states all Lean-required hypotheses for it: the power-law ansatz at every step, m>0 a positive integer, Δt≠0, a≠0, and comparison at the same physical time t. The rationale's algebra (ratio of consecutive differences = 2^m) is correct, and the distractors B, C, D are correctly classified as false. The only gap is that the Lean derivation for 4.54 is not semantically reviewed as passed, which is a harness-tracked evidence gap, not a defect in the item.

### qb6::base1::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.54
- semantic gap **semantic_unverified_derivation**: The ratio (ũ_{4Δt}−ũ_{2Δt})/(ũ_{2Δt}−ũ_{Δt}) equals 2^m, so its base-2 logarithm gives m. (4.48, 4.49, 4.54; changes_requested)
- semantic gap **semantic_unverified_derivation**: The reciprocal ratio equals 2^{-m}, so its base-2 logarithm gives −m. (4.48, 4.49, 4.54; changes_requested)
- audit reason: The item uses the verified leading-error ansatz (4.48), the two-step differences (4.49), and the convergence-order estimate (4.54). The public stem states m>0, Δt≠0, a≠0, the same physical time, and the ansatz at every step, so the ratio and logarithm claims in A and B are correct. Option C is a qualitative diagnostic claim consistent with the verified estimate, and D is correctly rejected. The only gap is that the Lean derivation for (4.54) has semantic_review.status=changes_requested, so kernel_verified_derivation is false, but this is a semantic/evidence gap rather than a material defect in the item.

### c37::qb6::base2 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.48, 4.54
- audit gap **public_evidence_invalid**: 4.48 hk_5b950a31fc03 The leading discretization error has the single power-law form a \Delta t^m, where a is an unknown coefficient and m may or may not be known.
- audit gap **public_evidence_invalid**: 4.54 hk_38f522e65e6d The leading error follows the power-law ansatz of (4.48): ε_u(s) = ũ_s − u = a s^m for every step s (gfd04_eq48 u uN a m).
- audit gap **public_evidence_invalid**: 4.54 hk_254560046acd The truncation order is a positive integer: m > 0.
- audit gap **public_evidence_invalid**: 4.54 hk_46c40bc3ae07 The time step is nonzero: Δt ≠ 0.
- audit gap **public_evidence_invalid**: 4.54 hk_ca1bde96cb2c The leading-error coefficient is nonzero: a ≠ 0.
- semantic gap **semantic_unverified_derivation**: A second-order method whose numerically estimated order from three step sizes is only first order on a well-behaved problem indicates a likely programming/implementation error; the order estimate is a diagnostic tool. (4.48, 4.54; changes_requested)
- audit reason: The item is a qualitative diagnostic question that uses the leading-error ansatz (4.48) and the three-step order estimate (4.54); both expressions match the verified Lean records, and the public assumptions state the Lean-required conditions m>0 (positive integer), Δt≠0, a≠0, and the well-behaved/leading-error regime. No keyed expression is contradicted by Lean, and the diagnostic conclusion (discrepancy between theoretical and estimated order points to an implementation defect) is a reasonable qualitative inference rather than an overclaim of a formal derivation. The only gap is that the semantic review of (4.54) is changes_requested and Lean does not prove the diagnostic inference, which is a semantic/evidence gap rather than a material defect.

### qb6::base2::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.48, 4.54
- audit gap **public_evidence_invalid**: 4.48 hk_5b950a31fc03 The leading discretization error has the single power-law form a \Delta t^m, where a is an unknown coefficient and m may or may not be known.
- audit gap **public_evidence_invalid**: 4.54 hk_38f522e65e6d The leading error follows the power-law ansatz of (4.48): ε_u(s) = ũ_s − u = a s^m for every step s (gfd04_eq48 u uN a m).
- audit gap **public_evidence_invalid**: 4.54 hk_254560046acd The truncation order is a positive integer: m > 0.
- audit gap **public_evidence_invalid**: 4.54 hk_46c40bc3ae07 The time step is nonzero: Δt ≠ 0.
- audit gap **public_evidence_invalid**: 4.54 hk_ca1bde96cb2c The leading-error coefficient is nonzero: a ≠ 0.
- semantic gap **semantic_unverified_derivation**: When a method should be second order but the numerical estimate of m reveals only first-order convergence on well-behaved problems, a programming or implementation error is very likely to blame; the order estimate tests the discretization rather than the physical model. (4.48, 4.54; changes_requested)
- audit reason: The item is a qualitative counterexample about diagnosing an order shortfall. It uses the verified leading-error ansatz (4.48) and the verified three-step convergence-order estimate (4.54), and its public assumptions state the relevant nonzero/positive conditions m>0, Δt≠0, and a≠0. The keyed correction—that an implementation error, not an inaccurate physical model, is the likely cause—is consistent with the verified order-estimate framework. The only gap is that the semantic review for 4.54 is changes_requested, so the derivation is not kernel-verified as a semantic derivation; this does not make the item defective.

### qb6::base2::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 4.48, 4.54
- audit gap **public_evidence_invalid**: 4.48 hk_5b950a31fc03 The leading discretization error has the single power-law form a \Delta t^m, where a is an unknown coefficient and m may or may not be known.
- audit gap **public_evidence_invalid**: 4.54 hk_38f522e65e6d The leading error follows the power-law ansatz of (4.48): ε_u(s) = ũ_s − u = a s^m for every step s (gfd04_eq48 u uN a m).
- audit gap **public_evidence_invalid**: 4.54 hk_254560046acd The truncation order is a positive integer: m > 0.
- audit gap **public_evidence_invalid**: 4.54 hk_46c40bc3ae07 The time step is nonzero: Δt ≠ 0.
- audit gap **public_evidence_invalid**: 4.54 hk_ca1bde96cb2c The leading-error coefficient is nonzero: a ≠ 0.
- semantic gap **semantic_unverified_derivation**: On well-behaved problems, a method designed to be second order that shows only first-order convergence very likely contains a programming or implementation error. (4.48, 4.54; changes_requested)
- audit reason: The item is a qualitative true/false diagnostic claim about order shortfall on well-behaved problems. It relies on the verified leading-error ansatz (4.48) and convergence-order estimate (4.54), and its public assumptions state the Lean-required conditions m>0, Δt≠0, a≠0, and the leading-error power law. No expression mismatch, missing material precondition, or key contradiction was found. The diagnostic conclusion is not itself kernel-verified, so the pass carries a semantic/evidence gap rather than a formal derivation claim.

### qb6::base2::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.54
- audit gap **public_evidence_invalid**: 4.48 hk_5b950a31fc03 The leading discretization error has the single power-law form a \Delta t^m, where a is an unknown coefficient and m may or may not be known.
- audit gap **public_evidence_invalid**: 4.54 hk_38f522e65e6d The leading error follows the power-law ansatz of (4.48): ε_u(s) = ũ_s − u = a s^m for every step s (gfd04_eq48 u uN a m).
- audit gap **public_evidence_invalid**: 4.54 hk_254560046acd The truncation order is a positive integer: m > 0.
- audit gap **public_evidence_invalid**: 4.54 hk_46c40bc3ae07 The time step is nonzero: Δt ≠ 0.
- audit gap **public_evidence_invalid**: 4.54 hk_ca1bde96cb2c The leading-error coefficient is nonzero: a ≠ 0.
- semantic gap **semantic_unverified_derivation**: A method designed to be second order but showing only first-order convergence on a well-behaved problem most likely has a programming or implementation error. (4.48, 4.54; changes_requested)
- audit reason: The item uses the verified leading-error ansatz (4.48) and the three-step convergence-order estimate (4.54), and its public assumptions state the relevant Lean-required conditions m>0, Δt≠0 and a≠0. The expressions and qualitative rationale are consistent with the verified statements, and the keyed option A is the most plausible explanation under the stated well-behaved-problem condition. The diagnostic inference is not itself kernel-verified, but it is a qualitative interpretation rather than an overclaimed formal derivation.

### qb6::base2::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.54
- audit gap **public_evidence_invalid**: 4.48 hk_5b950a31fc03 The leading discretization error has the single power-law form a \Delta t^m, where a is an unknown coefficient and m may or may not be known.
- audit gap **public_evidence_invalid**: 4.54 hk_38f522e65e6d The leading error follows the power-law ansatz of (4.48): ε_u(s) = ũ_s − u = a s^m for every step s (gfd04_eq48 u uN a m).
- audit gap **public_evidence_invalid**: 4.54 hk_254560046acd The truncation order is a positive integer: m > 0.
- audit gap **public_evidence_invalid**: 4.54 hk_46c40bc3ae07 The time step is nonzero: Δt ≠ 0.
- audit gap **public_evidence_invalid**: 4.54 hk_ca1bde96cb2c The leading-error coefficient is nonzero: a ≠ 0.
- semantic gap **semantic_unverified_derivation**: On a well-behaved problem, a method designed to be second order but showing only first-order convergence very likely has a programming/implementation error, and the order estimate is a diagnostic of the implementation. (4.48, 4.54; changes_requested)
- audit reason: The item is a qualitative diagnostic question whose mathematical content rests on the verified leading-error ansatz (4.48) and the three-step convergence-order estimate (4.54); the item's assumptions state the Lean-required domain conditions m>0, Δt≠0 and a≠0, and no altered expression is asserted. Options A and C are correct under the stated well-behaved-problem premise, while B and D are correctly classified as false by the rationale. The diagnostic attribution is a qualitative inference not kernel-proved (semantic review of 4.48/4.54 is changes_requested), which is a tracked evidence gap rather than a material defect.

### c37::qb6::base3 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53, 4.54
- semantic gap **semantic_unverified_derivation**: When the time step is prescribed a priori, the error estimate can be used to verify that the solution remains within prescribed error bounds. (4.48, 4.51, 4.54; changes_requested)
- semantic gap **semantic_unverified_derivation**: Adaptive time stepping is implemented by decreasing the time step when the error estimate is excessive and increasing it when the estimate indicates the step is unnecessarily short. (4.49, 4.50, 4.51, 4.54; changes_requested)
- semantic gap **semantic_unverified_derivation**: Tracking the error estimate requires additional work, such as doubling or halving the time step and recomputing the solution, which can exceed the gain from maintaining a fixed time step that is occasionally too short. (4.49, 4.50, 4.51, 4.52; blocked)
- semantic gap **semantic_unverified_derivation**: Multi-step methods are not easily generalized to adaptive time steps. (4.48, 4.49, 4.50, 4.51, 4.52, 4.53, 4.54; blocked)
- audit reason: The item is a qualitative explanation of fixed-step error verification and adaptive time stepping. It does not display or manipulate a formula, and its claims are consistent with the verified error-estimate equations (4.48)–(4.54). The Lean records have semantic-review caveats and do not kernel-verify the procedural or cost claims, but the item does not assert a stronger mathematical derivation than those records support. No material wrong expression, missing premise affecting a keyed claim, or overclaim is present.

## Per-item overview

| questionId | kind | section | status | coverage | used verified | defects |
|---|---|---|---|---|---|---|
| c22::qb1::base1 | qa | 3.1 | pass_with_gaps | full | 3.1 | — |
| qb1::base1::trap | counterexample | 3.1 | pass_with_gaps | full | 3.1 | — |
| qb1::base1::tf | trueFalse | 3.1 | pass | full | 3.1 | — |
| qb1::base1::sc | singleChoice | 3.1 | pass | full | 3.1 | — |
| qb1::base1::mc | multiChoice | 3.1 | pass_with_gaps | full | 3.1 | — |
| c22::qb1::base2 | qa | 3.1 | pass_with_gaps | full | 3.1 | — |
| qb1::base2::trap | counterexample | 3.1 | pass_with_gaps | full | 3.1 | — |
| qb1::base2::tf | trueFalse | 3.1 | pass | full | 3.1 | — |
| qb1::base2::sc | singleChoice | 3.1 | pass_with_gaps | full | 3.1 | — |
| qb1::base2::mc | multiChoice | 3.1 | pass_with_gaps | full | 3.1 | — |
| c23::qb1::base1 | qa | 3.2 | fail | full | 3.2, 3.3, 3.4 | cited_equation_unknown |
| qb1::base1::trap | counterexample | 3.2 | pass_with_gaps | full | 3.4 | — |
| qb1::base1::tf | trueFalse | 3.2 | pass | full | 3.2 | — |
| qb1::base1::sc | singleChoice | 3.2 | pass | full | 3.3 | — |
| qb1::base1::mc | multiChoice | 3.2 | pass_with_gaps | full | 3.2, 3.3, 3.4 | — |
| c23::qb1::base2 | qa | 3.2 | pass | full | 3.2, 3.3, 3.4 | — |
| qb1::base2::trap | counterexample | 3.2 | pass_with_gaps | full | 3.2, 3.3, 3.4 | — |
| qb1::base2::tf | trueFalse | 3.2 | pass | full | 3.2, 3.3, 3.4 | — |
| qb1::base2::sc | singleChoice | 3.2 | pass | full | 3.2, 3.3, 3.4 | — |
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
| qb1::base2::tf | trueFalse | 3.3 | fail | full | 3.6 | missing_premise |
| qb1::base2::sc | singleChoice | 3.3 | pass | full | 3.6 | — |
| qb1::base2::mc | multiChoice | 3.3 | fail | full | 3.6, 3.7 | missing_premise, missing_premise, missing_premise |
| c24::qb1::base3 | qa | 3.3 | pass_with_gaps | full | 3.7 | missing_premise |
| qb1::base3::trap | counterexample | 3.3 | fail | full | 3.7 | missing_premise, missing_premise, missing_premise |
| qb1::base3::tf | trueFalse | 3.3 | pass | full | 3.7 | — |
| qb1::base3::sc | singleChoice | 3.3 | pass | full | 3.7 | missing_premise |
| qb1::base3::mc | multiChoice | 3.3 | pass_with_gaps | full | 3.7 | — |
| c24::qb2::base1 | qa | 3.3 | pass_with_gaps | full | 3.8, 3.9 | — |
| qb2::base1::trap | counterexample | 3.3 | pass | full | 3.8, 3.9 | — |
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
| c25::qb2::base1 | qa | 3.4 | fail | full | 011, 3.10, 3.11 | missing_premise, missing_premise, missing_premise, missing_premise |
| qb2::base1::trap | counterexample | 3.4 | pass_with_gaps | full | 3.10, 3.11, 011 | — |
| qb2::base1::tf | trueFalse | 3.4 | pass_with_gaps | full | 3.10, 3.11, 011 | missing_premise |
| qb2::base1::sc | singleChoice | 3.4 | pass_with_gaps | full | 011, 3.10, 3.11 | — |
| qb2::base1::mc | multiChoice | 3.4 | pass_with_gaps | full | 3.10, 3.11, 011 | — |
| c25::qb2::base2 | qa | 3.4 | fail | full | 3.11, 3.12, 3.13, 3.14, 3.15 | missing_premise, missing_premise, missing_premise, overclaim_derivation, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb2::base2::trap | counterexample | 3.4 | pass_with_gaps | full | 3.12, 3.13, 3.14, 3.15 | — |
| qb2::base2::tf | trueFalse | 3.4 | fail | full | 3.12, 3.13, 3.14, 3.15 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb2::base2::sc | singleChoice | 3.4 | pass_with_gaps | full | 3.12, 3.13, 3.14 | — |
| qb2::base2::mc | multiChoice | 3.4 | pass_with_gaps | full | 3.12, 3.13, 3.14, 3.15 | — |
| c26::qb1::base1 | qa | 3.5 | pass_with_gaps | full | 3.16, 3.6 | — |
| qb1::base1::trap | counterexample | 3.5 | pass | full | 3.16 | — |
| qb1::base1::tf | trueFalse | 3.5 | pass | full | 3.16 | — |
| qb1::base1::sc | singleChoice | 3.5 | pass | full | 3.16 | — |
| qb1::base1::mc | multiChoice | 3.5 | pass | full | 3.16 | — |
| c26::qb1::base2 | qa | 3.5 | pass | full | 3.17 | — |
| qb1::base2::trap | counterexample | 3.5 | pass | full | 3.17 | — |
| qb1::base2::tf | trueFalse | 3.5 | pass_with_gaps | full | 3.17 | — |
| qb1::base2::sc | singleChoice | 3.5 | pass | full | 3.17 | — |
| qb1::base2::mc | multiChoice | 3.5 | pass_with_gaps | full | 3.17 | — |
| c26::qb2::base1 | qa | 3.5 | pass_with_gaps | full | 3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.17 | — |
| qb2::base1::trap | counterexample | 3.5 | pass_with_gaps | full | 3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.16, 3.17 | — |
| qb2::base1::tf | trueFalse | 3.5 | pass_with_gaps | full | 3.1, 3.2, 3.3, 3.4, 3.7, 3.12, 3.17 | — |
| qb2::base1::sc | singleChoice | 3.5 | pass_with_gaps | full | 3.17, 3.16, 3.6 | — |
| qb2::base1::mc | multiChoice | 3.5 | pass_with_gaps | full | 3.17, 3.12, 3.7, 3.16 | — |
| c26::qb2::base2 | qa | 3.5 | pass_with_gaps | full | 3.6, 3.16 | — |
| qb2::base2::trap | counterexample | 3.5 | pass_with_gaps | full | 3.6, 3.7, 3.16 | — |
| qb2::base2::tf | trueFalse | 3.5 | pass_with_gaps | full | 3.6, 3.16 | — |
| qb2::base2::sc | singleChoice | 3.5 | pass | full | 3.16, 3.17, 3.7 | — |
| qb2::base2::mc | multiChoice | 3.5 | pass | full | 3.16, 3.6, 3.17 | — |
| c26::qb2::base3 | qa | 3.5 | pass_with_gaps | full | 3.1, 3.2, 3.3, 3.4, 3.6, 3.7, 3.12, 3.16, 3.17 | — |
| qb2::base3::trap | counterexample | 3.5 | pass_with_gaps | full | 3.6, 3.7, 3.16 | — |
| qb2::base3::tf | trueFalse | 3.5 | pass_with_gaps | full | 3.6, 3.7, 3.16, 3.17 | — |
| qb2::base3::sc | singleChoice | 3.5 | pass_with_gaps | full | 3.6, 3.7, 3.16, 3.17 | — |
| qb2::base3::mc | multiChoice | 3.5 | pass | full | 3.6, 3.7, 3.16, 3.17 | — |
| c27::qb1::base | qa | 3.7 | pass_with_gaps | full | 3.18, 3.19, 3.21, 3.22, 3.24 | — |
| c27::qb1::trap | counterexample | 3.7 | pass_with_gaps | full | 3.18 | — |
| c27::qb1::tf | trueFalse | 3.7 | pass_with_gaps | full | 3.18 | — |
| c27::qb1::sc | singleChoice | 3.7 | pass_with_gaps | full | 3.18 | — |
| c27::qb1::mc | multiChoice | 3.7 | pass | full | 3.18 | — |
| c27::qb2::base | qa | 3.7 | pass_with_gaps | full | 023, 3.18, 3.19 | — |
| c27::qb2::trap | counterexample | 3.7 | fail | full | 023, 3.18, 3.19 | missing_premise |
| c27::qb2::tf | trueFalse | 3.7 | pass_with_gaps | full | 023, 3.18, 3.19 | — |
| c27::qb2::sc | singleChoice | 3.7 | pass_with_gaps | full | 023, 3.19 | — |
| c27::qb2::mc | multiChoice | 3.7 | pass_with_gaps | full | 023, 3.18, 3.19 | — |
| c27::qb3::base1 | qa | 3.7 | pass_with_gaps | full | 3.18, 3.19, 3.20, 3.21, 3.22 | — |
| qb3::base1::trap | counterexample | 3.7 | pass_with_gaps | full | 3.21, 3.22, 3.20 | — |
| qb3::base1::tf | trueFalse | 3.7 | fail | full | 3.21, 3.22, 3.19 | missing_premise, missing_premise, missing_premise |
| qb3::base1::sc | singleChoice | 3.7 | pass_with_gaps | full | 3.21, 3.22 | — |
| qb3::base1::mc | multiChoice | 3.7 | pass_with_gaps | full | 3.18, 3.19, 3.20, 3.21, 3.22, 3.23, 3.24 | — |
| c27::qb3::base2 | qa | 3.7 | pass_with_gaps | full | 3.4, 3.21, 3.22, 3.24 | — |
| qb3::base2::trap | counterexample | 3.7 | pass_with_gaps | full | 3.18, 3.21, 3.22, 3.23, 3.24 | — |
| qb3::base2::tf | trueFalse | 3.7 | pass | not_applicable | — | — |
| qb3::base2::sc | singleChoice | 3.7 | pass | not_applicable | — | — |
| qb3::base2::mc | multiChoice | 3.7 | pass_with_gaps | full | 3.21, 3.22, 3.24 | — |
| c27::qb4::base1 | qa | 3.7 | pass_with_gaps | full | 3.18, 3.23, 3.24 | — |
| qb4::base1::trap | counterexample | 3.7 | pass_with_gaps | full | 3.18, 3.23, 3.24 | — |
| qb4::base1::tf | trueFalse | 3.7 | pass_with_gaps | full | 3.23, 3.24 | — |
| qb4::base1::sc | singleChoice | 3.7 | pass | full | 3.24, 3.23 | — |
| qb4::base1::mc | multiChoice | 3.7 | pass_with_gaps | full | 3.18, 3.23, 3.24 | — |
| c27::qb4::base2 | qa | 3.7 | pass_with_gaps | full | 3.19, 3.21, 3.22, 3.23, 3.25 | — |
| qb4::base2::trap | counterexample | 3.7 | pass_with_gaps | full | 3.23, 3.21, 3.22 | — |
| qb4::base2::tf | trueFalse | 3.7 | pass_with_gaps | full | 3.23, 3.21, 3.22 | — |
| qb4::base2::sc | singleChoice | 3.7 | pass_with_gaps | full | 3.23, 3.21, 3.22 | — |
| qb4::base2::mc | multiChoice | 3.7 | pass_with_gaps | full | 3.19, 3.23, 3.25 | — |
| c27::qb5::base1 | qa | 3.7 | pass_with_gaps | full | 3.25 | — |
| qb5::base1::trap | counterexample | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| qb5::base1::tf | trueFalse | 3.7 | pass_with_gaps | full | 3.25 | — |
| qb5::base1::sc | singleChoice | 3.7 | pass_with_gaps | full | 3.25 | — |
| qb5::base1::mc | multiChoice | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| c27::qb5::base2 | qa | 3.7 | pass_with_gaps | full | 3.25, 3.26 | overclaim_derivation |
| qb5::base2::trap | counterexample | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| qb5::base2::tf | trueFalse | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| qb5::base2::sc | singleChoice | 3.7 | pass_with_gaps | full | 3.26, 3.25, 3.18 | — |
| qb5::base2::mc | multiChoice | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| c27::qb6::base1 | qa | 3.7 | pass_with_gaps | full | 3.18, 3.19, 3.25, 3.26 | — |
| qb6::base1::trap | counterexample | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| qb6::base1::tf | trueFalse | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| qb6::base1::sc | singleChoice | 3.7 | pass_with_gaps | full | 3.25, 3.26 | — |
| qb6::base1::mc | multiChoice | 3.7 | pass_with_gaps | full | 3.18, 3.19, 3.25, 3.26 | — |
| c27::qb6::base2 | qa | 3.7 | pass_with_gaps | full | 3.18, 3.19, 3.21, 3.22, 3.23, 3.24 | — |
| qb6::base2::trap | counterexample | 3.7 | pass_with_gaps | full | 3.18, 3.23, 3.24 | — |
| qb6::base2::tf | trueFalse | 3.7 | pass_with_gaps | full | 3.18, 3.23, 3.24 | — |
| qb6::base2::sc | singleChoice | 3.7 | pass_with_gaps | full | 3.18, 3.19, 3.21, 3.22, 3.24, 3.26 | — |
| qb6::base2::mc | multiChoice | 3.7 | pass | full | 3.18, 3.21, 3.22, 3.23, 3.24 | — |
| c28::qb1::base | qa | 3.8 | pass_with_gaps | full | 3.27, 3.28 | — |
| c28::qb1::trap | counterexample | 3.8 | pass_with_gaps | full | 3.27, 3.28 | — |
| c28::qb1::tf | trueFalse | 3.8 | fail | full | 3.27, 3.28 | missing_premise, missing_premise, missing_premise |
| c28::qb1::sc | singleChoice | 3.8 | pass_with_gaps | full | 3.27, 3.28 | — |
| c28::qb1::mc | multiChoice | 3.8 | pass_with_gaps | full | 3.27, 3.28 | — |
| c28::qb2::base1 | qa | 3.8 | pass_with_gaps | full | 3.29, 3.30 | — |
| qb2::base1::trap | counterexample | 3.8 | pass_with_gaps | full | 3.29, 3.30 | — |
| qb2::base1::tf | trueFalse | 3.8 | pass_with_gaps | full | 3.28, 3.29, 3.30 | — |
| qb2::base1::sc | singleChoice | 3.8 | pass_with_gaps | full | 3.29, 3.30 | — |
| qb2::base1::mc | multiChoice | 3.8 | pass_with_gaps | full | 3.29, 3.30 | — |
| c28::qb2::base2 | qa | 3.8 | pass_with_gaps | full | 3.28, 3.30 | — |
| qb2::base2::trap | counterexample | 3.8 | pass_with_gaps | full | 3.28 | — |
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
| c29::qb2::tf | trueFalse | 3.9 | pass_with_gaps | full | 3.35, 3.33, 3.34, 3.31, 3.32 | — |
| c29::qb2::sc | singleChoice | 3.9 | pass_with_gaps | full | 3.31, 3.32, 3.33, 3.34, 3.35 | — |
| c29::qb2::mc | multiChoice | 3.9 | pass_with_gaps | full | 3.31, 3.32, 3.33, 3.34, 3.35 | — |
| c29::qb3::base1 | qa | 3.9 | pass_with_gaps | full | 044, 3.36, 3.37 | — |
| qb3::base1::trap | counterexample | 3.9 | pass_with_gaps | full | 3.36, 3.37, 044 | — |
| qb3::base1::tf | trueFalse | 3.9 | fail | full | 3.37, 3.36, 044 | missing_premise, missing_premise, missing_premise |
| qb3::base1::sc | singleChoice | 3.9 | pass_with_gaps | full | 044, 3.36, 3.37 | — |
| qb3::base1::mc | multiChoice | 3.9 | pass_with_gaps | full | 044, 3.36, 3.37 | — |
| c29::qb3::base2 | qa | 3.9 | pass_with_gaps | full | 3.37, 3.35, 3.36, 3.33, 3.34 | — |
| qb3::base2::trap | counterexample | 3.9 | pass_with_gaps | full | 3.37, 3.35, 3.36, 3.33, 3.34 | — |
| qb3::base2::tf | trueFalse | 3.9 | pass_with_gaps | full | 3.37, 3.35, 3.36, 3.33, 3.34 | — |
| qb3::base2::sc | singleChoice | 3.9 | pass_with_gaps | full | 3.33, 3.34, 3.35, 3.36, 3.37 | — |
| qb3::base2::mc | multiChoice | 3.9 | fail | full | 3.37, 3.36, 3.35, 3.34, 3.33, 044 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| c29::qb4::base | qa | 3.9 | pass_with_gaps | full | 3.37, 3.35, 3.36 | — |
| c29::qb4::trap | counterexample | 3.9 | pass_with_gaps | full | 3.33, 3.35, 3.36, 3.37 | — |
| c29::qb4::tf | trueFalse | 3.9 | pass_with_gaps | full | 3.37, 3.35, 3.36 | — |
| c29::qb4::sc | singleChoice | 3.9 | pass_with_gaps | full | 3.37, 3.36 | — |
| c29::qb4::mc | multiChoice | 3.9 | pass_with_gaps | full | 3.37, 3.35, 3.36 | — |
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
| qb2::base1::trap | counterexample | 4.1 | pass_with_gaps | full | 4.1, 4.2 | — |
| qb2::base1::tf | trueFalse | 4.1 | pass_with_gaps | full | 4.1, 4.2 | — |
| qb2::base1::sc | singleChoice | 4.1 | pass_with_gaps | full | 4.2 | — |
| qb2::base1::mc | multiChoice | 4.1 | pass_with_gaps | full | 4.2 | — |
| c30::qb2::base2 | qa | 4.1 | pass_with_gaps | full | 4.3, 4.4, 4.2 | — |
| qb2::base2::trap | counterexample | 4.1 | pass_with_gaps | full | 4.3, 4.4, 4.2 | — |
| qb2::base2::tf | trueFalse | 4.1 | pass_with_gaps | full | 4.3, 4.4, 4.2 | — |
| qb2::base2::sc | singleChoice | 4.1 | pass_with_gaps | full | 4.4, 4.2, 4.1 | — |
| qb2::base2::mc | multiChoice | 4.1 | pass_with_gaps | full | 4.3, 4.4 | — |
| c30::qb3::base1 | qa | 4.1 | fail | full | 005, 4.1, 4.2, 4.4 | missing_premise, missing_premise, missing_premise |
| qb3::base1::trap | counterexample | 4.1 | pass_with_gaps | full | 4.4, 005 | — |
| qb3::base1::tf | trueFalse | 4.1 | fail | full | 4.4, 005 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb3::base1::sc | singleChoice | 4.1 | fail | full | 4.4, 005 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb3::base1::mc | multiChoice | 4.1 | pass_with_gaps | full | 005, 4.4 | — |
| c30::qb3::base2 | qa | 4.1 | fail | full | 4.1, 4.2, 4.4, 4.5, 4.6 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb3::base2::trap | counterexample | 4.1 | pass_with_gaps | full | 4.4, 005 | — |
| qb3::base2::tf | trueFalse | 4.1 | pass_with_gaps | full | 4.4, 005 | — |
| qb3::base2::sc | singleChoice | 4.1 | fail | full | 4.4, 005 | missing_premise, missing_premise, missing_premise |
| qb3::base2::mc | multiChoice | 4.1 | fail | full | 4.4, 4.5, 4.6 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| c30::qb4::base1 | qa | 4.1 | pass_with_gaps | full | 4.5 | — |
| qb4::base1::trap | counterexample | 4.1 | pass_with_gaps | full | 4.5 | — |
| qb4::base1::tf | trueFalse | 4.1 | fail | full | 4.5 | missing_premise, overclaim_derivation, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb4::base1::sc | singleChoice | 4.1 | pass_with_gaps | full | 4.5 | — |
| qb4::base1::mc | multiChoice | 4.1 | pass_with_gaps | full | 4.5 | — |
| c30::qb4::base2 | qa | 4.1 | pass_with_gaps | full | 4.6 | — |
| qb4::base2::trap | counterexample | 4.1 | pass_with_gaps | full | 4.6 | — |
| qb4::base2::tf | trueFalse | 4.1 | fail | full | 4.6 | missing_premise, missing_premise, missing_premise, missing_premise |
| qb4::base2::sc | singleChoice | 4.1 | pass | full | 4.6 | — |
| qb4::base2::mc | multiChoice | 4.1 | fail | full | 4.6, 005 | missing_premise, missing_premise, missing_premise, missing_premise |
| c31::qb1::base | qa | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb1::trap | counterexample | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb1::tf | trueFalse | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb1::sc | singleChoice | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb1::mc | multiChoice | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb2::base1 | qa | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| qb2::base1::trap | counterexample | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| qb2::base1::tf | trueFalse | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| qb2::base1::sc | singleChoice | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.10 | — |
| qb2::base1::mc | multiChoice | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.10 | — |
| c31::qb2::base2 | qa | 4.2 | fail | full | 4.7a | missing_premise, missing_premise, missing_premise, missing_premise |
| qb2::base2::trap | counterexample | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c | — |
| qb2::base2::tf | trueFalse | 4.2 | pass | full | 4.7a | — |
| qb2::base2::sc | singleChoice | 4.2 | pass | full | 4.7a | — |
| qb2::base2::mc | multiChoice | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c | — |
| c31::qb3::base | qa | 4.2 | pass_with_gaps | full | 4.8, 4.9 | — |
| c31::qb3::trap | counterexample | 4.2 | fail | full | 4.8, 4.9 | missing_premise, missing_premise |
| c31::qb3::tf | trueFalse | 4.2 | pass | full | 4.8, 4.9 | — |
| c31::qb3::sc | singleChoice | 4.2 | pass_with_gaps | full | 4.8 | — |
| c31::qb3::mc | multiChoice | 4.2 | pass_with_gaps | full | 4.8, 4.9 | — |
| c31::qb4::base | qa | 4.2 | pass_with_gaps | full | 4.10 | — |
| c31::qb4::trap | counterexample | 4.2 | pass_with_gaps | full | 4.10 | — |
| c31::qb4::tf | trueFalse | 4.2 | pass_with_gaps | full | 4.10 | — |
| c31::qb4::sc | singleChoice | 4.2 | pass | full | 4.10 | — |
| c31::qb4::mc | multiChoice | 4.2 | pass_with_gaps | full | 4.10 | — |
| c32::qb1::base | qa | 4.3 | pass_with_gaps | full | 4.11, 4.12, 4.13, 4.14, 4.15 | — |
| c32::qb1::trap | counterexample | 4.3 | pass_with_gaps | full | 4.11, 4.12, 4.13, 4.15 | — |
| c32::qb1::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.11, 4.12 | — |
| c32::qb1::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.11, 4.12, 4.13 | — |
| c32::qb1::mc | multiChoice | 4.3 | pass_with_gaps | full | 4.11, 4.12, 4.13 | — |
| c32::qb2::base | qa | 4.3 | pass_with_gaps | full | 018, 4.13, 4.14, 4.15 | — |
| c32::qb2::trap | counterexample | 4.3 | pass_with_gaps | full | 018, 4.13, 4.14, 4.15 | — |
| c32::qb2::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.13, 4.14, 4.15 | — |
| c32::qb2::sc | singleChoice | 4.3 | pass_with_gaps | full | 018, 4.13, 4.14, 4.15 | — |
| c32::qb2::mc | multiChoice | 4.3 | pass_with_gaps | full | 018, 4.13, 4.14, 4.15 | — |
| c32::qb3::base1 | qa | 4.3 | fail | full | 4.15, 4.16, 4.17, 4.18 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb3::base1::trap | counterexample | 4.3 | pass_with_gaps | full | 4.16, 4.17 | — |
| qb3::base1::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.16 | — |
| qb3::base1::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.16 | — |
| qb3::base1::mc | multiChoice | 4.3 | pass_with_gaps | full | 4.15, 4.16, 4.17 | — |
| c32::qb3::base2 | qa | 4.3 | pass_with_gaps | full | 4.11, 4.13, 4.15, 4.16, 4.18, 4.19 | — |
| qb3::base2::trap | counterexample | 4.3 | pass_with_gaps | full | 4.13, 4.16, 4.19 | — |
| qb3::base2::tf | trueFalse | 4.3 | fail | full | 4.11, 4.15, 4.18 | missing_premise, missing_premise, missing_premise |
| qb3::base2::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.16 | — |
| qb3::base2::mc | multiChoice | 4.3 | pass_with_gaps | full | 4.11, 4.13, 4.15, 4.16, 4.18 | — |
| c32::qb4::base1 | qa | 4.3 | pass_with_gaps | full | 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19 | — |
| qb4::base1::trap | counterexample | 4.3 | pass_with_gaps | full | 4.13, 4.16, 4.19 | — |
| qb4::base1::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.18, 4.15, 4.17 | — |
| qb4::base1::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19 | — |
| qb4::base1::mc | multiChoice | 4.3 | pass_with_gaps | full | 4.13, 4.14, 4.15, 4.16, 4.18, 4.19 | — |
| c32::qb4::base2 | qa | 4.3 | pass_with_gaps | full | 4.13, 4.16, 4.19, 4.20 | — |
| qb4::base2::trap | counterexample | 4.3 | pass_with_gaps | full | 4.13, 4.16, 4.20 | — |
| qb4::base2::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.16, 4.19, 4.20 | — |
| qb4::base2::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.16, 4.20, 4.19 | — |
| qb4::base2::mc | multiChoice | 4.3 | pass_with_gaps | full | 4.16, 4.19, 4.20 | — |
| c33::qb1::base1 | qa | 4.4 | fail | partial | 4.21c, 4.21d | missing_premise, unverified_math, missing_premise |
| qb1::base1::trap | counterexample | 4.4 | pass | full | 4.21c, 4.21d | — |
| qb1::base1::tf | trueFalse | 4.4 | pass | full | 4.21c | — |
| qb1::base1::sc | singleChoice | 4.4 | pass | full | 4.21c | — |
| qb1::base1::mc | multiChoice | 4.4 | pass_with_gaps | partial | 4.21c, 4.21d | — |
| c33::qb1::base2 | qa | 4.4 | pass_with_gaps | partial | 4.21e, 4.21c, 4.21d | unverified_math |
| qb1::base2::trap | counterexample | 4.4 | pass_with_gaps | partial | 4.21e | — |
| qb1::base2::tf | trueFalse | 4.4 | pass_with_gaps | partial | 4.21e, 4.21c, 4.21d | — |
| qb1::base2::sc | singleChoice | 4.4 | pass | full | 4.21e | — |
| qb1::base2::mc | multiChoice | 4.4 | pass_with_gaps | partial | 4.21e, 4.21c, 4.21d | — |
| c33::qb2::base1 | qa | 4.4 | pass_with_gaps | full | 032, 4.22a, 4.21c, 4.21d | — |
| qb2::base1::trap | counterexample | 4.4 | pass_with_gaps | full | 4.22a, 4.21c, 4.21d | — |
| qb2::base1::tf | trueFalse | 4.4 | pass_with_gaps | full | 4.21d, 4.22a | — |
| qb2::base1::sc | singleChoice | 4.4 | pass_with_gaps | full | 4.22a, 032, 4.21c, 4.21d | — |
| qb2::base1::mc | multiChoice | 4.4 | pass_with_gaps | full | 032, 4.22a, 4.21c | — |
| c33::qb2::base2 | qa | 4.4 | pass_with_gaps | full | 4.22b, 4.22c, 4.21c, 4.21d, 4.21e | — |
| qb2::base2::trap | counterexample | 4.4 | pass | full | 4.22c | — |
| qb2::base2::tf | trueFalse | 4.4 | pass_with_gaps | full | 4.22c, 4.21e, 4.21d | — |
| qb2::base2::sc | singleChoice | 4.4 | pass_with_gaps | full | 4.22c, 4.21e, 4.21d | — |
| qb2::base2::mc | multiChoice | 4.4 | pass_with_gaps | full | 4.22b, 4.22c, 4.21c, 4.21e | — |
| c34::qb1::base | qa | 4.5 | pass_with_gaps | partial | 038, 4.23, 4.24 | — |
| c34::qb1::trap | counterexample | 4.5 | pass_with_gaps | full | 4.23, 4.24 | — |
| c34::qb1::tf | trueFalse | 4.5 | pass_with_gaps | full | 4.23, 4.24 | — |
| c34::qb1::sc | singleChoice | 4.5 | pass_with_gaps | full | 4.23, 4.24 | — |
| c34::qb1::mc | multiChoice | 4.5 | pass_with_gaps | full | 038, 4.23, 4.24 | — |
| c34::qb2::base1 | qa | 4.5 | fail | full | 038, 4.25 | missing_premise, missing_premise, missing_premise |
| qb2::base1::trap | counterexample | 4.5 | pass_with_gaps | full | 4.25 | — |
| qb2::base1::tf | trueFalse | 4.5 | pass_with_gaps | full | 4.25 | — |
| qb2::base1::sc | singleChoice | 4.5 | pass_with_gaps | full | 4.25 | — |
| qb2::base1::mc | multiChoice | 4.5 | pass_with_gaps | full | 038, 4.24, 4.25 | — |
| c34::qb2::base2 | qa | 4.5 | pass_with_gaps | full | 4.24, 4.25, 4.26 | — |
| qb2::base2::trap | counterexample | 4.5 | pass_with_gaps | full | 4.24, 4.25, 4.26 | — |
| qb2::base2::tf | trueFalse | 4.5 | pass_with_gaps | full | 4.24, 4.25, 4.26 | — |
| qb2::base2::sc | singleChoice | 4.5 | pass_with_gaps | full | 4.24, 4.25, 4.26 | — |
| qb2::base2::mc | multiChoice | 4.5 | pass_with_gaps | full | 4.24, 4.25, 4.26 | — |
| c34::qb2::base3 | qa | 4.5 | pass_with_gaps | full | 4.27, 4.24 | — |
| qb2::base3::trap | counterexample | 4.5 | pass_with_gaps | full | 4.24, 4.27 | — |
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
| qb3::base2::tf | trueFalse | 4.6 | pass | not_applicable | — | — |
| qb3::base2::sc | singleChoice | 4.6 | pass | not_applicable | — | — |
| qb3::base2::mc | multiChoice | 4.6 | pass | not_applicable | — | — |
| c35::qb4::base1 | qa | 4.6 | pass_with_gaps | full | 4.28, 4.29 | — |
| qb4::base1::trap | counterexample | 4.6 | pass | full | 4.28 | — |
| qb4::base1::tf | trueFalse | 4.6 | pass | full | 4.28, 4.29 | — |
| qb4::base1::sc | singleChoice | 4.6 | pass | full | 4.28 | — |
| qb4::base1::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.28, 4.29 | — |
| c35::qb4::base2 | qa | 4.6 | fail | full | 4.30, 4.31 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb4::base2::trap | counterexample | 4.6 | pass_with_gaps | full | 4.30, 4.31 | — |
| qb4::base2::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.30, 4.31 | — |
| qb4::base2::sc | singleChoice | 4.6 | pass_with_gaps | full | 4.31 | — |
| qb4::base2::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.30, 4.31 | — |
| c35::qb5::base1 | qa | 4.6 | pass_with_gaps | full | 4.28, 4.31 | — |
| qb5::base1::trap | counterexample | 4.6 | pass | full | 4.28 | — |
| qb5::base1::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.28, 4.30, 4.31 | — |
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
| qb6::base2::sc | singleChoice | 4.6 | pass_with_gaps | full | 4.28 | — |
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
| qb8::base1::mc | multiChoice | 4.6 | pass | full | 4.36 | — |
| c35::qb8::base2 | qa | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base2::trap | counterexample | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base2::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base2::sc | singleChoice | 4.6 | pass | full | 4.36 | — |
| qb8::base2::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.36 | — |
| c35::qb8::base3 | qa | 4.6 | fail | full | 4.37 | missing_premise, missing_premise, missing_premise |
| qb8::base3::trap | counterexample | 4.6 | pass_with_gaps | full | 4.37 | — |
| qb8::base3::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.37 | — |
| qb8::base3::sc | singleChoice | 4.6 | pass_with_gaps | full | 4.37 | — |
| qb8::base3::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.37 | — |
| c35::qb8::base4 | qa | 4.6 | pass | not_applicable | — | — |
| qb8::base4::trap | counterexample | 4.6 | pass | not_applicable | — | — |
| qb8::base4::tf | trueFalse | 4.6 | pass | not_applicable | — | — |
| qb8::base4::sc | singleChoice | 4.6 | pass | not_applicable | — | — |
| qb8::base4::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.36 | — |
| c36::qb1::base | qa | 4.7 | fail | full | 4.38, 4.39, 4.40 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| c36::qb1::trap | counterexample | 4.7 | fail | full | 4.39, 4.40 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| c36::qb1::tf | trueFalse | 4.7 | pass_with_gaps | full | 4.38 | — |
| c36::qb1::sc | singleChoice | 4.7 | fail | full | 4.39, 4.40 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| c36::qb1::mc | multiChoice | 4.7 | pass_with_gaps | full | 4.38, 4.39, 4.40, 4.44 | — |
| c36::qb2::base1 | qa | 4.7 | pass_with_gaps | full | 4.39, 4.41, 4.42, 4.43 | — |
| qb2::base1::trap | counterexample | 4.7 | fail | full | 4.42, 4.43 | wrong_expression, missing_premise, missing_premise, missing_premise, missing_premise |
| qb2::base1::tf | trueFalse | 4.7 | pass_with_gaps | full | 4.43 | — |
| qb2::base1::sc | singleChoice | 4.7 | pass_with_gaps | full | 4.42, 4.43 | — |
| qb2::base1::mc | multiChoice | 4.7 | pass_with_gaps | full | 4.41, 4.42, 4.43 | — |
| c36::qb2::base2 | qa | 4.7 | fail | full | 4.44, 4.39, 4.41 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb2::base2::trap | counterexample | 4.7 | pass_with_gaps | full | 4.44 | — |
| qb2::base2::tf | trueFalse | 4.7 | pass_with_gaps | full | 4.39, 4.40, 4.41, 4.42, 4.44 | — |
| qb2::base2::sc | singleChoice | 4.7 | pass_with_gaps | full | 4.44, 4.39, 4.41 | — |
| qb2::base2::mc | multiChoice | 4.7 | pass_with_gaps | full | 4.44, 4.45, 4.39, 4.41 | — |
| c36::qb3::base1 | qa | 4.7 | pass | not_applicable | — | — |
| qb3::base1::trap | counterexample | 4.7 | pass | not_applicable | — | — |
| qb3::base1::tf | trueFalse | 4.7 | pass | not_applicable | — | — |
| qb3::base1::sc | singleChoice | 4.7 | pass | not_applicable | — | — |
| qb3::base1::mc | multiChoice | 4.7 | pass | not_applicable | — | — |
| c36::qb3::base2 | qa | 4.7 | fail | full | 4.45 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb3::base2::trap | counterexample | 4.7 | pass_with_gaps | full | 4.45, 4.38 | — |
| qb3::base2::tf | trueFalse | 4.7 | pass_with_gaps | full | 4.45 | — |
| qb3::base2::sc | singleChoice | 4.7 | pass_with_gaps | full | 4.45 | — |
| qb3::base2::mc | multiChoice | 4.7 | fail | full | 4.45 | missing_premise, unsupported_claim, missing_premise, missing_premise, missing_premise, missing_premise |
| c37::qb1::base | qa | 4.8 | pass | not_applicable | — | — |
| c37::qb1::trap | counterexample | 4.8 | pass_with_gaps | full | 4.46 | — |
| c37::qb1::tf | trueFalse | 4.8 | pass | not_applicable | — | — |
| c37::qb1::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.46 | — |
| c37::qb1::mc | multiChoice | 4.8 | pass | not_applicable | — | — |
| c37::qb2::base1 | qa | 4.8 | pass_with_gaps | full | 4.46 | — |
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
| qb3::base1::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.47, 066 | — |
| qb3::base1::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.47, 066 | — |
| c37::qb3::base2 | qa | 4.8 | pass_with_gaps | full | 4.47, 4.46 | — |
| qb3::base2::trap | counterexample | 4.8 | pass_with_gaps | full | 066, 4.46, 4.47 | — |
| qb3::base2::tf | trueFalse | 4.8 | pass_with_gaps | full | 066, 4.46, 4.47 | — |
| qb3::base2::sc | singleChoice | 4.8 | pass_with_gaps | full | 066, 4.46, 4.47, 4.48 | — |
| qb3::base2::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.47 | — |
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
| qb5::base2::trap | counterexample | 4.8 | pass | full | 4.54, 4.48, 4.49 | — |
| qb5::base2::tf | trueFalse | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.54 | — |
| qb5::base2::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.54, 4.48, 4.49 | — |
| qb5::base2::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.54 | — |
| c37::qb6::base1 | qa | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.54 | — |
| qb6::base1::trap | counterexample | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.54 | — |
| qb6::base1::tf | trueFalse | 4.8 | pass_with_gaps | full | 4.48, 4.54 | — |
| qb6::base1::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.54 | — |
| qb6::base1::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.54 | — |
| c37::qb6::base2 | qa | 4.8 | pass_with_gaps | full | 4.48, 4.54 | — |
| qb6::base2::trap | counterexample | 4.8 | pass_with_gaps | full | 4.48, 4.54 | — |
| qb6::base2::tf | trueFalse | 4.8 | pass_with_gaps | full | 4.48, 4.54 | — |
| qb6::base2::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.48, 4.54 | — |
| qb6::base2::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.48, 4.54 | — |
| c37::qb6::base3 | qa | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53, 4.54 | — |
| qb6::base3::trap | counterexample | 4.8 | pass | not_applicable | — | — |
| qb6::base3::tf | trueFalse | 4.8 | pass | not_applicable | — | — |
| qb6::base3::sc | singleChoice | 4.8 | pass | not_applicable | — | — |
| qb6::base3::mc | multiChoice | 4.8 | pass | not_applicable | — | — |

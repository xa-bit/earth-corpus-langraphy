# Lean math verification — ch15-lean-gate-v1

Generated: 2026-12-30T13:19:02.595Z · model: `deepseek-v4.1-flash` · snapshot: `ce78a5124a56` · prompt: `99a3d7d159f1c1a3`

Scope: **305 items** of 15. · gateOk: **true** · gateStatus: **pass_with_coverage_gaps** · coverageComplete: **false**

| status | count |
|---|---:|
| pass | 277 |
| pass_with_gaps | 24 |
| fail | 0 |
| needs_lean_formalization | 4 |
| error | 0 |

## Method

- Loads textbook-lean kernel-verified equations for each item's section (statement, Lean theorem, assumptions with physical vs formalization side-condition flags, limitations, semantic-review status, derivation pointer).
- One Lean-grounded math audit per item: which verified equations are used; expression match; public-stem preconditions vs Lean assumptions; derivation/claim vs verified statement; key/option consistency.
- Deterministic coverage gates: cited equation numbers unknown → fail; math item with no verified use → `needs_lean_formalization` (unless no math dependence); unverified citations alongside verified use → `pass_with_gaps`.
- The gate never passes a math item without a kernel-verified Lean component; failures are routed back to artifact repair (`repair-quality-defects.js`) or generation-prompt fixes.

| section | pass | pass_with_gaps | fail | needs_lean_formalization | error |
|---|---:|---:|---:|---:|---:|
| 15.1 | 25 | 0 | 0 | 0 | 0 |
| 15.2 | 50 | 0 | 0 | 0 | 0 |
| 15.3 | 4 | 20 | 0 | 1 | 0 |
| 15.4 | 85 | 0 | 0 | 0 | 0 |
| 15.6 | 53 | 4 | 0 | 3 | 0 |
| 15.7 | 60 | 0 | 0 | 0 | 0 |

## Gate findings

### c105::qb1::base — pass_with_gaps (qa, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19
- used unverified equations: 15.20, 15.21
- **minor/unverified_math**: The decisive numerical results ΔPE = (1/4)g'H²R, ΔKE = (1/12)g'H²R and the 1/3 ratio come from equations 15.20 and 15.21, which are extracted but not kernel-verified; the verified records 15.17–15.19 only define the energy integrals. → fix: Formalize the evaluation of the integrals (15.20, 15.21) in textbook-lean so the 1/3 ratio is kernel-verified.
- suggested fix: Add kernel-verified Lean theorems for (15.20) and (15.21) (evaluation of the energy integrals giving (1/4)g'H²R and (1/12)g'H²R) so the 1/3 ratio is grounded; otherwise the item is mathematically sound as written.
- audit reason: The item's energy expressions PE_i, KE_f, PE_f match the verified definitional records 15.17–15.19 exactly, and all physical preconditions (ρ0>0, g'>0, H>0, f≠0, f-plane, NH f>0) are stated publicly. However, the substantive content of the item — the evaluated differences ΔPE = (1/4)g'H²R, ΔKE = (1/12)g'H²R and the resulting 1/3 conversion fraction — rests on equations 15.20 and 15.21, which are only extracted, not kernel-verified. No contradiction or overclaim was found, but the key numerical claim lacks verified coverage.

### c105::qb1::trap — pass_with_gaps (counterexample, 15.3) — coverage: partial

- used verified equations: 15.20, 15.21
- used unverified equations: 15.20, 15.21
- **material/unverified_math**: The item's entire quantitative claim rests on equations 15.20 (ΔPE = 1/4 g'H²R) and 15.21 (ΔKE = 1/12 g'H²R), which appear only in lean_unverified_equations with formalization_status 'extracted'. No kernel-verified Lean record for either equation is supplied, and the verified equations 15.17–15.19, 15.22, 15.23, 15.26–15.29 do not establish these evaluated energy differences. → fix: Formalize and kernel-verify equations 15.20 and 15.21 (or the energy-difference derivation from 15.17–15.19 and the adjusted state) in textbook-lean before using this item as a Lean-gated question.
- suggested fix: Add kernel-verified Lean theorems for 15.20 and 15.21 (ΔPE = 1/4 g'H²R and ΔKE = 1/12 g'H²R) derived from 15.17–15.19 and the adjusted state, then re-run the gate; optionally formalize the energy-partition statement.
- audit reason: The item's math is the ratio ΔKE/ΔPE = (1/12)/(1/4) = 1/3, which is arithmetically correct and the reference answer correctly rejects the 'two-thirds' claim. However, the two formulas it relies on, 15.20 and 15.21, are only extracted (unverified) in textbook-lean; none of the kernel-verified equations (15.17–15.19, 15.22, 15.23, 15.26–15.29) establish the evaluated energy differences. The qualitative statement about internal gravity waves is also unformalized. No contradiction with verified Lean was found, but coverage is missing, so the verdict is needs_lean_formalization.

### c105::qb1::tf — pass_with_gaps (trueFalse, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19, 15.22
- used unverified equations: 15.20, 15.21
- **material/unverified_math**: The item's central quantitative claims ΔPE = (1/4)g'H²R and ΔKE = (1/12)g'H²R rely on equations 15.20 and 15.21, which are extracted but not kernel-verified. The verified equations 15.17–15.19 and 15.22 are definitional records only and do not evaluate the integrals or establish the 1/4 and 1/12 coefficients. → fix: Formalize and kernel-verify equations 15.20 and 15.21 (the evaluated energy changes) in textbook-lean, or downgrade the item to rely only on verified definitional statements.
- suggested fix: Kernel-verify equations 15.20 and 15.21 (or the energy-change evaluation) in textbook-lean; alternatively, reword the item to assert only the verified definitional energy expressions and avoid the unverified 1/4 and 1/12 coefficients.
- audit reason: The item's expressions for the initial and final energies are consistent with the verified definitional records 15.17–15.19 and 15.22, and the stated preconditions (ρ0>0, g'>0, f≠0, initial rest, interface profile, R=√(g'H)/|f|) are present in the public statement. However, the decisive quantitative claims ΔPE=(1/4)g'H²R and ΔKE=(1/12)g'H²R come from equations 15.20 and 15.21, which are only extracted and not kernel-verified; the verified records are definitional and do not evaluate the integrals. The ratio 1/3 is arithmetically correct given those unverified formulas, and the qualitative remark about radiated waves is unsupported by any Lean record. No contradiction was found, but the item's math relies on unverified formulas with no verified derivation, so coverage is missing.

### c105::qb1::sc — pass_with_gaps (singleChoice, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19, 15.22
- used unverified equations: 15.20, 15.21
- **material/unverified_math**: The keyed ratio 1/3 depends on the unverified equations (15.20) and (15.21), which give ΔPE=(1/4)g′H²R and ΔKE=(1/12)g′H²R. The kernel-verified records only define the energy integrals and do not evaluate them or establish the ratio. → fix: Kernel-verify the evaluations (15.20) and (15.21), or add a verified theorem deriving ΔKE/ΔPE=1/3 from the stated initial and final states.
- suggested fix: Formalize and kernel-verify the energy-budget evaluations ΔPE=(1/4)g′H²R and ΔKE=(1/12)g′H²R, or a direct theorem proving ΔKE/ΔPE=1/3 under the stated assumptions.
- audit reason: The item's energy definitions are consistent with verified equations (15.17), (15.18), (15.19), and (15.22), and the public stem states the main physical preconditions. However, the decisive numerical claim ΔKE/ΔPE=1/3 relies on equations (15.20) and (15.21), which are only unverified extracted equations. The verified Lean records are definitional and do not evaluate the integrals or prove the one-third conversion ratio.

### c105::qb1::mc — pass_with_gaps (multiChoice, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19, 15.22
- used unverified equations: 15.20, 15.21
- **material/unverified_math**: The keyed options A and C rely on the evaluated energy differences ΔPE = (1/4)g'H²R (eq. 15.20) and ΔKE = (1/12)g'H²R (eq. 15.21), which are present in textbook-lean only as extracted (unverified) equations. The kernel-verified records (15.17, 15.18, 15.19, 15.22) supply only the definitional integral expressions, not the evaluated values or the 1/3 ratio. → fix: Either kernel-verify equations 15.20 and 15.21 (the evaluated ΔPE and ΔKE) so the keyed options A and C are grounded, or reformulate the item to ask only about the definitional energy expressions covered by 15.17–15.22.
- suggested fix: Kernel-verify equations 15.20 and 15.21 in textbook-lean, or revise the item so that the keyed statements rest only on the verified definitional energy expressions (15.17–15.22).
- audit reason: The item's energy-budget framing is consistent with the verified definitional records 15.17, 15.18, 15.19, and 15.22, and the public stem states the required physical preconditions (ρ0>0, g'>0, f≠0, H>0, initial/final states). However, the keyed options A and C assert the evaluated values ΔPE=(1/4)g'H²R and ΔKE=(1/12)g'H²R (and hence the 1/3 ratio), which correspond to equations 15.20 and 15.21 that are only extracted, not kernel-verified. No contradiction with Lean was found, but the decisive quantitative claims lack verified coverage, so the item cannot pass as written.

### c105::qb2::base1 — pass_with_gaps (qa, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19, 15.22
- used unverified equations: 15.20, 15.21
- **minor/unverified_math**: The quantitative claim that the kinetic-to-potential energy ratio typically lies between 1/4 and 1/2 relies on equations 15.20 and 15.21, which are extracted but not kernel-verified. The item's main qualitative argument (volume vs. energy conservation, wave radiation) is consistent with the verified definitional records 15.17–15.19 and 15.22. → fix: Optionally formalize 15.20 and 15.21 in textbook-lean to cover the numerical range; otherwise the qualitative answer stands.
- audit reason: The item is a qualitative conceptual question about why volume conservation (not energy conservation) fixes the front and where the released potential energy goes. Its energy definitions are consistent with the kernel-verified records 15.17, 15.18, 15.19, and 15.22, and all physical preconditions (Boussinesq, ρ0>0, f>0 on an f-plane, g'>0, H>0, initial rest state) are stated in the public stem. The only quantitative element (the 1/4–1/2 kinetic-to-potential ratio) rests on unverified equations 15.20–15.21, but it is presented as a typical range rather than a derived theorem and does not contradict any verified result. No material wrong expression, missing precondition, or overclaim was found.

### qb2::base1::trap — pass_with_gaps (counterexample, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19, 15.22
- used unverified equations: 15.20, 15.21
- **minor/unverified_math**: The reference answer's quantitative claim that ΔKE/ΔPE is typically between 1/4 and 1/2 relies on unverified equations 15.20 and 15.21, which are extracted but not kernel-verified. → fix: Either formalize 15.20 and 15.21 in textbook-lean or soften the quantitative ratio in the reference answer to a qualitative statement that only part of the PE release becomes KE.
- suggested fix: Optionally formalize equations 15.20 and 15.21 to support the quantitative 1/4–1/2 ratio in the reference answer; otherwise the item passes as written.
- audit reason: The item is a counterexample/trap item whose keyed answer correctly rejects the false premise that energy conservation fixes the front and that all released PE becomes KE. The verified equations 15.17–15.19 and 15.22 define the energy quantities but do not assert conservation, so the item's rejection is consistent with Lean. The correction relies on unverified equations 15.20–15.21 for the quantitative ratio, which is a minor coverage gap rather than a contradiction; the qualitative physics (wave radiation, volume conservation) is standard and not contradicted by any verified record. No material wrong expression, missing precondition, or overclaim in the keyed answer was found.

### qb2::base1::tf — needs_lean_formalization (trueFalse, 15.3) — coverage: none

- used unverified equations: 15.20, 15.21
- **material/unverified_math**: The item's keyed claim (ratio of KE production to PE release between 1/4 and 1/2) depends on equations 15.20 and 15.21, which are present only as extracted/unverified equations; no verified Lean record supports the ratio range. → fix: Formalize and kernel-verify the energy-change formulas (15.20, 15.21) and the resulting ratio bound, or reword the item to rely only on verified statements.
- suggested fix: Add kernel-verified Lean statements for (15.20) and (15.21) and for the ratio bound (or the Ou 1986 range claim), then re-run the gate; alternatively, reframe the item so its key follows from the already-verified energy definitions and stationarity conditions.
- audit reason: The statement is a qualitative claim about the ratio of kinetic-energy production to potential-energy release in the two-layer geostrophic adjustment problem. The verified Lean records for section 15.3 cover the energy definitions (15.17–15.19, 15.22) and the stationarity conditions (15.23, 15.26–15.29), but the quantitative energy-change formulas (15.20, 15.21) that would underpin the 1/4–1/2 ratio are only extracted/unverified. No contradiction with verified Lean was found, but the item's keyed claim has no kernel-verified support, so coverage is missing.

### qb2::base1::sc — pass_with_gaps (singleChoice, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19, 15.22
- used unverified equations: 15.20, 15.21
- **material/unverified_math**: The keyed option B and rationale rely on the KE/PE ratio (1/4 to 1/2) and on wave-radiation/volume-conservation conclusions that are not kernel-verified in the supplied Lean records. Equations 15.20 and 15.21 are only extracted/unverified, and no verified record covers the frontal-position or radiation claims. → fix: Either formalize the energy-release ratio and volume-conservation/front-position statements in Lean, or revise the item so its keyed claim is supported by the verified definitional energy records alone.
- suggested fix: Add kernel-verified Lean statements for the energy-release ratio (15.20–15.21) and for the volume-conservation/front-position conclusion, or reword the item so that the keyed option follows only from the verified energy definitions.
- audit reason: The item's energy accounting is consistent with the verified definitional records 15.17–15.19 and 15.22, and the public stem states the main physical preconditions (Boussinesq, ρ0>0, f≠0, g′>0, H>0, initial rest state). However, the keyed option B and rationale depend on the KE/PE ratio and on wave-radiation/volume-conservation conclusions that are not kernel-verified; the relevant ratio equations 15.20–15.21 are only extracted. No contradiction with verified Lean was found, but the decisive mathematical content of the key is a coverage gap.

### qb2::base1::mc — pass_with_gaps (multiChoice, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19, 15.22
- used unverified equations: 15.20, 15.21
- audit reason: The item is a qualitative multiple-choice question on geostrophic adjustment energetics. Its energy bookkeeping is consistent with the verified definitional records 15.17–15.22, and the public stem states the required physical preconditions (Boussinesq, constant ρ0>0, f-plane with f≠0, g′>0, H>0 initial state). The keyed options A and C are qualitative claims consistent with the verified energy framework and the textbook's radiation discussion, while the distractors B and D are correctly classified as false (B contradicts energy radiation; D's 1/3 ratio is only a special case per the unverified 15.20/15.21). No material wrong expression, missing precondition, overclaim, or key ambiguity was found; the only reliance on unverified equations (15.20/15.21) is in the rationale for rejecting D, which is not a keyed assertion.

### c105::qb2::base2 — pass_with_gaps (qa, 15.3) — coverage: partial

- used verified equations: 15.22, 15.23
- used unverified equations: 15.25
- **minor/unverified_math**: The item cites Eq. (15.25) (δF=0 for arbitrary variations) and describes the Lagrangian construction; 15.25 is in lean_unverified_equations and the verified 15.26–15.29 records are definitional only, so the variational setup is not kernel-verified. However, the item's core formulas (15.22, 15.23) are verified and match exactly, and the variational statement is a standard, non-contradicted description of the constrained problem. → fix: Optionally formalize 15.25 (the Lagrangian functional and δF=0) in textbook-lean; no change needed to the item text.
- audit reason: The item's two substantive formulas, the total energy (15.22) and the PV constraint (15.23), are kernel-verified and reproduced exactly (prefactor ρ0/2, integrand g'h²+h(u²+v²), upper limit a; f+∂v/∂x=(f/H)h). All physical preconditions the formulas depend on (ρ0>0, g'>0, h>0, H>0, f≠0, differentiability of v) are stated in the public stem, matching the Lean side conditions. The only gap is that the variational setup (15.25) is unverified, but it is a standard description of the constrained problem and is not contradicted by any verified record; the verified 15.26–15.29 stationarity conditions are consistent with it. No wrong expression, missing material precondition, or overclaim was found.

### qb2::base2::trap — pass_with_gaps (counterexample, 15.3) — coverage: partial

- used verified equations: 15.22, 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25
- audit reason: The item is a counterexample trap whose stem states the false premise that E alone should be minimized. The stem's energy expression matches verified (15.22), and its PV constraint matches verified (15.23). The reference answer's correction—constrained minimization via a Lagrangian and stationarity conditions—is supported by verified (15.26)–(15.29), even though the explicit Lagrangian (15.24) and δF=0 line (15.25) are unverified. The public stem states the needed physical preconditions (ρ0>0, f≠0, g'>0, h>0, H>0), and no material defect or overclaim was found.

### qb2::base2::mc — pass_with_gaps (multiChoice, 15.3) — coverage: partial

- used verified equations: 15.22, 15.23
- used unverified equations: 15.24, 15.25
- audit reason: Options A and B match the kernel-verified expressions for 15.22 and 15.23 exactly. The public stem states the relevant physical and nonzero-denominator conditions, including ρ0>0, f≠0, g′>0, h>0, H>0, and differentiability of v. Option C is supported by the verified stationarity conditions and the extracted variational-principle equations, while D is correctly rejected because the PV constraint is imposed through the Lagrange-multiplier formulation.

### c105::qb3::base1 — pass_with_gaps (qa, 15.3) — coverage: partial

- used verified equations: 15.22, 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25, 15.33
- **minor/unverified_math**: The variational functional 15.24, the δF=0 statement 15.25, and the final geostrophic relation 15.33 are extracted but not kernel-verified. The item's core stationarity conditions 15.26–15.29 and constraint 15.23 are verified, so the item is not wholly unsupported, but the full derivation chain is not Lean-verified. → fix: If strict derivation coverage is required, formalize 15.24, 15.25, and 15.33; otherwise retain the item with the caveat that the variational derivation and final elimination are textbook-level rather than kernel-verified.
- **minor/overclaim_derivation**: The reference answer asserts that positive definiteness makes the stationary point a minimum. The verified Lean records do not prove convexity or global minimality; they record the stationarity conditions only. → fix: Soften to 'the stationary point is the constrained minimum-energy state under the standard positive-definite energy argument' or add a formal convexity/minimality proof.
- suggested fix: Optionally add a note that the variational derivation and final geostrophic elimination are standard textbook steps not kernel-verified, and soften the minimality assertion to avoid claiming a formal proof of global minimum.
- audit reason: The item uses verified equations 15.22, 15.23, and 15.26–15.29, and the displayed energy, constraint, and stationarity conditions match the Lean records. The public stem states the material physical preconditions ρ0>0, f≠0, H>0, g'>0, h>0, and differentiability of v. The only gaps are that the variational functional 15.24, δF=0 statement 15.25, and final geostrophic relation 15.33 are unverified, and the minimality claim is not proved by Lean; these are minor caveats rather than material defects in the item's stated conditions.

### qb3::base1::trap — pass_with_gaps (counterexample, 15.3) — coverage: partial

- used verified equations: 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.32, 15.33
- audit reason: The item uses the verified potential-vorticity constraint 15.23 and the verified stationarity conditions 15.26–15.29. Eliminating λ from the δh and δv conditions with the constraint gives g'∂h/∂x - fv = 0, so the item's claim that the sign is +fv is correctly identified as false. The public stem states the needed model conditions (ρ0>0, f≠0, H>0, g'>0, h>0, differentiability), and no material precondition or overclaim is present.

### qb3::base1::tf — pass_with_gaps (trueFalse, 15.3) — coverage: partial

- used verified equations: 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25, 15.31, 15.32, 15.33
- **material/unverified_math**: The keyed conclusion g′∂h/∂x − f v = 0 is equation 15.33, which is present only as an unverified extracted equation; the verified Lean records stop at the stationarity conditions and do not formalize the elimination of λ or the resulting geostrophic balance. → fix: Either add a kernel-verified Lean theorem deriving 15.33 from 15.26–15.29, or weaken the item so that it only asserts the verified stationarity conditions (e.g. h u = 0 and the δh/δv/δλ equations).
- suggested fix: Add a verified Lean theorem deriving g′∂h/∂x − f v = 0 from the δh, δv, and δλ stationarity conditions (or from 15.26–15.29), or revise the true/false statement to assert only the verified stationarity conditions and u = 0.
- audit reason: The item's stated stationarity conditions match verified equations 15.23 and 15.26–15.29, and the inference u = 0 from h u = 0 with h > 0 is supported. However, the keyed final balance g′∂h/∂x − f v = 0 is equation 15.33, which appears only among the unverified extracted equations; the verified Lean records do not formalize the elimination of λ that produces it. Thus the item relies on a textbook derivation not kernel-verified, so it cannot pass as written.

### qb3::base1::sc — pass_with_gaps (singleChoice, 15.3) — coverage: partial

- used verified equations: 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25, 15.31, 15.32, 15.33
- **minor/unverified_math**: The keyed geostrophic relation g'∂h/∂x − f v = 0 (equation 15.33) and the elimination steps (15.31, 15.32) are present in textbook-lean only as unverified extracted equations, not kernel-verified. The verified records cover the stationarity conditions (15.26–15.29) but not the elimination. → fix: Formalize the elimination of λ from (15.26) and (15.28) using (15.29) to derive (15.33) in Lean, or accept the item on the basis of the verified stationarity conditions plus routine algebra.
- suggested fix: Optionally add a Lean-verified derivation of (15.33) from (15.26), (15.28), and (15.29) to close the coverage gap.
- audit reason: The item's stem states the verified potential-vorticity constraint (15.23) with all required preconditions (H > 0, h > 0, f ≠ 0, g' > 0, v differentiable). The keyed option B (u = 0 and g'∂h/∂x − f v = 0) follows from the verified stationarity conditions (15.27) and the elimination of λ between (15.26) and (15.28) using (15.29); the resulting expression matches unverified equation 15.33 exactly. Option A has the wrong sign, C contradicts u = 0, and D is unsupported. The only gap is that the elimination step (15.31–15.33) is not kernel-verified, which is a minor coverage note rather than a material defect since the algebra is routine and the verified stationarity conditions are correctly used.

### qb3::base1::mc — pass_with_gaps (multiChoice, 15.3) — coverage: partial

- used verified equations: 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25, 15.31, 15.32, 15.33
- **material/unverified_math**: The keyed options C and D, and the rationale rejecting B, depend on the geostrophic relation g′∂h/∂x - fv = 0 (equation 15.33), which is present only as an unverified extracted equation. The verified Lean records cover the stationarity conditions but not the elimination of λ or the geostrophic/steady-state conclusion. → fix: Formalize and kernel-verify the elimination leading to 15.33 and the steady geostrophic-state claim, or restrict the item to the verified stationarity consequences (e.g. u=0 from 15.27).
- suggested fix: Add kernel-verified Lean records for the elimination of λ and the resulting relation g′∂h/∂x - fv = 0 (15.33), plus the steadiness/geostrophic-state claim, or revise the item so that only verified stationarity consequences are keyed.
- audit reason: The item uses verified equations 15.23, 15.26, 15.27, 15.28, and 15.29, and the expressions match Lean. Option A is supported by verified 15.27 with h>0. However, the keyed options C and D and the rejection of B rely on the geostrophic relation 15.33, which is only an unverified extracted equation; the verified records do not formalize the elimination of λ or the steady geostrophic-state conclusion. Thus the item has a material coverage gap rather than a verified contradiction.

### c105::qb3::base2 — pass_with_gaps (qa, 15.3) — coverage: partial

- used verified equations: 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25, 15.31, 15.32, 15.33
- **minor/unverified_math**: The multilayer extension claim (arbitrary PV distributions, uniform in one horizontal direction) is not covered by any kernel-verified Lean record; only the two-layer stationarity conditions (15.23, 15.26–15.29) are verified. → fix: Optionally add a Lean record for the multilayer generalization, or note in the item that the extension is a qualitative textbook statement.
- audit reason: The item's mathematical content (u = 0 and g'∂h/∂x = fv as the minimum-energy geostrophic state) is consistent with the verified stationarity conditions 15.26–15.29 and the rearranged PV relation 15.23, and the public stem states the physical preconditions (f > 0, f ≠ 0, ρ0 > 0, H > 0, g' > 0, Boussinesq, one-dimensional x-dependence). The multilayer extension is a qualitative textbook claim not kernel-verified, but it is not contradicted by any verified record and the item is a qualitative scope question rather than a formula assertion. No material wrong expression, missing precondition, or overclaim was found.

### qb3::base2::tf — pass_with_gaps (trueFalse, 15.3) — coverage: partial

- used verified equations: 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25, 15.31, 15.32, 15.33
- **minor/unverified_math**: The item's key claim (multilayer extension of the minimum-energy geostrophic adjustment conclusion) is not covered by any kernel-verified Lean theorem; the verified records only formalize the two-layer stationarity conditions and energy definitions. The claim is qualitative and consistent with the source, but its derivation is not Lean-verified. → fix: No change required for a qualitative T/F item; if a formal derivation is desired, add a Lean theorem covering the multilayer variational argument.
- audit reason: The item is a qualitative true/false statement about the validity of the multilayer extension of the minimum-energy geostrophic adjustment conclusion. The verified Lean equations (15.23, 15.26–15.29) formalize the two-layer stationarity conditions that underpin the adjusted state (u=0, g'∂h/∂x = fv), and the item's stated preconditions (f>0, ρ0>0, H>0, g'>0, one-dimensional x-dependence) match the Lean assumptions. No expression mismatch, missing material precondition, or overclaim contradicting Lean was found; the multilayer extension itself is not Lean-verified but is a qualitative textbook assertion consistent with the verified two-layer results.

### qb3::base2::mc — pass_with_gaps (multiChoice, 15.3) — coverage: partial

- used verified equations: 15.22, 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25
- audit reason: The item is qualitative and relies on the verified energy and stationarity equations (15.22, 15.23, 15.26–15.29). The public stem states the key model preconditions (ρ0>0, f≠0, H>0, g′>0, one-dimensional x-dependence). The keyed options B, C, and D are consistent with the verified minimum-energy framework and the source's stated multilayer extension; option A is correctly rejected. No material wrong expression, missing precondition, or overclaim was found. Confidence is medium because the multilayer extension and the physical interpretation are qualitative and not themselves kernel-verified theorems, but they do not contradict the Lean records.

### c107::qb1::base1 — needs_lean_formalization (qa, 15.6) — coverage: none

- used unverified equations: 15.49
- **material/unverified_math**: The item's central mathematical claim is the equidistribution criterion |f_{i+1}−f_i| ~ C, cited as equation (15.49), but (15.49) is only an extracted unverified equation and has no kernel-verified Lean record. The item relies on no verified equation. → fix: Formalize and kernel-verify equation (15.49) (or an equivalent discrete equidistribution criterion) in textbook-lean, or revise the item to rely on a verified equation such as (15.54) or (15.58) with the appropriate caveats.
- suggested fix: Add a kernel-verified Lean record for equation (15.49) (the discrete equidistribution criterion |f_{i+1}−f_i| ~ C), or rephrase the item to cite a verified equation such as (15.54) or (15.58) while noting that those records are definitional only.
- audit reason: The item is a qualitative explanation of why frontal gradients require local refinement and states the equidistribution criterion |f_{i+1}−f_i| ~ C, citing equation (15.49). That equation appears only in lean_unverified_equations as an extracted formula; none of the kernel-verified equations (15.50–15.69) is actually used by the item. No contradiction with verified Lean was found, but the mathematical component has no verified support, so coverage is missing.

### qb1::base1::tf — needs_lean_formalization (trueFalse, 15.6) — coverage: none

- used unverified equations: 15.49
- **material/unverified_math**: The item's entire mathematical content rests on equation (15.49), which appears only in lean_unverified_equations (formalization_status: extracted) and has no kernel-verified Lean record. The cited_verified list is empty and cited_unverified contains 15.49. → fix: Formalize and kernel-verify (15.49) (e.g. a theorem stating the equidistribution criterion |f_{i+1}−f_i| ∼ C for a known f with chosen grid points) in textbook-lean, then re-run the gate.
- suggested fix: Add a kernel-verified Lean theorem for (15.49) capturing the equidistribution criterion (adjacent |f_{i+1}−f_i| approximately uniform for known f with chosen x_i), then re-evaluate; alternatively, if the item is intended to be purely qualitative, confirm no formula dependence is claimed.
- audit reason: The true/false item asserts the equidistribution optimality criterion of (15.49), |f_{i+1}−f_i| ∼ C, which is the sole mathematical content used. That equation is present only as an extracted, unverified Lean entry; no kernel-verified equation (15.50, 15.52–15.69) is used or needed. The statement itself is consistent with the extracted formula and the rationale, and no contradiction with verified Lean was found, but coverage is missing because the relied-upon equation is not kernel-verified.

### qb1::base1::mc — needs_lean_formalization (multiChoice, 15.6) — coverage: none

- used unverified equations: 15.49
- **material/unverified_math**: The item's entire mathematical content rests on equation (15.49), |f_{i+1}−f_i| ∼ C, which appears only in lean_unverified_equations (formalization_status: extracted). No kernel-verified equation in this section is used by the stem, keyed options, or rationale. → fix: Kernel-verify (15.49) (and ideally the qualitative consequence that strong-variation regions receive more points) in textbook-lean, or re-anchor the item on a verified equation such as 15.50/15.58.
- suggested fix: Formalize and kernel-verify (15.49) (e.g., a predicate stating |f_{i+1}−f_i| is approximately constant, with the 'on average' reading) and, if possible, the consequence that smaller physical spacing occurs where |∂f/∂x| is larger; then re-run the gate.
- audit reason: The item is a qualitative multiple-choice question about the equidistribution criterion (15.49), and its keyed options A and C and its rationale all depend on that equation. Equation 15.49 is present in textbook-lean only as an extracted, non-kernel-verified formula, and no verified equation from the supplied records (15.50–15.69) is used. No algebraic contradiction or missing precondition was found in the item as written, but coverage is absent, so the item cannot pass the Lean gate.

### c107::qb1::base2 — pass_with_gaps (qa, 15.6) — coverage: partial

- used verified equations: 15.50, 15.52
- used unverified equations: 15.51
- audit reason: The item uses the verified coordinate convention (15.50) and the verified stationarity condition (15.52), both matching the Lean raw formulas. The only unverified relation is the motivating scaling (15.51), which is presented as an asymptotic requirement rather than a proved theorem, and the item's differentiability assumption covers the derivative in (15.52). No material missing precondition, wrong expression, or overclaim is present.

### qb1::base2::tf — pass_with_gaps (trueFalse, 15.6) — coverage: partial

- used verified equations: 15.50, 15.52
- used unverified equations: 15.51
- **minor/unverified_math**: The equivalence claim relies on equation 15.51, which is present in textbook-lean only as an extracted (unverified) equation; the verified 15.52 record is definitional and does not prove the equivalence. → fix: Either formalize 15.51 and the equivalence, or soften the statement to 'the textbook's condition is |∂f/∂ξ| ~ C, expressed as ∂/∂ξ|∂f/∂ξ| = 0' without asserting a proved equivalence.
- suggested fix: Optionally reword to avoid asserting a proved equivalence: 'the requirement that variations of f be uniform is expressed by |∂f/∂ξ| ~ C, i.e. ∂/∂ξ|∂f/∂ξ| = 0', and note differentiability of |∂f/∂ξ| at the point of stationarity.
- audit reason: The statement uses verified equations 15.50 and 15.52 with matching expressions: ξ_i=i, x=x(ξ,t), and the stationarity condition ∂/∂ξ|∂f/∂ξ|=0. The only gap is that the intermediate scaling 15.51 is unverified and the 'equivalent to' wording exceeds the definitional Lean record for 15.52, but this is a minor coverage/overclaim note rather than a false expression or missing material precondition. The keyed answer true is consistent with the textbook's stated content.

### qb1::base2::sc — pass_with_gaps (singleChoice, 15.6) — coverage: partial

- used verified equations: 15.50, 15.52
- used unverified equations: 15.51
- audit reason: The item's keyed option B correctly states the verified label convention ξ_i=i with x_i=x(ξ_i) non-uniform (15.50) and the verified stationarity condition ∂/∂ξ|∂f/∂ξ|=0 (15.52). Distractors A (swapped roles), C (uniform physical grid), and D (RHS=1) are correctly classified as false by the rationale. The only unverified element is the asymptotic motivation 15.51, which the item does not assert as a proved derivation, so no material defect arises.

### qb1::base2::mc — pass_with_gaps (multiChoice, 15.6) — coverage: partial

- used verified equations: 15.50, 15.52
- used unverified equations: 15.51
- **minor/unverified_math**: Keyed option B cites equation (15.51), which is present in textbook-lean only as an extracted, non-kernel-verified equation; the item's correctness for B rests on that unverified record. → fix: Formalize/verify (15.51) in textbook-lean, or reword B so it is supported by a verified equation (e.g., tie it to the verified stationarity condition 15.52).
- suggested fix: Optionally kernel-verify (15.51) in textbook-lean so that keyed option B is fully grounded; otherwise the item can stand as written.
- audit reason: The item uses verified equations 15.50 (grid label ξ_i=i and coordinate map) and 15.52 (stationarity ∂/∂ξ|∂f/∂ξ|=0), and the keyed options A and C match those records exactly; D is correctly rejected as inconsistent with 15.52. Option B relies on (15.51), which is only an extracted, unverified equation, but it is not contradicted by any verified record and the item still has verified use, so this is a coverage note rather than a material defect. No missing material precondition, no overclaim, and the key/rationale classification of all four options is consistent.

## Per-item overview

| questionId | kind | section | status | coverage | used verified | defects |
|---|---|---|---|---|---|---|
| c103::qb1::base | qa | 15.1 | pass | full | 15.1, 15.2, 15.3 | — |
| c103::qb1::trap | counterexample | 15.1 | pass | full | 15.3 | — |
| c103::qb1::tf | trueFalse | 15.1 | pass | full | 15.3 | — |
| c103::qb1::sc | singleChoice | 15.1 | pass | full | 15.3 | — |
| c103::qb1::mc | multiChoice | 15.1 | pass | full | 15.3 | — |
| c103::qb2::base1 | qa | 15.1 | pass | full | 15.3, 15.4 | — |
| qb2::base1::trap | counterexample | 15.1 | pass | full | 15.3, 15.4 | — |
| qb2::base1::tf | trueFalse | 15.1 | pass | full | 15.3 | — |
| qb2::base1::sc | singleChoice | 15.1 | pass | full | 15.3, 15.4 | — |
| qb2::base1::mc | multiChoice | 15.1 | pass | full | 15.3, 15.4 | — |
| c103::qb2::base2 | qa | 15.1 | pass | full | 15.3, 15.5 | — |
| qb2::base2::trap | counterexample | 15.1 | pass | full | 15.5, 15.3 | — |
| qb2::base2::tf | trueFalse | 15.1 | pass | full | 15.5 | — |
| qb2::base2::sc | singleChoice | 15.1 | pass | full | 15.5 | — |
| qb2::base2::mc | multiChoice | 15.1 | pass | full | 15.3, 15.5 | — |
| c103::qb3::base1 | qa | 15.1 | pass | full | 15.3, 15.5 | — |
| qb3::base1::trap | counterexample | 15.1 | pass | full | 15.3, 15.5 | — |
| qb3::base1::tf | trueFalse | 15.1 | pass | full | 15.3, 15.5 | — |
| qb3::base1::sc | singleChoice | 15.1 | pass | full | 15.3, 15.5 | — |
| qb3::base1::mc | multiChoice | 15.1 | pass | full | 15.3, 15.5 | — |
| c103::qb3::base2 | qa | 15.1 | pass | full | 15.3, 15.4 | — |
| qb3::base2::trap | counterexample | 15.1 | pass | full | 15.3 | — |
| qb3::base2::tf | trueFalse | 15.1 | pass | full | 15.3 | — |
| qb3::base2::sc | singleChoice | 15.1 | pass | full | 15.3 | — |
| qb3::base2::mc | multiChoice | 15.1 | pass | full | 15.3, 15.4 | — |
| c104::qb1::base | qa | 15.2 | pass | full | 15.6, 15.7, 15.8, 15.9, 15.10, 15.11, 15.12, 15.13, 15.14, 15.15, 15.16 | — |
| c104::qb1::trap | counterexample | 15.2 | pass | full | 15.6, 15.7, 15.11 | — |
| c104::qb1::tf | trueFalse | 15.2 | pass | not_applicable | — | — |
| c104::qb1::sc | singleChoice | 15.2 | pass | full | 15.6, 15.7, 15.8, 15.9, 15.10, 15.11, 15.12, 15.13, 15.14, 15.15, 15.16 | — |
| c104::qb1::mc | multiChoice | 15.2 | pass | full | 15.14 | — |
| c104::qb2::base1 | qa | 15.2 | pass | full | 15.6, 15.7, 15.8 | — |
| qb2::base1::trap | counterexample | 15.2 | pass | full | 15.7 | — |
| qb2::base1::tf | trueFalse | 15.2 | pass | full | 15.6 | — |
| qb2::base1::sc | singleChoice | 15.2 | pass | full | 15.8 | — |
| qb2::base1::mc | multiChoice | 15.2 | pass | not_applicable | — | — |
| c104::qb2::base2 | qa | 15.2 | pass | full | 15.9, 15.10, 15.6, 15.7, 15.8 | — |
| qb2::base2::trap | counterexample | 15.2 | pass | full | 15.9, 15.10 | — |
| qb2::base2::tf | trueFalse | 15.2 | pass | full | 15.9, 15.10 | — |
| qb2::base2::sc | singleChoice | 15.2 | pass | full | 15.9, 15.10 | — |
| qb2::base2::mc | multiChoice | 15.2 | pass | full | 15.9, 15.6, 15.7, 15.8 | — |
| c104::qb3::base1 | qa | 15.2 | pass | full | 15.9, 15.10 | — |
| qb3::base1::trap | counterexample | 15.2 | pass | full | 15.9, 15.10 | — |
| qb3::base1::tf | trueFalse | 15.2 | pass | full | 15.9, 15.10 | — |
| qb3::base1::sc | singleChoice | 15.2 | pass | full | 15.9, 15.10 | — |
| qb3::base1::mc | multiChoice | 15.2 | pass | full | 15.9, 15.10 | — |
| c104::qb3::base2 | qa | 15.2 | pass | full | 15.6, 15.7, 15.8, 15.11 | other |
| qb3::base2::trap | counterexample | 15.2 | pass | full | 15.6, 15.7, 15.8, 15.11 | — |
| qb3::base2::tf | trueFalse | 15.2 | pass | full | 15.6, 15.7, 15.8, 15.11 | — |
| qb3::base2::sc | singleChoice | 15.2 | pass | full | 15.8 | — |
| qb3::base2::mc | multiChoice | 15.2 | pass | full | 15.6, 15.7, 15.8, 15.11 | — |
| c104::qb3::base3 | qa | 15.2 | pass | full | 15.10, 15.11 | — |
| qb3::base3::trap | counterexample | 15.2 | pass | full | 15.10, 15.11 | — |
| qb3::base3::tf | trueFalse | 15.2 | pass | full | 15.9, 15.10, 15.11 | — |
| qb3::base3::sc | singleChoice | 15.2 | pass | full | 15.9, 15.10, 15.11 | — |
| qb3::base3::mc | multiChoice | 15.2 | pass | full | 15.9, 15.10, 15.11 | — |
| c104::qb4::base1 | qa | 15.2 | pass | full | 15.10, 15.11, 15.12, 15.13, 15.14 | — |
| qb4::base1::trap | counterexample | 15.2 | pass | full | 15.12, 15.13, 15.14 | — |
| qb4::base1::tf | trueFalse | 15.2 | pass | full | 15.12, 15.13, 15.14 | — |
| qb4::base1::sc | singleChoice | 15.2 | pass | full | 15.10, 15.11, 15.12, 15.14 | — |
| qb4::base1::mc | multiChoice | 15.2 | pass | full | 15.12, 15.13, 15.14 | — |
| c104::qb4::base2 | qa | 15.2 | pass | full | 15.12, 15.13, 15.14, 15.15, 15.16 | — |
| qb4::base2::trap | counterexample | 15.2 | pass | full | 15.12, 15.14, 15.15, 15.16 | — |
| qb4::base2::tf | trueFalse | 15.2 | pass | full | 15.12, 15.14, 15.15, 15.16 | — |
| qb4::base2::sc | singleChoice | 15.2 | pass | full | 15.12, 15.14, 15.15, 15.16 | — |
| qb4::base2::mc | multiChoice | 15.2 | pass | full | 15.12, 15.14, 15.15, 15.16 | — |
| c104::qb5::base1 | qa | 15.2 | pass | full | 15.14, 15.16 | — |
| qb5::base1::trap | counterexample | 15.2 | pass | full | 15.14, 15.16 | — |
| qb5::base1::tf | trueFalse | 15.2 | pass | full | 15.14 | — |
| qb5::base1::sc | singleChoice | 15.2 | pass | full | 15.14, 15.16 | — |
| qb5::base1::mc | multiChoice | 15.2 | pass | full | 15.14, 15.16 | — |
| c104::qb5::base2 | qa | 15.2 | pass | full | 15.6, 15.7, 15.8, 15.9, 15.10, 15.11, 15.12, 15.13, 15.14, 15.15, 15.16 | — |
| qb5::base2::trap | counterexample | 15.2 | pass | not_applicable | — | — |
| qb5::base2::tf | trueFalse | 15.2 | pass | not_applicable | — | — |
| qb5::base2::sc | singleChoice | 15.2 | pass | full | 15.6, 15.7 | — |
| qb5::base2::mc | multiChoice | 15.2 | pass | not_applicable | — | — |
| c105::qb1::base | qa | 15.3 | pass_with_gaps | partial | 15.17, 15.18, 15.19 | unverified_math |
| c105::qb1::trap | counterexample | 15.3 | pass_with_gaps | partial | 15.20, 15.21 | unverified_math |
| c105::qb1::tf | trueFalse | 15.3 | pass_with_gaps | partial | 15.17, 15.18, 15.19, 15.22 | unverified_math |
| c105::qb1::sc | singleChoice | 15.3 | pass_with_gaps | partial | 15.17, 15.18, 15.19, 15.22 | unverified_math |
| c105::qb1::mc | multiChoice | 15.3 | pass_with_gaps | partial | 15.17, 15.18, 15.19, 15.22 | unverified_math |
| c105::qb2::base1 | qa | 15.3 | pass_with_gaps | partial | 15.17, 15.18, 15.19, 15.22 | unverified_math |
| qb2::base1::trap | counterexample | 15.3 | pass_with_gaps | partial | 15.17, 15.18, 15.19, 15.22 | unverified_math |
| qb2::base1::tf | trueFalse | 15.3 | needs_lean_formalization | none | — | unverified_math |
| qb2::base1::sc | singleChoice | 15.3 | pass_with_gaps | partial | 15.17, 15.18, 15.19, 15.22 | unverified_math |
| qb2::base1::mc | multiChoice | 15.3 | pass_with_gaps | partial | 15.17, 15.18, 15.19, 15.22 | — |
| c105::qb2::base2 | qa | 15.3 | pass_with_gaps | partial | 15.22, 15.23 | unverified_math |
| qb2::base2::trap | counterexample | 15.3 | pass_with_gaps | partial | 15.22, 15.23, 15.26, 15.27, 15.28, 15.29 | — |
| qb2::base2::tf | trueFalse | 15.3 | pass | full | 15.22, 15.23 | — |
| qb2::base2::sc | singleChoice | 15.3 | pass | full | 15.22 | — |
| qb2::base2::mc | multiChoice | 15.3 | pass_with_gaps | partial | 15.22, 15.23 | — |
| c105::qb3::base1 | qa | 15.3 | pass_with_gaps | partial | 15.22, 15.23, 15.26, 15.27, 15.28, 15.29 | unverified_math, overclaim_derivation |
| qb3::base1::trap | counterexample | 15.3 | pass_with_gaps | partial | 15.23, 15.26, 15.27, 15.28, 15.29 | — |
| qb3::base1::tf | trueFalse | 15.3 | pass_with_gaps | partial | 15.23, 15.26, 15.27, 15.28, 15.29 | unverified_math |
| qb3::base1::sc | singleChoice | 15.3 | pass_with_gaps | partial | 15.23, 15.26, 15.27, 15.28, 15.29 | unverified_math |
| qb3::base1::mc | multiChoice | 15.3 | pass_with_gaps | partial | 15.23, 15.26, 15.27, 15.28, 15.29 | unverified_math |
| c105::qb3::base2 | qa | 15.3 | pass_with_gaps | partial | 15.23, 15.26, 15.27, 15.28, 15.29 | unverified_math |
| qb3::base2::trap | counterexample | 15.3 | pass | full | 15.23, 15.26, 15.27, 15.28, 15.29 | — |
| qb3::base2::tf | trueFalse | 15.3 | pass_with_gaps | partial | 15.23, 15.26, 15.27, 15.28, 15.29 | unverified_math |
| qb3::base2::sc | singleChoice | 15.3 | pass | not_applicable | — | — |
| qb3::base2::mc | multiChoice | 15.3 | pass_with_gaps | partial | 15.22, 15.23, 15.26, 15.27, 15.28, 15.29 | — |
| c106::qb1::base1 | qa | 15.4 | pass | full | 15.47, 15.38 | — |
| qb1::base1::trap | counterexample | 15.4 | pass | full | 15.47, 15.38 | — |
| qb1::base1::tf | trueFalse | 15.4 | pass | full | 15.47, 15.30b | — |
| qb1::base1::sc | singleChoice | 15.4 | pass | full | 15.47, 15.30b | — |
| qb1::base1::mc | multiChoice | 15.4 | pass | full | 15.47, 15.30b | — |
| c106::qb1::base2 | qa | 15.4 | pass | full | 15.30a, 15.30b, 15.30c, 15.43, 15.44, 15.45 | — |
| qb1::base2::trap | counterexample | 15.4 | pass | full | 15.30b, 15.43, 15.45 | — |
| qb1::base2::tf | trueFalse | 15.4 | pass | full | 15.30a, 15.30b, 15.30c, 15.43, 15.45 | — |
| qb1::base2::sc | singleChoice | 15.4 | pass | not_applicable | — | — |
| qb1::base2::mc | multiChoice | 15.4 | pass | full | 15.30a, 15.30b, 15.30c, 15.43, 15.44, 15.45 | — |
| c106::qb2::base1 | qa | 15.4 | pass | full | 15.30b, 15.47 | — |
| qb2::base1::trap | counterexample | 15.4 | pass | full | 15.47, 15.30b | — |
| qb2::base1::tf | trueFalse | 15.4 | pass | full | 15.30b, 15.47 | — |
| qb2::base1::sc | singleChoice | 15.4 | pass | full | 15.47, 15.30b | — |
| qb2::base1::mc | multiChoice | 15.4 | pass | full | 15.47, 15.30b, 15.30c | — |
| c106::qb2::base2 | qa | 15.4 | pass | full | 15.47, 15.30b | — |
| qb2::base2::trap | counterexample | 15.4 | pass | not_applicable | — | — |
| qb2::base2::tf | trueFalse | 15.4 | pass | not_applicable | — | — |
| qb2::base2::sc | singleChoice | 15.4 | pass | full | 15.47 | — |
| qb2::base2::mc | multiChoice | 15.4 | pass | not_applicable | — | — |
| c106::qb2::base3 | qa | 15.4 | pass | not_applicable | — | — |
| qb2::base3::trap | counterexample | 15.4 | pass | not_applicable | — | — |
| qb2::base3::tf | trueFalse | 15.4 | pass | not_applicable | — | — |
| qb2::base3::sc | singleChoice | 15.4 | pass | not_applicable | — | — |
| qb2::base3::mc | multiChoice | 15.4 | pass | not_applicable | — | — |
| c106::qb3::base1 | qa | 15.4 | pass | full | 15.30a, 15.30b, 15.30c | — |
| qb3::base1::trap | counterexample | 15.4 | pass | full | 15.30a, 15.30b, 15.30c, 15.31, 15.32, 15.33 | — |
| qb3::base1::tf | trueFalse | 15.4 | pass | full | 15.30a, 15.30b, 15.30c | — |
| qb3::base1::sc | singleChoice | 15.4 | pass | full | 15.30b, 15.32 | — |
| qb3::base1::mc | multiChoice | 15.4 | pass | full | 15.30a, 15.30b, 15.30c | — |
| c106::qb3::base2 | qa | 15.4 | pass | full | 15.30a, 15.30b, 15.30c, 15.31, 15.32, 15.33 | — |
| qb3::base2::trap | counterexample | 15.4 | pass | full | 15.32, 15.33, 15.31 | — |
| qb3::base2::tf | trueFalse | 15.4 | pass | full | 15.31, 15.32, 15.33 | — |
| qb3::base2::sc | singleChoice | 15.4 | pass | full | 15.31, 15.32, 15.33 | — |
| qb3::base2::mc | multiChoice | 15.4 | pass | full | 15.31, 15.32, 15.33 | — |
| c106::qb4::base1 | qa | 15.4 | pass | full | 15.31, 15.32, 15.33, 15.34, 15.35, 15.36, 15.37 | — |
| qb4::base1::trap | counterexample | 15.4 | pass | full | 15.35, 15.37 | missing_premise |
| qb4::base1::tf | trueFalse | 15.4 | pass | full | 15.36, 15.37 | — |
| qb4::base1::sc | singleChoice | 15.4 | pass | full | 15.37 | — |
| qb4::base1::mc | multiChoice | 15.4 | pass | full | 15.34, 15.35, 15.36, 15.37 | — |
| c106::qb4::base2 | qa | 15.4 | pass | full | 15.34, 15.35, 15.36, 15.37, 15.38 | — |
| qb4::base2::trap | counterexample | 15.4 | pass | full | 15.34, 15.35, 15.36, 15.37 | — |
| qb4::base2::tf | trueFalse | 15.4 | pass | full | 15.34, 15.35, 15.36, 15.37, 15.38 | — |
| qb4::base2::sc | singleChoice | 15.4 | pass | full | 15.37, 15.34, 15.35, 15.36 | — |
| qb4::base2::mc | multiChoice | 15.4 | pass | full | 15.34, 15.35, 15.36, 15.37, 15.38 | — |
| c106::qb5::base | qa | 15.4 | pass | full | 15.34, 15.35, 15.36, 15.37, 15.38 | — |
| c106::qb5::trap | counterexample | 15.4 | pass | full | 15.37, 15.34, 15.35, 15.36 | — |
| c106::qb5::tf | trueFalse | 15.4 | pass | full | 15.38, 15.36, 15.34, 15.35 | — |
| c106::qb5::sc | singleChoice | 15.4 | pass | full | 15.37, 15.34, 15.35, 15.36, 15.38 | — |
| c106::qb5::mc | multiChoice | 15.4 | pass | full | 15.34, 15.35, 15.36, 15.37, 15.38 | — |
| c106::qb6::base | qa | 15.4 | pass | full | 15.30b, 15.39, 15.40, 15.41, 15.42 | — |
| c106::qb6::trap | counterexample | 15.4 | pass | full | 15.39, 15.40, 15.42 | — |
| c106::qb6::tf | trueFalse | 15.4 | pass | full | 15.41 | — |
| c106::qb6::sc | singleChoice | 15.4 | pass | full | 15.39, 15.40, 15.42 | — |
| c106::qb6::mc | multiChoice | 15.4 | pass | full | 15.41, 15.39, 15.40, 15.42 | — |
| c106::qb7::base1 | qa | 15.4 | pass | full | 15.43, 15.44, 15.45, 15.42, 15.11 | — |
| qb7::base1::trap | counterexample | 15.4 | pass | full | 15.44, 15.45, 15.42, 15.43 | — |
| qb7::base1::tf | trueFalse | 15.4 | pass | full | 15.43, 15.44, 15.45, 15.42, 15.41 | — |
| qb7::base1::sc | singleChoice | 15.4 | pass | full | 15.44, 15.45, 15.43, 15.11 | — |
| qb7::base1::mc | multiChoice | 15.4 | pass | full | 15.44, 15.45, 15.42, 15.43 | — |
| c106::qb7::base2 | qa | 15.4 | pass | full | 15.42, 15.44, 15.45, 15.46, 15.43 | — |
| qb7::base2::trap | counterexample | 15.4 | pass | full | 15.46, 15.41, 15.44, 15.45 | — |
| qb7::base2::tf | trueFalse | 15.4 | pass | full | 15.42, 15.43, 15.44, 15.45, 15.46 | — |
| qb7::base2::sc | singleChoice | 15.4 | pass | full | 15.44, 15.45, 15.46, 15.48 | — |
| qb7::base2::mc | multiChoice | 15.4 | pass | full | 15.42, 15.44, 15.45, 15.46, 15.48 | — |
| c106::qb8::base1 | qa | 15.4 | pass | full | 15.42, 15.44, 15.45, 15.46, 15.43 | — |
| qb8::base1::trap | counterexample | 15.4 | pass | full | 15.44, 15.45, 15.46, 15.42, 15.48 | — |
| qb8::base1::tf | trueFalse | 15.4 | pass | full | 15.44, 15.45, 15.46, 15.42 | — |
| qb8::base1::sc | singleChoice | 15.4 | pass | full | 15.42, 15.44, 15.45, 15.46, 15.48 | — |
| qb8::base1::mc | multiChoice | 15.4 | pass | full | 15.44, 15.45, 15.46, 15.42, 15.43 | — |
| c106::qb8::base2 | qa | 15.4 | pass | full | 15.46, 15.47, 15.48 | — |
| qb8::base2::trap | counterexample | 15.4 | pass | full | 15.46, 15.48, 15.47 | — |
| qb8::base2::tf | trueFalse | 15.4 | pass | full | 15.47, 15.48, 15.46 | — |
| qb8::base2::sc | singleChoice | 15.4 | pass | full | 15.47, 15.48, 15.46 | — |
| qb8::base2::mc | multiChoice | 15.4 | pass | full | 15.46, 15.47, 15.48 | — |
| c106::qb9::base1 | qa | 15.4 | pass | not_applicable | — | — |
| qb9::base1::trap | counterexample | 15.4 | pass | not_applicable | — | — |
| qb9::base1::tf | trueFalse | 15.4 | pass | not_applicable | — | — |
| qb9::base1::sc | singleChoice | 15.4 | pass | not_applicable | — | — |
| qb9::base1::mc | multiChoice | 15.4 | pass | not_applicable | — | — |
| c106::qb9::base2 | qa | 15.4 | pass | full | 15.30b, 15.43, 15.44, 15.45, 15.47 | — |
| qb9::base2::trap | counterexample | 15.4 | pass | full | 15.43, 15.44, 15.45 | — |
| qb9::base2::tf | trueFalse | 15.4 | pass | full | 15.30b, 15.47 | — |
| qb9::base2::sc | singleChoice | 15.4 | pass | full | 15.43, 15.44, 15.45 | — |
| qb9::base2::mc | multiChoice | 15.4 | pass | full | 15.30a, 15.30b, 15.30c, 15.43, 15.44, 15.45, 15.47 | — |
| c107::qb1::base1 | qa | 15.6 | needs_lean_formalization | none | — | unverified_math |
| qb1::base1::trap | counterexample | 15.6 | pass | not_applicable | — | — |
| qb1::base1::tf | trueFalse | 15.6 | needs_lean_formalization | none | — | unverified_math |
| qb1::base1::sc | singleChoice | 15.6 | pass | not_applicable | — | — |
| qb1::base1::mc | multiChoice | 15.6 | needs_lean_formalization | none | — | unverified_math |
| c107::qb1::base2 | qa | 15.6 | pass_with_gaps | partial | 15.50, 15.52 | — |
| qb1::base2::trap | counterexample | 15.6 | pass | full | 15.52 | — |
| qb1::base2::tf | trueFalse | 15.6 | pass_with_gaps | partial | 15.50, 15.52 | unverified_math |
| qb1::base2::sc | singleChoice | 15.6 | pass_with_gaps | partial | 15.50, 15.52 | — |
| qb1::base2::mc | multiChoice | 15.6 | pass_with_gaps | partial | 15.50, 15.52 | unverified_math |
| c107::qb2::base1 | qa | 15.6 | pass | full | 15.53, 15.54 | — |
| qb2::base1::trap | counterexample | 15.6 | pass | full | 15.54, 15.55 | — |
| qb2::base1::tf | trueFalse | 15.6 | pass | full | 15.53, 15.54 | — |
| qb2::base1::sc | singleChoice | 15.6 | pass | full | 15.53 | — |
| qb2::base1::mc | multiChoice | 15.6 | pass | full | 15.54, 15.53, 15.55 | — |
| c107::qb2::base2 | qa | 15.6 | pass | full | 15.53, 15.54, 15.55, 15.56, 15.57 | — |
| qb2::base2::trap | counterexample | 15.6 | pass | full | 15.56, 15.53, 15.57 | — |
| qb2::base2::tf | trueFalse | 15.6 | pass | full | 15.56, 15.53, 15.57 | — |
| qb2::base2::sc | singleChoice | 15.6 | pass | full | 15.57, 15.56 | — |
| qb2::base2::mc | multiChoice | 15.6 | pass | full | 15.53, 15.57 | — |
| c107::qb2::base3 | qa | 15.6 | pass | full | 15.58, 15.57 | — |
| qb2::base3::trap | counterexample | 15.6 | pass | full | 15.58, 15.57 | — |
| qb2::base3::tf | trueFalse | 15.6 | pass | full | 15.58, 15.57 | — |
| qb2::base3::sc | singleChoice | 15.6 | pass | full | 15.58, 15.57 | — |
| qb2::base3::mc | multiChoice | 15.6 | pass | full | 15.58, 15.57 | — |
| c107::qb3::base1 | qa | 15.6 | pass | full | 15.59, 15.60 | — |
| qb3::base1::trap | counterexample | 15.6 | pass | full | 15.59, 15.60 | — |
| qb3::base1::tf | trueFalse | 15.6 | pass | full | 15.59, 15.60 | — |
| qb3::base1::sc | singleChoice | 15.6 | pass | full | 15.60, 15.59 | — |
| qb3::base1::mc | multiChoice | 15.6 | pass | full | 15.59, 15.60, 15.57 | — |
| c107::qb3::base2 | qa | 15.6 | pass | full | 15.59, 15.60, 15.55 | — |
| qb3::base2::trap | counterexample | 15.6 | pass | full | 15.60, 15.59, 15.55 | — |
| qb3::base2::tf | trueFalse | 15.6 | pass | full | 15.60, 15.59 | — |
| qb3::base2::sc | singleChoice | 15.6 | pass | full | 15.60, 15.55, 15.59 | — |
| qb3::base2::mc | multiChoice | 15.6 | pass | full | 15.60, 15.55 | — |
| c107::qb4::base1 | qa | 15.6 | pass | full | 15.61, 15.62, 15.63, 15.64 | — |
| qb4::base1::trap | counterexample | 15.6 | pass | full | 15.64 | — |
| qb4::base1::tf | trueFalse | 15.6 | pass | full | 15.64, 15.63, 15.62 | — |
| qb4::base1::sc | singleChoice | 15.6 | pass | full | 15.64, 15.61, 15.62 | — |
| qb4::base1::mc | multiChoice | 15.6 | pass | full | 15.61, 15.62, 15.63, 15.64 | — |
| c107::qb4::base2 | qa | 15.6 | pass | not_applicable | — | — |
| qb4::base2::trap | counterexample | 15.6 | pass | full | 15.50, 15.62, 15.63, 15.64, 15.67 | — |
| qb4::base2::tf | trueFalse | 15.6 | pass | not_applicable | — | — |
| qb4::base2::sc | singleChoice | 15.6 | pass | not_applicable | — | — |
| qb4::base2::mc | multiChoice | 15.6 | pass | not_applicable | — | — |
| c107::qb5::base1 | qa | 15.6 | pass | full | 15.61, 15.62, 15.63, 15.64, 15.67 | — |
| qb5::base1::trap | counterexample | 15.6 | pass | full | 15.64 | — |
| qb5::base1::tf | trueFalse | 15.6 | pass | full | 15.64 | — |
| qb5::base1::sc | singleChoice | 15.6 | pass | full | 15.64, 15.50 | — |
| qb5::base1::mc | multiChoice | 15.6 | pass | full | 15.64, 15.50, 15.62 | — |
| c107::qb5::base2 | qa | 15.6 | pass | full | 15.65, 15.66 | — |
| qb5::base2::trap | counterexample | 15.6 | pass | full | 15.66, 15.67, 15.68 | — |
| qb5::base2::tf | trueFalse | 15.6 | pass | full | 15.66, 15.68, 15.69 | — |
| qb5::base2::sc | singleChoice | 15.6 | pass | full | 15.65 | — |
| qb5::base2::mc | multiChoice | 15.6 | pass | full | 15.65 | — |
| c107::qb6::base | qa | 15.6 | pass | full | 15.66, 15.67, 15.68, 15.69 | — |
| c107::qb6::trap | counterexample | 15.6 | pass | full | 15.66, 15.67, 15.68 | — |
| c107::qb6::tf | trueFalse | 15.6 | pass | full | 15.67 | — |
| c107::qb6::sc | singleChoice | 15.6 | pass | full | 15.67, 15.68 | — |
| c107::qb6::mc | multiChoice | 15.6 | pass | full | 15.66, 15.67, 15.68, 15.69 | — |
| c108::qb1::base | qa | 15.7 | pass | full | 15.70, 15.71 | — |
| c108::qb1::trap | counterexample | 15.7 | pass | full | 15.75, 15.78, 15.79 | — |
| c108::qb1::tf | trueFalse | 15.7 | pass | full | 15.70, 15.71 | — |
| c108::qb1::sc | singleChoice | 15.7 | pass | full | 15.75, 15.78, 15.80, 15.83, 15.84 | — |
| c108::qb1::mc | multiChoice | 15.7 | pass | full | 15.70, 15.71 | — |
| c108::qb2::base | qa | 15.7 | pass | full | 15.70, 15.71, 15.72, 15.73 | — |
| c108::qb2::trap | counterexample | 15.7 | pass | full | 15.72, 15.73 | — |
| c108::qb2::tf | trueFalse | 15.7 | pass | full | 15.70, 15.71, 15.72, 15.73 | — |
| c108::qb2::sc | singleChoice | 15.7 | pass | full | 15.72, 15.73 | — |
| c108::qb2::mc | multiChoice | 15.7 | pass | full | 15.72, 15.73 | — |
| c108::qb3::base | qa | 15.7 | pass | full | 15.70, 15.71, 15.72, 15.73 | — |
| c108::qb3::trap | counterexample | 15.7 | pass | full | 15.70, 15.71, 15.72, 15.73 | — |
| c108::qb3::tf | trueFalse | 15.7 | pass | full | 15.70, 15.71, 15.72, 15.73 | — |
| c108::qb3::sc | singleChoice | 15.7 | pass | full | 15.72, 15.73 | — |
| c108::qb3::mc | multiChoice | 15.7 | pass | full | 15.72, 15.73 | — |
| c108::qb4::base1 | qa | 15.7 | pass | full | 15.75 | — |
| qb4::base1::trap | counterexample | 15.7 | pass | full | 15.75 | — |
| qb4::base1::tf | trueFalse | 15.7 | pass | full | 15.75 | — |
| qb4::base1::sc | singleChoice | 15.7 | pass | full | 15.75 | — |
| qb4::base1::mc | multiChoice | 15.7 | pass | full | 15.75, 15.76, 15.78, 15.80, 15.83, 15.84 | — |
| c108::qb4::base2 | qa | 15.7 | pass | full | 15.73, 15.76, 15.77, 15.78, 15.79 | — |
| qb4::base2::trap | counterexample | 15.7 | pass | full | 15.72, 15.73, 15.76 | — |
| qb4::base2::tf | trueFalse | 15.7 | pass | full | 15.73, 15.76 | — |
| qb4::base2::sc | singleChoice | 15.7 | pass | full | 15.72, 15.73, 15.76, 15.77, 15.78, 15.79 | — |
| qb4::base2::mc | multiChoice | 15.7 | pass | full | 15.75, 15.76, 15.72, 15.73, 15.78, 15.79, 15.80 | — |
| c108::qb5::base1 | qa | 15.7 | pass | full | 15.77, 15.78, 15.80 | — |
| qb5::base1::trap | counterexample | 15.7 | pass | full | 15.77, 15.78, 15.79, 15.80 | — |
| qb5::base1::tf | trueFalse | 15.7 | pass | full | 15.77, 15.78, 15.79, 15.80 | — |
| qb5::base1::sc | singleChoice | 15.7 | pass | full | 15.78, 15.77 | — |
| qb5::base1::mc | multiChoice | 15.7 | pass | full | 15.78, 15.79, 15.80, 15.83, 15.84 | — |
| c108::qb5::base2 | qa | 15.7 | pass | full | 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| qb5::base2::trap | counterexample | 15.7 | pass | full | 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| qb5::base2::tf | trueFalse | 15.7 | pass | full | 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| qb5::base2::sc | singleChoice | 15.7 | pass | full | 15.80, 15.81, 15.82 | — |
| qb5::base2::mc | multiChoice | 15.7 | pass | full | 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| c108::qb6::base | qa | 15.7 | pass | full | 15.78, 15.79, 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| c108::qb6::trap | counterexample | 15.7 | pass | full | 15.78, 15.79, 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| c108::qb6::tf | trueFalse | 15.7 | pass | full | 15.83, 15.84 | — |
| c108::qb6::sc | singleChoice | 15.7 | pass | full | 15.78, 15.79, 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| c108::qb6::mc | multiChoice | 15.7 | pass | full | 15.78, 15.79, 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| c108::qb7::base1 | qa | 15.7 | pass | full | 15.75, 15.79, 15.80, 15.83, 15.84 | — |
| qb7::base1::trap | counterexample | 15.7 | pass | full | 15.79, 15.84 | — |
| qb7::base1::tf | trueFalse | 15.7 | pass | full | 15.79, 15.84 | — |
| qb7::base1::sc | singleChoice | 15.7 | pass | full | 15.79, 15.80, 15.84 | — |
| qb7::base1::mc | multiChoice | 15.7 | pass | full | 15.79, 15.84 | — |
| c108::qb7::base2 | qa | 15.7 | pass | full | 15.79, 15.80, 15.83, 15.84 | — |
| qb7::base2::trap | counterexample | 15.7 | pass | full | 15.79, 15.84 | — |
| qb7::base2::tf | trueFalse | 15.7 | pass | full | 15.79, 15.84 | — |
| qb7::base2::sc | singleChoice | 15.7 | pass | full | 15.79 | — |
| qb7::base2::mc | multiChoice | 15.7 | pass | full | 15.79, 15.84 | — |
| c108::qb8::base1 | qa | 15.7 | pass | full | 15.77 | — |
| qb8::base1::trap | counterexample | 15.7 | pass | full | 15.77 | — |
| qb8::base1::tf | trueFalse | 15.7 | pass | full | 15.77 | — |
| qb8::base1::sc | singleChoice | 15.7 | pass | full | 15.77 | — |
| qb8::base1::mc | multiChoice | 15.7 | pass | full | 15.77 | — |
| c108::qb8::base2 | qa | 15.7 | pass | full | 15.70, 15.71, 15.72, 15.73, 15.77, 15.78, 15.79, 15.80, 15.83, 15.84 | — |
| qb8::base2::trap | counterexample | 15.7 | pass | full | 15.75, 15.76, 15.77, 15.78, 15.80, 15.83, 15.84 | — |
| qb8::base2::tf | trueFalse | 15.7 | pass | full | 15.70, 15.71, 15.72, 15.73, 15.77, 15.78, 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| qb8::base2::sc | singleChoice | 15.7 | pass | not_applicable | — | — |
| qb8::base2::mc | multiChoice | 15.7 | pass | not_applicable | — | — |

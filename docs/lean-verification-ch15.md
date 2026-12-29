# Lean math verification — ch15-lean-gate-v1

Generated: 2026-12-29T22:43:06.119Z · model: `deepseek-v4.1-flash` · snapshot: `ce78a5124a56` · prompt: `39ad91db129dea68`

Scope: **305 items** of 15. · gateOk: **true** · gateStatus: **pass_with_coverage_gaps** · coverageComplete: **false**

| status | count |
|---|---:|
| pass | 276 |
| pass_with_gaps | 25 |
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
| 15.6 | 52 | 5 | 0 | 3 | 0 |
| 15.7 | 60 | 0 | 0 | 0 | 0 |

## Gate findings

### c105::qb1::base — pass_with_gaps (qa, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19
- used unverified equations: 15.20, 15.21
- **material/unverified_math**: The item's substantive answer (ΔPE = (1/4)g'H²R, ΔKE = (1/12)g'H²R, ratio 1/3) rests entirely on equations 15.20 and 15.21, which are present in textbook-lean only as extracted, non-kernel-verified equations. The verified records 15.17–15.19 are definitional predicates that do not evaluate the integrals or establish the 1/4 and 1/12 coefficients. → fix: Kernel-verify equations 15.20 and 15.21 (the evaluated ΔPE and ΔKE for the adjusted state) in textbook-lean, or downgrade the item so it only asks for the definitions 15.17–15.19.
- suggested fix: Add kernel-verified Lean theorems for 15.20 and 15.21 (evaluated ΔPE and ΔKE for the geostrophically adjusted state), or restrict the question to the verified energy definitions 15.17–15.19.
- audit reason: The item correctly reproduces the verified definitional expressions 15.17, 15.18 and 15.19, and all physical preconditions (ρ0>0, g'>0, H>0, f≠0, f>0) are stated publicly. However, the actual answer — ΔPE = (1/4)g'H²R, ΔKE = (1/12)g'H²R and the 1/3 conversion fraction — depends on equations 15.20 and 15.21, which are only extracted (unverified) in textbook-lean; the verified records are definitional and do not evaluate the integrals. No contradiction was found, but the decisive math lacks kernel verification, so the item cannot pass as written.

### c105::qb1::trap — pass_with_gaps (counterexample, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19, 15.22
- used unverified equations: 15.20, 15.21
- **minor/unverified_math**: The decisive numerical values ΔPE = (1/4)g'H²R and ΔKE = (1/12)g'H²R are taken from equations 15.20 and 15.21, which appear only in lean_unverified_equations (formalization_status: extracted), not in the kernel-verified list. The verified equations 15.17–15.19 and 15.22 are definitional records only and do not evaluate the integrals. → fix: Formalize and kernel-verify equations 15.20 and 15.21 (the evaluated ΔPE and ΔKE for the two-layer adjustment problem) so the ratio claim rests on verified ground truth.
- suggested fix: Kernel-verify equations 15.20 and 15.21 (ΔPE = (1/4)g'H²R and ΔKE = (1/12)g'H²R) in textbook-lean; once verified, the item can pass as written.
- audit reason: The item's arithmetic and correction are internally consistent: with ΔPE = (1/4)g'H²R and ΔKE = (1/12)g'H²R, the ratio is 1/3, so the claim that two-thirds is converted to kinetic energy is indeed false. The verified equations 15.17–15.19 and 15.22 match the item's energy definitions, and the public stem states the required preconditions (ρ0>0, g'>0, f≠0, H>0, initial rest, final u=0, R=sqrt(g'H)/|f|). However, the decisive numerical values ΔPE and ΔKE come from equations 15.20 and 15.21, which are only in lean_unverified_equations (extracted, not kernel-verified); the verified records are definitional and do not evaluate the integrals. No contradiction with Lean was found, but the item's key numerical claim lacks kernel-verified coverage, so the verdict is needs_lean_formalization rather than pass.

### c105::qb1::tf — pass_with_gaps (trueFalse, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19, 15.22
- used unverified equations: 15.20, 15.21
- **material/unverified_math**: The item's central quantitative claims ΔPE = (1/4)g'H²R and ΔKE = (1/12)g'H²R rely on equations 15.20 and 15.21, which are present in textbook-lean only as extracted (unverified) equations. The verified equations 15.17–15.19 and 15.22 are definitional records of the energy integrals and do not evaluate them or establish the 1/4 and 1/12 coefficients. → fix: Kernel-verify equations 15.20 and 15.21 (the evaluated ΔPE and ΔKE for the geostrophic adjustment problem) before using this item, or restrict the item to the verified definitional energy expressions.
- **minor/unsupported_claim**: The rationale's statement that the remaining two-thirds is 'associated with transient motions and radiated internal waves' is a qualitative physical interpretation not supported by any verified Lean record. → fix: Soften the rationale to note that the remaining energy is not in the final kinetic energy, without asserting a specific unverified mechanism, or cite a verified source for the radiation claim.
- suggested fix: Kernel-verify equations 15.20 and 15.21 (evaluated ΔPE and ΔKE) in textbook-lean, then re-run the gate; alternatively, rephrase the item to ask only about the verified energy definitions and the ratio arithmetic conditional on the stated coefficients.
- audit reason: The item's energy definitions are consistent with verified equations 15.17–15.19 and 15.22, and the public statement includes the required preconditions (ρ0>0, g'>0, f≠0, H>0, initial rest, final u=0, R=sqrt(g'H)/|f|). However, the decisive quantitative claims ΔPE=(1/4)g'H²R and ΔKE=(1/12)g'H²R come from equations 15.20 and 15.21, which are only extracted/unverified in textbook-lean; the verified records are definitional and do not evaluate the integrals. The ratio 1/3 arithmetic is correct given those coefficients, and no contradiction with verified Lean was found, but the item relies on unverified math with no verified derivation of the key coefficients.

### c105::qb1::sc — pass_with_gaps (singleChoice, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19, 15.22
- used unverified equations: 15.20, 15.21
- **material/unverified_math**: The keyed ratio 1/3 depends on the evaluated energy differences ΔPE = (1/4)g′H²R and ΔKE = (1/12)g′H²R, which appear only in unverified equations 15.20 and 15.21. The verified Lean records for 15.17–15.19 and 15.22 are definitional only and do not establish these coefficients or the ratio. → fix: Formalize and kernel-verify equations 15.20 and 15.21 (or the ratio ΔKE/ΔPE = 1/3) in textbook-lean before using this item as a verified-math gate pass.
- suggested fix: Add kernel-verified Lean theorems for 15.20 and 15.21 (or directly for ΔKE/ΔPE = 1/3) to the section records, then re-run the gate.
- audit reason: The item's energy-budget expressions match the verified definitional records 15.17, 15.18, 15.19, and 15.22, and the public stem states the needed physical preconditions (ρ0>0, g′>0, f≠0, H>0, initial rest, final u=0, R=sqrt(g′H)/|f|). However, the decisive numerical claim—ΔPE=(1/4)g′H²R, ΔKE=(1/12)g′H²R, and hence ΔKE/ΔPE=1/3—rests on equations 15.20 and 15.21, which are present only as unverified extracted equations. The verified Lean records are definitional and do not evaluate the integrals or prove the 1/3 ratio. No contradiction was found, but the item's key is not supported by kernel-verified math, so the verdict is needs_lean_formalization.

### c105::qb1::mc — pass_with_gaps (multiChoice, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19, 15.22
- used unverified equations: 15.20, 15.21
- **material/unverified_math**: The keyed options A and C and the rationale depend on equations 15.20 and 15.21 (ΔPE = (1/4)g'H²R and ΔKE = (1/12)g'H²R), which are only extracted/unverified in textbook-lean. The verified records define PE_i, KE_f, PE_f, and E but do not evaluate the energy differences or the 1/3 ratio. → fix: Kernel-verify equations 15.20 and 15.21 (or a theorem deriving ΔPE, ΔKE, and their ratio) before using this item as a Lean-gated math item.
- suggested fix: Add kernel-verified Lean theorems for 15.20 and 15.21 (and ideally the ratio ΔKE/ΔPE = 1/3), or revise the item to rely only on the verified definitions and avoid asserting the unverified numerical energy budget.
- audit reason: The item's energy-budget expressions are consistent with the verified definitions 15.17, 15.18, 15.19, and 15.22, and the public stem states the needed physical preconditions. However, the keyed claims A and C and the rationale rely on the numerical results 15.20 and 15.21, which are only unverified extracted equations; no verified Lean theorem establishes ΔPE, ΔKE, or the 1/3 ratio. Option D is a qualitative interpretive claim also not supported by verified Lean. Thus the item has a coverage gap rather than a contradiction, and it cannot pass the Lean gate as written.

### c105::qb2::base1 — pass_with_gaps (qa, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19, 15.22
- used unverified equations: 15.20, 15.21
- **minor/unverified_math**: The item's quantitative claim that the kinetic-to-potential energy ratio typically lies between 1/4 and 1/2 is not supported by any kernel-verified Lean equation; the relevant energy-budget equations (15.20, 15.21) are only extracted/unverified. → fix: Either cite the verified energy definitions only and phrase the 1/4–1/2 range as a qualitative textbook remark, or add kernel verification for 15.20/15.21 before relying on the numerical range.
- suggested fix: Optionally soften the 1/4–1/2 range to 'typically of order one-half or less' or add a citation to the unverified energy-budget equations, and note that the wave-radiation argument is a physical explanation rather than a formalized derivation.
- audit reason: The item is a qualitative energetics question whose mathematical content is consistent with the verified definitional energy records 15.17, 15.18, 15.19 and 15.22; the public stem states the required physical preconditions (Boussinesq, ρ0>0, f-plane with f>0, g'>0, H>0, initial rest state). No expression mismatch, missing material precondition, or key contradiction was found. The only gap is that the 1/4–1/2 kinetic-to-potential ratio and the wave-radiation explanation are not kernel-verified (15.20/15.21 are unverified), but this is a minor coverage note rather than a material defect, since the item's core claim (volume conservation fixes the front; energy is radiated away) is qualitative and not contradicted by Lean.

### qb2::base1::trap — pass_with_gaps (counterexample, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19, 15.22
- used unverified equations: 15.20, 15.21
- **minor/unverified_math**: The quantitative ratio claim (ΔKE/ΔPE between 1/4 and 1/2) and the frontal-position/volume-conservation result rely on equations 15.20 and 15.21, which are present in textbook-lean but not kernel-verified. → fix: Formalize 15.20 and 15.21 (or the volume-conservation front condition) in textbook-lean; alternatively, soften the quantitative ratio in the reference answer to a qualitative statement.
- suggested fix: Optionally kernel-verify equations 15.20 and 15.21 (ΔPE = (1/4)g′H²R, ΔKE = (1/12)g′H²R) so the quantitative ratio in the reference answer is grounded; otherwise the item passes as written.
- audit reason: The item is a counterexample/trap question whose key claim (energy conservation fixes the front and all PE becomes KE) is correctly identified as false; the verified definitional records 15.17–15.22 are consistent with the item's use of PE_i, PE_f, KE_f, and total energy, and the public stem states the required physical preconditions (Boussinesq, ρ0>0, f>0, g′>0, H>0). The correction's quantitative ratio (1/4–1/2) and the volume-conservation front result rest on unverified equations 15.20/15.21, which is a coverage gap rather than a contradiction. No material wrong expression, missing precondition, or overclaim was found in the keyed answer.

### qb2::base1::tf — needs_lean_formalization (trueFalse, 15.3) — coverage: none

- used unverified equations: 15.20, 15.21
- **material/unverified_math**: The item's key claim about the ratio of kinetic-energy production to potential-energy release relies on equations 15.20 and 15.21, which are present only as unverified extracted equations, not kernel-verified Lean records. No verified equation supports the stated 1/4–1/2 range. → fix: Formalize and kernel-verify the energy-change formulas (15.20, 15.21) and the resulting ratio bound, or revise the item to rely only on verified statements.
- suggested fix: Add kernel-verified Lean statements for 15.20, 15.21, and the ratio bound (or a theorem establishing the 1/4–1/2 range under the stated model assumptions), then re-run the gate.
- audit reason: The statement is qualitative and its key claim concerns the ratio of kinetic-energy production to potential-energy release, which depends on the energy-change formulas 15.20 and 15.21. Those formulas are only extracted/unverified in the supplied Lean records; the verified equations cover energy definitions and stationarity conditions but not this ratio or its 1/4–1/2 range. No contradiction with verified Lean was found, but the mathematical component lacks kernel-verified support.

### qb2::base1::sc — pass_with_gaps (singleChoice, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19, 15.22
- used unverified equations: 15.20, 15.21
- **minor/unverified_math**: The specific KE/PE ratio range (1/4 to 1/2) and the frontal-position-by-volume-conservation argument rely on equations 15.20 and 15.21, which are present in textbook-lean but not kernel-verified. The item hedges with 'typically', so this is a coverage gap rather than a false statement. → fix: Optionally formalize 15.20 and 15.21 in Lean to close the coverage gap; the item text itself is acceptable as written.
- audit reason: The item is a qualitative single-choice question about geostrophic adjustment energetics. Its stem states all physical preconditions (f>0, f-plane, g'>0, ρ0>0, H>0, initial state h=H for x<0 and h=0 for x>0) matching the verified Lean records 15.17–15.22. The keyed option B is consistent with the verified energy definitions and the section's qualitative conclusions; the numerical KE/PE ratio range relies on unverified equations 15.20–15.21 but is hedged with 'typically' and is numerically consistent (1/3 lies in [1/4, 1/2]). No material wrong expression, missing precondition, or overclaim was found; the only defect is a minor coverage gap.

### qb2::base1::mc — pass_with_gaps (multiChoice, 15.3) — coverage: partial

- used verified equations: 15.17, 15.18, 15.19, 15.22
- used unverified equations: 15.20, 15.21
- audit reason: The item is a qualitative multiple-choice question about geostrophic adjustment energetics. Its keyed options A and C are consistent with the verified energy definitions (15.17–15.22) and the radiation/energy-transport discussion. The rejected options B and D are correctly identified as false: energy conservation does not fix the front, and the KE/PE ratio is not universally 1/3. All public preconditions (ρ0>0, f>0, g′>0, H>0) are stated in the stem, and no verified equation is contradicted.

### c105::qb2::base2 — pass_with_gaps (qa, 15.3) — coverage: partial

- used verified equations: 15.22, 15.23
- used unverified equations: 15.25
- **minor/unverified_math**: The reference answer cites Eq. (15.25) (δF = 0 for arbitrary variations) and the Lagrangian-functional construction, which appear only in lean_unverified_equations; the verified Lean records for 15.26–15.29 are definitional stationarity predicates whose limitations note the variational argument is not formalized. → fix: Either formalize 15.25 (and the Lagrangian functional 15.24) in textbook-lean, or reword the answer to state the variational principle as the textbook's setup without implying it is kernel-verified; the core expressions 15.22 and 15.23 are verified and correct.
- suggested fix: Optionally add a kernel-verified record for Eq. (15.25) (δF = 0) and the Lagrangian functional (15.24) so the variational-setup sentence is fully backed by Lean; otherwise no change needed.
- audit reason: The item's two substantive mathematical expressions, the total energy (15.22) and the PV constraint (15.23), match the kernel-verified Lean raw_latex exactly, and all physical preconditions the formulas depend on (ρ0>0, g'>0, h>0, H>0, f≠0, f-plane, integral over (-∞,a], differentiability of v) are stated in the public stem. The only gap is that the variational setup (15.25) is an extracted, unverified equation, but the item uses verified equations as its core and the unverified claim is a standard textbook statement not contradicted by any verified record. No wrong expression, missing material precondition, or overclaim that contradicts Lean was found.

### qb2::base2::trap — pass_with_gaps (counterexample, 15.3) — coverage: partial

- used verified equations: 15.22, 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25
- audit reason: The item is a counterexample/trap question whose stem states the false premise (unconstrained minimization of E) and whose reference answer correctly identifies the flaw: the block minimizes E under the PV constraint 15.23 via a Lagrangian. All expressions used (15.22, 15.23, 15.26–15.29) match the kernel-verified Lean records exactly, and the public stem states the required physical preconditions (ρ0>0, f≠0, g'>0, h>0, H>0). The Lagrangian definition 15.24 and δF=0 (15.25) are unverified, but the verified stationarity conditions 15.26–15.29 independently support the reference answer's claim, so there is no coverage gap that undermines the key. No material defect found.

### qb2::base2::mc — pass_with_gaps (multiChoice, 15.3) — coverage: partial

- used verified equations: 15.22, 15.23
- used unverified equations: 15.25
- audit reason: Options A and B reproduce the kernel-verified equations 15.22 and 15.23 verbatim, and the public stem states all physical preconditions those records require (ρ0>0 constant, f≠0, g'>0, h>0, H>0, v differentiable). Option C is supported by the verified stationarity conditions 15.26–15.29, which are precisely the Euler–Lagrange equations of a Lagrange-multiplier functional; the explicit δF=0 line (15.25) is only extracted, but this is a coverage note rather than a contradiction. Option D is correctly classified as false since 15.23 is an independent constraint. No wrong expression, missing material precondition, or overclaim was found.

### c105::qb3::base1 — pass_with_gaps (qa, 15.3) — coverage: partial

- used verified equations: 15.22, 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25, 15.31, 15.32, 15.33
- **minor/unverified_math**: The variational functional (15.24), the stationarity requirement (15.25), and the elimination chain (15.31)–(15.33) leading to g'∂h/∂x - fv = 0 are present in textbook-lean only as extracted, unverified equations. → fix: No change required for the item; coverage gap only. Optionally formalize (15.24)/(15.25) and the elimination chain.
- **minor/overclaim_derivation**: The reference answer asserts the stationary point is a minimum because the energy is positive definite; Lean only records the stationarity conditions, not a second-variation/convexity proof. → fix: Soften to 'the stationary point is the minimum-energy state (the energy functional is positive definite for g'>0, h>0)' or leave as standard physics reasoning.
- suggested fix: Optionally add a sentence noting the minimum claim rests on the positive-definiteness of the energy functional for g'>0, h>0, and consider formalizing (15.24)/(15.25) and the elimination chain in textbook-lean.
- audit reason: The item's energy expression, PV constraint, and all four stationarity conditions (15.22, 15.23, 15.26–15.29) match the kernel-verified Lean records exactly, and all physical preconditions (ρ0>0, f≠0, H>0, g'>0, h>0, v differentiable) are stated in the public stem. The only gaps are that the Lagrangian (15.24), the δF=0 requirement (15.25), and the elimination chain (15.31)–(15.33) are unverified extracted equations, and the 'positive definite ⇒ minimum' remark is not formalized; both are minor and do not make the item defective. The conclusion u=0 and geostrophic balance g'∂h/∂x = fv is algebraically correct given the verified conditions.

### qb3::base1::trap — pass_with_gaps (counterexample, 15.3) — coverage: partial

- used verified equations: 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25, 15.31, 15.32, 15.33
- audit reason: The item's stem and reference answer use the verified stationarity conditions (15.26)–(15.29) and the verified potential-vorticity constraint (15.23). The sign in the reference answer, g′∂h/∂x - fv = 0, is supported by eliminating λ from the verified δh and δv conditions and substituting the verified constraint; the item correctly identifies the stated +fv relation as false. All public preconditions needed for the sign and for u=0 (H>0, h>0, f≠0, differentiability of v) are stated, and no material overclaim or key defect is present.

### qb3::base1::tf — pass_with_gaps (trueFalse, 15.3) — coverage: partial

- used verified equations: 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25, 15.31, 15.32, 15.33
- **material/unverified_math**: The keyed conclusion g′∂h/∂x − f v = 0 and the elimination of λ are not kernel-verified; they appear only in unverified equations 15.31–15.33. The verified Lean records establish the stationarity conditions but not the final geostrophic-balance derivation. → fix: Either formalize the elimination step and the resulting equation g′∂h/∂x − f v = 0 in Lean, or weaken the item to assert only the verified stationarity conditions (e.g., h u = 0 and the δh/δv/δλ conditions).
- suggested fix: Add a kernel-verified Lean theorem deriving g′∂h/∂x − f v = 0 from the δh, δv, and δλ stationarity conditions, or revise the true/false statement to assert only the verified stationarity conditions and u = 0.
- audit reason: The item uses verified equations 15.23 and 15.26–15.29, and the expressions for the stationarity conditions and the potential-vorticity constraint match the Lean records. The inference u = 0 from h u = 0 is supported by the stated h > 0. However, the decisive claim that eliminating λ yields g′∂h/∂x − f v = 0 relies on unverified equations 15.31–15.33, and the Lean records do not formalize that derivation. Coverage is therefore incomplete rather than contradictory.

### qb3::base1::sc — pass_with_gaps (singleChoice, 15.3) — coverage: partial

- used verified equations: 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25, 15.31, 15.32, 15.33
- **minor/unverified_math**: The keyed conclusion g' ∂h/∂x - f v = 0 (equation 15.33) and the variational setup (15.24, 15.25) are extracted but not kernel-verified; the elimination of λ is not formalized in Lean. The chain is algebraically consistent with verified 15.23, 15.26, 15.28, 15.29, so no contradiction arises. → fix: Optionally add a kernel-verified Lean theorem deriving g' ∂h/∂x - f v = 0 from 15.26, 15.28, 15.23 with u=0 and h>0.
- suggested fix: No change required; optionally formalize the elimination of λ to kernel-verify equation 15.33.
- audit reason: The item uses verified equations 15.23, 15.26, 15.27, 15.28, 15.29; the stem states the potential-vorticity constraint and all physical preconditions (ρ0>0, f≠0, H>0, g'>0, h>0) needed for the u=0 conclusion from h u=0. The keyed option B (g' ∂h/∂x - f v = 0) matches the extracted equation 15.33 and is consistent with the verified stationarity conditions; option A has the wrong sign, C contradicts u=0, and D is unsupported. The only gap is that the final elimination step (15.33) is not kernel-verified, which is a minor coverage note rather than a defect in the item's math.

### qb3::base1::mc — pass_with_gaps (multiChoice, 15.3) — coverage: partial

- used verified equations: 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25, 15.31, 15.32, 15.33
- audit reason: The item's keyed options A, C, D rest on verified equations 15.23, 15.26–15.29: A follows directly from verified 15.27 with the publicly stated h > 0, and C/D follow from the standard elimination of λ whose endpoint (15.33) is consistent with the verified constraint sign. All public preconditions (ρ0 > 0, f ≠ 0, H > 0, g′ > 0, h > 0, differentiability of v) are stated in the stem, and the rationale correctly classifies B as the wrong-sign distractor. The only caveat is that the intermediate elimination steps 15.31–15.33 are extracted but not kernel-verified; since the verified stationarity conditions and constraint fully determine the sign, this is a coverage note rather than a defect.

### c105::qb3::base2 — pass_with_gaps (qa, 15.3) — coverage: partial

- used verified equations: 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.25, 15.31, 15.32, 15.33
- **minor/unverified_math**: The multilayer extension claim (arbitrary multilayer PV distributions, uniform in one horizontal direction) is not covered by any kernel-verified Lean record; only the two-layer case is formalized. → fix: Either add a Lean formalization of the multilayer extension or note in the item that the extension is a textbook assertion beyond the verified two-layer result.
- suggested fix: Optionally add a note that the multilayer extension is a textbook result beyond the kernel-verified two-layer formalization, or formalize the multilayer case in Lean.
- audit reason: The item's core mathematical content — the two-layer minimum-energy state being steady geostrophic with u=0 and g'∂h/∂x = fv — is supported by verified stationarity conditions 15.26–15.29 and the rearranged PV constraint 15.23, with all public preconditions (f>0, H>0, g'>0, ρ0>0, one-dimensional x-dependence) stated. The multilayer extension claim is a textbook assertion not covered by Lean, but it is a qualitative scope statement rather than a formula or derivation that contradicts the verified records. No material expression error, missing precondition, or key contradiction was found; the only defect is a minor coverage gap on the multilayer extension.

### qb3::base2::trap — pass_with_gaps (counterexample, 15.3) — coverage: partial

- used verified equations: 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25, 15.31, 15.32, 15.33
- **material/unverified_math**: The item's central claim — whether the minimum-energy/geostrophic-state conclusion extends to arbitrary multilayer potential-vorticity distributions — is not covered by any kernel-verified Lean equation. The verified records only formalize the two-layer stationarity conditions (15.23, 15.26–15.29); the multilayer extension is a textbook assertion with no Lean formalization in the supplied records. → fix: Either supply a kernel-verified Lean record for the multilayer extension claim (or the relevant theorem statement), or reframe the item so that its keyed answer rests only on verified two-layer results.
- suggested fix: Add a kernel-verified Lean theorem formalizing the multilayer extension (uniformity in one horizontal direction ⇒ minimum-energy adjusted state is steady geostrophic), or restrict the item's keyed claim to the verified two-layer stationarity results.
- audit reason: The item is a trap/counterexample question about the scope of the minimum-energy conclusion. Its verified Lean support consists only of the two-layer stationarity conditions (15.23, 15.26–15.29), which are consistent with the item's quoted steady geostrophic relation g'∂h/∂x = fv and u = 0. However, the decisive claim — that the conclusion extends to arbitrary multilayer PV distributions when the system is uniform in one horizontal direction — is not kernel-verified in the supplied records; it is a textbook assertion. No contradiction with Lean was found, but the item's keyed answer depends on unverified mathematics, so coverage is missing.

### qb3::base2::tf — pass_with_gaps (trueFalse, 15.3) — coverage: partial

- used verified equations: 15.23, 15.26, 15.27, 15.28, 15.29
- used unverified equations: 15.24, 15.25, 15.31, 15.32, 15.33
- **material/unverified_math**: The item's key claim is the multilayer extension of the minimum-energy geostrophic-adjustment conclusion. The verified Lean records only formalize the two-layer stationarity conditions and do not cover the multilayer generalization or the variational minimum-energy derivation; the supporting equations (15.24, 15.25, 15.31–15.33) are unverified. → fix: Either restrict the item to the two-layer case covered by verified equations, or add kernel-verified Lean records for the multilayer extension and the minimum-energy variational argument before keying the statement true.
- suggested fix: Add kernel-verified Lean statements for the multilayer potential-vorticity extension and the minimum-energy variational argument (or narrow the item to the two-layer case covered by 15.23 and 15.26–15.29).
- audit reason: The item's mathematical content is the multilayer extension of the minimum-energy geostrophic-adjustment conclusion. The verified Lean records (15.23, 15.26–15.29) support the two-layer stationarity conditions and are consistent with the item's geostrophic relation, but they do not formalize the multilayer generalization or the variational minimum-energy argument, which rest on unverified equations (15.24, 15.25, 15.31–15.33). No contradiction with Lean was found, but the keyed claim exceeds verified coverage, so the item cannot pass as written.

### c107::qb1::base1 — needs_lean_formalization (qa, 15.6) — coverage: none

- used unverified equations: 15.49
- **material/unverified_math**: The item's central mathematical claim relies on equation (15.49), which is listed under lean_unverified_equations and has no kernel-verified Lean record. The item also cites no verified equation. → fix: Formalize and kernel-verify equation (15.49), or revise the item to rely on a verified equation such as (15.50) or (15.52)–(15.54) with an appropriate statement.
- suggested fix: Add a kernel-verified Lean statement for (15.49), or rewrite the item around a verified equation such as (15.52) or (15.54) and state the corresponding assumptions.
- audit reason: The item is mathematical and its key criterion is explicitly equation (15.49), but that equation is only extracted and unverified in textbook-lean. No verified equation is used, and the verified records for 15.50–15.69 do not establish the stated equidistribution criterion. No contradiction with Lean was found, but coverage is missing.

### qb1::base1::tf — needs_lean_formalization (trueFalse, 15.6) — coverage: none

- used unverified equations: 15.49
- **material/unverified_math**: The item's entire mathematical content rests on equation (15.49), |f_{i+1}−f_i| ~ C, which is present in textbook-lean only as an extracted (unverified) equation. No kernel-verified equation is used, so the equidistribution criterion asserted by the key cannot be confirmed against ground truth. → fix: Formalize and kernel-verify (15.49) (e.g., a predicate stating that adjacent differences |f_{i+1}−f_i| are approximately a common constant C, with the 'approximately' notion made explicit), or re-anchor the item on a verified equation such as (15.54) or (15.58).
- suggested fix: Add a kernel-verified Lean record for (15.49) capturing the approximate-uniformity criterion for adjacent differences |f_{i+1}−f_i|, or rewrite the item to depend on a verified equation (e.g., the discrete balance (15.54) or the update (15.58)) and re-run the gate.
- audit reason: The true/false statement and its rationale rely solely on equation (15.49), |f_{i+1}−f_i| ~ C, which is listed under lean_unverified_equations with formalization_status 'extracted'. None of the kernel-verified records (15.50–15.69) state this discrete equidistribution criterion, so there is no verified ground truth to check the expression or the claim against. No contradiction with verified Lean was found, but coverage is missing, so the item cannot pass as written.

### qb1::base1::mc — needs_lean_formalization (multiChoice, 15.6) — coverage: none

- used unverified equations: 15.49
- **material/unverified_math**: The item's key (A, C) and rationale rest entirely on equation (15.49), which is listed under lean_unverified_equations (formalization_status: extracted). No kernel-verified equation in the supplied records states the approximate equidistribution criterion |f_{i+1}−f_i| ~ C or its consequence that strong-variation regions get more points. → fix: Kernel-verify equation (15.49) (and ideally the consequence that |f_{i+1}−f_i| ~ C implies denser points where |f'| is large) in textbook-lean, then re-run the gate.
- suggested fix: Add a kernel-verified Lean record for (15.49) (e.g., a predicate stating |f_{i+1}−f_i| ~ C on average, plus the monotonicity consequence that larger |f'| yields smaller spacing), then re-evaluate the item.
- audit reason: The item is a conceptual multiple-choice question whose keyed options A and C and rationale depend solely on equation (15.49), the approximate equidistribution criterion |f_{i+1}−f_i| ~ C. That equation appears only in lean_unverified_equations (extracted, not kernel-verified); the verified records for section 15.6 start at 15.50 and cover the grid-label convention, stationarity/balance conditions (15.52–15.54), and later moving-mesh formulas, none of which assert the approximate criterion or its consequence. No contradiction with verified Lean was found, but there is no verified component to support the key, so coverage is missing.

### c107::qb1::base2 — pass_with_gaps (qa, 15.6) — coverage: partial

- used verified equations: 15.50, 15.52
- used unverified equations: 15.51
- audit reason: The item uses the verified coordinate convention (15.50) and the verified stationarity condition (15.52), both matching the Lean raw expressions. The only unverified formula, (15.51), is used as the motivating uniform-variation requirement, not as a proved consequence, and the item's wording ('requirement', 'stationarity condition') stays within the definitional scope of the Lean record. The differentiability assumption is stated publicly, and no overclaim of existence or convergence is made.

### qb1::base2::tf — pass_with_gaps (trueFalse, 15.6) — coverage: partial

- used verified equations: 15.50, 15.52
- used unverified equations: 15.51
- **material/unverified_math**: The keyed claim that uniform variations are equivalent to |∂f/∂ξ| ~ C relies on equation (15.51), which is present in textbook-lean only as an extracted, non-kernel-verified equation; the verified record for 15.52 is a definitional stationarity condition and its derivation notes state the asymptotic argument (15.51) is not formalized. → fix: Either formalize/verify (15.51) and the equivalence, or reword the item so the keyed claim is only the verified definitional statement (15.50) and (15.52) without asserting the equivalence.
- suggested fix: Restrict the statement to the verified content: ξ_i = i gives a uniform computational grid, x_i = x(ξ_i) is generally non-uniform, and the stationarity condition is ∂/∂ξ |∂f/∂ξ| = 0 (15.52); drop or separately verify the equivalence with (15.51).
- audit reason: The item uses verified equations 15.50 and 15.52, and both displayed expressions match the Lean raw formulas. However, the keyed true statement asserts an equivalence between uniform variations and |∂f/∂ξ| ~ C, which depends on equation 15.51 that is only extracted and not kernel-verified, and the Lean record for 15.52 explicitly leaves the asymptotic argument unresolved. No contradiction with Lean was found, but the central claim is not covered by verified math.

### qb1::base2::sc — pass_with_gaps (singleChoice, 15.6) — coverage: partial

- used verified equations: 15.50, 15.52
- used unverified equations: 15.51
- **minor/unverified_math**: The rationale and option B invoke the asymptotic scaling |∂f/∂ξ| ~ C (equation 15.51), which is present in textbook-lean only as an extracted, non-kernel-verified equation. The stationarity condition (15.52) itself is verified as a definitional record. → fix: Optionally reword the rationale to say the condition is the source's stationarity condition (15.52) without asserting the unverified asymptotic derivation, or note that 15.51 is not kernel-verified.
- suggested fix: No change required; optionally soften the rationale's reference to |∂f/∂ξ| ~ C since (15.51) is not kernel-verified.
- audit reason: The item's keyed option B correctly states the verified label convention ξ_i = i with x_i = x(ξ_i) non-uniform (15.50) and the verified stationarity condition ∂/∂ξ |∂f/∂ξ| = 0 (15.52). Distractors A, C, D are correctly classified as false by the rationale (swapped roles, uniform physical grid, wrong RHS 1). The only gap is that the motivating asymptotic scaling (15.51) is unverified, but the item's keyed claim rests on the verified definitional condition, so no material defect.

### qb1::base2::mc — pass_with_gaps (multiChoice, 15.6) — coverage: partial

- used verified equations: 15.50, 15.52
- used unverified equations: 15.51
- **minor/unverified_math**: Keyed option B asserts the uniform-variation condition |∂f/∂ξ| ~ C, which is equation 15.51 and is present in textbook-lean only as an extracted, non-kernel-verified equation. The item does use verified equations 15.50 and 15.52, so this is a coverage gap rather than a false statement. → fix: Kernel-verify equation 15.51 (or reword B to reference only verified content) so the keyed option is fully backed by Lean records.
- suggested fix: Optionally kernel-verify equation 15.51 (|∂f/∂ξ| ~ C) in textbook-lean so that keyed option B is fully backed by a verified record.
- audit reason: The item's keyed options A and C rest on verified equations 15.50 and 15.52, and both expressions match the Lean raw_latex exactly; the rationale correctly classifies D as false since the stationarity condition is a zero derivative, not one. The only gap is that keyed option B cites equation 15.51, which is extracted but not kernel-verified; this is a minor coverage gap, not a contradiction. No material wrong expression, missing precondition, or overclaim was found.

### qb3::base2::tf — pass_with_gaps (trueFalse, 15.6) — coverage: partial

- used verified equations: 15.60
- used unverified equations: 15.51
- **material/unverified_math**: The keyed true statement asserts a limit/consequence (β ≫ 1 ⇒ ∂²x/∂ξ² = 0 ⇒ uniform grid) that is not established by any verified Lean record. The only verified equation used (15.60) is a definition of w; the asymptotic relation 15.51 is unverified and 15.52 is changes_requested. The item relies on unverified math for its central claim. → fix: Either formalize/verify the asymptotic argument (15.51) and the stationarity/uniform-grid consequence in Lean, or reword the item so that it only asserts what the verified definitional record supports (e.g., the definition of w and the L ≠ 0 condition), or mark the item as relying on unverified textbook material.
- suggested fix: Add kernel-verified Lean statements for the asymptotic scaling (15.51) and the stationarity/uniform-grid consequence, or restrict the T/F statement to the verified definitional content of 15.60.
- audit reason: The item's expression w = ∂f/∂x + βF/L matches verified equation 15.60, and the L ≠ 0 side condition is stated publicly. However, the keyed claim that β ≫ 1 leads to ∂²x/∂ξ² = 0 and a uniform grid is not supported by any kernel-verified Lean record: 15.60 is definitional only, 15.51 is unverified, and 15.52 is changes_requested. No contradiction was found, but the central mathematical claim lacks verified coverage, so the item needs Lean formalization rather than passing.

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
| qb2::base1::tf | trueFalse | 15.1 | pass | full | 15.3, 15.4 | — |
| qb2::base1::sc | singleChoice | 15.1 | pass | full | 15.3, 15.4 | — |
| qb2::base1::mc | multiChoice | 15.1 | pass | full | 15.3, 15.4 | — |
| c103::qb2::base2 | qa | 15.1 | pass | full | 15.3, 15.5 | — |
| qb2::base2::trap | counterexample | 15.1 | pass | full | 15.3, 15.5 | — |
| qb2::base2::tf | trueFalse | 15.1 | pass | full | 15.5, 15.3 | — |
| qb2::base2::sc | singleChoice | 15.1 | pass | full | 15.5 | — |
| qb2::base2::mc | multiChoice | 15.1 | pass | full | 15.3, 15.5 | — |
| c103::qb3::base1 | qa | 15.1 | pass | full | 15.3, 15.5 | — |
| qb3::base1::trap | counterexample | 15.1 | pass | full | 15.3, 15.5 | — |
| qb3::base1::tf | trueFalse | 15.1 | pass | full | 15.3, 15.5 | — |
| qb3::base1::sc | singleChoice | 15.1 | pass | full | 15.3, 15.5 | — |
| qb3::base1::mc | multiChoice | 15.1 | pass | full | 15.3, 15.5 | — |
| c103::qb3::base2 | qa | 15.1 | pass | full | 15.3, 15.4 | — |
| qb3::base2::trap | counterexample | 15.1 | pass | full | 15.3, 15.4 | — |
| qb3::base2::tf | trueFalse | 15.1 | pass | full | 15.3, 15.4 | — |
| qb3::base2::sc | singleChoice | 15.1 | pass | full | 15.3, 15.4 | — |
| qb3::base2::mc | multiChoice | 15.1 | pass | full | 15.3, 15.4 | — |
| c104::qb1::base | qa | 15.2 | pass | full | 15.6, 15.7, 15.8, 15.9, 15.10, 15.11, 15.12, 15.13, 15.14, 15.15, 15.16 | — |
| c104::qb1::trap | counterexample | 15.2 | pass | full | 15.6, 15.7, 15.11 | — |
| c104::qb1::tf | trueFalse | 15.2 | pass | full | 15.6, 15.7, 15.8, 15.9, 15.10, 15.11, 15.12, 15.13, 15.14, 15.15, 15.16 | — |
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
| qb2::base2::mc | multiChoice | 15.2 | pass | full | 15.9, 15.10, 15.6, 15.7, 15.8 | — |
| c104::qb3::base1 | qa | 15.2 | pass | full | 15.9, 15.10 | — |
| qb3::base1::trap | counterexample | 15.2 | pass | full | 15.9, 15.10 | — |
| qb3::base1::tf | trueFalse | 15.2 | pass | full | 15.9, 15.10 | — |
| qb3::base1::sc | singleChoice | 15.2 | pass | full | 15.9, 15.10 | — |
| qb3::base1::mc | multiChoice | 15.2 | pass | full | 15.9, 15.10 | — |
| c104::qb3::base2 | qa | 15.2 | pass | full | 15.6, 15.7, 15.8, 15.11 | — |
| qb3::base2::trap | counterexample | 15.2 | pass | full | 15.6, 15.7, 15.8, 15.11 | — |
| qb3::base2::tf | trueFalse | 15.2 | pass | full | 15.6, 15.7, 15.8, 15.11 | — |
| qb3::base2::sc | singleChoice | 15.2 | pass | full | 15.8 | — |
| qb3::base2::mc | multiChoice | 15.2 | pass | full | 15.6, 15.7, 15.8, 15.11 | — |
| c104::qb3::base3 | qa | 15.2 | pass | full | 15.9, 15.10, 15.11 | — |
| qb3::base3::trap | counterexample | 15.2 | pass | full | 15.10, 15.11 | — |
| qb3::base3::tf | trueFalse | 15.2 | pass | full | 15.9, 15.10, 15.11 | — |
| qb3::base3::sc | singleChoice | 15.2 | pass | full | 15.9, 15.10, 15.11 | — |
| qb3::base3::mc | multiChoice | 15.2 | pass | full | 15.9, 15.10, 15.11 | — |
| c104::qb4::base1 | qa | 15.2 | pass | full | 15.10, 15.11, 15.12, 15.13, 15.14 | — |
| qb4::base1::trap | counterexample | 15.2 | pass | full | 15.10, 15.11, 15.12, 15.13, 15.14 | — |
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
| c105::qb1::trap | counterexample | 15.3 | pass_with_gaps | partial | 15.17, 15.18, 15.19, 15.22 | unverified_math |
| c105::qb1::tf | trueFalse | 15.3 | pass_with_gaps | partial | 15.17, 15.18, 15.19, 15.22 | unverified_math, unsupported_claim |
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
| qb3::base1::mc | multiChoice | 15.3 | pass_with_gaps | partial | 15.23, 15.26, 15.27, 15.28, 15.29 | — |
| c105::qb3::base2 | qa | 15.3 | pass_with_gaps | partial | 15.23, 15.26, 15.27, 15.28, 15.29 | unverified_math |
| qb3::base2::trap | counterexample | 15.3 | pass_with_gaps | partial | 15.23, 15.26, 15.27, 15.28, 15.29 | unverified_math |
| qb3::base2::tf | trueFalse | 15.3 | pass_with_gaps | partial | 15.23, 15.26, 15.27, 15.28, 15.29 | unverified_math |
| qb3::base2::sc | singleChoice | 15.3 | pass | not_applicable | — | — |
| qb3::base2::mc | multiChoice | 15.3 | pass | not_applicable | — | — |
| c106::qb1::base1 | qa | 15.4 | pass | full | 15.47, 15.38 | — |
| qb1::base1::trap | counterexample | 15.4 | pass | full | 15.47, 15.30b | — |
| qb1::base1::tf | trueFalse | 15.4 | pass | full | 15.47, 15.30b, 15.30c | — |
| qb1::base1::sc | singleChoice | 15.4 | pass | full | 15.47, 15.30b | — |
| qb1::base1::mc | multiChoice | 15.4 | pass | full | 15.47, 15.30b | — |
| c106::qb1::base2 | qa | 15.4 | pass | full | 15.30a, 15.30b, 15.43, 15.45 | — |
| qb1::base2::trap | counterexample | 15.4 | pass | full | 15.30b, 15.43, 15.45 | — |
| qb1::base2::tf | trueFalse | 15.4 | pass | full | 15.30a, 15.30b, 15.43, 15.45 | — |
| qb1::base2::sc | singleChoice | 15.4 | pass | not_applicable | — | — |
| qb1::base2::mc | multiChoice | 15.4 | pass | not_applicable | — | — |
| c106::qb2::base1 | qa | 15.4 | pass | full | 15.30b, 15.30c, 15.47 | — |
| qb2::base1::trap | counterexample | 15.4 | pass | full | 15.30b, 15.47 | — |
| qb2::base1::tf | trueFalse | 15.4 | pass | full | 15.30b, 15.47 | — |
| qb2::base1::sc | singleChoice | 15.4 | pass | full | 15.47, 15.30b, 15.30c | — |
| qb2::base1::mc | multiChoice | 15.4 | pass | full | 15.30b, 15.47, 15.30c | — |
| c106::qb2::base2 | qa | 15.4 | pass | full | 15.47, 15.38 | — |
| qb2::base2::trap | counterexample | 15.4 | pass | full | 15.47 | — |
| qb2::base2::tf | trueFalse | 15.4 | pass | full | 15.47 | — |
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
| qb3::base2::trap | counterexample | 15.4 | pass | full | 15.31, 15.32, 15.33 | — |
| qb3::base2::tf | trueFalse | 15.4 | pass | full | 15.31, 15.32, 15.33 | — |
| qb3::base2::sc | singleChoice | 15.4 | pass | full | 15.31, 15.32, 15.33 | — |
| qb3::base2::mc | multiChoice | 15.4 | pass | full | 15.31, 15.32, 15.33 | — |
| c106::qb4::base1 | qa | 15.4 | pass | full | 15.31, 15.32, 15.33, 15.34, 15.35, 15.36, 15.37 | missing_premise |
| qb4::base1::trap | counterexample | 15.4 | pass | full | 15.35, 15.37 | — |
| qb4::base1::tf | trueFalse | 15.4 | pass | full | 15.36, 15.37 | missing_premise |
| qb4::base1::sc | singleChoice | 15.4 | pass | full | 15.37 | — |
| qb4::base1::mc | multiChoice | 15.4 | pass | full | 15.34, 15.35, 15.36, 15.37 | missing_premise |
| c106::qb4::base2 | qa | 15.4 | pass | full | 15.34, 15.35, 15.36, 15.37, 15.38 | — |
| qb4::base2::trap | counterexample | 15.4 | pass | full | 15.37, 15.34, 15.35, 15.36 | — |
| qb4::base2::tf | trueFalse | 15.4 | pass | full | 15.34, 15.35, 15.36, 15.38 | — |
| qb4::base2::sc | singleChoice | 15.4 | pass | full | 15.37, 15.34, 15.35, 15.36 | — |
| qb4::base2::mc | multiChoice | 15.4 | pass | full | 15.34, 15.35, 15.36, 15.37, 15.38 | — |
| c106::qb5::base | qa | 15.4 | pass | full | 15.34, 15.35, 15.36, 15.37, 15.38 | — |
| c106::qb5::trap | counterexample | 15.4 | pass | full | 15.34, 15.35, 15.36, 15.37 | — |
| c106::qb5::tf | trueFalse | 15.4 | pass | full | 15.38, 15.34, 15.35, 15.36 | — |
| c106::qb5::sc | singleChoice | 15.4 | pass | full | 15.37, 15.34, 15.35, 15.36, 15.38 | — |
| c106::qb5::mc | multiChoice | 15.4 | pass | full | 15.34, 15.35, 15.36, 15.37, 15.38 | — |
| c106::qb6::base | qa | 15.4 | pass | full | 15.30b, 15.39, 15.40, 15.41, 15.42 | — |
| c106::qb6::trap | counterexample | 15.4 | pass | full | 15.39, 15.40, 15.42 | — |
| c106::qb6::tf | trueFalse | 15.4 | pass | full | 15.41 | — |
| c106::qb6::sc | singleChoice | 15.4 | pass | full | 15.39, 15.40, 15.42 | — |
| c106::qb6::mc | multiChoice | 15.4 | pass | full | 15.41, 15.39, 15.40, 15.42 | — |
| c106::qb7::base1 | qa | 15.4 | pass | full | 15.30a, 15.43, 15.44, 15.45, 15.42, 15.41 | — |
| qb7::base1::trap | counterexample | 15.4 | pass | full | 15.44, 15.45, 15.42, 15.43 | — |
| qb7::base1::tf | trueFalse | 15.4 | pass | full | 15.43, 15.44, 15.45, 15.42, 15.41 | — |
| qb7::base1::sc | singleChoice | 15.4 | pass | full | 15.43, 15.44, 15.45 | — |
| qb7::base1::mc | multiChoice | 15.4 | pass | full | 15.44, 15.45, 15.42, 15.37 | — |
| c106::qb7::base2 | qa | 15.4 | pass | full | 15.42, 15.44, 15.45, 15.46, 15.43 | — |
| qb7::base2::trap | counterexample | 15.4 | pass | full | 15.41, 15.46, 15.44, 15.45 | — |
| qb7::base2::tf | trueFalse | 15.4 | pass | full | 15.30a, 15.30b, 15.30c, 15.39, 15.40, 15.42, 15.43, 15.44, 15.45, 15.46, 15.48 | — |
| qb7::base2::sc | singleChoice | 15.4 | pass | full | 15.44, 15.45, 15.46, 15.48 | — |
| qb7::base2::mc | multiChoice | 15.4 | pass | full | 15.44, 15.45, 15.46, 15.42, 15.48 | — |
| c106::qb8::base1 | qa | 15.4 | pass | full | 15.42, 15.44, 15.45, 15.46, 15.43 | — |
| qb8::base1::trap | counterexample | 15.4 | pass | full | 15.42, 15.44, 15.45, 15.46, 15.48 | — |
| qb8::base1::tf | trueFalse | 15.4 | pass | full | 15.44, 15.45, 15.46, 15.42 | — |
| qb8::base1::sc | singleChoice | 15.4 | pass | full | 15.42, 15.44, 15.45, 15.46, 15.48 | — |
| qb8::base1::mc | multiChoice | 15.4 | pass | full | 15.42, 15.44, 15.45, 15.46 | — |
| c106::qb8::base2 | qa | 15.4 | pass | full | 15.47, 15.48, 15.46, 15.44, 15.45 | — |
| qb8::base2::trap | counterexample | 15.4 | pass | full | 15.46, 15.47, 15.48 | — |
| qb8::base2::tf | trueFalse | 15.4 | pass | full | 15.47, 15.48, 15.46 | — |
| qb8::base2::sc | singleChoice | 15.4 | pass | full | 15.47, 15.48, 15.46 | — |
| qb8::base2::mc | multiChoice | 15.4 | pass | full | 15.47, 15.48, 15.46, 15.44, 15.45 | — |
| c106::qb9::base1 | qa | 15.4 | pass | not_applicable | — | — |
| qb9::base1::trap | counterexample | 15.4 | pass | not_applicable | — | — |
| qb9::base1::tf | trueFalse | 15.4 | pass | not_applicable | — | — |
| qb9::base1::sc | singleChoice | 15.4 | pass | not_applicable | — | — |
| qb9::base1::mc | multiChoice | 15.4 | pass | not_applicable | — | — |
| c106::qb9::base2 | qa | 15.4 | pass | full | 15.30b, 15.43, 15.44, 15.45, 15.47 | — |
| qb9::base2::trap | counterexample | 15.4 | pass | full | 15.43, 15.44, 15.45 | — |
| qb9::base2::tf | trueFalse | 15.4 | pass | full | 15.43, 15.45 | — |
| qb9::base2::sc | singleChoice | 15.4 | pass | full | 15.43, 15.44, 15.45 | — |
| qb9::base2::mc | multiChoice | 15.4 | pass | full | 15.30a, 15.30b, 15.30c, 15.43 | — |
| c107::qb1::base1 | qa | 15.6 | needs_lean_formalization | none | — | unverified_math |
| qb1::base1::trap | counterexample | 15.6 | pass | not_applicable | — | — |
| qb1::base1::tf | trueFalse | 15.6 | needs_lean_formalization | none | — | unverified_math |
| qb1::base1::sc | singleChoice | 15.6 | pass | not_applicable | — | — |
| qb1::base1::mc | multiChoice | 15.6 | needs_lean_formalization | none | — | unverified_math |
| c107::qb1::base2 | qa | 15.6 | pass_with_gaps | partial | 15.50, 15.52 | — |
| qb1::base2::trap | counterexample | 15.6 | pass | full | 15.52 | — |
| qb1::base2::tf | trueFalse | 15.6 | pass_with_gaps | partial | 15.50, 15.52 | unverified_math |
| qb1::base2::sc | singleChoice | 15.6 | pass_with_gaps | partial | 15.50, 15.52 | unverified_math |
| qb1::base2::mc | multiChoice | 15.6 | pass_with_gaps | partial | 15.50, 15.52 | unverified_math |
| c107::qb2::base1 | qa | 15.6 | pass | full | 15.53, 15.54 | — |
| qb2::base1::trap | counterexample | 15.6 | pass | full | 15.54, 15.55 | — |
| qb2::base1::tf | trueFalse | 15.6 | pass | full | 15.53, 15.54 | — |
| qb2::base1::sc | singleChoice | 15.6 | pass | full | 15.53 | — |
| qb2::base1::mc | multiChoice | 15.6 | pass | full | 15.54, 15.53, 15.55 | — |
| c107::qb2::base2 | qa | 15.6 | pass | full | 15.53, 15.54, 15.55, 15.56, 15.57 | — |
| qb2::base2::trap | counterexample | 15.6 | pass | full | 15.53, 15.56, 15.57 | — |
| qb2::base2::tf | trueFalse | 15.6 | pass | full | 15.56, 15.53, 15.57 | — |
| qb2::base2::sc | singleChoice | 15.6 | pass | full | 15.56, 15.57 | — |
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
| c107::qb3::base2 | qa | 15.6 | pass | full | 15.60, 15.59, 15.55 | — |
| qb3::base2::trap | counterexample | 15.6 | pass | full | 15.55, 15.59, 15.60 | — |
| qb3::base2::tf | trueFalse | 15.6 | pass_with_gaps | partial | 15.60 | unverified_math |
| qb3::base2::sc | singleChoice | 15.6 | pass | full | 15.60, 15.55, 15.59 | — |
| qb3::base2::mc | multiChoice | 15.6 | pass | full | 15.60, 15.55 | — |
| c107::qb4::base1 | qa | 15.6 | pass | full | 15.61, 15.62, 15.63, 15.64 | — |
| qb4::base1::trap | counterexample | 15.6 | pass | full | 15.64 | — |
| qb4::base1::tf | trueFalse | 15.6 | pass | full | 15.64, 15.63, 15.62 | — |
| qb4::base1::sc | singleChoice | 15.6 | pass | full | 15.64, 15.61, 15.62 | — |
| qb4::base1::mc | multiChoice | 15.6 | pass | full | 15.63, 15.64, 15.62 | — |
| c107::qb4::base2 | qa | 15.6 | pass | not_applicable | — | — |
| qb4::base2::trap | counterexample | 15.6 | pass | full | 15.50, 15.62, 15.63, 15.64, 15.67 | — |
| qb4::base2::tf | trueFalse | 15.6 | pass | not_applicable | — | — |
| qb4::base2::sc | singleChoice | 15.6 | pass | not_applicable | — | — |
| qb4::base2::mc | multiChoice | 15.6 | pass | full | 15.50, 15.56, 15.58, 15.59, 15.62, 15.63, 15.64 | — |
| c107::qb5::base1 | qa | 15.6 | pass | full | 15.61, 15.62, 15.63, 15.64, 15.67 | — |
| qb5::base1::trap | counterexample | 15.6 | pass | full | 15.64, 15.67 | — |
| qb5::base1::tf | trueFalse | 15.6 | pass | full | 15.64 | — |
| qb5::base1::sc | singleChoice | 15.6 | pass | full | 15.64, 15.50 | — |
| qb5::base1::mc | multiChoice | 15.6 | pass | full | 15.64, 15.62, 15.50 | — |
| c107::qb5::base2 | qa | 15.6 | pass | full | 15.65, 15.66 | — |
| qb5::base2::trap | counterexample | 15.6 | pass | full | 15.66, 15.67, 15.68 | — |
| qb5::base2::tf | trueFalse | 15.6 | pass | full | 15.66, 15.68, 15.69 | — |
| qb5::base2::sc | singleChoice | 15.6 | pass | full | 15.65 | — |
| qb5::base2::mc | multiChoice | 15.6 | pass | full | 15.65 | — |
| c107::qb6::base | qa | 15.6 | pass | full | 15.66, 15.67, 15.68, 15.69 | — |
| c107::qb6::trap | counterexample | 15.6 | pass | full | 15.66, 15.67, 15.68 | — |
| c107::qb6::tf | trueFalse | 15.6 | pass | full | 15.67 | — |
| c107::qb6::sc | singleChoice | 15.6 | pass | full | 15.67, 15.68, 15.66, 15.65 | — |
| c107::qb6::mc | multiChoice | 15.6 | pass | full | 15.66, 15.67, 15.68, 15.69 | — |
| c108::qb1::base | qa | 15.7 | pass | full | 15.70, 15.71 | — |
| c108::qb1::trap | counterexample | 15.7 | pass | full | 15.75, 15.78, 15.79 | — |
| c108::qb1::tf | trueFalse | 15.7 | pass | full | 15.70, 15.71 | — |
| c108::qb1::sc | singleChoice | 15.7 | pass | full | 15.70, 15.71, 15.72, 15.73, 15.75, 15.78, 15.80, 15.83, 15.84 | — |
| c108::qb1::mc | multiChoice | 15.7 | pass | full | 15.70, 15.71 | — |
| c108::qb2::base | qa | 15.7 | pass | full | 15.70, 15.71, 15.72, 15.73 | — |
| c108::qb2::trap | counterexample | 15.7 | pass | full | 15.72, 15.73 | — |
| c108::qb2::tf | trueFalse | 15.7 | pass | full | 15.70, 15.71, 15.72, 15.73 | — |
| c108::qb2::sc | singleChoice | 15.7 | pass | full | 15.72, 15.73 | — |
| c108::qb2::mc | multiChoice | 15.7 | pass | full | 15.72, 15.73 | — |
| c108::qb3::base | qa | 15.7 | pass | full | 15.70, 15.72, 15.73 | — |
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
| qb4::base2::trap | counterexample | 15.7 | pass | full | 15.73, 15.76 | — |
| qb4::base2::tf | trueFalse | 15.7 | pass | full | 15.72, 15.73, 15.76 | — |
| qb4::base2::sc | singleChoice | 15.7 | pass | full | 15.72, 15.73, 15.76, 15.77, 15.78, 15.79 | — |
| qb4::base2::mc | multiChoice | 15.7 | pass | full | 15.75, 15.76, 15.72, 15.73, 15.77, 15.78, 15.79, 15.80 | — |
| c108::qb5::base1 | qa | 15.7 | pass | full | 15.77, 15.78, 15.79, 15.80 | — |
| qb5::base1::trap | counterexample | 15.7 | pass | full | 15.77, 15.78, 15.79, 15.80 | — |
| qb5::base1::tf | trueFalse | 15.7 | pass | full | 15.77, 15.78, 15.79, 15.80 | missing_premise, missing_premise |
| qb5::base1::sc | singleChoice | 15.7 | pass | full | 15.78, 15.77 | — |
| qb5::base1::mc | multiChoice | 15.7 | pass | full | 15.78, 15.79, 15.80, 15.83, 15.84 | — |
| c108::qb5::base2 | qa | 15.7 | pass | full | 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| qb5::base2::trap | counterexample | 15.7 | pass | full | 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| qb5::base2::tf | trueFalse | 15.7 | pass | full | 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| qb5::base2::sc | singleChoice | 15.7 | pass | full | 15.80, 15.81, 15.82 | — |
| qb5::base2::mc | multiChoice | 15.7 | pass | full | 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| c108::qb6::base | qa | 15.7 | pass | full | 15.78, 15.79, 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| c108::qb6::trap | counterexample | 15.7 | pass | full | 15.78, 15.79, 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| c108::qb6::tf | trueFalse | 15.7 | pass | full | 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| c108::qb6::sc | singleChoice | 15.7 | pass | full | 15.78, 15.79, 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| c108::qb6::mc | multiChoice | 15.7 | pass | full | 15.78, 15.79, 15.80, 15.81, 15.82, 15.83, 15.84 | — |
| c108::qb7::base1 | qa | 15.7 | pass | full | 15.75, 15.79, 15.80, 15.84 | — |
| qb7::base1::trap | counterexample | 15.7 | pass | full | 15.79, 15.80, 15.83, 15.84 | — |
| qb7::base1::tf | trueFalse | 15.7 | pass | full | 15.79, 15.84 | — |
| qb7::base1::sc | singleChoice | 15.7 | pass | full | 15.79, 15.80, 15.84 | — |
| qb7::base1::mc | multiChoice | 15.7 | pass | full | 15.79, 15.84 | — |
| c108::qb7::base2 | qa | 15.7 | pass | full | 15.79, 15.84 | — |
| qb7::base2::trap | counterexample | 15.7 | pass | full | 15.79, 15.84 | — |
| qb7::base2::tf | trueFalse | 15.7 | pass | full | 15.79, 15.84 | — |
| qb7::base2::sc | singleChoice | 15.7 | pass | full | 15.79 | — |
| qb7::base2::mc | multiChoice | 15.7 | pass | full | 15.79, 15.84 | — |
| c108::qb8::base1 | qa | 15.7 | pass | full | 15.77, 15.72, 15.73 | — |
| qb8::base1::trap | counterexample | 15.7 | pass | full | 15.77 | — |
| qb8::base1::tf | trueFalse | 15.7 | pass | full | 15.77 | — |
| qb8::base1::sc | singleChoice | 15.7 | pass | full | 15.77 | — |
| qb8::base1::mc | multiChoice | 15.7 | pass | full | 15.77 | — |
| c108::qb8::base2 | qa | 15.7 | pass | full | 15.70, 15.71, 15.72, 15.73, 15.77, 15.80, 15.83, 15.84 | — |
| qb8::base2::trap | counterexample | 15.7 | pass | full | 15.75, 15.76, 15.77, 15.78, 15.80, 15.83, 15.84 | — |
| qb8::base2::tf | trueFalse | 15.7 | pass | full | 15.71, 15.72, 15.77, 15.80, 15.83, 15.84 | overclaim_derivation |
| qb8::base2::sc | singleChoice | 15.7 | pass | not_applicable | — | — |
| qb8::base2::mc | multiChoice | 15.7 | pass | full | 15.70, 15.71, 15.72, 15.73 | — |

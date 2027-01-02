# Lean math verification — ch4-v2-lean-gate-v1

Generated: 2027-01-02T11:38:42.538Z · model: `deepseek-v4.1-flash` · snapshot: `e0ae02e3b550` · prompt: `cafec6d66c238d20`

Scope: **295 items** of 4. · gateOk: **false** · gateStatus: **fail** · coverageComplete: **false**

| status | count |
|---|---:|
| pass | 66 |
| pass_with_gaps | 207 |
| fail | 21 |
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
| 4.1 | 3 | 22 | 5 | 0 | 0 |
| 4.2 | 4 | 21 | 0 | 0 | 0 |
| 4.3 | 0 | 27 | 3 | 0 | 0 |
| 4.4 | 6 | 13 | 1 | 0 | 0 |
| 4.5 | 3 | 20 | 2 | 0 | 0 |
| 4.6 | 32 | 56 | 1 | 1 | 0 |
| 4.7 | 6 | 20 | 4 | 0 | 0 |
| 4.8 | 12 | 28 | 5 | 0 | 0 |

## Gate findings

### c30::qb1::base — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.1
- audit gap **public_evidence_invalid**: 4.1 hk_b2b19b1ed9db Each turbulent velocity variable u is defined as the sum of its mean <u> and its fluctuation u'.
- audit gap **public_evidence_invalid**: 4.1 hk_af2f6ab5a82b <u'> = 0 by definition of the averaging operation.
- audit reason: The item is a qualitative definitional question whose mathematical content is exactly verified equation 4.1: the Reynolds decomposition u = ⟨u⟩ + u' and the defining condition ⟨u'⟩ = 0. The reference answer also correctly describes the intermediate temporal-averaging window convention, and both required hypotheses for 4.1 are explicitly stated in the public reference answer. No expression mismatch, missing material precondition, or overclaim is present.

### c30::qb1::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.1
- semantic gap **semantic_unverified_derivation**: Applying the averaging operation to u = ⟨u⟩ + u′ and using idempotence of the mean forces ⟨u′⟩ = 0, so the fluctuation cannot carry a nonzero average. (4.1; unknown)
- audit reason: This is a deliberately false trap item: the stem asserts that u′ has nonzero mean, and the reference answer correctly rejects it, citing the verified definitional equation 4.1 and its explicit assumption ⟨u′⟩=0. The corrected expression matches the Lean record exactly, and no additional physical preconditions (denominators, ranges, smoothness) are needed for this definitional claim. The only gap is that the Lean derivation is not semantically reviewed, which is a pass_with_gaps note rather than a defect.

### c30::qb2::base1 — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.1, 4.2
- semantic gap **semantic_unverified_derivation**: Expanding uv and applying linearity, idempotence, mean-field extraction, and zero-mean fluctuations yields ⟨uv⟩ = ⟨u⟩⟨v⟩ + ⟨u′v′⟩, so the average of the product is not equal to the product of the averages in general. (4.1, 4.2; unknown)
- audit reason: The item uses verified equations 4.1 and 4.2, and its derived expression ⟨uv⟩ = ⟨u⟩⟨v⟩ + ⟨u′v′⟩ matches the verified Lean formula exactly. All hypotheses needed for the derivation—linearity, zero-mean fluctuations, idempotence on mean fields, and mean-field extraction—are stated explicitly in the public stem. The conclusion that the average of the product differs from the product of the averages by the fluctuation correlation is correct. The only gap is that the Lean derivation is not semantically reviewed, which is a coverage note rather than a material defect.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.2, 4.1
- semantic gap **semantic_unverified_derivation**: Expanding uv and averaging term by term gives <uv> = <u><v> + <u'v'>, so the correlation term does not vanish in general. (4.1, 4.2; unknown)
- audit reason: This is a deliberately false trap item: the displayed claim <uv>=<u><v> is intentionally wrong, and the reference answer's correction <uv>=<u><v>+<u'v'> matches kernel-verified equation 4.2 exactly, with the decomposition from 4.1. All hypotheses needed by 4.2 (linearity, zero-mean fluctuations, idempotence of the mean, and pulling mean fields out of averages) are stated in the public stem. The counterexample u'=v' with <u'^2>>0 correctly shows the correlation term need not vanish. No material defect found.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.1) — coverage: full

- used verified equations: 4.2
- semantic gap **semantic_unverified_derivation**: Expanding uv with Reynolds decomposition and averaging term by term yields ⟨uv⟩ = ⟨u⟩⟨v⟩ + ⟨u′v′⟩, with cross terms vanishing. (4.2; unknown)
- audit reason: The item's sole mathematical content is the Reynolds product-average identity, which matches kernel-verified equation 4.2 exactly. All three Lean-required hypotheses for 4.2 (linearity, zero-mean fluctuations, mean-field idempotence/extraction) are stated in the public statement, so no material precondition is missing. The rationale's derivation is the textbook expansion and does not overclaim beyond the verified identity; the only gap is that semantic review of the derivation is not_started, which is a harness-tracked gap rather than a defect.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.1) — coverage: full

- used verified equations: 4.2, 4.1
- semantic gap **semantic_unverified_derivation**: Expanding uv and averaging term by term gives ⟨uv⟩ = ⟨u⟩⟨v⟩ + ⟨u′v′⟩, with the two cross terms vanishing. (4.2, 4.1; unknown)
- audit reason: The item uses the kernel-verified Reynolds product-average identity (4.2) and the Reynolds decomposition (4.1). Keyed option B matches equation 4.2 exactly, and the stem publicly states all hypotheses the identity relies on: linear averaging, zero-mean fluctuations, idempotence of the mean, and extraction of mean fields from fluctuation averages. The distractors are correctly classified in the rationale, and no material precondition is missing.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.1) — coverage: full

- used verified equations: 4.1, 4.2
- semantic gap **semantic_unverified_derivation**: Expanding uv and averaging term by term gives ⟨uv⟩=⟨u⟩⟨v⟩+⟨u'v'⟩, with cross terms vanishing and the difference from ⟨u⟩⟨v⟩ equal to ⟨u'v'⟩. (4.1, 4.2; unknown)
- audit reason: The item uses only the verified Reynolds decomposition (4.1) and product-average identity (4.2). Options A, C and D match the verified formula and its cross-term zeros, while B is correctly rejected because ⟨u'v'⟩ need not vanish. All required hypotheses for 4.1 and 4.2 (decomposition, zero fluctuation means, linearity, idempotence, and extraction of mean fields) are stated in the public stem, so no material precondition is missing.

### c30::qb2::base2 — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.1, 4.2, 4.3, 4.4
- audit gap **public_evidence_invalid**: 4.1 hk_b2b19b1ed9db Each turbulent velocity variable u is defined as the sum of its mean <u> and its fluctuation u'.
- audit gap **public_evidence_invalid**: 4.4 hk_3190af1ba21a v = ⟨v⟩ + v′ and w = ⟨w⟩ + w′, in addition to u = ⟨u⟩ + u′.
- semantic gap **semantic_unverified_derivation**: Averaging the x-momentum equation term by term yields the averaged equation 4.3, and applying the product-average rule yields 4.4 with three Reynolds-stress divergence terms on the right-hand side. (4.1, 4.2, 4.3, 4.4; unknown)
- audit reason: The item uses verified equations 4.1–4.4. Its averaged x-momentum equation and expanded Reynolds-stress form match the verified Lean expressions exactly, including signs and the three fluctuation-correlation terms. The public stem states incompressibility, linearity and derivative commutation of the average, zero-mean fluctuations, the product-average rule, and the constancy and nonzero value of rho_0. The derivation is source-supported but not kernel-verified as a derivation because semantic review is not_started; this is a coverage gap, not a material defect.

### qb2::base2::trap — fail (counterexample, 4.1) — coverage: full

- used verified equations: 4.1, 4.2, 4.3, 4.4
- **material/missing_premise**: The public stem does not state the mean-field factorization/idempotence property ⟨⟨a⟩⟩ = ⟨a⟩ and ⟨⟨a⟩b′⟩ = ⟨a⟩⟨b′⟩ (Lean hypothesis hW / hk_eed80174a302, and the analogous 4.2 hypothesis hk_b2f93ecf98c8), which the product-average expansion of ⟨uu⟩, ⟨vu⟩, ⟨wu⟩ relies on. Under the strict Chapter 4 pilot policy, this mean-field-factorization condition must appear in the public stem, not only in assumptions metadata. → fix: Add to the stem: 'the averaging operator is idempotent on mean fields, ⟨⟨a⟩⟩ = ⟨a⟩, and mean fields factor out of averages, ⟨⟨a⟩b′⟩ = ⟨a⟩⟨b′⟩'.
- **material/missing_premise**: The public stem does not state sufficient differentiability of the averaged and fluctuating fields (Lean hypothesis h3 / hk_b178b0deffcc), which the term-by-term differentiation of the averaged products and correlation terms requires. Under the strict Chapter 4 pilot policy, this smoothness condition is material when the derivation relies on it. → fix: Add to the stem: 'the averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist'.
- **material/missing_premise**: The public stem does not state the material-derivative expansion du/dt = ∂u/∂t + u∂u/∂x + v∂u/∂y + w∂u/∂z (Lean hypothesis h44 / hk_920dd2b1d35e) used to put the advection terms in flux-divergence form before averaging. → fix: Add to the stem: 'the material derivative is du/dt = ∂u/∂t + u∂u/∂x + v∂u/∂y + w∂u/∂z'.
- **material/missing_premise**: Required Lean hypothesis (L) not stated in public text for (4.2): ⟨⟨u⟩⟨v⟩⟩ = ⟨u⟩⟨v⟩ and ⟨⟨u⟩v′⟩ = ⟨u⟩⟨v′⟩, with the analogous identity for ⟨v⟩u′. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h44) not stated in public text for (4.3): du/dt = ∂u/∂t + u∂u/∂x + v∂u/∂y + w∂u/∂z → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hW) not stated in public text for (4.4): The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h3) not stated in public text for (4.4): The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Averaging the x-momentum equation term by term and applying the product-average rule to ⟨uu⟩, ⟨vu⟩, ⟨wu⟩ leaves the fluctuation correlations on the right-hand side as −∂x⟨u′u′⟩ − ∂y⟨u′v′⟩ − ∂z⟨u′w′⟩, so the averaged equation is not identical in form to the original. (4.1, 4.2, 4.3, 4.4; unknown)
- suggested fix: Add to the public stem: 'the averaging operator is idempotent on mean fields (⟨⟨a⟩⟩ = ⟨a⟩) and mean fields factor out of averages (⟨⟨a⟩b′⟩ = ⟨a⟩⟨b′⟩); the averaged and fluctuating fields are sufficiently differentiable for the displayed derivatives to exist; and the material derivative is du/dt = ∂u/∂t + u∂u/∂x + v∂u/∂y + w∂u/∂z.'
- audit reason: The item is a trap/counterexample whose corrected expression −∂x⟨u′u′⟩ − ∂y⟨u′v′⟩ − ∂z⟨u′w′⟩ matches verified equation 4.4 exactly, and the error explanation is mathematically right. However, under the strict Chapter 4 pilot policy the public stem omits three conditions the derivation relies on: mean-field idempotence/factorization (⟨⟨a⟩⟩ = ⟨a⟩, ⟨⟨a⟩b′⟩ = ⟨a⟩⟨b′⟩), sufficient differentiability of the averaged and fluctuating fields, and the material-derivative expansion. These are material missing premises, so the item fails as written even though the corrected math is correct.

### qb2::base2::tf — pass_with_gaps (trueFalse, 4.1) — coverage: full

- used verified equations: 4.4, 4.2, 4.1
- audit gap **public_evidence_invalid**: 4.4 hk_b178b0deffcc The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist.
- semantic gap **semantic_unverified_derivation**: Averaging the x-momentum equation term by term and applying the product-average rule to <uu>, <vu>, <wu> leaves the fluctuation correlations <u'u'>, <u'v'>, <u'w'>; moving them to the RHS gives exactly -∂x<u'u'> - ∂y<u'v'> - ∂z<u'w'>. (4.4, 4.2, 4.1; unknown)
- audit reason: The item's T/F statement asserts exactly the three RHS Reynolds-stress divergence terms of verified equation (4.4), with matching signs and derivative directions, and the product-average rule it invokes is verified equation (4.2). All relevant source-unclear hypotheses for (4.4) — incompressibility, three-component Reynolds decomposition with zero-mean fluctuations, linear averaging commuting with derivatives, constant f, f_*, rho_0 != 0, nu, the product-average rule for the three pairs, and sufficient differentiability — are stated verbatim in the public statement. The derivation is source-supported but not semantically reviewed in Lean, which is a gap rather than a defect; no material missing precondition or overclaim exists.

### qb2::base2::sc — fail (singleChoice, 4.1) — coverage: full

- used verified equations: 4.4, 4.2, 4.1
- **material/missing_premise**: The public stem does not state the mean-field factorization/idempotence property ⟨⟨a⟩⟩=⟨a⟩ and ⟨⟨a⟩b'⟩=⟨a⟩⟨b'⟩ (required hypothesis hk_eed80174a302 / hk_b2f93ecf98c8) that the expansion of ⟨uu⟩, ⟨vu⟩, ⟨wu⟩ relies on; 'linear averaging' alone does not supply it. → fix: Add to the stem: 'the averaging operator is idempotent on mean fields and mean fields factor out of averages, i.e. ⟨⟨a⟩⟩=⟨a⟩ and ⟨⟨a⟩b'⟩=⟨a⟩⟨b'⟩'.
- **material/missing_premise**: The public stem does not state sufficient differentiability of the averaged and fluctuating velocity fields (required hypothesis hk_b178b0deffcc), which the term-by-term differentiation of the Reynolds-stress divergences relies on. → fix: Add to the stem: 'the averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist'.
- **material/missing_premise**: Required Lean hypothesis (L) not stated in public text for (4.2): ⟨⟨u⟩⟨v⟩⟩ = ⟨u⟩⟨v⟩ and ⟨⟨u⟩v'⟩ = ⟨u⟩⟨v'⟩, with the analogous identity for ⟨v⟩u'. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hW) not stated in public text for (4.4): The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h3) not stated in public text for (4.4): The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Applying the product-average rule to ⟨uu⟩, ⟨vu⟩ and ⟨wu⟩ and moving the correlation terms to the right-hand side gives the three Reynolds-stress divergence terms of (4.4). (4.4, 4.2, 4.1; unknown)
- suggested fix: Append to the stem: 'the averaging operator is idempotent on mean fields and mean fields factor out of averages (⟨⟨a⟩⟩=⟨a⟩, ⟨⟨a⟩b'⟩=⟨a⟩⟨b'⟩), and the averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist.'
- audit reason: The keyed option A matches verified equation 4.4 exactly (correct minus signs and component pairs u'u', u'v', u'w'), and the product-average rule in the stem matches verified 4.2, so the expression check passes. However, under the strict Chapter 4 public-contract policy the stem omits two hypotheses the derivation actually uses: mean-field idempotence/factorization (⟨⟨a⟩⟩=⟨a⟩, ⟨⟨a⟩b'⟩=⟨a⟩⟨b'⟩) and sufficient differentiability of the fields. Both are material missing premises, so the item fails as written.

### qb2::base2::mc — fail (multiChoice, 4.1) — coverage: full

- used verified equations: 4.4, 4.2, 4.1
- **material/missing_premise**: The public stem does not state the mean-field factorization/idempotence property ⟨⟨a⟩⟩ = ⟨a⟩ and ⟨⟨a⟩b′⟩ = ⟨a⟩⟨b′⟩ (or equivalent), which the product-average expansion of ⟨uu⟩, ⟨vu⟩, ⟨wu⟩ relies on under the strict Chapter 4 pilot policy. → fix: Add to the public stem: 'the averaging operator is idempotent on mean fields and mean fields factor out of averages, e.g. ⟨⟨a⟩⟩ = ⟨a⟩ and ⟨⟨a⟩b′⟩ = ⟨a⟩⟨b′⟩'.
- **material/missing_premise**: The public stem does not state sufficient differentiability of the averaged and fluctuating velocity fields, which is required for the displayed partial derivatives and termwise differentiation in the derivation. → fix: Add to the public stem: 'the averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist'.
- **material/missing_premise**: Required Lean hypothesis (L) not stated in public text for (4.2): ⟨⟨u⟩⟨v⟩⟩ = ⟨u⟩⟨v⟩ and ⟨⟨u⟩v′⟩ = ⟨u⟩⟨v′⟩, with the analogous identity for ⟨v⟩u′. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hW) not stated in public text for (4.4): The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h3) not stated in public text for (4.4): The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Applying the product-average rule to ⟨uu⟩, ⟨vu⟩, ⟨wu⟩ and moving correlation terms to the RHS gives -∂x⟨u′u′⟩ - ∂y⟨u′v′⟩ - ∂z⟨u′w′⟩, so A and C are correct. (4.4, 4.2, 4.1; unknown)
- suggested fix: Add to the public stem: 'the averaging operator is idempotent on mean fields and mean fields factor out of averages (⟨⟨a⟩⟩=⟨a⟩, ⟨⟨a⟩b′⟩=⟨a⟩⟨b′⟩), and the averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist.'
- audit reason: The item uses verified equations 4.4, 4.2 and 4.1. The keyed options A and C match the verified RHS of 4.4 exactly (-∂x⟨u′u′⟩ and -∂z⟨u′w′⟩), while B and D are correctly rejected for sign and derivative-direction errors. However, under the strict Chapter 4 pilot policy, the public stem omits two relevant source-unclear hypotheses the derivation relies on: mean-field factorization/idempotence (⟨⟨a⟩⟩=⟨a⟩, ⟨⟨a⟩b′⟩=⟨a⟩⟨b′⟩) and sufficient differentiability of the fields. These are material missing premises, so the item fails as written.

### c30::qb3::base1 — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 005, 4.1, 4.2, 4.3, 4.4
- audit gap **public_evidence_invalid**: 4.4 hk_b178b0deffcc The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist.
- semantic gap **semantic_unverified_derivation**: Because ν is constant, ν∇²⟨u⟩ = ∂_x(ν∂_x⟨u⟩)+∂_y(ν∂_y⟨u⟩)+∂_z(ν∂_z⟨u⟩), and adding the three fluctuation terms term by term gives the three flux combinations ∂_x(ν∂_x⟨u⟩−⟨u′u′⟩), ∂_y(ν∂_y⟨u⟩−⟨u′v′⟩), ∂_z(ν∂_z⟨u⟩−⟨u′w′⟩). (005, 4.4; unknown)
- semantic gap **semantic_unverified_derivation**: The terms −⟨u′u′⟩, −⟨u′v′⟩, −⟨u′w′⟩ act as frictional stresses caused by turbulence and are called Reynolds stresses; because they are correlations of fluctuations rather than linear functions of the mean velocity gradient, the mean turbulent flow is non-Newtonian. (005, 4.4; unknown)
- audit reason: The item uses verified equations 005, 4.1, 4.2, 4.3 and 4.4. The three flux combinations in the reference answer match verified equation 005 exactly, and the fluctuation terms match 4.4. The public stem states all material preconditions the derivation relies on: constant ρ0 ≠ 0, constant ν, linear averaging commuting with derivatives, idempotence on mean fields, mean-field factorization over the averaging window, zero-mean fluctuations, and sufficient smoothness. The qualitative Reynolds-stress/non-Newtonian conclusion is a standard consequence of the verified flux form and is not overclaimed. No material defect found; the only gap is that Lean semantic review is not_started, so kernel_verified_derivation is recorded false.

### qb3::base1::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.4, 005
- semantic gap **semantic_unverified_derivation**: The three fluctuation terms can be combined with ν∇²⟨u⟩ to give the three grouped flux derivatives. (4.4, 005; unknown)
- audit reason: The item is a deliberately false trap: the grouped flux expression matches kernel-verified equation 005 and the Reynolds-stress terms match equation 4.4, while the reference answer correctly identifies the false conclusion that the mean turbulent flow is Newtonian. The public stem states the key physical preconditions (constant ρ0≠0 and constant ν); the omitted averaging/smoothness hypotheses are standard background for this qualitative trap and do not change the truth of the correction. No material defect was found.

### qb3::base1::tf — pass_with_gaps (trueFalse, 4.1) — coverage: full

- used verified equations: 4.4, 005
- semantic gap **semantic_unverified_derivation**: The fluctuation correlations −⟨u'u'⟩, −⟨u'v'⟩, −⟨u'w'⟩ are the Reynolds stresses and combine with the viscous terms in the flux combinations ∂_x(ν∂_x⟨u⟩−⟨u'u'⟩), etc., so the mean turbulent flow is described as non-Newtonian. (4.4, 005; unknown)
- audit reason: The item's mathematical content is the identification of the three Reynolds-stress terms in the Reynolds-averaged x-momentum equation and their grouping with the viscous terms, which matches kernel-verified equations 4.4 and 005 exactly (signs, factors, and derivative structure). The public statement explicitly states the Boussinesq setting with constant ρ0 ≠ 0 and constant ν, which are the only physical preconditions the claim depends on; the remaining Lean hypotheses (zero-mean fluctuations, linear averaging, smoothness) are standard Reynolds-averaging background not needed to decide this qualitative T/F item. The 'non-Newtonian' characterization is a qualitative textbook label consistent with the verified flux structure, and no overclaim of a Lean-proved derivation is made.

### qb3::base1::sc — pass_with_gaps (singleChoice, 4.1) — coverage: full

- used verified equations: 4.4, 005
- semantic gap **semantic_unverified_derivation**: With constant ν, ν∇²⟨u⟩ = ∂x(ν∂x⟨u⟩)+∂y(ν∂y⟨u⟩)+∂z(ν∂z⟨u⟩); adding the three fluctuation terms term by term gives option B. (4.4, 005; unknown)
- audit reason: The item uses verified equations 4.4 and 005. Option B reproduces the verified flux terms exactly: ∂x(ν∂x⟨u⟩−⟨u′u′⟩)+∂y(ν∂y⟨u⟩−⟨u′v′⟩)+∂z(ν∂z⟨u⟩−⟨u′w′⟩), with the correct pairing of Reynolds-stress components and derivative directions and the correct minus signs. The public stem states constant ρ0≠0 and constant ν, which are the only physical preconditions the formula relies on; the remaining Lean hypotheses are averaging/derivative identities that are definitional background for the Reynolds-averaged equation and do not change the key. Distractors A (wrong signs), C and D (wrong component pairing) are correctly classified by the rationale.

### qb3::base1::mc — pass_with_gaps (multiChoice, 4.1) — coverage: full

- used verified equations: 4.4, 4.1, 4.2
- semantic gap **semantic_unverified_derivation**: The Reynolds stresses are not linear in the mean velocity gradients and do not have the same form as viscous stresses; the mean turbulent flow is non-Newtonian. (4.4; unknown)
- audit reason: The item is a qualitative multiple-choice question about the Reynolds-averaged x-momentum equation. Verified equation 4.4 displays the Reynolds-stress terms -⟨u′u′⟩, -⟨u′v′⟩, -⟨u′w′⟩ alongside the viscous term ν∂⟨u⟩/∂x_i, supporting A and C and refuting B and D. The public stem states the Boussinesq approximation with constant ρ0≠0 and constant ν, which are the material preconditions; the remaining Lean hypotheses are standard averaging/definitional properties not needed to decide the qualitative options. No material defect found.

### c30::qb3::base2 — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.5, 4.6
- audit gap **public_evidence_invalid**: 4.5 hk_c65da2f81ecf u=<u>+u', v=<v>+v', w=<w>+w', with <u'>=<v'>=<w'>=0 and <q'> = 0, so <ab>=<a><b>+<a'b'> for the needed velocity products.
- audit gap **public_evidence_invalid**: 4.5 hk_71bf951e679d Turbulent averaging commutes with temporal and spatial differentiation: <∂q/∂x_i>=∂<q>/∂x_i.
- audit gap **public_evidence_invalid**: 4.6 hk_c52a492dc0ff ⟨q′⟩ = 0 and ⟨q⟩ is independent of the turbulent-fluctuation average, so cross terms such as ⟨⟨a⟩ b′⟩ vanish.
- audit gap **public_evidence_invalid**: 4.6 hk_54cea7e8a904 ⟨∂_t q⟩ = ∂_t⟨q⟩ and ⟨∂_{x_i} F⟩ = ∂_{x_i}⟨F⟩ for the smooth fields involved.
- semantic gap **semantic_unverified_derivation**: Averaging the y- and z-momentum equations in the same way as the x-momentum equation yields a complete set of mean-flow equations in which Reynolds stresses appear systematically as additional turbulent stresses alongside viscous stresses. (4.5, 4.6; unknown)
- audit reason: The item asks for the three viscous-minus-Reynolds-stress flux combinations in the averaged y- and z-momentum equations. These match the kernel-verified expressions in equations 4.5 and 4.6 exactly, including signs and stress components. The public stem states the key preconditions: constant ν, constant ρ0 ≠ 0, Reynolds decomposition with zero-mean fluctuations, averaging commuting with derivatives, and sufficient smoothness. The systematic-extension claim is supported by the source and verified expressions, though the derivation itself is not kernel-verified because semantic review is not_started; this is a gap, not a material defect.

### qb3::base2::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.5, 4.6
- semantic gap **semantic_unverified_derivation**: The displayed flux combinations are the Reynolds-stress contributions in the averaged y- and z-momentum equations, so the statement that there are no Reynolds-stress contributions beyond them is false. (4.5, 4.6; unknown)
- audit reason: The item is a trap counterexample whose corrected claim is that the displayed flux combinations are precisely the Reynolds-stress contributions. Verified equations 4.5 and 4.6 contain exactly those combinations with the stated signs, and the public stem states the key Boussinesq/constant-ν/ρ0≠0 conditions. The remaining unstated averaging/smoothness hypotheses are not material because the item only identifies terms already displayed in the verified equations and does not assert a new derivation. No material defect found.

### qb3::base2::tf — pass_with_gaps (trueFalse, 4.1) — coverage: full

- used verified equations: 4.4, 4.5, 4.6
- audit gap **public_evidence_invalid**: 4.4 hk_3190af1ba21a v = ⟨v⟩ + v′ and w = ⟨w⟩ + w′, in addition to u = ⟨u⟩ + u′.
- audit gap **public_evidence_invalid**: 4.4 hk_86e8d7376c53 ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0.
- audit gap **public_evidence_invalid**: 4.4 hk_eed80174a302 The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a.
- audit gap **public_evidence_invalid**: 4.4 hk_b178b0deffcc The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist.
- audit gap **public_evidence_invalid**: 4.5 hk_f950f0c28b7d Angle brackets denote averaging over turbulent fluctuations.
- audit gap **public_evidence_invalid**: 4.5 hk_c65da2f81ecf u=<u>+u', v=<v>+v', w=<w>+w', with <u'>=<v'>=<w'>=0 and <q'> = 0, so <ab>=<a><b>+<a'b'> for the needed velocity products.
- audit gap **public_evidence_invalid**: 4.5 hk_71bf951e679d Turbulent averaging commutes with temporal and spatial differentiation: <∂q/∂x_i>=∂<q>/∂x_i.
- audit gap **public_evidence_invalid**: 4.5 hk_a55e27089a48 The kinematic viscosity coefficient ν is spatially constant.
- audit gap **public_evidence_invalid**: 4.6 hk_c52a492dc0ff ⟨q′⟩ = 0 and ⟨q⟩ is independent of the turbulent-fluctuation average, so cross terms such as ⟨⟨a⟩ b′⟩ vanish.
- audit gap **public_evidence_invalid**: 4.6 hk_54cea7e8a904 ⟨∂_t q⟩ = ∂_t⟨q⟩ and ⟨∂_{x_i} F⟩ = ∂_{x_i}⟨F⟩ for the smooth fields involved.
- audit gap **public_evidence_invalid**: 4.6 hk_226c479bf7de Linear terms such as f_*u, ∂p/∂z, and ρ average by replacing each field by its mean.
- audit gap **public_evidence_invalid**: 4.6 hk_39efa167d404 ν is spatially constant (or moved inside each derivative by the displayed flux convention), so ν∇²⟨w⟩ can be written as ∂_x(ν∂_x⟨w⟩) + ∂_y(ν∂_y⟨w⟩) + ∂_z(ν∂_z⟨w⟩).
- audit gap **public_evidence_invalid**: 4.6 hk_63014750b705 ρ0 ≠ 0 and the Boussinesq reference-density normalization applies to the pressure-gradient term.
- semantic gap **semantic_unverified_derivation**: Averaging the y- and z-momentum equations over turbulent fluctuations yields mean-flow equations whose flux terms have the same viscous-minus-Reynolds-stress structure as the averaged x-momentum equation. (4.4, 4.5, 4.6; unknown)
- audit reason: The T/F statement asserts only a structural consistency: the averaged y- and z-momentum flux terms have the same viscous-minus-Reynolds-stress form as the averaged x-momentum equation. The kernel-verified equations 4.4, 4.5, and 4.6 confirm exactly this structure (∂_i(ν∂_i⟨v⟩−⟨u'_i v'⟩) and ∂_i(ν∂_i⟨w⟩−⟨u'_i w'⟩)), and the rationale's expressions match. The public assumptions state the needed preconditions (constant ν, ρ0≠0, Reynolds decomposition with zero-mean fluctuations, linear averaging commuting with derivatives, sufficient smoothness). No material missing precondition, wrong expression, or overclaim was found; the only gap is that the Lean derivations are not semantically reviewed, which is a pass_with_gaps evidence note rather than a defect.

### qb3::base2::sc — fail (singleChoice, 4.1) — coverage: full

- used verified equations: 4.5
- **material/missing_premise**: The public stem states only Boussinesq, constant ρ0≠0, and constant ν. It does not state the Reynolds decomposition with zero-mean fluctuations, that averaging commutes with derivatives, incompressibility, or sufficient smoothness, all of which the verified equation 4.5 and its required hypotheses rely on under the strict Chapter 4 pilot policy. → fix: Add to the public stem: Reynolds decomposition u=⟨u⟩+u′ etc. with zero-mean fluctuations, averaging linear and commuting with time/spatial derivatives, incompressibility ∂u/∂x+∂v/∂y+∂w/∂z=0, and sufficient smoothness for the displayed derivatives.
- **material/missing_premise**: Required Lean hypothesis (h322) not stated in public text for (4.5): Angle brackets denote averaging over turbulent fluctuations. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h322) not stated in public text for (4.5): u=<u>+u', v=<v>+v', w=<w>+w', with <u'>=<v'>=<w'>=0 and <q'> = 0, so <ab>=<a><b>+<a'b'> for the needed velocity products. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hdvdt) not stated in public text for (4.5): Turbulent averaging commutes with temporal and spatial differentiation: <∂q/∂x_i>=∂<q>/∂x_i. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hdvdt) not stated in public text for (4.5): d/dt = ∂/∂t + u∂/∂x + v∂/∂y + w∂/∂z. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hclose) not stated in public text for (4.5): ∂u/∂x + ∂v/∂y + ∂w/∂z = 0. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- suggested fix: State in the public stem: 'Assume Reynolds decomposition with zero-mean fluctuations, linear averaging that commutes with time and spatial derivatives, incompressibility, and sufficient smoothness for the displayed derivatives.'
- audit reason: Option A exactly matches the three flux-divergence terms of the kernel-verified equation 4.5, and the key/rationale correctly classify the distractors. However, under the strict Chapter 4 pilot policy the public stem omits several required hypotheses of equation 4.5 (Reynolds decomposition with zero-mean fluctuations, averaging commuting with derivatives, incompressibility, and sufficient smoothness), which are material missing preconditions.

### qb3::base2::mc — pass_with_gaps (multiChoice, 4.1) — coverage: full

- used verified equations: 4.5, 4.6
- semantic gap **semantic_unverified_derivation**: The x-direction flux in the averaged z-momentum equation is −⟨u′w′⟩, so option D's −⟨u′u′⟩ is incorrect. (4.6; unknown)
- audit reason: The item's options are read directly off the kernel-verified averaged equations 4.5 and 4.6: A and B match the x- and y-flux terms of 4.5, C matches the z-flux term of 4.6, and D is correctly rejected because the x-flux in 4.6 is −⟨u′w′⟩ rather than −⟨u′u′⟩. The public stem states the two preconditions the flux grouping actually depends on (constant ρ0 ≠ 0 and constant ν), and the remaining Lean hypotheses (Reynolds decomposition, averaging commutation, smoothness) are standard background for the already-displayed averaged equations and do not affect which flux combinations appear. No expression mismatch, key ambiguity, or overclaim was found.

### c30::qb4::base — pass_with_gaps (qa, 4.1) — coverage: full

- used verified equations: 4.5, 4.6, 4.2, 4.1
- semantic gap **semantic_unverified_derivation**: Averaging the y-momentum equation term by term and using the Reynolds product identity gives the displayed averaged y-momentum equation with Reynolds stresses −⟨u′v′⟩, −⟨v′v′⟩, −⟨v′w′⟩ grouped with the viscous fluxes. (4.5, 4.2, 4.1; unknown)
- semantic gap **semantic_unverified_derivation**: Averaging the z-momentum equation and using the Reynolds product identity gives the displayed averaged z-momentum equation with Reynolds stresses −⟨u′w′⟩, −⟨v′w′⟩, −⟨w′w′⟩ grouped with the viscous fluxes. (4.6, 4.2, 4.1; unknown)
- audit reason: The item's averaged y- and z-momentum equations match the kernel-verified records 4.5 and 4.6 term-for-term, including the Coriolis, pressure-gradient, buoyancy, viscous and Reynolds-stress terms, and the stated Reynolds product identity matches 4.2. The public stem explicitly states incompressibility, constant ρ0≠0, constant ν, the Reynolds decomposition with zero-mean fluctuations, linearity and derivative-commutation of the averaging operator, the mean-field factorization ⟨⟨a⟩b′⟩=0, and sufficient differentiability, covering all relevant source-unclear hypotheses. The derivation is source-supported and the target expressions are kernel-verified, though semantic review of the derivations is not_started, which is a gap rather than a defect.

### c30::qb4::trap — pass_with_gaps (counterexample, 4.1) — coverage: full

- used verified equations: 4.5
- audit gap **public_evidence_invalid**: 4.5 hk_f8da2af87289 d/dt = ∂/∂t + u∂/∂x + v∂/∂y + w∂/∂z.
- audit gap **public_evidence_invalid**: 4.5 hk_3349f567543c ∂u/∂x + ∂v/∂y + ∂w/∂z = 0.
- semantic gap **semantic_unverified_derivation**: Averaging the y-momentum equation and applying <ab>=<a><b>+<a'b'> to uv, vv, wv yields three Reynolds-stress divergences, not one. (4.5; unknown)
- audit reason: This is an intentional trap item: the stem's single-divergence claim is false, and the reference answer's correction (three Reynolds-stress divergences grouped with viscous fluxes) matches verified equation 4.5 exactly. All relevant preconditions (incompressibility, Boussinesq with rho_0 != 0, constant nu, Reynolds decomposition with zero-mean fluctuations, linear averaging commuting with derivatives, the product-average identity, and sufficient differentiability) are stated in the public stem. No material missing premise, wrong expression, or overclaim was found; the only gap is that the derivation is not semantically reviewed, which does not fail the item.

### c30::qb4::tf — fail (trueFalse, 4.1) — coverage: full

- used verified equations: 4.6, 4.2, 4.1
- **material/missing_premise**: The public statement does not state sufficient differentiability/smoothness of the averaged and fluctuating fields, although the derivation (averaging commuting with derivatives and differentiating the Reynolds-stress products) relies on it; under the strict Chapter 4 pilot policy this is a material missing precondition. → fix: Add to the statement: 'and the averaged and fluctuating velocity fields are sufficiently differentiable for the displayed derivatives to exist.'
- semantic gap **semantic_unverified_derivation**: Averaging the z-momentum equation and applying the product-average rule to uw, vw, and ww produces the covariances ⟨u′w′⟩, ⟨v′w′⟩, and ⟨w′w′⟩, giving the three Reynolds-stress terms −∂x⟨u′w′⟩, −∂y⟨v′w′⟩, −∂z⟨w′w′⟩. (4.6, 4.2, 4.1; unknown)
- suggested fix: Append to the statement: 'and the averaged and fluctuating velocity fields are sufficiently differentiable for the displayed derivatives to exist.'
- audit reason: The item's mathematical content matches kernel-verified equation (4.6): the averaged z-momentum equation indeed contains −∂x⟨u′w′⟩, −∂y⟨v′w′⟩, and −∂z⟨w′w′⟩, and the product-average rule (4.2) and decomposition (4.1) are correctly invoked. All physical and averaging preconditions (incompressibility, Boussinesq with ρ0≠0, constant ν, zero-mean fluctuations, linear averaging commuting with derivatives, product-average rule) are stated publicly. However, the public statement omits the sufficient-differentiability condition that the derivation relies on, which is material under the strict Chapter 4 pilot policy. The derivation is source-supported but not kernel-verified as a derivation (semantic_status not_started), which is a gap rather than a defect.

### c30::qb4::sc — pass_with_gaps (singleChoice, 4.1) — coverage: full

- used verified equations: 4.5, 4.2, 4.1
- semantic gap **semantic_unverified_derivation**: Averaging the y-momentum equation splits ⟨uv⟩, ⟨vv⟩, ⟨wv⟩ into mean products plus ⟨u′v′⟩, ⟨v′v′⟩, ⟨v′w′⟩, and moving the covariances to the right-hand side gives option A. (4.5, 4.2, 4.1; unknown)
- audit reason: The item asks which Reynolds-stress terms appear in the averaged y-momentum equation. Kernel-verified equation 4.5 contains exactly −∂x⟨u′v′⟩, −∂y⟨v′v′⟩, −∂z⟨v′w′⟩, matching keyed option A, and the stem publicly states incompressibility, constant ρ0≠0, constant ν, the Reynolds decomposition with zero-mean fluctuations, linear averaging commuting with derivatives, and the product-average identity. Distractors B and C correspond to the z- and x-equations and D omits two terms, so the key is unique. The only unstated item is sufficient differentiability, which is a standard smoothness caveat and not material to identifying the stress terms.

### c30::qb4::mc — pass_with_gaps (multiChoice, 4.1) — coverage: full

- used verified equations: 4.5, 4.6
- semantic gap **semantic_unverified_derivation**: The y-equation has covariances ⟨u'v'⟩, ⟨v'v'⟩, and ⟨v'w'⟩, so A is true and D is false; the z-equation has covariances ⟨u'w'⟩, ⟨v'w'⟩, and ⟨w'w'⟩, so C is true and B is false. (4.5, 4.6; unknown)
- audit reason: The item uses the kernel-verified averaged y- and z-momentum equations 4.5 and 4.6. Options A and C match the Reynolds-stress terms $-\partial_y\langle v'v'\rangle$ and $-\partial_z\langle w'w'\rangle$ exactly, while B and D are correctly identified as false because they assign the wrong covariance components. The public stem states the decisive physical and averaging preconditions, including incompressibility, constant $\rho_0\neq0$, constant $\nu$, zero-mean fluctuations, derivative commutation, and the product-average identity. No material defect was found; the only unstated condition is sufficient differentiability, which is a minor technical caveat and does not affect the keyed classification.

### c31::qb1::base — pass_with_gaps (qa, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- audit gap **public_evidence_invalid**: 4.7a hk_1f79a34a2bda \nu\partial u/\partial x - \langle u'u'\rangle = \mathcal{A}\,\partial u/\partial x, \quad \nu\partial u/\partial y - \langle u'v'\rangle = \mathcal{A}\,\partial u/\partial y, \quad \nu\partial u/\partial z - \langle u'w'\rangle = \nu_E\,\partial u/\partial z.
- audit gap **public_evidence_invalid**: 4.7b hk_716be42581f0 The total molecular-plus-Reynolds y-momentum stresses are parameterized as \nu\partial\langle v\rangle/\partial x-\langle u'v'\rangle = A\partial\langle v\rangle/\partial x, \nu\partial\langle v\rangle/\partial y-\langle v'v'\rangle = A\partial\langle v\rangle/\partial y, and \nu\partial\langle v\rangle/\partial z-\langle v'w'\rangle = \nu_E\partial\langle v\rangle/\partial z.
- audit gap **public_evidence_invalid**: 4.7c hk_6829c4de4586 \nu\partial_x\langle w\rangle-\langle u'w'\rangle \;\widehat{=}\; \mathcal{A}\partial_x\langle w\rangle, \quad \nu\partial_y\langle w\rangle-\langle v'w'\rangle \;\widehat{=}\; \mathcal{A}\partial_y\langle w\rangle, \quad \nu\partial_z\langle w\rangle-\langle w'w'\rangle \;\widehat{=}\; \nu_E\partial_z\langle w\rangle.
- audit gap **public_evidence_invalid**: 4.8 hk_bcc5f1ae2f32 In the density equation, molecular diffusion of heat and salt is replaced by dispersion due to unresolved turbulent and subgrid motions.
- audit gap **public_evidence_invalid**: 4.8 hk_59fa7f583701 Turbulent density fluxes are represented by a gradient closure: q_x = -A rho_x, q_y = -A rho_y, q_z = -kappa_E rho_z.
- semantic gap **semantic_unverified_derivation**: Because the model grid cannot resolve motions shorter than the mesh size, unresolved turbulent and sub-grid motions must be represented through sub-grid scale parameterization so that their aggregate effect on the larger resolved flow is included. (4.7a, 4.7b, 4.7c, 4.8, 4.10; unknown)
- semantic gap **semantic_unverified_derivation**: Their primary effect is dissipation, so the simplest closure replaces the molecular viscosity ν by a much larger eddy viscosity defined in terms of turbulence and grid properties; this super-viscosity represents the Reynolds stresses and unresolved motions, following the crude approach first proposed by Boussinesq. (4.7a, 4.7b, 4.7c, 4.8, 4.10; unknown)
- audit reason: The item is purely qualitative: it asks why finite resolution requires sub-grid parameterization and describes the simplest Boussinesq-type eddy-viscosity closure. Its claims are consistent with the kernel-verified eddy-viscosity momentum equations (4.7a–c), the eddy-diffusivity density flux divergence (4.8), and the Smagorinsky grid-based eddy coefficient (4.10); no explicit formula is asserted, so no expression mismatch arises. The relevant closure hypotheses (eddy-viscosity replacement of molecular viscosity, gradient closure, grid dimensions) are stated in the public stem. Lean derivations are not semantically reviewed (not_started), so kernel_verified_derivation is false, but the item does not overclaim a Lean-proved derivation; this is a semantic/evidence gap only, not a material defect.

### c31::qb1::trap — pass_with_gaps (counterexample, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- semantic gap **semantic_unverified_derivation**: The simplest sub-grid closure replaces molecular viscosity ν by a much larger eddy viscosity defined in terms of turbulence and grid properties, not a smaller molecular-property coefficient. (4.7a, 4.7b, 4.7c, 4.8, 4.10; unknown)
- audit reason: This is a deliberately false trap item: the stem asserts the eddy viscosity is much smaller than ν and molecular-only, and the reference answer correctly rejects it. The correction is consistent with the kernel-verified equations 4.7a–c (eddy coefficients A, ν_E replacing molecular ν), 4.8 (eddy diffusivity replacing molecular diffusion) and 4.10 (Smagorinsky A defined from grid dimensions Δx, Δy and velocity gradients, i.e. turbulence and grid properties). No formula-level claim is asserted by the item, so no missing denominator/range precondition is material; the only gap is that the qualitative derivation is not kernel-verified (semantic_status not_started), which is a coverage gap rather than a defect.

### c31::qb1::tf — pass_with_gaps (trueFalse, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- semantic gap **semantic_unverified_derivation**: The simplest sub-grid scale closure replaces molecular viscosity ν by a much larger eddy viscosity defined in terms of turbulence and grid properties. (4.7a, 4.7b, 4.7c, 4.8, 4.10; unknown)
- audit reason: The item is a qualitative true/false statement about the simplest sub-grid scale closure replacing molecular viscosity with eddy viscosity defined from turbulence and grid properties. Verified equations 4.7a–c, 4.8, and 4.10 all support this claim: the momentum and density equations use eddy viscosities/diffusivities, and 4.10 explicitly defines A from grid dimensions and velocity gradients. No expression mismatch, missing material precondition, or overclaim was found; the statement does not assert a specific formula or derivation that would require additional public preconditions.

### c31::qb1::sc — pass_with_gaps (singleChoice, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- audit gap **public_evidence_invalid**: 4.7a hk_1f79a34a2bda \nu\partial u/\partial x - \langle u'u'\rangle = \mathcal{A}\,\partial u/\partial x, \quad \nu\partial u/\partial y - \langle u'v'\rangle = \mathcal{A}\,\partial u/\partial y, \quad \nu\partial u/\partial z - \langle u'w'\rangle = \nu_E\,\partial u/\partial z.
- audit gap **public_evidence_invalid**: 4.7b hk_716be42581f0 The total molecular-plus-Reynolds y-momentum stresses are parameterized as \nu\partial\langle v\rangle/\partial x-\langle u'v'\rangle = A\partial\langle v\rangle/\partial x, \nu\partial\langle v\rangle/\partial y-\langle v'v'\rangle = A\partial\langle v\rangle/\partial y, and \nu\partial\langle v\rangle/\partial z-\langle v'w'\rangle = \nu_E\partial\langle v\rangle/\partial z.
- audit gap **public_evidence_invalid**: 4.7c hk_6829c4de4586 \nu\partial_x\langle w\rangle-\langle u'w'\rangle \;\widehat{=}\; \mathcal{A}\partial_x\langle w\rangle, \quad \nu\partial_y\langle w\rangle-\langle v'w'\rangle \;\widehat{=}\; \mathcal{A}\partial_y\langle w\rangle, \quad \nu\partial_z\langle w\rangle-\langle w'w'\rangle \;\widehat{=}\; \nu_E\partial_z\langle w\rangle.
- semantic gap **semantic_unverified_derivation**: The simplest sub-grid closure replaces molecular viscosity ν by a much larger eddy viscosity defined in terms of turbulence and grid properties (option B), rather than ignoring unresolved motions (A), shrinking ν (C), or using a parameter-independent viscosity (D). (4.7a, 4.7b, 4.7c, 4.8, 4.10; unknown)
- audit reason: The item is a qualitative single-choice question about the simplest sub-grid closure. Its keyed option B (molecular viscosity replaced by a much larger eddy viscosity defined from turbulence and grid properties) is exactly what the kernel-verified records show: 4.7a–c replace molecular stress by anisotropic eddy-viscosity stress divergences, 4.8 gives the analogous eddy-diffusivity closure, and 4.10 makes the dependence on grid dimensions Δx, Δy and resolved velocity gradients explicit. Distractors A, C and D are correctly classified as false by the rationale. No expression mismatch, no key ambiguity, and no material missing precondition (the item is qualitative and does not rely on incompressibility, ρ0≠0, or the buoyancy term). The only gap is that the Lean derivations are not semantically reviewed and assume the closure hypotheses, so kernel_verified_derivation is false; this is a harness-tracked evidence gap, not a defect in the item.

### c31::qb1::mc — pass_with_gaps (multiChoice, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- audit gap **public_evidence_invalid**: 4.8 hk_bcc5f1ae2f32 In the density equation, molecular diffusion of heat and salt is replaced by dispersion due to unresolved turbulent and subgrid motions.
- semantic gap **semantic_unverified_derivation**: The simplest sub-grid closure replaces molecular viscosity ν by a much larger eddy viscosity defined in terms of turbulence and grid properties. (4.7a, 4.7b, 4.7c, 4.10; unknown)
- semantic gap **semantic_unverified_derivation**: The primary effect of unresolved turbulence and sub-grid motions is dissipation. (4.8; unknown)
- audit reason: The item is a qualitative multiple-choice question about sub-grid parameterization. Its keyed options A, B, and C are consistent with the verified eddy-viscosity momentum equations (4.7a–c), the eddy-diffusive density equation (4.8), and the Smagorinsky-type eddy coefficient (4.10); option D is correctly identified as false. No keyed option contradicts a verified expression, and the missing formal hypotheses are not used by the qualitative claims. The only gap is that the Lean records are not semantically reviewed, so the qualitative derivations are source-supported but not kernel-verified derivations.

### c31::qb2::base1 — pass_with_gaps (qa, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- audit gap **public_evidence_invalid**: 4.7a hk_cb06f584e10e The spatially variable coefficients \mathcal{A} and \nu_E are differentiated together with the velocity gradients rather than pulled outside the derivatives.
- audit gap **public_evidence_invalid**: 4.7b hk_f522a0ebf90d The eddy viscosities are kept inside the spatial derivatives, giving \partial_x(A\partial_x v), \partial_y(A\partial_y v), and \partial_z(\nu_E\partial_z v).
- audit gap **public_evidence_invalid**: 4.7c hk_74d2cd776daa The eddy viscosities are differentiated together with the fluxes rather than held fixed outside the derivatives.
- audit gap **public_evidence_invalid**: 4.10 hk_59db45c57857 \Delta x and \Delta y are the local grid dimensions.
- semantic gap **semantic_unverified_derivation**: $\mathcal{A}$ is expected to be significantly larger than $\nu_E$ because horizontal unresolved motions and mesh spacing span much longer distances than vertical ones. (4.7a, 4.7b, 4.7c, 4.10; unknown)
- semantic gap **semantic_unverified_derivation**: $\mathcal{A}$ and $\nu_E$ should be expected to exhibit spatial variations rather than being constants. (4.7a, 4.7b, 4.7c, 4.10; unknown)
- audit reason: The item is a qualitative question about anisotropic eddy viscosities. Its coefficient naming matches verified equations 4.7a–4.7c, and its spatial-variability claim is supported by verified 4.10, which makes $\mathcal{A}$ depend on local grid dimensions and velocity gradients. The item does not assert a formula-level derivation or rely on unverified equations; the only gap is that the qualitative $\mathcal{A}\gg\nu_E$ and spatial-variability claims are not kernel-verified derivations, which is a semantic-evidence gap rather than a material defect.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8, 4.10
- audit gap **public_evidence_invalid**: 4.7a hk_cb06f584e10e The spatially variable coefficients \mathcal{A} and \nu_E are differentiated together with the velocity gradients rather than pulled outside the derivatives.
- audit gap **public_evidence_invalid**: 4.7b hk_f522a0ebf90d The eddy viscosities are kept inside the spatial derivatives, giving \partial_x(A\partial_x v), \partial_y(A\partial_y v), and \partial_z(\nu_E\partial_z v).
- audit gap **public_evidence_invalid**: 4.7c hk_74d2cd776daa The eddy viscosities are differentiated together with the fluxes rather than held fixed outside the derivatives.
- audit gap **public_evidence_invalid**: 4.10 hk_59db45c57857 \Delta x and \Delta y are the local grid dimensions.
- semantic gap **semantic_unverified_derivation**: The eddy viscosities are spatially varying (depend on local flow properties and grid dimensions) and therefore cannot be pulled outside the spatial derivatives; the momentum budget must be written as stress divergences \partial_x(A\partial_x u), etc. (4.7a, 4.7b, 4.7c, 4.10; unknown)
- audit reason: This is a deliberately false trap item: the displayed statement (coefficients constant and pulled outside derivatives) is intentionally wrong, and the reference answer's correction matches the kernel-verified 4.7a/b/c stress-divergence form with A horizontal and nu_E vertical inside the derivatives, plus the spatially varying Smagorinsky coefficient 4.10. No material missing precondition affects the item's claim, since it does not derive the advective form or use the buoyancy/density equations. The only gap is that the Lean derivations are not semantically reviewed, which is a coverage note, not a defect.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.8
- semantic gap **semantic_unverified_derivation**: In an anisotropic grid, $\mathcal{A}$ is expected to be significantly larger than $\nu_E$ because horizontal unresolved motions and mesh spacing span longer distances than vertical ones. (4.7a, 4.7b, 4.7c, 4.8; unknown)
- audit reason: The item is a qualitative true/false statement about the anisotropic eddy-viscosity split, which is exactly what verified equations 4.7a–c (and 4.8 for the density analogue) encode: $\mathcal{A}$ multiplies horizontal stress divergences and $\nu_E$ the vertical one. The statement's expression matches the verified formulas, and the public statement itself supplies the anisotropic-grid and longer-horizontal-scale premises the claim relies on. The magnitude ordering $\mathcal{A}\gg\nu_E$ is a textbook scale argument rather than a kernel-verified inequality, so the derivation is source-supported but not Lean-proved; this is a gap, not a defect, and no material missing precondition or overclaim was found.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.10
- audit gap **public_evidence_invalid**: 4.7a hk_cb06f584e10e The spatially variable coefficients \mathcal{A} and \nu_E are differentiated together with the velocity gradients rather than pulled outside the derivatives.
- audit gap **public_evidence_invalid**: 4.7b hk_f522a0ebf90d The eddy viscosities are kept inside the spatial derivatives, giving \partial_x(A\partial_x v), \partial_y(A\partial_y v), and \partial_z(\nu_E\partial_z v).
- audit gap **public_evidence_invalid**: 4.7c hk_74d2cd776daa The eddy viscosities are differentiated together with the fluxes rather than held fixed outside the derivatives.
- audit gap **public_evidence_invalid**: 4.10 hk_59db45c57857 \Delta x and \Delta y are the local grid dimensions.
- semantic gap **semantic_unverified_derivation**: $\mathcal{A}$ is significantly larger than $\nu_E$ because horizontal unresolved motions and mesh spacing span longer distances. (4.7a, 4.7b, 4.7c, 4.10; unknown)
- semantic gap **semantic_unverified_derivation**: Both coefficients may vary spatially because they depend on local flow properties and grid dimensions. (4.7a, 4.7b, 4.7c, 4.10; unknown)
- audit reason: The item uses the verified anisotropic momentum equations (4.7a–4.7c) and the verified Smagorinsky formula (4.10). These support the keyed distinction between horizontal $\mathcal{A}$ and vertical $\nu_E$, the qualitative inequality $\mathcal{A}\gg\nu_E$, and spatial variability through local flow properties and grid dimensions. No material missing precondition or key contradiction was found; the derivation of the inequality is source-supported but not kernel-verified, which is a gap rather than a defect.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c, 4.10
- audit gap **public_evidence_invalid**: 4.7a hk_cb06f584e10e The spatially variable coefficients \mathcal{A} and \nu_E are differentiated together with the velocity gradients rather than pulled outside the derivatives.
- audit gap **public_evidence_invalid**: 4.7b hk_f522a0ebf90d The eddy viscosities are kept inside the spatial derivatives, giving \partial_x(A\partial_x v), \partial_y(A\partial_y v), and \partial_z(\nu_E\partial_z v).
- audit gap **public_evidence_invalid**: 4.7c hk_74d2cd776daa The eddy viscosities are differentiated together with the fluxes rather than held fixed outside the derivatives.
- audit gap **public_evidence_invalid**: 4.10 hk_59db45c57857 \Delta x and \Delta y are the local grid dimensions.
- semantic gap **semantic_unverified_derivation**: \mathcal{A} is expected to be significantly larger than \nu_E because horizontal unresolved motions and mesh spacing span longer distances. (4.7a, 4.7b, 4.7c, 4.10; unknown)
- semantic gap **semantic_unverified_derivation**: \mathcal{A} and \nu_E may vary spatially because they depend on local flow properties and grid dimensions. (4.7a, 4.7b, 4.7c, 4.10; unknown)
- audit reason: The item is a qualitative multiple-choice question about the anisotropic eddy viscosities. The verified momentum equations 4.7a–4.7c establish the horizontal \mathcal{A} versus vertical \nu_E split, and the verified Smagorinsky formula 4.10 establishes dependence on local grid dimensions and velocity gradients, supporting spatial variability. The keyed options A and C are correct, while B and D are correctly rejected; no material missing precondition or expression mismatch was found.

### c31::qb2::base2 — pass_with_gaps (qa, 4.2) — coverage: full

- used verified equations: 4.7a
- semantic gap **semantic_unverified_derivation**: Because the momentum budget is built from stress differentials acting as forces, the eddy closure must be written as the divergence of a stress, so spatially varying coefficients stay inside the first derivatives, giving \partial_x(\mathcal{A}\partial_x u)+\partial_y(\mathcal{A}\partial_y u)+\partial_z(\nu_E\partial_z u) on the right-hand side of (4.7a). (4.7a; unknown)
- audit reason: The item uses only verified equation 4.7a, and its stated diffusion terms \partial_x(\mathcal{A}\partial_x u)+\partial_y(\mathcal{A}\partial_y u)+\partial_z(\nu_E\partial_z u) match the kernel-verified raw_latex exactly, including the anisotropic coefficients and their placement inside the first derivatives. All five required hypotheses of 4.7a (mean incompressibility, the anisotropic closure, retention of spatially varying coefficients inside derivatives, and the dropping of averaging brackets) are stated verbatim in the public stem, so no material precondition is missing. The derivation claim (stress divergence forces the coefficients inside the derivatives) is supported by the source and the Lean derivation summary, though not kernel-verified as a derivation because semantic review is not_started; that is an evidence gap, not a defect. No overclaim, key ambiguity, or expression error was found.

### qb2::base2::trap — pass_with_gaps (counterexample, 4.2) — coverage: full

- used verified equations: 4.7a, 4.7b, 4.7c
- audit gap **public_evidence_invalid**: 4.7a hk_1f79a34a2bda \nu\partial u/\partial x - \langle u'u'\rangle = \mathcal{A}\,\partial u/\partial x, \quad \nu\partial u/\partial y - \langle u'v'\rangle = \mathcal{A}\,\partial u/\partial y, \quad \nu\partial u/\partial z - \langle u'w'\rangle = \nu_E\,\partial u/\partial z.
- audit gap **public_evidence_invalid**: 4.7a hk_cb06f584e10e The spatially variable coefficients \mathcal{A} and \nu_E are differentiated together with the velocity gradients rather than pulled outside the derivatives.
- audit gap **public_evidence_invalid**: 4.7b hk_716be42581f0 The total molecular-plus-Reynolds y-momentum stresses are parameterized as \nu\partial\langle v\rangle/\partial x-\langle u'v'\rangle = A\partial\langle v\rangle/\partial x, \nu\partial\langle v\rangle/\partial y-\langle v'v'\rangle = A\partial\langle v\rangle/\partial y, and \nu\partial\langle v\rangle/\partial z-\langle v'w'\rangle = \nu_E\partial\langle v\rangle/\partial z.
- audit gap **public_evidence_invalid**: 4.7b hk_f522a0ebf90d The eddy viscosities are kept inside the spatial derivatives, giving \partial_x(A\partial_x v), \partial_y(A\partial_y v), and \partial_z(\nu_E\partial_z v).
- audit gap **public_evidence_invalid**: 4.7c hk_6829c4de4586 \nu\partial_x\langle w\rangle-\langle u'w'\rangle \;\widehat{=}\; \mathcal{A}\partial_x\langle w\rangle, \quad \nu\partial_y\langle w\rangle-\langle v'w'\rangle \;\widehat{=}\; \mathcal{A}\partial_y\langle w\rangle, \quad \nu\partial_z\langle w\rangle-\langle w'w'\rangle \;\widehat{=}\; \nu_E\partial_z\langle w\rangle.
- audit gap **public_evidence_invalid**: 4.7c hk_74d2cd776daa The eddy viscosities are differentiated together with the fluxes rather than held fixed outside the derivatives.
- semantic gap **semantic_unverified_derivation**: Pulling spatially varying eddy coefficients outside the derivatives is incorrect; the diffusion terms must be written as stress divergences $\partial_x(\mathcal{A}\,\partial u/\partial x)+\partial_y(\mathcal{A}\,\partial u/\partial y)+\partial_z(\nu_E\,\partial u/\partial z)$, differing by terms proportional to $\partial_x\mathcal{A}$, $\partial_y\mathcal{A}$, and $\partial_z\nu_E$. (4.7a, 4.7b, 4.7c; unknown)
- audit reason: This is an intentionally false trap item: the displayed pulled-out form is the trap, and the reference answer's corrected stress-divergence expression matches the kernel-verified 4.7a–4.7c diffusion terms exactly. The public stem states the three material preconditions the correction relies on (stress-differential momentum budget, spatially varying $\mathcal{A}$ and $\nu_E$, downgradient eddy-viscosity closure), and the product-rule explanation of the omitted $\partial_x\mathcal{A}$, $\partial_y\mathcal{A}$, $\partial_z\nu_E$ terms is correct. Hypotheses belonging only to the advective conversion, buoyancy term, or bracket-renaming are not used by the item and are marked non-applicable. No material defect found; the only gap is that the Lean derivations are not semantically reviewed, which does not fail the item.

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
- semantic gap **semantic_unverified_derivation**: The horizontal diffusion terms are ∂x(A ∂u_i/∂x)+∂y(A ∂u_i/∂y), the vertical term is ∂z(ν_E ∂u_i/∂z), spatially varying coefficients cannot be pulled outside the derivatives, and averaged quantities are written without angle brackets. (4.7a, 4.7b, 4.7c; unknown)
- audit reason: The item uses the kernel-verified equations 4.7a–c. Options A and B match the verified anisotropic stress-divergence terms with A horizontal and ν_E vertical, option C is correctly rejected because spatially varying coefficients must remain inside the derivatives, and option D matches the verified convention of dropping angle brackets. The unused incompressibility and buoyancy hypotheses do not affect the classification of the options.

### c31::qb3::base — pass_with_gaps (qa, 4.2) — coverage: full

- used verified equations: 4.8, 4.9
- semantic gap **semantic_unverified_derivation**: Substituting the gradient closure into D rho/Dt = -div q_disp gives the density equation with RHS partial_x(A rho_x)+partial_y(A rho_y)+partial_z(kappa_E rho_z), i.e. equation (4.8). (4.8; unknown)
- semantic gap **semantic_unverified_derivation**: The linear continuity equation (4.9) is not modified by the eddy-diffusion closure and remains unchanged. (4.9; unknown)
- audit reason: The item uses verified equations 4.8 and 4.9. Its stated RHS for the density equation matches the verified 4.8 flux-divergence expression exactly (A horizontal, kappa_E vertical, coefficients inside derivatives), and it quotes 4.9 verbatim while correctly stating continuity is unchanged. All source-unclear hypotheses for 4.8 (baseline advective balance, gradient closure, A = horizontal eddy viscosity, kappa_E distinct from nu_E) are stated in the public stem. The derivation claims are source-supported and expression-verified; Lean semantic review is not_started so kernel derivation credit is withheld, which is a gap rather than a defect.

### c31::qb3::trap — pass_with_gaps (counterexample, 4.2) — coverage: full

- used verified equations: 4.8, 4.9
- semantic gap **semantic_unverified_derivation**: The vertical term in the density equation is \partial_z(\kappa_E \partial\rho/\partial z), not \partial_z(\nu_E \partial\rho/\partial z), while the horizontal terms use A and the linear continuity equation is unchanged. (4.8, 4.9; unknown)
- audit reason: This is a deliberately false trap item: the trap's use of nu_E in the vertical density term is intentionally wrong, and the reference answer's correction exactly matches kernel-verified equation 4.8 (A horizontally, kappa_E vertically), with the continuity claim matching verified 4.9. The item's key and rationale correctly identify the single false premise and correctly state that the horizontal coefficient and continuity equation are unchanged. No material missing precondition or overclaim was found; the only gap is that the Lean derivation records are not semantically reviewed, which is a coverage gap rather than a defect.

### c31::qb3::sc — pass_with_gaps (singleChoice, 4.2) — coverage: full

- used verified equations: 4.8
- semantic gap **semantic_unverified_derivation**: Substituting the gradient closure q = (-A ρ_x, -A ρ_y, -κ_E ρ_z) into Dρ/Dt = -∇·q yields the RHS ∂x(A ρ_x) + ∂y(A ρ_y) + ∂z(κ_E ρ_z), with A and κ_E kept inside the derivatives. (4.8; unknown)
- audit reason: The item uses only verified equation 4.8, and keyed option B reproduces its raw_latex exactly (A inside ∂x and ∂y, κ_E inside ∂z). All five source_unclear_hypotheses for 4.8 (turbulent replacement, A = horizontal eddy viscosity, κ_E ≠ ν_E, advective balance Dρ/Dt = -∇·q, and the gradient closure) are stated verbatim in the public stem, and the stem also notes that A and κ_E may vary in space, which justifies keeping them inside the derivatives. Distractors A (ν_E), C (coefficients pulled outside), and D (swapped coefficients) are correctly classified in the rationale. No material defect found; the only gap is that Lean's semantic review of 4.8 is not_started, which is a harness-tracked gap rather than an item defect.

### c31::qb3::mc — pass_with_gaps (multiChoice, 4.2) — coverage: full

- used verified equations: 4.8, 4.9, 4.7a, 4.7b, 4.7c
- semantic gap **semantic_unverified_derivation**: The linear continuity equation is not modified by the eddy-diffusion closure and remains \partial_x u+\partial_y v+\partial_z w=0. (4.9; unknown)
- semantic gap **semantic_unverified_derivation**: Because the eddy coefficients may vary in space, they are retained inside the first derivatives, giving \partial_x(\mathcal{A}\rho_x) and \partial_z(\kappa_E\rho_z). (4.8; unknown)
- audit reason: The item is a qualitative multi-choice question whose keyed options A, C and D are directly supported by verified equations 4.8 and 4.9 and by the horizontal/vertical eddy-viscosity distinction displayed in 4.7a–c. Option D reproduces the flux-divergence terms of 4.8 with \mathcal{A} and \kappa_E inside the derivatives, and option C quotes 4.9 exactly. Option B is correctly rejected because 4.8 uses \kappa_E, distinct from \nu_E. No material missing precondition or overclaim was found; the only unstated items are the implicit gradient-closure and spatial-variability statements, which do not change the truth of any keyed option.

### c31::qb4::base — pass_with_gaps (qa, 4.2) — coverage: full

- used verified equations: 4.10
- semantic gap **semantic_unverified_derivation**: The Smagorinsky expression (4.10) is not invariant under rotation of the horizontal coordinate system, yet is widely used in numerical models. (4.10; unknown)
- audit reason: The item uses only verified equation 4.10, and its displayed formula matches the kernel-verified raw_latex exactly (including the 1/2 factor and shear combination). The only required hypothesis (that Δx, Δy are local grid dimensions) is stated verbatim in the public stem. The dimensional check (L²/T) and the qualitative claims about rotational non-invariance and practical use are consistent with the Lean derivation summary; the non-invariance claim is not kernel-proved but is source-supported and not an overclaim, so it is a tracked gap rather than a defect.

### c31::qb4::trap — pass_with_gaps (counterexample, 4.2) — coverage: full

- used verified equations: 4.10
- semantic gap **semantic_unverified_derivation**: The Smagorinsky expression (4.10) is not expressed solely in rotational invariants of the velocity-derivative tensor and therefore is not invariant under rotation of the horizontal coordinate axes. (4.10; unknown)
- audit reason: The item is a deliberately false trap: the quoted formula matches verified equation 4.10 exactly, and the reference answer correctly identifies that the expression is built from individual Cartesian velocity-gradient components rather than rotational invariants, so it is not invariant under horizontal rotation. The only Lean-required hypothesis for 4.10 (grid dimensions) is stated in the public stem. No material precondition, expression, or key defect was found; the non-invariance conclusion follows directly from the verified formula.

### c31::qb4::sc — pass_with_gaps (singleChoice, 4.2) — coverage: full

- used verified equations: 4.10
- semantic gap **semantic_unverified_derivation**: A has dimensions L^2/T (kinematic viscosity), depends on both grid size and resolved velocity gradients, and is not invariant under horizontal coordinate rotation although widely used in numerical models. (4.10; unknown)
- audit reason: The item's formula is exactly the kernel-verified equation 4.10 (same ΔxΔy prefactor, same three squared-gradient terms, same 1/2 on the cross term). The keyed option B correctly states the three qualitative properties: dependence on both grid dimensions and velocity gradients, dimensions L^2/T (kinematic viscosity), and failure of horizontal rotational invariance while remaining widely used — all consistent with the verified formula and the Lean derivation note. Distractors A, C, D are correctly classified as false by the rationale (A ignores the gradient factor; C wrongly claims rotational invariance via invariants; D gives wrong dimensions and wrongly claims invariance). The only Lean-required hypothesis for 4.10 (Δx, Δy are local grid dimensions) is stated verbatim in the public stem, and no nonzero-denominator or range condition is needed since the formula involves only a square root of a sum of squares. No material defect found; the derivation-level invariance/dimensionality remarks are elementary consequences of the verified expression rather than unverified derivations.

### c31::qb4::mc — pass_with_gaps (multiChoice, 4.2) — coverage: full

- used verified equations: 4.10
- semantic gap **semantic_unverified_derivation**: The formula is not invariant under horizontal coordinate rotation because it uses individual Cartesian velocity-gradient components rather than rotational invariants. (4.10; unknown)
- semantic gap **semantic_unverified_derivation**: The Smagorinsky scheme is widely used in numerical models for sub-grid-scale parameterization of horizontal eddy viscosity. (4.10; unknown)
- audit reason: The item uses the kernel-verified Smagorinsky formula (4.10), and the displayed expression matches it exactly. The public stem states the grid-dimension meaning of Δx and Δy, the only required hypothesis for 4.10. Options A, B, and D are correct (grid dependence, L²/T dimensions, and standard sub-grid-scale use), while C is correctly identified as false because the Cartesian-component form is not rotationally invariant. No material missing precondition or overclaim was found.

### c32::qb1::base — pass_with_gaps (qa, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13, 4.14, 4.15
- semantic gap **semantic_unverified_derivation**: With T \simeq L/U and L,U,\Omega>0, T \gtrsim 1/\Omega is equivalent to U/L \lesssim \Omega. (4.11, 4.12; unknown)
- semantic gap **semantic_unverified_derivation**: For a domain much wider than thick, H \ll L and the vertical velocity scale W differs greatly from U. (4.13, 4.14, 4.15; unknown)
- audit reason: The item uses verified equations 4.11–4.15. Its displayed criteria T \gtrsim 1/\Omega and U/L \lesssim \Omega match the Lean records, and the public stem states the positivity and advective-time-scale assumptions needed for their equivalence. The shallow-domain statement H \ll L and the qualitative claim that W differs greatly from U are consistent with the verified consequences. The item does not assert a stronger derivation than the verified/source material supports.

### c32::qb1::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 4.11, 4.12
- semantic gap **semantic_unverified_derivation**: Substituting T \simeq L/U into T \gtrsim 1/\Omega and taking reciprocals under positivity yields U/L \lesssim \Omega, so the claimed equivalence with U/L \gtrsim \Omega is false. (4.11, 4.12; unknown)
- audit reason: The trap statement asserts the equivalence of T \gtrsim 1/\Omega with U/L \gtrsim \Omega, and the reference answer correctly identifies this as false, giving the corrected criterion U/L \lesssim \Omega, which matches verified equation 4.12 exactly. All preconditions the reciprocal step needs (\Omega>0, L>0, U>0, T \simeq L/U) are stated in the public stem, so the required hypotheses hT and hU are satisfied publicly. The derivation is source-supported and the expressions are kernel-verified, though semantic review of 4.12 is not_started, so the derivation is not claimed as kernel-verified; this is an evidence gap, not a defect.

### c32::qb1::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13, 4.14, 4.15
- semantic gap **semantic_unverified_derivation**: Substituting T ≃ L/U into T ≳ 1/Ω gives L/U ≳ 1/Ω, equivalent to U/L ≲ Ω for positive scales. (4.11, 4.12; unknown)
- semantic gap **semantic_unverified_derivation**: The vertical direction must be assigned its own scale H rather than the horizontal scale L, and W differs greatly from U. (4.13, 4.14, 4.15; unknown)
- audit reason: The T/F statement uses verified equations 4.11–4.15: T ≳ 1/Ω, U/L ≲ Ω, H/L ≪ 1, W ≲ (H/L)U, and W ≪ U all match the kernel-verified raw LaTeX. The equivalence T ≳ 1/Ω ⇔ U/L ≲ Ω under T ≃ L/U and positive scales is elementary and correct, and the separate vertical scale H with W ≪ U is supported by 4.13–4.15. The public statement explicitly states Ω>0, L>0, U>0, T ≃ L/U, and H/L ≪ 1, covering the material preconditions; remaining unstated hypotheses (derivative-scale estimates, H>0 explicitly) are implicit in the scaling context and do not change the truth of the keyed answer. No material defect found; Lean derivations are not semantically reviewed, so kernel_verified_derivation is false but this is a gap, not a fail.

### c32::qb1::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13
- semantic gap **semantic_unverified_derivation**: Substituting T ≃ L/U into T ≳ 1/Ω gives L/U ≳ 1/Ω, hence U/L ≲ Ω because L, U, Ω > 0. (4.11, 4.12; unknown)
- semantic gap **semantic_unverified_derivation**: The vertical direction must be assigned a separate scale H with H ≪ L for large-scale motions. (4.13; unknown)
- audit reason: The item uses verified equations 4.11 (T ≳ 1/Ω), 4.12 (U/L ≲ Ω), and 4.13 (H ≪ L). The keyed option B states exactly these relations, and the public stem supplies Ω>0, L>0, U>0, T ≃ L/U, and the wide-but-thin domain (H/L ≪ 1), covering all required hypotheses. Options A and D reverse the inequality and C forces a single vertical scale, so the key is unique and the rationale correctly classifies every option. No material defect found; only the semantic-review status of the Lean derivations is not_started, which is a gap rather than a defect.

### c32::qb1::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13
- semantic gap **semantic_unverified_derivation**: T \gtrsim 1/\Omega is equivalent to U/L \lesssim \Omega given T \simeq L/U and positive scales. (4.11, 4.12; unknown)
- audit reason: The item uses verified equations 4.11, 4.12 and 4.13. Option A correctly states the verified equivalence U/L \lesssim \Omega, option B reverses it, option C is consistent with the verified scale terms U/L, U/L, and option D contradicts the verified separate vertical scale H. All required positivity and scaling hypotheses for the used equations are stated in the public stem.

### c32::qb2::base — pass_with_gaps (qa, 4.3) — coverage: full

- used verified equations: 018, 4.13, 4.14, 4.15
- audit gap **public_evidence_invalid**: 4.14 hk_4cf6ecc988ba The horizontal terms may balance in leading order, i.e. $\partial u/\partial x + \partial v/\partial y = 0$, so only an upper bound on $W/H$ follows.
- audit gap **public_evidence_invalid**: 4.15 hk_208822c36b58 For nonnegative Q and positive epsilon, Q \lesssim epsilon and epsilon \ll 1 imply Q \ll 1.
- semantic gap **semantic_unverified_derivation**: The case W/H ≫ U/L is inconsistent with the reduced continuity equation and a bottom boundary, so it is excluded. (018; unknown)
- semantic gap **semantic_unverified_derivation**: The remaining possibilities give W/H ≲ U/L, hence W ≲ (H/L)U. (018, 4.14; unknown)
- semantic gap **semantic_unverified_derivation**: Combining W ≲ (H/L)U with H/L ≪ 1 and U > 0 gives W ≪ U. (4.13, 4.14, 4.15; unknown)
- audit reason: The item uses the verified scale terms U/L, U/L, W/H and the verified shallow-aspect-ratio and vertical-velocity bounds, all matching the Lean expressions. The public stem states the relevant positivity, scale, shallow-flow, bottom-boundary, and leading-balance conditions. The exclusion of W/H ≫ U/L is a physical consistency argument rather than a kernel-verified derivation, but it is source-supported and does not overclaim Lean verification.

### c32::qb2::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 018, 4.13, 4.14, 4.15
- audit gap **public_evidence_invalid**: 4.15 hk_208822c36b58 For nonnegative Q and positive epsilon, Q \lesssim epsilon and epsilon \ll 1 imply Q \ll 1.
- semantic gap **semantic_unverified_derivation**: Scaling the reduced continuity equation gives the three orders U/L, U/L, and W/H, and only W/H ≫ U/L is excluded, so the constraint is W ≲ (H/L)U rather than equality. (018, 4.14; unknown)
- semantic gap **semantic_unverified_derivation**: Combining W ≲ (H/L)U with H/L ≪ 1 gives W ≪ U. (4.13, 4.14, 4.15; unknown)
- audit reason: The trap statement's equality W=(H/L)U is intentionally false, and the reference answer's correction W ≲ (H/L)U matches verified equation 4.14, with the scale terms matching 018 and the consequence W ≪ U matching 4.15 under H/L ≪ 1 from 4.13. All relevant public preconditions (H>0, L>0, U>0, W≥0, the derivative orders, the continuity equation, and H/L ≪ 1) are stated in the stem. The derivation is source-supported and expression-verified, though semantic review is not_started so kernel_verified_derivation is false; this is a gap, not a material defect.

### c32::qb2::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.13, 4.14, 4.15
- semantic gap **semantic_unverified_derivation**: The continuity scaling gives W ≲ (H/L)U, and composing with H/L ≪ 1 and U > 0 yields W ≪ U. (4.13, 4.14, 4.15; unknown)
- audit reason: The item uses verified equations 4.13, 4.14, and 4.15. Its expressions W ≲ (H/L)U and W ≪ U match the verified raw_latex, and the public statement includes the needed positivity, scale, continuity, and small-aspect-ratio conditions. The derivation is source-supported but not kernel-verified under semantic review, which is a gap rather than a material defect.

### c32::qb2::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.9, 4.13, 4.14, 4.15
- audit gap **required_hypothesis_unchecked**: 4.13 hk_d4e5e86e64d6 L is the positive horizontal length scale assigned to the horizontal coordinates.
- audit gap **required_hypothesis_unchecked**: 4.13 hk_2b5374314491 For the geophysical flows under consideration, H/L << 1.
- audit gap **required_hypothesis_unchecked**: 4.13 hk_0ae74e0d652d The motions under consideration are large-scale geophysical motions.
- semantic gap **semantic_unverified_derivation**: Scaling gives orders U/L, U/L, W/H; W/H ≫ U/L is excluded by the bottom boundary, so W/H ≲ U/L and hence W ≲ (H/L)U and W ≪ U. (4.9, 4.13, 4.14, 4.15; unknown)
- audit reason: The item uses verified equations 4.9, 4.13, 4.14 and 4.15. The keyed option B states exactly the verified upper bound W ≲ (H/L)U and the verified consequence W ≪ U, and the public stem states the needed positivity, derivative-scale, aspect-ratio and bottom-boundary conditions. The rationale correctly excludes the equality and reversed-inequality distractors. The derivation chain is source-supported but not kernel-verified as a derivation because semantic review is not_started; this is an evidence gap, not a material defect.

### c32::qb2::mc — fail (multiChoice, 4.3) — coverage: full

- used verified equations: 4.9, 4.13, 4.14, 4.15
- **material/missing_premise**: Option D and the rationale rely on the bound W ≲ (H/L)U from equation 4.14, but the public stem states only the derivative scales and H/L ≪ 1; it does not state the vertical-velocity bound or the leading-order horizontal-balance condition needed to obtain it. → fix: Add to the public stem that the horizontal terms may balance at leading order and that the continuity scaling gives W ≲ (H/L)U, or explicitly state the bound W ≲ (H/L)U before asking about its consequence.
- **material/missing_premise**: The derivation of W ≪ U uses the scale-composition hypothesis that Q ≲ ε and ε ≪ 1 imply Q ≪ 1 for nonnegative Q and positive ε; this is not stated in the public stem. → fix: State the scale-composition rule or phrase the stem so that the implication from W ≲ (H/L)U and H/L ≪ 1 to W ≪ U is explicitly part of the public assumptions.
- **material/missing_premise**: Required Lean hypothesis (hdiv) not stated in public text for (4.14): The horizontal terms may balance in leading order, i.e. ∂u/∂x + ∂v/∂y = 0, so only an upper bound on W/H follows. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h14) not stated in public text for (4.15): For nonnegative Q and positive epsilon, Q ≲ epsilon and epsilon ≪ 1 imply Q ≪ 1. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: The case W/H ≫ U/L is excluded because it would reduce the equation at leading order to ∂w/∂z = 0, making w constant in the vertical. (4.9; unknown)
- semantic gap **semantic_unverified_derivation**: The case W/H ∼ U/L gives an acceptable three-way balance among the three continuity terms. (4.9; unknown)
- semantic gap **semantic_unverified_derivation**: The constraint W ≲ (H/L)U together with H/L ≪ 1 implies W ≪ U. (4.13, 4.14, 4.15; unknown)
- suggested fix: Add to the public stem: the horizontal terms may balance at leading order, the continuity scaling yields W ≲ (H/L)U, and for nonnegative Q and positive ε, Q ≲ ε with ε ≪ 1 implies Q ≪ 1. Then option D and the rationale are fully supported.
- audit reason: The item uses the verified scale terms U/L, U/L, W/H and the verified consequences H/L ≪ 1, W ≲ (H/L)U, and W ≪ U, and the keyed options A, C, and D are mathematically consistent with those records. However, the public stem does not state the vertical-velocity bound W ≲ (H/L)U or the leading-order horizontal-balance condition needed to derive it, and it does not state the scale-composition hypothesis used for W ≪ U. Under the strict Chapter 4 public-contract policy, these are material missing premises for option D and the rationale.

### c32::qb3::base1 — pass_with_gaps (qa, 4.3) — coverage: full

- used verified equations: 4.15, 4.16, 4.17
- semantic gap **semantic_unverified_derivation**: Because W≪U and Ω>0, ΩW≪ΩU, so the vertical Coriolis term may be neglected. (4.15; unknown)
- semantic gap **semantic_unverified_derivation**: Matching P/(ρ0L) to ΩU gives P=ρ0ΩLU. (4.16; unknown)
- semantic gap **semantic_unverified_derivation**: Retaining non-dominant dissipation gives A U/L^2 ≲ ΩU and ν_E U/H^2 ≲ ΩU. (4.17; unknown)
- audit reason: The item uses verified equations 4.15, 4.16, and 4.17, and its expressions match their Lean formulas. The public stem states the relevant positivity, nonzero-density, scaling, and non-dominance conditions. The derivations are source-supported but not semantically reviewed as Lean derivations, which is a coverage gap rather than a material defect.

### qb3::base1::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 4.15, 4.16, 4.18
- semantic gap **semantic_unverified_derivation**: From P/(ρ0 L)=ΩU, multiplying by ρ0 L gives P=ρ0 Ω L U, not ρ0 Ω U/L. (4.16; unknown)
- semantic gap **semantic_unverified_derivation**: W≪U and Ω>0 imply ΩW≪ΩU, so the vertical Coriolis term may be neglected relative to the horizontal one. (4.15, 4.18; unknown)
- audit reason: The item is an intentional trap: the displayed pressure scale P=ρ0ΩU/L is false, and the reference answer correctly identifies it as the single false premise while giving the verified correction P=ρ0ΩLU from equation 4.16. The Coriolis comparison ΩW≪ΩU is correctly affirmed using W≪U and Ω>0, matching verified equations 4.15 and 4.18. All relevant nonzero-denominator and positivity conditions (ρ0≠0, L≠0, U>0, Ω>0) are stated in the public stem. No material defect found; semantic review of the Lean derivations is not_started, so kernel_verified_derivation is recorded false but this is a gap, not a failure.

### qb3::base1::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.15, 4.16, 4.18
- semantic gap **semantic_unverified_derivation**: Since W≪U and Ω>0, multiplying by Ω gives ΩW≪ΩU, so the vertical Coriolis term is negligible compared with the horizontal one. (4.15, 4.18; unknown)
- semantic gap **semantic_unverified_derivation**: The scaling premise P/(ρ0L)=ΩU, cleared of its nonzero denominator ρ0L, gives P=ρ0ΩLU. (4.16; unknown)
- audit reason: The true/false statement uses verified equations (4.15), (4.16), and (4.18): W≪U, the scaling premise P/(ρ0L)=ΩU with cleared form P=ρ0ΩLU, and ΩW≪ΩU all match the Lean raw_latex. The public statement explicitly supplies the decisive preconditions U>0, Ω>0, ρ0≠0, and L≠0, so the multiplication by Ω and clearing of the denominator are valid. The only unstated Lean hypotheses (H>0, L>0, nonnegativity of W and U for 4.15) are not needed for the item's claims, and the composition lemma h14 is a proof-structure caveat not used by the item. No material defect or overclaim was found; semantic review of the Lean derivations is pending, which is a gap rather than a failure.

### qb3::base1::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.16
- semantic gap **semantic_unverified_derivation**: From P/(\rho_0 L)=\Omega U, multiplying by \rho_0 L gives P=\rho_0\Omega L U. (4.16; unknown)
- audit reason: The item uses only verified equation 4.16: the stem's scaling premise P/(\rho_0 L)=\Omega U and keyed option B P=\rho_0\Omega L U match the kernel-verified raw_latex exactly. The public stem states \rho_0\neq0, L>0, U>0, \Omega>0 and the scaling premise, so the two required hypotheses (hk_eba6b157831e, hk_6b0a5786d937) are satisfied publicly. Distractors A, C, D are correctly classified as dimensionally inconsistent, and the rationale's algebra is right. The only gap is that Lean's semantic review of 4.16 is not_started, so the derivation is not kernel-verified as a derivation — a harness gap, not a defect in the item.

### qb3::base1::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 4.15, 4.16, 4.17, 4.18
- audit gap **public_evidence_invalid**: 4.16 hk_eba6b157831e In the scaling estimate, the pressure-gradient acceleration P/(\rho_0 L) has the same scale as the rotation terms, namely \Omega U.
- audit gap **public_evidence_invalid**: 4.17 hk_422b42283af0 The horizontal Coriolis term -f v scales as Ω U.
- semantic gap **semantic_unverified_derivation**: W≪U implies ΩW≪ΩU, so the vertical Coriolis term may be neglected (option A). (4.15, 4.18; unknown)
- semantic gap **semantic_unverified_derivation**: Dissipation bounds are A U/L^2 ≲ ΩU and ν_E U/H^2 ≲ ΩU (option C), not the reverse (option B). (4.17; unknown)
- semantic gap **semantic_unverified_derivation**: Matching P/(ρ0 L) to ΩU gives P=ρ0ΩLU (option D). (4.16; unknown)
- audit reason: The item uses verified equations (4.15), (4.16), (4.17), and (4.18). Options A, C, and D match the verified expressions and the public stem states the needed positivity, nonzero-density, scaling, and dissipation conditions. Option B correctly reverses the verified inequality and is false. No material missing precondition or overclaim was found; Lean derivations are not semantically reviewed, so kernel_verified_derivation is recorded false but this is not a defect.

### c32::qb3::base2 — fail (qa, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19
- **material/missing_premise**: The public stem does not state the advective time-scale relation T \simeq L/U needed to obtain U/L \lesssim \Omega from T \gtrsim 1/\Omega; the reference answer instead invokes U/L \lesssim \Omega without deriving it from the stated premises. → fix: State T \simeq L/U in the public stem/assumptions, or explicitly include U/L \lesssim \Omega as a given premise.
- **material/missing_premise**: The public stem does not state that the horizontal divergence may cancel in leading order, which is needed to justify the one-sided bound W \lesssim (H/L)U rather than an equality. → fix: State that horizontal divergence may balance/cancel in leading order, so continuity yields only W/H \lesssim U/L.
- **material/missing_premise**: The public stem does not state the time-derivative scale 1/T or that the vertical Coriolis coefficient f_* is of order \Omega, both used in the Lean applicability conditions for the vertical-momentum ordering and hydrostatic balance. → fix: Add the characteristic time-derivative scale 1/T and |f_*| \sim \Omega to the public assumptions.
- **material/missing_premise**: Required Lean hypothesis (hT) not stated in public text for (4.12): T \simeq L/U → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hdiv) not stated in public text for (4.14): horizontal divergence may cancel in leading order, giving only an upper bound on W/H → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hsmall) not stated in public text for (4.19): T, L, H, U, W and P are characteristic scales, so time derivatives scale as 1/T, horizontal derivatives as 1/L and vertical derivatives as 1/H → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (fstar) not stated in public text for (4.19): |f_*| is of order \Omega, so |f_* u| has scale \Omega U → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- audit gap **public_evidence_invalid**: 4.13 hk_2b5374314491 For the geophysical flows under consideration, H/L << 1.
- audit gap **public_evidence_invalid**: 4.14 hk_9fa403985053 Horizontal velocity varies on scale $U$ over horizontal length $L$, so $|\partial u/\partial x|$ and $|\partial v/\partial y|$ are $O(U/L)$.
- audit gap **public_evidence_invalid**: 4.14 hk_d295c82e8ee5 Vertical velocity varies on scale $W$ over depth $H$, so $|\partial w/\partial z|$ is $O(W/H)$.
- audit gap **public_evidence_invalid**: 4.17 hk_493a240c9a71 Horizontal velocity scales as U, horizontal spatial derivatives as 1/L, and vertical derivatives as 1/H.
- semantic gap **semantic_unverified_derivation**: The first four vertical-momentum terms and the dissipation terms are negligible compared with \Omega U, leaving pressure gradient and buoyancy as the leading balance. (4.11, 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19; unknown)
- suggested fix: Add to the public stem/assumptions: T \simeq L/U; horizontal divergence may cancel in leading order so continuity gives W/H \lesssim U/L; time derivatives scale as 1/T; and the vertical Coriolis coefficient satisfies |f_*| \sim \Omega. Then the reference derivation from 4.11–4.19 is fully supported.
- audit reason: The item uses verified equations 4.11–4.19, and its displayed scale expressions and final hydrostatic balance match the Lean formulas. However, the public stem omits material hypotheses required by the used Lean records: T \simeq L/U, leading-order horizontal-divergence cancellation, the 1/T time-derivative scale, and |f_*| \sim \Omega. These omissions make the stated derivation and applicability conditions incomplete under the strict Chapter 4 public-contract policy.

### qb3::base2::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 4.13, 4.16
- semantic gap **semantic_unverified_derivation**: The ratio of the vertical Coriolis term to the pressure-gradient term is ρ0 Ω H U / P = H/L ≪ 1, so Ω U ≪ P/(ρ0 H); the trap statement inverts this conclusion. (4.16, 4.13; unknown)
- audit reason: The item is a deliberate trap: the displayed statement is intentionally false, and the reference answer correctly identifies the inverted interpretation. The corrected expressions used (P = ρ0 Ω L U from verified 4.16 and H ≪ L from verified 4.13) match Lean exactly, and the public stem states the needed preconditions (ρ0 ≠ 0, L > 0, H > 0, H ≪ L, P = ρ0 Ω L U). The ratio ρ0 Ω H U / P = H/L ≪ 1 indeed shows Ω U ≪ P/(ρ0 H), so the correction is right. No material defect; the only gap is that the ratio derivation itself is not kernel-verified as a derivation (semantic_status not_started), which is a coverage note, not a failure.

### qb3::base2::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13, 4.15, 4.16, 4.17, 4.18
- semantic gap **semantic_unverified_derivation**: W/T \lesssim \Omega W \ll \Omega U (4.11, 4.15; unknown)
- semantic gap **semantic_unverified_derivation**: UW/L \ll \Omega U and W^2/H \ll \Omega U (4.12, 4.13, 4.15; unknown)
- semantic gap **semantic_unverified_derivation**: \mathcal{A}W/L^2 and \nu_E W/H^2 \lesssim \Omega W \ll \Omega U (4.15, 4.17, 4.18; unknown)
- semantic gap **semantic_unverified_derivation**: P/(\rho_0 H) = \Omega U L/H \gg \Omega U (4.13, 4.16; unknown)
- audit reason: The statement uses the verified scaling relations 4.11, 4.12, 4.13, 4.15, 4.16, 4.17, and 4.18, and all displayed expressions match the Lean records. The public statement explicitly supplies the positivity, nonzero-density, scale, and dissipation conditions needed for the claimed order comparisons. The rationale's term-by-term estimates are algebraically consistent with those verified relations, and the pressure-gradient dominance follows from P=\rho_0\Omega L U and H\ll L. No material missing premise, wrong expression, or key contradiction was found; the only gap is that the Lean derivations are not semantically reviewed, which does not make the item defective.

### qb3::base2::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19
- audit gap **public_evidence_invalid**: 4.19 hk_3f309c0d8875 |f_*| is of order Omega, so |f_* u| has scale Omega U.
- semantic gap **semantic_unverified_derivation**: The first four terms (W/T, UW/L, UW/L, W^2/H) are far below ΩU (4.11, 4.12, 4.15; unknown)
- semantic gap **semantic_unverified_derivation**: The dissipation terms A W/L² and ν_E W/H² are ≲ ΩW ≪ ΩU (4.17, 4.18, 4.15; unknown)
- semantic gap **semantic_unverified_derivation**: The vertical Coriolis term ΩU is negligible compared with P/(ρ0 H) = ΩU L/H because H ≪ L (4.16, 4.13; unknown)
- semantic gap **semantic_unverified_derivation**: Only the pressure-gradient term P/(ρ0 H) and the buoyancy term gΔρ/ρ0 remain as the candidate leading balance (hydrostatic balance 4.19) (4.19; unknown)
- audit reason: The item's stem states all the scaling premises (U,L,H,Ω>0, ρ0≠0, W≪U, T≳1/Ω, U/L≲Ω, H≪L, P=ρ0ΩLU, and both dissipation bounds) that the verified equations 4.11–4.19 require, and the keyed option B (pressure-gradient plus buoyancy) is exactly the two-term balance of verified 4.19. The rationale's eliminations are valid order-of-magnitude compositions: W/T ≲ ΩW ≪ ΩU, UW/L ≪ U²/L ≲ ΩU, W²/H ≪ U²/L ≲ ΩU, dissipation ≲ ΩW ≪ ΩU, and ΩU ≪ ΩU·L/H = P/(ρ0H) since H ≪ L. No expression mismatch, missing material precondition, or key ambiguity was found; the only gap is that the Lean records are semantic_status not_started, so the derivation is source-supported but not kernel-verified as a derivation (pass_with_gaps).

### qb3::base2::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 4.11, 4.12, 4.13, 4.15, 4.16, 4.17, 4.18
- semantic gap **semantic_unverified_derivation**: Option A: W/T ≲ ΩW ≪ ΩU (4.11, 4.15; unknown)
- semantic gap **semantic_unverified_derivation**: Option C: A W/L^2 ≲ ΩW ≪ ΩU and ν_E W/H^2 ≲ ΩW ≪ ΩU (4.17, 4.18, 4.15; unknown)
- semantic gap **semantic_unverified_derivation**: Option B is incorrect because ΩU ≪ P/(ρ0 H) (4.16, 4.13; unknown)
- semantic gap **semantic_unverified_derivation**: Option D is incorrect because W^2/H ≪ ΩU ≪ P/(ρ0 H) (4.15, 4.16, 4.13; unknown)
- audit reason: The item uses verified equations 4.11, 4.12, 4.13, 4.15, 4.16, 4.17, and 4.18, and all expressions in the stem and keyed options match the verified raw_latex. The public stem states the needed positivity and nonzero conditions (U, L, H, Ω > 0; ρ0 ≠ 0), W ≪ U, T ≳ 1/Ω, U/L ≲ Ω, H ≪ L, P = ρ0 Ω L U, and both dissipation bounds. Options A and C are correct under these premises, while B and D are correctly classified as false by the rationale. No material missing precondition or expression defect was found; the only gap is that Lean semantic review is not_started, so kernel_verified_derivation is false, which is a harness gap rather than an item defect.

### c32::qb4::base1 — fail (qa, 4.3) — coverage: full

- used verified equations: 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19
- **material/missing_premise**: The item's elimination of the vertical Coriolis term relies on the Lean-required hypothesis that |f_*| is of order Omega (so |f_* u| scales as Omega U), but the public stem does not state this condition. → fix: Add to the public stem that the vertical Coriolis coefficient satisfies |f_*| of order Omega (or equivalently that the vertical Coriolis term scales as Omega U).
- **material/missing_premise**: Required Lean hypothesis (fstar) not stated in public text for (4.19): |f_*| is of order Omega, so |f_* u| has scale Omega U. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- audit gap **public_evidence_invalid**: 4.19 hk_bf08f1a9bdbf Terms much smaller than the retained leading-order vertical balance may be dropped in the asymptotic limit.
- semantic gap **semantic_unverified_derivation**: The vertical momentum equation reduces to the hydrostatic balance 0=-(1/rho0) partial p/partial z - g rho/rho0. (4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19; unknown)
- suggested fix: State explicitly in the public stem that the vertical Coriolis coefficient satisfies |f_*| of order Omega, so the vertical Coriolis term has scale Omega U; then the order-of-magnitude elimination and hydrostatic balance are fully supported.
- audit reason: The item uses verified equations 4.12–4.19, and its displayed scale inequalities and hydrostatic balance match the Lean expressions. However, the derivation of the hydrostatic reduction depends on the Lean-required vertical Coriolis scale condition |f_*| of order Omega, which is absent from the public stem. Under the strict Chapter 4 public-contract policy this is a material missing precondition, so the item fails as written.

### qb4::base1::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 4.13, 4.16, 4.19
- semantic gap **semantic_unverified_derivation**: The ratio of the vertical Coriolis scale ΩU to the vertical pressure-gradient scale P/(ρ0 H) is ρ0 Ω H U / P = H/L, hence ≪ 1 by H ≪ L, so the vertical Coriolis term is negligible and the leading-order balance is 0 = -(1/ρ0)∂p/∂z - gρ/ρ0. (4.13, 4.16, 4.19; unknown)
- audit reason: This is a deliberately false trap item: the displayed claim that the vertical Coriolis term ΩU is comparable to P/(ρ0 H) is intentionally wrong, and the reference answer correctly identifies the ratio ρ0 Ω H U/P = H/L ≪ 1 using verified 4.16 (P = ρ0 Ω L U) and 4.13 (H ≪ L), then gives the corrected hydrostatic balance matching verified 4.19 exactly. All public preconditions the correction relies on (ρ0 ≠ 0, positive scales, T ≃ L/U, P = ρ0 Ω L U, H ≪ L, dissipation bounds) are stated in the stem. No material missing precondition, wrong expression, or overclaim was found; the only gap is that the Lean derivations are not semantically reviewed, which does not fail the item.

### qb4::base1::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19
- semantic gap **semantic_unverified_derivation**: Substituting W for U in the dissipation estimates gives \mathcal{A}W/L^2 \lesssim \Omega W and \nu_E W/H^2 \lesssim \Omega W; since \Omega>0 and W\ll U, \Omega W\ll \Omega U. (4.17, 4.18, 4.15; unknown)
- semantic gap **semantic_unverified_derivation**: The vertical pressure-gradient scale is P/(\rho_0 H)=\Omega U L/H \gg \Omega U, so the dissipation terms are negligible compared with it. (4.16, 4.13, 4.18; unknown)
- audit reason: The statement uses verified equations 4.12–4.19, and all displayed expressions match the Lean raw formulas. The public statement explicitly includes the needed positivity, nonzero reference density, scale inequalities, pressure scale, and dissipation bounds. The derivation from 4.17/4.15 to 4.18 and the comparison with the vertical pressure-gradient scale are supported by the verified expressions, though the Lean derivations are not semantically reviewed; this is an evidence gap, not a material defect.

### qb4::base1::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19
- semantic gap **semantic_unverified_derivation**: In the vertical momentum equation, inertial, vertical Coriolis and dissipation terms are smaller than the pressure-gradient scale, leaving only the vertical pressure gradient and buoyancy (hydrostatic balance 4.19). (4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19; unknown)
- audit reason: The item's stem states the full scaling package (positive scales, T~L/U, U/L≲Ω, H≪L, W≲(H/L)U, W≪U, P=ρ0ΩLU, and both dissipation bounds) plus ρ0≠0, matching the verified equations 4.12–4.19. The keyed option B names exactly the two terms of the verified hydrostatic balance 4.19, and the rationale's eliminations (inertial < ΩU, vertical Coriolis ~ (H/L)ΩU, dissipation ≲ ΩW ≪ ΩU) are consistent with 4.15–4.18. Distractors A, C, D are correctly false under the stated inequalities. The only gap is that the derivation is not kernel-verified (semantic_status not_started), which is a coverage gap, not a defect.

### qb4::base1::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19
- semantic gap **semantic_unverified_derivation**: Vertical Coriolis term is smaller than the vertical pressure-gradient term by H/L ≪ 1 (4.16, 4.13; unknown)
- semantic gap **semantic_unverified_derivation**: Vertical acceleration is much smaller than the vertical pressure-gradient term (4.12, 4.15, 4.16; unknown)
- semantic gap **semantic_unverified_derivation**: Vertical dissipation terms are bounded by ΩW ≪ ΩU and negligible (4.18, 4.15; unknown)
- semantic gap **semantic_unverified_derivation**: Leading-order vertical balance is 0 = -(1/ρ0)∂p/∂z - gρ/ρ0 (4.19, 4.18, 4.15, 4.16; unknown)
- audit reason: The item uses verified equations 4.12–4.19. Keyed options A, C, D match the verified expressions: the Coriolis/pressure ratio H/L from 4.16 and 4.13, the dissipation chain ΩW ≪ ΩU from 4.18, and the hydrostatic balance 4.19. Option B is correctly rejected since W/T ≪ ΩU. The public stem states the decisive preconditions (ρ0 ≠ 0, positive scales, T ≃ L/U, all scale inequalities, pressure scale, dissipation bounds); remaining unstated hypotheses are standard scaling/derivative-order conventions or Lean proof-structure caveats, not material. Derivations are source-supported but not kernel-verified derivations because semantic review is not_started, which is a gap rather than a defect.

### c32::qb4::base2 — pass_with_gaps (qa, 4.3) — coverage: full

- used verified equations: 4.19, 4.20, 4.16, 4.13
- audit gap **public_evidence_invalid**: 4.13 hk_2b5374314491 For the geophysical flows under consideration, H/L << 1.
- semantic gap **semantic_unverified_derivation**: Setting rho -> 0 removes the buoyancy term from (4.19), leaving (4.20). (4.19, 4.20; unknown)
- semantic gap **semantic_unverified_derivation**: The next candidate vertical balance is the vertical Coriolis term f_* u, whose pressure variation scale rho0 Omega H U is much less than P=rho0 Omega L U because H << L; hence p is nearly z-independent. (4.16, 4.13; unknown)
- semantic gap **semantic_unverified_derivation**: The hydrostatic approximation fails when H << L is absent, as in convection plumes and short internal waves. (4.13; unknown)
- audit reason: The item uses verified equations (4.19), (4.20), (4.16), and (4.13). The displayed hydrostatic balances and pressure scale match the Lean formulas, and the public stem states the key nonzero reference density and unstratified limit. The reference answer's qualitative explanation is consistent with the verified scaling relations, though the Lean records do not kernel-verify the full derivation chain.

### qb4::base2::trap — pass_with_gaps (counterexample, 4.3) — coverage: full

- used verified equations: 4.13, 4.16, 4.19, 4.20
- audit gap **public_evidence_invalid**: 4.13 hk_2b5374314491 For the geophysical flows under consideration, H/L << 1.
- semantic gap **semantic_unverified_derivation**: Balancing the vertical Coriolis term f_*u (scale Omega U) against the vertical pressure gradient would give a vertical pressure variation of scale rho_0 Omega H U, whose ratio to P = rho_0 Omega L U is H/L << 1, so the vertical Coriolis term is negligible and the unstratified limit gives 0 = -(1/rho_0) dp/dz. (4.13, 4.16, 4.19, 4.20; unknown)
- audit reason: This is a deliberately false trap item: the stem's claim that the vertical Coriolis term produces a pressure variation comparable to P = rho_0 Omega L U is intentionally wrong, and the reference answer correctly identifies the ratio H/L << 1 (verified 4.13) against the verified pressure scale 4.16, concluding the vertical Coriolis term is negligible and the unstratified limit is 0 = -(1/rho_0) dp/dz (verified 4.20, obtained from 4.19 with rho = 0). The public stem states rho_0 != 0, the unstratified limit rho -> 0, the order of f_* and u, and H << L, so the decisive preconditions are public. The only gap is that the composite scale-comparison derivation is not kernel-proved (semantic_status not_started), which is an evidence gap rather than a defect.

### qb4::base2::tf — pass_with_gaps (trueFalse, 4.3) — coverage: full

- used verified equations: 4.19, 4.20, 4.16
- audit gap **public_evidence_invalid**: 4.16 hk_eba6b157831e In the scaling estimate, the pressure-gradient acceleration P/(\rho_0 L) has the same scale as the rotation terms, namely \Omega U.
- semantic gap **semantic_unverified_derivation**: As rho -> 0 the buoyancy term -g rho/rho_0 vanishes, leaving 0 = -(1/rho_0) dp/dz, i.e. (4.20) follows from (4.19). (4.19, 4.20; unknown)
- semantic gap **semantic_unverified_derivation**: The alternative vertical balance with the vertical Coriolis term would give a vertical pressure variation of scale rho_0 Omega H U, much smaller than P = rho_0 Omega L U because H << L. (4.16; unknown)
- audit reason: The T/F statement reproduces verified (4.19) and its rho->0 limit (4.20) exactly, with the required rho_0 != 0 and Boussinesq/perturbation-density conditions stated publicly in the stem. The rationale's pressure-scale comparison uses verified (4.16) with H << L, and the qualitative conclusion (p nearly z-independent) is consistent with the verified limit equation. The only unchecked Lean hypothesis is L != 0 for (4.16), which is a harmless denominator caveat that cannot change the truth of the keyed statement. No material defect found; the derivation is source-supported but not semantically reviewed, so the harness may mark pass_with_gaps.

### qb4::base2::sc — pass_with_gaps (singleChoice, 4.3) — coverage: full

- used verified equations: 4.16, 4.19, 4.20
- audit gap **public_evidence_invalid**: 4.19 hk_3f309c0d8875 |f_*| is of order Omega, so |f_* u| has scale Omega U.
- semantic gap **semantic_unverified_derivation**: Setting rho -> 0 removes the buoyancy term from (4.19), leaving (4.20); the vertical Coriolis term gives a pressure variation of scale rho_0 Omega H U, which is smaller than P = rho_0 Omega L U by H/L << 1, so p is nearly independent of z. (4.19, 4.20, 4.16; unknown)
- audit reason: The item uses verified equations (4.19), (4.20) and (4.16); the stem's hydrostatic balance, the unstratified limit equation, and the pressure scale all match the Lean raw_latex exactly. The public stem states rho_0 != 0, the leading-order hydrostatic balance, rho -> 0, P = rho_0 Omega L U, H << L, and the order of f_* and u, covering every relevant source_unclear_hypothesis for the used equations. Option C is the only correct choice: the buoyancy term vanishes, the vertical Coriolis term gives a pressure variation of scale rho_0 Omega H U << P, and the remaining balance is (4.20). The derivation is source-supported but not kernel-verified under semantic review (status not_started), which is a gap rather than a defect.

### qb4::base2::mc — pass_with_gaps (multiChoice, 4.3) — coverage: full

- used verified equations: 4.19, 4.20, 4.16, 4.18, 4.13
- audit gap **public_evidence_invalid**: 4.19 hk_3f309c0d8875 |f_*| is of order Omega, so |f_* u| has scale Omega U.
- audit gap **public_evidence_invalid**: 4.20 hk_9446b840a155 The density perturbation vanishes: \rho = 0 (absence of stratification, equivalently the limit \rho \rightarrow 0).
- semantic gap **semantic_unverified_derivation**: Setting rho -> 0 in (4.19) removes the buoyancy term and yields (4.20), 0 = -(1/rho_0) dp/dz. (4.19, 4.20; unknown)
- semantic gap **semantic_unverified_derivation**: The vertical Coriolis term f_* u produces a vertical pressure variation of scale rho_0 Omega H U, which is H/L of P = rho_0 Omega L U and hence much smaller because H << L. (4.16, 4.18, 4.13; unknown)
- semantic gap **semantic_unverified_derivation**: The hydrostatic reduction requires the geometric disparity H << L; without it the approximation fails (convection plumes, short internal waves). (4.13, 4.19; unknown)
- audit reason: The stem reproduces verified (4.19) and the pressure scale (4.16) exactly, and option A states verified (4.20) obtained by rho -> 0; option B's rho_0 Omega H U scale and H/L << 1 ratio are consistent with (4.18) and (4.13), and option C's claim that the hydrostatic reduction requires H << L matches the scaling chain. Option D is correctly rejected since the unstratified balance is (4.20), not an acceleration-pressure balance. No material missing precondition or wrong expression was found; the only gap is that the Lean derivations are not semantically reviewed, which is a pass_with_gaps note rather than a defect.

### c33::qb1::base1 — pass_with_gaps (qa, 4.4) — coverage: partial

- used verified equations: 4.21c, 4.21d
- used unverified equations: 4.21a, 4.21b
- **minor/unverified_math**: The x- and y-momentum equations are cited as (4.21a,b), which are not kernel-verified (4.21a is source_only; 4.21b is not listed). However, the identical formulas appear inside the verified 4.21c block, so the mathematical content is covered. → fix: Optionally cite (4.21c) for the horizontal momentum components, or add a verified 4.21a/4.21b node.
- semantic gap **semantic_unverified_derivation**: The horizontal momentum equations (4.21a,b) predict u and v with advection, Coriolis deflection, pressure-gradient forcing and eddy-viscous diffusion; the hydrostatic relation determines the vertical pressure gradient from density; continuity constrains the three-dimensional velocity field. (4.21c, 4.21d; unknown)
- suggested fix: Cite (4.21c) for the horizontal momentum components (or add verified 4.21a/4.21b nodes) so the citation matches the kernel-verified record.
- audit reason: The reference answer reproduces the verified 4.21c momentum block (x, y, and hydrostatic z components) and the verified 4.21d continuity equation exactly, with correct signs, 1/ρ0 factor, Coriolis terms and eddy-viscosity divergence terms. The public stem states the Boussinesq approximation, constant ρ0>0 (hence ρ0≠0), constant g, and the hydrostatic and incompressible forms, covering the only required hypothesis (hrho0). The only gap is that the horizontal components are cited as 4.21a,b rather than the verified 4.21c, which is a minor citation/coverage note since the formulas themselves are kernel-verified.

### qb1::base1::mc — pass_with_gaps (multiChoice, 4.4) — coverage: partial

- used verified equations: 4.21c, 4.21d
- used unverified equations: 4.21a
- audit reason: The item is a recapitulation check on equations (4.21a–d). Options A, B, and C match the kernel-verified 4.21c record exactly (-fv in x-momentum, +fu in y-momentum, 0 = -∂_z p - ρg), and option D is correctly rejected because verified 4.21d gives divergence zero, not ρ. The public stem states constant ρ0 > 0, covering the only relevant nonzero-denominator condition (ρ0 ≠ 0) for the 1/ρ0 terms. No derivation is asserted beyond direct equation identification, so no overclaim or missing precondition defect arises.

### c33::qb1::base2 — pass_with_gaps (qa, 4.4) — coverage: partial

- used verified equations: 4.21e, 4.21c, 4.21d
- used unverified equations: 4.21a
- audit gap **public_evidence_invalid**: 4.21c hk_f218b374f4fa \rho_0 \neq 0
- audit gap **public_evidence_invalid**: 4.21e hk_543c3938296c u, v, w, and rho are differentiable enough for the product rule and divergence to apply.
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- semantic gap **semantic_unverified_derivation**: The five equations (4.21a–e) form a closed system for the five unknowns u, v, w, p, ρ, and this closed set is called the primitive equations. (4.21c, 4.21d, 4.21e; unknown)
- audit reason: The item's density equation matches the kernel-verified 4.21e exactly (advective LHS, horizontal A and vertical κ_E diffusion RHS), and the qualitative references to the momentum equations and incompressible continuity match verified 4.21c and 4.21d. The public assumptions state ρ0>0 (hence ρ0≠0), sufficient differentiability, and the eddy-coefficient parameterization, covering the relevant source-unclear hypotheses for the used equations. The closure/primitive-equations remark is a textbook-level counting statement not kernel-verified, but it is not an overclaim beyond the source and does not contradict Lean. No material defect found; the only gap is that the closure claim lacks a kernel-verified derivation, which the harness may record as a pass_with_gaps.

### qb1::base2::trap — pass_with_gaps (counterexample, 4.4) — coverage: partial

- used verified equations: 4.21e, 4.21c
- used unverified equations: 4.21a
- audit gap **public_evidence_invalid**: 4.21c hk_f218b374f4fa \rho_0 \neq 0
- audit gap **public_evidence_invalid**: 4.21e hk_543c3938296c u, v, w, and rho are differentiable enough for the product rule and divergence to apply.
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- semantic gap **semantic_unverified_derivation**: In (4.21e) the horizontal diffusion terms carry $\mathcal{A}$ and the vertical term carries $\kappa_E$, so the trap statement's assignment of $\mathcal{A}$ to the vertical term is false; the five equations (4.21a–e) close for $u,v,w,p,\rho$. (4.21e, 4.21c; unknown)
- audit reason: This is a deliberately false trap item: the stem's claim that the vertical diffusion term uses $\mathcal{A}$ is intentionally wrong, and the reference answer's correction $\partial_z(\kappa_E\partial_z\rho)$ with $\mathcal{A}$ on the horizontal terms matches the kernel-verified 4.21e exactly. The closure claim (five equations 4.21a–e for $u,v,w,p,\rho$) is consistent with the verified 4.21c record. The public assumptions state $\rho_0>0$ (hence $\rho_0\ne0$), the eddy-coefficient parameterization, and sufficient differentiability, covering the relevant Lean hypotheses; the only unstated flux-form parent balance is not needed to decide the coefficient assignment. No material defect found.

### qb1::base2::tf — pass_with_gaps (trueFalse, 4.4) — coverage: partial

- used verified equations: 4.21e, 4.21c, 4.21d
- used unverified equations: 4.21a
- semantic gap **semantic_unverified_derivation**: Equation (4.21e) has horizontal diffusion with coefficient A and vertical diffusion with coefficient κ_E, and the five equations (4.21a–e) form a closed system for u,v,w,p,ρ. (4.21e, 4.21c, 4.21d; unknown)
- audit reason: The T/F statement is a direct reading of kernel-verified equations: 4.21e has ∂x(A∂xρ)+∂y(A∂yρ)+∂z(κ_E∂zρ), confirming A horizontal and κ_E vertical, and 4.21c/4.21d supply the momentum and continuity equations that, with 4.21e, form the five-equation system in u,v,w,p,ρ. The statement makes no derivation beyond this reading, so the unstated smoothness/ρ0≠0 hypotheses are not material to the truth of the claim. No expression mismatch, key contradiction, or overclaim is present.

### qb1::base2::mc — pass_with_gaps (multiChoice, 4.4) — coverage: partial

- used verified equations: 4.21e, 4.21c, 4.21d
- used unverified equations: 4.21a
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- semantic gap **semantic_unverified_derivation**: The five equations (4.21a–e) correspond to the five unknowns u, v, w, p, ρ, so the system is closed (D is false). (4.21c, 4.21d, 4.21e; unknown)
- audit reason: The keyed options A, B, C are literally the verified 4.21e left-hand side and its horizontal (A) and vertical (κ_E) diffusion terms, and the stem's constant ρ0>0 supplies the nonzero reference density needed by 4.21c. Option D is correctly excluded: the verified 4.21c–e system has five unknowns (u,v,w,p,ρ) for five equations. The only unstated items are the flux-form parent balance and differentiability caveats, which are not needed to decide the qualitative options and do not affect the key.

### c33::qb2::base1 — pass_with_gaps (qa, 4.4) — coverage: full

- used verified equations: 4.22a, 4.21c, 4.21d, 032
- semantic gap **semantic_unverified_derivation**: Expanding the flux terms by the product rule gives \partial(uu)/\partial x+\partial(vu)/\partial y+\partial(wu)/\partial z = u\partial u/\partial x+v\partial u/\partial y+w\partial u/\partial z + u(\partial u/\partial x+\partial v/\partial y+\partial w/\partial z), and incompressibility eliminates the last term, so the conservative and non-conservative advective forms are equivalent. (032, 4.21c, 4.21d, 4.22a; unknown)
- audit reason: The item uses the kernel-verified flux-form x-momentum LHS (032), the non-conservative x-momentum equation (4.21c), continuity (4.21d), and the verified RHS (4.22a); all expressions in the reference answer match the verified raw_latex term for term. The public stem states the Boussinesq approximation with constant reference density rho_0>0 (so 1/rho_0 is defined) and sufficient differentiability of u,v,w,rho, and the reference answer explicitly invokes the incompressible continuity equation, so no material precondition is missing. The product-rule/continuity equivalence is a standard identity supported by the source and the verified component equations, though the Lean derivation itself is not semantically reviewed (a gap, not a defect). No overclaim, key ambiguity, or wrong expression was found.

### qb2::base1::trap — fail (counterexample, 4.4) — coverage: full

- used verified equations: 4.22a, 4.21c, 4.21d
- **material/missing_premise**: The public statement does not state that the velocity components are sufficiently differentiable for the product rule, although the item's correction explicitly relies on applying the product rule to the flux terms. → fix: Add to the public stem/statement: 'Assume the velocity components are sufficiently differentiable for the product rule to apply.'
- **material/missing_premise**: Required Lean hypothesis not stated in public text for (4.22a): The velocity components u, v, and w are sufficiently differentiable for the product rule and for the displayed derivatives to exist. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: The product rule alone does not make the conservative flux terms equal to the non-conservative advective terms; the extra term u(∂u/∂x+∂v/∂y+∂w/∂z) vanishes only by incompressible continuity. (4.22a, 4.21c, 4.21d; unknown)
- suggested fix: State explicitly in the public stem that the velocity components are sufficiently differentiable for the product rule, and retain the corrected explanation that the extra u∇·u term vanishes only by incompressible continuity.
- audit reason: The trap statement is intentionally false, and the reference answer correctly gives the product-rule expansion and the need for incompressible continuity, matching verified equations 4.22a, 4.21c, and 4.21d. However, the public statement omits the required differentiability condition for applying the product rule, which is a material missing precondition under the Chapter 4 strict policy. The derivation is source-supported but not kernel-verified as a derivation because the Lean semantic review status is not_started.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.4) — coverage: full

- used verified equations: 4.21c, 4.21d, 4.22a
- semantic gap **semantic_unverified_derivation**: Expanding the conservative flux terms by the product rule and using incompressible continuity makes them equal to the non-conservative advective terms. (4.21c, 4.21d, 4.22a; unknown)
- audit reason: The T/F statement asserts the standard identity ∂(uu)/∂x+∂(vu)/∂y+∂(wu)/∂z = u∂u/∂x+v∂u/∂y+w∂u/∂z under ∂u/∂x+∂v/∂y+∂w/∂z=0, which matches verified equations 4.21c, 4.21d and 4.22a (032). The public statement explicitly supplies the needed preconditions: constant ρ0>0 (hence ρ0≠0), sufficient differentiability for the product rule, and incompressibility. The rationale's expansion is algebraically correct, and the key (true) is consistent. The only gap is that Lean's semantic review of the derivation is not_started, which is an evidence gap, not a defect in the item.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.4) — coverage: full

- used verified equations: 4.22a, 032, 4.21c, 4.21d
- semantic gap **semantic_unverified_derivation**: Option B is the conservative flux form (4.22a): flux-divergence advective terms, -fv Coriolis, and ν_E vertical diffusion; option A is the non-conservative advective form; option C has wrong Coriolis sign; option D uses A instead of ν_E vertically. (4.22a, 032, 4.21c, 4.21d; unknown)
- audit reason: Option B's LHS matches kernel-verified 032 (flux-form advective terms with -fv) and its RHS matches kernel-verified 4.22a (pressure gradient with 1/ρ0, horizontal A diffusion, vertical ν_E diffusion). The stem publicly states the Boussinesq constant ρ0>0 (hence ρ0≠0), sufficient differentiability, and incompressible continuity, covering the relevant Lean hypotheses. Distractors A (non-conservative 4.21c form), C (wrong Coriolis sign), and D (A instead of ν_E vertically) are correctly classified by the rationale. No material defect found; the only gap is that the Lean derivation is not semantically reviewed, which does not affect the item's correctness.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.4) — coverage: full

- used verified equations: 4.22a, 4.21c, 4.21d, 032
- semantic gap **semantic_unverified_derivation**: The conservative x-momentum advective terms are ∂(uu)/∂x+∂(vu)/∂y+∂(wu)/∂z, obtained from the nonconservative advective terms using continuity (032, 4.21c, 4.21d; unknown)
- semantic gap **semantic_unverified_derivation**: The x-momentum Coriolis term is -fv (so +fv is false) and the vertical diffusion term uses ν_E, not A (4.21c, 4.22a; unknown)
- audit reason: The item's keyed options A and C match the kernel-verified conservative x-momentum LHS (032) and RHS (4.22a) exactly, and the distractors B (+fv) and D (A in the vertical diffusion term) are correctly classified as false against verified 4.21c and 4.22a. The public stem states the Boussinesq constant ρ0>0 (hence ρ0≠0), sufficient differentiability, and incompressibility, covering the relevant hypotheses for the used equations. The only gap is that the flux-form rewrite is not kernel-verified as a derivation (semantic_status not_started), which is a coverage gap rather than a defect.

### c33::qb2::base2 — pass_with_gaps (qa, 4.4) — coverage: full

- used verified equations: 4.22b, 4.22c, 4.21c, 4.21d, 4.21e
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- semantic gap **semantic_unverified_derivation**: Applying the product rule to the flux terms produces the non-conservative advective terms plus a term proportional to the velocity divergence; incompressible continuity sets that term to zero, so the flux forms are equivalent to the non-conservative forms, with Coriolis, pressure-gradient and eddy terms unchanged. (4.22b, 4.22c, 4.21c, 4.21d, 4.21e; unknown)
- audit reason: The item's conservative y-momentum and density equations match the verified 4.22b/4.22c right-hand sides and the product-rule/continuity rewrites of the verified 4.21c/4.21e advective terms, with 4.21d supplying the divergence-free condition. All relevant Lean-required hypotheses (rho_0>0, sufficient differentiability, incompressibility, eddy-diffusivity parameterization) are stated in the public stem. The equivalence derivation is source-supported but not kernel-verified as a derivation (semantic_status not_started), which is a coverage gap rather than a defect.

### qb2::base2::tf — pass_with_gaps (trueFalse, 4.4) — coverage: full

- used verified equations: 4.22c, 4.21e, 4.21d
- semantic gap **semantic_unverified_derivation**: The conservative density equation (4.22c) has advective terms ∂(uρ)/∂x+∂(vρ)/∂y+∂(wρ)/∂z and vertical diffusion term ∂_z(κ_E ∂_z ρ). (4.22c, 4.21e, 4.21d; unknown)
- audit reason: The item's statement matches the kernel-verified flux-form density equation 4.22c: the advective terms ∂(uρ)/∂x+∂(vρ)/∂y+∂(wρ)/∂z and the vertical diffusion term ∂_z(κ_E ∂_z ρ) are exactly as verified, with continuity 4.21d and the non-conservative 4.21e consistent. The public statement includes the Boussinesq/constant ρ0>0, sufficient differentiability, and incompressible continuity preconditions. The only unstated item is the implicit flux-form parent balance, which is not needed to decide the truth of the stated expression and is not material. No material defect found; the derivation is source-supported but not semantically reviewed in Lean, which is a gap rather than a failure.

### qb2::base2::sc — pass_with_gaps (singleChoice, 4.4) — coverage: full

- used verified equations: 4.22c, 4.21e, 4.21d
- audit gap **public_evidence_invalid**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- semantic gap **semantic_unverified_derivation**: Option A is the conservative density equation (4.22c), obtained from the non-conservative form 4.21e by using incompressible continuity 4.21d. (4.22c, 4.21e, 4.21d; unknown)
- audit reason: The keyed option A exactly matches the kernel-verified 4.22c RHS and the flux-form density equation, while option B matches the verified non-conservative 4.21e and is correctly rejected as the conservative form. The public stem states the Boussinesq/constant-rho0 setting, sufficient differentiability, and incompressible continuity, and the rationale correctly distinguishes the horizontal A and vertical kappa_E diffusivities. No material expression, precondition, or key defect was found; the only gap is that the Lean derivation is not semantically reviewed, which does not make the item defective.

### c34::qb1::base — pass_with_gaps (qa, 4.5) — coverage: partial

- used verified equations: 038, 4.23, 4.24
- used unverified equations: 4.21a
- semantic gap **semantic_unverified_derivation**: Dividing the retained-term scale sequence by ΩU yields 1/(ΩT), U/(ΩL), U/(ΩL), (WL/UH)(U/ΩL), 1, P/(ρ0ΩLU), A/(ΩL^2), νE/(ΩH^2). (038; unknown)
- semantic gap **semantic_unverified_derivation**: Ro_T = 1/(ΩT) compares local time rate of change to the Coriolis force; Ro = U/(ΩL) compares advection to the Coriolis force. (4.23, 4.24; unknown)
- semantic gap **semantic_unverified_derivation**: From T ≳ 1/Ω one gets Ro_T ≲ 1; from U/L ≲ Ω one gets Ro ≲ 1; from W ≲ (H/L)U one gets WL/(UH) ≲ 1, hence (WL/UH)(U/ΩL) is at most of order unity. (4.23, 4.24; unknown)
- audit reason: The item's scaled sequence is exactly the kernel-verified sequence 038 divided term-by-term by ΩU, and the named ratios Ro_T = 1/(ΩT) and Ro = U/(ΩL) match the kernel-verified definitions 4.23 and 4.24. All nonzero denominators the divisions require (Ω, U, T, L, H, ρ0) are stated explicitly in the public stem, and the three order-of-magnitude relations used for the bounds are also stated in the stem, so the derived bounds Ro_T ≲ 1, Ro ≲ 1 and (WL/UH)(U/ΩL) ≲ 1 follow correctly. The only gap is that the Lean derivations are not semantically reviewed (semantic_status not_started), so kernel_verified_derivation is false; this is an evidence gap, not a mathematical defect.

### c34::qb1::trap — fail (counterexample, 4.5) — coverage: partial

- used verified equations: 038, 4.23, 4.24
- used unverified equations: 4.21a
- **material/other**: The item is a trap/counterexample whose own reference_answer and counterexample metadata state that the displayed statement is true: the question text correctly gives the ratio sequence, correctly identifies Ro_T and Ro, and correctly says the product is at most order unity using both W ≲ (H/L)U and U/L ≲ Ω. The counterexample.whyFalse field itself concedes 'The statement is internally consistent with the scaling relations, so no false premise survives; the trap must be redesigned around a genuinely false identification.' There is therefore no false premise for the solver to detect, and the reference_answer's claim that 'the statement is incorrect as a claim about which ratio is bounded by which relation' is not supported by the question text, which never asserts that W ≲ (H/L)U alone suffices. → fix: Either rewrite the displayed statement so it contains a genuine error (e.g. assert that the fourth entry is WL/(UH) alone, or that W ≲ (H/L)U alone bounds the product, or misidentify Ro_T/Ro), or convert the item to a true/false or short-answer item whose key matches the (correct) statement.
- semantic gap **semantic_unverified_derivation**: Dividing the eight retained-term scales by ΩU yields 1/(ΩT), U/(ΩL), U/(ΩL), (WL/UH)(U/(ΩL)), 1, P/(ρ0ΩLU), A/(ΩL^2), ν_E/(ΩH^2), with Ro_T = 1/(ΩT) and Ro = U/(ΩL). (038, 4.23, 4.24; unknown)
- semantic gap **semantic_unverified_derivation**: The product (WL/UH)(U/(ΩL)) is at most of order unity only when both W ≲ (H/L)U and U/L ≲ Ω are used. (038, 4.24; unknown)
- suggested fix: Introduce a genuine false premise into the displayed statement (for example: 'the fourth entry is WL/(UH), which is at most of order unity because W ≲ (H/L)U'), then keep the reference_answer's correction that the entry is (WL/UH)(U/(ΩL)) and requires both W ≲ (H/L)U and U/L ≲ Ω.
- audit reason: The mathematical content is sound: the eight-term scale sequence matches verified equation 038, the quotients by ΩU are correct, and Ro_T = 1/(ΩT) and Ro = U/(ΩL) match verified 4.23 and 4.24, with all nonzero-scale preconditions stated publicly. However, the item is a counterexample/trap whose displayed statement is in fact true, and its own counterexample metadata admits no false premise survives; the reference_answer's assertion that the statement is 'incorrect' is not borne out by the question text, which never claims the product is bounded by W ≲ (H/L)U alone. As written the trap has no detectable flaw, so the keyed correction is unsupported.

### c34::qb1::tf — pass_with_gaps (trueFalse, 4.5) — coverage: partial

- used verified equations: 038, 4.23, 4.24
- used unverified equations: 4.21a
- semantic gap **semantic_unverified_derivation**: Dividing each retained-term scale by Omega U yields the listed dimensionless ratio sequence, with the first two entries being Ro_T = 1/(Omega T) and Ro = U/(Omega L). (038, 4.23, 4.24; unknown)
- semantic gap **semantic_unverified_derivation**: Ro_T <= O(1) when T >= 1/Omega and Ro <= O(1) when U/L <= Omega. (4.23, 4.24; unknown)
- audit reason: The item's eight retained-term scales match verified equation 038 exactly, and the eight ratios obtained by dividing by Omega U are algebraically correct term by term. The named quantities Ro_T = 1/(Omega T) and Ro = U/(Omega L) match verified equations 4.23 and 4.24, and the statement explicitly declares all scales nonzero, so the divisions and the order-of-magnitude bounds Ro_T, Ro <= O(1) under T >= 1/Omega and U/L <= Omega are legitimate. No material missing precondition, wrong expression, or overclaim was found; the only gap is that the Lean records are not semantically reviewed, which is a harness-tracked gap rather than an item defect.

### c34::qb1::sc — pass_with_gaps (singleChoice, 4.5) — coverage: partial

- used verified equations: 038
- used unverified equations: 4.21a
- semantic gap **semantic_unverified_derivation**: Dividing the retained-term scale sequence (U/T, U²/L, U²/L, WU/H, ΩU, P/(ρ0L), AU/L², νE U/H²) term-by-term by ΩU yields option A. (038; unknown)
- audit reason: The item uses the kernel-verified scale sequence 038 and asks for term-by-term division by ΩU. Option A reproduces exactly (U/T)/(ΩU)=1/(ΩT), (U²/L)/(ΩU)=U/(ΩL) twice, (WU/H)/(ΩU)=W/(ΩH)=(WL/UH)(U/(ΩL)), 1, P/(ρ0ΩLU), A/(ΩL²), νE/(ΩH²). The stem states all scales are nonzero, covering the denominators Ω, U, T, L, H, ρ0. Distractors B, C, D each differ by a genuine algebraic error as the rationale states, so the key is unique. The only gap is that the Lean record's semantic review is not_started, so the derivation is not kernel-verified as a derivation; this is an evidence gap, not a defect.

### c34::qb1::mc — pass_with_gaps (multiChoice, 4.5) — coverage: partial

- used verified equations: 038, 4.23, 4.24
- used unverified equations: 4.21a
- audit gap **public_evidence_invalid**: 4.23 hk_59a204eb4972 Ro_T is defined as the dimensionless ratio of the local time-rate scale to the Coriolis acceleration scale.
- audit gap **public_evidence_invalid**: 4.24 hk_b4fbab259544 The Rossby number is formed as an order-of-magnitude comparison of advective acceleration with Coriolis acceleration.
- semantic gap **semantic_unverified_derivation**: Ro_T = 1/(ΩT) compares the local time rate of change to the Coriolis force and satisfies Ro_T ≲ 1 under T ≳ 1/Ω. (4.23, 038; unknown)
- semantic gap **semantic_unverified_derivation**: Ro = U/(ΩL) compares advection to the Coriolis force and satisfies Ro ≲ 1 under U/L ≲ Ω. (4.24, 038; unknown)
- semantic gap **semantic_unverified_derivation**: The product (WL/UH)(U/ΩL) is at most of order unity, since W ≲ (H/L)U gives WL/(UH) ≲ 1 and U/L ≲ Ω gives Ro ≲ 1. (4.24, 038; unknown)
- audit reason: The stem's term-scale list matches kernel-verified equation 038 exactly, and options A and C state the verified definitions 4.23 (Ro_T = 1/(ΩT)) and 4.24 (Ro = U/(ΩL)) with the correct physical interpretations (local time rate vs. advection compared to Coriolis). Option B is correctly rejected because it mislabels Ro as the temporal comparison. Option D's product (WL/UH)(U/ΩL) is bounded by 1 by combining the publicly stated assumptions W ≲ (H/L)U and U/L ≲ Ω, so the key {A, C, D} is consistent. All nonzero denominators and the positivity of H and L are stated in the public stem; the only unstated Lean side conditions (U>0, T>0, Ω>0) are immaterial since the item's claims are order-of-magnitude bounds unaffected by sign. No material defect found.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.5) — coverage: full

- used verified equations: 4.25, 038
- audit gap **public_evidence_invalid**: 4.25 hk_a3e40c2d569b Omega != 0
- audit gap **public_evidence_invalid**: 4.25 hk_cb93f8bdf09e H != 0
- audit reason: The item is a deliberately false trap: it asserts Ek = \mathcal{A}/(\Omega L^2), and the reference answer correctly rejects this and gives Ek = \nu_E/(\Omega H^2), which matches kernel-verified equation 4.25 exactly. The verified ratio sequence 038 confirms both friction scales appear after division by \Omega U, so the explanation that only the vertical-friction ratio is named is consistent. The two Lean-required nonzero denominators (\Omega\neq0, H\neq0) are stated verbatim in the public reference answer. No material defect found.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.5) — coverage: full

- used verified equations: 4.25, 038
- semantic gap **semantic_unverified_derivation**: Only the vertical-friction ratio is named: Ek = ν_E/(Ω H²); the horizontal ratio 𝒜/(Ω L²) is unnamed. (4.25, 038; unknown)
- audit reason: The item's keyed option B reproduces the kernel-verified definition Ek = ν_E/(Ω H²) from equation 4.25, and the two friction ratios in the stem follow from the verified scale list 038 (𝒜U/L² and ν_E U/H² divided by ΩU). The public stem explicitly states the only nonzero-denominator conditions the used equations require (Ω ≠ 0, H ≠ 0), so no material precondition is missing. Distractors A, C, D are correctly classified as false by the rationale (the horizontal ratio is unnamed; the pressure ratio is not the Ekman number). No overclaim of a Lean-proved derivation is made.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.5) — coverage: full

- used verified equations: 4.25, 038
- semantic gap **semantic_unverified_derivation**: The vertical-friction ratio nu_E/(Omega H^2) is the named Ekman number and measures vertical friction relative to the Coriolis term; the horizontal ratio mathcal{A}/(Omega L^2) is unnamed. (4.25, 038; unknown)
- audit reason: The item's keyed options A and C rest on the kernel-verified definition Ek = nu_E/(Omega H^2) (eq. 4.25) and on the scaled friction terms mathcal{A}U/L^2 and nu_E U/H^2 in eq. 038, both of which match the item's expressions exactly. The only Lean-required side conditions for 4.25 (Omega != 0, H != 0) are stated verbatim in the public stem, so no material precondition is missing. Distractors B and D are correctly classified as false by the rationale, and no overclaim of a Lean-proved derivation is made.

### c34::qb2::base2 — pass_with_gaps (qa, 4.5) — coverage: full

- used verified equations: 4.25
- semantic gap **semantic_unverified_derivation**: With nu_E=10^-2 m^2/s, Omega=7.3e-5 s^-1, H=100 m, Ek = nu_E/(Omega H^2) ≈ 1.4e-2, which is small. (4.25; unknown)
- semantic gap **semantic_unverified_derivation**: Small Ek does not license dropping the vertical friction term, because vertical friction creates an important boundary layer. (4.25; unknown)
- audit reason: The item uses only the Ekman-number definition 4.25, whose expression matches the kernel-verified formula exactly, and the public stem explicitly states the two nonzero-denominator conditions Omega != 0 and H != 0 required by the Lean theorem. The numerical evaluation (≈1.4×10^-2) is arithmetically correct. The qualitative conclusion that small Ek does not justify dropping vertical friction (boundary-layer argument) is a physical statement consistent with the source and not contradicted by any verified record; it is not claimed to be a Lean-proved derivation.

### qb2::base2::trap — pass_with_gaps (counterexample, 4.5) — coverage: full

- used verified equations: 4.25
- audit gap **public_evidence_invalid**: 4.25 hk_a3e40c2d569b Omega != 0
- audit gap **public_evidence_invalid**: 4.25 hk_cb93f8bdf09e H != 0
- semantic gap **semantic_unverified_derivation**: Although Ek is small, the vertical friction term must be retained because vertical friction creates an important boundary layer. (4.25; unknown)
- audit reason: The item is a deliberately false trap statement about discarding vertical friction when Ek is small. Its only mathematical expression, Ek = nu_E/(Omega H^2), matches the kernel-verified definition 4.25, and the public assumptions state the required nonzero denominators Omega != 0 and H != 0. The reference answer correctly rejects the trap and gives the standard boundary-layer correction; the Lean record does not formalize that qualitative derivation, but the item does not overclaim that it does.

### qb2::base2::sc — pass_with_gaps (singleChoice, 4.5) — coverage: full

- used verified equations: 4.25
- semantic gap **semantic_unverified_derivation**: Although Ek is small, the vertical friction term must be retained because vertical friction creates a very important boundary layer (key B). (4.25; unknown)
- audit reason: The item is a qualitative single-choice question whose only mathematical content is the Ekman-number definition Ek = ν_E/(ΩH²), which matches kernel-verified equation (4.25) exactly, and the stem publicly states the required nonzero denominators Ω≠0 and H≠0. The keyed option B (retain vertical friction because it forms an important boundary layer) is consistent with the verified definition and the textbook rationale; distractors A, C, D are correctly classified as wrong. The only gap is that the qualitative boundary-layer claim is not itself kernel-verified (semantic review not started), which is an evidence gap rather than a material defect, so the item passes with medium confidence.

### qb2::base2::mc — pass_with_gaps (multiChoice, 4.5) — coverage: full

- used verified equations: 4.25
- semantic gap **semantic_unverified_derivation**: With nu_E=1e-2 m^2/s, Omega=7.3e-5 s^-1, H=100 m, Ek ≈ 1.4e-2 (option A). (4.25; unknown)
- audit reason: The item's only quantitative content is the Ekman-number definition, which matches kernel-verified equation 4.25 exactly, and the stem publicly states the required nonzero denominators Omega != 0 and H != 0. Option A's arithmetic (1e-2/(7.3e-5 * 100^2) ≈ 1.37e-2 ≈ 1.4e-2) is correct, and the qualitative claims in C (vertical friction retained because of the boundary layer) and D (molecular-viscosity lab Ek ~ 6e-6, smaller than the geophysical value) are consistent with the small-Ek discussion and do not contradict any verified Lean statement; B is correctly rejected. No material missing precondition, wrong expression, or overclaim was found.

### c34::qb2::base3 — pass_with_gaps (qa, 4.5) — coverage: full

- used verified equations: 4.24, 4.25, 4.26
- semantic gap **semantic_unverified_derivation**: Re = UL/ν_E = (Ro/Ek)(L/H)^2 (4.24, 4.25, 4.26; unknown)
- semantic gap **semantic_unverified_derivation**: For geophysical flows Ro is O(1) or less, Ek << 1, and H/L << 1, hence Re is extremely large. (4.26; unknown)
- audit reason: The item uses the verified definitions of Ro (4.24) and Ek (4.25) and the verified identity 4.26; the displayed algebra and final expression match Lean exactly. All nonzero-denominator conditions (Ω, L, H, ν_E) and the definition Re=UL/ν_E are stated in the public stem, and the magnitude conclusion is explicitly framed as an order-of-magnitude regime with Ro ~ O(1) or less, Ek << 1, and H/L << 1. The only gap is that the Lean records for 4.24–4.26 are not semantically reviewed, so the derivation is not counted as kernel-verified, but this is an evidence gap rather than a defect in the item.

### qb2::base3::trap — pass_with_gaps (counterexample, 4.5) — coverage: full

- used verified equations: 4.24, 4.25, 4.26
- semantic gap **semantic_unverified_derivation**: The correct identity is Re=(Ro/Ek)(L/H)^2, obtained by writing UL/nu_E=(U/(Omega L))(Omega H^2/nu_E)(L^2/H^2). (4.24, 4.25, 4.26; unknown)
- audit reason: The item is an intentional trap: the displayed formula with (H/L)^2 is false, while the reference answer correctly gives Re=(Ro/Ek)(L/H)^2, matching kernel-verified equation 4.26 and the verified definitions 4.24 and 4.25. All nonzero denominators needed for the algebraic identity are stated publicly. The derivation is source-supported and kernel-verified as an expression, though semantic review is not_started, so no Lean-proved derivation is claimed.

### qb2::base3::tf — pass_with_gaps (trueFalse, 4.5) — coverage: full

- used verified equations: 4.24, 4.25, 4.26
- semantic gap **semantic_unverified_derivation**: The identity Re=(Ro/Ek)(L/H)^2 follows by regrouping UL/ν_E using the definitions of Ro and Ek. (4.24, 4.25, 4.26; unknown)
- audit reason: The true/false statement uses the verified definitions of Ro (4.24) and Ek (4.25) and the verified identity (4.26). The displayed expressions match the Lean formulas, and the public statement explicitly includes all nonzero denominator conditions Ω≠0, L≠0, H≠0, and ν_E≠0 needed for the algebraic identity. The rationale correctly describes the regrouping derivation; the only gap is that semantic review of the derivation is not marked passed, which is a harness-tracked evidence gap rather than a defect in the item.

### qb2::base3::sc — pass_with_gaps (singleChoice, 4.5) — coverage: full

- used verified equations: 4.24, 4.25, 4.26
- semantic gap **semantic_unverified_derivation**: Writing Re = UL/nu_E = (U/(Omega L))(Omega H^2/nu_E)(L^2/H^2) gives Re = (Ro/Ek)(L/H)^2. (4.24, 4.25, 4.26; unknown)
- audit reason: The item's keyed option A is exactly the kernel-verified identity of equation 4.26, Re = (Ro/Ek)(L/H)^2, built from the verified definitions 4.24 and 4.25. All nonzero denominators the identity needs (Omega, L, H, nu_E) are stated in the public stem, and the distractors B, C, D are correctly identified as false in the rationale. The only gap is that the Lean derivation is not semantically reviewed (semantic_status not_started), which is a harness-tracked gap rather than a defect in the item.

### qb2::base3::mc — pass_with_gaps (multiChoice, 4.5) — coverage: full

- used verified equations: 4.24, 4.25, 4.26
- semantic gap **semantic_unverified_derivation**: A is the exact identity Re=(Ro/Ek)(L/H)^2. (4.24, 4.25, 4.26; unknown)
- semantic gap **semantic_unverified_derivation**: B: Ro of order unity or slightly less, Ek<<1, H/L<<1 imply Re is extremely large. (4.26; unknown)
- audit reason: The item uses verified equations 4.24, 4.25 and 4.26. Option A matches the kernel-verified identity Re=(Ro/Ek)(L/H)^2 exactly, and the stem states all nonzero denominators (Omega, L, H, nu_E) required by 4.26. Option C is the inverted distractor and D reverses the conclusion; B's magnitude claim follows from the verified identity under the stated scaling regime. No material missing precondition or overclaim was found; the only gap is that semantic review of the derivation is not_started, which is a harness-tracked gap rather than a defect.

### c34::qb2::base4 — pass_with_gaps (qa, 4.5) — coverage: full

- used verified equations: 4.27, 4.24
- audit gap **public_evidence_invalid**: 4.24 hk_856ec55201b7 With characteristic velocity U and horizontal length scale L, advective acceleration scales as U^2/L and Coriolis acceleration as Omega U.
- audit gap **public_evidence_invalid**: 4.27 hk_9b4181be9987 The density anomaly changes by O(Delta rho) over the vertical scale H.
- audit gap **public_evidence_invalid**: 4.27 hk_b07ff4c6a646 Horizontal gradients scale as ∂/∂x ~ 1/L and horizontal inertia scales as U^2/L.
- semantic gap **semantic_unverified_derivation**: The ratio of the hydrostatic terms is (gΔρ)/(P/H) = gHΔρ/P = gHΔρ/(ρ0ΩLU) = Ro·gHΔρ/(ρ0U²), defining Ri = gHΔρ/(ρ0U²). (4.27, 4.24; unknown)
- audit reason: The item's Richardson-number definition matches kernel-verified equation 4.27 exactly, and the intermediate Rossby factor matches verified 4.24. All nonzero denominators and scale definitions required by the used equations are stated in the public stem. The derivation is source-supported but not kernel-verified as a derivation, which is a gap rather than a material defect.

### qb2::base4::trap — pass_with_gaps (counterexample, 4.5) — coverage: full

- used verified equations: 4.27, 4.24
- audit gap **public_evidence_invalid**: 4.24 hk_fbe7d0121ffe Omega != 0
- audit gap **public_evidence_invalid**: 4.24 hk_7f7a5c5dae1e L != 0
- audit gap **public_evidence_invalid**: 4.24 hk_785750b62fa5 U > 0 and Omega > 0 are nonzero characteristic scales.
- audit gap **public_evidence_invalid**: 4.27 hk_86b3ceb6d39d H is a vertical length scale, U is a horizontal velocity scale, Delta rho is a characteristic density anomaly, L is a horizontal length scale, and rho0 is a nonzero reference density.
- semantic gap **semantic_unverified_derivation**: The ratio of hydrostatic terms is gHΔρ/(ρ0ΩLU) = Ro·gHΔρ/(ρ0U²), so the Richardson number is Ri = gHΔρ/(ρ0U²), not its reciprocal. (4.27, 4.24; unknown)
- audit reason: This is a deliberately false trap item: the trap statement claims Ri is the reciprocal, and the reference answer correctly identifies the error and gives Ri = gHΔρ/(ρ0U²), which matches kernel-verified equation 4.27 exactly. The rationale's substitution P = ρ0ΩLU and factoring of Ro = U/(ΩL) uses verified equation 4.24 and is algebraically correct. The public assumptions state the nonzero denominators (ρ0, L, Ω, U, H) and P = ρ0ΩLU, so no material precondition is missing for the corrected claim. The only gap is that the Lean derivation is not semantically reviewed (kernel_verified_derivation false), which is a coverage note, not a defect in the item.

### qb2::base4::tf — pass_with_gaps (trueFalse, 4.5) — coverage: full

- used verified equations: 4.27
- semantic gap **semantic_unverified_derivation**: The Richardson number is defined as Ri = gHΔρ/(ρ0U²), obtained from the ratio of the hydrostatic terms after using P = ρ0ΩLU. (4.27; unknown)
- audit reason: The T/F statement reproduces the kernel-verified Richardson-number definition (4.27) exactly, and the public statement explicitly supplies the nonzero denominators ρ0, U, H and the scale identifications required by the Lean theorem. The rationale's derivation (hydrostatic-term ratio) is source-supported but not kernel-verified under a passed semantic review, which is a gap rather than a defect since the keyed claim is only the definition. No material missing precondition, wrong expression, or overclaim is present.

### qb2::base4::sc — fail (singleChoice, 4.5) — coverage: full

- used verified equations: 4.27, 4.24
- **material/missing_premise**: The public stem states only nonzero denominators and P = rho0 Omega L U. It does not state the scaling assumptions required by verified equation 4.27: that H is a vertical scale, U a horizontal velocity scale, Delta rho a characteristic density anomaly, that the density anomaly changes by O(Delta rho) over H, that horizontal gradients scale as 1/L and horizontal inertia as U^2/L, and that the ratio is an order-of-magnitude comparison disregarding order-unity coefficients. Without these, the claimed identification of the Richardson number from the hydrostatic-term ratio is not established by the public text. → fix: Add the scaling assumptions explicitly to the public stem, e.g. state that H is the vertical scale, U the horizontal velocity scale, Delta rho the characteristic density anomaly with O(Delta rho) variation over H, horizontal gradients scale as 1/L, horizontal inertia as U^2/L, and that dimensionless numbers are order-of-magnitude ratios ignoring order-unity factors.
- **material/missing_premise**: Required Lean hypothesis (L) not stated in public text for (4.27): H is a vertical length scale, U is a horizontal velocity scale, Delta rho is a characteristic density anomaly, L is a horizontal length scale, and rho0 is a nonzero reference density. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (H) not stated in public text for (4.27): The density anomaly changes by O(Delta rho) over the vertical scale H. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (U) not stated in public text for (4.27): Horizontal gradients scale as ∂/∂x ~ 1/L and horizontal inertia scales as U^2/L. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (Drho) not stated in public text for (4.27): Dimensionless ratios are estimated by comparing characteristic term magnitudes, disregarding order-unity coefficients. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: The ratio (g Delta rho)/(P/H) equals gH Delta rho/(rho0 Omega L U) = Ro * gH Delta rho/(rho0 U^2), so the Richardson number is gH Delta rho/(rho0 U^2). (4.27, 4.24; unknown)
- suggested fix: State the scaling assumptions in the public stem: H vertical scale, U horizontal velocity scale, Delta rho characteristic density anomaly varying by O(Delta rho) over H, horizontal gradients ~1/L, horizontal inertia ~U^2/L, and that Ri is an order-of-magnitude ratio disregarding order-unity coefficients.
- audit reason: The keyed expression in option A exactly matches kernel-verified equation 4.27, and the rationale's identification of option D as the Rossby number matches verified equation 4.24; the algebraic ratio in the rationale is also correct. However, the public stem omits the scaling assumptions that equation 4.27's Lean record marks as necessary (vertical/horizontal scale roles, O(Delta rho) variation over H, 1/L gradient and U^2/L inertia scaling, and order-of-magnitude comparison). Under the strict Chapter 4 public-contract policy these are material missing premises, so the item fails as written.

### qb2::base4::mc — pass_with_gaps (multiChoice, 4.5) — coverage: full

- used verified equations: 4.27, 4.24
- semantic gap **semantic_unverified_derivation**: The ratio $(g\Delta\rho)/(P/H)$ equals $Ro\cdot Ri$. (4.27, 4.24; unknown)
- audit reason: Option A matches the kernel-verified Richardson number (4.27) exactly, and option B's ratio reduces algebraically to Ro·Ri using the verified Rossby number (4.24) and the stated pressure scale. The public stem states all nonzero denominators (ρ0, L, Ω, U, H) needed for these expressions. Option C is a qualitative regime statement consistent with the definition, and D is correctly excluded as a false distractor. No material defect found.

### c35::qb1::base — pass_with_gaps (qa, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e, 4.7c
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: In the hydrostatic set (4.21), u, v, and ρ have first-order time derivatives and are state variables requiring initial conditions, while w and p have no time derivative and are diagnostic. (4.21c, 4.21d, 4.21e; unknown)
- semantic gap **semantic_unverified_derivation**: Retaining a non-hydrostatic formalism introduces ∂w/∂t (see 4.7c), so w becomes a state variable requiring an initial condition. (4.7c; unknown)
- audit reason: The item is a qualitative classification question whose claims are directly supported by the kernel-verified expressions: 4.21c (x/y momentum with ∂u/∂t, ∂v/∂t and hydrostatic z-momentum without ∂w/∂t), 4.21d (continuity without ∂w/∂t), 4.21e (∂ρ/∂t), and 4.7c (∂w/∂t in the non-hydrostatic vertical momentum). No expression mismatch, no key ambiguity, and no overclaim beyond what the verified formulas show. The unverified 4.21a/4.21b are only cited as the source of the u and v tendencies, which are independently confirmed by verified 4.21c, so there is no coverage gap. Missing Lean side conditions (ρ0≠0, differentiability, eddy closures) are not material because the item asserts no formula or derivation that depends on them.

### c35::qb1::trap — pass_with_gaps (counterexample, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e, 4.7c
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: In the hydrostatic equations (4.21), w and p have no time derivative and are diagnostic; retaining the non-hydrostatic formalism introduces ∂w/∂t in (4.7c), so w becomes a state variable requiring an initial condition, while p remains diagnostic. (4.21c, 4.21d, 4.21e, 4.7c; unknown)
- audit reason: The trap statement is intentionally false and the reference answer correctly identifies the flaw: verified 4.21c–e contain no ∂w/∂t or ∂p/∂t, while verified 4.7c begins with ∂w/∂t, so w becomes a state variable requiring an initial condition in the non-hydrostatic formalism. The item's expressions match the verified Lean formulas, and the diagnostic/state-variable classification is a direct reading of those equations. No material missing precondition affects the truth of the trap or the correction, and no overclaim is made beyond what the verified equations support.

### c35::qb1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: u, v, and ρ each require an initial condition because their equations contain first-order time derivatives, whereas w and p have no time derivative and are diagnostic variables. (4.21c, 4.21d, 4.21e; unknown)
- audit reason: The item is a qualitative true/false statement about the hydrostatic 4.21 system. Verified equations 4.21c, 4.21d, and 4.21e confirm that u, v, and ρ have first-order time derivatives while w and p appear without time derivatives, so the keyed answer true and the rationale are correct. The unverified 4.21a/4.21b are only cited as the x- and y-momentum components already represented in the verified 4.21c record, and no formula or derivation beyond the displayed time-derivative structure is asserted. No material missing precondition or overclaim was found.

### c35::qb1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: Equations (4.21) contain first-order time derivatives of u, v, and ρ, so these three fields are state variables needing initial conditions; w and p have no time derivative and are diagnostic. (4.21c, 4.21d, 4.21e; unknown)
- audit reason: The item is a qualitative classification of the hydrostatic system (4.21). Verified 4.21c (0 = -∂p/∂z - ρg, no ∂w/∂t or ∂p/∂t), 4.21d (continuity, no ∂w/∂t), and 4.21e (∂ρ/∂t present) confirm that ρ is prognostic while w and p are diagnostic; 4.21a/b (∂u/∂t, ∂v/∂t) are source-only but uncontroversial and not contradicted. The keyed option B and the rationale's classification of A, C, D are consistent with the verified equations. The Lean-required side conditions (ρ0≠0, flux-form parent balance, differentiability, eddy-diffusivity parameterization) are not stated publicly, but they are not needed to decide the qualitative prognostic/diagnostic classification, so they are non-material here.

### c35::qb1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e, 4.7c
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: In the hydrostatic formalism u, v, ρ are state variables (they carry ∂/∂t in 4.21) while w and p are diagnostic (no time derivative in 4.21c–e). (4.21c, 4.21d, 4.21e; unknown)
- semantic gap **semantic_unverified_derivation**: In the non-hydrostatic formalism w becomes a state variable requiring an initial condition because 4.7c contains ∂w/∂t. (4.7c; unknown)
- audit reason: The item is a qualitative classification question whose keyed options A, B, C are read directly off the kernel-verified equations: 4.21c–e contain ∂u/∂t, ∂v/∂t, ∂ρ/∂t but no ∂w/∂t or ∂p/∂t, and 4.7c contains ∂w/∂t. Option D is correctly rejected since p has no time derivative in either formalism. The Lean side conditions (ρ0≠0, differentiability, eddy-viscosity closure, averaged continuity) belong to derivations the item does not perform, so their absence from the public stem is not material. No expression mismatch, key ambiguity, or overclaim was found.

### c35::qb2::base1 — pass_with_gaps (qa, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: The standard hyperbolic/parabolic/elliptic classification applies to a single second-order linear PDE and determines boundary-data requirements via characteristics. (4.21c, 4.21d, 4.21e; unknown)
- semantic gap **semantic_unverified_derivation**: The coupled GFD system (4.21) is not a single second-order equation, so the standard classification cannot be applied directly. (4.21c, 4.21d, 4.21e; unknown)
- semantic gap **semantic_unverified_derivation**: The equation type can change with the solution because information is carried by advection and wave propagation, so required boundary conditions can change over time. (4.21c, 4.21d, 4.21e; unknown)
- audit reason: The item is a qualitative boundary-condition classification question. It correctly refers to the coupled GFD system (4.21), whose verified components 4.21c–e are momentum, continuity, and density equations, and it does not assert a specific formula that conflicts with Lean. The unverified 4.21a–b are only part of the same coupled system and are not used in a formula-dependent way. No material missing precondition or overclaim affects the answer.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: The standard hyperbolic/parabolic/elliptic classification of second-order PDEs cannot be applied once and for all to the coupled GFD system (4.21), and the number/type of boundary conditions may change with the evolving solution. (4.21c, 4.21d, 4.21e; unknown)
- audit reason: The item is a qualitative trap/counterexample about PDE classification and boundary conditions for the coupled system (4.21). It uses the verified equations 4.21c–e (plus source-only 4.21a/b) only as the object of the claim, and its corrected statement — that standard second-order classification does not transfer to the coupled system and that boundary-condition requirements can change with the solution — is consistent with the verified records and the §4.6 discussion. No expression mismatch, no keyed-option contradiction, and no material missing precondition arises because the item makes no algebraic or derivation claim that depends on ρ0≠0, differentiability, or the flux-form parent balance. The only gap is that the qualitative classification claim is not itself kernel-verified (semantic_review_status not_started), which is a coverage/evidence gap rather than a defect.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: not_applicable

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- audit gap **required_hypothesis_unchecked**: 4.21c hk_f218b374f4fa \rho_0 \neq 0
- audit gap **required_hypothesis_unchecked**: 4.21e hk_1a829ce0d18a Before using incompressibility, rho satisfies the flux-form balance d(rho)/dt? No—partial_t rho + div(rho u) = diffusion.
- audit gap **required_hypothesis_unchecked**: 4.21e hk_543c3938296c u, v, w, and rho are differentiable enough for the product rule and divergence to apply.
- audit gap **required_hypothesis_unchecked**: 4.21e hk_b9a607ef8ef9 Horizontal diffusivity A and vertical eddy diffusivity kappa_E parameterize the diffusive density flux divergence, possibly as constants or flow/grid-dependent functions.
- audit gap **required_hypothesis_unchecked**: 4.21e hk_cefad2827ce9 The 4.21 system is a recapitulation of equations already simplified by the Boussinesq approximation and preceding developments, rather than a newly introduced primitive equation.
- audit reason: The item is a qualitative true/false statement about the solution-dependent, time-varying nature of boundary-condition requirements for the coupled GFD system (4.21). It contains no formula, algebraic expression, or derivation that depends on a specific verified equation; the cited equations (4.21c–e) are only referenced as the system's identity, and the claim is a general classification remark rather than a mathematical consequence of those equations. No expression mismatch, missing denominator/range precondition, or overclaim tied to a verified formula is present, so the item passes as genuinely non-mathematical/qualitative.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: The standard hyperbolic/parabolic/elliptic classification of a single second-order PDE cannot be applied once and for all to the coupled GFD system (4.21), because the system is coupled and its type can change with the solution as advection and wave propagation enter or leave through the same boundary segment at different times. (4.21c, 4.21d, 4.21e; unknown)
- audit reason: The item is a qualitative single-choice question about why the standard second-order PDE classification cannot fix boundary conditions once and for all for the coupled GFD system (4.21). The verified Lean records for 4.21c–e confirm the coupled system (momentum, continuity, density), and the keyed option B correctly captures the coupled nature and solution-dependent type; distractors A, C, and D are correctly rejected. No expression mismatch, missing material precondition, or overclaim is present, though the classification argument itself is not kernel-verified (a coverage gap, not a defect).

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: partial

- used verified equations: 4.21c, 4.21d, 4.21e
- used unverified equations: 4.21a, 4.21b
- semantic gap **semantic_unverified_derivation**: The GFD system (4.21) is coupled and more complicated than a single second-order equation, so the standard single-equation classification does not apply directly. (4.21c, 4.21d, 4.21e; unknown)
- semantic gap **semantic_unverified_derivation**: The type of the GFD system can change with the solution itself, because information is carried by both advection and wave propagation. (4.21c, 4.21d, 4.21e; unknown)
- semantic gap **semantic_unverified_derivation**: Because the solution is unknown before boundary conditions are imposed, the required number and type of boundary conditions cannot be fixed a priori. (4.21c, 4.21d, 4.21e; unknown)
- audit reason: The item is qualitative and uses the verified coupled system (4.21c–e) only to support the claims that (4.21) is a coupled system rather than a single second-order PDE and that information is carried by advection and diffusion. The keyed options A, C, and D are consistent with the verified equations and the source-supported qualitative reasoning; B is correctly identified as false. No material expression, precondition, or key defect was found. The Lean records for 4.21c–e have semantic_status not_started, so the derivation claims are source-supported but not kernel-verified; this is a coverage/evidence gap rather than a material defect.

### qb3::base2::tf — needs_lean_formalization (trueFalse, 4.6) — coverage: none

- used unverified equations: leapfrog scheme ũ^{n+1} = ũ^{n−1} + 2Δt Q^n, explicit Euler starting step ũ^1 = ũ^0 + Δt Q(t^0, ũ^0)
- **material/unverified_math**: The item's entire mathematical content is the leapfrog time-stepping scheme and its explicit-Euler starting value, but none of the supplied kernel-verified equations (4.28–4.37, boundary conditions) covers this scheme. There is no verified Lean component for the item's math. → fix: Either supply a kernel-verified Lean record for the leapfrog scheme / starting-value consistency statement, or move the item to a section whose verified equations include the time-discretization scheme.
- suggested fix: Add a kernel-verified Lean record for the leapfrog scheme and its Euler-started first step (including the Δt→0 limit and the 2Δt consistency statement), or relocate the item to the section where the time-discretization scheme is formalized.
- audit reason: The item is a true/false statement about the leapfrog scheme ũ^{n+1} = ũ^{n−1} + 2Δt Q^n and the explicit Euler starting value ũ^1 = ũ^0 + Δt Q(t^0, ũ^0). None of the supplied kernel-verified equations for section 4.6 (4.28–4.37, all boundary-condition relations) is used by or supports this numerical-scheme claim, and no unverified Lean record for the leapfrog scheme is provided either. The statement is mathematically plausible and its rationale is consistent, but it relies entirely on textbook formulas not kernel-verified in the supplied records, so coverage is missing.

### c35::qb4::base1 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.28, 4.29
- audit gap **public_evidence_invalid**: 4.29 hk_5c495586d5e5 Along a fluid trajectory, dz/dt = w.
- audit gap **public_evidence_invalid**: 4.29 hk_d3d8781931a5 Along the same fluid trajectory, dx/dt = u and dy/dt = v.
- semantic gap **semantic_unverified_derivation**: Zero normal velocity at the bottom gives -u b_x - v b_y + w = 0, hence w = u b_x + v b_y at the bottom. (4.28; unknown)
- semantic gap **semantic_unverified_derivation**: For an immobile bottom, d(z-b)/dt = 0 is equivalent to w = u b_x + v b_y at the bottom. (4.28, 4.29; unknown)
- audit reason: The item uses verified equations 4.28 and 4.29. Its expressions w = u b_x + v b_y and d(z-b)/dt = 0 match the kernel-verified formulas, and the public stem states the needed surface definition, impermeability/immobility, and differentiability conditions. The derivation is source-supported and the expressions are kernel-verified, though semantic review is not_started, so kernel_verified_derivation is false and the harness may mark a gap rather than a defect.

### qb4::base1::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.28
- semantic gap **semantic_unverified_derivation**: Orthogonality of the velocity to the normal (-b_x,-b_y,1) gives -u b_x - v b_y + w = 0, hence w = u b_x + v b_y at the bottom; the claimed minus signs are wrong. (4.28; unknown)
- audit reason: The item is a deliberate trap: the displayed statement w = -u b_x - v b_y is intentionally false, and the reference answer's correction w = u b_x + v b_y matches the kernel-verified Eq. (4.28) exactly. The public stem states the surface definition, impermeability/immobility, and sufficient differentiability, covering all required hypotheses for 4.28. The error explanation (normal (-b_x,-b_y,1), dot product zero, rearrangement) is algebraically correct. No material defect; only a semantic-review gap on the derivation, which does not fail the item.

### qb4::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.28, 4.29
- semantic gap **semantic_unverified_derivation**: For an immobile bottom, d(z-b)/dt = 0 along fluid trajectories is equivalent to w = u ∂b/∂x + v ∂b/∂y at the bottom. (4.28, 4.29; unknown)
- audit reason: The item uses verified equations 4.28 and 4.29, and its displayed bottom condition and material-trajectory condition match the Lean formulas. The public statement includes the immobile-bottom, no-penetration, and sufficient-differentiability conditions needed for the equivalence. The derivation is source-supported, though not semantically reviewed in Lean; this is an evidence gap rather than a defect in the item.

### qb4::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.28
- semantic gap **semantic_unverified_derivation**: Zero normal velocity through z - b(x,y) = 0 gives -u b_x - v b_y + w = 0, hence w = u b_x + v b_y. (4.28; unknown)
- audit reason: The item uses verified equation 4.28, and keyed option B exactly matches w = u ∂b/∂x + v ∂b/∂y. The public stem states the bottom geometry, no-penetration condition, and sufficient differentiability needed for the surface derivatives and boundary evaluation. The rationale correctly identifies the normal-velocity derivation and the sign errors in the distractors. No material defect was found.

### qb4::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.28, 4.29
- audit gap **public_evidence_invalid**: 4.29 hk_ca5bbe1098af ∂b/∂t = 0.
- audit gap **public_evidence_invalid**: 4.29 hk_5c495586d5e5 Along a fluid trajectory, dz/dt = w.
- audit gap **public_evidence_invalid**: 4.29 hk_d3d8781931a5 Along the same fluid trajectory, dx/dt = u and dy/dt = v.
- semantic gap **semantic_unverified_derivation**: d(z-b)/dt = 0 along fluid trajectories at the bottom follows from the zero-normal-velocity condition using ∂b/∂t = 0 (4.28, 4.29; unknown)
- audit reason: Options A and B reproduce verified equations 4.28 and 4.29 exactly, and option C is the correct flat-bottom specialization (b_x = b_y = 0) of 4.28. The public stem states the immobile, impermeable bottom, the surface z-b(x,y)=0, and the differentiability needed for the surface derivatives, covering all required hypotheses of the used equations. Option D is correctly rejected because impermeability constrains only the normal velocity, and the rationale's classification of all four options is accurate. The only gap is that the Lean derivations are not semantically reviewed, which is a harness-tracked gap rather than a defect in the item.

### c35::qb4::base2 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.30, 4.31, 4.28
- audit gap **public_evidence_invalid**: 4.28 hk_b6fd3eb92823 The bottom is not crossed by the flow and is immobile, so the fluid velocity normal to it vanishes.
- audit gap **public_evidence_invalid**: 4.30 hk_54f667e4a831 The free-surface boundary is the level set F = z - eta(x, y, t) = 0.
- audit gap **public_evidence_invalid**: 4.31 hk_a1b58f980075 The free surface is represented by z = η(x,y,t), so η is independent of z and ∂η/∂z = 0.
- audit gap **public_evidence_invalid**: 4.31 hk_9152b31a8d14 Along a fluid trajectory, d/dt = ∂/∂t + u ∂/∂x + v ∂/∂y + w ∂/∂z, and dz/dt = w.
- semantic gap **semantic_unverified_derivation**: Expanding d(z−η)/dt=0 along a trajectory with dz/dt=w and ∂η/∂z=0 gives w = η_t + uη_x + vη_y at z=η. (4.30, 4.31; unknown)
- semantic gap **semantic_unverified_derivation**: The term η_t is absent from the solid-bottom condition because the bottom is immobile, b_t=0. (4.28, 4.29; unknown)
- audit reason: The item uses verified Eqs. (4.30) and (4.31), with the comparison to the immobile-bottom condition consistent with Eq. (4.28). The derived expression w = η_t + uη_x + vη_y at z=η matches the kernel-verified formula, and the public stem states the single-valuedness, material-surface, differentiability, chain-rule, and immobility conditions needed for the argument. No material expression, precondition, key, or overclaim defect was found; the only gap is that semantic review of the derivation is not_started, which does not by itself fail the item.

### qb4::base2::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- semantic gap **semantic_unverified_derivation**: Expanding d(z − η)/dt = 0 along a trajectory gives w − η_t − uη_x − vη_y = 0, hence w = η_t + uη_x + vη_y at z = η; omitting η_t is valid only for a time-independent surface. (4.30, 4.31; unknown)
- audit reason: This is an intentional trap item: the displayed statement omits η_t, and the reference answer correctly restores w = η_t + uη_x + vη_y at z = η, matching kernel-verified Eq. (4.31) and the material-surface condition Eq. (4.30). The public stem states the material-surface premise, the single-valued free surface (overturning waves excluded), and sufficient differentiability, so the correction is well-posed. The only unstated item is the explicit material-derivative expansion, which is a standard definitional identity and does not change the truth or uniqueness of the correction. No material defect found; the derivation is source-supported but not semantically reviewed in Lean, which is a gap rather than a failure.

### qb4::base2::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.31
- semantic gap **semantic_unverified_derivation**: The material-surface condition d(z−η)/dt = 0 expands to w − η_t − uη_x − vη_y = 0, giving w = ∂η/∂t + u∂η/∂x + v∂η/∂y at z = η. (4.31; unknown)
- audit reason: The true/false statement reproduces the kernel-verified free-surface kinematic condition 4.31 exactly, including the evaluation at z = η. The public statement supplies the material-surface condition, the single-valued free surface z = η(x,y,t) (overturning waves excluded), and sufficient differentiability, which are the substantive preconditions; the remaining Lean hypotheses (∂η/∂z = 0 and the material-derivative expansion) are standard definitional consequences of the stated graph form and material-surface condition and do not change the truth of the item. The rationale's expansion is correct, and no overclaim of a kernel-verified derivation is made.

### qb4::base2::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- semantic gap **semantic_unverified_derivation**: Expanding d(z-eta)/dt = 0 at the free surface gives w = eta_t + u eta_x + v eta_y. (4.30, 4.31; unknown)
- audit reason: The keyed option B is exactly the kernel-verified free-surface kinematic condition (4.31), and the rationale correctly expands the verified material-surface condition (4.30). The public stem states the single-valued surface, material-surface treatment, and sufficient differentiability; the remaining chain-rule and eta-independence-of-z steps are standard consequences of the stated representation. The only gap is that Lean semantic review is not_started, so the derivation is source-supported but not kernel-verified as a derivation; this is a harness gap, not a defect in the item.

### qb4::base2::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- semantic gap **semantic_unverified_derivation**: The condition follows from d(z−η)/dt = 0 evaluated at z = η (option A). (4.30; unknown)
- semantic gap **semantic_unverified_derivation**: Expanding d(z−η)/dt = 0 with dz/dt = w and ∂η/∂z = 0 yields w = η_t + u η_x + v η_y at z = η (option B). (4.30, 4.31; unknown)
- semantic gap **semantic_unverified_derivation**: If η is independent of t and horizontally uniform, the condition reduces to w = 0 at z = η (option C). (4.31; unknown)
- audit reason: The item uses verified equations 4.30 and 4.31. Option A restates the material-surface condition, option B matches the verified kinematic condition exactly, and option C is the correct specialization when η_t = η_x = η_y = 0. Option D is correctly rejected because the condition constrains only the normal velocity, not tangential motion. The public stem states the material-surface, single-valuedness, and differentiability conditions; the only unstated Lean hypothesis is the standard material-derivative definition, which is not material here.

### c35::qb5::base1 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.28, 4.31
- semantic gap **semantic_unverified_derivation**: For a flat bottom, the general impermeability condition w = u ∂b/∂x + v ∂b/∂y reduces to w = 0. (4.28; unknown)
- semantic gap **semantic_unverified_derivation**: Under the rigid-lid approximation, the free-surface condition w = ∂η/∂t + u ∂η/∂x + v ∂η/∂y reduces to w = 0. (4.31; unknown)
- audit reason: The item uses verified equations 4.28 and 4.31, and the reference answer reproduces both expressions correctly. The flat-bottom and rigid-lid specializations to w=0 are valid under the stated public conditions. No material missing precondition, wrong expression, or key ambiguity was found; the only uncredited derivations are due to semantic review not being started, which is a gap rather than a defect.

### qb5::base1::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.28, 4.30, 4.31
- semantic gap **semantic_unverified_derivation**: For a flat bottom b constant, the general bottom condition w = u ∂b/∂x + v ∂b/∂y reduces to w = 0, the same as under the rigid-lid approximation. (4.28, 4.30, 4.31; unknown)
- audit reason: The item is an intentional trap: it asserts that the flat-bottom condition does not reduce to w=0, and the reference answer correctly refutes this using verified equation 4.28 (b constant ⇒ b_x=b_y=0 ⇒ w=0) and the rigid-lid fixed-surface condition consistent with 4.30/4.31. Expressions match the kernel-verified formulas, no material precondition is missing for this simple substitution, and the key/rationale correctly classify the trap statement as false. The only gap is that Lean's semantic review of the derivation is not_started, which is a harness-tracked evidence gap, not a defect in the item.

### qb5::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.28, 4.31
- semantic gap **semantic_unverified_derivation**: For a flat bottom, w = u b_x + v b_y reduces to w = 0 at the bottom. (4.28; unknown)
- semantic gap **semantic_unverified_derivation**: Under the rigid-lid approximation the free-surface kinematic condition reduces to w = 0 at the surface. (4.31; unknown)
- audit reason: The T/F statement is a direct specialization of the kernel-verified equations 4.28 (bottom kinematic condition) and 4.31 (free-surface kinematic condition): setting b_x = b_y = 0 gives w = 0 at a flat bottom, and the rigid-lid approximation η ≡ 0 makes all η-derivative terms vanish, giving w = 0 at the surface. Both expressions match the verified raw_latex exactly, and the key (true) and rationale are consistent. The unstated differentiability and material-surface hypotheses are standard background for these kinematic conditions and do not change the truth of the reduction, so no material defect arises.

### qb5::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.28, 4.31
- semantic gap **semantic_unverified_derivation**: For a flat bottom b constant, w = u b_x + v b_y reduces to w = 0; under the rigid-lid approximation the free-surface kinematic condition reduces to w = 0. (4.28, 4.31; unknown)
- audit reason: The item uses verified equations 4.28 (bottom kinematic condition) and 4.31 (free-surface kinematic condition). Option B correctly states w=0 at both the flat impermeable bottom (b constant) and the rigid lid (η displacement neglected), and the rationale correctly classifies A, C, and D as wrong. No material missing precondition or overclaim was found; the only unstated hypotheses are formalization smoothness caveats not needed for the qualitative reduction.

### qb5::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.28, 4.31
- semantic gap **semantic_unverified_derivation**: A flat bottom has zero slopes, so the impermeability condition (4.28) reduces to w=0 (option A true, option C false). (4.28; unknown)
- semantic gap **semantic_unverified_derivation**: Under the rigid-lid approximation the free-surface kinematic condition (4.31) reduces to w=0, dropping the ∂η/∂t term (option B true, option D false). (4.31; unknown)
- audit reason: The item uses verified equations 4.28 and 4.31. Option A follows by setting the flat-bottom slopes to zero in 4.28, and option B follows by setting η≡0 in 4.31, so the key {A, B} is correct; options C and D are correctly rejected as contradicting those reductions. The public stem states the flat, impermeable bottom and the rigid-lid free surface, which are the only physical preconditions the keyed claims rely on; the remaining Lean hypotheses are proof-structure caveats that do not affect the answer. No material defect found.

### c35::qb5::base2 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- audit gap **public_evidence_invalid**: 4.30 hk_f98039d186fb Excluding overturning waves, the free surface is single-valued and can be written as z = eta(x, y, t).
- audit gap **public_evidence_invalid**: 4.30 hk_54f667e4a831 The free-surface boundary is the level set F = z - eta(x, y, t) = 0.
- audit gap **public_evidence_invalid**: 4.31 hk_a1b58f980075 The free surface is represented by z = η(x,y,t), so η is independent of z and ∂η/∂z = 0.
- semantic gap **semantic_unverified_derivation**: Because the free surface is z = η(x,y,t), the kinematic condition must be imposed at a location that changes in time and depends on the flow, making it a moving-boundary problem. (4.30, 4.31; unknown)
- audit reason: The item is qualitative and uses the verified free-surface equations 4.30 and 4.31: the surface z = η(x,y,t) is a material surface, so the kinematic condition is evaluated at a time- and flow-dependent location, which is exactly the moving-boundary statement. The lateral-wall condition (zero normal horizontal velocity) is the standard impermeability condition and is consistent with the stated vertical impermeable walls. No expression mismatch, key contradiction, or material missing precondition was found; the only unstated material-surface wording is implicit in the question's own framing and does not change the answer.

### qb5::base2::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- audit gap **public_evidence_invalid**: 4.30 hk_f98039d186fb Excluding overturning waves, the free surface is single-valued and can be written as z = eta(x, y, t).
- audit gap **public_evidence_invalid**: 4.30 hk_54f667e4a831 The free-surface boundary is the level set F = z - eta(x, y, t) = 0.
- audit gap **public_evidence_invalid**: 4.31 hk_a1b58f980075 The free surface is represented by z = η(x,y,t), so η is independent of z and ∂η/∂z = 0.
- semantic gap **semantic_unverified_derivation**: The free surface z = η(x,y,t) is a moving boundary because η varies in time and depends on the flow, so the kinematic condition is imposed on a moving boundary rather than at a fixed height. (4.30, 4.31; unknown)
- audit reason: This is a deliberately false trap item; the reference answer correctly identifies both errors. The corrected statements match the kernel-verified equations 4.30 (material condition d(z−η)/dt = 0 at the free surface) and 4.31 (kinematic condition evaluated at z = η), which confirm the free surface is a moving boundary. The second correction — impermeability at a vertical wall requires the normal, not tangential, horizontal velocity component to vanish — is standard and consistent with the verified no-penetration treatment of boundaries (4.28). No material missing precondition or overclaim affects the key; the only unstated hypotheses (material-surface/no-penetration wording, differentiability) are not needed for the qualitative correction.

### qb5::base2::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- audit gap **public_evidence_invalid**: 4.30 hk_f98039d186fb Excluding overturning waves, the free surface is single-valued and can be written as z = eta(x, y, t).
- audit gap **public_evidence_invalid**: 4.31 hk_a1b58f980075 The free surface is represented by z = η(x,y,t), so η is independent of z and ∂η/∂z = 0.
- semantic gap **semantic_unverified_derivation**: A genuine free surface makes the kinematic boundary condition a moving-boundary problem because the condition is imposed at z = η(x,y,t), a location that changes in time and depends on the flow itself. (4.30, 4.31; unknown)
- audit reason: The item is a qualitative true/false statement about the moving-boundary nature of the free-surface kinematic condition. It is directly supported by the kernel-verified equations 4.30 and 4.31, which impose the condition at z = η(x,y,t) and show that η depends on time and on the flow. The public statement includes the single-valued free-surface representation z = η(x,y,t); the omitted material-surface and differentiability hypotheses are not needed for the qualitative claim and do not change its truth. No expression mismatch, key contradiction, or overclaim is present.

### qb5::base2::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.30, 4.31
- audit gap **public_evidence_invalid**: 4.30 hk_f98039d186fb Excluding overturning waves, the free surface is single-valued and can be written as z = eta(x, y, t).
- audit gap **public_evidence_invalid**: 4.30 hk_54f667e4a831 The free-surface boundary is the level set F = z - eta(x, y, t) = 0.
- audit gap **public_evidence_invalid**: 4.31 hk_a1b58f980075 The free surface is represented by z = η(x,y,t), so η is independent of z and ∂η/∂z = 0.
- semantic gap **semantic_unverified_derivation**: A genuine free surface makes the kinematic boundary condition a moving-boundary problem because the condition is imposed at z=η(x,y,t), which changes in time and depends on the flow. (4.30, 4.31; unknown)
- audit reason: The item is qualitative and uses the verified free-surface material and kinematic conditions (4.30, 4.31). Options A, B, and D are correct: the condition is imposed at the moving surface z=η(x,y,t), making it a moving-boundary problem, and impermeability at a vertical wall requires zero normal horizontal velocity. Option C is correctly rejected because the tangential component is not constrained by impermeability. No material expression, precondition, or key defect was found.

### c35::qb6::base1 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.32, 4.33
- semantic gap **semantic_unverified_derivation**: Neglecting surface tension and normal viscous traction with negligible interface inertia gives $p_{\mathrm{atm}}=p_{\mathrm{sea}}$ at $z=\eta$. (4.32; unknown)
- semantic gap **semantic_unverified_derivation**: Integrating hydrostatic balance from $z=0$ to $z=\eta$ with constant $\rho_0$ and using the surface pressure approximation yields $p_{\mathrm{sea}}(z=0)=p_{\mathrm{atm,sea\,level}}+\rho_0 g\eta$. (4.32, 4.33; unknown)
- audit reason: The item uses verified Eqs. (4.32) and (4.33). Its pressure-continuity statement and hydrostatic translation to $z=0$ match the verified expressions, including the sign and $\rho_0 g\eta$ factor. The public stem states the relevant physical approximations and the constant-density, upward-$z$, and sea-level atmospheric-pressure conditions. No material missing premise, expression error, or key ambiguity is present; the only gap is that semantic review is not marked passed, so the derivation is not claimed as kernel-verified.

### qb6::base1::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.32, 4.33
- semantic gap **semantic_unverified_derivation**: Pressure continuity at z=eta plus hydrostatic integration downward with constant rho_0 gives p_sea(z=0) = p_atm,sea level + rho_0 g eta (plus sign, not minus). (4.32, 4.33; unknown)
- audit reason: The trap item intentionally states the wrong sign; its reference answer corrects it to p_sea(z=0) = p_atm,sea level + rho_0 g eta, which matches kernel-verified Eq. (4.33) exactly, and the pressure-continuity premise matches verified Eq. (4.32). All physical preconditions the correction relies on (neglected surface tension and normal viscous traction, negligible interface inertia, z positive upward, constant rho_0 over 0<=z<=eta, sea-level atmospheric pressure approximation) are stated verbatim in the public stem. The explanation of the sign error (dp/dz = -rho g, pressure increases downward) is correct. No material defect; only a non-material evidence gap that the Lean derivation itself is not semantically reviewed.

### qb6::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.32, 4.33
- semantic gap **semantic_unverified_derivation**: Pressure continuity at the interface plus hydrostatic balance with constant $\rho_0$ implies $p_{\mathrm{sea}}(z=0)=p_{\mathrm{atm,sea\,level}}+\rho_0 g\eta$. (4.32, 4.33; unknown)
- audit reason: The item uses verified equations 4.32 and 4.33. Its pressure-continuity statement and the hydrostatic translation to $z=0$, including the plus sign and $\rho_0 g\eta$ factor, match the kernel-verified expressions. All relevant physical and approximation preconditions are stated in the public statement, and the rationale is consistent with the verified formulas. The derivation is source-supported but not semantically reviewed in Lean, which is a gap rather than a material defect.

### qb6::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.32, 4.33
- semantic gap **semantic_unverified_derivation**: Pressure continuity at z=eta plus hydrostatic integration downward with constant rho0 gives p_sea(z=0)=p_atm,sea level + rho0*g*eta. (4.32, 4.33; unknown)
- audit reason: The item uses verified equations 4.32 and 4.33. Option B matches 4.33 exactly, and the public stem states all physical preconditions the Lean records require (negligible surface tension and normal viscous traction, negligible interface inertia, z upward, hydrostatic constant-rho0 layer, sea-level atmospheric pressure approximation). The rationale correctly classifies the distractors: A has the wrong sign, C omits the hydrostatic correction, D is dimensionally wrong. No material defect found; the only gap is that the derivation is not semantically reviewed in Lean, which does not fail the item.

### qb6::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.32, 4.33
- semantic gap **semantic_unverified_derivation**: B follows by integrating $dp/dz=-\rho g$ downward from $z=\eta$ to $z=0$ with constant $\rho_0$. (4.32, 4.33; unknown)
- audit reason: The item uses verified equations 4.32 and 4.33. Option A matches pressure continuity at the interface, and option B matches the verified hydrostatic translation to $z=0$ with the correct sign and $\rho_0 g\eta$ term. The public stem states the relevant physical approximations and hydrostatic/constant-density conditions, while C and D are correctly rejected by the key and rationale.

### c35::qb7::base1 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.34
- audit gap **public_evidence_invalid**: 4.34 hk_642dce509eb2 $\tau^x$ and $\tau^y$ are the interfacial stress components exerted by the atmosphere onto the sea.
- semantic gap **semantic_unverified_derivation**: Continuity of tangential stress at the air-sea interface, with surface-slope contributions neglected, gives the ocean-side surface shear conditions rho_0 nu_E du/dz = tau^x and rho_0 nu_E dv/dz = tau^y. (4.34; unknown)
- audit reason: The item uses verified equation 4.34, and the reference answer reproduces its two surface shear conditions exactly. The public stem states the Boussinesq reference density rho_0>0, constant eddy viscosity, tangential-stress continuity, the meaning of tau^x and tau^y, and the neglected-surface-slope approximation. The qualitative statements about no-slip at a fixed solid boundary and velocity/tangential-stress continuity at a moving interface are consistent with the supplied records. No material defect or overclaim was found.

### qb7::base1::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.34
- semantic gap **semantic_unverified_derivation**: The shear-stress relations are right, but the claim that the full velocity must vanish at the moving air–sea interface is false; at a moving interface velocity and tangential stress are continuous, so the ocean-side condition is 4.34 with no requirement that surface velocity vanish. (4.34; unknown)
- audit reason: This is an intentionally false trap item: the displayed no-slip claim is the trap, and the reference answer correctly rejects it. The corrected ocean-side conditions match kernel-verified equation 4.34 exactly, and the public stem states tangential-stress continuity, the atmospheric-stress identification, and the vertical-shear representation. The only unstated Lean-side hypothesis is the definitional identification of the vertical shear stresses, which is already embodied in the displayed formula and does not change the item's truth or key. No material defect remains.

### qb7::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.34
- semantic gap **semantic_unverified_derivation**: Matching the ocean-side vertical eddy-viscous shear flux to the atmospheric wind stress, with surface-slope contributions neglected, yields rho_0 nu_E du/dz = tau^x and rho_0 nu_E dv/dz = tau^y at the surface. (4.34; unknown)
- audit reason: The item's only quantitative content is the pair of surface shear-stress relations, which match the kernel-verified equation 4.34 exactly in signs, factors (rho_0 nu_E), and the convention that tau is the atmosphere-on-sea stress. The public statement explicitly supplies the decisive preconditions: tangential-stress continuity at a moving interface, neglected surface-slope contributions, constant rho_0 > 0 and nu_E, and the definition of tau^x, tau^y. The qualitative no-slip/continuity preamble is standard and consistent with the verified record. No material missing premise, wrong expression, or overclaim was found; the only gap is that the derivation is not semantically reviewed, which does not make the true/false key defective.

### qb7::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.34
- semantic gap **semantic_unverified_derivation**: Tangential-stress continuity with atmospheric stress gives the positive-sign ocean-side surface shear conditions rho0 nuE du/dz = tau^x and rho0 nuE dv/dz = tau^y. (4.34; unknown)
- audit reason: The item uses verified equation (4.34). Keyed option A reproduces the verified positive-sign surface shear-stress conditions exactly, and the public stem states all physical preconditions the Lean record requires (rho0>0, constant nuE, tangential-stress continuity, atmospheric stress definition, and neglected surface slopes). The rationale correctly classifies the distractors: B reverses the sign, C misapplies slip/no-slip, and D adds an unwarranted zero-surface-velocity condition. No material defect found.

### qb7::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.34
- semantic gap **semantic_unverified_derivation**: Tangential-stress continuity with the atmospheric stress gives the two positive-sign surface shear conditions in B. (4.34; unknown)
- audit reason: The item uses verified equation 4.34. Option B matches the verified surface shear-stress condition exactly, and the public stem states the continuity, atmospheric-stress, surface-slope, rho0>0, and constant-eddy-viscosity conditions. A and D are consistent with the stated boundary-condition physics, while C is correctly rejected. The only gap is that the derivation is not semantically reviewed as a kernel-verified derivation, which is not a material defect here.

### c35::qb7::base2 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.35
- semantic gap **semantic_unverified_derivation**: The wind stress is an empirical bulk quadratic parameterization (not derived from the governing equations), with C_d≈0.0015 over the sea. (4.35; unknown)
- audit reason: The item asks for the bulk wind-stress parameterization, which is verified equation 4.35; the reference answer's expressions for tau^x, tau^y and U_10 match the kernel-verified raw_latex exactly. The stem states the quadratic-in-wind assumption and the definition of U_10, and the empirical value C_d≈0.0015 is consistent with the record. The reference answer correctly characterizes the law as empirical rather than derived, matching the Lean derivation summary, so there is no overclaim. No material missing precondition or expression defect was found.

### qb7::base2::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.35
- semantic gap **semantic_unverified_derivation**: The quadratic law is τ^x = C_d ρ_air U_10 u_10 and τ^y = C_d ρ_air U_10 v_10; replacing U_10 by U_10^2 would make the stress cubic in wind speed. (4.35; unknown)
- audit reason: The item is a deliberate trap: the displayed statement wrongly uses U_10^2, and the reference answer correctly restores the kernel-verified 4.35 form τ^x = C_d ρ_air U_10 u_10, τ^y = C_d ρ_air U_10 v_10 with U_10 = sqrt(u_10^2+v_10^2). The public stem states the definitions of U_10, ρ_air, and C_d ≈ 0.0015, and the explanation that U_10^2 would make the stress cubic in wind speed is a correct scaling consequence of the verified formula. No material missing precondition, wrong expression, or overclaim is present; the only gap is that Lean's semantic review of 4.35 is not_started, which is a harness-tracked gap rather than an item defect.

### qb7::base2::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.35
- semantic gap **semantic_unverified_derivation**: The wind stress is a quadratic function of the 10 m wind vector, so each stress component is proportional to the wind speed times the corresponding wind component (option D). (4.35; unknown)
- audit reason: The item's keyed options A and B rest on the kernel-verified equation 4.35 (bulk wind-stress drag law) and the stated C_d ≈ 0.0015; option A matches the verified expression exactly, and option D's description of the quadratic structure (stress component ∝ U_10 times the wind component) is consistent with 4.35. Option C is a correctly identified false distractor (U_10^2 would make the stress cubic). The public stem states all preconditions the formula needs (quadratic form, U_10 definition, rho_air, C_d value), and 4.35 carries no source-unclear hypotheses. No material defect found.

### c35::qb8::base1 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.36
- audit gap **public_evidence_invalid**: 4.36 hk_44fe8f968bbd At the air-sea interface the vertical heat flux is prescribed by a law F(T_sea, T_air, u_10, cloudiness, moisture, ...), determined from observations or exchange laws.
- audit gap **public_evidence_invalid**: 4.36 hk_78e69737eb4c The vertical turbulent heat flux in the ocean is represented as -κ_T ∂T/∂z.
- audit gap **public_evidence_invalid**: 4.36 hk_5fcd9c6dcdd9 The prescribed air-sea heat flux F is set equal to the ocean-side diffusive heat flux evaluated at the actual sea surface z = η.
- audit reason: The item is a qualitative classification of Dirichlet, Neumann and Cauchy/Robin boundary conditions for an advection–diffusion scalar, with the one-dimensional total-flux expression uT − κ_T ∂T/∂x and the insulating case (total flux zero). This is consistent with the kernel-verified surface heat-flux condition 4.36 (gradient-diffusion flux −κ_T ∂T/∂z matched to a prescribed air-sea exchange law), and the item's stated assumptions (advection plus diffusion present; one-dimensional normal coordinate with u the normal velocity, T the scalar, κ_T the diffusivity) cover the relevant preconditions. No expression mismatch, missing material precondition, or overclaim was found; the item does not assert a Lean-proved derivation, only the standard classification.

### qb8::base1::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.36
- audit gap **public_evidence_invalid**: 4.36 hk_78e69737eb4c The vertical turbulent heat flux in the ocean is represented as -κ_T ∂T/∂z.
- semantic gap **semantic_unverified_derivation**: A Neumann condition prescribes the gradient (diffusive flux), while a Cauchy/Robin condition prescribes the total advective-plus-diffusive flux such as uT - κ_T ∂T/∂x at the boundary. (4.36; unknown)
- audit reason: The item is a trap/counterexample correctly identifying that a Neumann condition prescribes the gradient (diffusive flux), not the total advective-plus-diffusive flux, which is a Cauchy/Robin condition. The corrected statement is consistent with the kernel-verified equation 4.36, which expresses the ocean-side diffusive heat flux -κ_T ∂T/∂z at z=η equated to a prescribed flux. No expression mismatch, missing material precondition, or overclaim was found; the item is qualitative and does not rely on unverified formulas.

### qb8::base1::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.36
- audit gap **public_evidence_invalid**: 4.36 hk_78e69737eb4c The vertical turbulent heat flux in the ocean is represented as -κ_T ∂T/∂z.
- semantic gap **semantic_unverified_derivation**: A Cauchy/Robin boundary condition prescribes the total advective-plus-diffusive flux, and for an insulating boundary this total flux is zero. (4.36; unknown)
- audit reason: The item is a qualitative true/false statement about Cauchy/Robin flux boundary conditions and the insulating zero-flux case. Its one-dimensional flux expression uT - κ_T ∂T/∂x is consistent with the verified 4.36 diffusive term -κ_T ∂T/∂z (with the advective part added), and the key (true) is correct. No material wrong expression, missing precondition, or overclaim was found; the specific air-sea exchange law F and its hypotheses are not used by the item. The derivation is not kernel-verified (semantic review not_started), which is a coverage gap rather than a defect.

### qb8::base1::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.36
- semantic gap **semantic_unverified_derivation**: Option C (prescribing uT − κ_T ∂T/∂x) is the Cauchy/Robin (mixed) condition; A is Dirichlet, B is Neumann, D is Neumann-type (diffusive flux only). (4.36; unknown)
- audit reason: The item is a qualitative classification of boundary-condition types. Its keyed option C, the total advective-plus-diffusive flux uT − κ_T ∂T/∂x, is the mixed (Robin/Cauchy) combination of the variable and its normal derivative, consistent with the verified flux form −κ_T ∂T/∂z = F in 4.36; options A, B, D are correctly labeled Dirichlet, Neumann, and Neumann-type. No expression mismatch, key ambiguity, or overclaim was found. The only unstated items (κ_T ≠ 0, differentiability) are not material for a definitional classification question, and the empirical closure F of 4.36 is not used. Confidence is medium because the classification itself is definitional rather than kernel-proved.

### qb8::base1::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.36
- audit gap **public_evidence_invalid**: 4.36 hk_44fe8f968bbd At the air-sea interface the vertical heat flux is prescribed by a law F(T_sea, T_air, u_10, cloudiness, moisture, ...), determined from observations or exchange laws.
- audit gap **public_evidence_invalid**: 4.36 hk_78e69737eb4c The vertical turbulent heat flux in the ocean is represented as -κ_T ∂T/∂z.
- audit gap **public_evidence_invalid**: 4.36 hk_5fcd9c6dcdd9 The prescribed air-sea heat flux F is set equal to the ocean-side diffusive heat flux evaluated at the actual sea surface z = η.
- semantic gap **semantic_unverified_derivation**: A Neumann condition prescribes the gradient and imposes the diffusive flux, such as a heat flux; a Cauchy/Robin condition prescribes the total advective-plus-diffusive flux, which is zero at an insulating boundary; a Dirichlet condition prescribes the variable value, not the diffusive flux. (4.36; unknown)
- audit reason: The item is a qualitative multiple-choice question about boundary-condition types. Its keyed statements A, B and C are mathematically correct, and the heat-flux example is consistent with the kernel-verified gradient-diffusion flux in equation (4.36). Option D is correctly identified as false because prescribing diffusive flux is a Neumann condition, not Dirichlet. No material expression, precondition, key, or overclaim defect was found.

### c35::qb8::base2 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.36
- audit gap **public_evidence_invalid**: 4.36 hk_44fe8f968bbd At the air-sea interface the vertical heat flux is prescribed by a law F(T_sea, T_air, u_10, cloudiness, moisture, ...), determined from observations or exchange laws.
- audit gap **public_evidence_invalid**: 4.36 hk_78e69737eb4c The vertical turbulent heat flux in the ocean is represented as -κ_T ∂T/∂z.
- audit gap **public_evidence_invalid**: 4.36 hk_5fcd9c6dcdd9 The prescribed air-sea heat flux F is set equal to the ocean-side diffusive heat flux evaluated at the actual sea surface z = η.
- semantic gap **semantic_unverified_derivation**: Evaluating the flux-matching condition at z=0 instead of z=η is acceptable because the introduced error is much smaller than the error in the heat-flux estimate itself. (4.36; unknown)
- audit reason: The item is a qualitative question whose mathematical content is exactly verified equation 4.36: the gradient-diffusion heat flux -κ_T ∂T/∂z evaluated at z=η equated to the empirical exchange function F with the stated argument list. The reference answer reproduces the verified expression with correct signs and evaluation point, and all three source-premise hypotheses for 4.36 are stated in the public reference answer. The z=0 simplification is a source-supported qualitative remark rather than a kernel-verified derivation, which is a gap but not a material defect.

### qb8::base2::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.36
- semantic gap **semantic_unverified_derivation**: The exchange function F is not derived from the governing equations; it is an empirical exchange law prescribed from observations or exchange laws, and the corrected statement equates the ocean-side diffusive heat flux at z=η to this prescribed F. (4.36; unknown)
- audit reason: The item is an intentional false-premise trap about equation 4.36. Its corrected expression matches the kernel-verified raw LaTeX for 4.36, and the verified record explicitly states that F is prescribed from observations or exchange laws rather than derived from the governing equations. The public stem states the flux form, the matching at z=η, and the trap premise, so no material precondition is missing. The only gap is that the semantic review status is not_started, so the derivation is source-supported but not kernel-verified as a derivation; this does not make the item defective.

### qb8::base2::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.36
- semantic gap **semantic_unverified_derivation**: Imposing the heat-flux matching condition at z=0 instead of z=η introduces an error much smaller than the error in the heat-flux estimate itself. (4.36; unknown)
- audit reason: The true/false statement uses verified equation 4.36 and reproduces its expression exactly: the gradient-diffusion flux -κ_T ∂T/∂z at z=η equated to the exchange function F with the stated arguments. All three required hypotheses for 4.36 are explicitly present in the public statement. The z=0 simplification remark is supported by the source/derivation summary but not kernel-verified as a derivation; this is an evidence gap, not a material defect, so the item passes.

### qb8::base2::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.36
- audit gap **public_evidence_invalid**: 4.36 hk_44fe8f968bbd At the air-sea interface the vertical heat flux is prescribed by a law F(T_sea, T_air, u_10, cloudiness, moisture, ...), determined from observations or exchange laws.
- audit gap **public_evidence_invalid**: 4.36 hk_78e69737eb4c The vertical turbulent heat flux in the ocean is represented as -κ_T ∂T/∂z.
- audit gap **public_evidence_invalid**: 4.36 hk_5fcd9c6dcdd9 The prescribed air-sea heat flux F is set equal to the ocean-side diffusive heat flux evaluated at the actual sea surface z = η.
- semantic gap **semantic_unverified_derivation**: The exchange function F is not derived from the governing equations but prescribed from observations or exchange laws. (4.36; unknown)
- semantic gap **semantic_unverified_derivation**: Imposing the heat-flux condition at z=0 instead of z=η introduces an error much smaller than the error in the heat-flux estimate itself. (4.36; unknown)
- audit reason: The item's keyed options A, B and D align with verified Eq. (4.36): the gradient-diffusion flux form, the argument list of F, and the statement that F is prescribed rather than derived, plus the textbook's remark that evaluating at z=0 is a negligible simplification. Option C is correctly rejected as contradicting the verified derivation summary. No material missing precondition or overclaim was found; the only gap is that the qualitative error-comparison claim in D is source-supported but not kernel-verified as an inequality.

### c35::qb8::base3 — pass_with_gaps (qa, 4.6) — coverage: full

- used verified equations: 4.37
- semantic gap **semantic_unverified_derivation**: Differentiating rho = -alpha T + beta S in z and multiplying by the common nu_E yields nu_E ∂rho/∂z = -alpha nu_E ∂T/∂z + beta nu_E ∂S/∂z, a flux relation that becomes a boundary condition only when the temperature and salinity fluxes are prescribed separately. (4.37; unknown)
- audit reason: The item uses only verified equation 4.37, and the reference answer reproduces it exactly with the correct signs, coefficients, and common diffusivity factor. All four Lean-required hypotheses for 4.37 (linearized EOS, z-constant alpha and beta, common nu_E, and z-differentiability at a common boundary point) are stated verbatim in the public stem. The additional requirement of separately prescribed temperature and salinity fluxes is correctly identified as prose beyond the displayed equality, matching the Lean record's unresolved question. No material defect found; the derivation is source-supported but not semantically reviewed in Lean, which is a gap rather than a failure.

### qb8::base3::trap — fail (counterexample, 4.6) — coverage: full

- used verified equations: 4.37
- **material/missing_premise**: The public stem does not state that T, S, and rho are differentiable in z where the relation is applied, although the item's correction relies on differentiating the state equation with respect to z. Under the strict Chapter 4 pilot policy, this relevant smoothness condition must appear in the public text. → fix: Add to the public stem/statement: 'Assume T, S, and rho are differentiable in z where the relation is applied.'
- **material/missing_premise**: Required Lean hypothesis (h_eos) not stated in public text for (4.37): The fields T, S, and \rho are differentiable in z over the region or boundary where the relation is applied. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Differentiating rho = -alpha T + beta S with respect to z and multiplying by the common diffusivity nu_E gives nu_E ∂rho/∂z = -alpha nu_E ∂T/∂z + beta nu_E ∂S/∂z, so the displayed plus sign on the temperature term is wrong. (4.37; unknown)
- suggested fix: State in the public stem that T, S, and rho are differentiable in z where the relation is applied (and repeat it in assumptions), then the item can pass.
- audit reason: The item uses verified equation 4.37, and the reference answer's corrected expression matches it exactly, including the minus sign on the temperature term; the trap statement is intentionally false and is correctly diagnosed. However, the public stem omits the differentiability-in-z condition that the correction's differentiation step relies on, and this condition is listed as a required hypothesis for 4.37. Under the strict Chapter 4 pilot policy this is a material missing premise, so the item fails as written.

### qb8::base3::tf — pass_with_gaps (trueFalse, 4.6) — coverage: full

- used verified equations: 4.37
- semantic gap **semantic_unverified_derivation**: Differentiating \rho=-\alpha T+\beta S with respect to z and multiplying by the common diffusivity \nu_E gives the stated density boundary condition. (4.37; unknown)
- audit reason: The item uses verified equation 4.37, and its displayed expression matches the Lean raw formula exactly, including signs and the common factor \nu_E. All relevant hypotheses for 4.37—linearized state equation, constant \alpha and \beta, differentiability, common diffusivity, and common boundary point—are stated in the public statement. The rationale is a straightforward differentiation and multiplication, consistent with the verified expression; no material defect or overclaim is present.

### qb8::base3::sc — pass_with_gaps (singleChoice, 4.6) — coverage: full

- used verified equations: 4.37
- semantic gap **semantic_unverified_derivation**: Differentiating ρ = -αT + βS with respect to z and multiplying by ν_E yields ν_E ∂ρ/∂z = -α ν_E ∂T/∂z + β ν_E ∂S/∂z. (4.37; unknown)
- audit reason: The item uses verified equation 4.37. Option A exactly matches the kernel-verified formula with the correct signs and common ν_E factor. All four required hypotheses for 4.37 (linearized EOS, constant α and β, common diffusivity, differentiability) are stated in the public stem. The rationale correctly classifies the distractors, and no material precondition or overclaim is present.

### qb8::base3::mc — pass_with_gaps (multiChoice, 4.6) — coverage: full

- used verified equations: 4.37
- audit gap **public_evidence_invalid**: 4.37 hk_dbc8563c3759 \rho = -\alpha T + \beta S
- audit gap **public_evidence_invalid**: 4.37 hk_bac182803d90 The linearized expansion coefficients \alpha and \beta are constant with respect to z.
- audit gap **public_evidence_invalid**: 4.37 hk_23a01e1c84ed The same turbulent diffusivity \nu_E multiplies the vertical derivatives of \rho, T, and S.
- semantic gap **semantic_unverified_derivation**: The density flux is the weighted sum -α ν_E ∂T/∂z + β ν_E ∂S/∂z, and the flux relation alone is not a complete boundary condition without separately prescribed temperature and salt fluxes. (4.37; unknown)
- audit reason: The item's keyed options A, B, and C match the verified equation 4.37 and its stated assumptions: the linearized state equation with z-constant α and β, a common turbulent diffusivity ν_E, and the weighted-sum density flux. Option D is correctly rejected because the flux relation alone is not a complete boundary condition without separate temperature and salt flux prescriptions. The only unstated Lean side condition is differentiability in z, which is a routine technical condition and does not affect the truth or uniqueness of the keyed options.

### qb8::base4::trap — pass_with_gaps (counterexample, 4.6) — coverage: full

- used verified equations: 4.36
- semantic gap **semantic_unverified_derivation**: A tracer is advected and dispersed by the flow, so its boundary condition can be of the same Dirichlet, Neumann or Cauchy/Robin type as for temperature and salinity; prescribing the value is only one option, and zero total flux is common when there is no tracer input. (4.36; unknown)
- audit reason: The item is a deliberately false trap statement: it claims that only a prescribed tracer value is admissible. The reference answer correctly rejects this and states that Dirichlet, Neumann and Cauchy/Robin conditions are all admissible, with zero total flux common when there is no tracer input. This is consistent with the verified boundary-condition records, especially the flux-type condition 4.36 and the Dirichlet/Neumann/flux conditions in 4.28–4.34. No material missing precondition or overclaim is present.

### c36::qb1::base1 — fail (qa, 4.7) — coverage: full

- used verified equations: 4.38, 4.39, 4.40
- **material/missing_premise**: The public stem does not state the symmetric node placement x_1=x_b-Delta x/2 and x_2=x_b+Delta x/2, nor that tilde{T}_1=T(x_1) and tilde{T}_2=T(x_2) in the Taylor analysis. These are required hypotheses for the verified equation 4.39 and for the claimed coefficient Delta x^2/24 and resulting flux relation; without them the item's derivation is not determined by the public text. → fix: Add to the public stem: 'For the flux case, place the two auxiliary nodes symmetrically at x_1=x_b-Delta x/2 and x_2=x_b+Delta x/2, and in the Taylor analysis take tilde{T}_1=T(x_1), tilde{T}_2=T(x_2).'
- **material/missing_premise**: Required Lean hypothesis (hdx) not stated in public text for (4.39): The nodes are x_1 = x_b - Delta x/2 and x_2 = x_b + Delta x/2. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hplus) not stated in public text for (4.39): tilde{T}_1 = T(x_1) and tilde{T}_2 = T(x_2) for the local Taylor-expansion analysis. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Taylor expansion about x_b gives (tilde{T}_2-tilde{T}_1)/Delta x = partial T/partial x|_{x_b} + (Delta x^2/24) partial^3T/partial x^3|_{x_b} + O(Delta x^4), and neglecting the O(Delta x^2) term with -kappa_T partial T/partial x=q_b yields tilde{T}_1=tilde{T}_2+Delta x q_b/kappa_T. (4.39, 4.40; unknown)
- suggested fix: State explicitly in the public stem that the flux-case nodes are placed symmetrically at x_1=x_b-Delta x/2 and x_2=x_b+Delta x/2 and that tilde{T}_1=T(x_1), tilde{T}_2=T(x_2) in the Taylor analysis; then the item's expressions and key are supported by verified equations 4.38-4.40.
- audit reason: The item uses verified equations 4.38, 4.39 and 4.40, and its displayed expressions match the Lean raw formulas, including the sign and coefficient in the centered derivative and the solved flux relation. However, the public stem omits the symmetric node placement and the identification of the nodal tilde-values with T at those nodes, both of which are required hypotheses for equation 4.39 and for the claimed Delta x^2/24 coefficient and flux relation. Under the strict Chapter 4 public-contract policy this is a material missing premise, so the item fails as written.

### qb1::base1::trap — pass_with_gaps (counterexample, 4.7) — coverage: full

- used verified equations: 4.38, 4.39, 4.40
- audit gap **public_evidence_invalid**: 4.38 hk_82ffeeecd491 Grid node m is placed exactly on the boundary.
- audit gap **public_evidence_invalid**: 4.39 hk_590ccd88399d Two grid nodes straddle the boundary x_b, with one slightly inside and the other slightly outside the domain.
- audit gap **public_evidence_invalid**: 4.40 hk_b6655f228dd6 $-\kappa_T(\partial T/\partial x) = q_b$ at the boundary
- semantic gap **semantic_unverified_derivation**: For a prescribed-value boundary condition, placing node m on the boundary and setting tilde{T}_m = T_b is the natural exact implementation, with no interpolation. (4.38; unknown)
- semantic gap **semantic_unverified_derivation**: The two-node straddling arrangement is the device used for flux conditions because it makes the boundary derivative a second-order centered difference. (4.39, 4.40; unknown)
- audit reason: This is an intentionally false trap statement; the reference answer correctly replaces it with the verified prescribed-value implementation tilde{T}_m = T_b at a boundary node (equation 4.38) and correctly attributes the straddling-node second-order centered derivative to flux conditions (equations 4.39–4.40). The corrected expressions match the kernel-verified Lean formulas. The omitted smoothness, symmetric-placement, truncation, and κ_T ≠ 0 conditions belong to the flux derivation, which the item only cites qualitatively and does not use to compute or key a result, so they are not material here. No material defect remains.

### qb1::base1::sc — pass_with_gaps (singleChoice, 4.7) — coverage: full

- used verified equations: 4.38
- audit gap **public_evidence_invalid**: 4.38 hk_82ffeeecd491 Grid node m is placed exactly on the boundary.
- semantic gap **semantic_unverified_derivation**: For a prescribed-value boundary condition, placing node m on the boundary and setting \tilde{T}_m = T_b is exact and interpolation-free; the straddling average (A), extrapolation (C), and flux-term assignment (D) are not the prescribed-value implementation. (4.38; unknown)
- audit reason: The item is a qualitative single-choice question about prescribed-value boundary conditions and uses only verified equation 4.38 (\tilde{T}_m = T_b with node m on the boundary). Option B and the key match that verified expression exactly, and both Lean-required hypotheses (prescribed boundary value for \tilde{T}, node placed on the boundary) are stated verbatim in the public stem. The distractors are correctly classified as the flux/straddling, extrapolation, and flux-term variants, and no material precondition, overclaim, or key ambiguity is present.

### qb1::base1::mc — pass_with_gaps (multiChoice, 4.7) — coverage: full

- used verified equations: 4.38, 4.40
- semantic gap **semantic_unverified_derivation**: Placing node m on the boundary makes \tilde{T}_m = T_b exact and interpolation-free (options A and C). (4.38; unknown)
- semantic gap **semantic_unverified_derivation**: \tilde{T}_1 = \tilde{T}_2 + \Delta x\, q_b/\kappa_T is the discrete prescribed-flux condition, not the prescribed-value condition (option D false). (4.40; unknown)
- audit reason: The item's key (A, C) rests on verified equation 4.38 with the node-on-boundary placement, which the public stem explicitly allows ('Auxiliary nodes may be placed exactly on the boundary'), so the direct assignment \tilde{T}_m = T_b is exact and interpolation-free. Option D quotes verified equation 4.40 verbatim and the rationale correctly labels it as the prescribed-flux relation, so the distractor classification is right. Option B's straddling-average claim is correctly rejected as a flux-condition construction. No material missing precondition affects the key; the \kappa_T \neq 0 condition belongs only to the unused rearrangement of 4.40.

### c36::qb1::base2 — pass_with_gaps (qa, 4.7) — coverage: full

- used verified equations: 4.39, 4.40
- audit gap **public_evidence_invalid**: 4.39 hk_590ccd88399d Two grid nodes straddle the boundary x_b, with one slightly inside and the other slightly outside the domain.
- audit gap **public_evidence_invalid**: 4.39 hk_3b62caae541e The nodes are x_1 = x_b - \Delta x/2 and x_2 = x_b + \Delta x/2.
- audit gap **public_evidence_invalid**: 4.39 hk_cd30db88f94c \tilde{T}_1 = T(x_1) and \tilde{T}_2 = T(x_2) for the local Taylor-expansion analysis.
- semantic gap **semantic_unverified_derivation**: Subtracting symmetric Taylor expansions about x_b at x_b ± Δx/2 gives the second-order centered derivative approximation (4.39), and substituting the flux condition after truncation gives (4.40). (4.39, 4.40; unknown)
- audit reason: The item uses verified equations 4.39 and 4.40, and the reference answer reproduces both expressions exactly, including the Δx²/24 coefficient and the sign in T̃1 = T̃2 + Δx q_b/κ_T. All relevant source-unclear hypotheses for these equations—symmetric half-cell node placement, fivefold differentiability, κ_T ≠ 0, and neglect of the O(Δx²) truncation term—are stated in the public question. The derivation is source-supported, though Lean semantic review is not_started, so kernel_verified_derivation is recorded as false without making the item defective.

### qb1::base2::trap — fail (counterexample, 4.7) — coverage: full

- used verified equations: 4.39, 4.40
- **material/missing_premise**: The public stem does not state the smoothness/Taylor-order condition (T at least five times differentiable near x_b) or the identification T̃₁=T(x₁), T̃₂=T(x₂) used by the Taylor analysis behind 4.39; under the strict Chapter 4 pilot policy these are material for the derivation. → fix: Add to the public stem: assume T is sufficiently smooth (at least five times differentiable) near x_b and that T̃₁=T(x₁), T̃₂=T(x₂) in the Taylor analysis.
- **material/missing_premise**: Required Lean hypothesis (hplus) not stated in public text for (4.39): \tilde{T}_1 = T(x_1) and \tilde{T}_2 = T(x_2) for the local Taylor-expansion analysis. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hplus) not stated in public text for (4.39): T is at least five times differentiable in a neighborhood of x_b. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: With symmetric straddling nodes, (T̃₂−T̃₁)/Δx ≈ ∂T/∂x|_{x_b}; substituting −κ_T∂T/∂x=q_b gives T̃₂−T̃₁ ≈ −Δx q_b/κ_T, hence T̃₁=T̃₂+Δx q_b/κ_T. (4.39, 4.40; unknown)
- suggested fix: State in the public stem that T is at least five times differentiable near x_b and that T̃₁=T(x₁), T̃₂=T(x₂) in the Taylor analysis, in addition to the existing symmetric-node, κ_T≠0, and truncation conditions.
- audit reason: The trap item's corrected relation T̃₁=T̃₂+Δx q_b/κ_T matches kernel-verified equation 4.40, and the centered-difference step matches 4.39; the sign error in the trap statement is correctly diagnosed. However, the public stem omits the smoothness/Taylor-order condition and the nodal-value identification required by the 4.39 derivation, which under the strict Chapter 4 pilot policy is a material missing premise.

### qb1::base2::tf — pass_with_gaps (trueFalse, 4.7) — coverage: full

- used verified equations: 4.39
- semantic gap **semantic_unverified_derivation**: Subtracting the symmetric Taylor expansions about x_b cancels the even derivatives and leaves ∂T/∂x|_{x_b} + (Δx²/24)∂³T/∂x³|_{x_b} + O(Δx⁴), so the centered difference is second-order accurate with the stated leading truncation term. (4.39; unknown)
- audit reason: The item uses only verified equation 4.39, and its expression (signs, 1/24 factor, third-derivative term, second-order accuracy) matches the kernel-verified raw_latex exactly. The public statement explicitly supplies the uniform spacing Δx>0, the symmetric node placement x_b ± Δx/2, and the five-times-differentiability Taylor condition, which are the material preconditions of 4.39. The only unstated hypothesis is the harmless identification of tilde{T}_1, tilde{T}_2 with field samples, which is implicit in the statement's own notation and cannot change the truth of the claim. The rationale's Taylor derivation is correct and consistent with the verified expression; semantic review of the derivation is not_started, which is a gap but not a defect.

### qb1::base2::sc — pass_with_gaps (singleChoice, 4.7) — coverage: full

- used verified equations: 4.39, 4.40
- semantic gap **semantic_unverified_derivation**: Centered difference gives (T̃2−T̃1)/Δx ≃ ∂T/∂x|_{x_b}; with −κ_T ∂T/∂x = q_b this yields T̃1 = T̃2 + Δx q_b/κ_T (option B). (4.39, 4.40; unknown)
- audit reason: The item uses verified equations 4.39 and 4.40. Option B matches 4.40 exactly (sign and division by κ_T), and the stem publicly states the symmetric node placement, fivefold differentiability, the flux boundary condition, κ_T≠0, and the neglect of the O(Δx²) term, covering all relevant source-unclear hypotheses. The rationale correctly classifies the distractors (wrong sign, inverted ratio, multiplied instead of divided). The only gap is that the derivation is not semantically reviewed (kernel_verified_derivation=false), which is a harness gap, not a defect.

### qb1::base2::mc — pass_with_gaps (multiChoice, 4.7) — coverage: full

- used verified equations: 4.39, 4.40
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- audit gap **public_evidence_invalid**: 4.40 hk_22a6a9ff3546 In the boundary gradient approximation, neglect the $O(\Delta x^2)$ term $(\Delta x^2/24)\,\partial^3T/\partial x^3|_{x_b}$.
- semantic gap **semantic_unverified_derivation**: Substituting the second-order centered derivative approximation into the flux condition and neglecting the O(Δx²) term yields T̃_1 = T̃_2 + Δx q_b/κ_T. (4.39, 4.40; unknown)
- audit reason: The item uses verified equations 4.39 and 4.40. Option A reproduces the second-order centered difference with the Δx²/24 third-derivative truncation term, and option B reproduces the flux relation T̃_1 = T̃_2 + Δx q_b/κ_T; option C has the wrong sign and option D wrongly claims first-order accuracy. The public stem states the symmetric node placement, fivefold differentiability, Δx>0, κ_T≠0, the flux condition, and the neglect of the O(Δx²) term, so no material precondition is missing. The only gap is that the derivation is not semantically reviewed in Lean, which is a pass_with_gaps note rather than a defect.

### c36::qb2::base1 — pass_with_gaps (qa, 4.7) — coverage: full

- used verified equations: 4.39, 4.41, 4.42, 4.43
- semantic gap **semantic_unverified_derivation**: Substituting the symmetric average (4.41) and centered difference (4.39) into the total-flux condition gives (4.42), and solving for \tilde T_1 yields (4.43). (4.39, 4.41, 4.42, 4.43; unknown)
- audit reason: The item derives the discrete total-flux boundary condition using verified equations 4.39, 4.41, 4.42 and 4.43; the reference answer's algebra (multiplying by 2Δx, collecting \tilde T_1 terms, dividing by 2κ_T+u_bΔx) reproduces 4.43 exactly, including the κ_b=κ_T identification. All source-unclear hypotheses for the used equations (symmetric node placement, Taylor smoothness, O(Δx²) truncation, Δx≠0, 2κ_T+u_bΔx≠0, κ_b=κ_T) are stated verbatim in the public stem. No material defect found; the only gap is that the Lean derivations are not semantically reviewed, which is a harness-tracked gap rather than an item defect.

### qb2::base1::trap — pass_with_gaps (counterexample, 4.7) — coverage: full

- used verified equations: 4.42, 4.43
- semantic gap **semantic_unverified_derivation**: Multiplying the discrete balance by 2Δx and collecting T̃1 gives (2κ_T+u_bΔx)T̃1 = 2q_bΔx + (2κ_T−u_bΔx)T̃2, so the numerator must contain 2κ_b−u_bΔx, not 2κ_b+u_bΔx. (4.42, 4.43; unknown)
- audit reason: The item is a deliberate trap: the displayed formula has the wrong sign on the advective numerator term, and the reference answer correctly identifies the error and gives the corrected expression, which matches kernel-verified equation 4.43 exactly. The starting balance matches verified equation 4.42, and all relevant preconditions (Δx≠0, 2κ_T+u_bΔx≠0, κ_b=κ_T, half-step symmetric placement, second-order Taylor truncation, total-flux condition) are stated in the public stem. The only gap is that the Lean derivation is not semantically reviewed, which does not make the item defective.

### qb2::base1::tf — pass_with_gaps (trueFalse, 4.7) — coverage: full

- used verified equations: 4.42, 4.43
- semantic gap **semantic_unverified_derivation**: Substituting the symmetric average and centered difference into the total-flux condition and solving for \tilde T_1 yields the stated expression for \tilde T_1. (4.42, 4.43; unknown)
- audit reason: The item uses verified equations 4.42 and 4.43. The rationale's discrete flux balance and the solved expression for \tilde T_1 match the verified formulas exactly, and the public statement explicitly supplies the half-step node placement, the dropped O(\Delta x^2) terms, \Delta x\neq0, \kappa_b=\kappa_T, and the nonzero denominator 2\kappa_T+u_b\Delta x\neq0. The algebra in the rationale is correct. The only gap is that the Lean derivation is not semantically reviewed, which is a harness-tracked gap rather than a defect in the item.

### qb2::base1::sc — pass_with_gaps (singleChoice, 4.7) — coverage: full

- used verified equations: 4.42, 4.43
- semantic gap **semantic_unverified_derivation**: Multiplying the discrete balance 4.42 by 2Δx and solving for T̃_1 gives option B, with the advective numerator term carrying a minus sign and the denominator a plus sign. (4.42, 4.43; unknown)
- audit reason: The item's stem states the total-flux boundary condition, the symmetric half-step node placement, the second-order Taylor truncation, Δx≠0, κ_b=κ_T and 2κ_T+u_bΔx≠0, so all source-unclear hypotheses of the used equations 4.42 and 4.43 are public. Option B reproduces the verified solved form 4.43 exactly, and the rationale's algebra (multiplying 4.42 by 2Δx) is correct, with distractors A, C, D correctly identified as sign/factor errors. No material precondition is missing and no overclaim is made; the only gap is that the derivation is not kernel-verified under a passed semantic review, which does not fail the item.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.7) — coverage: full

- used verified equations: 4.42, 4.43
- semantic gap **semantic_unverified_derivation**: Solving the discrete balance (4.42) for the exterior node gives option C, and setting q_b=0, u_b=0 gives \tilde T_1=\tilde T_2 (option D). (4.42, 4.43; unknown)
- audit reason: The item uses verified equations (4.42) and (4.43). Option A reproduces (4.42) exactly, option C reproduces (4.43) with the stated κ_b=κ_T identification, and option B is correctly identified as the wrong-sign distractor. All Lean-required hypotheses for these two equations (Δx≠0, 2κ_T+u_bΔx≠0, κ_b=κ_T, symmetric half-step nodes, O(Δx^2) truncation, and the total-flux boundary condition) are stated verbatim in the public stem. Option D follows from (4.43) at q_b=u_b=0, so the key A, C, D and the rationale are consistent.

### c36::qb2::base2 — pass_with_gaps (qa, 4.7) — coverage: full

- used verified equations: 4.39, 4.44
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- semantic gap **semantic_unverified_derivation**: The one-sided difference (\tilde T_m-\tilde T_{m-1})/\Delta x is only first-order accurate, while the symmetric straddling difference (\tilde T_2-\tilde T_1)/\Delta x is second-order accurate. (4.44, 4.39; unknown)
- audit reason: The item uses verified equations 4.44 and 4.39: the one-sided difference at a boundary node is first-order, and the symmetric straddling difference is second-order, both matching the Lean expressions. The public stem states the uniform grid with \Delta x>0, the boundary-node placement, the symmetric straddling placement, and sufficient smoothness for Taylor expansions, covering the relevant source-unclear hypotheses. The finite-volume interface remark is qualitative and consistent with the verified boundary-flux treatment. No material defect found.

### qb2::base2::trap — fail (counterexample, 4.7) — coverage: full

- used verified equations: 4.44
- **material/missing_premise**: The public stem does not state that T is sufficiently smooth near x_m for a second-order Taylor expansion, nor that the nodal values are samples of T at the grid nodes. The reference answer's Taylor expansion and first-order error claim rely on these conditions, and under the strict Chapter 4 pilot policy they must appear in the public text. → fix: Add to the stem: assume T is sufficiently smooth near x_m (at least two continuous derivatives) and that \tilde T_m = T(x_m), \tilde T_{m-1} = T(x_{m-1}).
- **material/missing_premise**: Required Lean hypothesis (Ttm) not stated in public text for (4.44): \tilde{T}_m = T(x_m) and \tilde{T}_{m-1} = T(x_{m-1}). → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h) not stated in public text for (4.44): T(x) is sufficiently smooth near x_m, with at least two continuous derivatives, so that its Taylor expansion about x_m is valid. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h) not stated in public text for (4.44): The two-point difference approximates the derivative at x_m to first order, so the remaining O(\Delta x) error is suppressed in the \simeq notation. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Taylor expansion gives (\tilde T_m-\tilde T_{m-1})/\Delta x = \partial T/\partial x|_{x_m} - (\Delta x/2)\partial^2T/\partial x^2|_{x_m}+O(\Delta x^2), so the one-sided difference is only first-order accurate. (4.44; unknown)
- suggested fix: State in the public stem that T is sufficiently smooth near x_m for a Taylor expansion through second order and that \tilde T_m = T(x_m), \tilde T_{m-1} = T(x_{m-1}); then the trap claim and its correction are fully supported by verified equation 4.44.
- audit reason: The item is a trap counterexample whose corrected expression matches verified equation 4.44: the one-sided difference is first-order accurate, and the Taylor expansion in the reference answer is correct. However, the public stem omits the smoothness/Taylor-order condition and the identification of nodal values with samples of T, both of which the reference answer's derivation relies on. Under the strict Chapter 4 pilot policy these are material missing preconditions, so the item fails as written.

### qb2::base2::tf — fail (trueFalse, 4.7) — coverage: full

- used verified equations: 4.44
- **material/missing_premise**: The statement and rationale assert a first-order Taylor error for the one-sided difference, but the public statement never states that T is sufficiently smooth near x_m (at least two continuous derivatives) for the Taylor expansion to be valid. Under the strict Chapter 4 pilot policy, this smoothness/Taylor-order condition is a required hypothesis of the used equation 4.44 (hk_753508656abf) and must appear in the public stem. → fix: Add to the statement: 'assuming T is sufficiently smooth near x_m (at least two continuous derivatives) so that the Taylor expansion is valid'.
- **material/missing_premise**: Required Lean hypothesis (h) not stated in public text for (4.44): T(x) is sufficiently smooth near x_m, with at least two continuous derivatives, so that its Taylor expansion about x_m is valid. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- semantic gap **semantic_unverified_derivation**: Taylor expansion about x_m gives (\tilde T_m-\tilde T_{m-1})/\Delta x = \partial T/\partial x|_{x_m} - (\Delta x/2)\partial^2T/\partial x^2|_{x_m} + O(\Delta x^2), whose leading error is O(\Delta x), i.e. first order; achieving second order with the node on the boundary therefore requires a wider one-sided stencil reaching further into the domain. (4.44; unknown)
- suggested fix: State in the public stem that T is sufficiently smooth near x_m (at least two continuous derivatives) for the Taylor expansion, e.g. 'On a uniform grid of spacing \Delta x>0, with T sufficiently smooth near x_m, when the ending node x_m lies exactly on the boundary, ...'.
- audit reason: The item uses verified equation 4.44, and its expression (\tilde T_m-\tilde T_{m-1})/\Delta x matches the Lean formula exactly; the Taylor coefficient -\Delta x/2 and the first-order error claim are correct. However, the public statement omits the smoothness/Taylor-order condition on T near x_m that the derivation relies on (required hypothesis hk_753508656abf, not-explicit-in-source), which under the strict Chapter 4 pilot policy is a material missing premise. The derivation is also not kernel-verified as a derivation (semantic_status not_started), though that alone would not fail the item.

### qb2::base2::sc — pass_with_gaps (singleChoice, 4.7) — coverage: full

- used verified equations: 4.39, 4.44
- audit gap **public_evidence_invalid**: 4.39 hk_590ccd88399d Two grid nodes straddle the boundary x_b, with one slightly inside and the other slightly outside the domain.
- audit gap **public_evidence_invalid**: 4.39 hk_3b62caae541e The nodes are x_1 = x_b - \Delta x/2 and x_2 = x_b + \Delta x/2.
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- audit gap **public_evidence_invalid**: 4.44 hk_61322e762188 x_m is the ending grid node and lies exactly at the boundary.
- audit gap **public_evidence_invalid**: 4.44 hk_f55abc82de1e The two-point difference approximates the derivative at x_m to first order, so the remaining O(\Delta x) error is suppressed in the \simeq notation.
- semantic gap **semantic_unverified_derivation**: Expanding T(x_m-Δx) about x_m gives (\tilde T_m-\tilde T_{m-1})/Δx = ∂T/∂x|_{x_m} - (Δx/2)∂²T/∂x²|_{x_m} + O(Δx²), so the boundary-node one-sided difference is first order. (4.44; unknown)
- semantic gap **semantic_unverified_derivation**: Placing the end node half a grid step beyond the boundary puts two nodes symmetrically at x_b ± Δx/2, so the centered difference is second order. (4.39; unknown)
- audit reason: The item compares the one-sided boundary-node difference (verified equation 4.44, first order) with the symmetric half-step-outside centered difference (verified equation 4.39, second order with Δx²/24 truncation term). The public stem states the uniform grid with Δx>0 and sufficient smoothness of T for the Taylor expansions, covering the relevant source-unclear hypotheses; the remaining entries are Lean encoding caveats. Option B is the only correct statement, and the rationale correctly classifies C and D. No material defect found; the derivation is source-supported but not semantically reviewed in Lean, which is a gap rather than a failure.

### qb2::base2::mc — pass_with_gaps (multiChoice, 4.7) — coverage: full

- used verified equations: 4.44, 4.39, 4.42
- audit gap **public_evidence_invalid**: 4.39 hk_590ccd88399d Two grid nodes straddle the boundary x_b, with one slightly inside and the other slightly outside the domain.
- audit gap **public_evidence_invalid**: 4.39 hk_3b62caae541e The nodes are x_1 = x_b - \Delta x/2 and x_2 = x_b + \Delta x/2.
- audit gap **public_evidence_invalid**: 4.39 hk_147a513f821a Terms of order O(\Delta x^4) in the divided difference are neglected after retaining the leading O(\Delta x^2) truncation term.
- audit gap **public_evidence_invalid**: 4.42 hk_2b54b719c3cd x_1 = x_b - Delta x/2 and x_2 = x_b + Delta x/2
- audit gap **public_evidence_invalid**: 4.42 hk_692ba2961bae Terms of order Delta x^2, namely (Delta x^2/24) partial^3 T/partial x^3 and (Delta x^2/8) partial^2 T/partial x^2, are omitted.
- audit gap **public_evidence_invalid**: 4.44 hk_61322e762188 x_m is the ending grid node and lies exactly at the boundary.
- audit gap **public_evidence_invalid**: 4.44 hk_f55abc82de1e The two-point difference approximates the derivative at x_m to first order, so the remaining O(\Delta x) error is suppressed in the \simeq notation.
- semantic gap **semantic_unverified_derivation**: The one-sided difference (T̃_m − T̃_{m−1})/Δx at a boundary node is only first-order accurate (option A true, option B false). (4.44; unknown)
- semantic gap **semantic_unverified_derivation**: Placing the ending node half a grid step beyond the boundary gives a second-order centered difference across the boundary (option C true). (4.39; unknown)
- semantic gap **semantic_unverified_derivation**: In the finite-volume approach the boundary is naturally placed at the interface between grid points because fluxes are evaluated there (option D true). (4.42; unknown)
- audit reason: The item's keyed options A, C and D are supported by kernel-verified equations 4.44 (one-sided difference with O(Δx) error, first order), 4.39 (symmetric half-step-outside pair giving second-order centered difference) and 4.42 (boundary flux balance at the interface between grid points). The public stem states the uniform grid with Δx>0 and sufficient smoothness of T for the Taylor expansions, covering the relevant source-unclear hypotheses; the remaining entries are pure Lean encoding caveats. Option B is correctly classified as false, and the rationale's error term −(Δx/2)∂²T/∂x² matches the Taylor expansion of 4.44. No material defect found; derivations are source-supported but not kernel-verified derivations (semantic_status not_started), which is a gap, not a failure.

### c36::qb3::base2 — pass_with_gaps (qa, 4.7) — coverage: full

- used verified equations: 4.45, 4.38
- semantic gap **semantic_unverified_derivation**: The centered stencil uses points i-2,i-1,i+1,i+2, so it can be applied only up to i=m-2; at i=m-1 it would require the virtual point T̃_{m+1} outside the domain. (4.45; unknown)
- semantic gap **semantic_unverified_derivation**: A value for T̃_{m+1} is supplied by requiring that a skewed fourth-order discretization near the boundary have the same effect as the centered version using the virtual value, closing the fourth-order scheme under the Dirichlet condition. (4.45, 4.38; unknown)
- audit reason: The item's stencil is literally equation 4.45 (kernel-verified, weights 4/3 and -1/3, denominators 2Δx and 4Δx), and the Dirichlet condition at x_m is 4.38. All source-unclear hypotheses of 4.45 (Δx≠0, uniform sampling T̃_{i+k}=T(x_i+kΔx), fifth-order Taylor smoothness) and of 4.38 are stated verbatim in the public stem, so no material precondition is missing. The qualitative claims (stencil needs i+2, so it fails at i=m-1; a virtual point T̃_{m+1} is introduced and fixed by equivalence with a skewed fourth-order boundary stencil) are correct and do not overclaim a kernel-verified derivation. The skewed boundary stencil itself is not in the verified list, which is a coverage gap only, not a contradiction.

### qb3::base2::trap — pass_with_gaps (counterexample, 4.7) — coverage: full

- used verified equations: 4.45, 4.38
- semantic gap **semantic_unverified_derivation**: At i=m-1 the centered stencil requires \tilde T_{m+1}, which lies outside the domain; the Dirichlet condition at x_m fixes only \tilde T_m, so the stencil applies only up to i=m-2 unless a virtual point is introduced. (4.45, 4.38; unknown)
- audit reason: The item is an intentionally false trap: the quoted fourth-order centered stencil matches verified equation 4.45 exactly, and the reference answer correctly identifies that at i=m-1 the stencil needs \tilde T_{m+1}, outside the domain, while the Dirichlet condition at x_m (verified 4.38) fixes only \tilde T_m. The public stem states the uniform grid and \Delta x\neq 0; the omitted Taylor-smoothness condition is not material because the item's claim is a domain/indexing obstruction, not a truncation-order derivation. No material defect or overclaim was found; the virtual-point closure derivation is source-supported but not kernel-verified, which is a gap rather than a failure.

### qb3::base2::tf — pass_with_gaps (trueFalse, 4.7) — coverage: full

- used verified equations: 4.45
- semantic gap **semantic_unverified_derivation**: The centered stencil applies up to i=m-2; at i=m-1 a virtual point T̃_{m+1} is introduced and determined by requiring a skewed fourth-order boundary discretization to have the same effect as the centered version using the virtual value. (4.45; unknown)
- audit reason: The item uses the verified fourth-order centered stencil (4.45), and its displayed expression matches the Lean-verified formula exactly. The public statement includes the uniform-grid, Δx≠0, sampling, and fifth-order smoothness conditions needed for the stencil. The virtual-point closure claim is a boundary-treatment statement rather than a new formula, and it is consistent with the verified stencil's support requirement; no material defect was found.

### qb3::base2::sc — pass_with_gaps (singleChoice, 4.7) — coverage: full

- used verified equations: 4.45, 4.38
- semantic gap **semantic_unverified_derivation**: At i=m-1 the centered fourth-order stencil (4.45) needs \tilde T_{m+1}, a virtual point outside the domain, whose value is fixed by requiring a skewed fourth-order boundary discretization to have the same effect as the centered version using the virtual value. (4.45, 4.38; unknown)
- audit reason: The stem reproduces the verified fourth-order centered stencil 4.45 exactly and states all of its Lean-required hypotheses publicly (uniform grid with \Delta x\neq 0, sampled values \tilde T_{i+k}=T(x_i+k\Delta x), smoothness through fifth order for symmetric Taylor expansions). The Dirichlet condition at x_m is the verified 4.38. At i=m-1 the stencil reaches \tilde T_{m+1}, so option B (virtual point determined by equivalence with a skewed fourth-order boundary discretization) is the only correct choice; A, C and D are correctly rejected by the rationale. The equivalence derivation is not kernel-verified (semantic_status not_started), which is a coverage gap only, not a defect in the item.

### qb3::base2::mc — pass_with_gaps (multiChoice, 4.7) — coverage: full

- used verified equations: 4.45
- audit gap **public_evidence_invalid**: 4.45 hk_2be08bc14fa0 T(x) is sufficiently smooth near x_i for symmetric Taylor expansions through fifth order to be valid.
- semantic gap **semantic_unverified_derivation**: The centered stencil can be applied up to i=m-2; at i=m-1 it requires the virtual point T̃_{m+1}; that virtual value is determined by requiring a skewed fourth-order boundary discretization to have the same effect as the centered version using the virtual value. (4.45; unknown)
- audit reason: The item uses the verified fourth-order centered stencil (4.45), and its displayed expression matches the Lean-verified formula exactly. The public stem states the uniform grid, Δx≠0, the sampled-value relation, and the fifth-order symmetric Taylor smoothness condition required by the stencil. The keyed options A, B, and C are consistent with the stencil's support and the stated virtual-point closure, while D is correctly rejected. The only gap is that the virtual-point equivalence derivation is not kernel-verified, which is a coverage/evidence gap rather than a mathematical defect.

### c37::qb1::base — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- semantic gap **semantic_unverified_derivation**: A well-constructed model should satisfy rounding errors < iteration errors < discretization errors < modeling errors, because otherwise one could not judge whether the mathematical model is adequate or claim that the algorithm has solved the discrete equations. (4.46; unknown)
- audit reason: The item is a qualitative classification question whose only formal mathematical content is the definition of discretization error, which matches kernel-verified equation 4.46 (ε_u := ũ − u). The definitions of modeling, iteration, and rounding error and the required hierarchy rounding < iteration < discretization < modeling are methodological statements from the textbook's error-classification discussion, not formula derivations, and the item does not assert that Lean proved them. No expression mismatch, missing material precondition, key ambiguity, or overclaim was found.

### c37::qb1::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.46
- semantic gap **semantic_unverified_derivation**: A well-constructed model requires rounding errors < iteration errors < discretization errors < modeling errors, so the statement's inequality (discretization < iteration) is reversed and false. (4.46; unknown)
- audit reason: This is a deliberately false trap item: the displayed statement reverses the textbook error hierarchy, and the reference answer correctly identifies the reversal and gives the corrected ordering rounding < iteration < discretization < modeling. The only verified equation used, 4.46, is the definition of discretization error, and the item's definition of iteration error is its correct counterpart; no expression mismatch, missing precondition, or key contradiction is present. The hierarchy itself is qualitative and not kernel-verified, which is a coverage note rather than a defect.

### c37::qb1::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- audit reason: The item is a qualitative classification question; its only mathematical content touching the verified list is option B, which correctly restates the kernel-verified definitional record 4.46 (ε_u = ũ − u, exact discretized solution minus exact continuous solution). Options A and C are definitional statements about modeling and rounding error that do not invoke any verified formula and are consistent with the standard Ferziger–Perić classification; option D is correctly excluded because the hierarchy runs the other way (modeling error must dominate so the model's adequacy can be assessed). No expression mismatch, no missing denominator/range precondition (4.46 is a pure definition with no side conditions), and no overclaim of a Lean-verified derivation. The rationale's hierarchy remark is source-level rather than kernel-verified, which is a coverage note, not a defect.

### qb2::base1::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- semantic gap **semantic_unverified_derivation**: B: If the iteration error were larger than the discretization error, one could not claim that the algorithm generates a numerical solution satisfying the discretized equations. (4.46; unknown)
- semantic gap **semantic_unverified_derivation**: C: If the discretization error were larger than the modeling error, one could not tell whether the mathematical model is an adequate approximation of the physical system. (4.46; unknown)
- semantic gap **semantic_unverified_derivation**: A: A well-constructed model should ensure rounding errors < iteration errors < discretization errors < modeling errors. (4.46; unknown)
- audit reason: The item is qualitative and uses the verified definition 4.46 to distinguish discretization error from modeling error. Option D correctly mislabels the discretization error as modeling error and is rejected by the key; options A, B, and C are consistent with the stated design-principle hierarchy and diagnostic rationale. No material missing precondition or overclaim is present.

### c37::qb2::base2 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- audit reason: The item is a qualitative question about error control and the definition of discretization error. Its only mathematical formula is equation 4.46, which matches the kernel-verified Lean definition exactly, including the identification of u_tilde as the exact discretized solution and u as the continuous solution at the same physical time. The remaining statements about rounding, iteration, and modeling errors are qualitative and do not rely on unverified formulas. No material missing precondition or overclaim is present.

### qb2::base2::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.46
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- audit reason: The item is a qualitative multi-choice question whose only mathematical content is the definition of discretization error in equation (4.46). The verified Lean record gives epsilon_u = tilde u - u, and the key correctly marks option D (which reverses the sign) as false while accepting A, B and C, which are qualitative statements about rounding, iteration and modeling errors not contradicted by any verified equation. The public stem states the meaning of tilde u and u, matching the Lean definitional assumption, and no derivation or nonzero-denominator condition is relied upon.

### c37::qb3::base — fail (qa, 4.8) — coverage: partial

- used verified equations: 066, 4.46, 4.47
- used unverified equations: 2.23, 2.28
- **material/cited_equation_unknown**: Item cites equation(s) not present in the Lean snapshot: 2.23, 2.28
- audit gap **public_evidence_invalid**: 4.46 hk_93bee145563e \epsilon_u := \tilde{u} - u, where \tilde{u} is the exact solution of the discretized equation and u is the solution of the continuous equation.
- semantic gap **semantic_unverified_derivation**: Subtracting the modified equations (2.28) from the exact continuous equations (2.23) to leading order gives the error equations dε_u/dt − fε_v = f²(Δt/2)ũ + O(Δt²) and dε_v/dt + fε_u = f²(Δt/2)ṽ + O(Δt²). (066, 4.46; unknown)
- semantic gap **semantic_unverified_derivation**: Because the source terms are O(Δt) and the errors respond proportionally, the global discretization error is first order: ε_u = O(Δt) ∼ (fΔt/2)‖ũ‖ (4.47). (4.47; unknown)
- audit reason: The item uses kernel-verified equations 066, 4.46, and 4.47. The reference answer's error equations and first-order estimate match the verified expressions, and the public stem states the consistency, O(Δt) source, and proportional-response assumptions needed for 4.47. The v-component error equation and the subtraction from (2.23)/(2.28) are not separately kernel-verified, and the Lean derivations are not semantically reviewed, but these are evidence gaps rather than material defects in the item as written.

### c37::qb3::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.46, 4.47, 066
- audit gap **public_evidence_invalid**: 4.47 hk_d836b7ee702b The velocity errors $\epsilon_u$ and $\epsilon_v$ have the same asymptotic order as, and respond proportionally to, the $O(\Delta t)$ source terms.
- semantic gap **semantic_unverified_derivation**: The corrected global error is first order: ε_u = O(Δt) ∼ (f Δt/2)‖ũ‖, and halving Δt halves the error. (4.47; unknown)
- audit reason: This is a deliberately false trap item. The trap statement claims O(Δt²) global error from O(Δt) source terms, while the reference answer correctly rejects that claim and gives the verified first-order estimate ε_u = O(Δt) ∼ (f Δt/2)‖ũ‖ from equation 4.47. The quoted error equation matches verified equation 066, and the error definition matches 4.46. No material missing precondition or overclaim was found in the corrected answer.

### c37::qb3::tf — fail (trueFalse, 4.8) — coverage: partial

- used verified equations: 4.47
- used unverified equations: 2.24
- **material/cited_equation_unknown**: Item cites equation(s) not present in the Lean snapshot: 2.24
- semantic gap **semantic_unverified_derivation**: The O(Δt) source terms in the error equations, together with the anticipated proportional response of the velocity errors, give the first-order global error ε_u = O(Δt) ∼ (fΔt/2)‖ũ‖ (4.47). (4.47; unknown)
- audit reason: The true/false statement reproduces the kernel-verified equation 4.47 exactly, including the factor f/2 and the Euclidean velocity norm, and it publicly states all three hypotheses the Lean theorem for 4.47 requires (O(Δt) source terms, consistency, and the anticipated proportional error response). The only unverified reference is the forward-Euler scheme label (2.24), which is a naming/coverage gap rather than a contradiction, and the prefactor f/2 is not derived in the supplied context but is asserted only as the verified formula. No material missing precondition, wrong expression, or overclaim was found; the derivation is source-supported but not kernel-verified, which the harness records as a gap rather than a failure.

### c37::qb3::sc — fail (singleChoice, 4.8) — coverage: partial

- used verified equations: 4.47
- used unverified equations: 2.23, 2.28
- **material/cited_equation_unknown**: Item cites equation(s) not present in the Lean snapshot: 2.23, 2.28
- semantic gap **semantic_unverified_derivation**: Subtracting the modified equations (2.28) from the exact continuous equations (2.23) to leading order gives error equations with O(Δt) source terms, and proportional error response implies ε_u = O(Δt). (4.47; unknown)
- audit reason: The item's keyed answer B (ε_u = O(Δt)) is exactly the kernel-verified statement of equation 4.47, and the stem publicly states all three premises that 4.47 requires (O(Δt) source terms, consistency/vanish as Δt→0, and proportional error response). The cited equations 2.23 and 2.28 are unverified but are only background for the subtraction; the item's claim does not depend on their explicit component forms. The rationale correctly classifies the distractors (A doubles the order, C invents a fractional order, D ignores consistency). No material defect found; the only gap is that the Lean derivation is not semantically reviewed, which is a harness-tracked gap rather than an item defect.

### c37::qb3::mc — fail (multiChoice, 4.8) — coverage: partial

- used verified equations: 4.47, 4.46
- used unverified equations: 2.23, 2.28
- **material/cited_equation_unknown**: Item cites equation(s) not present in the Lean snapshot: 2.23, 2.28
- semantic gap **semantic_unverified_derivation**: The anticipated proportional response of the velocity errors to the O(Δt) source terms gives ε_u = O(Δt) ∼ (f Δt/2)‖ũ‖ (4.47). (4.47, 4.46; unknown)
- semantic gap **semantic_unverified_derivation**: Halving the time step divides the actual error by two, consistent with first-order behavior. (4.47; unknown)
- audit reason: The item's keyed options A, C, D rest on the verified first-order estimate 4.47 (ε_u = O(Δt) ∼ (f Δt/2)‖ũ‖) and the error definition 4.46, and the stem publicly states the three hypotheses Lean requires for 4.47 (O(Δt) source terms, consistency, proportional error response). Option B (second-order global error) is correctly rejected, and the halving-the-step statement is the standard consequence of first-order behavior. Equations 2.23 and 2.28 are cited but unverified; they are only background for the subtraction and are not needed to decide any option, so this is a coverage gap rather than a defect. The derivation of the prefactor f/2 is not kernel-verified (semantic review not_started), but the item does not claim that derivation beyond the verified statement.

### c37::qb4::base — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.50 hk_bcd6805d5f6f 2^m - 1 \neq 0
- audit gap **public_evidence_invalid**: 4.52 hk_acbd0cae3e32 Higher-order error terms are discarded when estimating a and forming the corrected value.
- audit gap **public_evidence_invalid**: 4.53 hk_c805672e8206 \tilde u_{\Delta t}=u+a\Delta t^m+O(\Delta t^{m+1}) and \tilde u_{2\Delta t}=u+a(2\Delta t)^m+O(\Delta t^{m+1}).
- audit gap **public_evidence_invalid**: 4.53 hk_c193ac9c7efe After elimination of the leading a\Delta t^m term, the residual error is of order \Delta t^{m+1}.
- semantic gap **semantic_unverified_derivation**: Subtracting the two error relations eliminates u and gives a=(tilde u_{2Δt}-tilde u_{Δt})/[(2^m-1)Δt^m]. (4.48, 4.49, 4.50; unknown)
- semantic gap **semantic_unverified_derivation**: Substituting the coefficient estimate gives epsilon_u=(tilde u_{2Δt}-tilde u_{Δt})/(2^m-1). (4.48, 4.49, 4.50, 4.51; unknown)
- semantic gap **semantic_unverified_derivation**: Subtracting the estimated error from tilde u_{Δt} yields the Richardson-extrapolated value with remainder O(Δt^{m+1}). (4.51, 4.52, 4.53; unknown)
- audit reason: The item uses verified equations 4.48–4.53, and its expressions for the coefficient, error estimate, Richardson-extrapolated value, and O(Δt^{m+1}) remainder match the verified formulas. The public stem states the needed conditions: the power-law ansatz, m>0, Δt≠0, 2^m−1≠0, the same a and m at both steps, and comparison at the same physical time. The explanation that the extrapolation is not exact because higher-order terms were discarded is consistent with the verified remainder statement. No material defect or overclaim is present.

### c37::qb4::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.50 hk_c7bc7a6bc3d3 \Delta t^m \neq 0
- audit gap **public_evidence_invalid**: 4.50 hk_bcd6805d5f6f 2^m - 1 \neq 0
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- audit gap **public_evidence_invalid**: 4.52 hk_acbd0cae3e32 Higher-order error terms are discarded when estimating a and forming the corrected value.
- audit gap **public_evidence_invalid**: 4.53 hk_c805672e8206 \tilde u_{\Delta t}=u+a\Delta t^m+O(\Delta t^{m+1}) and \tilde u_{2\Delta t}=u+a(2\Delta t)^m+O(\Delta t^{m+1}).
- audit gap **public_evidence_invalid**: 4.53 hk_c193ac9c7efe After elimination of the leading a\Delta t^m term, the residual error is of order \Delta t^{m+1}.
- semantic gap **semantic_unverified_derivation**: Subtracting the two error relations eliminates u and gives a=(\tilde u_{2\Delta t}-\tilde u_{\Delta t})/[(2^m-1)\Delta t^m], but this used only the leading term a\Delta t^m and discarded higher-order terms. (4.48, 4.49, 4.50; unknown)
- semantic gap **semantic_unverified_derivation**: The Richardson-extrapolated value removes only the leading error term and leaves u=\tilde u_{\Delta t}-(\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1)+\mathcal O(\Delta t^{m+1}), so it is not exact. (4.51, 4.52, 4.53; unknown)
- audit reason: The item is an intentionally false trap about Richardson extrapolation. Its corrected expression matches verified equations 4.48–4.53, including the O(Δt^{m+1}) remainder, and the public stem states the relevant conditions m>0, Δt≠0, 2^m−1≠0, same a and m, same physical time, and discarded higher-order terms. The explanation correctly identifies that the extrapolated value is an improved estimate rather than the exact solution. No material defect was found.

### c37::qb4::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51
- semantic gap **semantic_unverified_derivation**: Subtracting the two error expansions eliminates u and yields \tilde u_{2\Delta t}-\tilde u_{\Delta t}=a(2^m-1)\Delta t^m; dividing by 2^m-1 gives the finer-solution error estimate. (4.48, 4.49, 4.50, 4.51; unknown)
- audit reason: The item uses verified equations 4.48–4.51, and its stated formula and rationale match the verified two-grid error estimate exactly. The public statement supplies the key conditions: the power-law ansatz, known m>0, the same a and m at both step sizes, comparison at the same physical time, and Δt≠0. The nonzero denominator 2^m−1 is not stated verbatim, but it follows immediately from m>0, so this is not material. The derivation is source-supported and expression-verified, though Lean semantic review is not_started, so kernel_verified_derivation is recorded as false.

### c37::qb4::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52
- semantic gap **semantic_unverified_derivation**: Subtracting the two error relations gives tilde u_{2Δt} - tilde u_{Δt} = a(2^m - 1)Δt^m, so the estimated error of tilde u_{Δt} is (tilde u_{2Δt} - tilde u_{Δt})/(2^m - 1), and subtracting this from tilde u_{Δt} cancels the leading term (option B). (4.48, 4.49, 4.50, 4.51, 4.52; unknown)
- audit reason: The item uses the verified Richardson-extrapolation chain (4.48)–(4.52). Option B matches (4.52) exactly in sign and denominator 2^m-1, and the rationale's difference relation matches (4.50)/(4.51). All Lean-required hypotheses for the used equations (m>0, Δt≠0, same a and m at both steps, same physical time t, leading-error ansatz) are stated in the public stem, so no material precondition is missing. The derivation is source-supported but not semantically reviewed in Lean, which is a gap rather than a defect.

### c37::qb4::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.52 hk_a2b0f3040397 In equation 4.52, tilde u denotes the Richardson-corrected estimate obtained by subtracting the estimated error from tilde u_Delta t.
- audit gap **public_evidence_invalid**: 4.53 hk_c193ac9c7efe After elimination of the leading a\Delta t^m term, the residual error is of order \Delta t^{m+1}.
- semantic gap **semantic_unverified_derivation**: Option A: subtracting the two error relations and dividing by (2^m-1)Δt^m gives a = (ũ_{2Δt}-ũ_{Δt})/((2^m-1)Δt^m). (4.48, 4.49, 4.50; unknown)
- semantic gap **semantic_unverified_derivation**: Option C: Richardson extrapolation ũ_{Δt} - (ũ_{2Δt}-ũ_{Δt})/(2^m-1) removes the leading term and leaves O(Δt^{m+1}). (4.52, 4.53; unknown)
- audit reason: The item uses verified equations 4.48–4.53. Option A matches (4.50) exactly, Option C matches (4.52) with the (4.53) remainder O(Δt^{m+1}), and the keyed set {A, C} is correct; Option B's denominator 2^m is the intended false distractor against (4.51)'s 2^m-1, and Option D is correctly rejected because (4.53) leaves a nonzero remainder. All Lean-required hypotheses for the used equations (Δt≠0, m>0 hence 2^m-1≠0, same a and m at both steps, common physical time t, leading-error ansatz with higher-order terms discarded) are stated verbatim in the public stem. No material missing precondition, wrong expression, or overclaim was found; the only gap is that semantic review of the Lean derivations is not_started, which is a harness-tracked gap rather than a defect.

### c37::qb5::base1 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.52 hk_acbd0cae3e32 Higher-order error terms are discarded when estimating a and forming the corrected value.
- audit gap **public_evidence_invalid**: 4.52 hk_a2b0f3040397 In equation 4.52, tilde u denotes the Richardson-corrected estimate obtained by subtracting the estimated error from tilde u_Delta t.
- audit gap **public_evidence_invalid**: 4.53 hk_c805672e8206 \tilde u_{\Delta t}=u+a\Delta t^m+O(\Delta t^{m+1}) and \tilde u_{2\Delta t}=u+a(2\Delta t)^m+O(\Delta t^{m+1}).
- audit gap **public_evidence_invalid**: 4.53 hk_c193ac9c7efe After elimination of the leading a\Delta t^m term, the residual error is of order \Delta t^{m+1}.
- semantic gap **semantic_unverified_derivation**: Subtracting the two leading-error relations eliminates u and gives tilde u_{2Δt} - tilde u_{Δt} = a(2^m - 1)Δt^m, hence the error estimate (4.51). (4.48, 4.49, 4.50, 4.51; unknown)
- semantic gap **semantic_unverified_derivation**: Subtracting the estimated error from tilde u_{Δt} cancels the leading term and leaves an O(Δt^{m+1}) remainder, raising the order by one. (4.52, 4.53; unknown)
- audit reason: The item uses the verified leading-error ansatz, two-step error relations, coefficient and error estimates, Richardson correction, and remainder equations 4.48–4.53. All displayed expressions match the verified Lean formulas, and the public stem states the needed conditions m>0, Δt≠0, a≠0, common physical time, shared a and m, and negligible higher-order terms. The qualitative discussion of rounding-error saturation is consistent with the verified remainder statement and does not overclaim a Lean-proved derivation.

### qb5::base1::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.51 hk_3716c260e5a9 epsilon_u denotes the error of the higher-resolution numerical solution \tilde u_{\Delta t} relative to the exact solution u.
- semantic gap **semantic_unverified_derivation**: Richardson extrapolation cancels the leading a\Delta t^m term and leaves O(\Delta t^{m+1}), raising the order by one. (4.48, 4.49, 4.50, 4.51, 4.52, 4.53; unknown)
- audit reason: The item is a deliberately false trap: it asserts that Richardson extrapolation always raises the order by one, while the reference answer correctly restricts this to the regime where the leading a\Delta t^m term dominates and notes rounding-error saturation at high resolution. The corrected expressions match verified equations 4.48–4.53, and the public stem states the relevant conditions m>0, \Delta t\ne0, a\ne0, same a and m at both steps, and comparison at the same physical time. No material missing precondition or expression defect was found.

### qb5::base1::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 4.51, 4.48, 4.49
- semantic gap **semantic_unverified_derivation**: For m=1, equation (4.51) reduces to ε_u = ũ_{2Δt} − ũ_{Δt}. (4.51, 4.48, 4.49; unknown)
- audit reason: The item uses verified equations (4.51), (4.48), and (4.49). Substituting m=1 into the verified quotient (ũ_{2Δt}−ũ_{Δt})/(2^m−1) gives exactly ũ_{2Δt}−ũ_{Δt}, matching the keyed true statement. The public statement explicitly supplies m=1, Δt≠0, a≠0, the same a at both steps, comparison at the same physical time, and the asymptotic dominance of the leading term, covering all relevant required hypotheses.

### qb5::base1::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.51, 4.48, 4.49
- semantic gap **semantic_unverified_derivation**: Subtracting the two error expansions gives $\tilde u_{2\Delta t}-\tilde u_{\Delta t}=a(2^m-1)\Delta t^m$, and dividing by $2^m-1$ yields $\epsilon_u=(\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1)$. (4.48, 4.49, 4.51; unknown)
- audit reason: The item uses verified equations (4.48), (4.49) and (4.51). Option B reproduces the kernel-verified formula (4.51) exactly, and the rationale's subtraction/division derivation is algebraically correct. All Lean-required hypotheses for 4.51 (same a and m at both resolutions, m>0 so 2^m-1≠0, Δt≠0, a≠0, common physical time t, and ε_u = ũ_Δt − u) are stated verbatim in the public stem. The distractors A, C, D are correctly classified as wrong (A only for m=1, C wrong denominator, D wrong sign).

### qb5::base1::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51, 4.52, 4.53
- audit gap **public_evidence_invalid**: 4.52 hk_a2b0f3040397 In equation 4.52, tilde u denotes the Richardson-corrected estimate obtained by subtracting the estimated error from tilde u_Delta t.
- audit gap **public_evidence_invalid**: 4.53 hk_c193ac9c7efe After elimination of the leading a\Delta t^m term, the residual error is of order \Delta t^{m+1}.
- semantic gap **semantic_unverified_derivation**: A: (4.51) error estimate \epsilon_u=(\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(2^m-1) (4.48, 4.49, 4.50, 4.51; unknown)
- semantic gap **semantic_unverified_derivation**: B: m=1 special case \epsilon_u=\tilde u_{2\Delta t}-\tilde u_{\Delta t} (4.51; unknown)
- semantic gap **semantic_unverified_derivation**: C: Richardson extrapolation gains one order only while the leading a\Delta t^m term dominates; rounding-error saturation removes the gain (4.52, 4.53; unknown)
- audit reason: The item uses verified equations 4.48-4.53. Option A reproduces 4.51 exactly, B is its m=1 specialization, and C correctly states the 4.53 order-gain condition plus the qualitative rounding-saturation caveat. D is correctly excluded as false. All Lean-required hypotheses (same a and m, m>0 integer, \Delta t\ne0, a\ne0, common physical time t) are stated in the public stem, so no material precondition is missing.

### c37::qb5::base2 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.54, 4.48, 4.49, 4.50
- semantic gap **semantic_unverified_derivation**: Subtracting consecutive pairs of the leading-error evaluations at Δt, 2Δt, 4Δt gives differences whose ratio is 2^m, so m = (1/log 2) log((ũ_{4Δt} − ũ_{2Δt})/(ũ_{2Δt} − ũ_{Δt})). (4.48, 4.49, 4.54; unknown)
- semantic gap **semantic_unverified_derivation**: With m known, a = (ũ_{2Δt} − ũ_{Δt})/((2^m − 1) Δt^m). (4.49, 4.50; unknown)
- audit reason: The item uses verified equations 4.54, 4.48, 4.49 and 4.50; the displayed formulas for m and a match the Lean raw_latex exactly. All Lean-required hypotheses for the used equations (m>0, Δt≠0, a≠0, shared a and m across steps, common physical time, leading-term dominance) are stated in the public stem. The derivation is source-supported and the expressions are kernel-verified, though semantic review is not_started so the derivation itself is not claimed as kernel-verified; this is a gap, not a material defect.

### qb5::base2::trap — fail (counterexample, 4.8) — coverage: full

- used verified equations: 4.54, 4.48, 4.49
- **material/missing_premise**: The public stem states only Δt≠0, but the verified (4.54) requires m>0, a≠0, the leading-error ansatz ε_u=aΔt^m with higher-order terms neglected, and comparison at the same physical time t. The reference answer lists these conditions, but the public stem does not, so a solver reading only the stem cannot determine the full applicability of the formula. → fix: Add to the public stem: 'Assume the leading-error ansatz ε_u=aΔt^m with a≠0, m>0, and solutions compared at the same physical time t; higher-order terms are neglected.'
- **material/missing_premise**: Required Lean hypothesis (gfd04_eq48) not stated in public text for (4.48): The leading discretization error has the single power-law form a Δt^m. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h48) not stated in public text for (4.49): The error ansatz uses the same coefficient a and order m for both time steps. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (h48) not stated in public text for (4.54): The leading error follows the power-law ansatz of (4.48): ε_u(s) = ũ_s − u = a s^m for every step s. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (hm) not stated in public text for (4.54): The truncation order is a positive integer: m > 0. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- **material/missing_premise**: Required Lean hypothesis (ha) not stated in public text for (4.54): The leading-error coefficient is nonzero: a ≠ 0. → fix: State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds.
- suggested fix: Add the missing preconditions to the public stem: 'Assume the leading-error ansatz ε_u=aΔt^m with a≠0, m>0, and solutions compared at the same physical time t; higher-order terms are neglected.'
- audit reason: The item is a trap counterexample correctly identifying that (4.54) is an asymptotic estimate, not an exact identity; the corrected expression matches the verified Lean formula (4.54) and the derivation summary. However, the public stem states only Δt≠0, omitting the material preconditions m>0, a≠0, the leading-error ansatz, and same-time comparison that the verified theorem requires. Under the strict Chapter 4 pilot policy, these missing public preconditions are material.

### qb5::base2::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.54
- semantic gap **semantic_unverified_derivation**: The consecutive differences are a(2^m−1)Δt^m and a 2^m(2^m−1)Δt^m, so their ratio is 2^m. (4.48, 4.49, 4.54; unknown)
- audit reason: The item uses the verified leading-error ansatz (4.48), its two-step consequences (4.49), and the ratio underlying (4.54). The stated ratio 2^m follows directly from the verified expressions, and the public statement explicitly supplies all relevant conditions (same a and m at Δt, 2Δt, 4Δt; m>0 integer; Δt≠0; a≠0; common physical time t). No material precondition is missing and the keyed answer true is correct; the only gap is that the derivation is not semantically reviewed in Lean, which does not make the item defective.

### qb5::base2::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.54, 4.48, 4.49
- audit gap **required_hypothesis_unchecked**: 4.48 hk_5b950a31fc03 The leading discretization error has the single power-law form a \Delta t^m, where a is an unknown coefficient and m may or may not be known.
- audit gap **required_hypothesis_unchecked**: 4.49 hk_5bf441130977 The error ansatz uses the same coefficient a and order m for both time steps, so replacing \Delta t by 2\Delta t yields a(2\Delta t)^m.
- audit gap **required_hypothesis_unchecked**: 4.49 hk_a119de9dfb77 \tilde{u}_{\Delta t} denotes the numerical solution obtained with step \Delta t, and \tilde{u}_{2\Delta t} denotes the numerical solution obtained with step 2\Delta t.
- semantic gap **semantic_unverified_derivation**: Subtracting consecutive leading-error relations gives ũ_{2Δt}−ũ_{Δt}=a(2^m−1)Δt^m and ũ_{4Δt}−ũ_{2Δt}=a2^m(2^m−1)Δt^m; the ratio is 2^m, so m=(1/log 2)log(ratio), which is option A. (4.48, 4.49, 4.54; unknown)
- audit reason: The item's keyed option A is literally the kernel-verified formula 4.54, and the stem states all the Lean-required hypotheses for 4.54 (m>0 positive integer, Δt≠0, a≠0, same a and m at Δt, 2Δt, 4Δt, common physical time t, leading-term dominance). The rationale's subtraction argument matches the verified 4.48/4.49 relations and correctly classifies B (inverted ratio), C (non-consecutive difference), and D (wrong log base). No material missing precondition or overclaim; the only gap is that the derivation itself is not semantically reviewed, which does not fail the item.

### qb5::base2::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.54
- semantic gap **semantic_unverified_derivation**: The ratio (ũ_{4Δt}−ũ_{2Δt})/(ũ_{2Δt}−ũ_{Δt}) equals 2^m (option A). (4.48, 4.49, 4.54; unknown)
- semantic gap **semantic_unverified_derivation**: Solving ũ_{2Δt}−ũ_{Δt} = a(2^m−1)Δt^m gives a = (ũ_{2Δt}−ũ_{Δt})/((2^m−1)Δt^m) (option B). (4.49, 4.50; unknown)
- semantic gap **semantic_unverified_derivation**: The estimate is asymptotic and reliable only when the leading aΔt^m term dominates (option C). (4.48, 4.54; unknown)
- audit reason: The item uses verified equations 4.48, 4.49, 4.50 and 4.54. Option A's ratio 2^m, option B's coefficient formula, and option C's asymptotic-reliability statement all match the kernel-verified expressions and derivation summaries; option D is correctly excluded because the same-physical-time requirement is stated in the stem. All source-unclear hypotheses for the used equations (m>0 positive integer, Δt≠0, a≠0, same a and m at all three steps, same physical time t) are stated verbatim in the public stem, so no material precondition is missing. Semantic review of the Lean derivations is not_started, so kernel_verified_derivation is recorded false, but this is an evidence gap rather than a defect in the item.

### c37::qb6::base1 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.54
- semantic gap **semantic_unverified_derivation**: The ratio of the two successive solution differences is 2^m, so taking logarithms gives m = (1/log 2) log((ũ_{4Δt}−ũ_{2Δt})/(ũ_{2Δt}−ũ_{Δt})). (4.48, 4.49, 4.54; unknown)
- semantic gap **semantic_unverified_derivation**: If a method expected to be second order shows only first-order convergence on a well-behaved problem, a programming or implementation error is very likely to blame. (4.54; unknown)
- audit reason: The item uses the verified leading-error ansatz 4.48, the two-step differences from 4.49, and the verified convergence-order formula 4.54. All expressions match, and the public stem explicitly states the needed conditions m>0, Δt≠0, a≠0, the same a and m at all three steps, and comparison at the same physical time. The qualitative implementation-error diagnosis is appropriately hedged and does not overclaim a kernel-verified derivation.

### qb6::base1::trap — pass_with_gaps (counterexample, 4.8) — coverage: full

- used verified equations: 4.48, 4.54
- semantic gap **semantic_unverified_derivation**: The three-solution formula recovers the truncation order m of the leading discretization error a Δt^m. (4.48, 4.54; unknown)
- semantic gap **semantic_unverified_derivation**: On a well-behaved problem where a second-order method yields only first-order convergence, the likely cause is a programming or implementation error rather than modeling error. (4.54; unknown)
- audit reason: The item is an intentionally false trap statement whose corrected answer relies on the verified leading-error ansatz 4.48 and the verified three-solution order formula 4.54. Both displayed expressions match the Lean records, and the public stem states the needed conditions m>0, Δt≠0, a≠0, shared a and m, and common physical time t. The reference answer correctly rejects the modeling-error explanation and identifies implementation error as the likely cause on a well-behaved problem. No material defect was found.

### qb6::base1::tf — pass_with_gaps (trueFalse, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.54
- semantic gap **semantic_unverified_derivation**: The differences are a(2^m-1)Δt^m and a 2^m(2^m-1)Δt^m, whose ratio is 2^m; taking log and dividing by log 2 gives m, so the estimate can be compared with the known expected order to detect implementation errors. (4.48, 4.49, 4.54; unknown)
- audit reason: The item's statement reproduces the kernel-verified convergence-order estimate 4.54 exactly and its rationale uses the verified leading-error ansatz 4.48 and two-step differences 4.49. All Lean-required side conditions for 4.54 (m>0 positive integer, Δt≠0, a≠0, same a and m at all three steps, common physical time t) are stated verbatim in the public statement. The derivation is source-supported and the formula is kernel-verified, though semantic review is not_started so the derivation itself is not claimed as kernel-proved; the item's wording ('can be estimated', 'can be used to verify') is appropriately hedged and does not overclaim.

### qb6::base1::sc — pass_with_gaps (singleChoice, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.54
- semantic gap **semantic_unverified_derivation**: The ratio of successive differences is 2^m, so m = log(ratio)/log 2 (option A); option B gives -m, option C gives log(2^m+1)/log 2, option D subtracts an unjustified 1. (4.48, 4.49, 4.54; unknown)
- audit reason: The item uses verified equations 4.48, 4.49 and 4.54. Option A is literally the kernel-verified formula 4.54, and the stem publicly states every Lean-required condition (m>0 positive integer, Δt≠0, a≠0, same a and m at all three steps, common physical time t, leading-term dominance). The rationale's classification of distractors B (gives -m), C (ratio 2^m+1) and D (unjustified -1) is algebraically correct. The only gap is that the derivation is not semantically reviewed (semantic_status not_started), which is a harness-tracked gap, not a defect in the item.

### qb6::base1::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.54, 4.48
- audit gap **required_hypothesis_unchecked**: 4.48 hk_5b950a31fc03 The leading discretization error has the single power-law form a \Delta t^m, where a is an unknown coefficient and m may or may not be known.
- semantic gap **semantic_unverified_derivation**: The three-step difference ratio yields the order estimate m = (1/log 2) log((ũ_{4Δt}−ũ_{2Δt})/(ũ_{2Δt}−ũ_{Δt})). (4.54, 4.48; unknown)
- audit reason: The item uses the verified convergence-order estimate (4.54) and the leading-error ansatz (4.48), and the stem reproduces both expressions exactly. All Lean-required hypotheses for (4.54) — m>0, Δt≠0, a≠0, shared a and m across the three steps, and comparison at the same physical time — are stated in the public stem. The keyed options A, C, and D are qualitative statements about using the estimate as a convergence/implementation check and are consistent with the verified formula and rationale; B is correctly rejected. No material defect was found.

### c37::qb6::base2 — pass_with_gaps (qa, 4.8) — coverage: full

- used verified equations: 4.48, 4.49, 4.50, 4.51
- semantic gap **semantic_unverified_derivation**: With an error estimate available, the time step can be chosen so that discretization errors stay below a prescribed level. (4.48, 4.50, 4.51; unknown)
- semantic gap **semantic_unverified_derivation**: Adaptive time stepping decreases the time step when the error estimate is excessive and increases it when the estimate indicates an unnecessarily short step. (4.48, 4.51; unknown)
- semantic gap **semantic_unverified_derivation**: The additional work of tracking the error estimate (doubling or halving the time step and recomputing) can exceed the gain over a fixed time step, and multi-step methods are not easily generalized to adaptive time steps. (4.49, 4.50, 4.51; unknown)
- audit reason: The item is a qualitative question about using an error estimate to control the time step and the trade-offs of adaptive versus fixed time stepping. It relies on the verified error-estimate equations 4.48–4.51, and its claims are consistent with those records: an error estimate is available from two time-step solutions, and adaptive stepping adjusts the step based on that estimate. The item does not display or assert any specific formula that conflicts with Lean, and its qualitative cost caveats are supported by the source discussion. The Lean-required side conditions (m>0, Δt≠0, a≠0, common evaluation time) are not stated publicly, but the item makes no quantitative claim that depends on them, so they are not material here.

### qb6::base2::mc — pass_with_gaps (multiChoice, 4.8) — coverage: full

- used verified equations: 4.46, 4.48, 4.49, 4.50, 4.51, 4.52, 4.53, 4.54
- semantic gap **semantic_unverified_derivation**: The time step can be chosen so as to keep discretization errors below a prescribed level. (4.48, 4.51; unknown)
- semantic gap **semantic_unverified_derivation**: If the time step is prescribed a priori, the error estimate allows verification that the solution remains within error bounds. (4.51; unknown)
- semantic gap **semantic_unverified_derivation**: Adaptive time stepping decreases the step when the error estimate becomes excessive and increases it when the estimate indicates an unnecessarily short step. (4.48, 4.51; unknown)
- audit reason: The item is a qualitative multiple-choice question about using the verified discretization-error estimate (4.46, 4.48–4.54). No option states a conflicting formula, and the keyed options A, B, and C are consistent with the verified error estimate and its monotone dependence on Δt; D is correctly rejected because no cost bound is established. The Lean records are not semantically reviewed, so the adaptive-stepping and cost claims are source-supported rather than kernel-proved, but the item does not overclaim a formal derivation. No material missing precondition affects the qualitative key.

## Per-item overview

| questionId | kind | section | status | coverage | used verified | defects |
|---|---|---|---|---|---|---|
| c30::qb1::base | qa | 4.1 | pass_with_gaps | full | 4.1 | — |
| c30::qb1::trap | counterexample | 4.1 | pass_with_gaps | full | 4.1 | — |
| c30::qb1::tf | trueFalse | 4.1 | pass | full | 4.1 | — |
| c30::qb1::sc | singleChoice | 4.1 | pass | full | 4.1 | — |
| c30::qb1::mc | multiChoice | 4.1 | pass | full | 4.1 | — |
| c30::qb2::base1 | qa | 4.1 | pass_with_gaps | full | 4.1, 4.2 | — |
| qb2::base1::trap | counterexample | 4.1 | pass_with_gaps | full | 4.2, 4.1 | — |
| qb2::base1::tf | trueFalse | 4.1 | pass_with_gaps | full | 4.2 | — |
| qb2::base1::sc | singleChoice | 4.1 | pass_with_gaps | full | 4.2, 4.1 | — |
| qb2::base1::mc | multiChoice | 4.1 | pass_with_gaps | full | 4.1, 4.2 | — |
| c30::qb2::base2 | qa | 4.1 | pass_with_gaps | full | 4.1, 4.2, 4.3, 4.4 | — |
| qb2::base2::trap | counterexample | 4.1 | fail | full | 4.1, 4.2, 4.3, 4.4 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb2::base2::tf | trueFalse | 4.1 | pass_with_gaps | full | 4.4, 4.2, 4.1 | — |
| qb2::base2::sc | singleChoice | 4.1 | fail | full | 4.4, 4.2, 4.1 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb2::base2::mc | multiChoice | 4.1 | fail | full | 4.4, 4.2, 4.1 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| c30::qb3::base1 | qa | 4.1 | pass_with_gaps | full | 005, 4.1, 4.2, 4.3, 4.4 | — |
| qb3::base1::trap | counterexample | 4.1 | pass_with_gaps | full | 4.4, 005 | — |
| qb3::base1::tf | trueFalse | 4.1 | pass_with_gaps | full | 4.4, 005 | — |
| qb3::base1::sc | singleChoice | 4.1 | pass_with_gaps | full | 4.4, 005 | — |
| qb3::base1::mc | multiChoice | 4.1 | pass_with_gaps | full | 4.4, 4.1, 4.2 | — |
| c30::qb3::base2 | qa | 4.1 | pass_with_gaps | full | 4.5, 4.6 | — |
| qb3::base2::trap | counterexample | 4.1 | pass_with_gaps | full | 4.5, 4.6 | — |
| qb3::base2::tf | trueFalse | 4.1 | pass_with_gaps | full | 4.4, 4.5, 4.6 | — |
| qb3::base2::sc | singleChoice | 4.1 | fail | full | 4.5 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb3::base2::mc | multiChoice | 4.1 | pass_with_gaps | full | 4.5, 4.6 | — |
| c30::qb4::base | qa | 4.1 | pass_with_gaps | full | 4.5, 4.6, 4.2, 4.1 | — |
| c30::qb4::trap | counterexample | 4.1 | pass_with_gaps | full | 4.5 | — |
| c30::qb4::tf | trueFalse | 4.1 | fail | full | 4.6, 4.2, 4.1 | missing_premise |
| c30::qb4::sc | singleChoice | 4.1 | pass_with_gaps | full | 4.5, 4.2, 4.1 | — |
| c30::qb4::mc | multiChoice | 4.1 | pass_with_gaps | full | 4.5, 4.6 | — |
| c31::qb1::base | qa | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb1::trap | counterexample | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb1::tf | trueFalse | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb1::sc | singleChoice | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb1::mc | multiChoice | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| c31::qb2::base1 | qa | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| qb2::base1::trap | counterexample | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8, 4.10 | — |
| qb2::base1::tf | trueFalse | 4.2 | pass_with_gaps | full | 4.7a, 4.7b, 4.7c, 4.8 | — |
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
| c31::qb3::mc | multiChoice | 4.2 | pass_with_gaps | full | 4.8, 4.9, 4.7a, 4.7b, 4.7c | — |
| c31::qb4::base | qa | 4.2 | pass_with_gaps | full | 4.10 | — |
| c31::qb4::trap | counterexample | 4.2 | pass_with_gaps | full | 4.10 | — |
| c31::qb4::tf | trueFalse | 4.2 | pass | full | 4.10 | — |
| c31::qb4::sc | singleChoice | 4.2 | pass_with_gaps | full | 4.10 | — |
| c31::qb4::mc | multiChoice | 4.2 | pass_with_gaps | full | 4.10 | — |
| c32::qb1::base | qa | 4.3 | pass_with_gaps | full | 4.11, 4.12, 4.13, 4.14, 4.15 | — |
| c32::qb1::trap | counterexample | 4.3 | pass_with_gaps | full | 4.11, 4.12 | — |
| c32::qb1::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.11, 4.12, 4.13, 4.14, 4.15 | — |
| c32::qb1::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.11, 4.12, 4.13 | — |
| c32::qb1::mc | multiChoice | 4.3 | pass_with_gaps | full | 4.11, 4.12, 4.13 | — |
| c32::qb2::base | qa | 4.3 | pass_with_gaps | full | 018, 4.13, 4.14, 4.15 | — |
| c32::qb2::trap | counterexample | 4.3 | pass_with_gaps | full | 018, 4.13, 4.14, 4.15 | — |
| c32::qb2::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.13, 4.14, 4.15 | — |
| c32::qb2::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.9, 4.13, 4.14, 4.15 | — |
| c32::qb2::mc | multiChoice | 4.3 | fail | full | 4.9, 4.13, 4.14, 4.15 | missing_premise, missing_premise, missing_premise, missing_premise |
| c32::qb3::base1 | qa | 4.3 | pass_with_gaps | full | 4.15, 4.16, 4.17 | — |
| qb3::base1::trap | counterexample | 4.3 | pass_with_gaps | full | 4.15, 4.16, 4.18 | — |
| qb3::base1::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.15, 4.16, 4.18 | — |
| qb3::base1::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.16 | — |
| qb3::base1::mc | multiChoice | 4.3 | pass_with_gaps | full | 4.15, 4.16, 4.17, 4.18 | — |
| c32::qb3::base2 | qa | 4.3 | fail | full | 4.11, 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb3::base2::trap | counterexample | 4.3 | pass_with_gaps | full | 4.13, 4.16 | — |
| qb3::base2::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.11, 4.12, 4.13, 4.15, 4.16, 4.17, 4.18 | — |
| qb3::base2::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.11, 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19 | — |
| qb3::base2::mc | multiChoice | 4.3 | pass_with_gaps | full | 4.11, 4.12, 4.13, 4.15, 4.16, 4.17, 4.18 | — |
| c32::qb4::base1 | qa | 4.3 | fail | full | 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19 | missing_premise, missing_premise |
| qb4::base1::trap | counterexample | 4.3 | pass_with_gaps | full | 4.13, 4.16, 4.19 | — |
| qb4::base1::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19 | — |
| qb4::base1::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19 | — |
| qb4::base1::mc | multiChoice | 4.3 | pass_with_gaps | full | 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19 | — |
| c32::qb4::base2 | qa | 4.3 | pass_with_gaps | full | 4.19, 4.20, 4.16, 4.13 | — |
| qb4::base2::trap | counterexample | 4.3 | pass_with_gaps | full | 4.13, 4.16, 4.19, 4.20 | — |
| qb4::base2::tf | trueFalse | 4.3 | pass_with_gaps | full | 4.19, 4.20, 4.16 | — |
| qb4::base2::sc | singleChoice | 4.3 | pass_with_gaps | full | 4.16, 4.19, 4.20 | — |
| qb4::base2::mc | multiChoice | 4.3 | pass_with_gaps | full | 4.19, 4.20, 4.16, 4.18, 4.13 | — |
| c33::qb1::base1 | qa | 4.4 | pass_with_gaps | partial | 4.21c, 4.21d | unverified_math |
| qb1::base1::trap | counterexample | 4.4 | pass | full | 4.21c, 4.21d | — |
| qb1::base1::tf | trueFalse | 4.4 | pass | full | 4.21c | — |
| qb1::base1::sc | singleChoice | 4.4 | pass | full | 4.21c | — |
| qb1::base1::mc | multiChoice | 4.4 | pass_with_gaps | partial | 4.21c, 4.21d | — |
| c33::qb1::base2 | qa | 4.4 | pass_with_gaps | partial | 4.21e, 4.21c, 4.21d | — |
| qb1::base2::trap | counterexample | 4.4 | pass_with_gaps | partial | 4.21e, 4.21c | — |
| qb1::base2::tf | trueFalse | 4.4 | pass_with_gaps | partial | 4.21e, 4.21c, 4.21d | — |
| qb1::base2::sc | singleChoice | 4.4 | pass | full | 4.21e | — |
| qb1::base2::mc | multiChoice | 4.4 | pass_with_gaps | partial | 4.21e, 4.21c, 4.21d | — |
| c33::qb2::base1 | qa | 4.4 | pass_with_gaps | full | 4.22a, 4.21c, 4.21d, 032 | — |
| qb2::base1::trap | counterexample | 4.4 | fail | full | 4.22a, 4.21c, 4.21d | missing_premise, missing_premise |
| qb2::base1::tf | trueFalse | 4.4 | pass_with_gaps | full | 4.21c, 4.21d, 4.22a | — |
| qb2::base1::sc | singleChoice | 4.4 | pass_with_gaps | full | 4.22a, 032, 4.21c, 4.21d | — |
| qb2::base1::mc | multiChoice | 4.4 | pass_with_gaps | full | 4.22a, 4.21c, 4.21d, 032 | — |
| c33::qb2::base2 | qa | 4.4 | pass_with_gaps | full | 4.22b, 4.22c, 4.21c, 4.21d, 4.21e | — |
| qb2::base2::trap | counterexample | 4.4 | pass | full | 4.22c | — |
| qb2::base2::tf | trueFalse | 4.4 | pass_with_gaps | full | 4.22c, 4.21e, 4.21d | — |
| qb2::base2::sc | singleChoice | 4.4 | pass_with_gaps | full | 4.22c, 4.21e, 4.21d | — |
| qb2::base2::mc | multiChoice | 4.4 | pass | full | 4.22b, 4.22c, 4.21c, 4.21e | — |
| c34::qb1::base | qa | 4.5 | pass_with_gaps | partial | 038, 4.23, 4.24 | — |
| c34::qb1::trap | counterexample | 4.5 | fail | partial | 038, 4.23, 4.24 | other |
| c34::qb1::tf | trueFalse | 4.5 | pass_with_gaps | partial | 038, 4.23, 4.24 | — |
| c34::qb1::sc | singleChoice | 4.5 | pass_with_gaps | partial | 038 | — |
| c34::qb1::mc | multiChoice | 4.5 | pass_with_gaps | partial | 038, 4.23, 4.24 | — |
| c34::qb2::base1 | qa | 4.5 | pass | full | 4.25, 038 | — |
| qb2::base1::trap | counterexample | 4.5 | pass_with_gaps | full | 4.25, 038 | — |
| qb2::base1::tf | trueFalse | 4.5 | pass | full | 4.25 | — |
| qb2::base1::sc | singleChoice | 4.5 | pass_with_gaps | full | 4.25, 038 | — |
| qb2::base1::mc | multiChoice | 4.5 | pass_with_gaps | full | 4.25, 038 | — |
| c34::qb2::base2 | qa | 4.5 | pass_with_gaps | full | 4.25 | — |
| qb2::base2::trap | counterexample | 4.5 | pass_with_gaps | full | 4.25 | — |
| qb2::base2::tf | trueFalse | 4.5 | pass | full | 4.25 | — |
| qb2::base2::sc | singleChoice | 4.5 | pass_with_gaps | full | 4.25 | — |
| qb2::base2::mc | multiChoice | 4.5 | pass_with_gaps | full | 4.25 | — |
| c34::qb2::base3 | qa | 4.5 | pass_with_gaps | full | 4.24, 4.25, 4.26 | — |
| qb2::base3::trap | counterexample | 4.5 | pass_with_gaps | full | 4.24, 4.25, 4.26 | — |
| qb2::base3::tf | trueFalse | 4.5 | pass_with_gaps | full | 4.24, 4.25, 4.26 | — |
| qb2::base3::sc | singleChoice | 4.5 | pass_with_gaps | full | 4.24, 4.25, 4.26 | — |
| qb2::base3::mc | multiChoice | 4.5 | pass_with_gaps | full | 4.24, 4.25, 4.26 | — |
| c34::qb2::base4 | qa | 4.5 | pass_with_gaps | full | 4.27, 4.24 | — |
| qb2::base4::trap | counterexample | 4.5 | pass_with_gaps | full | 4.27, 4.24 | — |
| qb2::base4::tf | trueFalse | 4.5 | pass_with_gaps | full | 4.27 | — |
| qb2::base4::sc | singleChoice | 4.5 | fail | full | 4.27, 4.24 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb2::base4::mc | multiChoice | 4.5 | pass_with_gaps | full | 4.27, 4.24 | — |
| c35::qb1::base | qa | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e, 4.7c | — |
| c35::qb1::trap | counterexample | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e, 4.7c | — |
| c35::qb1::tf | trueFalse | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | — |
| c35::qb1::sc | singleChoice | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | — |
| c35::qb1::mc | multiChoice | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e, 4.7c | — |
| c35::qb2::base1 | qa | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | — |
| qb2::base1::trap | counterexample | 4.6 | pass_with_gaps | partial | 4.21c, 4.21d, 4.21e | — |
| qb2::base1::tf | trueFalse | 4.6 | pass_with_gaps | not_applicable | 4.21c, 4.21d, 4.21e | — |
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
| qb4::base1::trap | counterexample | 4.6 | pass_with_gaps | full | 4.28 | — |
| qb4::base1::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.28, 4.29 | — |
| qb4::base1::sc | singleChoice | 4.6 | pass_with_gaps | full | 4.28 | — |
| qb4::base1::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.28, 4.29 | — |
| c35::qb4::base2 | qa | 4.6 | pass_with_gaps | full | 4.30, 4.31, 4.28 | — |
| qb4::base2::trap | counterexample | 4.6 | pass_with_gaps | full | 4.30, 4.31 | — |
| qb4::base2::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.31 | — |
| qb4::base2::sc | singleChoice | 4.6 | pass_with_gaps | full | 4.30, 4.31 | — |
| qb4::base2::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.30, 4.31 | — |
| c35::qb5::base1 | qa | 4.6 | pass_with_gaps | full | 4.28, 4.31 | — |
| qb5::base1::trap | counterexample | 4.6 | pass_with_gaps | full | 4.28, 4.30, 4.31 | — |
| qb5::base1::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.28, 4.31 | — |
| qb5::base1::sc | singleChoice | 4.6 | pass_with_gaps | full | 4.28, 4.31 | — |
| qb5::base1::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.28, 4.31 | — |
| c35::qb5::base2 | qa | 4.6 | pass_with_gaps | full | 4.30, 4.31 | — |
| qb5::base2::trap | counterexample | 4.6 | pass_with_gaps | full | 4.30, 4.31 | — |
| qb5::base2::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.30, 4.31 | — |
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
| qb8::base1::trap | counterexample | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base1::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base1::sc | singleChoice | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base1::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.36 | — |
| c35::qb8::base2 | qa | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base2::trap | counterexample | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base2::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base2::sc | singleChoice | 4.6 | pass | full | 4.36 | — |
| qb8::base2::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.36 | — |
| c35::qb8::base3 | qa | 4.6 | pass_with_gaps | full | 4.37 | — |
| qb8::base3::trap | counterexample | 4.6 | fail | full | 4.37 | missing_premise, missing_premise |
| qb8::base3::tf | trueFalse | 4.6 | pass_with_gaps | full | 4.37 | — |
| qb8::base3::sc | singleChoice | 4.6 | pass_with_gaps | full | 4.37 | — |
| qb8::base3::mc | multiChoice | 4.6 | pass_with_gaps | full | 4.37 | — |
| c35::qb8::base4 | qa | 4.6 | pass | not_applicable | — | — |
| qb8::base4::trap | counterexample | 4.6 | pass_with_gaps | full | 4.36 | — |
| qb8::base4::tf | trueFalse | 4.6 | pass | not_applicable | — | — |
| qb8::base4::sc | singleChoice | 4.6 | pass | not_applicable | — | — |
| qb8::base4::mc | multiChoice | 4.6 | pass | not_applicable | — | — |
| c36::qb1::base1 | qa | 4.7 | fail | full | 4.38, 4.39, 4.40 | missing_premise, missing_premise, missing_premise |
| qb1::base1::trap | counterexample | 4.7 | pass_with_gaps | full | 4.38, 4.39, 4.40 | — |
| qb1::base1::tf | trueFalse | 4.7 | pass | full | 4.38 | — |
| qb1::base1::sc | singleChoice | 4.7 | pass_with_gaps | full | 4.38 | — |
| qb1::base1::mc | multiChoice | 4.7 | pass_with_gaps | full | 4.38, 4.40 | — |
| c36::qb1::base2 | qa | 4.7 | pass_with_gaps | full | 4.39, 4.40 | — |
| qb1::base2::trap | counterexample | 4.7 | fail | full | 4.39, 4.40 | missing_premise, missing_premise, missing_premise |
| qb1::base2::tf | trueFalse | 4.7 | pass_with_gaps | full | 4.39 | — |
| qb1::base2::sc | singleChoice | 4.7 | pass_with_gaps | full | 4.39, 4.40 | — |
| qb1::base2::mc | multiChoice | 4.7 | pass_with_gaps | full | 4.39, 4.40 | — |
| c36::qb2::base1 | qa | 4.7 | pass_with_gaps | full | 4.39, 4.41, 4.42, 4.43 | — |
| qb2::base1::trap | counterexample | 4.7 | pass_with_gaps | full | 4.42, 4.43 | — |
| qb2::base1::tf | trueFalse | 4.7 | pass_with_gaps | full | 4.42, 4.43 | — |
| qb2::base1::sc | singleChoice | 4.7 | pass_with_gaps | full | 4.42, 4.43 | — |
| qb2::base1::mc | multiChoice | 4.7 | pass_with_gaps | full | 4.42, 4.43 | — |
| c36::qb2::base2 | qa | 4.7 | pass_with_gaps | full | 4.39, 4.44 | — |
| qb2::base2::trap | counterexample | 4.7 | fail | full | 4.44 | missing_premise, missing_premise, missing_premise, missing_premise |
| qb2::base2::tf | trueFalse | 4.7 | fail | full | 4.44 | missing_premise, missing_premise |
| qb2::base2::sc | singleChoice | 4.7 | pass_with_gaps | full | 4.39, 4.44 | — |
| qb2::base2::mc | multiChoice | 4.7 | pass_with_gaps | full | 4.44, 4.39, 4.42 | — |
| c36::qb3::base1 | qa | 4.7 | pass | not_applicable | — | — |
| qb3::base1::trap | counterexample | 4.7 | pass | not_applicable | — | — |
| qb3::base1::tf | trueFalse | 4.7 | pass | not_applicable | — | — |
| qb3::base1::sc | singleChoice | 4.7 | pass | not_applicable | — | — |
| qb3::base1::mc | multiChoice | 4.7 | pass | not_applicable | — | — |
| c36::qb3::base2 | qa | 4.7 | pass_with_gaps | full | 4.45, 4.38 | — |
| qb3::base2::trap | counterexample | 4.7 | pass_with_gaps | full | 4.45, 4.38 | — |
| qb3::base2::tf | trueFalse | 4.7 | pass_with_gaps | full | 4.45 | — |
| qb3::base2::sc | singleChoice | 4.7 | pass_with_gaps | full | 4.45, 4.38 | — |
| qb3::base2::mc | multiChoice | 4.7 | pass_with_gaps | full | 4.45 | — |
| c37::qb1::base | qa | 4.8 | pass_with_gaps | full | 4.46 | — |
| c37::qb1::trap | counterexample | 4.8 | pass_with_gaps | full | 4.46 | — |
| c37::qb1::tf | trueFalse | 4.8 | pass | full | 4.46 | — |
| c37::qb1::sc | singleChoice | 4.8 | pass | not_applicable | — | — |
| c37::qb1::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.46 | — |
| c37::qb2::base1 | qa | 4.8 | pass | not_applicable | — | — |
| qb2::base1::trap | counterexample | 4.8 | pass | not_applicable | — | — |
| qb2::base1::tf | trueFalse | 4.8 | pass | not_applicable | — | — |
| qb2::base1::sc | singleChoice | 4.8 | pass | not_applicable | — | — |
| qb2::base1::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.46 | — |
| c37::qb2::base2 | qa | 4.8 | pass_with_gaps | full | 4.46 | — |
| qb2::base2::trap | counterexample | 4.8 | pass | full | 4.46 | — |
| qb2::base2::tf | trueFalse | 4.8 | pass | full | 4.46 | — |
| qb2::base2::sc | singleChoice | 4.8 | pass | full | 4.46 | — |
| qb2::base2::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.46 | — |
| c37::qb3::base | qa | 4.8 | fail | partial | 066, 4.46, 4.47 | cited_equation_unknown |
| c37::qb3::trap | counterexample | 4.8 | pass_with_gaps | full | 4.46, 4.47, 066 | — |
| c37::qb3::tf | trueFalse | 4.8 | fail | partial | 4.47 | cited_equation_unknown |
| c37::qb3::sc | singleChoice | 4.8 | fail | partial | 4.47 | cited_equation_unknown |
| c37::qb3::mc | multiChoice | 4.8 | fail | partial | 4.47, 4.46 | cited_equation_unknown |
| c37::qb4::base | qa | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| c37::qb4::trap | counterexample | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| c37::qb4::tf | trueFalse | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51 | — |
| c37::qb4::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52 | — |
| c37::qb4::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| c37::qb5::base1 | qa | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| qb5::base1::trap | counterexample | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| qb5::base1::tf | trueFalse | 4.8 | pass_with_gaps | full | 4.51, 4.48, 4.49 | — |
| qb5::base1::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.51, 4.48, 4.49 | — |
| qb5::base1::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51, 4.52, 4.53 | — |
| c37::qb5::base2 | qa | 4.8 | pass_with_gaps | full | 4.54, 4.48, 4.49, 4.50 | — |
| qb5::base2::trap | counterexample | 4.8 | fail | full | 4.54, 4.48, 4.49 | missing_premise, missing_premise, missing_premise, missing_premise, missing_premise, missing_premise |
| qb5::base2::tf | trueFalse | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.54 | — |
| qb5::base2::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.54, 4.48, 4.49 | — |
| qb5::base2::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.54 | — |
| c37::qb6::base1 | qa | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.54 | — |
| qb6::base1::trap | counterexample | 4.8 | pass_with_gaps | full | 4.48, 4.54 | — |
| qb6::base1::tf | trueFalse | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.54 | — |
| qb6::base1::sc | singleChoice | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.54 | — |
| qb6::base1::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.54, 4.48 | — |
| c37::qb6::base2 | qa | 4.8 | pass_with_gaps | full | 4.48, 4.49, 4.50, 4.51 | — |
| qb6::base2::trap | counterexample | 4.8 | pass | not_applicable | — | — |
| qb6::base2::tf | trueFalse | 4.8 | pass | not_applicable | — | — |
| qb6::base2::sc | singleChoice | 4.8 | pass | not_applicable | — | — |
| qb6::base2::mc | multiChoice | 4.8 | pass_with_gaps | full | 4.46, 4.48, 4.49, 4.50, 4.51, 4.52, 4.53, 4.54 | — |

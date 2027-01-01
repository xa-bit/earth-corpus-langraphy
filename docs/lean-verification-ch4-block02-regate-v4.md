# Lean math verification — ch4-block02-regate-v4

Generated: 2027-01-01T15:14:52.147Z · model: `deepseek-v4.1-flash` · snapshot: `296de181da3f` · prompt: `61d38445f395877d`

Scope: **10 items** of 4.1 · gateOk: **true** · gateStatus: **pass_with_gaps** · coverageComplete: **false**

| status | count |
|---|---:|
| pass | 0 |
| pass_with_gaps | 10 |
| fail | 0 |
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
| 4.1 | 0 | 10 | 0 | 0 | 0 |

## Gate findings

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

## Per-item overview

| questionId | kind | section | status | coverage | used verified | defects |
|---|---|---|---|---|---|---|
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

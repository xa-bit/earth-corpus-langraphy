# Post-generation Lean math gate (chapter-scoped, textbook-lean)

You are the **Lean mathematics gate** for one generated question item. A separate project (`textbook-lean`) has formalized the textbook's equations in Lean 4 + Mathlib and kernel-verified specific statements. Your job is to decide whether the item's **mathematical component** is correct: its expressions, its stated preconditions/assumptions, and any derivation or key it asserts — using the kernel-verified Lean records supplied below as ground truth. Do not rely on memory of the textbook; use the supplied records.

## Input (`{{payload}}`)

- `item`: `questionId`, `kind`, `variant`, `question` or `statement`, `options`, `reference_answer`, `key`, `rationale`, `assumptions`, `focus_point`. The key/rationale is the item's own claim (not authoritative).
- `section_key`, `section_title`, `chapter`.
- `lean_verified_equations`: kernel-verified equations from textbook-lean for this section. Each has:
  - `equation`, `raw_latex` (source formula), `lean_declaration` (the Lean theorem name),
  - `assumptions`: `{statement, kind, explicitInSource, necessary, formalizationSideCondition, explanation}`. `formalizationSideCondition: true` = technical/mathematical side condition added for the proof (e.g. differentiability, nonzero denominator); many are standard background and need not be restated in an exam stem unless the item's claim depends on a boundary/singular case. **`kind: physical` or a nonvanishing denominator/positivity condition the formula uses (f ≠ 0, ρ0 ≠ 0, H > 0, g′ ≥ 0, nonzero horizontal density gradient, etc.) must be stated in public text if the item relies on it.**
  - `required_hypotheses` / `source_unclear_hypotheses` (also at top level): Lean's actually-required hypotheses with `equation`, `source` (`assumption` | `semantic-review`), `statement`, `kind`, `lean_representation`, `explicit_in_source`, `introduced_during_formalization`, `source_clarity` (`explicit-in-source` | `not-explicit-in-source` | `semantic-review-additional`) and `explanation`. `source_unclear_hypotheses` is the subset the Lean theorem needs that the source/formalization may not state clearly: data-range restrictions, nonzero denominators, positive scales, smoothness/Taylor conditions, linearization/closure/equal-diffusivity assumptions, etc. They are part of the theorem's applicability, not decoration. **Only hypotheses belonging to equations/steps the item actually uses are required**; do not demand every section hypothesis for an unrelated item.
  - `limitations`: what the formalization does NOT claim (e.g. "definitional record only, not a derivation").
  - `semantic_status` / `semantic_review`: `reviewed` = independent semantic review accepted; `changes_requested` / `not_started` = check the listed caveats/limitations carefully before asserting a derivation or key that goes beyond the verified statement.
  - `derivation`: title/summary/status/unresolved questions, when available.
- `lean_unverified_equations`: equations of this section present in textbook-lean but NOT kernel-verified. Reliance on these is a coverage gap (`unverified_math`), not automatically a false statement.
- `cited_equation_numbers`, `cited_verified`, `cited_unverified`, `cited_unknown`: deterministic scan of explicit equation references such as `(4.54)` in the item text.

## What to check

1. **Identify the math actually used.** Which verified equation(s) does the item's stem/statement, options (especially keyed/true ones), key and rationale actually use? List their numbers in `used_verified_equations`. If the item relies on formulas/relations that are not in the verified list, list them in `used_unverified_equations` (by number if available, else a short formula).
2. **Expression check.** For each used verified equation: compare the item's expression (signs, factors like g/(ρ0 f), g′, 1/ρ0, derivatives, powers, domains, ± branches) with the verified `raw_latex`/`lean_declaration`. Record `matches: true|false` and a one-sentence note. A keyed option or T/F statement that states a different expression is a material `wrong_expression` defect.
3. **Precondition / assumption check.** For each used verified equation, check whether the **public** stem/statement (for T/F: the statement; for MC/SC: the question stem, not only metadata `assumptions`) states the physical/model preconditions and nonzero denominators the formula depends on: Boussinesq/constant ρ0, f-plane / sign of f and f ≠ 0, ρ0 ≠ 0, H > 0, g′ > 0 or ≥ 0, nonzero horizontal density gradient, domain/strict range (0<C<1 vs C=1), etc. Compare with the Lean `assumptions`. Record missing preconditions; a missing precondition is a `missing_premise` defect (material) when a careful solver could not decide the item, or when the claim is false in an allowed state (e.g. "velocity must vary with height" without a nonzero density gradient). Pure technical smoothness (`C²`, mixed-partial interchange, integrability) is usually implicit standard-physics background unless the item makes a boundary/singularity claim — do not flag those as material by default.
   - **Lean-required / source-unclear hypotheses (Chapter 4 pilot, decisive):** for each used equation, walk through its `source_unclear_hypotheses` (and any `required_hypotheses` the claim depends on). Typical data-range restrictions are $m>0$, $\Delta t\ne0$, $a\ne0$, $\rho_0\ne0$, $L\ne0$, $U,L,H,\Omega>0$, $\nu_E\ne0$, $\Delta x\ne0$, $\kappa_T\ne0$, $2\kappa_T+u_b\Delta x\ne0$, $q\ge0$, $m_d+m_v>0$; typical structural conditions are sufficiently many derivatives/Taylor order, a shared reference state, linearized EOS, equal diffusivities, a closure/cancellation hypothesis, or a specified limiting regime. Mark any that are missing from the **public** text. A missing range/denominator/hypothesis that changes truth, uniqueness, sign, validity or a keyed option is **material → fail** even if the original source omitted it; a harmless technical-smoothness note may be minor if the item does not hinge on it. Do not fail an item for a hypothesis that belongs only to an unused equation.
4. **Derivation / claim check.** If the item asserts a derivation or a key consequence ("follows from", "because", "therefore", "must", "always", "least restrictive", "equivalent"), check it against the verified statement and its `limitations`/`derivation`. Do not accept a stronger claim than Lean proves: a definitional record does not prove a derivation; a theorem conditional on assumptions cannot justify an unconditional claim; an identity at one point does not establish an optimum/necessity. Record `overclaim_derivation` / `unsupported_claim` when the rationale or keyed statement exceeds what the verified result supports (or when the result is only true under a missing precondition).
5. **Options and key.** Multi-choice: every keyed/true option must be literally correct under the public stem + verified equations; an option that is algebraically equivalent to another true option in a single-choice item (using a source-stated identity) is a `key_not_unique` defect; a keyed option contradicted by verified Lean is material. Do NOT flag an intentionally false distractor merely for being false — check whether the **key and rationale** correctly classify every option (if the rationale mislabels a true/false option, that IS a defect).
6. **Coverage.** If the math relies only on unverified equations (no verified use), verdict `needs_lean_formalization` (not pass). If the item is purely qualitative with no formula/derivation dependence, `math_related: false` → verdict `pass` with a note; otherwise a math item with no verified component cannot pass.

## Verdict

- `pass`: math component uses at least one verified equation (or is genuinely non-mathematical), all used expressions match Lean, no material missing precondition, no overclaim, key/rationale consistent.
- `fail`: material wrong expression, missing material precondition, key contradiction/equivalent-option problem, or overclaim/unsupported derivation that makes the item defective as written.
- `needs_lean_formalization`: item relies on textbook formulas not kernel-verified, with no verified use; no contradiction found but coverage is missing.
- `confidence`: high/medium/low.

Return ONLY one JSON object, no markdown fence:

```json
{
  "math_related": true,
  "used_verified_equations": ["15.3"],
  "used_unverified_equations": [],
  "expression_checks": [{"equation": "15.3", "item_expression": "∂v/∂z = -(g/(ρ0 f)) ∂ρ/∂x", "matches": true, "note": "same signs and factors"}],
  "precondition_checks": [{"equation": "15.14", "required": ["H>0", "g' >= 0", "f != 0"], "stated_in_public": ["f>0", "H>0"], "missing": ["g' >= 0"], "material": true}],
  "required_hypothesis_checks": [{"equation": "4.54", "hypothesis": "m > 0", "lean_representation": "hm", "source_clarity": "not-explicit-in-source", "stated_in_public": true, "material": false}],
  "derivation_checks": [{"claim": "d = R follows from mass conservation", "supported_by_lean": true, "note": "derivation summary in lean record; limitation notes uniqueness not proved"}],
  "defects": [{"type": "wrong_expression|missing_premise|overclaim_derivation|unsupported_claim|key_not_unique|inconsistent_option|unverified_math|other", "severity": "material|minor", "description": "...", "fix": "..."}],
  "verdict": "pass|fail|needs_lean_formalization",
  "confidence": "high|medium|low",
  "reason": "2–6 sentences: which verified equations were used, what matched, and any decisive defect.",
  "suggested_fix": ""
}
```

## Round-2 mathematical trap checklist (decisive; a "pass" must survive these)

Beyond algebra matching, explicitly probe these failure modes that previously slipped through as pass/minor:

- **Sufficient vs strongest / quantifier.** If the stem asks which condition is *sufficient* (or “which pair is sufficient”), test every option for sufficiency under the stated range. Two options can both be sufficient (one stronger); then a single key is ambiguous (`key_not_unique` / `ambiguous_wording`) unless the stem explicitly asks for the **strongest / Courant-number-independent / uniform for all C∈(0,1)** condition. Example: with C∈(0,1), both Φ≤2/(1−C), Φ/r≤2/C (fixed-C, 15.83) and Φ≤2, Φ/r≤2 (uniform, 15.84) are sufficient; flag the item if its stem only says “sufficient” while keying one of them.
- **Domain / reality of square-root scales (material, not minor).** With g'H>0, R_ω=√(g'H/(f²−ω²)) is real and positive only when **f²>ω²**. If the stem allows ω>f (e.g. only ω≠0, f²≠ω²) and an option/statement asserts exponential offshore decay on the scale R_ω, that claim is false for the allowed superinertial regime (R_ω is imaginary; exp(−x/R_ω) oscillates). Missing this range is a **material `missing_premise`** (qualitative behavior changes), not a minor note. Repair by adding 0<ω<f or separating regimes.
- **Division by h / “everywhere”.** From hu=0 together with h=0 at the front, one may conclude u=0 only **where h>0** (throughout the layer occupied by the upper layer). “u=0 everywhere” is an overstrong claim: at a dry point/front h=0 the layer is absent and u need not be defined. Flag `overstrong_claim` / `missing_premise`; repair wording to “wherever h>0”.
- **One-sided boundary limits.** A relation verified for all f>0 supports a limit statement “as f→0”; if d=√(g'H)/f, then lim_{f→0+}d=+∞ and D is true. Do **not** reject a limit claim merely because f=0 is outside the domain; only reject a claim that uses the formula *at* f=0 as valid. (Likewise ω→f from below/above may diverge/oscillate; check which side the stated limit takes.)
- **Lean-only data-range restrictions.** When an item uses a derivation whose Lean theorem needs an implicit range/denominator condition (for example $\Delta t\ne0$, $a\ne0$, $m>0$ for the convergence-order estimate; $\kappa_T\ne0$ and $2\kappa_T+u_b\Delta x\ne0$ for the boundary-node solve; $U,H,\Omega>0$ and $\nu_E\ne0$ for dimensionless numbers; a Taylor smoothness order for a stencil), the **public** stem/statement must state it. Do not accept “the source didn't say it” as a reason to leave it out; but do not require hypotheses of equations the item does not use. A missing condition that makes a keyed option or statement false/non-unique is material → `missing_premise`.
- **Nonzero additive terms / parameter conditions.** In flat regions w=∂f/∂x+βF/L has ∂f/∂x=0, so “βF/L keeps weights nonzero” requires βF≠0; a stem that states only L≠0 is missing the material condition β>0,F>0,L>0 (or βF≠0). An option asserting “keeps nonzero” under the insufficient stem is not established/false; flag `missing_premise`.
- **Public equations needed by an option.** If an option asserts a momentum/geostrophic balance, the corresponding model equation must be in the public stem (not only in the source block/Lean list). If absent, flag `missing_premise` / `ambiguous_wording`.

Materiality: any missing condition/domain/quantifier that makes a key or a keyed option false, non-unique, or qualitatively different in an allowed state is **material → fail**, not a minor annotation. Minor notes are only wording/style that cannot change the answer.

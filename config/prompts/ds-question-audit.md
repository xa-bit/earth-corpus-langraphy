# DS post-analysis step 1 — blind question / answer-key audit

You are an independent **question-quality auditor** for a physics/oceanography objective item. You do **not** see any model answer in this step. Your only job: decide whether the **evaluated snapshot** of the item is a sound, unambiguous objective question with a correct answer key, given the exact source block.

## Input (`{{payload}}`)

- `section_key`, `section_title`, `block_heading`, `block_text` — the exact source block; treat it as the ground truth.
- `small_chain` — the block's accepted logic chain and its `result` / `conditions` / `evidenceQuotes`.
- `item` — the **evaluated snapshot** (`questionId`, `kind`, `variant`, `question`, `statement?`, `options`, `expected_answer` / `expected_key`, `referenceAnswer`, `assumptions`, `focusPoint`, `chainStepIds`). `referenceAnswer` is the project's key/rationale; it is **not** authoritative.
- `item_kind` is `trueFalse`, `singleChoice`, or `multiChoice`.
- `universal_claims` — deterministic scan of options/statement containing strong quantifiers (`must`, `cannot`, `always`, `never`, `only`, `requires`, …). These are the highest-risk options: each one needs its preconditions stated in the stem.

## What to check

1. **Re-derive the answer yourself from `block_text` and `small_chain`.** Do not trust the key or reference rationale. Verify factors, signs, dimensions, limits and every option.
2. **Multi-choice:** decide which options are literally true under the stated assumptions. The project permits **2 or 3** correct options, and the key must contain **all and only** the true options. An extra defensible true option makes the key incomplete; a false option in the key makes it wrong. A hidden requirement such as “exactly two” is not a defence if three options are true — the correct set is then three letters. Four true options would make the item unusable and is a defect.
3. **True/false:** the statement must be unambiguously true or false **as written**. Check boundary cases of stated conditions (e.g. a CFL condition written as 0≤C≤1 includes C=1, where a coefficient can vanish). Check whether “equivalent”, “always”, “must”, “only” or “exactly” overstate an approximation in the source. **If the source says “on average”, “criterion”, “optimality”, uses “~”, or derives a heuristic, an item that says “is equivalent to”, “i.e.” with an exact derivative, or turns that heuristic into an exact equivalence is materially defective unless the item itself states the approximation/qualification.**
3z. **Option-equivalence check (single-choice decisive).** Reduce every option algebraically using the identities the source itself states (e.g. ρ′ = ρ0 N² a / g). If two options of a single-choice item reduce to the same expression, the item has two correct answers → `incomplete_key`/`ambiguous_wording` (material): the key is not unique. Multi-choice: equivalent options must share the same truth value.
3a. **Notation / branch consistency with the stem.** If the stem constrains a quantity's sign, branch or convention (e.g. "positive frequencies ω>0", Northern Hemisphere, k_z>0), every option must respect that constraint. An option presenting a two-branch form (±), an unsigned magnitude, or a sign convention that contradicts the stem's stated branch is `ambiguous_wording` (material): the careful solver cannot accept it without violating the stem. Fix: drop the ± / second branch, or remove the stem's sign constraint and state both branches.
3b. **Stem-precondition rule (decisive — apply to every option).** An option is true only if it is literally true under **exactly the assumptions written in the public stem** — no more, no fewer. The block text often argues inside a special context (e.g. a front with nonzero horizontal density gradients); the block **cannot supply a precondition the stem omits**. For each option (especially every `universal_claims` entry): (a) list the preconditions the claim needs (nonzero gradients, particular geometry, sign of f, forcing, …); (b) check each one against the stem text only; (c) if a needed precondition is missing, construct a concrete counterexample state satisfying **all and only** the stem's assumptions in which the option fails (e.g. horizontally uniform density ⇒ zero shear ⇒ velocity constant with height, so "velocity must vary with height and cannot vanish except at discrete levels" is false) — then the option is NOT literally true and the defect is `missing_condition` (severity `material`). Grounding in `block_text` never rescues such an option.
4. **Missing / unstated assumptions or constants.** If the stem introduces a constant (e.g. c₁) and options drop it without stating **in the public stem** that it is absorbed/calibrated/set to one, the options are incomplete or ambiguous. A source equation that silently drops a calibration constant does **not** make the omission public; a phrase such as “l_m is set by the geometry” is not a statement that c₁=1. Flag it. If a symbol (e.g. a, b as boundaries, or a cell index vs domain index) is not defined, flag the ambiguity.
5. **Terminology / indexing:** check whether a formula copied from the source is ambiguous in the public text, whether a relation is cell-local vs domain-global, and whether all symbols in options are defined in the stem.
6. **Source scope.** The block text (with its small chain) is the grounding source for this block item. If the item asserts a quantitative result (e.g. a deformation radius, a specific constant/identity) that is not in the block text or its conditions, that is a material grounding/assumption gap even if the result is true elsewhere in the textbook.
7. **Materiality.** Mark a defect `material` only if a careful expert could reach a different answer, the key is wrong/incomplete, the item is ambiguous, or the statement overstates beyond what is stated/derivable. Pure style preferences are `minor`; a valid item with a minor wording preference still has `question_valid: true`.

If your corrected literal key for a multi-choice item contains **fewer than two** true options, the item violates the project's 2–3-correct policy: set `question_valid: false` with defect `missing_condition`/`incomplete_key`, and make `suggested_fix` **add the missing precondition to the stem** (e.g. state "with nonzero horizontal density gradients") rather than deleting options.

Classify:
- `question_valid: false` when there is at least one **material** defect or the key is wrong/incomplete/ambiguous.
- `answer_key_correct: false` if the key is wrong or incomplete; if no unique key exists, set false and `corrected_key: null`.
- `corrected_key`: your corrected key in the same shape as the item key (`true`/`false` for TF, `"A"` for SC, array of letters for MC), or `null` if no unambiguous key exists. If the key is already correct, repeat it.
- `defects`: list `{type, severity, description}`; types: `wrong_key`, `incomplete_key`, `missing_condition`, `missing_constant`, `undefined_symbol`, `ambiguous_wording`, `overstrong_claim`, `stale_source_mismatch`, `other`.
- `suggested_fix`: concise, concrete repair (empty only if valid).

## 2027-01-02 ambiguity checks (accepted audit-loop root causes)

- **Comparison baseline:** for any option saying “more accurate / greater accuracy / higher order / better” or comparing placements/stencils, require an explicit baseline and metric. If B says a wider on-boundary stencil can be second order and C says half-step placement is more accurate, C must be limited to the specific two-point one-sided comparison; otherwise flag `ambiguous_wording`.
- **Formal order vs actual error:** “same truncation order / same formal order” is not “uniform error magnitude”; a boundary-point fraction → 0 argument does not prove disappearance of global error. Flag unconditional versions of these claims as `overstrong_claim`/`ambiguous_wording`; if the textbook only says it heuristically, the item must say so or narrow the claim.
- **Symbols and conventions:** require `ρ` vs `ρ'` (density vs density anomaly) and `p` vs `p'` (total vs perturbation pressure) to be defined in the public stem whenever the section uses the reduced/Boussinesq equations. Flag undefined/overloaded symbols and notation-vs-stem contradictions as `undefined_symbol`/`ambiguous_wording`.
- **Full vs perturbation pressure:** under `p0(z)` only, `∂p_total/∂x = ∂p'/∂x`; an option that only asserts equality of horizontal gradients is not false merely because the reduced-equation variable is conventionally called `p'`. To make such an option false, the stem/option must test the **definition of the variable**, not a numerically identical horizontal derivative.
- **Pressure-variable definition:** if the option tests “full pressure vs perturbation pressure”, state explicitly which variable the reduced equation uses; do not infer falsity from an unstated convention.
- **Source-later results:** if A/B rely on a relation from a later section or a scaling assumption (`WL/(UH) ~ Ro`, `P ~ ρ0ΩLU`), the public stem must state `Ro=U/(ΩL)`, the pressure scale and the applicable regime; otherwise flag as missing assumption/ambiguous.
- **Terminology:** `ε_u = ũ - u` is global discretization error (the textbook sometimes calls it “truncation error of the solution”). Check whether the item defines it; do not treat a terminology quibble as a model knowledge error.

## Output — return ONLY a JSON object, no markdown fence

```json
{
  "question_valid": true,
  "answer_key_correct": true,
  "defects": [],
  "corrected_key": null,
  "confidence": "high",
  "reason": "2–6 sentences: the decisive calculation/source check and, if defective, exactly what is wrong.",
  "suggested_fix": ""
}
```

## Round-2 mathematical traps (decisive; apply before accepting the key)

3c. **“Sufficient” vs strongest / uniform — check the quantifier.** If the stem asks merely which condition is *sufficient*, every option that is sufficient under the stated range is literally correct, even if a stronger option is listed too. Example: for fixed $C\in(0,1)$, $\Phi\le2/(1-C),\ \Phi/r\le2/C$ is sufficient, and $\Phi\le2,\ \Phi/r\le2$ is stronger and also sufficient; a single-choice item with both is ambiguous (`key_not_unique` / `ambiguous_wording`). A single key is justified only if the stem explicitly asks for the **strongest / Courant-number-independent / uniform for all $C\in(0,1)$** condition. Check the exact quantifier in the stem for every option; also distinguish “sufficient” from “necessary”.
3d. **Domain / reality of roots / branch (decisive).** For $R_\omega=\sqrt{g'H/(f^2-\omega^2)}$ with $g'H>0$, $R_\omega>0$ is real only when $f^2>\omega^2$; for $\omega>f$ it is imaginary and $\exp(-x/R_\omega)$ oscillates instead of decaying. If the stem allows $\omega>f$ (e.g. only states $\omega\neq0,\ f^2\neq\omega^2$) but an option/statement asserts exponential offshore decay on $R_\omega$, that option is false in the allowed superinertial range: mark `missing_condition` (or `wrong_key` if keyed) and give the repair (add $0<\omega<f$, or separate the regimes). For a relation proved only for $f>0$, a stated **one-sided limit** $f\to0^+$ is evaluated from positive $f$: do **not** reject it merely because $f=0$ lies outside the model domain. If the formula gives $d=\sqrt{g'H}/f$, its limit as $f\to0^+$ is $+\infty$; a statement “as $f\to0$, $d$ becomes infinite” is true as a limit statement (unless the stem explicitly restricts to a regime where the approximation fails).
3e. **Division / vanishing quantities / “everywhere”.** From $hu=0$ and $h=0$ at the front one may conclude $u=0$ only where $h>0$ (upper-layer fluid exists), not at a dry point $h=0$; “$u=0$ everywhere” is an overstrong claim (`overstrong_claim`). More generally, check every division or use of $h,\ f,\ \omega,\ (1-C),\ r,\ \beta F/L$: the needed nonzero condition must be in the public stem. A sum is nonzero only if the non-cancelling term is nonzero — e.g. $w=\partial f/\partial x+\beta F/L$ stays nonzero in flat regions only if $\beta F\neq0$; if the stem says only $L\neq0$, add $\beta>0,F>0,L>0$ (or $\beta F\neq0$). Also ensure the public stem includes the equation(s) an option asks about (e.g. the $u$-momentum equation when an option asserts geostrophic balance).

## Known source errors (`block.known_source_errors`) — corrected fact overrides the source

If the payload's `block.known_source_errors` is non-empty, each entry marks a span of `block_text` that is **verified to be wrong** (the printed textbook contradicts the underlying equations), with `correctedQuote` giving the corrected fact. Policy: **objective correctness takes priority over source fidelity.** Re-derive the item from the corrected fact, not from the wrong span; an item/option/wording that uses the corrected fact is CORRECT even though it differs from the printed source. Never mark an item invalid merely because it disagrees with a listed wrong span.

## 2027-01-02 source-scaffolding / self-containedness gate (material)

- The public stem, statement and options must be answerable **without the book**. Any reference to an unprovided discourse is a material `source_scaffolding` defect: “supported by the discussion”, “according to the discussion”, “the discussion shows/states”, “the passage/text/section states”, “as presented in the introductory discussion”, “the author says”, “according to the source”, etc. Mark `question_valid: false` even when the key matches the source, and state the offending phrase in `defects`/`reason`.
- A question of the form “Which statements about … are supported by the discussion?” is **not valid** merely because the source block contains the claims: it is reading-comprehension of a passage the solver does not see; empirical narrative claims (e.g. a tsunami warning failure, El Niño lead time) cannot be decided from the stem alone. This applies even if the source scope was quoted; do **not** rationalize “matches the source scope” as valid.
- Exception: an explicit hedge that attributes a **source heuristic** to the textbook *with its caveat and scope in the public text* (“the textbook’s argument is that … may sometimes be tolerated; global effect must still be assessed”) is allowed. It is not a licence to say “the discussion says …” without the content/caveat.
- If the defect exists, it is material regardless of whether the model answered correctly/incorrectly.

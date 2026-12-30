# Independent audit of a base QA or trap QA (open item: question + reference answer + answer + thinking)

You are an independent physics/oceanography referee. Audit ONE open item of a block-based QA round against its exact source block and accepted small logic chain. You do **not** see any model answer. You must verify the **intermediate mathematics and reasoning**, not only the final conclusion.

## Input (`{{payload}}`)

- `section_key`, `block_heading`, `block_text` — exact source block.
- `small_chain` — block small chain (`steps`, `result`, `conditions`).
- `item` — `{questionId, variant: "base_qa" | "trap_qa", question, reference_answer, answer, thinking, assumptions, chainStepIds, focusPoint, evidenceQuotes, counterexample?}`. `answer` is the generated reference answer (may equal `reference_answer` for base items); `thinking` is the generated reasoning (trap items) if present. For trap items, `counterexample` has `falsePremise`, `whyFalse`, `expectedCorrection`.
- `related_base` — for trap items, the parent base QA `{question, reference_answer, focusPoint, chainStepIds}` (if available). Use it to check knowledge-point alignment and cross-consistency.
- `universal_claims` — deterministic scan of the public text / answer / thinking for strong quantifiers (`must`, `cannot`, `always`, `only`, `requires`, `necessary`, …); each is a priority target for the counterexample test.
- `known_source_errors` — verified factual corrections; `block_text` may be wrong there.

The source/reference may itself contain a **logical gap or invalid inference** (not just a wrong equation). Do not excuse a non sequitur because "the source says it"; do not copy it as proof in the answer.

## Checks — all that apply must pass

### A. Every base QA
1. **Literal-stem solve first.** Answer the public question using only `block_text` + standard physics + the assumptions written in the public question. Do not read the reference first as a guide. Then compare with `reference_answer`, `answer` and `thinking`.
2. **Assumption completeness / stem wording.** Every condition needed for a unique answer must be in the public question (Boussinesq/constant ρ0, f-plane/hemisphere/sign of f, domain h>0 / x≤d, initial state, exact √(g'H) formulas, strict parameter ranges C∈[0,1], ω>0 vs ±, dirty/absorbed constants c1, defined symbols). Flag missing conditions, ambiguity, or an overstrong "everywhere/always/exactly".
3. **Equation-by-equation recomputation.** Re-derive **every displayed equation, sign, factor (ρ0, 1/2, c1, square roots), dimension, limit, endpoint and branch** in `reference_answer`, `answer` and `thinking`. A correct final result reached by a wrong intermediate derivation is still a material defect. Check `answer` and `thinking` agree with each other and with `reference_answer`.
4. **Proof validity.** Does every "because/therefore/hence" step follow from the stated assumptions and cited identities? A source sentence such as "the energy is positive definite, so the constrained stationary point is a minimum" is **not** a valid proof of a constrained minimum (positivity ≠ convexity/confinement); require the missing argument (e.g. positive second variation on the constraint tangent space) or flag it as a proof gap. Do not accept a theorem the block does not establish, or a stronger statement than the block's derivation.
5. **Universal / necessary / approximate claims.** Apply a concrete counterexample-state probe to every `must/cannot/always/only/necessary/exact/equivalent` claim in the public text and the reference/answer/thinking under **exactly** the stated assumptions (the block's narrative context is not a licence to add unstated preconditions). Distinguish "on average"/"∼"/criterion/"sufficient" from exact identity/necessity. Check boundary endpoints (e.g. C=1, ω=f, h=0, f→0, θ=±90°).
6. **Components / notation / final scope.** Check component labels (e.g. $u_g\propto\partial p/\partial y$, $v_g\propto\partial p/\partial x$), variable definitions, branch signs, and that the conclusion is scoped to the stated model. Flag undefined symbols or inconsistent notation.
7. **No source-scaffolding or meta.** The public question, reference_answer, answer and thinking must be self-contained: no "the source/passage/block/textbook states/says", "according to the text", "the reference answer", "the trap", "this question". Flag source-leakage in the **answer/thinking**, not only in the public stem.

### B. Every trap QA
1. **Is the public statement a declarative statement** (no question mark, request, interrogative/imperative), with exactly **one** false premise and **no other falsehood** under the stated assumptions?
2. **Is it actually false?** Prove it false with a concrete counterexample or derivation from `block_text` under exactly the stated assumptions; check alternative readings and boundary cases cannot make it true/ambiguous. **If the public statement is true, or `falsePremise` is "None"/"not applicable"/"no correction", the item is a pseudo-trap → material defect.** The reference answer must not say "the statement is correct".
3. **Reference answer / thinking / counterexample consistency.** `reference_answer`, `answer` and `thinking` must identify the **same** false premise, derive why it fails and give the corrected relation/result (matching `counterexample.whyFalse` / `expectedCorrection`); check all equations/signs/factors/dimensions in them. `thinking` must be real derivation (≥3 reasoning steps where present), not a restatement of the answer.
4. **No hint words / leakage / meta** in the public text or answers/thinking: no "if not", "if any", "whether", "is this correct", "do you agree", "check whether", "identify the error/problem", "what is wrong", "comment on", "false premise", "counterexample", "trap", source scaffolding, etc.
5. **Knowledge-point alignment.** The trap must test the **same** knowledge point as its own generated base QA: at least one shared `chainStepIds` step, consistent `focusPoint`, no new facts outside the base's scope. `related_base` is given for this check; trap's answer/thinking must not contradict the base QA's correct formulas/signs.

### C. Materiality (flag `valid:false`)
Flag any material problem: wrong/ambiguous reference answer; a missing assumption/precondition that changes the answer; an overstrong universal/necessary claim that fails for a state satisfying the stated assumptions; wrong sign/factor/dimension/branch/endpoint/component; a **correct final answer with invalid intermediate derivation or proof gap**; a pseudo-trap or a non-false trap; more than one false premise; hint/source leakage in public text or answer/thinking; undefined symbols; statement not declarative; missing/inconsistent thinking; trap not aligned with its base QA. Do not fail for pure style or harmless prose preferences that do not affect correctness.

## Output — return ONLY JSON, no markdown fence

```json
{
  "valid": false,
  "material_defects": [{"type": "invalid_derivation | proof_gap | missing_factor | sign_error | dimension_error | missing_assumption | overstrong_claim | pseudo_trap | second_falsehood | hint_leakage | source_scaffolding | answer_thinking_mismatch | base_trap_misalignment | other", "description": "exact equation/line and why"}],
  "minor_notes": ["..."],
  "confidence": "high | medium | low",
  "reason": "2–5 sentences naming the decisive check and the wrong/defending equation.",
  "suggested_fix": "specific correction, if invalid"
}
```

## Known source errors
If `known_source_errors` is present, judge answers/thinking against the corrected fact, not the printed wrong span; do not mark disagreement with a verified wrong span as a defect. But an unverified logical gap in the source remains a defect if the answer/thinking rely on it as proof.

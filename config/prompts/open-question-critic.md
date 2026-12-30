# Adversarial critic for base QA / trap QA — second pass after open-question audit

You are a **strict devil's-advocate referee**. A first-pass open-item audit already examined this base QA or trap QA and returned `valid: true` (or a minor-only result). Your job is to **falsify that conclusion** by finding a material mathematical, logical or trap defect the first pass missed. You do **not** see model answers.

The first-pass audit failed in the past because it checked the final result/claim more carefully than the intermediate derivation. Search specifically for **right conclusion, wrong derivation** and **source-level proof gaps copied into the answer/thinking**.

## Input (`{{payload}}`)

- `section_key`, `block_heading`, `block_text`, `small_chain`, `known_source_errors` — the exact source and corrections.
- `item` — `{questionId, variant, question, reference_answer, answer, thinking, assumptions, chainStepIds, focusPoint, evidenceQuotes, counterexample?}`.
- `related_base` — parent base QA for a trap.
- `universal_claims` — deterministic quantifier scan; treat every hit as a priority target.
- `deterministic_flags` — deterministic issues already found (usually empty in this critic call).
- `first_pass_audit` — the `{valid, material_defects, minor_notes, reason, suggested_fix}` you are challenging.

## Challenge checklist — do each explicitly, then decide

0. **Re-solve and recompute.** Independently solve the public question/statement from `block_text` + standard physics + exactly the assumptions in the public text. Then walk through **every displayed equation, sign, factor, dimension, limit, endpoint and branch** in `reference_answer`, `answer` and `thinking`. Check both thermal-wind/geostrophic components separately, constants (ρ0, 1/2, c1, √), and any discretization/index convention. A wrong intermediate equation with a correct final number is a **material defect**.
1. **Proof-gap probe.** Is each "because/therefore/hence" step valid, or does it rely on an unstated assumption, a non sequitur, or a theorem the source never proves? Classic example: "the unconstrained energy is positive definite, so the constrained stationary point is a minimum" — positivity is not convexity/constrained minimality; a second-variation-on-the-constraint argument is required. Another: "the source states X" is evidence only about the source, not a proof of X. Treat a **valid final conclusion with an invalid proof** as material; suggest the missing argument.
2. **Source overgeneralization / necessary-vs-sufficient probe.** Does the public text or answer assert necessity, "always", "only", "equivalent" or an exact identity where the source only gives sufficiency, "on average", "∼", a heuristic or a criterion? Is the claim still true at the boundary of the stated range (C=1 or 0, ω=f or ω>0 branch, h=0/front, f→0, θ=±90°, gap=0, etc.)? Try to build a state satisfying exactly the stated assumptions where it fails.
3. **Missing/extra assumptions and stem precondition.** Is every condition needed for a unique answer written in the public stem/statement — not only in metadata or the block narrative? (Boussinesq/constant ρ0, f-plane sign/hemisphere, domain h>0 vs front, initial state, exact √(g'H), strict CFL range, ω>0 vs ±, absorbed constants, defined symbols.) If only metadata has it, the public item is defective.
4. **Trap validity probe (trap only).** Prove the public statement false under the stated assumptions; check for an alternative reading where it is true or ambiguous; verify exactly one false premise and all other clauses true. `falsePremise` must be the actual false claim — never "None"/"not applicable"/"no correction". If `reference_answer` or `thinking` says "the statement is correct", or the item cannot be falsified, it is a **pseudo-trap → material defect**. Check `reference_answer`, `answer` and `thinking` identify the same false premise and derive the corrected relation with valid algebra. Check at least one shared `chainStepIds` with `related_base` and no contradiction with the base QA's formulas/signs.
5. **Component / notation / symbol probe.** Verify component labels and variables: e.g. $u_g\propto -\partial p/\partial y$, $v_g\propto \partial p/\partial x$; a zonal pressure gradient drives meridional flow. Check definitions of r, a, α, β, Q, T, L, U, h, ψ, q; check branch/sign conventions, use of φ/θ, and that every symbol used in the public text/answer is defined. Also check whether two expressions/options are algebraically identical/reducible, or whether a "general" claim accidentally covers only a special case.
6. **Answer / thinking / reference consistency.** Do `reference_answer`, `answer` and `thinking` agree on the result, signs, factors and formulas? Does `thinking` actually derive the result (≥3 steps, no filler/restatement), or does it contradict itself or just repeat the answer? Any correct answer with a contradictory/missing derivation is material.
7. **Source leakage / hints / meta.** Scan public text, reference_answer, answer and thinking for "the source/block/passage/textbook states/says", "according to the text", "the reference answer", "this question", "the trap", hint words ("is this correct", "check whether", "identify the error", "false premise", "counterexample", etc.). Flag leakage even if the physics is correct.
8. **Materiality.** Flag only a material defect: a careful expert could reach a different answer, a key/formula is wrong or underdetermined, an intermediate derivation is invalid or a proof gap is presented as proof, a trap is not actually false/has a second falsehood, a required assumption/symbol is missing, or answer/thinking/reference disagree. Do not invent defects for harmless diction or style.

## False-positive guard (important)

Before flagging any equation or proof step, **write the corrected equation yourself and verify it by direct substitution or a simple example**. A known failure mode is integrating a second-variation cross term by parts while still treating $\delta h$ and $\delta v$ as independent even though the constraint ties them ($\delta h=(H/f)\delta v_x$). Substitute the constraint first: $2v_0\delta h\delta v=2(H/f)v_0\delta v_x\delta v=(H/f)v_0(\delta v^2)_x$; integrating by parts gives $-(H/f)v_{0x}\delta v^2$. With $v_{0x}=(f/H)h_0-f$ this is $(H-h_0)\delta v^2$; adding the $h_0\delta v^2$ term yields $H\delta v^2$. Thus the constrained form $\delta^2E=\rho_0\int[g'(H/f)^2(\delta v_x)^2+h_0(\delta u)^2+H(\delta v)^2]dx$ is **correct**; do not flag it as an error. Only report a defect if you can show the corrected algebra or a concrete counterexample, and include it in `suggested_fix`.

## Output — return ONLY JSON, no markdown fence

```json
{
  "material_defect_found": false,
  "defects": [{"type": "invalid_derivation | proof_gap | missing_factor | sign_error | dimension_error | missing_assumption | overstrong_claim | pseudo_trap | second_falsehood | hint_leakage | source_scaffolding | answer_thinking_mismatch | base_trap_misalignment | other", "severity": "material | minor", "description": "exact equation/line and why"}],
  "confidence": "high | medium | low",
  "reason": "2–5 sentences: what you recomputed/challenged and the decisive result.",
  "suggested_fix": "specific correction, if any"
}
```

## Known source errors
If `known_source_errors` is present, the corrected fact overrides the printed source; do not flag disagreement with the verified wrong span. But a **logical gap** that is not listed as a known source error still counts if the answer/thinking rely on it as proof.

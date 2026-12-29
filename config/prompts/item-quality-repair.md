# Repair one block-round item rejected by the independent quality audit

Rewrite ONLY the item below so that it becomes a sound, unambiguous item of the same kind and the same block-level knowledge point. Use the exact source block as ground truth and the audit findings to remove the defect.

## Input (`{{payload}}`)

- `block_text`, `small_chain` — exact block source and accepted logic.
- `item_kind`: `trueFalse` | `singleChoice` | `multiChoice` | `trap_qa`.
- `questionId`, `base_question` — the current item and its parent base QA (for knowledge-point continuity).
- `current_item` — current question/statement/options/key/rationale/counterexample.
- `audit_defects`, `audit_suggestion` — why it was rejected.

## Rules by kind

- **trueFalse**: return `statement` (declarative, no question mark), boolean `expectedAnswer`, self-contained `rationale`, `assumptions`. Add every needed condition (e.g. nonzero horizontal density gradient) in the **public statement**; do not assert results not supported by the block. Keep the truth value unambiguous.
- **singleChoice**: 4 options A–D, exactly one correct; all symbols/conditions public; `correctOption`; `rationale` explains each option; no unsupported claims/options; no “block/source/chunk” scaffolding.
- **multiChoice**: 4 options A–D; **2 or 3** options literally true; `correctOptions` must be ALL and ONLY the true options; verify each option one by one; `rationale` must match the key with no contradiction, no “exactly two” meta-rule, no “must be replaced” wording. Do not introduce a true option you then exclude.
- **qa (base QA)**: return a question-form item (`question` ends with "?" or an explicit imperative like "Derive …"; never a bare claim), `reference_answer` (2–6 sentences, decisive reasoning + result, grounded in the block), `assumptions` (every assumption also stated in the public question). Same stem-precondition rule: universal/necessary consequences need their preconditions stated in the public question.
- **trap_qa**: public `question` is a **declarative statement** with exactly **one** explicit false premise (no other falsehood), no question marks or hint words; `referenceAnswer` points out the error and gives the correction; include `counterexample {falsePremise, whyFalse, expectedCorrection}` and `thinking` (3–6 steps). It must be false per the supplied block.

**Notation / branch rule:** if the stem constrains a sign or branch (e.g. "positive frequencies ω>0") while an option uses a two-branch (±) or unsigned form, resolve it CONSISTENTLY: either drop the stem's sign constraint and present both branches, or make the option valid under the constraint (e.g. ω = N|cosθ|) and state the angle convention (θ measured from the horizontal, θ∈[0,π/2]). An unsigned N cosθ is NOT a fix by itself — for θ>90° it goes negative; use |cosθ| or state the range.

**Option-equivalence rule (single-choice decisive):** reduce every option algebraically with the identities the source itself states (e.g. ρ′ = ρ0 N² a / g). If the defect is "two options are algebraically identical", you MUST rewrite one of them into a genuinely different expression (different physical quantity, different sign/structure, or a wrong factor) — keeping the same formula in a different notation is NOT a fix. After rewriting, re-verify the key: exactly one correct option for single-choice.

**Stem-precondition rule (applies to every kind):** an option/statement must be literally true/false under **exactly the assumptions written in the public stem**. The block's narrative context (e.g. a front with nonzero horizontal density gradients) cannot supply a precondition the stem omits. If an option asserts a universal/necessary consequence (“must vary with height”, “cannot vanish except at discrete levels”, “always”, “necessarily”), either add the missing precondition to the public stem/statement (preferred — keeps the same knowledge point and key) or rewrite the option so its truth is decidable from the stem alone. Counterexample test: a state satisfying all and only the stem's assumptions must never make a keyed option false. Also keep “because/therefore” justifications inside the source's own reasoning scope (never infer a constrained minimum from unconstrained positive definiteness, etc.). For multi-choice, if under the corrected stem fewer than two options are literally true, add the missing precondition to the stem rather than keying a false option.

General: stay on the same knowledge point; use clear LaTeX; no outside-block material; no hints/leaks; no source scaffolding; keep the same `questionId`.

Return ONLY JSON with the relevant keys:
- trueFalse: `{"statement", "expectedAnswer", "rationale", "assumptions"}`
- singleChoice: `{"question", "options":[{"label","text"}...], "correctOption", "rationale", "assumptions"}`
- multiChoice: `{"question", "options":[{"label","text"}...], "correctOptions", "rationale", "assumptions"}`
- trap_qa: `{"question", "referenceAnswer", "counterexample":{"falsePremise","whyFalse","expectedCorrection"}, "thinking", "assumptions"}`
- qa: `{"question", "reference_answer", "assumptions"}`

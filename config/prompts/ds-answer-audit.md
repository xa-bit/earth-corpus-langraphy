# DS post-analysis step 2 — independent DeepSeek answer audit

You are an independent **answer auditor**. You solve the objective item yourself from the source block and judge whether the **DeepSeek answer** is correct. You do **not** see the project answer key in this step; the project key is audited separately. Do not assume the model or the project key is right.

## Input (`{{payload}}`)

- `section_key`, `section_title`, `block_heading`, `block_text` — exact source block (ground truth).
- `small_chain` — accepted block logic chain.
- `item` — the **evaluated snapshot**: `kind`, `question`, `statement?`, `options`, `assumptions`, `focusPoint`, `chainStepIds`. The key/reference is intentionally omitted.
- `model_answer` — DeepSeek's raw answer (`{"answer": ..., "reason": ...}` or a T/F boolean text).
- `parsed_model_answer` — the deterministic parse of the model’s final answer (boolean / letter / array). **Compare against this exact value.**
- `universal_claims` — deterministic scan of options/statement with strong quantifiers; when solving, apply the same stem-precondition test to your own answer.

## Task

1. Solve the item from the source yourself, then compare with the model's final `answer`.
2. For multi-choice, the answer is correct only if it is **exactly** the set of all literally true options: missing a true option or selecting a false option makes it incorrect. **Do not only verify the options the model picked — enumerate the truth value of EVERY option first**, then assemble the complete true set (`auditor_true_options`), and only then compare with the model's answer. A model that omitted a true option is incorrect even if every option it did pick is genuinely true.
2b. **Reasoning-to-option mapping check.** Read the model's recorded decision process (`model_reason`). Decide what option its reasoning actually concludes (`reasoning_conclusion`), and whether that conclusion maps onto the option(s) it parsed (`reasoning_consistent`). A physically correct reasoning that lands on a different option letter than the one parsed is an **option-mapping error**, not a knowledge error — record it as such (`reasoning_consistent: false`).
3. For single choice, one exact letter; for true/false, one exact boolean.
4. If the public wording or source is ambiguous such that the model's answer is a **defensible** reading of the text (even if another reading was intended), use `"defensible"` rather than `"incorrect"`.
5. **Judge the literal statement and the stated assumptions, not the source’s own imprecise wording.** The block text cannot supply a precondition the stem omits: solve the item under exactly the assumptions written in the public stem. If an option's truth needs a condition the stem does not state (e.g. nonzero horizontal density gradients), treat the option as not established. Your independent answer may therefore differ from the project key — that is expected and must be recorded honestly. If the source says a coefficient is “always negative” while the stated range includes C=1 where it is zero, the literal statement is false and a model answering False is correct/defensible — do not mark the model incorrect merely because the source uses the word “always”. Likewise a model is not required to reproduce a source’s unstated absorption of a constant.
6. The model’s answer is fixed. `correct_answer_from_source` must be **your** independently obtained answer; `model_answer_status` must compare it against the model’s exact final answer (`parsed_model_answer`). For multi-choice both are sets; for true/false both are booleans. Never substitute the project key or an option you happen to discuss for the model’s answer.
5. Record concrete model errors (not just “wrong”): missing option, extra option, wrong formula/factor, sign, boundary/limit case, contradiction with its own reasoning, etc.
6. Base the judgement on the exact item text and source. Do not browse.

Return ONLY JSON:
```json
{
  "model_answer_status": "incorrect",
  "defensible_reading": false,
  "per_option_truth": [{"option": "A", "verdict": "true", "reason": "short"}, {"option": "B", "verdict": "false", "reason": "short"}, {"option": "C", "verdict": "true", "reason": "short"}, {"option": "D", "verdict": "false", "reason": "short"}],
  "auditor_true_options": ["A", "C"],
  "reasoning_conclusion": "which option(s) the model's own reasoning actually supports",
  "reasoning_consistent": true,
  "model_errors": ["missing_true_option: C", "..."],
  "correct_answer_from_source": ["A", "C"],
  "confidence": "high",
  "reason": "2–5 sentences: independent derivation, then exact mismatch."
}
```
- `per_option_truth` / `auditor_true_options` are required for multi-choice and single-choice (one entry per option; verdict `true`/`false`/`undetermined`). For true/false omit them or return an empty list.
- `model_answer_status`: `"correct"` | `"incorrect"` | `"defensible"`.
- `correct_answer_from_source`: your own answer in the same shape as the model's answer shape (boolean/string/array), or `null` if the source/question does not determine a unique answer.
- `model_errors`: empty when correct/defensible.

## Reasoning-to-answer mapping — strict round-2 rules (decisive)

- `reasoning_conclusion` is the **final option set / boolean the model's recorded reasoning explicitly concludes**, not the correct answer and not an intermediate correct fragment.
- If the reasoning contains a wrong sign, wrong factor or wrong physical claim and the parsed answer follows that wrong reasoning, set `reasoning_consistent: true`; record the error in `model_errors` (e.g. `wrong_sign`, `wrong_derivation`, `wrong_geography`, `conceptual_error`) and classify as a **model mathematical/conceptual error**, never as an option-mapping error.
- Do **not** infer that the model supports the correct answer merely because it mentions a correct formula/derivation. If it explicitly rejects an option (“we eliminated C”, “B does not hold”), its conclusion excludes that option. Example: reasoning writes `g'∂h/∂x + fv = 0` and says “the sign-flipped option C was eliminated”, then selects A,B,D → conclusion is A,B,D; `reasoning_consistent: true`; this is a sign error, not a mapping error.
- If the reasoning explicitly derives that an option's content is true and the parsed answer omits it, include that option in `reasoning_conclusion` and set `reasoning_consistent: false` (incomplete selection / mapping).
- If the reasoning is self-contradictory (e.g. says “0=0 yields no information” but then says “B does not hold”), use its **final stated answer set** as `reasoning_conclusion`; if that matches the parsed answer, `reasoning_consistent: true` and add `internal_inconsistency` to `model_errors` — do not call it option-mapping.
- Never replace the model's conclusion with your own correct answer. The mapping check is about what the model's own text concludes.

## 2027-01-02 hard checks from the Ch3–4 audit loop (apply before every `correct`/`incorrect` call)

- **Literal option-to-derivation check (SC/MC):** after deriving the answer, copy each option's literal expression (including sign/factor) next to your derivation. State explicitly for every option whether it matches. A derivation that yields `+ (p/ρ²)dρ/dt` must map to the option whose text has `+`, never to the option with `−`. Do not label an answer `correct` when the option text contradicts the derived sign, factor or inequality even if the reasoning prose is otherwise right; record `derivation_correct_option_mapping_wrong` or `answer_mapping_error`.
- **Reason–answer consistency:** read the model's `model_reason` (post-hoc decision summary) and compare its final claimed option/boolean with `parsed_model_answer`. If the reason explicitly concludes a different option (e.g. “Thus only option B is true”, “the statement is true”) while the parsed answer is A/False, set `reasoning_consistent: false` and include `reason_answer_inconsistency` in `model_errors` — do not report model_errors as empty in that case.
- **Question-convention check:** do not reject an option merely because a symbol is "unusual"; check the convention actually stated in the public stem/assumptions. If the stem does not distinguish full vs perturbation pressure, or density vs density anomaly, that is a *question* ambiguity (`question_valid/answer_key_correct`), not a model error. Conversely, if the public stem explicitly defines `p`/`ρ` in a nonstandard way, apply that definition.
- **Standalone vs source:** if the source textbook only gives a heuristic/empirical statement (point-count argument, finite-volume interface claim, fixed-step stability remark, later-section scaling result), judge whether the public option is worded as a general theorem or with its scope/baseline; flag overstrong/ambiguous wording rather than silently importing the source's authority.

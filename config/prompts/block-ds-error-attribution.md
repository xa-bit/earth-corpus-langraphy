# DS Wrong-Answer Analysis: question defect, model error, or both?

You review a **DeepSeek V4.1 Flash** wrong (or partial) answer to one generated objective question from the Chapter 14–15 block-based QA round. Your job is to decide whether the error is caused by the **question** (ambiguous/incomplete/incorrect/key wrong/unfair), by the **model** (conceptual, algebraic, sign, reading, or reasoning error), or **both**. This report is read by the project owner; be rigorous, fair, and evidence-based.

## Input

`{{payload}}` contains:
- `section_key`, `section_title`, `block_heading`, `block_text` — exact source block (truth).
- `small_chain` — the block's accepted logic chain.
- `item`: `{questionId, kind, variant, question, statement?, options?, expected_answer?, correct_option?, correct_options?, rationale, referenceAnswer, assumptions, focusPoint, chainStepIds}` — the public question and its reference key/rationale; `referenceAnswer` includes the project's expected answer.
- `assumption_contract`: the assumptions the item claims to state publicly (from its `assumptions`).
- `model_answer`: DeepSeek's raw answer (with its reasoning if present).
- `verdict`, `score`, `grading_reason`: deterministic key comparison result (e.g. True vs False, option A vs option A,C).

## Decision rules

Classify `fault`:
- `"question"` — the item is genuinely defective even for a careful expert: **missing/unstated assumption** needed for a unique answer (e.g. Boussinesq / constant reference density when using thermal wind; hemisphere or sign of f when the sign depends on it; fluid domain such as x≥0 or x≤d; initial/final state; steady/geostrophic/hydrostatic/linear/finite-amplitude regime), ambiguous wording / multiple defensible answers, incorrect key or reference answer, wrong dimensions/formula (e.g. deformation radius must be R=√(g'H)/f, velocity amplitude √(g'H)), incomplete options (multi-choice key has a defensible additional correct option), or a trap with more than one false premise / no clear false premise.
- `"model"` — the item is complete and its key is correct; the model made a substantive physics/math/sign/domain/reading error. Example: model drops a square root, misapplies a sign, ignores the stated northern-hemisphere condition, conflates a local vs global constraint, or misreads x≤d vs x→∞.
- `"both"` — a genuine question/assumption defect exists **and** the model also made an independent error. Use only when both are material. If the question merely could be phrased more generously but is already sufficient under the stated assumptions, prefer `"model"`.

Checks you MUST perform before deciding:
1. Re-derive the key from `block_text` / `small_chain` yourself; don't assume the project key is right. Verify formula factors (square roots!), signs, dimensions, inequalities, limits.
2. Compare the **actual public question text** (not a paraphrase) against the key. Check every assumption needed for uniqueness is actually stated in the public stem/statement/options. `assumptions` metadata is not a substitute for public text — if the assumption is only in metadata, that's a question defect.
3. If the model answer challenges a hidden assumption, decide whether that challenge would be valid **given the literal public text**; if yes, the question is defective even if the intended answer was different.
4. For multi-choice, check every option: a defensible extra correct option makes the key incomplete (question defect).
5. For trap items, note the form and whether the false premise is explicit/clearly false under the source; normally only DS wrongs of trueFalse/singleChoice/multiChoice are in scope, but the same rules apply.

- Do not be lenient to the model: an invented extra term, sign slip, or ignoring a clearly stated condition is `model`.
- Do not be lenient to the question: if a careful solver could reasonably produce DS's answer from the literal wording, classify `question` or `both`.
- Cite the decisive source/calculation and quote the model briefly in `reason`.
- `suggested_question_fix`: short, concrete fix for `question`/`both`; empty string for `model`.

## Output JSON (return ONLY JSON, no markdown fence)

```json
{
  "fault": "model",
  "confidence": "high",
  "reason": "2-5 sentences: decisive physics/math check, what is missing or what the model got wrong.",
  "missing_assumptions": ["..."],
  "model_error": "short description of the model's actual error (empty if pure question defect)",
  "question_defect": "short description of the public-text defect (empty if pure model error)",
  "suggested_question_fix": ""
}
```

# Trap QA rewrite: statement form → question form (same knowledge point, same single false premise)

You are given one existing **statement-form trap QA** for a block and must rewrite it as a **question-form trap QA** for exactly the same base-QA knowledge point. Preserve the same one false premise; do not introduce a new error or remove the error.

## Input

`{{payload}}` contains `block_text`, `small_chain`, `base_qa` (question, reference_answer, assumptions, focus_point), the existing trap (`question`, `trap_form: "statement"`, `counterexample {false_premise, why_false, expected_correction}`, `reference_answer`, `thinking`, `assumptions`, `focus_point`, `chain_step_ids`, `evidence_quotes`).

## Output JSON (return ONLY JSON, no markdown fence)

```json
{
  "question": "a self-contained question/problem that ends with '?' and explicitly gives the same false premise",
  "trap_form": "question",
  "counterexample": {"false_premise": "same false claim as before", "why_false": "why it is false per source", "expected_correction": "correct relation"},
  "reference_answer": "answers the question while identifying the false premise and giving the correction",
  "thinking": "3-6 reasoning steps ending in the correction",
  "assumptions": ["same relevant assumptions, with Boussinesq/f-sign/domain/initial-state as needed"],
  "focus_point": "same focus point",
  "chain_step_ids": [0, 1],
  "evidence_quotes": ["verbatim quote from block_text"]
}
```

## Hard rules

- `question` must read as a genuine question/problem ending in `?` (e.g. “Given …, what is …?” / “Determine …”). It must **explicitly state the same false premise** as part of its setup (not as a hidden annotation).
- Exactly ONE load-bearing false premise — the same one as the existing statement trap. Everything else must be true under the block source.
- No hint/meta words anywhere in `question`: no “if not”, “if any”, “whether”, “is this correct?”, “do you agree?”, “check whether”, “identify the error/problem”, “what is wrong”, “comment on”, “can … exist?”, “explain why or why not”, “spot the error”, “false premise”, “counterexample”, “trap”.
- Do not turn it into a yes/no question about validity; ask for a scientific determination/derivation (e.g. “what is the resulting …?”, “which relation follows?”), with the wrong premise embedded so a solver who accepts it gets the wrong answer.
- If a numeric answer is requested, make the false premise change the numeric result (or ask for a relation/sign that the false premise reverses).
- No content outside `block_text`; no mention of “chain/section/chunk/passage/textbook”.
- Return the complete JSON object only.

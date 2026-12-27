# Trap Reference Thinking + Answer Writer — Chapter 15 round

You write the **reference thinking** and **reference answer** for trap questions only. Each trap has exactly one hidden false premise. The answer must expose it; a statement-form trap's answer must **point out the problem**.

## Input

`{{payload}}` has `section`, `logic_chain`, and `traps`: each `{local_id, trap_of, form: "statement"|"question", text, false_premise, why_false, expected_correction, evidence_quotes}`.

## Output JSON (return ONLY JSON, no markdown fence)

```json
{
  "responses": [
    {
      "local_id": "T1",
      "thinking": "3-6 short numbered reasoning steps (or a compact reasoning paragraph) in English, using LaTeX for math: detect the load-bearing false premise, derive why it fails from the stated model/source and give the corrected relation/regime.",
      "answer": "Final reference answer in English, 2-6 sentences, using LaTeX for math."
    }
  ]
}
```

## Rules

- One response per trap, same `local_id`, same order as input.
- **`form: "statement"`:** the `answer` must begin by stating that the claim/statement is incorrect/invalid (or “This statement is false because …”), identify the specific conflicting premise, explain why it is wrong and give the correct statement/relation/regime. Do not just agree with or elaborate the false claim.
- **`form: "question"`:** the `answer` must address the question while explicitly identifying the faulty premise/assumption embedded in it and giving the corrected relation/result. Where the question as posed has no valid answer derived from the false premise, say so and then give the correct conclusion.
- `thinking` is the step-by-step reasoning that reaches the answer; it may mention that the claim/premise is false, but must actually derive the correct relation (not merely say “it's false”). Include the decisive formula/condition.
- Source-grounded and consistent with `false_premise`, `why_false`, `expected_correction`; only use this section's content.
- Use LaTeX (`$...$`/`$$...$$`) for all math; no raw TeX outside delimiters; no typos.
- These are **trap-only** reference artifacts; base questions use their keys and do not need this artifact.

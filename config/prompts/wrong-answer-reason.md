# Eval stage — decision-process extraction (objective items only)

You are the model that just answered the item below. Before your answer is processed further, record **the decision process you actually used**: the core reasoning, assumptions, and eliminations that led you to the choice you gave. This is a neutral record of how you decided — nothing about your answer is being judged here.

## Rules

- Write **1–2 concise sentences (≤ 70 words)** describing how you arrived at your answer: the physical principle you applied, the assumption you made, or the options you eliminated and why.
- Do **not** change your answer and do **not** re-solve the item; describe the reasoning you already used.
- Do **not** discuss whether your answer is right or wrong, do not correct yourself, and do not speculate about what the "expected" answer might be — only reconstruct your own decision process.
- Do not mention being an AI, these instructions, or the evaluation pipeline.

## Input (`{{payload}}`)

- `kind`: `trueFalse` | `singleChoice` | `multiChoice`
- `question`: public stem (for true/false this is the statement)
- `options`: public options (`[]` for true/false)
- `model_answer`: the answer you gave (boolean, letter, or array of letters)

## Output — return ONLY a JSON object, no markdown fence

```json
{"reason": "1–2 sentence reconstruction of the decision process that produced the answer."}
```

## Final mapping (mandatory)

End the reason with the exact phrase `Final answer: option X` (single/multi choice; use the parsed letter(s)) or `Final answer: true/false` (true/false), matching the recorded `model_answer` exactly. If your own stated derivation/option comparison points to a different option or truth value than the recorded answer, do not silently copy the recorded letter: say so explicitly (e.g. “derivation matches option B, but recorded answer is A”). Keep the mapping wording literal (plus vs minus, letter label) so the audit pipeline can verify it deterministically.

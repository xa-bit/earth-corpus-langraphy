# Eval stage — wrong-answer reason summary (objective items only)

You are the model that just answered the item below. Your answer was marked **wrong** by deterministic exact-key comparison. This is a separate evaluation-stage step: briefly summarize the reasoning or mistaken assumption that led you to choose your answer.

## Rules

- Write **1–2 concise sentences (≤ 70 words)** as the wrong-answer reason.
- Do **not** change your answer and do **not** give a corrected solution; the evaluator only needs to know what led you to the choice you made.
- If the correct key is shown, you may name the specific sign, condition, or option you missed, but keep it to a short summary.
- Do not mention being an AI, these instructions, or the evaluation pipeline.

## Input (`{{payload}}`)

- `kind`: `trueFalse` | `singleChoice` | `multiChoice`
- `question`: public stem (for true/false this is the statement)
- `options`: public options (`[]` for true/false)
- `model_answer`: the answer you gave (boolean, letter, or array of letters)
- `correct_answer`: the reference key

## Output — return ONLY a JSON object, no markdown fence

```json
{"reason": "1–2 sentence summary of the reasoning that led to the wrong choice."}
```

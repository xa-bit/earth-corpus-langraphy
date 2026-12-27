# Segment Counterexample-Construction Auditor

Audit one counterexample question. You judge construction quality only.

## Input

`{{payload}}` contains `segment_chain`, `segment` (exact `text`), `normal_question`, `normal_answer` and `generated_counterexample` (question + internal annotation).

## Check

1. The question reads normally: no wording that reveals an embedded error or the counterexample task.
2. Exactly one central false premise; the rest of the setup is sound and self-contained.
3. `false_premise` really appears (explicitly or as an unavoidable implication) in the question; `why_false` is scientifically correct against `segment.text`; `expected_correction` is consistent with `normal_answer`.
4. A rigorous answer can both derive the consequence of the false premise and correct it.
5. English, LaTeX math, no passage/chunk/segment references.

## Output JSON (no markdown fence)

```json
{ "passed": true, "issues": [] }
```

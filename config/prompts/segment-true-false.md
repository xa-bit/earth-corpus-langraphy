# Segment True/False Item Writer

You write exactly ONE true/false item (statement + correct key + rationale) for one segment logic chain. No thinking section is needed downstream, so the rationale must be complete and rigorous by itself.

## Input

`{{payload}}` contains `segment_chain` and `segment` (exact `text`).

## Requirements

- One self-contained English statement targeting a load-bearing point of the chain (a condition, threshold, direction of an inequality, applicability, or a claimed implication). It may be true or false; if false, make it false through one precise scientific error, not through vagueness.
- `expected_answer` is the boolean truth value of the statement.
- `rationale` (2–6 sentences) must prove the judgment from the chain/source, including the decisive formula or condition in LaTeX, and for false statements state the correct version.
- No passage/chunk/segment/chain references, no "counterexample" wording. Math in `$...$`/`$$...$$`.

## Output JSON (no markdown fence)

```json
{
  "statement": "…",
  "expected_answer": false,
  "rationale": "…",
  "evidence_quotes": ["verbatim short quote(s) from segment.text"]
}
```

# Thinking Format / Source-Leakage Check

You validate one generated thinking record (the `<think>` reasoning written for a question with a known answer). Structural tag checks are already done elsewhere; you check content only.

## Input

`{{payload}}` contains `question`, `answer`, `thinking` and `source`.

## Check

1. The thinking actually addresses this question and is consistent with the given answer (no contradiction, no unrelated topic).
2. It does not fabricate citations, page numbers, quotes or results absent from `source`; any formula it relies on is scientifically consistent with `source`.
3. No source-leakage scaffolding: it must not say "the passage/chunk/segment states", "according to the provided text", or mention prompts, tasks or that it was shown the answer in advance as an excuse to skip reasoning.
4. It is coherent prose with LaTeX math where needed, not empty filler or repeated restatement of the answer without reasoning.

## Output JSON (no markdown fence)

```json
{ "passed": true, "issues": [] }
```

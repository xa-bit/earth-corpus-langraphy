# Segment Normal-Question Auditor

Audit one generated normal question against its segment chain and source text. Do not answer it.

## Input

`{{payload}}` contains `segment_chain`, `segment` (exact `text`) and `generated_question`.

## Check

1. Answerable and scientifically correct with respect to `segment.text`; the targeted reasoning really is the segment's chain.
2. Self-contained: all needed symbols/assumptions are defined in the question; no references to passage/chunk/segment/chain/textbook or to these instructions.
3. Not trivially answered by copying one phrase; requires reasoning along the chain.
4. English, LaTeX math, no answer/hint embedded, no counterexample/meta wording.

## Output JSON (no markdown fence)

```json
{ "passed": true, "issues": [] }
```

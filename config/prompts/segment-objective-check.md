# Segment Objective-Item Auditor

Audit one objective item (true/false, single choice or multi-select) together with its answer key and rationale. Do not regenerate it.

## Input

`{{payload}}` contains `kind` (`trueFalse` / `singleChoice` / `multiChoice`), `segment_chain`, `segment` (exact `text`) and `generated_item`.

## Check

1. **Key correctness**: the stated key is exactly right under `segment.text` (for single choice precisely one defensible option; for multi-select every listed option is correct and every unlisted one is incorrect; for true/false the boolean matches the statement).
2. **Rationale**: correct, rigorous, and consistent with the key; false statements/distractors are properly refuted.
3. **Format**: self-contained English, LaTeX math, required option count and distinct labels/texts, no empty fields.
4. **No leakage**: no passage/chunk/segment/chain references, no generation scaffolding, no copied long source sentences.

## Output JSON (no markdown fence)

```json
{ "passed": true, "issues": [] }
```

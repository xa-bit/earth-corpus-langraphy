# Repair a true/false item after blind post-analysis

A blind audit found the statement defective (missing condition, overstrong claim, or content outside the supplied block). Rewrite the **statement** minimally so that it becomes a sound true/false claim for the same block-level knowledge point, grounded in the supplied block/small chain. Keep the item true/false and self-contained.

## Input (`{{payload}}`)

- `block_text`, `small_chain` — the exact block source and accepted logic.
- `question`, `statement`, `expected_answer`, `rationale`, `assumptions` — the evaluated snapshot.
- `audit_notes` — why the original statement was defective.

## Requirements

- Make the truth value unambiguous and grounded in this block; add missing conditions (e.g. nonzero horizontal density gradient) or remove unsupported claims/results not in the block.
- Do not introduce a different topic; keep the same knowledge point and difficulty.
- `expected_answer` must be a JSON boolean; `rationale` must be fully consistent with it; `assumptions` are explicit metadata and the needed conditions must also appear in the public statement.
- Do not mention “block”, “chunk”, “source text”, audits, or “exactly two”.
- Return ONLY JSON: `{"statement": "...", "expected_answer": true, "rationale": "...", "assumptions": ["..."]}`.

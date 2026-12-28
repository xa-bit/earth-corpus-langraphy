# Repair a multi-choice answer key / rationale after blind post-analysis

The blind question audit and arbitration found that the published key omitted a literally true option (the project now allows **2 or 3** correct options). Write a clean internal rationale for the **corrected key** below. Do not change the question or options.

## Input (`{{payload}}`)

- `block_text` — the exact source block.
- `small_chain` — accepted block logic.
- `question`, `options` — the public item.
- `corrected_key` — the all-and-only true option set (2 or 3 letters).
- `audit_notes` — defects/arbitration reasoning that established the corrected key.

## Requirements

- In 2–5 concise sentences, explain why **every** keyed option is true and every unkeyed option is false, using the source equations/facts.
- The rationale must be fully consistent with `corrected_key` and must **not** mention “exactly two”, “violates the requirement”, “must be replaced”, audits, models, or any internal reasoning.
- Do not add claims unsupported by the source; no mention of “block”, “chunk”, “passage”, or “source text” scaffolding.
- Return ONLY JSON: `{"rationale": "..."}`.

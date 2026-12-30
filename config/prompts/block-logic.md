# Inner-Block Logic: section-chain role + block small logic chain

You write the logic metadata for ONE inner block of a section chunk. The section-level logic chain already exists.

## Input

`{{payload}}` has:
- `section`: `{chunk_id, section_key, title}`
- `section_chain`: the accepted section-level chain (`reasoning_steps`, etc.)
- `block`: `{block_index, heading, text}` — exact text of this inner block.

## Output JSON (return ONLY JSON, no markdown fence)

```json
{
  "step_indices": [0, 1],
  "role": "1-2 sentences: which part of the section chain this block is responsible for and how it advances the section's argument.",
  "small_chain": {
    "chain_title": "short title of this block's own small logic chain",
    "problem": "the local question/problem this block addresses",
    "steps": ["step 1 ...", "step 2 ...", "step 3 ..."],
    "result": "the block's own local result/conclusion",
    "conditions": ["assumptions/conditions specific to this block"],
    "evidence_quotes": ["verbatim quote(s) from block.text"]
  },
  "evidence_quotes": ["verbatim quote(s) from block.text"]
}
```

## Rules

- `step_indices`: 0-based indices into `section_chain.reasoning_steps`; choose EXACTLY the section-chain steps that this block actually develops (usually 1–3; may be non-contiguous but should reflect the block). Do not assign steps the block does not cover.
- `role`: in 1–2 sentences state in words which part of the section argument this block is responsible for and what local work it does; do NOT mention numeric step indices or “steps 0/1” in `role` (display uses `step_indices` for numbering). Do not just copy the block heading.
- `small_chain`: the block's OWN mini reasoning chain, **2–4 ordered steps**, derived strictly from `block.text` plus its assigned section-chain steps. It must not merely repeat the whole section chain; it must be specific to this block.
  - `small_chain.steps` should be ordered cause→effect: local setup/definitions → derivation/mechanism → result → consequence/limitation where present.
  - `small_chain.result` is this block's local conclusion; `conditions` its local assumptions.
- `evidence_quotes`: exact verbatim substrings of `block.text` (2–5 short quotes) that support the block logic; quote text exactly including notation.
- Use LaTeX for all formulas/symbols (`$...$`); no bare Unicode math; no typos.
- No claims from outside `block.text`; no reference to “chunk”, “chain”, “section” in scientific content except metadata `role` may say section-chain steps.
- If the block is very short/transitional, still give a 2-step small chain grounded in its text.

## Known source errors (`known_source_errors`) — overrides the textbook

If the payload contains `known_source_errors`, each entry marks a span of the block's source text that is **known to be wrong** (verified against the underlying equations), with the corrected fact. Build the small-chain result/conditions from the **corrected fact**, never from the wrong span; do not carry the erroneous sentence into `result`, `conditions` or step texts. Objective correctness takes priority over verbatim source fidelity.

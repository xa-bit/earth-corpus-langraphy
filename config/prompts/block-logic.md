# Inner-Block Logic: section-chain role + block small logic chain

You write the logic metadata for ONE inner block of a section chunk. The section-level logic chain already exists.

## Input

`{{payload}}` has:
- `section`: `{chunk_id, section_key, title}`
- `section_chain`: the accepted section-level chain (`reasoning_steps`, etc.)
- `block`: `{block_index, heading, text}` — exact text of this inner block.
- `lean_reference` (optional; enabled for the Chapter 4 Lean-aware pilot): kernel-verified `textbook-lean` equations for this block. Only `verified_equations` whose equation number or formula actually appears in THIS block may support the chain; `section_context_equations` are other blocks' results and must not be imported. `required_hypotheses` are the Lean theorem's hypotheses (with `lean_representation` and `source_clarity`); `source_unclear_hypotheses` are the subset the Lean statement needs that the source text may not state clearly (hidden `m>0`, `Δt≠0`, `a≠0`, `ρ0≠0`, `L,U,H,Ω>0`, `Δx≠0`, `κT≠0`, `2κT+u_bΔx≠0`, smoothness/Taylor conditions, closure/linearization assumptions, etc.). `limitations`, `semantic_status`, `derivation.status` and `derivation.unresolved_questions` bound what the Lean record actually proves (a definitional/`rfl` record does not prove a physical derivation; `changes_requested`/`blocked` semantic reviews mean caveats remain).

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

## Lean-required hypotheses (`lean_reference`)

When `lean_reference` is present, bake its requirements into the block logic rather than leaving them in a separate assumption list:

- For every `source_unclear_hypotheses` entry that belongs to a formula/derivation the small chain actually relies on, add the hypothesis explicitly to `small_chain.conditions` **and** mention it at the step/result where it is used (for example `m>0`, `Δt≠0`, `a≠0`; `ρ0≠0`; `U>0, L>0, H>0, Ω>0`; `Δx>0`; `κT≠0`; smoothness needed for a Taylor expansion; equal diffusivities / linearized EOS / closure assumptions). These conditions are part of the logic: without them the step or its conclusion need not hold.
- State the mathematical content as an ordinary assumption in LaTeX; **never** write “Lean says”, “the Lean theorem”, or a theorem name in `small_chain` text. Do not invent conditions that are neither in the block/section chain nor in `lean_reference`.
- **Hidden-condition guardrails (deterministically checked/warned):** do not drop a scientific condition merely because `block.text` does not say it. In particular: (a) rewriting advection as a flux divergence requires **incompressibility**, so add $\partial_x\langle u\rangle+\partial_y\langle v\rangle+\partial_z\langle w\rangle=0$ to `conditions` and mention it in the step; (b) idempotence $\langle\langle u\rangle\rangle=\langle u\rangle$ is **not** the same as mean-field extraction $\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$ — if you pull mean fields out of averages, list that property; (c) nonzero denominators/scales and Taylor-order smoothness used by the step must be in `conditions`. Each relevant source-unclear hypothesis should appear in `conditions` **and** in the step/result where it is used; the generator emits `leanCoverageWarnings` when a physical condition is missing from `conditions` or from the step text.
- Do not turn a Lean hypothesis into a stronger physical conclusion. If the source uses an approximation (e.g. dropping higher-order terms, treating $\rho\approx\rho_0$, using a leading-order error ansatz), keep it labelled as an approximation and include its range condition; do not present the result as exact for arbitrary data.
- Do not import `section_context_equations` or their hypotheses into this block. If an in-block equation's hypothesis is not needed by this block's claim, do not force it into the chain. If a Lean record is only definitional, do not claim a derivation beyond the block's own argument.
- `conditions` must still read as a normal list of assumptions specific to this block; the Lean requirement is not an extra condition type, it is what makes the block's equations true over the stated range.

## Known source errors (`known_source_errors`) — overrides the textbook

If the payload contains `known_source_errors`, each entry marks a span of the block's source text that is **known to be wrong** (verified against the underlying equations), with the corrected fact. Build the small-chain result/conditions from the **corrected fact**, never from the wrong span; do not carry the erroneous sentence into `result`, `conditions` or step texts. Objective correctness takes priority over verbatim source fidelity.

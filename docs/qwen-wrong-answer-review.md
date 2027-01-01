# Stage 2 — Qwen4 wrong-answer confirmation (after DS clean gate)

Eval: `section-ch1-4-13-16-block-qa-final-v1` · model under review: `qwen4` · independent auditor: `deepseek-v4.1-flash` · generated: 2027-01-01T19:04:42.221Z

**Gate:** DS clean = **yes** (question=0, both=0, unclassified=0, stale=0; DS conflicts arbitrated to model: 14).

## Result

- Qwen wrong answers: **382** (error rows: 0)
- Confirmed LLM errors: **382** (reused from DS clean audit: 160; independently reviewed: 222)
- Not confirmed / returned to DS loop: **0**
- All Qwen wrong answers are LLM errors: **yes**

## Confirmed LLM errors (first 8)

- `Introduction to Geophysical Fluid Dynamics::c1::qb1::base1::mc` — llm_wrong_answer · independent_review · parsed `["A","C"]` vs key `["A","C","D"]` — Solving from the source block: A is true (liquids and gases are both encompassed), C is true (only larger-scale motions are in scope), and D is true (the text explicitly assigns river flow, upper-ocean microturbulence, and cloud convection to hydrology, oceano
- `Introduction to Geophysical Fluid Dynamics::c2::qb1::base1::mc` — llm_wrong_answer · independent_review · parsed `["A","C"]` vs key `["A","B","C"]` — The stem asks which options are given as reasons that the fluid motions are of vital importance and their understanding a necessity. The source block supports A (life support), B (weather vagaries have baffled scientists and laypersons since times immemorial),
- `Introduction to Geophysical Fluid Dynamics::c2::qb1::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","C"]` vs key `["A","B","C"]` — The source states verbatim that warning systems are useful only if sufficiently dense observing systems are implemented, fast prediction capabilities are available, and efficient flow of information is ensured, so the complete true set is A, B, and C. Qwen's p
- `Introduction to Geophysical Fluid Dynamics::c2::qb1::base3::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","B"]` vs key `["A","B","C"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c3::qb1::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","C"]` vs key `["A","B"]` — The source states the two rotation-induced terms are the Coriolis and centrifugal forces (A true), that the centrifugal force is the more palpable (B true), that the centrifugal force plays no role while the Coriolis force is the crucial factor (C false, D fal
- `Introduction to Geophysical Fluid Dynamics::c3::qb1::base3::mc` — llm_wrong_answer · independent_review · parsed `["A","B"]` vs key `["A","B","D"]` — Solving from the block: A is a direct quote, B is a direct quote, C contradicts the text (particles along the same vertical evolve in concert and retain alignment), and D is a direct quote about dye streaks shearing into spiral sheets within a few rotations. T
- `Introduction to Geophysical Fluid Dynamics::c3::qb2::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","C"]` vs key `["A","B","C"]` — Solving from the source block, A, B, and C are all literally stated: stratification arises from fluids of different densities, gravity lowers the heaviest and raises the lightest, and equilibrium is stably stratified vertically stacked horizontal layers; D con
- `Introduction to Geophysical Fluid Dynamics::c3::qb2::base4::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","C"]` vs key `["A","B","C"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.


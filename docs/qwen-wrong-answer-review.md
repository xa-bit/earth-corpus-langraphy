# Stage 2 — Qwen4 wrong-answer confirmation (after DS clean gate)

Eval: `section-ch1-4-13-16-block-qa-final-v1` · model under review: `qwen4` · independent auditor: `deepseek-v4.1-flash` · generated: 2027-01-01T16:50:42.235Z

**Gate:** DS clean = **yes** (question=0, both=0, unclassified=0, stale=0; DS conflicts arbitrated to model: 15).

## Result

- Qwen wrong answers: **407** (error rows: 0)
- Confirmed LLM errors: **407** (reused from DS clean audit: 174; independently reviewed: 233)
- Not confirmed / returned to DS loop: **0**
- All Qwen wrong answers are LLM errors: **yes**

## Confirmed LLM errors (first 8)

- `Introduction to Geophysical Fluid Dynamics::c1::qb1::base1::mc` — llm_wrong_answer · independent_review · parsed `["A","C"]` vs key `["A","C","D"]` — Solving from the source block: A is true (liquids and gases are both encompassed), B is false (a scale restriction is explicitly imposed), C is true (only larger-scale motions fall within scope), and D is true (the text explicitly assigns river flow, upper-oce
- `Introduction to Geophysical Fluid Dynamics::c2::qb1::base1::mc` — llm_wrong_answer · independent_review · parsed `["A","C"]` vs key `["A","B","C"]` — The stem asks which statements are given as reasons that these fluid motions are of vital importance and their understanding a necessity. The source block explicitly offers three such grounds: life would not be sustained without atmosphere and oceans (A), weat
- `Introduction to Geophysical Fluid Dynamics::c2::qb1::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","C"]` vs key `["A","B","C"]` — The source explicitly states that warning systems are useful only if sufficiently dense observing systems are implemented, fast prediction capabilities are available, and efficient flow of information is ensured, so the complete true set is A, B, and C. The ke
- `Introduction to Geophysical Fluid Dynamics::c2::qb1::base3::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","B"]` vs key `["A","B","C"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c3::qb1::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","C"]` vs key `["A","B"]` — The source states the two rotation-induced terms are the Coriolis and centrifugal forces (A true), that the centrifugal force is the more palpable (B true), that the centrifugal force plays no role while the Coriolis force is crucial (C false, D false). The ke
- `Introduction to Geophysical Fluid Dynamics::c3::qb1::base3::mc` — llm_wrong_answer · independent_review · parsed `["A","B"]` vs key `["A","B","D"]` — Solving from the block: A is stated verbatim, B is stated verbatim, C contradicts the text (particles along the same vertical evolve in concert and retain alignment), and D is stated verbatim (dye forms vertical streaks that shear laterally into spiral sheets
- `Introduction to Geophysical Fluid Dynamics::c3::qb2::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","C"]` vs key `["A","B","C"]` — The source states directly that gravity 'tends to lower the heaviest fluid and to raise the lightest,' so B is a verbatim true statement about the gravitational sorting that produces stratification; A and C are also verbatim true, and D contradicts the 'vertic
- `Introduction to Geophysical Fluid Dynamics::c3::qb2::base4::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","C"]` vs key `["A","B","C"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.


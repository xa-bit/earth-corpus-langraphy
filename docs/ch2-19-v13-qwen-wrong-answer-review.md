# Stage 2 — Qwen4 wrong-answer confirmation (after DS clean gate)

> Scope: chapter(s) 1 (Introduction) excluded from this review; 2491 questions in scope.

Eval: `section-ch2-19-benchmark-eval-v13` · model under review: `qwen4` · independent auditor: `deepseek-v4.1-flash` · generated: 2027-01-02T12:41:31.539Z

**Gate:** DS clean = **yes** (question=0, both=0, unclassified=0, stale=0; DS conflicts arbitrated to model: 33).

## Result

- Qwen wrong answers: **496** (error rows: 0)
- Confirmed LLM errors: **496** (reused from DS clean audit: 177; independently reviewed: 319)
- Not confirmed / returned to DS loop: **0**
- All Qwen wrong answers are LLM errors: **yes**

## Confirmed LLM errors (first 8)

- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — From the source, i = I cosΩt + J sinΩt and j = -I sinΩt + J cosΩt; inverting this rotation gives I = i cosΩt - j sinΩt and J = i sinΩt + j cosΩt, which is exactly option B. Option A is the forward rotation (expressing i,j in terms of I,J), so the key B is corr
- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","C","D"]` vs key `["A","B","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::mc` — llm_wrong_answer · independent_review · parsed `["C","D"]` vs key `["A","C","D"]` — For CCW rotation, the entraining velocity is Ω×r = (-Ωy, +Ωx), so U = u - Ωy and V = v + Ωx, matching the source's Eq. (2.7); D is the stated interpretation. The true set is therefore {A, C, D}, exactly the project key. Qwen's parsed answer {C, D} omits the tr
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base2::tf` — llm_wrong_answer · independent_review · parsed `false` vs key `true` — Differentiating the coordinate relations twice gives exactly the stated expressions: a = (X''cosΩt + Y''sinΩt) + 2ΩV − Ω²x and b = (−X''sinΩt + Y''cosΩt) − 2ΩU − Ω²y, matching eqs. (2.8a,b) in the source block. The key (True) is correct. Qwen's reasoning inver
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","B"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb4::tf` — llm_wrong_answer · ds_clean_audit · parsed `false` vs key `true` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c15::qb2::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","D"]` vs key `["A","B","D"]` — Solving from the block: the trajectory is a circle of radius V/|f|, turning clockwise for f>0 and counterclockwise for f<0 (A true); T_p = 2π/f = π/Ω = T_a/2 (B true); the center (x0,y0) is an arbitrary integration constant (D true); and the particle is not at
- `Introduction to Geophysical Fluid Dynamics::c15::qb3::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C"]` vs key `["A","B","C"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.


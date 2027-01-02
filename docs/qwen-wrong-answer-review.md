# Stage 2 — Qwen4 wrong-answer confirmation (after DS clean gate)

> Scope: chapter(s) 1 (Introduction) excluded from this review; 2491 questions in scope.

Eval: `section-ch2-19-benchmark-eval-v11` · model under review: `qwen4` · independent auditor: `deepseek-v4.1-flash` · generated: 2027-01-02T10:01:07.562Z

**Gate:** DS clean = **yes** (question=0, both=0, unclassified=0, stale=0; DS conflicts arbitrated to model: 40).

## Result

- Qwen wrong answers: **518** (error rows: 0)
- Confirmed LLM errors: **518** (reused from DS clean audit: 178; independently reviewed: 340)
- Not confirmed / returned to DS loop: **0**
- All Qwen wrong answers are LLM errors: **yes**

## Confirmed LLM errors (first 8)

- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — Solving from the source block: i = I cosΩt + J sinΩt and j = −I sinΩt + J cosΩt, so inverting the rotation gives I = i cosΩt − j sinΩt and J = i sinΩt + j cosΩt, which is exactly option B (Eq. 2.2a–b). The key B is correct and unique; A is the forward rotation
- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","C","D"]` vs key `["A","B","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — For counterclockwise rotation, Ω×r = (-Ωy, Ωx), so the absolute velocity in the rotating basis is U = u - Ωy and V = v + Ωx, i.e. option B, matching the source Eq. (2.7) and the key. Qwen's own reasoning correctly derived (-Ωy, Ωx) but then mislabeled it as op
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C","D"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","B"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb4::tf` — llm_wrong_answer · independent_review · parsed `false` vs key `true` — Solving from the source: differentiating the rotating-frame coordinate relations twice gives a = A + 2ΩV − Ω²x and b = B − 2ΩU − Ω²y; substituting U = u − Ωy and V = v + Ωx and solving for A, B yields exactly A = a − 2Ωv − Ω²x and B = b + 2Ωu − Ω²y, so the sta
- `Introduction to Geophysical Fluid Dynamics::c15::qb2::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","D"]` vs key `["A","B","D"]` — Solving from the source: the velocity solution gives clockwise turning for f>0 and counterclockwise for f<0 (A true); the inertial period is T_p=2π/f=π/Ω, exactly half the ambient period T_a=2π/Ω (B true); the orbit center (x0,y0) is an arbitrary integration c
- `Introduction to Geophysical Fluid Dynamics::c15::qb3::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C"]` vs key `["A","B","C"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.


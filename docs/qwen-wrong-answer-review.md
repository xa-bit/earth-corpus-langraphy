# Stage 2 — Qwen4 wrong-answer confirmation (after DS clean gate)

> Scope: chapter(s) 1 (Introduction) excluded from this review; 1366 questions in scope.

Eval: `section-ch2-9-benchmark-eval-v4` · model under review: `qwen4` · independent auditor: `deepseek-v4.1-flash` · generated: 2027-01-02T02:15:49.152Z

**Gate:** DS clean = **yes** (question=0, both=0, unclassified=0, stale=0; DS conflicts arbitrated to model: 12).

## Result

- Qwen wrong answers: **241** (error rows: 0)
- Confirmed LLM errors: **241** (reused from DS clean audit: 68; independently reviewed: 173)
- Not confirmed / returned to DS loop: **0**
- All Qwen wrong answers are LLM errors: **yes**

## Confirmed LLM errors (first 8)

- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — From the source, i = I cosΩt + J sinΩt and j = -I sinΩt + J cosΩt; inverting this rotation gives I = i cosΩt - j sinΩt and J = i sinΩt + j cosΩt, exactly option B. Option A is the forward rotation (expressing i,j in terms of I,J), so the key is correct and uni
- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","C","D"]` vs key `["A","B","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — For counterclockwise rotation, the entraining velocity is Ω×r = (-Ωy, Ωx), so the absolute velocity components in the rotating basis are U = u - Ωy and V = v + Ωx, i.e. option B. The key is correct and the item is unambiguous. Qwen's parsed answer A reverses b
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C","D"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","B"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb4::tf` — llm_wrong_answer · independent_review · parsed `false` vs key `true` — Solving from the source: differentiating the rotating-frame coordinate relations twice gives a = A + 2ΩV − Ω²x and b = B − 2ΩU − Ω²y; substituting U = u − Ωy and V = v + Ωx and solving for A, B yields exactly A = a − 2Ωv − Ω²x and B = b + 2Ωu − Ω²y, so the sta
- `Introduction to Geophysical Fluid Dynamics::c15::qb2::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","D"]` vs key `["A","B","D"]` — The source block explicitly gives T_p = 2π/f = π/Ω, which is half the ambient period T_a = 2π/Ω, so B is true; A and D are also directly supported, while C is false. The key {A, B, D} is therefore correct. Qwen's parsed answer {A, D} omits the true option B, a
- `Introduction to Geophysical Fluid Dynamics::c15::qb3::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C"]` vs key `["A","B","C"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.


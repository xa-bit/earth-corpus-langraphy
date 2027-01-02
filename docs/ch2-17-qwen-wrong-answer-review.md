# Stage 2 — Qwen4 wrong-answer confirmation (after DS clean gate)

> Scope: chapter(s) 1 (Introduction) excluded from this review; 2176 questions in scope.

Eval: `section-ch2-17-benchmark-eval-v10` · model under review: `qwen4` · independent auditor: `deepseek-v4.1-flash` · generated: 2027-01-02T09:04:56.130Z

**Gate:** DS clean = **yes** (question=0, both=0, unclassified=0, stale=0; DS conflicts arbitrated to model: 33).

## Result

- Qwen wrong answers: **447** (error rows: 0)
- Confirmed LLM errors: **447** (reused from DS clean audit: 151; independently reviewed: 296)
- Not confirmed / returned to DS loop: **0**
- All Qwen wrong answers are LLM errors: **yes**

## Confirmed LLM errors (first 8)

- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — From the source, i = I cosΩt + J sinΩt and j = −I sinΩt + J cosΩt; inverting this rotation by +Ωt gives I = i cosΩt − j sinΩt and J = i sinΩt + j cosΩt, exactly option B, so the key is correct and unique. Qwen's parsed answer A is the forward rotation (express
- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","C","D"]` vs key `["A","B","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — Solving from the source block: U = u - Ωy and V = v + Ωx (eq. 2.7), i.e. absolute velocity = relative velocity + Ω×r with Ω×r = (-Ωy, Ωx) for counterclockwise rotation, so option B is the unique correct key. Qwen's own reasoning text correctly derives (-Ωy, Ωx
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C","D"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","B"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb4::tf` — llm_wrong_answer · independent_review · parsed `false` vs key `true` — Solving from the source: differentiating the rotating-basis relations twice gives a = A + 2ΩV − Ω²x and b = B − 2ΩU − Ω²y; substituting U = u − Ωy, V = v + Ωx and solving for A, B yields exactly A = a − 2Ωv − Ω²x and B = b + 2Ωu − Ω²y, so the statement is true
- `Introduction to Geophysical Fluid Dynamics::c15::qb2::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","D"]` vs key `["A","B","D"]` — The source block explicitly gives T_p = 2π/f = π/Ω, which is half the ambient period T_a = 2π/Ω, so B is true; A and D are also directly supported, and C is false. The key {A, B, D} is therefore correct. Qwen's parsed answer {A, D} omits the true option B, and
- `Introduction to Geophysical Fluid Dynamics::c15::qb3::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C"]` vs key `["A","B","C"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.


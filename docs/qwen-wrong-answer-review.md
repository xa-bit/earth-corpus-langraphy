# Stage 2 — Qwen4 wrong-answer confirmation (after DS clean gate)

> Scope: chapter(s) 1 (Introduction) excluded from this review; 1675 questions in scope.

Eval: `section-ch2-12-benchmark-eval-v7` · model under review: `qwen4` · independent auditor: `deepseek-v4.1-flash` · generated: 2027-01-02T03:46:34.992Z

**Gate:** DS clean = **yes** (question=0, both=0, unclassified=0, stale=0; DS conflicts arbitrated to model: 19).

## Result

- Qwen wrong answers: **307** (error rows: 0)
- Confirmed LLM errors: **307** (reused from DS clean audit: 89; independently reviewed: 218)
- Not confirmed / returned to DS loop: **0**
- All Qwen wrong answers are LLM errors: **yes**

## Confirmed LLM errors (first 8)

- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — Solving from the source: i = I cosΩt + J sinΩt and j = −I sinΩt + J cosΩt, so inverting the rotation gives I = i cosΩt − j sinΩt and J = i sinΩt + j cosΩt, which is exactly option B (Eq. 2.2a–b). Option A is the forward rotation (i,j in terms of I,J), not the 
- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","C","D"]` vs key `["A","B","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — For counterclockwise rotation, the entraining velocity is Ω×r = (-Ωy, Ωx), so the absolute velocity in the rotating basis is U = u - Ωy and V = v + Ωx, i.e. option B. The key is correct and the item is unambiguous. Qwen's parsed answer A reverses both signs; i
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C","D"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","B"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb4::tf` — llm_wrong_answer · independent_review · parsed `false` vs key `true` — The source block explicitly derives A = a − 2Ωv − Ω²x and B = b + 2Ωu − Ω²y for a counterclockwise rotating frame, so the statement is true. Qwen applied the inertial-frame form a_abs = a_rel + 2Ω×v_rel + Ω×(Ω×r) without accounting for the sign convention of t
- `Introduction to Geophysical Fluid Dynamics::c15::qb2::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","D"]` vs key `["A","B","D"]` — The source block explicitly states T_p = 2π/f = π/Ω, which is half the ambient period T_a = 2π/Ω, so B is true; A and D are also true per the text, and C is false. The key {A, B, D} is therefore correct. Qwen's parsed answer {A, D} omits the true option B, and
- `Introduction to Geophysical Fluid Dynamics::c15::qb3::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C"]` vs key `["A","B","C"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.


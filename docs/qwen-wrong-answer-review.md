# Stage 2 — Qwen4 wrong-answer confirmation (after DS clean gate)

> Scope: chapter(s) 1 (Introduction) excluded from this review; 1807 questions in scope.

Eval: `section-ch2-13-benchmark-eval-v8` · model under review: `qwen4` · independent auditor: `deepseek-v4.1-flash` · generated: 2027-01-02T04:45:01.330Z

**Gate:** DS clean = **yes** (question=0, both=0, unclassified=0, stale=0; DS conflicts arbitrated to model: 21).

## Result

- Qwen wrong answers: **336** (error rows: 0)
- Confirmed LLM errors: **336** (reused from DS clean audit: 101; independently reviewed: 235)
- Not confirmed / returned to DS loop: **0**
- All Qwen wrong answers are LLM errors: **yes**

## Confirmed LLM errors (first 8)

- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — Solving from the source: i = I cosΩt + J sinΩt and j = −I sinΩt + J cosΩt, so inverting the rotation gives I = i cosΩt − j sinΩt and J = i sinΩt + j cosΩt, exactly option B. The key is correct and the item is unambiguous. Qwen selected A, which is the forward 
- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","C","D"]` vs key `["A","B","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — For counterclockwise rotation, the entraining velocity is Ω×r = (-Ωy, Ωx), so the absolute velocity in the rotating basis is U = u - Ωy and V = v + Ωx, i.e. option B, matching the source equation (2.7) and the key. Qwen's own reasoning correctly derived (-Ωy, 
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C","D"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","B"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb4::tf` — llm_wrong_answer · independent_review · parsed `false` vs key `true` — The source block explicitly derives A = a − 2Ωv − Ω²x and B = b + 2Ωu − Ω²y for a counterclockwise rotating frame, so the statement is true and the key is correct. Qwen applied the inertial-frame form a_abs = a_rel + 2Ω×v_rel + Ω×(Ω×r) without accounting for t
- `Introduction to Geophysical Fluid Dynamics::c15::qb2::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","D"]` vs key `["A","B","D"]` — Recomputing from the source: the inertial circle has radius V/|f|, the particle turns opposite to the ambient rotation (A true), and T_p = 2π/f = π/Ω = T_a/2 (B true), while the orbit center is an arbitrary integration constant (D true) and the particle is not
- `Introduction to Geophysical Fluid Dynamics::c15::qb3::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C"]` vs key `["A","B","C"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.


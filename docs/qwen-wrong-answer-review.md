# Stage 2 — Qwen4 wrong-answer confirmation (after DS clean gate)

> Scope: chapter(s) 1 (Introduction) excluded from this review; 1135 questions in scope.

Eval: `section-ch2-8-benchmark-eval-v3` · model under review: `qwen4` · independent auditor: `deepseek-v4.1-flash` · generated: 2027-01-02T01:41:58.675Z

**Gate:** DS clean = **yes** (question=0, both=0, unclassified=0, stale=0; DS conflicts arbitrated to model: 11).

## Result

- Qwen wrong answers: **189** (error rows: 0)
- Confirmed LLM errors: **189** (reused from DS clean audit: 54; independently reviewed: 135)
- Not confirmed / returned to DS loop: **0**
- All Qwen wrong answers are LLM errors: **yes**

## Confirmed LLM errors (first 8)

- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — From the source, i = I cosΩt + J sinΩt and j = −I sinΩt + J cosΩt; inverting this rotation by +Ωt gives I = i cosΩt − j sinΩt and J = i sinΩt + j cosΩt, i.e. option B, exactly as the key states. Option A is the forward rotation (expressing i, j in terms of I, 
- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","C","D"]` vs key `["A","B","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — For counterclockwise rotation, the entraining velocity is Ω×r = (-Ωy, Ωx), so the absolute velocity in the rotating basis is U = u - Ωy and V = v + Ωx, i.e. option B, matching the source equation (2.7) and the key. Qwen's own reasoning correctly derived (-Ωy, 
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C","D"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","B"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb4::tf` — llm_wrong_answer · independent_review · parsed `false` vs key `true` — The source block explicitly derives A = a − 2Ωv − Ω²x and B = b + 2Ωu − Ω²y for a counterclockwise-rotating frame, so the statement is true and the key is correct. Qwen applied the standard formula a_abs = a_rel + 2Ω×v_rel + Ω×(Ω×r) but mis-signed the Coriolis
- `Introduction to Geophysical Fluid Dynamics::c15::qb2::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","D"]` vs key `["A","B","D"]` — The source block states T_p = 2π/f = π/Ω, exactly half the ambient period T_a = 2π/Ω, so B is true; A and D are also directly supported, and C is false. The key {A, B, D} is therefore correct. Qwen's parsed answer {A, D} omits the true option B, and its reason
- `Introduction to Geophysical Fluid Dynamics::c15::qb3::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C"]` vs key `["A","B","C"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.


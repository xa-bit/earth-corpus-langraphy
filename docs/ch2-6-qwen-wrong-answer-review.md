# Stage 2 — Qwen4 wrong-answer confirmation (after DS clean gate)

> Scope: chapter(s) 1 (Introduction) excluded from this review; 787 questions in scope.

Eval: `section-ch2-6-benchmark-eval-v2` · model under review: `qwen4` · independent auditor: `deepseek-v4.1-flash` · generated: 2027-01-02T01:26:29.232Z

**Gate:** DS clean = **yes** (question=0, both=0, unclassified=0, stale=0; DS conflicts arbitrated to model: 9).

## Result

- Qwen wrong answers: **113** (error rows: 0)
- Confirmed LLM errors: **113** (reused from DS clean audit: 28; independently reviewed: 85)
- Not confirmed / returned to DS loop: **0**
- All Qwen wrong answers are LLM errors: **yes**

## Confirmed LLM errors (first 8)

- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — Solving from the source block: i = I cosΩt + J sinΩt and j = −I sinΩt + J cosΩt, so inverting the rotation gives I = i cosΩt − j sinΩt and J = i sinΩt + j cosΩt, i.e. option B, matching the project key. Option A is the forward rotation (expressing i, j in term
- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","C","D"]` vs key `["A","B","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — For counterclockwise rotation, the entraining velocity is Ω×r = (-Ωy, Ωx), so the absolute velocity in the rotating basis is U = u - Ωy and V = v + Ωx, confirming option B. Qwen's own reasoning correctly derives (-Ωy, Ωx) but then selects option A, which rever
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C","D"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","B"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb4::tf` — llm_wrong_answer · independent_review · parsed `false` vs key `true` — Solving from the source: differentiating the rotating-basis relations gives a = A + 2ΩV − Ω²x and b = B − 2ΩU − Ω²y; substituting U = u − Ωy, V = v + Ωx and solving yields A = a − 2Ωv − Ω²x and B = b + 2Ωu − Ω²y, exactly as stated, so the key (True) is correct
- `Introduction to Geophysical Fluid Dynamics::c15::qb2::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","D"]` vs key `["A","B","D"]` — The source gives T_p = 2π/f = π/Ω, exactly half the ambient period T_a = 2π/Ω, so B is true; A and D are also true, while C is false. The key {A, B, D} is therefore correct. Qwen's parsed answer {A, D} omits the true option B because it misapplied the inertial
- `Introduction to Geophysical Fluid Dynamics::c15::qb3::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C"]` vs key `["A","B","C"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.


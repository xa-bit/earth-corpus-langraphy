# Stage 2 — Qwen4 wrong-answer confirmation (after DS clean gate)

> Scope: chapter(s) 1 (Introduction) excluded from this review; 1564 questions in scope.

Eval: `section-ch2-11-benchmark-eval-v6` · model under review: `qwen4` · independent auditor: `deepseek-v4.1-flash` · generated: 2027-01-02T03:02:10.354Z

**Gate:** DS clean = **yes** (question=0, both=0, unclassified=0, stale=0; DS conflicts arbitrated to model: 18).

## Result

- Qwen wrong answers: **286** (error rows: 0)
- Confirmed LLM errors: **286** (reused from DS clean audit: 81; independently reviewed: 205)
- Not confirmed / returned to DS loop: **0**
- All Qwen wrong answers are LLM errors: **yes**

## Confirmed LLM errors (first 8)

- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — Solving the inverse rotation from i = I cosΩt + J sinΩt, j = −I sinΩt + J cosΩt gives I = i cosΩt − j sinΩt and J = i sinΩt + j cosΩt, exactly option B, matching the source Eq. 2.2 and the project key. Option A is the forward rotation (i,j in terms of I,J), no
- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","C","D"]` vs key `["A","B","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — For counterclockwise rotation, the entraining velocity is Ω×r = (-Ωy, Ωx), so the absolute velocity in the rotating basis is U = u - Ωy and V = v + Ωx, i.e. option B, matching the source Eq. (2.7) and the key. Qwen's own reasoning correctly derived (-Ωy, Ωx) b
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C","D"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","B"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb4::tf` — llm_wrong_answer · independent_review · parsed `false` vs key `true` — Solving from the source: differentiating the rotating-frame coordinate relations twice gives a = A + 2ΩV − Ω²x and b = B − 2ΩU − Ω²y; substituting U = u − Ωy and V = v + Ωx yields A = a − 2Ωv − Ω²x and B = b + 2Ωu − Ω²y, exactly as stated, so the statement is 
- `Introduction to Geophysical Fluid Dynamics::c15::qb2::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","D"]` vs key `["A","B","D"]` — Recomputing from the source: the inertial circle has radius V/|f| and period T_p = 2π/|f| = 2π/(2|Ω|) = π/|Ω|, which is exactly half the ambient period T_a = 2π/|Ω|, so B is true; A (right turn for f>0, left for f<0) and D (arbitrary orbit center) are also tru
- `Introduction to Geophysical Fluid Dynamics::c15::qb3::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C"]` vs key `["A","B","C"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.


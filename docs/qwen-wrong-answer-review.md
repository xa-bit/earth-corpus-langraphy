# Stage 2 — Qwen4 wrong-answer confirmation (after DS clean gate)

> Scope: chapter(s) 1 (Introduction) excluded from this review; 2005 questions in scope.

Eval: `section-ch2-14-benchmark-eval-v9` · model under review: `qwen4` · independent auditor: `deepseek-v4.1-flash` · generated: 2027-01-02T05:35:03.117Z

**Gate:** DS clean = **yes** (question=0, both=0, unclassified=0, stale=0; DS conflicts arbitrated to model: 24).

## Result

- Qwen wrong answers: **381** (error rows: 0)
- Confirmed LLM errors: **381** (reused from DS clean audit: 119; independently reviewed: 262)
- Not confirmed / returned to DS loop: **0**
- All Qwen wrong answers are LLM errors: **yes**

## Confirmed LLM errors (first 8)

- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — Solving from the source: i = I cosΩt + J sinΩt and j = −I sinΩt + J cosΩt, so inverting the rotation gives I = i cosΩt − j sinΩt and J = i sinΩt + j cosΩt, exactly option B. Option A is the forward rotation (expressing i, j in terms of I, J), not the inverse, 
- `Introduction to Geophysical Fluid Dynamics::c13::qb2::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","C","D"]` vs key `["A","B","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::sc` — llm_wrong_answer · independent_review · parsed `"A"` vs key `"B"` — Solving from the source block: U = u - Ωy and V = v + Ωx (eq. 2.7), so option B is the unique correct answer and the key is right. Qwen's own reasoning correctly derived Ω×r = (-Ωy, Ωx) but then mislabeled that as option A, whose text is U = u + Ωy, V = v - Ωx
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C","D"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb3::base2::mc` — llm_wrong_answer · ds_clean_audit · parsed `["A","B"]` vs key `["A","C","D"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.
- `Introduction to Geophysical Fluid Dynamics::c13::qb4::tf` — llm_wrong_answer · independent_review · parsed `false` vs key `true` — The source block explicitly derives A = a − 2Ωv − Ω²x and B = b + 2Ωu − Ω²y for a counterclockwise rotating frame, and the statement reproduces these exactly, so the key (True) is correct. Qwen applied the standard formula with the opposite sign convention for
- `Introduction to Geophysical Fluid Dynamics::c15::qb2::base2::mc` — llm_wrong_answer · independent_review · parsed `["A","D"]` vs key `["A","B","D"]` — The source block explicitly gives T_p = 2π/f = π/Ω, which is half the ambient period T_a = 2π/Ω, so B is true; A and D are also directly supported, and C is false. The key {A, B, D} is therefore correct. Qwen's parsed answer {A, D} omits the true option B, and
- `Introduction to Geophysical Fluid Dynamics::c15::qb3::mc` — llm_wrong_answer · ds_clean_audit · parsed `["C"]` vs key `["A","B","C"]` — DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error.


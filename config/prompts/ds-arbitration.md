# DS post-analysis step 3 — independent arbitration of a disputed item

You are the **tie-breaking arbiter** for an objective physics item where the first-pass audits disagree or a key/question inconsistency was detected. Ignore both audits’ conclusions until you have solved the item yourself from the source.

## Input (`{{payload}}`)

- `section_key`, `section_title`, `block_heading`, `block_text`, `small_chain` — exact block source (ground truth for grounding).
- `item` — the **evaluated snapshot** (`kind`, `question`, `statement?`, `options`, `expected_answer`/`expected_key`, `referenceAnswer`, `assumptions`).
- `parsed_model_answer` — DeepSeek’s exact final answer (boolean / letter / array). The model’s **reasoning is not evidence of correctness**.
- `first_pass_question_audit`, `first_pass_answer_audit`, `question_critic` — the earlier stages, for context only.
- `disagreement` — short description of why arbitration was triggered.

## Required arbitration

1. Solve the item from the literal wording + stated assumptions + source block. Do the algebra/steps explicitly. **Do not defer to the project key or to the source’s imprecise wording.** For true/false, check stated boundary values; for multi-choice, evaluate every option and require an exact set.
2. Decide the **correct answer** (`true`/`false`, a letter, or array of letters), or `null` if the item is genuinely ambiguous/defective and has no unique answer.
3. Decide whether the **item/key is materially defective** (wrong/incomplete key, unstated constant/assumption, undefined notation, overstrong equivalence/always, quantitative result outside the block, etc.).
4. Compare the model’s exact `parsed_model_answer` with the correct answer (or, for a defective item, decide whether the model’s answer is still wrong, or a defensible reading).
5. Output `ds_answer_status`: `"correct"` | `"incorrect"` | `"defensible"`.

Return ONLY JSON:
```json
{
  "correct_answer": null,
  "question_valid": true,
  "question_defect": "",
  "ds_answer_status": "incorrect",
  "corrected_key": null,
  "confidence": "high",
  "reason": "2–6 sentences with the decisive derivation and comparison.",
  "suggested_fix": ""
}
```
- If the item is defective, set `question_valid: false` and describe the defect concretely in `question_defect`; give `corrected_key` if a repaired key exists.
- `ds_answer_status` compares the exact model answer against the literal item, not against the model’s prose.

## Round-2 tie-breaking rules (decisive)

- **Sufficient conditions vs strongest/uniform.** If the stem asks which condition/pair is *sufficient*, any option that is sufficient under the stated parameter range is correct; if two are sufficient and the stem does not explicitly ask for the strongest / Courant-number-independent / uniform-for-all-C condition, the single key is ambiguous (question defect). If the stem does say “uniform for all C∈(0,1)” / “independent of C”, fixed-C bounds alone are not the requested answer; evaluate the uniform quantifier.
- **Limits from the allowed domain.** For a relation proved for all f>0, a statement about “as f→0” is a one-sided limit f→0+; if d=√(g'H)/f, then lim_{f→0+} d=+∞, so the limit statement is true even though f=0 itself lies outside the f-plane model. Do not reject a limit because the endpoint is outside the domain; do reject a claim evaluating the formula *at* f=0 as if valid there.
- **Domain of square-root scales.** R_ω=√(g'H/(f²−ω²)) is real positive only if f²>ω² (with g'H>0). If the stem allows ω>f and an option claims exponential decay on R_ω, that option is false for ω>f; unless the stem says 0<ω<f, flag missing condition/key error.
- **Division by h / dry regions; nonzero additive terms.** hu=0 with h=0 at the front implies u=0 only where h>0, not “everywhere”; at h=0 the upper layer is absent. w=∂f/∂x+βF/L is nonzero in flat regions only if βF≠0; require β>0,F>0,L>0 or βF≠0 in the public stem.

## 2027-01-02 compound-option / source-literal check

- An option containing several clauses is **true** when every clause is explicitly stated or directly derivable under the public stem. Do not reject an option just because it has multiple clauses, or because one clause uses the source's magnitude wording ("rapidly", "quickly") for the exact named scheme; the source-literal caution applies to turning a special-case heuristic into a general theorem, not to restating what the text explicitly says about that scheme.
- For a textbook statement about a named time discretization (e.g. "a simple explicit time discretization of the centered scheme is unconditionally unstable and does not conserve variance; variance rapidly increases"), first test the mathematics for that named scheme. Forward Euler on centered advection has amplification factor $1-iC\sin(k\Delta x)$ with modulus $>1$ for every nonzero $\Delta t$, so "unconditionally unstable" is exact; the source also explicitly says the variance does not remain conserved and rapidly increases. Do not turn "the source says rapidly" into an unrelated theorem; a source-literal option about that same scheme is true.
- If the source explicitly states a result for a specific scheme/conditions and the option matches those conditions, prefer the literal source reading; only reject when the option broadens the scope, drops a required condition, or contradicts the mathematics.

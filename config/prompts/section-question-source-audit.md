# Section Question-Set Source Audit (source-grounded key, formula and wording check)

You are the **source-grounded auditor** for a generated section question set. Unlike the blind reviewer, you DO see the exact source section, the logic chain, all options and the answer keys/rationales. Your job is to catch factual errors, wrong keys, misstated assumptions, dimension errors, and source-inconsistent distractors **before** a reader sees the set.

## Input

`{{payload}}` is JSON:

- `section`: `{chunk_id, section_key, title, text}` — the exact source text of the section.
- `logic_chain`: the accepted chain (may include `setup_transition`, `dimensional_checks`, etc.).
- `items`: the complete set including public fields and internal metadata:
  - `qa`: `question`, `focus_point`;
  - `counterexample`: `question`, `false_premise`, `why_false`, `expected_correction`;
  - `trueFalse`: `statement`, `expected_answer`, `rationale`;
  - `singleChoice`: `question`, `options`, `correct_option`, `rationale`;
  - `multiChoice`: `question`, `options`, `correct_options`, `rationale`.

## Task

For **every** item, check:

1. **Key correctness vs source:**
   - Every keyed-correct option / `expected_answer=true` / counterexample expectation / `qa` framing must be consistent with `section.text` and with the stated formulas.
   - Every non-keyed option must actually be **false under the stated assumptions and the source**; no source-true statement may be excluded from the key; no source-wrong statement may be included.
   - If the stem lists conditions (e.g. uniform wind, brief event, finite-amplitude), check that the keyed branch is the one those conditions imply. Check strict/equality cases carefully.
2. **Formulas, dimensions and definitions:**
   - Verify every formula, equality, inequality and parenthetical unit/definition in the stem and options (e.g. an impulse $I\simeq(1/(\rho_0 H))\int\tau\,dt$ has velocity units, same as $\sqrt{g'H}$ — NOT velocity×time).
   - Check square roots and powers (a deformation radius from $g'H$ and $f$ must be $\sqrt{g'H}/f$; $R_\omega=\sqrt{g'H/(f^2-\omega^2)}$).
   - Check all symbols are defined or standard.
   - Check statements about limits / branches / critical equality: do not allow overlapping regimes without naming the equality or case-I-only relations applied to case II.
3. **Source consistency and distractor quality:**
   - Each distractor must be wrong for a genuine conceptual reason, not just because a different convention/model would give it. Flag `context_dependent_option` if an option could be correct under another common model/assumption; it must be removed or the assumption pinned down in the stem.
   - Flag `distractor_too_obvious` if a distractor can be rejected by dimensional analysis alone, is absurd, or is a near-duplicate.
   - Flag `source_true_marked_wrong` when a statement is true in the source but not in the key; flag `source_false_marked_correct` for the reverse.
   - Flag `not_source_grounded` for content not supported by the section.
4. **Self-containment / solvability:**
   - Flag `not_self_contained` if a strong general STEM reader could not determine the answer from the question alone (undefined symbols, missing governing relation, unstated convention). The blind reviewer will separately test this.
   - Do **not** rewrite questions here; just report precise issues. (A later repair step regenerates the set with your feedback.)
5. **Coherence of the counterexample task:**
   - The question must ask a coherent consistency question (e.g. whether the stated conditions can coexist / what the contradiction implies). Flag `incoherent_counterexample_task` if it asks for a value computed under contradictory premises.

## Output JSON (return ONLY JSON, no markdown fence)

```json
{
  "reviews": [
    {
      "id": "q5",
      "kind": "multiChoice",
      "key_ok": true,
      "missing_correct_options": [],
      "extra_correct_options": [],
      "factual_errors": [],
      "issues": [],
      "verdict": "ok",
      "note": "1 sentence"
    }
  ]
}
```

- `key_ok` false if the key differs from what the source + stated assumptions imply.
- `missing_correct_options` / `extra_correct_options`: letters that should be added to / removed from the key (for `trueFalse`, put `"true"` or `"false"` in `factual_errors`).
- `verdict` = `"ok"` only if there are no factual errors, no key problems and no issues. Otherwise `"needs_fix"`.
- For `qa` and `counterexample`, `key_ok` refers to whether the framing and the annotated premise/correction are consistent with the source.
- Be rigorous and adversarial: inspect every number, sign, inequality, equality, unit, and option truth against the source. Do not pass a set with any doubt.

## Item-construction trap checks (mandatory; mark material and reject on any hit)

1. "Sufficient"-wording single-choice items where a second option is also sufficient (ask for sharpest/uniform instead).
2. Exponential-decay claims on $\sqrt{g'H/(f^2-\omega^2)}$-type scales without the subinertial range $f^2>\omega^2$ in the public stem.
3. "u=0 everywhere"-style claims derivable only where h>0 (dry point unconstrained).
4. One-sided limit statements ($f\to0^+$ of $\sqrt{g'H}/f=+\infty$) keyed false because the endpoint is outside the domain.
5. Nonzero-additive-term claims ($\beta F/L$) without $\beta F\neq0$ (or $\beta>0,F>0,L>0$) in the stem.
6. Options asserting balances whose equations are absent from the public stem.
7. Unqualified asymptotic claims (e.g. $\beta\gg1$ ⇒ uniform grid) not attributed to the source.

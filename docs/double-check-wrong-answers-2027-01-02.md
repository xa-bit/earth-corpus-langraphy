# Wrong-answer double-check — three-round verdict

Eval: `section-ch2-9-benchmark-eval-v4` · generated 2027-01-02T02:24:52.746Z · temperature 0 · 302 wrong questions × 2 models = 604 second-pass calls + 105 third-round calls (99 questions).

Snapshot: every second-pass and third-round call rebuilds the prompt from the frozen results-row snapshot (question/options/assumptions/notation/expectedKey); the mutable `section-questions.jsonl` is never read by this stage.

## Rule (updated)

- **Pass 1 (original)**: the verdict frozen in `results.jsonl` (never edited by this stage).
- **Pass 2 (retest)**: every selected model on every question wrong for at least one model; same structured prompt, temperature 0, frozen results-row snapshot.
- **Pass 3 (tie-break)**: for every cell whose original verdict differs from its retest verdict (correct↔wrong, or retest `error`), the same model and frozen snapshot are run once more at temperature 0. **The third-round result is final**: `finalVerdict = third verdict` and `finalSource = "third-round"`; when original and retest agree, `finalVerdict` is that common verdict and `finalSource = "original+retest-agree"`. All three rounds are recorded per cell (`originalVerdict`, `retestVerdict`, `thirdVerdict`, `thirdRoundUsed`, `finalVerdict`, `finalSource`).
- **Transient LLM errors**: timeouts, network failures, HTTP 408/425/429/5xx, empty responses and retryable provider errors are classified separately and retried with bounded exponential backoff (generic retries 1, extra transient retries 2, base 1000 ms, cap 8000 ms). A failed call is recorded as `error` (never `wrong` / LLM error); a retest error triggers the third-round tie-break, and a still-failing third pass lands in the separate **error** bucket.
- **Classification by final verdict**: both models final-wrong = strongest confirmed LLM error; same-model final-wrong (original wrong + final wrong) = LLM wrong, split by agreement vs third-round decided; original wrong but final correct = **overturned**, not an LLM error and counted for process review; one model final-wrong / other final-correct = still cross-model mixed; unresolved final `error` is reported separately.

## Summary (final counts)

| metric | count |
|---|---:|
| wrong questions | 302 |
| wrong cells | 370 |
| second-pass calls | 604 |
| third-round calls (disagreements) | 105 |
| third-round questions | 99 |
| same-model double-wrong cells (original wrong + retest wrong, agreement) | 287 |
| **same-model final-wrong cells (LLM wrong)** | **317** |
| ↳ decided by original+retest agreement | 287 |
| ↳ decided by third round | 30 |
| **overturned cells (original wrong → final correct; not LLM error)** | **53** |
| newly-wrong cells (original correct → final wrong) | 10 |
| **both-models final-wrong questions (strongest confirmed)** | **70** |
| both-models final-wrong cells | 140 |
| ↳ questions where a final-wrong model was decided by third round | 12 |
| both-models double-wrong questions (both passes wrong, legacy two-pass view) | 58 |
| both-models double-wrong cells (both passes wrong, legacy two-pass view) | 116 |
| **one-wrong-one-correct / cross-model mixed questions (final)** | **187** |
| process-review questions (overturned or newly wrong) | 62 |
| ↳ with overturned cell(s) | 52 |
| ↳ with newly-wrong cell(s) | 10 |
| **error cells (final error, separate bucket)** | **0** |
| ↳ retest errors | 0 |
| ↳ third-round errors | 0 |
| error questions | 0 |
| third-round altered verdicts (third ≠ retest) | 42 |
| ↳ valid correct↔wrong flips | 42 |
| ↳ restored original verdict | 42 |
| ↳ resolved a retest error | 0 |
| ↳ introduced a third-round error | 0 |
| third-round verdicts: correct / wrong / error | 65 / 40 / 0 |

### By model (final)

| model | wrong cells | retest wrong | retest correct | retest error | third round | third correct | third wrong | third error | final wrong | final correct | final error |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| deepseek-v4.1-flash | 129 | 126 | 176 | 0 | 33 | 19 | 14 | 0 | 125 | 177 | 0 |
| qwen4 | 241 | 183 | 119 | 0 | 72 | 46 | 26 | 0 | 202 | 100 | 0 |

| model | same-model double-wrong (agreement) | same-model final-wrong | ↳ third-round decided | overturned | newly wrong | flipped (2-pass) |
|---|---:|---:|---:|---:|---:|---:|
| deepseek-v4.1-flash | 111 | 116 | 5 | 13 | 9 | 33 |
| qwen4 | 176 | 201 | 25 | 40 | 1 | 72 |

## Final per-question classification

- `total`: 302
- `both_models_final_wrong_confirmed`: 70
- `single_model_final_wrong_cross_model_mixed`: 187
- `process_review_overturned`: 45
- `error_unresolved`: 0
- `process_review_other`: 0

## Third-round tie-breaks

105 cells across 99 questions disagreed after pass 2 and received a third pass (temperature 0, same frozen snapshot). The third-round verdict is final.

### Transitions (original → retest → third)

| original | retest | third | cells | outcomes |
|---|---|---|---:|---|
| wrong | correct | correct | 53 | overturned — original wrong → final correct (not LLM wrong) (53) |
| correct | wrong | correct | 12 | restored correct — retest wrong → third correct (12) |
| correct | wrong | wrong | 10 | newly wrong — original correct → final wrong (third round) (10) |
| wrong | correct | wrong | 30 | final wrong — third-round decided (LLM wrong) (30) |

### All third-round cells

| question | model | original | retest | third | final | source | outcome |
|---|---|---|---|---|---|---|---|
| `c13::qb3::base2::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c17::qb2::base3::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c27::qb3::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c30::qb3::base1::tf` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c32::qb3::base2::sc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c32::qb3::base2::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c34::qb2::base4::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c35::qb2::base1::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c35::qb4::base1::sc` | qwen4 | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c35::qb6::base2::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c36::qb1::base2::mc` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c36::qb3::base2::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c47::qb10::base1::tf` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c47::qb10::base1::tf` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c51::qb1::base2::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c52::qb2::base2::mc` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c57::qb1::base2::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c57::qb1::base2::tf` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `Introduction to Geophysical Fluid Dynamics::c60::qb1::mc` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c61::qb2::base1::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c63::qb3::base2::sc` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c64::qb2::base2::sc` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c64::qb2::base2::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c65::qb4::sc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c65::qb7::base2::tf` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c69::qb3::base1::tf` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c69::qb4::base2::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c70::qb5::base1::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c70::qb5::base2::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c71::qb1::base1::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c71::qb1::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c72::qb11::base1::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c13::qb3::base1::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c16::qb1::base2::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c16::qb2::base1::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c16::qb3::base1::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c17::qb2::base2::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c18::qb4::base2::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c19::qb3::base2::tf` | deepseek-v4.1-flash | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c19::qb5::base2::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c21::qb2::base1::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c23::qb1::base1::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c23::qb1::base1::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c23::qb1::base1::sc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c23::qb2::base1::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c23::qb2::base1::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c25::qb2::base1::sc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c25::qb2::base1::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c27::qb5::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c32::qb2::mc` | deepseek-v4.1-flash | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c32::qb4::base1::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c32::qb4::base2::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c33::qb1::base2::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c33::qb2::base1::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c36::qb3::base2::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c37::qb4::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c37::qb4::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c38::qb6::base2::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c39::qb1::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c39::qb4::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c41::qb1::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c41::qb3::mc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c41::qb4::base1::sc` | deepseek-v4.1-flash | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `Introduction to Geophysical Fluid Dynamics::c42::qb4::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c42::qb5::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c43::qb1::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c45::qb2::base1::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c47::qb14::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c48::qb2::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `Introduction to Geophysical Fluid Dynamics::c48::qb3::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c48::qb5::base3::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c51::qb2::base1::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c51::qb2::base2::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c51::qb2::base2::mc` | deepseek-v4.1-flash | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c52::qb2::base2::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c52::qb3::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c52::qb3::base2::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c54::qb2::base1::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c55::qb5::base1::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c56::qb1::base1::sc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c56::qb2::base2::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c56::qb4::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c57::qb2::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c57::qb6::base1::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c60::qb2::base1::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c61::qb2::base1::mc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c61::qb2::base1::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c61::qb2::base2::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c62::qb2::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c63::qb2::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c63::qb3::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c65::qb9::base1::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c67::qb2::base2::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c69::qb3::base1::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c70::qb5::base2::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c70::qb5::base3::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c71::qb1::base2::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c71::qb3::base1::tf` | deepseek-v4.1-flash | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c72::qb7::base1::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c72::qb8::base1::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c72::qb8::base2::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c72::qb9::base1::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c73::qb6::base1::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c73::qb8::base1::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c73::qb10::base1::tf` | deepseek-v4.1-flash | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |

## Overturned cells (original wrong → final correct): 53 cells / 52 questions — not LLM errors; count for process review

These are stability / process-review cases. They are **not** confirmed LLM errors and are excluded from the same-model final-wrong / LLM-wrong count.

| question | model | original | retest | third | final |
|---|---|---|---|---|---|
| `c13::qb3::base2::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c17::qb2::base3::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c27::qb3::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c32::qb3::base2::sc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c32::qb3::base2::sc` | qwen4 | wrong | correct | correct | correct |
| `c34::qb2::base4::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c35::qb2::base1::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c35::qb6::base2::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c36::qb3::base2::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c51::qb1::base2::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c57::qb1::base2::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c61::qb2::base1::tf` | qwen4 | wrong | correct | correct | correct |
| `c64::qb2::base2::mc` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c65::qb4::sc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c69::qb4::base2::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c70::qb5::base1::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c71::qb1::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `c72::qb11::base1::sc` | qwen4 | wrong | correct | correct | correct |
| `c13::qb3::base1::sc` | qwen4 | wrong | correct | correct | correct |
| `c16::qb2::base1::sc` | qwen4 | wrong | correct | correct | correct |
| `c17::qb2::base2::sc` | qwen4 | wrong | correct | correct | correct |
| `c18::qb4::base2::mc` | qwen4 | wrong | correct | correct | correct |
| `c19::qb5::base2::sc` | qwen4 | wrong | correct | correct | correct |
| `c23::qb2::base1::mc` | qwen4 | wrong | correct | correct | correct |
| `c27::qb5::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `c32::qb4::base1::tf` | qwen4 | wrong | correct | correct | correct |
| `c32::qb4::base2::sc` | qwen4 | wrong | correct | correct | correct |
| `c38::qb6::base2::mc` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c39::qb1::sc` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c41::qb1::tf` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c42::qb4::tf` | qwen4 | wrong | correct | correct | correct |
| `c42::qb5::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c43::qb1::tf` | qwen4 | wrong | correct | correct | correct |
| `c45::qb2::base1::mc` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c47::qb14::tf` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c48::qb3::mc` | qwen4 | wrong | correct | correct | correct |
| `c48::qb5::base3::mc` | qwen4 | wrong | correct | correct | correct |
| `c51::qb2::base2::sc` | qwen4 | wrong | correct | correct | correct |
| `c52::qb3::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `c54::qb2::base1::tf` | qwen4 | wrong | correct | correct | correct |
| `c55::qb5::base1::sc` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c56::qb4::sc` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c57::qb2::mc` | qwen4 | wrong | correct | correct | correct |
| `c60::qb2::base1::tf` | qwen4 | wrong | correct | correct | correct |
| `c63::qb3::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `c65::qb9::base1::mc` | qwen4 | wrong | correct | correct | correct |
| `c69::qb3::base1::mc` | qwen4 | wrong | correct | correct | correct |
| `c70::qb5::base2::sc` | qwen4 | wrong | correct | correct | correct |
| `c70::qb5::base3::tf` | qwen4 | wrong | correct | correct | correct |
| `c71::qb1::base2::mc` | qwen4 | wrong | correct | correct | correct |
| `c72::qb8::base1::mc` | qwen4 | wrong | correct | correct | correct |
| `c72::qb9::base1::mc` | qwen4 | wrong | correct | correct | correct |
| `c73::qb6::base1::tf` | qwen4 | wrong | correct | correct | correct |

## Newly-wrong cells (original correct → final wrong): 10 cells / 10 questions

A previously correct answer became final-wrong via the third round. Recorded for process review; it is not counted as an originally-wrong same-model cell.

| question | model | original | retest | third | final |
|---|---|---|---|---|---|
| `c35::qb4::base1::sc` | qwen4 | correct | wrong | wrong | wrong |
| `c21::qb2::base1::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c23::qb1::base1::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c23::qb1::base1::sc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c23::qb2::base1::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c25::qb2::base1::sc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `Introduction to Geophysical Fluid Dynamics::c41::qb3::mc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `Introduction to Geophysical Fluid Dynamics::c48::qb2::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c56::qb1::base1::sc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c61::qb2::base1::mc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |

## Errors — separate bucket (0 final-error cells / 0 questions)

No unresolved errors: no retest or third-round call ended in the `error` bucket. Errors that were resolved by a later pass are listed in the retry section below.

### Retry policy and attempts

- policy: generic retries 1 per request; extra transient retries 2; backoff base 1000 ms; cap 8000 ms; timeout 240000 ms.
- second pass: 604 calls, 604 outer attempts, 0 calls with extra attempts, 0 transient retry event(s).
- third pass: 105 calls, 105 outer attempts, 0 calls with extra attempts, 0 transient retry event(s).
- no transient retry events in this run.

## One-model-wrong / one-model-correct (cross-model mixed, final): 187 questions

Still one-wrong-one-right after the final verdict. Original DS post-analysis / Qwen confirmation evidence is shown for context; no question/key defect is implied by the final-verdict rule alone.

| question | original | retest | third | final | DS audit | Qwen review |
|---|---|---|---|---|---|---|
| `c13::qb3::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c13::qb3::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | model/derivation_correct_option_mapping_wrong | confirmed=true, item_valid=true, key_correct=true |
| `c14::qb2::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c15::qb2::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `Introduction to Geophysical Fluid Dynamics::c18::qb1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c21::qb1::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c21::qb1::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c21::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c23::qb1::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c23::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `Introduction to Geophysical Fluid Dynamics::c27::qb2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `Introduction to Geophysical Fluid Dynamics::c27::qb3::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `c27::qb5::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `Introduction to Geophysical Fluid Dynamics::c29::qb5::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c30::qb3::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/other | — |
| `c32::qb4::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c34::qb2::base3::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c36::qb1::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c36::qb3::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c37::qb5::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c37::qb5::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c37::qb6::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c41::qb6::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `Introduction to Geophysical Fluid Dynamics::c47::qb2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c47::qb10::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c47::qb13::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c48::qb3::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c49::qb6::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c49::qb7::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c50::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c52::qb2::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c52::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c53::qb3::base3::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c56::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c58::qb3::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c59::qb2::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c60::qb1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `Introduction to Geophysical Fluid Dynamics::c61::qb1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c61::qb2::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `c62::qb1::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c63::qb2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c63::qb3::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c63::qb3::base3::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c64::qb2::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c64::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `c65::qb7::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c67::qb2::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c69::qb2::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c69::qb3::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c69::qb4::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `c70::qb3::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c71::qb1::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c72::qb1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c72::qb2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c72::qb10::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c72::qb10::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c72::qb11::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | confirmed=true, item_valid=true, key_correct=true |
| `c73::qb9::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c13::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c13::qb4::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c15::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb1::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb1::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb3::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb3::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb3::base3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c18::qb3::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c18::qb4::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c18::qb4::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c18::qb5::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c19::qb3::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c19::qb4::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c19::qb4::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c19::qb5::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c19::qb6::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c21::qb1::base3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c23::qb1::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c24::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c25::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c25::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c26::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c27::qb4::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c27::qb4::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c27::qb4::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c27::qb6::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c28::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c32::qb2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c33::qb1::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c33::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c34::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c36::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c36::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c36::qb3::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c37::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c37::qb4::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c37::qb4::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c37::qb5::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c38::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c38::qb3::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c39::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c39::qb4::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c40::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c40::qb2::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c40::qb3::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c41::qb4::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c43::qb1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c45::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c46::qb2::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c47::qb2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c47::qb9::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c47::qb12::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c48::qb2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c48::qb5::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c49::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c49::qb6::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c49::qb7::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c49::qb7::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c50::qb3::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c51::qb1::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c51::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c51::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c51::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c51::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c52::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c52::qb3::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c53::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c53::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c53::qb3::base3::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c54::qb1::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c54::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c55::qb4::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c55::qb4::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c55::qb4::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c55::qb5::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c56::qb1::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c56::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c56::qb3::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c57::qb6::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c57::qb7::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c57::qb7::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c57::qb8::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c57::qb9::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c60::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c60::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c60::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c60::qb3::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c60::qb3::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c61::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c61::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c61::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c62::qb1::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c62::qb2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c63::qb2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c64::qb1::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c65::qb3::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c65::qb11::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c66::qb3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c67::qb1::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c67::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c67::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c68::qb2::base3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c69::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c69::qb4::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c69::qb4::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c70::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c70::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c70::qb2::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c70::qb4::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c70::qb4::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c70::qb4::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c70::qb5::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c70::qb5::base3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c71::qb2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c71::qb3::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c71::qb3::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c71::qb3::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c72::qb2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c72::qb3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c72::qb7::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c72::qb8::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c72::qb10::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c72::qb11::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c72::qb12::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c73::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c73::qb6::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c73::qb8::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c73::qb10::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |

## Both-models final-wrong (strongest confirmed LLM error): 70 questions

| question | original | retest | third | final | third-round decided |
|---|---|---|---|---|---|
| `c13::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c13::qb3::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c15::qb3::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c16::qb1::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c16::qb2::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c16::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c16::qb3::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c16::qb3::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c17::qb1::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c17::qb1::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c18::qb2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c18::qb3::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c19::qb4::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c26::qb2::base3::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c27::qb4::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c34::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c35::qb4::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `c38::qb7::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c39::qb3::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c43::qb4::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c46::qb1::base3::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c48::qb1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c48::qb1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c48::qb5::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c49::qb2::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c49::qb5::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c50::qb2::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c50::qb2::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c51::qb1::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c52::qb3::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c53::qb1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c53::qb3::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c54::qb2::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c57::qb7::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c57::qb7::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c57::qb8::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c57::qb8::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c57::qb10::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c61::qb1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c61::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c62::qb1::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c63::qb3::base3::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c64::qb2::base3::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c65::qb1::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c65::qb3::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c65::qb3::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c65::qb4::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c65::qb5::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c65::qb9::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c65::qb9::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c70::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c70::qb4::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c70::qb4::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c70::qb5::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c70::qb5::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `c71::qb1::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `c71::qb3::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c72::qb1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c72::qb5::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c72::qb11::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c72::qb11::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c21::qb2::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c23::qb1::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash, qwen4 |
| `c23::qb1::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c23::qb2::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c25::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash, qwen4 |
| `Introduction to Geophysical Fluid Dynamics::c41::qb3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `Introduction to Geophysical Fluid Dynamics::c48::qb2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c56::qb1::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c61::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash, qwen4 |

### Legacy two-pass view — both models wrong in original and retest: 58 questions

`c13::qb2::base2::mc`, `c13::qb3::base1::mc`, `Introduction to Geophysical Fluid Dynamics::c15::qb3::mc`, `c16::qb1::base2::mc`, `c16::qb2::base1::mc`, `c16::qb2::base2::mc`, `c16::qb3::base1::mc`, `c16::qb3::base2::tf`, `c17::qb1::base1::tf`, `c17::qb1::base1::mc`, `Introduction to Geophysical Fluid Dynamics::c18::qb2::mc`, `c18::qb3::base2::tf`, `c19::qb4::base1::mc`, `c26::qb2::base3::tf`, `c27::qb4::base2::sc`, `c34::qb2::base2::mc`, `c38::qb7::base1::sc`, `c39::qb3::base2::mc`, `c43::qb4::base2::mc`, `c46::qb1::base3::sc`, `Introduction to Geophysical Fluid Dynamics::c48::qb1::tf`, `Introduction to Geophysical Fluid Dynamics::c48::qb1::mc`, `c48::qb5::base2::mc`, `c49::qb2::base1::mc`, `c49::qb5::base1::tf`, `c50::qb2::base1::mc`, `c50::qb2::base2::sc`, `c51::qb1::base2::mc`, `c52::qb3::base1::tf`, `Introduction to Geophysical Fluid Dynamics::c53::qb1::mc`, `c53::qb3::base2::tf`, `c54::qb2::base1::sc`, `c57::qb7::base1::tf`, `c57::qb7::base2::mc`, `c57::qb8::base1::tf`, `c57::qb8::base2::mc`, `c57::qb10::base2::mc`, `Introduction to Geophysical Fluid Dynamics::c61::qb1::tf`, `c61::qb2::base2::mc`, `c62::qb1::base1::sc`, `c63::qb3::base3::sc`, `c64::qb2::base3::mc`, `c65::qb1::base1::mc`, `c65::qb3::base2::tf`, `c65::qb3::base2::mc`, `Introduction to Geophysical Fluid Dynamics::c65::qb4::mc`, `c65::qb5::base2::mc`, `c65::qb9::base2::tf`, `c65::qb9::base2::mc`, `c70::qb2::base2::mc`, `c70::qb4::base1::tf`, `c70::qb4::base1::mc`, `c70::qb5::base1::tf`, `c71::qb3::base1::mc`, `Introduction to Geophysical Fluid Dynamics::c72::qb1::mc`, `Introduction to Geophysical Fluid Dynamics::c72::qb5::mc`, `c72::qb11::base1::tf`, `c72::qb11::base1::mc`

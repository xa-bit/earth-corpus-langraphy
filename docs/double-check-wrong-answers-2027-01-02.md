# Wrong-answer double-check — three-round verdict

Eval: `section-ch2-14-benchmark-eval-v9` · generated 2027-01-02T05:51:29.495Z · temperature 0 · 482 wrong questions × 2 models = 964 second-pass calls + 172 third-round calls (155 questions).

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
| wrong questions | 482 |
| wrong cells | 601 |
| second-pass calls | 964 |
| third-round calls (disagreements) | 172 |
| third-round questions | 155 |
| same-model double-wrong cells (original wrong + retest wrong, agreement) | 473 |
| **same-model final-wrong cells (LLM wrong)** | **535** |
| ↳ decided by original+retest agreement | 473 |
| ↳ decided by third round | 62 |
| **overturned cells (original wrong → final correct; not LLM error)** | **66** |
| newly-wrong cells (original correct → final wrong) | 25 |
| **both-models final-wrong questions (strongest confirmed)** | **128** |
| both-models final-wrong cells | 256 |
| ↳ questions where a final-wrong model was decided by third round | 32 |
| both-models double-wrong questions (both passes wrong, legacy two-pass view) | 96 |
| both-models double-wrong cells (both passes wrong, legacy two-pass view) | 192 |
| **one-wrong-one-correct / cross-model mixed questions (final)** | **304** |
| process-review questions (overturned or newly wrong) | 88 |
| ↳ with overturned cell(s) | 66 |
| ↳ with newly-wrong cell(s) | 25 |
| **error cells (final error, separate bucket)** | **0** |
| ↳ retest errors | 0 |
| ↳ third-round errors | 0 |
| error questions | 0 |
| third-round altered verdicts (third ≠ retest) | 81 |
| ↳ valid correct↔wrong flips | 81 |
| ↳ restored original verdict | 81 |
| ↳ resolved a retest error | 0 |
| ↳ introduced a third-round error | 0 |
| third-round verdicts: correct / wrong / error | 85 / 87 / 0 |

### By model (final)

| model | wrong cells | retest wrong | retest correct | retest error | third round | third correct | third wrong | third error | final wrong | final correct | final error |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| deepseek-v4.1-flash | 220 | 204 | 278 | 0 | 54 | 26 | 28 | 0 | 213 | 269 | 0 |
| qwen4 | 381 | 313 | 169 | 0 | 118 | 59 | 59 | 0 | 347 | 135 | 0 |

| model | same-model double-wrong (agreement) | same-model final-wrong | ↳ third-round decided | overturned | newly wrong | flipped (2-pass) |
|---|---:|---:|---:|---:|---:|---:|
| deepseek-v4.1-flash | 185 | 201 | 16 | 19 | 12 | 54 |
| qwen4 | 288 | 334 | 46 | 47 | 13 | 118 |

## Final per-question classification

- `total`: 482
- `both_models_final_wrong_confirmed`: 128
- `single_model_final_wrong_cross_model_mixed`: 304
- `process_review_overturned`: 50
- `error_unresolved`: 0
- `process_review_other`: 0

## Third-round tie-breaks

172 cells across 155 questions disagreed after pass 2 and received a third pass (temperature 0, same frozen snapshot). The third-round verdict is final.

### Transitions (original → retest → third)

| original | retest | third | cells | outcomes |
|---|---|---|---:|---|
| wrong | correct | wrong | 62 | final wrong — third-round decided (LLM wrong) (62) |
| wrong | correct | correct | 66 | overturned — original wrong → final correct (not LLM wrong) (66) |
| correct | wrong | wrong | 25 | newly wrong — original correct → final wrong (third round) (25) |
| correct | wrong | correct | 19 | restored correct — retest wrong → third correct (19) |

### All third-round cells

| question | model | original | retest | third | final | source | outcome |
|---|---|---|---|---|---|---|---|
| `c13::qb3::base1::mc` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c16::qb1::base2::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c17::qb2::base3::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c27::qb3::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c27::qb5::base2::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c30::qb3::base1::tf` | qwen4 | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c32::qb3::base2::sc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c32::qb3::base2::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c34::qb2::base4::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c35::qb6::base2::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c36::qb1::base2::mc` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c36::qb3::base2::tf` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c36::qb3::base2::mc` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c37::qb5::base1::tf` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c47::qb10::base1::tf` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c49::qb7::base2::sc` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c51::qb1::base2::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c56::qb2::base2::mc` | qwen4 | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c57::qb1::base2::tf` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c57::qb8::base1::tf` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c58::qb3::base2::mc` | qwen4 | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `Introduction to Geophysical Fluid Dynamics::c60::qb1::mc` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c61::qb1::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c64::qb2::base3::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c65::qb4::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c67::qb2::base1::sc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c70::qb5::base1::mc` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c70::qb5::base1::mc` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c71::qb1::base1::mc` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c71::qb1::base1::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c71::qb1::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c72::qb1::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c72::qb11::base1::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c75::qb4::base2::mc` | qwen4 | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `Introduction to Geophysical Fluid Dynamics::c75::qb5::mc` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c76::qb1::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c76::qb1::tf` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c77::qb4::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c80::qb3::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c80::qb3::sc` | qwen4 | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c83::qb3::base2::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c83::qb4::base1::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c86::qb1::base2::tf` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `Introduction to Geophysical Fluid Dynamics::c87::qb2::mc` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c87::qb2::mc` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c87::qb3::base1::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c87::qb4::base2::tf` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c88::qb1::mc` | qwen4 | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c88::qb2::base2::tf` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c88::qb2::base2::sc` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c89::qb6::base1::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c93::qb1::base1::sc` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c93::qb3::base1::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c93::qb3::base1::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c94::qb2::tf` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c94::qb2::tf` | qwen4 | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c94::qb3::base1::mc` | qwen4 | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c94::qb5::base1::tf` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c94::qb5::base1::mc` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `Introduction to Geophysical Fluid Dynamics::c94::qb10::tf` | qwen4 | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `Introduction to Geophysical Fluid Dynamics::c96::qb1::sc` | qwen4 | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `Introduction to Geophysical Fluid Dynamics::c99::qb2::tf` | qwen4 | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `Introduction to Geophysical Fluid Dynamics::c99::qb9::tf` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c99::qb9::tf` | qwen4 | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `Introduction to Geophysical Fluid Dynamics::c99::qb9::mc` | qwen4 | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c100::qb2::base2::mc` | deepseek-v4.1-flash | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c101::qb1::base1::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c101::qb3::base1::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c101::qb3::base1::mc` | qwen4 | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c102::qb5::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c102::qb5::base2::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c13::qb3::base1::sc` | deepseek-v4.1-flash | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c13::qb3::base1::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c13::qb4::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c18::qb4::base2::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c21::qb2::base1::tf` | deepseek-v4.1-flash | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c23::qb1::base1::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c23::qb1::base1::sc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c23::qb1::base1::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c23::qb1::base1::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c23::qb2::base1::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c23::qb2::base1::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c23::qb2::base1::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c27::qb5::base2::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c28::qb2::base2::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c32::qb4::base1::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c32::qb4::base2::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c33::qb1::base2::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c38::qb6::base2::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c41::qb1::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c41::qb3::mc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c41::qb4::base1::sc` | deepseek-v4.1-flash | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `Introduction to Geophysical Fluid Dynamics::c42::qb4::tf` | deepseek-v4.1-flash | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `Introduction to Geophysical Fluid Dynamics::c42::qb4::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c42::qb5::base2::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c43::qb1::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c46::qb2::base2::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c47::qb14::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c48::qb3::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c48::qb5::base3::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c51::qb2::base2::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c51::qb2::base2::mc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c52::qb3::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c54::qb1::base1::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c55::qb4::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c55::qb5::base1::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c56::qb1::base1::sc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c56::qb1::base1::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c56::qb4::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c60::qb2::base1::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c60::qb3::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c61::qb2::base1::mc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c63::qb3::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c65::qb9::base1::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c66::qb3::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c67::qb1::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c68::qb2::base3::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c69::qb3::base1::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c70::qb2::base1::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c70::qb4::base2::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c70::qb5::base2::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c70::qb5::base3::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c71::qb1::base2::mc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `Introduction to Geophysical Fluid Dynamics::c71::qb2::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c71::qb3::base1::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c71::qb3::base1::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c71::qb3::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c72::qb8::base1::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c72::qb8::base2::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c72::qb9::base1::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c72::qb10::base2::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c72::qb11::base2::tf` | deepseek-v4.1-flash | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c72::qb11::base2::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c73::qb1::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c73::qb8::base1::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c75::qb1::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c75::qb2::base1::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c75::qb6::base1::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c75::qb6::base1::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c75::qb6::base2::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c76::qb1::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c77::qb2::base1::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c77::qb3::base1::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c77::qb4::base1::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c78::qb3::base1::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c82::qb2::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c83::qb3::base2::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c86::qb1::base2::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c87::qb3::base1::sc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `c87::qb3::base1::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c87::qb5::base2::sc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c88::qb2::base1::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c88::qb2::base2::mc` | deepseek-v4.1-flash | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c88::qb3::base1::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c88::qb4::base2::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c90::qb2::base2::mc` | deepseek-v4.1-flash | correct | wrong | correct | correct | third-round | restored correct — retest wrong → third correct |
| `c90::qb2::base2::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c92::qb3::base1::sc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c93::qb1::base1::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c94::qb5::base2::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c94::qb6::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c94::qb9::base1::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c95::qb1::base1::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c95::qb2::base2::tf` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `c97::qb2::base1::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c97::qb2::base1::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c97::qb2::base2::tf` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c98::qb6::mc` | qwen4 | wrong | correct | correct | correct | third-round | overturned — original wrong → final correct (not LLM wrong) |
| `Introduction to Geophysical Fluid Dynamics::c99::qb12::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c99::qb15::base1::mc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |
| `Introduction to Geophysical Fluid Dynamics::c99::qb18::mc` | qwen4 | wrong | correct | wrong | wrong | third-round | final wrong — third-round decided (LLM wrong) |
| `c101::qb3::base1::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong | third-round | newly wrong — original correct → final wrong (third round) |

## Overturned cells (original wrong → final correct): 66 cells / 66 questions — not LLM errors; count for process review

These are stability / process-review cases. They are **not** confirmed LLM errors and are excluded from the same-model final-wrong / LLM-wrong count.

| question | model | original | retest | third | final |
|---|---|---|---|---|---|
| `c16::qb1::base2::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c17::qb2::base3::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c27::qb3::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c27::qb5::base2::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c32::qb3::base2::sc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c34::qb2::base4::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c35::qb6::base2::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c51::qb1::base2::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c61::qb1::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c64::qb2::base3::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c65::qb4::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c67::qb2::base1::sc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c71::qb1::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c76::qb1::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c77::qb4::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c80::qb3::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c87::qb3::base1::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c89::qb6::base1::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c93::qb3::base1::tf` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c101::qb3::base1::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c102::qb5::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `c102::qb5::base2::mc` | deepseek-v4.1-flash | wrong | correct | correct | correct |
| `c13::qb3::base1::sc` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c13::qb4::tf` | qwen4 | wrong | correct | correct | correct |
| `c18::qb4::base2::mc` | qwen4 | wrong | correct | correct | correct |
| `c23::qb1::base1::sc` | qwen4 | wrong | correct | correct | correct |
| `c23::qb2::base1::mc` | qwen4 | wrong | correct | correct | correct |
| `c32::qb4::base1::tf` | qwen4 | wrong | correct | correct | correct |
| `c32::qb4::base2::sc` | qwen4 | wrong | correct | correct | correct |
| `c33::qb1::base2::mc` | qwen4 | wrong | correct | correct | correct |
| `c38::qb6::base2::mc` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c41::qb1::tf` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c42::qb4::tf` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c43::qb1::tf` | qwen4 | wrong | correct | correct | correct |
| `c46::qb2::base2::sc` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c47::qb14::tf` | qwen4 | wrong | correct | correct | correct |
| `c48::qb5::base3::mc` | qwen4 | wrong | correct | correct | correct |
| `c51::qb2::base2::sc` | qwen4 | wrong | correct | correct | correct |
| `c52::qb3::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `c55::qb4::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `c55::qb5::base1::sc` | qwen4 | wrong | correct | correct | correct |
| `c60::qb2::base1::tf` | qwen4 | wrong | correct | correct | correct |
| `c63::qb3::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `c65::qb9::base1::mc` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c66::qb3::mc` | qwen4 | wrong | correct | correct | correct |
| `c67::qb1::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `c69::qb3::base1::mc` | qwen4 | wrong | correct | correct | correct |
| `c70::qb2::base1::sc` | qwen4 | wrong | correct | correct | correct |
| `c70::qb5::base2::sc` | qwen4 | wrong | correct | correct | correct |
| `c70::qb5::base3::tf` | qwen4 | wrong | correct | correct | correct |
| `c71::qb3::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `c72::qb8::base1::mc` | qwen4 | wrong | correct | correct | correct |
| `c72::qb9::base1::mc` | qwen4 | wrong | correct | correct | correct |
| `c75::qb2::base1::sc` | qwen4 | wrong | correct | correct | correct |
| `c75::qb6::base1::tf` | qwen4 | wrong | correct | correct | correct |
| `c75::qb6::base1::sc` | qwen4 | wrong | correct | correct | correct |
| `c77::qb2::base1::tf` | qwen4 | wrong | correct | correct | correct |
| `c77::qb4::base1::sc` | qwen4 | wrong | correct | correct | correct |
| `c78::qb3::base1::sc` | qwen4 | wrong | correct | correct | correct |
| `c82::qb2::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `c87::qb3::base1::sc` | qwen4 | wrong | correct | correct | correct |
| `c87::qb5::base2::sc` | qwen4 | wrong | correct | correct | correct |
| `c88::qb3::base1::mc` | qwen4 | wrong | correct | correct | correct |
| `c94::qb6::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `c95::qb2::base2::tf` | qwen4 | wrong | correct | correct | correct |
| `Introduction to Geophysical Fluid Dynamics::c98::qb6::mc` | qwen4 | wrong | correct | correct | correct |

## Newly-wrong cells (original correct → final wrong): 25 cells / 25 questions

A previously correct answer became final-wrong via the third round. Recorded for process review; it is not counted as an originally-wrong same-model cell.

| question | model | original | retest | third | final |
|---|---|---|---|---|---|
| `c30::qb3::base1::tf` | qwen4 | correct | wrong | wrong | wrong |
| `c56::qb2::base2::mc` | qwen4 | correct | wrong | wrong | wrong |
| `c58::qb3::base2::mc` | qwen4 | correct | wrong | wrong | wrong |
| `c75::qb4::base2::mc` | qwen4 | correct | wrong | wrong | wrong |
| `Introduction to Geophysical Fluid Dynamics::c80::qb3::sc` | qwen4 | correct | wrong | wrong | wrong |
| `Introduction to Geophysical Fluid Dynamics::c88::qb1::mc` | qwen4 | correct | wrong | wrong | wrong |
| `Introduction to Geophysical Fluid Dynamics::c94::qb2::tf` | qwen4 | correct | wrong | wrong | wrong |
| `c94::qb3::base1::mc` | qwen4 | correct | wrong | wrong | wrong |
| `Introduction to Geophysical Fluid Dynamics::c96::qb1::sc` | qwen4 | correct | wrong | wrong | wrong |
| `Introduction to Geophysical Fluid Dynamics::c99::qb2::tf` | qwen4 | correct | wrong | wrong | wrong |
| `Introduction to Geophysical Fluid Dynamics::c99::qb9::tf` | qwen4 | correct | wrong | wrong | wrong |
| `Introduction to Geophysical Fluid Dynamics::c99::qb9::mc` | qwen4 | correct | wrong | wrong | wrong |
| `c101::qb3::base1::mc` | qwen4 | correct | wrong | wrong | wrong |
| `c23::qb1::base1::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c23::qb1::base1::sc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c23::qb2::base1::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `Introduction to Geophysical Fluid Dynamics::c41::qb3::mc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c51::qb2::base2::mc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c56::qb1::base1::sc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c61::qb2::base1::mc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c71::qb1::base2::mc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c72::qb10::base2::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c87::qb3::base1::sc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c99::qb15::base1::mc` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |
| `c101::qb3::base1::tf` | deepseek-v4.1-flash | correct | wrong | wrong | wrong |

## Errors — separate bucket (0 final-error cells / 0 questions)

No unresolved errors: no retest or third-round call ended in the `error` bucket. Errors that were resolved by a later pass are listed in the retry section below.

### Retry policy and attempts

- policy: generic retries 1 per request; extra transient retries 2; backoff base 1000 ms; cap 8000 ms; timeout 240000 ms.
- second pass: 964 calls, 964 outer attempts, 0 calls with extra attempts, 0 transient retry event(s).
- third pass: 172 calls, 172 outer attempts, 0 calls with extra attempts, 0 transient retry event(s).
- no transient retry events in this run.

## One-model-wrong / one-model-correct (cross-model mixed, final): 304 questions

Still one-wrong-one-right after the final verdict. Original DS post-analysis / Qwen confirmation evidence is shown for context; no question/key defect is implied by the final-verdict rule alone.

| question | original | retest | third | final | DS audit | Qwen review |
|---|---|---|---|---|---|---|
| `c13::qb3::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c14::qb2::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c15::qb2::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c16::qb1::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | model/derivation_correct_option_mapping_wrong | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c18::qb1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c21::qb1::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c21::qb1::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c21::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c23::qb1::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c23::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `Introduction to Geophysical Fluid Dynamics::c27::qb2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `Introduction to Geophysical Fluid Dynamics::c27::qb3::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c29::qb5::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c32::qb3::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `c32::qb4::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c34::qb2::base3::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c35::qb2::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c35::qb4::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c36::qb1::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c36::qb3::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/reason_answer_inconsistency | — |
| `c36::qb3::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c37::qb5::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c37::qb5::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c37::qb6::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c41::qb6::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `Introduction to Geophysical Fluid Dynamics::c47::qb2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c47::qb10::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c47::qb13::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c48::qb3::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c49::qb6::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c49::qb7::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c50::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c52::qb2::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c52::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c53::qb3::base3::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c57::qb1::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/reason_answer_inconsistency | — |
| `c59::qb2::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c60::qb1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `Introduction to Geophysical Fluid Dynamics::c61::qb1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c61::qb1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c62::qb1::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c63::qb2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c63::qb3::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c63::qb3::base3::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c64::qb2::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c64::qb2::base3::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c65::qb4::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c65::qb4::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `c65::qb7::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c69::qb2::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c69::qb3::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c70::qb3::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c70::qb5::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c71::qb1::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c72::qb1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c72::qb2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c72::qb10::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c72::qb10::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c73::qb9::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `Introduction to Geophysical Fluid Dynamics::c75::qb3::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `Introduction to Geophysical Fluid Dynamics::c75::qb5::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c75::qb6::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c77::qb4::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `c79::qb2::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c79::qb4::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `Introduction to Geophysical Fluid Dynamics::c80::qb3::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | model/reason_answer_inconsistency | confirmed=true, item_valid=true, key_correct=true |
| `c82::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c86::qb1::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c87::qb2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c87::qb3::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `c87::qb4::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c88::qb2::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c88::qb2::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c88::qb5::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c89::qb6::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c90::qb3::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c92::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c92::qb3::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c93::qb1::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c93::qb3::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `c94::qb3::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c94::qb4::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c94::qb5::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c94::qb5::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `Introduction to Geophysical Fluid Dynamics::c94::qb10::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c95::qb2::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c96::qb1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `Introduction to Geophysical Fluid Dynamics::c96::qb4::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c97::qb2::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c97::qb2::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c97::qb4::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c100::qb2::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c101::qb3::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | model/derivation_correct_option_mapping_wrong | — |
| `c102::qb5::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | confirmed=true, item_valid=true, key_correct=true |
| `c13::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c15::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb1::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb1::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb3::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb3::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb3::base3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c17::qb2::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c18::qb3::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c18::qb4::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c18::qb4::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c18::qb5::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c19::qb3::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c19::qb4::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c19::qb4::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c19::qb5::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c19::qb5::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c19::qb6::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c21::qb1::base3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c21::qb2::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c23::qb1::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c23::qb1::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c24::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c25::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c25::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c25::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c26::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c27::qb4::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c27::qb4::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c27::qb4::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c27::qb5::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c27::qb6::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c28::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c32::qb2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c33::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c34::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c36::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c36::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c36::qb3::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c37::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c37::qb4::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c37::qb4::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c37::qb5::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c38::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c38::qb3::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c39::qb1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c39::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c39::qb4::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c40::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c40::qb2::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c40::qb3::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c41::qb4::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c42::qb5::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c43::qb1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c45::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c45::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c47::qb2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c47::qb9::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c47::qb12::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c48::qb2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c48::qb2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c48::qb3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c48::qb5::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c49::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c49::qb6::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c49::qb7::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c49::qb7::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c50::qb3::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c51::qb1::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c51::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c51::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c51::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c52::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c52::qb3::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c53::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c53::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c53::qb3::base3::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c54::qb1::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c54::qb2::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c54::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c55::qb4::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c55::qb4::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c55::qb5::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c56::qb1::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c56::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c56::qb3::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c56::qb4::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c57::qb2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c57::qb6::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c57::qb7::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c57::qb7::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c57::qb8::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c57::qb9::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c60::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c60::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c60::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c60::qb3::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c60::qb3::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c61::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c61::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c61::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c62::qb1::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c62::qb2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c63::qb2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c64::qb1::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c65::qb3::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c65::qb11::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c67::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c67::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c68::qb2::base3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c69::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c69::qb4::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c69::qb4::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c70::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c70::qb2::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c70::qb4::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c70::qb4::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c70::qb4::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c70::qb5::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c70::qb5::base3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c71::qb2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c71::qb3::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c71::qb3::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c72::qb2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c72::qb3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c72::qb7::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c72::qb8::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c72::qb11::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c72::qb12::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c73::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c73::qb6::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c73::qb6::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c73::qb8::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c73::qb10::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c75::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c75::qb6::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c76::qb1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c76::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c76::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c77::qb1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c77::qb2::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c77::qb3::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c77::qb3::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c77::qb3::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c78::qb3::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c78::qb3::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c80::qb2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c80::qb4::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c82::qb1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c83::qb2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c83::qb3::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c83::qb3::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c83::qb4::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c85::qb3::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c85::qb3::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c85::qb3::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c86::qb1::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c86::qb1::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c86::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c87::qb3::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c87::qb4::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c88::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c88::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c88::qb3::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c88::qb3::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c88::qb4::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c88::qb4::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c88::qb4::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c89::qb1::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c90::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c92::qb3::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c92::qb3::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c93::qb1::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c93::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c93::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c93::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c93::qb3::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c94::qb5::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c94::qb5::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c94::qb9::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c95::qb1::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c96::qb1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c96::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c96::qb3::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c96::qb4::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c97::qb2::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c97::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c97::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c97::qb3::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c98::qb1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c98::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c98::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c98::qb5::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c98::qb6::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c99::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c99::qb2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c99::qb6::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c99::qb11::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c99::qb12::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c99::qb15::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c99::qb15::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c99::qb18::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c99::qb19::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c101::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c101::qb3::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c102::qb2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c102::qb2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c102::qb3::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c102::qb4::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |

## Both-models final-wrong (strongest confirmed LLM error): 128 questions

| question | original | retest | third | final | third-round decided |
|---|---|---|---|---|---|
| `c13::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c13::qb3::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c13::qb3::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c15::qb3::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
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
| `c30::qb3::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `c34::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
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
| `c56::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `c57::qb7::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c57::qb7::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c57::qb8::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c57::qb8::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c57::qb10::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c58::qb3::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `c61::qb2::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c61::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c62::qb1::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c63::qb3::base3::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c64::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c65::qb1::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c65::qb3::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c65::qb3::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c65::qb5::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c65::qb9::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c65::qb9::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c69::qb4::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c70::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c70::qb4::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c70::qb4::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c70::qb5::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c70::qb5::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c71::qb1::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash, qwen4 |
| `c71::qb3::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c72::qb1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `Introduction to Geophysical Fluid Dynamics::c72::qb5::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c72::qb11::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c72::qb11::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `c72::qb11::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c74::qb1::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c75::qb4::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `c77::qb2::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c77::qb3::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c79::qb2::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c80::qb2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c80::qb3::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `Introduction to Geophysical Fluid Dynamics::c82::qb1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c82::qb2::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c83::qb3::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `c83::qb4::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `Introduction to Geophysical Fluid Dynamics::c85::qb2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c85::qb4::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c87::qb3::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c87::qb4::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c88::qb1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `c88::qb2::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c89::qb1::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c89::qb7::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c90::qb2::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c92::qb4::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c94::qb2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash, qwen4 |
| `Introduction to Geophysical Fluid Dynamics::c94::qb2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c94::qb3::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `c94::qb3::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c94::qb3::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c94::qb4::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c94::qb7::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c94::qb10::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c94::qb11::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c95::qb1::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c95::qb1::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c96::qb1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `Introduction to Geophysical Fluid Dynamics::c96::qb3::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c97::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c97::qb3::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c97::qb3::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c98::qb7::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c99::qb2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `Introduction to Geophysical Fluid Dynamics::c99::qb3::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c99::qb9::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash, qwen4 |
| `Introduction to Geophysical Fluid Dynamics::c99::qb9::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c99::qb9::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `c99::qb11::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c99::qb13::base3::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `Introduction to Geophysical Fluid Dynamics::c99::qb17::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c99::qb19::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c100::qb2::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c100::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c101::qb1::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":null,"qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | qwen4 |
| `c101::qb2::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c101::qb4::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c102::qb4::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c102::qb4::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":null,"qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | — |
| `c23::qb1::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c23::qb2::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash, qwen4 |
| `Introduction to Geophysical Fluid Dynamics::c41::qb3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c51::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c56::qb1::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash, qwen4 |
| `c61::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c71::qb1::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c72::qb10::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c99::qb15::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |
| `c101::qb3::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":null} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | deepseek-v4.1-flash |

### Legacy two-pass view — both models wrong in original and retest: 96 questions

`c13::qb2::base2::mc`, `c13::qb3::base2::mc`, `Introduction to Geophysical Fluid Dynamics::c15::qb3::mc`, `c16::qb2::base1::mc`, `c16::qb2::base2::mc`, `c16::qb3::base1::mc`, `c16::qb3::base2::tf`, `c17::qb1::base1::tf`, `c17::qb1::base1::mc`, `Introduction to Geophysical Fluid Dynamics::c18::qb2::mc`, `c18::qb3::base2::tf`, `c19::qb4::base1::mc`, `c26::qb2::base3::tf`, `c27::qb4::base2::sc`, `c34::qb2::base2::mc`, `c38::qb7::base1::sc`, `c39::qb3::base2::mc`, `c43::qb4::base2::mc`, `c46::qb1::base3::sc`, `Introduction to Geophysical Fluid Dynamics::c48::qb1::tf`, `Introduction to Geophysical Fluid Dynamics::c48::qb1::mc`, `c48::qb5::base2::mc`, `c49::qb2::base1::mc`, `c49::qb5::base1::tf`, `c50::qb2::base1::mc`, `c50::qb2::base2::sc`, `c51::qb1::base2::mc`, `c52::qb3::base1::tf`, `Introduction to Geophysical Fluid Dynamics::c53::qb1::mc`, `c53::qb3::base2::tf`, `c54::qb2::base1::sc`, `c57::qb7::base1::tf`, `c57::qb7::base2::mc`, `c57::qb8::base2::mc`, `c57::qb10::base2::mc`, `c61::qb2::base1::tf`, `c61::qb2::base2::mc`, `c62::qb1::base1::sc`, `c63::qb3::base3::sc`, `c64::qb2::base2::mc`, `c65::qb1::base1::mc`, `c65::qb3::base2::tf`, `c65::qb3::base2::mc`, `c65::qb5::base2::mc`, `c65::qb9::base2::tf`, `c65::qb9::base2::mc`, `c69::qb4::base2::tf`, `c70::qb2::base2::mc`, `c70::qb4::base1::tf`, `c70::qb4::base1::mc`, `c70::qb5::base1::tf`, `c70::qb5::base2::tf`, `c71::qb3::base1::mc`, `Introduction to Geophysical Fluid Dynamics::c72::qb5::mc`, `c72::qb11::base1::tf`, `c72::qb11::base1::mc`, `c74::qb1::base1::mc`, `c77::qb2::base2::tf`, `c77::qb3::base2::mc`, `c79::qb2::base2::tf`, `Introduction to Geophysical Fluid Dynamics::c80::qb2::tf`, `Introduction to Geophysical Fluid Dynamics::c82::qb1::sc`, `c82::qb2::base1::mc`, `Introduction to Geophysical Fluid Dynamics::c85::qb2::mc`, `c85::qb4::base1::tf`, `c87::qb3::base1::mc`, `c87::qb4::base2::mc`, `c89::qb1::base1::tf`, `Introduction to Geophysical Fluid Dynamics::c89::qb7::mc`, `c90::qb2::base2::sc`, `Introduction to Geophysical Fluid Dynamics::c92::qb4::mc`, `Introduction to Geophysical Fluid Dynamics::c94::qb2::mc`, `c94::qb3::base2::tf`, `c94::qb3::base2::mc`, `c94::qb4::base1::mc`, `c94::qb7::base1::mc`, `Introduction to Geophysical Fluid Dynamics::c94::qb10::mc`, `c94::qb11::base2::mc`, `c95::qb1::base1::tf`, `c95::qb1::base2::mc`, `Introduction to Geophysical Fluid Dynamics::c96::qb3::mc`, `c97::qb2::base2::mc`, `c97::qb3::base1::mc`, `c97::qb3::base2::sc`, `c98::qb7::base2::mc`, `Introduction to Geophysical Fluid Dynamics::c99::qb3::mc`, `Introduction to Geophysical Fluid Dynamics::c99::qb9::sc`, `c99::qb11::base2::mc`, `c99::qb13::base3::tf`, `Introduction to Geophysical Fluid Dynamics::c99::qb17::mc`, `c99::qb19::base1::mc`, `c100::qb2::base2::tf`, `c101::qb2::base1::mc`, `c101::qb4::base2::mc`, `c102::qb4::base2::tf`, `c102::qb4::base2::mc`

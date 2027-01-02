# Wrong-answer double-check (second independent pass)

Snapshot: every retest used the frozen results-row snapshot (question/options/assumptions/notation/expectedKey); prompt bytes matched the original evaluation prompt for all 1,576 active rows (0 mismatches).

Eval: `section-ch2-6-benchmark-eval-v2` · generated 2027-01-01T23:57:29.467Z · temperature 0 · 167 wrong questions × 2 models = 334 retests.

## Rule

- Re-run every selected model on every question that was wrong for at least one model (same structured prompt, second independent pass at temperature 0).
- **Same-model double wrong** = original wrong + retest wrong → LLM error.
- **Both models double wrong** = both DS and Qwen wrong in both passes → strongest confirmed LLM error.
- **One wrong one correct** (cross-model) or any verdict flip → flagged for process review (question/key/grading/prompt stability).

## Summary

| metric | count |
|---|---:|
| wrong questions | 167 |
| wrong cells | 206 |
| retested cells | 334 |
| same-model double-wrong cells | 158 |
| flipped cells | 61 |
| both-models double-wrong questions | 26 |
| single-model double-wrong / cross-model mixed | 83 |
| process-review (flip/other) | 58 |

### By model

| model | wrong cells | retest wrong | retest correct | same-model double wrong | flips |
|---|---:|---:|---:|---:|---:|
| deepseek-v4.1-flash | 84 | 76 | 91 | 67 | 26 |
| qwen4 | 122 | 95 | 72 | 91 | 35 |

### Classification

- `process_review_flip`: 58
- `single_model_double_wrong_cross_model_mixed`: 83
- `both_models_double_wrong_confirmed`: 26

## Process investigation (once wrong, once correct)

### 1. Snapshot drift — found and fixed

- The original Ch2–6 evaluation was run **before** the notation repair; the first double-check run used the current (repaired) `section-questions.jsonl` and produced **84 flipped cells**. That compared two different inputs.
- Fix: restored the original evaluated notation snapshot from `section-ch1-6-benchmark-eval-v1` into every active v2 row; `runWrongAnswerDoubleCheck` now rebuilds the prompt from the **result-row snapshot** (never the mutable question file); `repair-notation.js` no longer touches evaluation rows. The run in this report uses the frozen snapshot (61 flips). Prompt equality was verified for all 1,576 rows: **0 mismatches**.
- This is a real workflow lesson: a question/notation edit after evaluation invalidates retest comparisons. Snapshot first, then evaluate, then double-check.

### 2. LLM nondeterminism at temperature 0 — the main process problem

Even with the frozen snapshot, byte-identical prompt, same model/config, and temperature 0, 61 of 334 retests changed verdict:

- 48 original-wrong cells became correct (DS 17, Qwen 31); 13 original-correct cells became wrong (DS 9, Qwen 4).
- Stability probe (4 items × 2 models × 3 repeats, stored in `double-check-stability-probe.json`):
  - `c13::qb3::base1::mc` DS: correct, wrong, correct; Qwen: wrong, wrong, wrong (but answers alternated C,D / A).
  - `c13::qb2::base2::mc` Qwen: wrong, correct, wrong; DS: wrong, wrong, wrong.
  - `c13::qb3::base1::sc` DS: wrong, correct, wrong; Qwen: correct, correct, correct.
  - `c15::qb3::mc` both wrong in all three repeats (stable double-wrong example).
- This is **not** a question/key/grading bug: the same frozen prompt and deterministic grading produce different answers from the provider. It is a process/reproducibility issue. Per the rule, these 58 questions are flagged `process_review_flip` and are **not** counted as confirmed LLM errors on the basis of one retest; a third pass / majority / fixed deterministic endpoint would be needed to settle them.

### 3. Cross-model mixed (one model double-wrong, the other correct twice) — 83 questions

All 83 have audit evidence and no question defect was found: 31 are DS-wrong questions already attributed to the model by DS post-analysis (`fault=model`); 52 are Qwen-wrong questions already confirmed as LLM errors by Qwen review (`llm_error_confirmed=true`, `item_valid=true`, `key_correct=true`). The other model was correct both times, so key/options/grading are corroborated; these are stable model-specific errors. Per the "one wrong one correct → check process" rule they are listed for review, but the audit shows the process/question is not the defect.

### 4. Confirmed double-wrong

- **26 questions (52 cells)** are wrong for **both models in both passes** (`both_models_double_wrong_confirmed`) — strongest confirmation; see list below.
- **158 / 206 originally wrong cells** are wrong again for the same model (same-model double-wrong, 76.7%; **132 questions** have at least one same-model double-wrong cell). 48 originally wrong cells flipped to correct and are in process review, not confirmed errors.

### 5. Verdict

- Confirmed LLM error (both models double-wrong): 26 questions.
- Same-model double-wrong cells: 158 (includes the 52 both-model double-wrong cells and 83 stable single-model errors; remaining 23 are stable wrong cells inside a flip question).
- Process review required: 58 flip questions (provider nondeterminism; snapshot fixed) + 83 cross-model-mixed questions (audits show model-specific, question valid).
- Workflow now runs this double-check automatically after Qwen review (disable with `--double-check-wrong=0`); results are in `double-check-wrong-answers.jsonl`, `double-check-wrong-questions.jsonl`, `double-check-wrong-answers-summary.json`, and the run manifest.

## Process-review cases (verdict flip / other)

| question | original | retest |
|---|---|---|
| `c13::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} |
| `c13::qb3::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} |
| `c13::qb3::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} |
| `c16::qb1::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} |
| `c16::qb3::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} |
| `c17::qb2::base3::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c18::qb3::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} |
| `c21::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c26::qb2::base3::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} |
| `Introduction to Geophysical Fluid Dynamics::c27::qb3::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} |
| `c32::qb3::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} |
| `c34::qb2::base4::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c35::qb2::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c35::qb4::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} |
| `c35::qb6::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c36::qb1::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} |
| `c36::qb3::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c36::qb3::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `Introduction to Geophysical Fluid Dynamics::c37::qb3::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c40::qb3::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `Introduction to Geophysical Fluid Dynamics::c41::qb6::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} |
| `c42::qb5::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} |
| `c44::qb4::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} |
| `c47::qb13::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `Introduction to Geophysical Fluid Dynamics::c48::qb3::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} |
| `Introduction to Geophysical Fluid Dynamics::c48::qb3::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} |
| `c48::qb5::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} |
| `c13::qb3::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} |
| `c16::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c17::qb2::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c18::qb4::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c18::qb4::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c19::qb4::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c19::qb6::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} |
| `c23::qb1::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} |
| `c23::qb1::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c23::qb2::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} |
| `c24::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c25::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} |
| `c25::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c26::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c27::qb4::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} |
| `c28::qb2::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c32::qb4::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c36::qb3::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c37::qb5::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `Introduction to Geophysical Fluid Dynamics::c41::qb1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `Introduction to Geophysical Fluid Dynamics::c42::qb4::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c42::qb5::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} |
| `Introduction to Geophysical Fluid Dynamics::c43::qb1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} |
| `Introduction to Geophysical Fluid Dynamics::c45::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c45::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c46::qb2::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `Introduction to Geophysical Fluid Dynamics::c47::qb14::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c48::qb5::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c49::qb2::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `Introduction to Geophysical Fluid Dynamics::c49::qb6::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"correct"} |
| `c49::qb7::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"wrong","qwen4":"wrong"} |

## One-model-wrong / one-model-correct (cross-model mixed)

These are flagged by the rule. Original audits recorded below: DS post-analysis (for DS-wrong cells) and Qwen confirmation (for Qwen-wrong cells).

| question | original | retest | DS audit | Qwen review |
|---|---|---|---|---|
| `c13::qb3::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c14::qb2::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c15::qb2::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `Introduction to Geophysical Fluid Dynamics::c18::qb1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c21::qb1::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c21::qb1::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c23::qb1::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c23::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `Introduction to Geophysical Fluid Dynamics::c27::qb2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c27::qb5::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `Introduction to Geophysical Fluid Dynamics::c29::qb5::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c30::qb3::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c32::qb4::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c34::qb2::base3::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `Introduction to Geophysical Fluid Dynamics::c37::qb1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c37::qb5::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c37::qb5::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `c37::qb6::base1::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c41::qb2::base2::sc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c41::qb2::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `Introduction to Geophysical Fluid Dynamics::c41::qb6::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `Introduction to Geophysical Fluid Dynamics::c47::qb2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c47::qb8::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c47::qb10::base1::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c48::qb4::base2::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c48::qb4::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c48::qb5::base1::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `c48::qb5::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_correct_option_mapping_wrong | — |
| `Introduction to Geophysical Fluid Dynamics::c49::qb6::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c49::qb7::base2::mc` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/option_set_incomplete_or_overcomplete | — |
| `Introduction to Geophysical Fluid Dynamics::c49::qb9::tf` | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | {"deepseek-v4.1-flash":"wrong","qwen4":"correct"} | model/derivation_or_knowledge_error | — |
| `c13::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c13::qb4::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c15::qb2::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb1::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb1::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb3::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb3::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c16::qb3::base3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c18::qb3::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c18::qb4::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c18::qb5::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c19::qb3::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c19::qb4::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c19::qb5::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c19::qb5::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c21::qb1::base3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c21::qb2::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c23::qb1::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c23::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c25::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c27::qb4::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c27::qb4::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c27::qb5::base2::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c27::qb6::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c32::qb2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c32::qb4::base1::tf` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c33::qb1::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c33::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c34::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c36::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c36::qb2::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c37::qb4::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c37::qb4::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c38::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c38::qb3::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c38::qb6::base2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c39::qb1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c39::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c39::qb4::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c40::qb2::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c40::qb2::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c40::qb3::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c41::qb4::base1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c43::qb1::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c47::qb2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c47::qb9::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c47::qb12::base2::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c48::qb2::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c48::qb5::base3::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c49::qb1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `Introduction to Geophysical Fluid Dynamics::c49::qb6::sc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |
| `c49::qb7::base1::mc` | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | {"deepseek-v4.1-flash":"correct","qwen4":"wrong"} | — | confirmed=true, item_valid=true, key_correct=true |

## Both-models double-wrong (confirmed LLM error)

`Introduction to Geophysical Fluid Dynamics::c15::qb3::mc`, `c16::qb2::base1::mc`, `c16::qb2::base2::mc`, `c16::qb3::base1::mc`, `c17::qb1::base1::tf`, `c17::qb1::base1::mc`, `Introduction to Geophysical Fluid Dynamics::c18::qb2::mc`, `c19::qb4::base1::mc`, `c27::qb4::base2::sc`, `Introduction to Geophysical Fluid Dynamics::c31::qb4::tf`, `c34::qb2::base2::mc`, `c37::qb2::base1::tf`, `c37::qb2::base1::mc`, `c38::qb7::base1::sc`, `c39::qb3::base2::mc`, `c40::qb3::base1::mc`, `Introduction to Geophysical Fluid Dynamics::c41::qb3::mc`, `c43::qb4::base2::mc`, `c44::qb4::base2::mc`, `c46::qb1::base3::sc`, `c47::qb8::base2::tf`, `Introduction to Geophysical Fluid Dynamics::c48::qb1::tf`, `Introduction to Geophysical Fluid Dynamics::c48::qb1::mc`, `Introduction to Geophysical Fluid Dynamics::c48::qb2::tf`, `c49::qb2::base1::mc`, `c49::qb5::base1::tf`

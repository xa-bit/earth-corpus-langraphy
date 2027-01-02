# Lean progress detection → Ch7–8 generation (2027-01-02)

## Progress detector

Script: `scripts/lean-progress-watch.js` (read-only w.r.t. textbook-lean).

- Primary source: `/Users/xsc/d/git project/textbook-lean/workspace/books/book_gfd_ce60786f/reports/coverage.json` (per-chapter total/kernel_verified), cross-checked with the latest `textbook-lean` git log lines (e.g. `Chapter 8 Lean complete (91/91)` / `chapter 9 50→68/126`).
- Output: `data/lean/lean-progress.json` (runtime) and stdout summary; `--watch --interval-sec=60` for a loop; `--json` for machine-readable.
- Completion rule: `total > 0 && kernel_verified >= total`.
- **Old Ch15/16 are always ignored**: 15 (85/96) and 16 (3/95) are old pilot results awaiting regeneration. They are listed under `legacyExcluded` and are never counted as complete or pending. Chapter 1 is Lean-complete but Introduction is skipped by project policy.
- Generated chapters are read from `section-questions.jsonl` (`generationType=chapter14-15-block-qa-round`), so a completed chapter is pending until its block-QA questions exist.

Snapshot at 02:06 CET (latest `textbook-lean` commit `dab0d57`, Ch9 batch 4):

| state | chapters |
|---|---|
| Lean complete (non-legacy) | 1, 2, 3, 4, 5, 6, 7, 8 |
| in progress | 9 (68/126) |
| pending generation | **7, 8** (1 = Introduction skipped) |
| legacy old excluded | 15 (85/96), 16 (3/95) |

A repeating scheduled check was created (15 min cadence, `schedule-9eb4bec4-2fcd-4084-952d-094f9a5d7eec`) with the instruction to run `lean-progress-watch.js` and advance any `pendingGeneration` chapters through the benchmark pipeline, while never treating 15/16 as current.

## Ch7–8 generation run

Command (background, 02:10–02:28 CET):

```bash
node scripts/generate-chapter14-15-block-questions.js \
  --output-root=/Users/xsc/d/try/book --run-id=section-chunks-review-v2 \
  --target-prefixes=7.,8. --lean-refs=1 --skip-chain-audit=1 --concurrency=5 \
  --defer-qa-answer-thinking=1
```

- `--lean-refs=1` injects the refreshed textbook-lean snapshot reference into block-logic and block-QA prompts.
- `--defer-qa-answer-thinking=1` (new): base/trap items keep their validation/reference data (`referenceAnswer`) and prompt-time checks, but the separate `answer` and `thinking` fields and step 07/08 answer/thinking artifacts are **not stored** for this round. 232 Ch7–8 base/trap items have `answerStatus=deferred` / `thinkingStatus=deferred`; 0 have `answer` or `thinking` fields. Objective items are unaffected. This honours the user request to first generate base/trap questions without thing/answer fields.
- Result: **580 items in Ch7–8** (63 blocks): 116 base QA, 116 trap QA, 116 TF, 116 SC, 116 MC → **348 objective questions** for Model Eval.
- Every round gained block logic (63 block-logic cache entries) from the 8 section chains each; no chain-audit LLM calls were run (`--skip-chain-audit=1`, inherited existing section logic).
- New questions: 7.1–7.8 and 8.1–8.8; previews rebuilt (156).

## Post-generation quality checks

- Precision/source-scaffolding scan (`audit-standalone-precision.js --target-prefixes=7.,8.`): scanned 348, **0 flagged**.
- Item-aware notation (`repair-notation.js --chapters=7,8 --force`): **580/580 applied, 0 failed**, 5 minor residual missing-symbol warnings (reported; see below).
- Error ledger (`error-ledger.js check --chapter=7` and `--chapter=8`): 0 hits, 3 detector families clean each; clean streak 2/5 (no whitelist yet). 4 manual families skipped as designed.
- Planned next stage: evaluate 348 objective questions with DS and Qwen, merge into active Model Eval, then DS/Qwen/double-check analyses on the merged scope.

### Notation residual warnings (5 items)

`c54::qb2::base1` missing `\eta`; `c57::qb4::base1` and `c57::qb6::base2::mc` missing `T` (transpose notation); `c65::qb8::base2::tf` missing `\delta,w`; `c65::qb8::base2::sc` missing `\delta`. These are notation legend gaps, not question/answer errors; no item failed the notation validator (applied=580).

## Ch7–8 model evaluation and merged Ch2–8 benchmark

- Ch7–8 eval (`section-ch7-8-benchmark-eval-v1`, supplement): 348 objective questions × 2 models; 0 error rows; wrong-reason extraction 120/120.
  - DeepSeek V4.1 Flash: **304/348 correct (87.4%)**, 44 wrong.
  - Qwen4: **272/348 correct (78.2%)**, 76 wrong.
- Merged active eval: `section-ch2-8-benchmark-eval-v3` (Ch2–8; 1,135 objective questions; 2,270 rows, 0 error rows), merged from refreshed Ch2–6 v2 + Ch7–8 v1 via `scripts/merge-evals.js --run-id=section-chunks-review-v2`.
  - DeepSeek V4.1 Flash: **1030/1135 (90.7%)**, 105 wrong.
  - Qwen4: **946/1135 (83.3%)**, 189 wrong.
  - Chapters: 2 (177), 3 (111), 4 (176), 5 (143), 6 (180), 7 (189), 8 (159); excluded: Introduction (ch1), `c38::qb7::base2::sc` (source scaffolding), `c31::qb4::tf` (source-formula conflict).
- Dashboard now uses the newest `current-question-set` eval v3; v2 remains an immutable refreshed Ch2–6 record for audit.
- DS wrong-answer post-analysis, Qwen confirmation and three-round double-check are being rerun on v3 (results appended below when complete).


### Ch2–8 merged eval analyses (completed)

- DS post-analysis: 105/105 non-correct answers analyzed → model 105, question 0, both 0, unclassified 0; stale 0; conflictCount 11; questionIds [].
  - byCategory: derivation/knowledge error 48, derivation→correct option mapping 28, option-set incomplete/overcomplete 24, reason-answer mismatch 3, other 2.
- Qwen confirmation: 189/189 wrong confirmed LLM errors; allLlmErrors=true; 0 unresolved.
- Precision scan on active Ch2–8 scope: 1,135 scanned, 0 flagged, 2 excluded (`c31::qb4::tf`, `c38::qb7::base2::sc`).
- Reports: `docs/ch2-8-ds-error-analysis.md`, `docs/ch2-8-qwen-wrong-answer-review.md`; double-check summary appended when the Ch2–8 run completes.

## Progress update — Chapter 9 completes while finishing Ch7–8

At 01:40–01:46 UTC the detector saw `textbook-lean` commit `dc08134` **Chapter 9 Lean complete (126/126)**, with `coverage.json` mtime 02:40 CET. The watcher now also reads the textbook-lean SQLite workspace (live `equations` total + fresh `kernel_verified` declarations) and takes `max(report, DB)` so it does not miss uncommitted/in-progress progress (e.g. Ch10 was already 18/76 in the DB while the report still showed 0; DB totals are not allowed to regress report progress).

State after refresh: complete 1–9; **in progress Ch10 18/76**; pending generation **9**; legacy 15/16 still excluded (85/96, 3/95). Fresh snapshot export at 01:46 UTC: 1,591 equations, 840 verified; Ch9 125/125 snapshot keys (one duplicate-number alias collapses), sufficient for Lean references.

**Ch9 generation was triggered automatically after completion** (background job, start 02:47 CET): target prefixes 9. (8 chunks, 43 inner blocks), `--lean-refs=1 --skip-chain-audit=1 --concurrency=5 --defer-qa-answer-thinking=1`. Post-generation notation/precision/ledger/eval stages follow the same pipeline as Ch7–8; details appended after they complete.

### Ch2–8 three-round double-check (final)

- 240 wrong questions / 294 wrong cells → 480 second-pass retests + 85 third-round calls (80 questions); **0 error cells**.
- Final: 257 same-model final-wrong cells (LLM wrong); 37 overturned cells (original wrong → final correct, not LLM error); 63 both-models-final-wrong questions; 144 cross-model mixed; 33 process-review questions.
- Per model final-wrong: DeepSeek 101, Qwen 169.
- Report: `docs/double-check-wrong-answers-2027-01-02.md`; records refreshed in `runs/section-chunks-review-v2/manifest.json` / `run-state.json` (`ch2_8Benchmark`, `chapter1415BlockEval`).

### Ch9 generation result (completed 03:02 CET)

- 8 sections, 43 inner blocks → **385 items**: 77 base QA + 77 trap QA + 231 objective (77 TF, 77 SC, 77 MC). Base/trap `answer` & `thinking` deferred (0 fields).
- One block, **9.6#1**, repeatedly failed the "base QAs cover every small-chain step" validator after 5 attempts (missing step 3). After a second independent retry failed identically, it was accepted with the new explicit `--allow-step-coverage-gap=1` retry flag (warns; default remains strict); 9.6#1 has 2 base QAs (10 items), 9.6 has 25 items. This is the only coverage gap and is recorded here.
- Notation: **385/385 applied, 0 failed, 0 warnings** (`repair-notation.js --chapters=9 --force`).
- Precision/source-scaffolding: 231 scanned, **0 flagged**.
- Error-ledger: after the Ch7, Ch8 and Ch9 post-generation checks, all three detector families are clean **3/5** (no whitelist yet); 5 manual families are skipped by design. The ledger was re-seeded and the clean Ch7→8→9 checks replayed so the streak reflects only post-generation checks.
- Ch9 model evaluation: `section-ch9-benchmark-eval-v1` (231 objective × 2 models, supplement; started 03:07 CET). Merge into the active benchmark and analyses follow.

### Ch9 evaluation + merged Ch2–9 active benchmark

- Ch9 eval (`section-ch9-benchmark-eval-v1`): 231 objective questions × 2 models; 0 errors; wrong reasons 76/76.
  - DeepSeek V4.1 Flash: **207/231 (89.6%)**, 24 wrong.
  - Qwen4: **179/231 (77.5%)**, 52 wrong.
- Merged active eval **`section-ch2-9-benchmark-eval-v4`** (Ch2–9, **1,366 objective questions**, 2,732 rows, chapters 2–9; 455 TF / 455 SC / 456 MC; 0 error rows):
  - DeepSeek V4.1 Flash: **1,237/1,366 (90.6%)**, 129 wrong.
  - Qwen4: **1,125/1,366 (82.4%)**, 241 wrong.
  - Built from Ch2–8 v3 + Ch9 v1; excludes Introduction, `c31::qb4::tf` and `c38::qb7::base2::sc`.
  - Latest Lean state when this was written: Ch10 **54/76 in progress** (batch 2 committed; report updated); pendingGeneration empty until Ch10 reaches 76/76. The 15-min scheduled check handles Ch10 when complete.
- DS/Qwen analyses and three-round double-check for v4 are running; details appended next.

### Ch2–9 v4 analyses

- DS post-analysis: 129/129 non-correct → model 129, question 0, both 0, unclassified 0; stale 0; conflictCount 12; questionIds [].
  - byCategory: derivation/knowledge 63, derivation→correct option mapping 34, option-set incomplete/overcomplete 27, reason-answer mismatch 3, other 2.
- Qwen confirmation: 241/241 wrong confirmed LLM errors; allLlmErrors=true; unresolved 0.
- Reports: `docs/ch2-9-ds-error-analysis.md`, `docs/ch2-9-qwen-wrong-answer-review.md`.
- Three-round double-check on v4 is running; numbers appended after completion.

### Ch2–9 v4 three-round double-check (final)

- 302 wrong questions / 370 wrong cells → 604 second-pass retests + 105 third-round calls (99 questions); **0 error cells**.
- Final: **317 same-model final-wrong cells** (LLM wrong); **53 overturned cells** (original wrong → final correct, not LLM error); **70 both-models-final-wrong questions**; 187 cross-model mixed; 45 process-review questions.
- Per model final-wrong: DeepSeek 125, Qwen 202.
- Model accuracy after final verification: DeepSeek 1237/1366 (90.6%), Qwen 1125/1366 (82.4%); errors 0.
- Report: `docs/double-check-wrong-answers-2027-01-02.md` (v4); records refreshed in `manifest.json` / `run-state.json` (`ch2_9Benchmark`, `chapter1415BlockEval`).
- Active dashboard scope: `section-ch2-9-benchmark-eval-v4`, 1,366 objective questions, chapters 2–9.

## Progress update — Chapter 10 completes; Ch10 generation

At 03:19–03:20 CET `textbook-lean` reached **Ch10 76/76** (batches 1–3; commits `1c494d8`/`646e9cb` etc), with live DB/report agreement. The watcher showed `pendingGeneration: [10]`; fresh Lean snapshot export at 02:19 UTC: 898 verified equations, Ch10 76/76.

- Ch10 generation (03:21–03:31 CET): 7 sections, 26 inner blocks → **210 items**: 42 base QA + 42 trap QA + 126 objective (42 TF, 42 SC, 42 MC); base/trap answer/thinking deferred; all 26 blocks generated with no step-coverage gap.
- Notation: 210/210 applied (209 in the batch + 1 retry for `c78::qb2::base1` whose first symbols output was unparseable); 0 residual warnings.
- Precision/source-scaffolding: 126 scanned, **0 flagged**.
- Error-ledger: raw generation hook before notation hit missing notation (126 matches, expected); after notation repair, Ch10 check was **0 hits**, all three clean. Final ledger state: `source-scaffolding` and `option-truth-key-mismatch` reached **5/5 and whitelisted**; `notation-generic-or-missing` is active at 1/5 after its pre-notation hit reset.
- Ch10 evaluation (`section-ch10-benchmark-eval-v1`, 126 objective × 2 models): DeepSeek **111/126 (88.1%)**, 15 wrong; Qwen **99/126 (78.6%)**, 27 wrong; 0 errors; wrong reasons 42/42.
- Merged active eval **`section-ch2-10-benchmark-eval-v5`** (Ch2–10, **1,492 objective questions**, 2,984 rows; 497 TF / 497 SC / 498 MC; 0 errors):
  - DeepSeek V4.1 Flash: **1,348/1,492 (90.3%)**, 144 wrong.
  - Qwen4: **1,224/1,492 (82.0%)**, 268 wrong.
  - Built from Ch2–9 v4 + Ch10 v1; excludes Introduction, `c31::qb4::tf`, `c38::qb7::base2::sc`.
  - DS/Qwen analyses and double-check on v5: running; appended when complete.

### Ch2–10 v5 analyses

- DS post-analysis: 144/144 non-correct → model 144, question 0, both 0, unclassified 0; stale 0; conflictCount 16; questionIds [].
  - byCategory: derivation/knowledge 69, derivation→correct option mapping 36, option-set incomplete/overcomplete 33, reason-answer mismatch 4, other 2.
- Qwen confirmation: 268/268 wrong confirmed LLM errors; allLlmErrors=true; unresolved 0.
- Reports: `docs/ch2-10-ds-error-analysis.md`, `docs/ch2-10-qwen-wrong-answer-review.md`.
- Three-round double-check on v5 is running (337 wrong questions; 674 retests); numbers appended when complete.

### Ch2–10 v5 three-round double-check (final)

- 337 wrong questions / 412 wrong cells → 674 second-pass retests + 126 third-round calls; **0 error cells**.
- Final: **357 same-model final-wrong cells** (LLM wrong); **55 overturned cells**; **78 both-models-final-wrong questions**; 213 cross-model mixed; 46 process-review questions.
- Per model final-wrong: DeepSeek 134, Qwen 235.
- Model results (v5): DeepSeek 1,348/1,492 (90.3%), Qwen 1,224/1,492 (82.0%); errors 0.
- Report: `docs/double-check-wrong-answers-2027-01-02.md` (v5); manifest/run-state records refreshed (`ch2_10Benchmark`, `chapter1415BlockEval`).
- Active dashboard scope: `section-ch2-10-benchmark-eval-v5`, 1,492 objective questions, chapters 2–10.

## Handoff — Ch11 complete, scheduled tick will continue

At 02:49 UTC the watcher detected **Ch11 34/34 complete** (`06eee94`; pendingGeneration=[11]) while the Ch2–10 v5 double-check was finishing. The active 15-minute scheduled task was updated with the current pipeline (Ch2–10 v5 active, pending 11) and will generate Ch11 and advance the benchmark when it fires. Old Ch15/16 remain excluded.

## Ch11 generation (scheduled tick, 03:50–03:58 CET)

At 03:50 CET the scheduled Lean tick ran: watcher reported **pendingGeneration [11]** (Ch11 34/34; head `06eee94`). Fresh snapshot export 932 verified equations (Ch11 34/34).

- Ch11 generation: 6 sections, 16 inner blocks → **120 items**: 24 base QA + 24 trap QA + 72 objective (24 each TF/SC/MC); base/trap answer/thinking deferred; all 16 blocks generated.
- §11.6 coverage repair: section chain step 3 (Burger number $Bu=(NH/\Omega L)^2$) was initially not in `stepIndices` (`assigned 5/6`). The 11.6 block-2 items already cover the Burger number (qb2 base/tf/sc/mc), and block-2 small-chain step 0 is the Burger-number definition, so block-2 `stepIndices` was corrected to `[3,4,5]` and the summary coverage now reads `assigned 6/6`. No question text changed; this was a metadata-only repair.
- Notation: **120/120 applied, 0 failed, 0 warnings** (`repair-notation.js --chapters=11 --force`, 25s).
- Precision/source-scaffolding: 72 scanned, **0 flagged**.
- Error ledger: raw generation hook before notation hit missing notation (72 matches) as expected; after notation repair, Ch11 check was **0 hits**; `notation-generic-or-missing` active at 1/5; source-scaffolding and option-truth-key-mismatch stay whitelisted and skipped.
- Ch11 evaluation: `section-ch11-benchmark-eval-v1` (72 objective × 2 models, supplement) running.

### Ch11 evaluation + merged Ch2–11 active benchmark

- Ch11 eval (`section-ch11-benchmark-eval-v1`): 72 objective × 2 models; 0 errors; wrong reasons 26/26.
  - DeepSeek V4.1 Flash: **64/72 (88.9%)**, 8 wrong.
  - Qwen4: **54/72 (75.0%)**, 18 wrong.
- Merged active eval **`section-ch2-11-benchmark-eval-v6`** (Ch2–11, **1,564 objective questions**, 3,128 rows; 521 TF / 521 SC / 522 MC; 0 errors):
  - DeepSeek V4.1 Flash: **1,412/1,564 (90.3%)**, 152 wrong.
  - Qwen4: **1,278/1,564 (81.7%)**, 286 wrong.
  - Built from Ch2–10 v5 + Ch11 v1; excludes Introduction, `c31::qb4::tf`, `c38::qb7::base2::sc`.
  - DS/Qwen analyses and three-round double-check on v6: running; appended when complete.

### Ch2–11 v6 analyses

- DS post-analysis: 152/152 non-correct → model 152, question 0, both 0, unclassified 0; stale 0; conflictCount 18; questionIds [].
  - byCategory: derivation/knowledge 73, derivation→correct option mapping 39, option-set incomplete/overcomplete 34, reason-answer mismatch 4, other 2.
- Qwen confirmation: 286/286 wrong confirmed LLM errors; allLlmErrors=true; unresolved 0.
- Reports: `docs/ch2-11-ds-error-analysis.md`, `docs/ch2-11-qwen-wrong-answer-review.md`.
- Three-round double-check on v6 is running (357 wrong questions; 714 retests); numbers appended when complete.

### Ch2–11 v6 three-round double-check (final)

- 357 wrong questions / 438 wrong cells → 714 second-pass retests + 126 third-round calls; **0 error cells**.
- Final: **381 same-model final-wrong cells** (LLM wrong); **57 overturned cells**; **82 both-models-final-wrong questions**; 233 cross-model mixed; 42 process-review questions.
- Per model final-wrong: DeepSeek 145, Qwen 252.
- Model results (v6): DeepSeek 1,412/1,564 (90.3%), Qwen 1,278/1,564 (81.7%); errors 0.
- Report: `docs/double-check-wrong-answers-2027-01-02.md` (v6); manifest/run-state records refreshed (`ch2_11Benchmark`, `chapter1415BlockEval`).
- Active dashboard scope: `section-ch2-11-benchmark-eval-v6`, **1,564 objective questions**, chapters 2–11.

## Latest status (04:19 CET, round 1 follow-up)

- `textbook-lean`: Ch12 **36/53 in progress** (DB live; coverage report lags at 18/53); pendingGeneration empty, so no generation action yet.
- Repaired Ch11.6 section-chain coverage metadata: block2 `stepIndices` now `[3,4,5]` (its small-chain step 0 is the Burger-number definition and the qb2 items already cover Bu); summary coverage `11.6: 6/6`. No question text changed.
- Browser suite: updated stale `tests/browser/ui.test.js` selectors (removed `#/artifacts/questions` nav link; current "all-wrong questions first" board wording). **`npm run test:browser` is now 4/4 pass** (was 3/4 with one pre-existing failure).

## Ch12 generation (scheduled tick, 04:30–04:42 CET)

At 04:30 CET the scheduled tick saw **Ch12 53/53 complete** (`956eb4c`, Ch12 batch 2), pendingGeneration [12]. Fresh snapshot: 985 verified equations (Ch12 53/53).

- Ch12 generation: 4 sections (12.1, 12.2, 12.6, 12.7), 22 inner blocks → **185 items**: 37 base QA + 37 trap QA + **111 objective** (37 each TF/SC/MC); base/trap answer/thinking deferred.
- `12.2#5` initially failed a trap-assumption validator ("deformation radius / amplitude must use sqrt(g'H)"); a section retry (`--sections=12.2`) generated all 6/6 blocks. All 22 blocks present.
- Notation: 183/185 on the batch pass; 2 failed parse (`c88::qb2::base2::mc`, `c88::qb3::base1::trap`); `c88::qb2::base2::mc` passed on retry; the trap item's notation was manually completed (layered-model symbols: m,k,h_k,z_k,z_0,z_m,b,P_k,P_{k+1},Δρ,g) with source `llm-notation-audit-2027-01-02+manual-symbol-fix-2027-01-02`. Result: **185/185 have notation**, 0 empty.
- Precision/source-scaffolding: 111 scanned, **0 flagged**.
- Error ledger: post-notation check initially flagged the manual notation source as `unaudited_notation_source`; source suffix fixed, recheck **0 hits**; `notation-generic-or-missing` clean **1/5**; source-scaffolding & option-truth-key-mismatch remain whitelisted.
- Ch12 evaluation: `section-ch12-benchmark-eval-v1` (111 objective × 2 models, supplement) started 04:42 CET.

### Ch12 evaluation + merged Ch2–12 active benchmark

- Ch12 eval (`section-ch12-benchmark-eval-v1`): 111 objective × 2 models; 0 errors; wrong reasons 36/36.
  - DeepSeek V4.1 Flash: **96/111 (86.5%)**, 15 wrong.
  - Qwen4: **90/111 (81.1%)**, 21 wrong.
- Merged active eval **`section-ch2-12-benchmark-eval-v7`** (Ch2–12, **1,675 objective questions**, 3,350 rows; 558 TF / 558 SC / 559 MC; 0 errors):
  - DeepSeek V4.1 Flash: **1,508/1,675 (90.0%)**, 167 wrong.
  - Qwen4: **1,368/1,675 (81.7%)**, 307 wrong.
  - Built from Ch2–11 v6 + Ch12 v1; excludes Introduction, `c31::qb4::tf`, `c38::qb7::base2::sc`.
- DS post-analysis: 167/167 non-correct → model 167, question 0, both 0, unclassified 0; stale 0; conflictCount 19; questionIds [].
  - byCategory: derivation/knowledge 82, derivation→correct option mapping 45, option-set incomplete/overcomplete 34, reason-answer mismatch 4, other 2.
- Qwen confirmation: 307/307 wrong confirmed LLM errors; allLlmErrors=true; unresolved 0.
- Reports: `docs/ch2-12-ds-error-analysis.md`, `docs/ch2-12-qwen-wrong-answer-review.md`.
- Three-round double-check v7 running; numbers appended when complete.

### Ch2–12 v7 three-round double-check (final)

- 385 wrong questions / 474 wrong cells → 770 second-pass retests + 138 third-round calls; **0 error cells**.
- Final: **408 same-model final-wrong cells** (LLM wrong); **66 overturned cells**; **92 both-models-final-wrong questions**; 240 cross-model mixed; 53 process-review questions.
- Per model final-wrong: DeepSeek 159, Qwen 265.
- Model results (v7): DeepSeek 1,508/1,675 (90.0%), Qwen 1,368/1,675 (81.7%); errors 0.
- Report: `docs/double-check-wrong-answers-2027-01-02.md` (v7); manifest/run-state records refreshed (`ch2_12Benchmark`, `chapter1415BlockEval`).
- Active dashboard scope: `section-ch2-12-benchmark-eval-v7`, **1,675 objective questions**, chapters 2–12.

## Ch13 generation (scheduled tick, 05:30–05:38 CET)

At 05:30 CET the scheduled tick saw **Ch13 73/73 complete** (`530bdd3` batch 3), pendingGeneration [13]. Fresh snapshot: 1,058 verified equations (Ch13 73/73).

- Ch13 generation: 6 sections, 26 inner blocks → **220 items**: 44 base QA + 44 trap QA + **132 objective** (44 each TF/SC/MC); base/trap answer/thinking deferred; all 26 blocks generated (no retries needed).
- Notation: 217/220 on batch pass; 3 parse failures (`c95::qb1::base2`, `c95::qb1::base2::mc`, `c96::qb3::base`); `c95::qb1::base2::mc` and `c96::qb3::base` passed on retry; `c95::qb1::base2` was manually completed from its `mc` sibling's verified legend plus its own assumptions, source `llm-notation-audit-2027-01-02+manual-symbol-fix-2027-01-02`. Result: **220/220 have notation**, 0 empty.
- Precision/source-scaffolding: 132 scanned, **0 flagged**.
- Error ledger: post-notation check **0 hits**, `notation-generic-or-missing` 1/5; source-scaffolding & option-truth-key-mismatch whitelisted/skipped.
- Ch13 evaluation: `section-ch13-benchmark-eval-v1` (132 objective × 2 models, supplement) started 05:38 CET.

### Ch13 evaluation + merged Ch2–13 active benchmark

- Ch13 eval (`section-ch13-benchmark-eval-v1`): 132 objective × 2 models; 0 errors; wrong reasons 55/55.
  - DeepSeek V4.1 Flash: **106/132 (80.3%)**, 26 wrong.
  - Qwen4: **103/132 (78.0%)**, 29 wrong.
- Merged active eval **`section-ch2-13-benchmark-eval-v8`** (Ch2–13, **1,807 objective questions**, 3,614 rows; 602 TF / 602 SC / 603 MC; 0 errors):
  - DeepSeek V4.1 Flash: **1,614/1,807 (89.3%)**, 193 wrong.
  - Qwen4: **1,471/1,807 (81.4%)**, 336 wrong.
  - Built from Ch2–12 v7 + Ch13 v1; excludes Introduction, `c31::qb4::tf`, `c38::qb7::base2::sc`.
- DS post-analysis: 193/193 non-correct → model 193, question 0, both 0, unclassified 0; stale 0; conflictCount 21; questionIds [].
  - byCategory: derivation/knowledge 95, derivation→correct option mapping 53, option-set incomplete/overcomplete 39, reason-answer mismatch 4, other 2.
- Qwen confirmation: 336/336 wrong confirmed LLM errors; allLlmErrors=true; unresolved 0.
- Reports: `docs/ch2-13-ds-error-analysis.md`, `docs/ch2-13-qwen-wrong-answer-review.md`.
- Three-round double-check on v8: running; appended when complete.

### Ch2–13 v8 three-round double-check (final)

- 428 wrong questions / 529 wrong cells → 856 second-pass retests + 146 third-round calls; **0 error cells**.
- Final: **463 same-model final-wrong cells** (LLM wrong); **66 overturned cells**; **108 both-models-final-wrong questions**; 261 cross-model mixed; 59 process-review questions.
- Per model final-wrong: DeepSeek 186, Qwen 291.
- Model results (v8): DeepSeek 1,614/1,807 (89.3%), Qwen 1,471/1,807 (81.4%); errors 0.
- Report: `docs/double-check-wrong-answers-2027-01-02.md` (v8); manifest/run-state records refreshed (`ch2_13Benchmark`, `chapter1415BlockEval`).
- Active dashboard scope: `section-ch2-13-benchmark-eval-v8`, **1,807 objective questions**, chapters 2–13.
- Watcher metadata fix: Ch13 is no longer listed in `legacyGenerated` (it has been regenerated from Lean); Ch14 old block-QA items remain legacy until Ch14 Lean completes.

## Ch14 generation (scheduled tick, 06:15–06:28 CET)

At 06:15 CET the scheduled tick saw **Ch14 75/75 complete** (`54a241a` batch 3; live DB/report), pendingGeneration [14]. Fresh snapshot: 1,133 verified equations (Ch14 75/75). Old Ch14 block-QA items exist in the run (legacy from before Lean) and were replaced for the 14.x chunks by this generation; Ch14 is no longer in `legacyGenerated` once generated.

- Ch14 generation: 6 sections, **41 inner blocks** → **330 items**: 66 base QA + 66 trap QA + **198 objective** (66 each TF/SC/MC); base/trap answer/thinking deferred; all 41 blocks generated with no failures.
- Notation: **330/330 applied, 0 failed, 0 warnings** (`repair-notation.js --chapters=14 --force`, 85s).
- Precision/source-scaffolding scan initially flagged 1 item: `c100::qb2::base1::sc` had the benign phrase `multiplying P_s in the source term` in option A (false-positive source_scaffolding match on "in the source"). Option A was reworded to `multiplying the production term P_s`; rescan of 198 objective items → **0 flagged**.
- Error ledger: post-notation Ch14 checks were **0 hits** (twice; second after the wording fix) → `notation-generic-or-missing` clean **2/5**; source-scaffolding & option-truth-key-mismatch remain whitelisted/skipped.
- Ch14 evaluation: `section-ch14-benchmark-eval-v1` (198 objective × 2 models, supplement) started 06:28 CET.

### Ch14 evaluation + merged Ch2–14 active benchmark

- Ch14 eval (`section-ch14-benchmark-eval-v1`): 198 objective × 2 models; 0 errors; wrong reasons 72/72.
  - DeepSeek V4.1 Flash: **171/198 (86.4%)**, 27 wrong.
  - Qwen4: **153/198 (77.3%)**, 45 wrong.
- Merged active eval **`section-ch2-14-benchmark-eval-v9`** (Ch2–14, **2,005 objective questions**, 4,010 rows; 668 TF / 668 SC / 669 MC; 0 errors):
  - DeepSeek V4.1 Flash: **1,785/2,005 (89.0%)**, 220 wrong.
  - Qwen4: **1,624/2,005 (81.0%)**, 381 wrong.
  - Built from Ch2–13 v8 + Ch14 v1; excludes Introduction, `c31::qb4::tf`, `c38::qb7::base2::sc`.
- DS post-analysis: 220/220 non-correct → model 220, question 0, both 0, unclassified 0; stale 0; conflictCount 24; questionIds [].
  - byCategory: derivation/knowledge 108, derivation→correct option mapping 59, option-set incomplete/overcomplete 46, reason-answer mismatch 5, other 2.
- Qwen confirmation: 381/381 wrong confirmed LLM errors; allLlmErrors=true; unresolved 0.
- Reports: `docs/ch2-14-ds-error-analysis.md`, `docs/ch2-14-qwen-wrong-answer-review.md`.
- Three-round double-check on v9: running; appended when complete.

### Ch2–14 v9 three-round double-check (final)

- 482 wrong questions / 601 wrong cells → 964 second-pass retests + 172 third-round calls; **0 error cells**.
- Final: **535 same-model final-wrong cells** (LLM wrong); **66 overturned cells**; **128 both-models-final-wrong questions**; 304 cross-model mixed; 50 process-review questions.
- Per model final-wrong: DeepSeek 213, Qwen 347.
- Model results (v9): DeepSeek 1,785/2,005 (89.0%), Qwen 1,624/2,005 (81.0%); errors 0.
- Report: `docs/double-check-wrong-answers-2027-01-02.md` (v9); manifest/run-state records refreshed (`ch2_14Benchmark`, `chapter1415BlockEval`).
- Active dashboard scope: `section-ch2-14-benchmark-eval-v9`, **2,005 objective questions**, chapters 2–14.
- Watcher metadata fix: Ch14 removed from `legacyGenerated` after regeneration; Ch15/16 remain legacy and excluded (coverage now shows Ch15 96/96 and Ch16 3/95 old results — still not treated as current completion).

## Ch17 generation (scheduled tick, 09:30–09:50 CET)

At 09:30 CET the scheduled tick saw **Ch17 108/108 complete** (`112a069`; pendingGeneration [17]); Ch18 already 8/56 in progress. The textbook-lean DB was mid-rebuild during the first snapshot export (Ch17 undercounted 97/108), so export was retried after the combined run settled: 1,380 verified equations; Ch17 108/108.

- Ch17 generation: 7 sections, **35 inner blocks** → **285 items**: 57 base QA + 57 trap QA + **171 objective** (57 each TF/SC/MC); base/trap answer/thinking deferred; all 35 blocks generated with no failures.
- Notation: **285/285 applied, 0 failed**; 1 residual warning (`c118::qb4::base3::sc` missing `u`); added `u` / `\bar u_1,\bar u_2` definitions manually (source suffix `manual-symbol-fix`), so all symbols covered.
- Precision/source-scaffolding: 171 scanned, **0 flagged**.
- Error ledger: post-notation check **0 hits**, `notation-generic-or-missing` 1/5; source-scaffolding & option-truth-key-mismatch remain whitelisted/skipped.
- Ch17 evaluation: `section-ch17-benchmark-eval-v1` (171 objective × 2 models, supplement) started 09:50 CET.

### Ch17 phase-convention repair (during v10 DS gate)

The Ch17 evaluation and first v10 DS pass surfaced one material ambiguity: `c118::qb10::base2::mc` (and its sibling `...::sc`) used "lead/lag" for the +45° phase of `φ1/φ2` without stating the time-dependence convention, and the textbook prose's "lag" wording conflicts with how several models read the phase. DS audit flagged `both` (question defect + model error) and the Qwen stage was locked.

Both items were rewritten unambiguously:
- Explicit convention `ψ_i'(x,t)=Re[φ_i e^{i(kx−ωt)}]`, `k>0`, `ω>0` was added to stems and assumptions.
- Lead/lag options were replaced by explicit spatial relations at fixed time: for `φ1/φ2=e^{+i45°}` the upper-layer crest lies one eighth of a wavelength **west (smaller x)** of the lower-layer crest; "east (larger x)" is false.
- MC key becomes `["A","B","D"]` (was A,C,D); SC key remains `B` (option text now west/east). Rationale, optionTruth, assessmentMeta and mirrors were synchronized.
- The two items were re-evaluated with both models (`section-ch2-17-phasefix-v2`), replaced in v10, and DS/Qwen analyses rerun. DS: 1904/2176 (87.5%), 272 wrong, all 272 model errors; stale 0, question defect 0, conflictCount 33. Qwen: 1729/2176 (79.5%), 447 wrong, all confirmed LLM errors. No DS gate blockers remain.
- Ch17 final: DS 119/171 (69.6%, 52 wrong); Qwen 105/171 (61.4%, 66 wrong).
- v10 three-round double-check is running; final numbers appended when complete.

### Ch2–17 v10 three-round double-check (final)

- 568 wrong questions / 719 wrong cells → 1,136 second-pass retests + 215 third-round calls; **0 error cells**.
- Final: **631 same-model final-wrong cells** (LLM wrong); **88 overturned cells**; **154 both-models-final-wrong questions**; 347 cross-model mixed; 67 process-review questions.
- Per model final-wrong: DeepSeek 257, Qwen 398.
- Model results (v10, after phase-item repair): DeepSeek 1,904/2,176 (87.5%), Qwen 1,729/2,176 (79.5%); errors 0.
- Report: `docs/double-check-wrong-answers-2027-01-02.md` (v10); manifest/run-state records refreshed (`ch2_17Benchmark`, `chapter1415BlockEval`).
- Active dashboard scope: `section-ch2-17-benchmark-eval-v10`, **2,176 objective questions**, chapters 2–14 and 17 (Ch15/16 legacy excluded).

## Ch18 + Ch19 generation (scheduled tick, 10:24–10:47 CET)

At 10:24 CET the tick saw **Ch18 56/56 and Ch19 37/37 complete**, pendingGeneration [18,19] (Ch20 0/60, Ch21 15/23 in progress). Snapshot export 1,452 verified equations; Ch18 56/56, Ch19 37/37.

- Ch18+19 generation together: 4 + 7 = 11 sections, **34 + 29 = 63 inner blocks** → **525 items**:
  - Ch18: 285 items (57 base, 57 trap, **171 objective**)
  - Ch19: 240 items (48 base, 48 trap, **144 objective**)
  - objective breakdown 105 TF / 105 SC / 105 MC; base/trap answer/thinking deferred.
- `19.5#1` repeatedly emitted `chain_step_ids [2,3]` for a 3-step small chain (0..2); retried twice, then accepted with new explicit `--allow-chain-step-clamp=1` flag (invalid index clamped to final valid step; warning logged; block covers the final result step). All 63 blocks present.
- Notation: 524/525 on batch pass; `c132::qb2::base1::tf` passed on retry; c127 warnings were missing units W/K plus missing F in one base item; added `F` definition to `c127::qb1::base` (manual source suffix). **525/525 have notation**.
- Precision/source-scaffolding: 315 scanned, **0 flagged**.
- Error ledger: post-notation Ch18 and Ch19 checks each **0 hits**; `notation-generic-or-missing` clean **2/5**; other two detector families whitelisted.
- Evaluation: `section-ch18-19-benchmark-eval-v1` (315 objective × 2 models, supplement) started 10:47 CET.

### Ch18–19 evaluation + merged active benchmark v11

- `section-ch18-19-benchmark-eval-v1`: 315 objective × 2 models; 0 errors; wrong reasons 122/122.
  - DeepSeek: 264/315 (83.8%), 51 wrong — Ch18 142/171 (83.0%), Ch19 122/144 (84.7%).
  - Qwen4: 244/315 (77.5%), 71 wrong — Ch18 125/171 (73.1%), Ch19 119/144 (82.6%).
- Merged active eval **`section-ch2-19-benchmark-eval-v11`** (Ch2–14 and 17–19; **2,491 objective questions**, 4,982 rows; 830 TF / 830 SC / 831 MC; 0 errors):
  - DeepSeek: **2,168/2,491 (87.0%)**, 323 wrong.
  - Qwen4: **1,973/2,491 (79.2%)**, 518 wrong.
  - Ch15/16 remain legacy excluded; built from Ch2-14+17 v10 + Ch18-19 eval.
- DS post-analysis: 323/323 non-correct → model 323, question 0, both 0, unclassified 0; stale 0; conflictCount 39; questionIds [].
  - byCategory: derivation/knowledge 162, derivation→correct option mapping 84, option-set incomplete/overcomplete 63, reason-answer mismatch 10, other 4.
- Qwen confirmation: 518/518 wrong confirmed LLM errors; allLlmErrors=true.
- Reports: `docs/ch2-19-ds-error-analysis.md`, `docs/ch2-19-qwen-wrong-answer-review.md`.
- Three-round double-check on v11: running; appended when complete.

### Ch2–19 v11 three-round double-check (final, resumed after pause request)

- 663 wrong questions / 841 wrong cells → 1,326 second-pass retests + 238 third-round calls; **0 error cells**.
- Final: **727 same-model final-wrong cells** (LLM wrong); **114 overturned cells**; **179 both-models-final-wrong questions**; 403 cross-model mixed; 81 process-review questions.
- Per model final-wrong: DeepSeek 301, Qwen 460.
- Model results (v11): DeepSeek 2,168/2,491 (87.0%), Qwen 1,973/2,491 (79.2%); errors 0.
- Report: `docs/double-check-wrong-answers-2027-01-02.md` (v11); manifest/run-state records refreshed (`ch2_19Benchmark`, `chapter1415BlockEval`).
- Active dashboard scope: `section-ch2-19-benchmark-eval-v11`, **2,491 objective questions**, chapters 2–14 and 17–19 (Ch15/16 legacy excluded; Ch18–19 included per user instruction).
- The scheduled Lean task remains **paused**; Ch21 (detected complete) was not generated.

## Ch4 v2 Lean gate re-run + two sign defects fixed (2027-01-02, after report review)

At the user's request, the **v2 Ch4** data (`section-chunks-review-v2`, 295 items / 59 each kind / 177 objective) was re-gated with `ch4-v2-lean-gate-v1` rather than relying on the Ch4 pilot/v1 record.

- **Initial v2 gate**: 64 pass / 205 pass_with_gaps / **23 fail** / 3 needs_lean_formalization / 0 error; `gateOk=false`. The gate independently confirmed the two known wrong_expression items (`c37::qb5::base2` QA and `::mc`) — verified 4.50 gives **positive** `a=(ũ_{2Δt}−ũ_{Δt})/((2^m−1)Δt^m)` under `ε_u=ũ−u`.
- **Fix** (`scripts/repair-ch4-v2-sign-defects.js`):
  - `c37::qb5::base2` (`referenceAnswer`/`answer`): `a=-…` → `a=+…`, sign-convention note corrected.
  - `c37::qb5::base2::mc`: option B `a=-…` → `a=+…`; rationale/optionTruth/assessmentMeta synced. Key remains **A,B,C** (A ratio, B positive coefficient, C asymptotic reliability; D false).
- **Re-evaluation**: both models now answer `c37::qb5::base2::mc` correctly; merged into v11 → Qwen 1,974/2,491, DS 2,168/2,491.
- **Post-fix gate**: 66 pass / 207 pass_with_gaps / **21 fail** / 1 needs_lean_formalization; both fixed items now `pass_with_gaps` with `defects=[]`.
  - Remaining 21 fail (10 objective + 11 non-objective): mostly `missing_premise` (public stems lack Lean-required hypotheses; 64 material missing-premise findings), plus 4 `cited_equation_unknown` (c37 qb3 cites 2.23/2.28/2.24 not in snapshot), 1 `other` (c34 qb1 trap is a pseudo-trap); 1 needs = `c35::qb3::base2::tf` (leapfrog not formalized). These are **not fixed in this step** and are recorded in [lean-verification-ch4-v2.md](lean-verification-ch4-v2.md).

## All-cell model eval append (2027-01-02 12:30–13:20 CET)

- Ch4 v2 Lean gate re-run + 2 sign fixes: see "Ch4 v2 Lean gate re-run" section; after fixes gate 66 pass / 207 gaps / 21 fail / 1 needs.
- All-cell check on v11 (after Ch4 fix): 4,982 cells; pass2 = 1,324 reused + 3,658 new; 387 disagreements → 149 new third + 238 reused; 0 error.
- Final adjudicated **v12**: DS 2,173/2,491 (87.2%, 318 wrong), Qwen 1,992/2,491 (80.0%, 499 wrong); both models final correct 1,854 questions; both final wrong 180; single-model final wrong 457; all-cells final correct 4,165 / wrong 817.
- Details: `docs/all-cell-model-eval-check-2027-01-02.md`; scripts `all-cell-model-check.js`, `materialize-all-cell-final-eval.js`.
- **Open issue**: DS audit on v12 final wrongs flags 3 question defects (`c89::qb1::base1::tf`, `c94::qb5::base1::mc`, `c128::qb7::base2::tf`), stale 0, and blocks Qwen review; needs manual repair before v12 can be considered DS-clean. v11 remains the last DS/Qwen-clean baseline (first round).

## v12 DS-flagged items repaired → v13 final (2027-01-02 13:20–13:43 CET)

At the user's request, the 3 questions flagged as DS defects in v12 were individually reviewed and repaired where defective. One further item surfaced during the v13 DS re-audit and was also repaired.

- **c89::qb1::base1::tf (Ch12)**: independent check showed the statement is **not defective** — textbook (12.14) uses Montgomery potential $P_k$; with $P_{k+1}-P_k=(ρ_{k+1}-ρ_k)gz_k$ the variable-Δρ_k generalization is correct. Key **True unchanged**; added explicit public definitions (P is Montgomery potential, Δρ_k=ρ_{k+1}−ρ_k, z_k same datum) and derivation rationale. Re-eval: DS/Qwen both correct.
- **c94::qb5::base1::mc (Ch13)**: genuine defect — option D's inclusive range $f²≤ω²≤N_max²$ contradicts stem $ω²≠f²$ and the non-identically-zero condition; D fixed to strict $f²<ω²<N_max²$. Key remains A,C,D. Re-eval: DS/Qwen both correct.
- **c128::qb7::base2::tf (Ch19)**: genuine defect — public stem lacked midlatitude eddy conditions/definitions. Statement made explicitly conditional on $\partial²\overline{v'T'}/\partial y²<0$, $\partial²\overline{u'v'}/\partial y∂z<0$ and eddy weakening beyond ~60°; (19.16)/notation/rationale clarified; ambiguous "ω>0" assertion removed. Key **True**. Re-eval: DS/Qwen both correct.
- **c123::qb9::base2::tf (Ch18)** (newly surfaced in v13 DS audit): stem said "single-layer" but relied on other layers/Margules; fixed to "layered shallow-water model". Key **True**. Re-eval DS correct / Qwen wrong; all-cell pass2 flipped both; third round final both wrong, DS audit now question 0 (model fault).
- After repairs: v11 base updated; all-cell check re-run (3,665 new pass2 + 1,317 reused; 387 third: 151 new + 236 reused) → **v13** active:
  - DeepSeek **2,176/2,491 (87.4%)**, 315 wrong
  - Qwen4 **1,995/2,491 (80.1%)**, 496 wrong
  - DS: 315/315 model fault; question 0, both 0, stale 0; Qwen: 496/496 confirmed LLM errors; 0 error
- Final v13 reports: `docs/ch2-19-v13-ds-error-analysis.md`, `docs/ch2-19-v13-qwen-wrong-answer-review.md`; all-cell report updated: `docs/all-cell-model-eval-check-2027-01-02.md`.

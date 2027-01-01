> **Update (2027-01-02, follow-up):** after the “supported by the discussion” review, Chapter 1 (*Introduction*) is skipped by default. The active evaluation is now **`section-ch2-6-benchmark-eval-v2`** (788 objective questions, Ch2–6); the 1,008-question Ch1–6 results below are retained as the archive baseline. See `docs/ch2-6-scope-update-2027-01-02.md` for the investigation, root-cause fixes, and new scores.

# Ch1–6 benchmark production line + root-cause audit fixes (2027-01-02)

## Scope

- New run: `section-chunks-review-v2` (copied Ch1–6 sources from v1, then regenerated with the hardened block-QA line).
- New active evaluation: `section-ch1-6-benchmark-eval-v1`.
- Active objective question set: **1,008** questions in first six chapters (TF / SC / MC) × 2 models.
- Ch13–16 are no longer part of the active evaluation scope. Their old files are kept only as history; `getEvaluationDashboard()` reads only the latest `current-question-set` evaluation.
- The `Run Artifacts → Questions` entry was removed because it exposed an incomplete legacy artifact. `#/artifacts/questions` redirects to the new Benchmark view.

## Accepted audit findings → workflow-level root fixes

| Accepted issue | Root cause | Workflow fix |
|---|---|---|
| 3.5 c25 qb2 base1 sc: reasoning derived `+ (p/ρ²)dρ/dt`, but option mapping failed; clean audit missed it | Answer stage only stored a letter, so no option-level truth table existed; the answer audit could call the mapping correct even when its own derivation disagreed with the option text | SC/MC answering now requires `option_truth` for **every** option (boolean + reason) and the answer must equal the unique/true set; deterministic `reason_key_inconsistency` / `missing_option_truth` flags. The DS answer-audit prompt now requires a literal sign/factor/label check before `correct`. DS analysis classifies answer-audit-vs-arbitration mapping conflicts as `derivation_correct_option_mapping_wrong`. |
| 4.6 c32 qb4 base2 tf and 4.24 c37 qb5 base2 tf: post-hoc reason says true but parsed answer is false | TF stage had no structured conclusion; post-hoc reason was free text and no consistency check compared it to the parsed answer | TF answering now requires `reasoning` + `conclusion` + `answer`, and conclusion must equal answer; post-hoc reason prompt must end in an explicit `Final answer:` mapping. Evaluation rows now store `reasonAnswerInconsistency` / `reasonAnswerCheck`; DS analysis reports `reason_answer_inconsistency`. |
| 3.8 c26 qb2 base3 sc: report showed an audit sentence as if it were the DS reason | Report fallback used `r.wrongReason || a.answer_audit.reason` | Report no longer substitutes an audit reason for a missing model reason; it shows `post-hoc reason missing` and labels any audit reason separately. |
| 3.10 pressure full-vs-perturbation trap; 4.6 overloaded ρ; 4.2 mean-density context; 4.10 later-section scaling; 4.4 lateral-convergence condition; 4.14–4.17 boundary/order heuristics; 4.19–4.20 asymptotic/terminology scope | Generation prompt allowed standalone options to import unstated textbook context; no deterministic wording gate; no post-generation feedback for these patterns | `block-qa-set.md` now has a mandatory standalone/option-truth contract: every symbol defined in the public stem/assumptions, no overloaded ρ/p; comparison claims need baseline; formal order ≠ uniform error magnitude; source heuristics must be attributed/hedged; full vs perturbation pressure cannot be falsified from identical horizontal derivatives. A deterministic precision gate runs inside `validateQuestionSet` (and is re-runnable as `scripts/audit-standalone-precision.js`); failures are returned to the model as retry feedback. |
| Regenerated accepted-defect blocks | Old items carried the defects | Sections `3.7, 4.1, 4.3, 4.5, 4.7, 4.8` were regenerated through the hardened line; residual precision-gate failures (`c32 block4`, `c36 block3`, `c37 block3`) were re-run with validator feedback until the scanner reported 0 flags. |
| Notation was only present for old Ch3–4 and could conflict with reduced-equation conventions | Ch3–4-only enrichment script | `scripts/add-ch1-6-notation.js` enriches every Ch1–6 block-QA item (1,680), adds wave/scale symbols, and uses context-aware overrides: ρ → density anomaly when the public stem says so; p → perturbation pressure when explicitly defined; p/q → truncation orders in boundary-error items. |

## New production details

- Generation: `scripts/generate-chapter14-15-block-questions.js --run-id=section-chunks-review-v2 --target-prefixes=3.7,4.1,4.3,4.5,4.7,4.8,5.,6. --lean-refs=1 --skip-chain-audit=1`.
  - Block logic: 99 target blocks; QA blocks: 113 target blocks; Ch5–6 are newly generated block-level QA (previously only legacy section-logic items).
- Precision scan: `node scripts/audit-standalone-precision.js --run-id=section-chunks-review-v2 --target-prefixes=1.,2.,3.,4.,5.,6.` → **1,008 scanned, 0 flagged**.
- Notation: 1,680 Ch1–6 block-QA items; 1,008/1,008 objective items have a notation panel.
- Evaluation: `section-ch1-6-benchmark-eval-v1`; 1,008 objective × 2 models; `evaluationScope: current-question-set`; chapters `[1,2,3,4,5,6]`.
- Model Eval UI now has a **Benchmark** tab (`#/workflow/eval/benchmark`):
  - shows all TF/SC/MC questions for selected models (not only wrong answers);
  - console has **Chapters** and **Answers (Right / Wrong)** chips; both Right and Wrong selected = every question tested by all selected models; selecting one model follows that model's tested set; Right/Wrong means “any selected model”;
  - cards show stem, highlighted **Variables & assumptions** panel, options with correct highlighting, correct key, each model's parsed answer and Right/Wrong badge, optional reference answer;
  - paginated (20/page);
  - wrong-answer analysis is not rendered on the page anymore; long explanatory copy was shortened.

## Regression loop (final state)

- Model evaluation: 1,008 questions × 2 models (2,016 cells).
  - DeepSeek V4.1 Flash: **905/1,008 correct = 89.8%** (103 wrong).
  - Qwen4: **854/1,008 correct = 84.7%** (154 wrong).
- DS post-analysis: **103/103 non-correct DS answers analysed**; 0 stale; **byFault = {model: 103, question: 0, both: 0, unclassified: 0}**.
  - byCategory: derivation/knowledge 42, option-set incomplete/overcomplete 28, `reason_answer_inconsistency` 2, `derivation_correct_option_mapping_wrong` 30, other 1. 14 arbitrated model conflicts remain visible for audit (`needsManualReview`), none block the clean gate.
  - `questionIds = []`; DS clean gate passes.
- Qwen confirmation (after clean DS pass): **154/154 Qwen wrong answers confirmed LLM errors**; `allLlmErrors = true`, `unresolvedIds = []`.
- The two post-hoc reason/answer contradictions surfaced by the new `reasonAnswerInconsistency` check are `c4::qb2::base1::tf` and `c36::qb3::base2::tf`; both are model errors, not question defects.
- Regression-loop repairs made while converging:
  1. **Arbitration overreach (false question defects)** — first DS pass blamed `c5::qb1::base1::mc` (it replaced the sidereal angular-rate *sum* with a difference) and `c48::qb1::tf` (it treated the composed Lax–Wendroff + trapezoidal scheme as commuting, ignoring the cross term). Added `ds-key-reappraisal` (second independent adjudication whenever arbitration overrules a clean question audit + critic) and explicit compound-option/source-literal checks to arbitration prompts. `c5` now resolves as a model error; `c48` resolves as a model error after re-audit.
  2. **Compound source-literal option** — `c47::qb2::mc` option D restates the textbook claim that forward-Euler on the centered scheme is unconditionally unstable and variance grows rapidly; arbitration rejected it as “compound/heuristic”. Added prompt rules: evaluate each conjunct; a literal source statement for the named scheme is true; re-run → model error.
  3. **Genuine key defect found by re-audit** — `c16::qb2::base1::mc` (Ch2.4): with arbitrary $U_0$ the particle oscillates about a shifted point and does **not** pass through the origin twice per period unless $U_0=0$. Option C is false. Repaired key `[A,B,C] → [A,B]`, rationale/optionTruth and current eval rows; both models answered B,C, so both remain wrong. Re-audit now reports 0 question defects.
- Accepted Ch3–4 cases after the new structured eval:
  - `c25::qb2::base1::sc` (3.5): DS now selects **B (correct)**; structured SC option-truth + literal mapping check; Qwen selects A and is an LLM error.
  - `c32::qb4::base2::tf` (4.6): regenerated with explicit “ρ is the density perturbation” definition; both models correct.
  - `c37::qb5::base2::tf` (4.24): structured TF conclusion/answer; both models correct.
  - `c36::qb3::base1::tf` (4.16) and `::mc` (4.17): regenerated as textbook-attributed/hedged claims (global effect must still be assessed; no general “disappears” theorem); both models correct.
  - `c26::qb2::base3::sc` (3.8): both models correct; report fallback fixed so a missing model reason can never display an audit reason as the model's reason.
- Precision regression: `scripts/audit-standalone-precision.js` → **1,008 scanned, 0 flagged**.
- Test suite: `npm test` → **119/119 pass**, including the browser test for Benchmark chips/cards/redirect and updated rich-row assertions.

## Current dashboard truth

- Active eval: `section-ch1-6-benchmark-eval-v1` (Ch1–6 only; 1,008 objective questions).
- Old `section-ch1-4-13-16-block-qa-final-v1` (1,341 objective, included Ch13–16) is retained as archive only and is no longer selected by the dashboard's latest `current-question-set` scope rule.
- Ch5–6 now contain 240 and 300 block-QA items respectively (144 and 180 objective) instead of only legacy section-logic items.

# Follow-up (2027-01-02): “supported by the discussion” root cause + Introduction exclusion

## 1. The Sumatra / El Niño item

Item: `Introduction to Geophysical Fluid Dynamics::c2::qb1::base3::mc`
Section: **1.2 Importance of geophysical fluid dynamics** (Chapter 1, *Introduction*).

### What “supported by the discussion” means

The source block does **not** contain this question. The phrase is an instruction the generator wrote: “which options match the claims made in the textbook's discussion/passage of Section 1.2?” The intended reference is the paragraph in §1.2 about the 2004 Sumatra tsunami warning failure, the 3–5-year El Niño warm-water passage, and numerical El Niño predictions with at least one year of lead time.

It is not a physical criterion. It asks the solver to recall/recognize source sentences, not to derive anything:

- A restates the source's warning-system failure within two hours;
- B restates the source's El Niño definition (3–5 years, anomalously warm water, tropical Pacific / western South America);
- C restates the source's claim that numerical models offer reliable predictions with ≥1 year lead time;
- D contradicts the source.

The paragraph contains no equation, derivation, or general principle from which B/C could be decided. It is narrative/empirical background.

### Does it violate the “原文信息不得泄漏” / self-containedness principle?

**Yes — in the source-scaffolding / source-copy sense (not because it reveals the key letter).**

1. **Meta/source leakage:** “the discussion” is an unprovided discourse the solver cannot see; the public item is not self-contained. This is exactly the `no source-scaffolding` violation in `block-qa-set.md` (“never write ‘the source/block/textbook states/says’ or ‘according to the passage/source/text/…’”). It tells the solver this is an open-book matching task.
2. **Source-copy / answer-by-retrieval:** options A–C closely re-state source sentences; a model can answer by matching the “discussion” instead of reasoning. The DS post-hoc reason for this item explicitly says: “I matched the discussion's claims …”. That is the leaked-source/recall failure mode.
3. **Not answer-key leakage:** the stem does not reveal which options are keyed, so it is not leakage of the key in the narrow sense. The defect is self-containedness + source-dependence, not answer disclosure.

### Why did it appear, and why wasn't it caught?

- **It came from the old Ch1 baseline.** The 2027-01-02 regeneration targeted accepted-defect sections in Ch3–4 plus Ch5–6; Ch1/Ch2 were copied from v1. This item was never regenerated under the hardened prompt. §1.2 is narrative Introduction material with no derivable physics, so generation naturally fell back to reading-comprehension wording.
- **Prompt examples omitted the word “discussion”.** The prompt banned “the source/block/textbook states/says” and “according to the passage/source/text/…”, but did not name “discussion”, “supported by the discussion”, “as presented in the introductory discussion”, etc. The model wrote a phrase outside the listed examples.
- **The deterministic validator had a regex gap.** `META_RE` in `generate-chapter14-15-block-questions.js` enumerated passage/text/source/section/chunk/block/excerpt but not `discussion`, and did not cover `supported by …`. The item therefore passed generation validation.
- **The precision scanner only checked the previously accepted numeric/quantifier patterns.** It did not test source-scaffolding; the 1,008-item run reported 0 flags.
- **The DS question audit/critic had no self-containedness gate.** In the Ch1–6 audit both audits ran (DS answered A,B, missing C; Qwen also wrong), but the question audit explicitly rationalized: “the stem's ‘supported by the discussion’ framing matches the source scope”; the critic likewise accepted it. The audit checks validity/key, not whether the public stem refers to a source the solver does not have.
- **Downstream stages are model-error confirmations, not question-quality gates.** Qwen review confirms Qwen wrong answers as LLM errors; it cannot reclassify this as a question defect. DS audits only run on non-correct DS rows, so a leakage defect on a DS-correct item would not even be seen. (Here DS was wrong, so it was seen—but accepted.)
- **No scope rule excluded the Introduction chapter.** The active scope was Ch1–6, so the intro item counted in Model Eval statistics and the DS wrong-answer report.

### Root-cause fixes made now

1. **Shared contract helper** `src/workflow/services/question-contract.js`:
   - `detectSourceScaffolding()` detects “supported by the discussion”, “according to the discussion”, “the discussion shows/states”, “the passage/text/section …”, “as presented in the introductory discussion”, “the source states …”, etc.
   - It deliberately does **not** flag mathematical “source term”, “according to the Lax–Richtmyer theorem”, or the accepted hedged attribution “the textbook's argument is … may sometimes be tolerated; global effect must still be assessed”.
2. **Generation** (`scripts/generate-chapter14-15-block-questions.js`, `config/prompts/block-qa-set.md`): the detector is now a hard validator failure for public text and answer/rationale/thinking, with retry feedback; prompt explicitly bans “supported by the discussion” and narrative recall items.
3. **Precision scanner** (`scripts/audit-standalone-precision.js`): adds `source_scaffolding` and defaults to the active Ch2–6 scope.
4. **DS audit chain** (`config/prompts/ds-question-audit.md`, `ds-question-critic.md`): unprovided-discourse references are now explicitly material question defects (`source_scaffolding`), even when the key matches the source; does not accept “matches the source scope” as a defence.
5. **Introduction skip rule** (below) removes the entire class of narrative Chapter-1 items from active generation/evaluation.
6. **One residual non-Introduction item found by the new scanner** — `c38::qb7::base2::sc` (§5.1, “In the discussion of the Kolmogorov … which alternative power law … has been proposed by some investigators?”) — is also a source-recall item; marked `excludedFromActiveEval: true` with reason and excluded from the new active eval.

## 2. Introduction chapter skipped

- **Rule:** the chapter whose title is *Introduction* (this book: Chapter 1 = sections 1.1–1.12, chunks c1–c12) is skipped by default.
- `question-contract.js` exposes `isIntroductionChunk()` and `isIntroductionSectionKey()`.
- `generate-chapter14-15-block-questions.js` skips Introduction chunks by default; `--include-introduction=1` overrides for a deliberate replay.
- `evaluate-block-round.js` skips Introduction chunks by default; config records `skipIntroduction: true`, `excludedChapters: [1]`, `excludedQuestionIds`.
- **Active evaluation changed to** `section-ch2-6-benchmark-eval-v2` (derived from the Ch1–6 eval by dropping Ch1 and the contract-excluded item; same model answers, no re-run of models).
- Old `section-ch1-6-benchmark-eval-v1` remains as archive only; Model Eval's latest `current-question-set` scope now selects the Ch2–6 eval.
- **Statistics/analytics** are computed from the active eval: 788 objective questions (Ch2: 177, Ch3: 111, Ch4: 177, Ch5: 144, Ch6: 180); Ch1's 219 objective items + 1 excluded non-intro item are removed.
- **DS wrong-answer report** regenerated for Ch2–6 only: `docs/ch2-6-ds-error-analysis.md` (also mirrored to the legacy path so no report still contains the Introduction rows); Qwen report: `docs/ch2-6-qwen-wrong-answer-review.md`.

## 3. Active Ch2–6 results

| Model | Correct | Total | Accuracy | Wrong |
|---|---:|---:|---:|---:|
| DeepSeek V4.1 Flash | 704 | 788 | **89.3%** | 84 |
| Qwen4 | 666 | 788 | **84.5%** | 122 |

- DS post-analysis: **84/84 non-correct rows analyzed; byFault = model 84, question 0, both 0, unclassified 0**; `questionIds=[]`; 0 stale.
- Qwen review: **122/122 wrong answers confirmed LLM errors**; `allLlmErrors=true`.
- Precision + source-scaffolding scan of active scope: **788 scanned, 0 flagged, 1 archived exclusion**.
- `npm test`: **122/122 pass** (including new `question-contract` source-scaffolding / Introduction-detection tests and the existing browser Benchmark test).

# Lean verification module (textbook-lean → block QA)

Status: **chapter-15 pilot implemented and running** — this file is finalized after the pilot gate + eval.

> **2026-12-31 / 2027-01-01 update — Chapter 4 Lean-aware block-QA pilot.** The `workspace` DB now contains **76/76 kernel-verified Ch4 equations** (60 numbered + 16 unnumbered) with hypothesis→proof re-formalization (commit `1aa06e1`); frozen snapshot `296de181…` has 1591 eq / 361 verified / 121 semantic-reviewed. Its `semantic_review.additional_assumptions` + `assumptions` supply **284 source-unclear hypotheses** across Ch4 blocks (373 required). The pilot injects `required_hypotheses` / `source_unclear_hypotheses` into **block-logic** and **block-QA** prompts, stores `leanRequirements` on all 33 block rows, and the updated gate checks `required_hypothesis_checks` against the public stem. Result: 300 Ch4 items, `ch4-lean-gate-v1` **282 pass / 17 pass_with_gaps / 1 needs_lean_formalization / 0 fail / 0 error**; 0 material missing precondition. Gaps: source-only 4.21a/b (17) and leapfrog start-up (1). Report: [chapter4-lean-aware-block-qa-round.md](chapter4-lean-aware-block-qa-round.md) · gate [lean-verification-ch4.md](lean-verification-ch4.md) · summary [ch4-lean-pilot-summary.json](ch4-lean-pilot-summary.json). Deep dive on 4.1 block 02 (full pipeline + original prompts) and block 04 (formula-only block): [ch4-block02-pipeline-report.md](ch4-block02-pipeline-report.md) · raw data [ch4-block02-pipeline-data.json](ch4-block02-pipeline-data.json). Snapshot caveat: captured before a concurrent Ch4 rebuild reset the live DB; see the pilot report §1.

> **2026-12-31 update — Chapter 3 has its own Lean audit.** The `workspace` DB now reports **Ch3 48/48 kernel-verified** (38 numbered + 10 unnumbered; only 7 nodes/8 assumptions; only 3.19 has a non-self premise 3.1) and semantic review is still running. The 514-node / 169-kernel snapshot and counts below predate this update and must be **re-exported** before using this page's Ch15-era snapshot for Ch3. Read-only audit + findings + patch list: [ch3-lean-rigor-audit.md](ch3-lean-rigor-audit.md); machine-readable crosswalk: [ch3-lean-crosswalk.json](ch3-lean-crosswalk.json). No Ch3 data was changed in that audit.

## What problem this closes

Generated questions about geostrophic adjustment, thermal wind, energetics, upwelling, numerical limiter bounds, etc. are mathematical claims: an expression can drop a factor (g, ρ0, a square root), an option can be overstrong ("must vary with height" without a nonzero density gradient), a derivation can claim more than the textbook proves, or a key can be non-unique. The separate `textbook-lean` project formalizes textbook equations in Lean 4 + Mathlib and keeps, per equation: the formal statement, kernel verification (`lake build` + `#print axioms`, no sorry/placeholders), the assumptions needed (with `explicit_in_source` / `introduced_during_formalization` flags), semantic-review status, and explicit **limitations** of what was formalized.

This repo now consumes that state:

```
textbook-lean SQLite workspace(s)
        │  scripts/export-textbook-lean.js (read-only)
        ▼
data/lean/gfd-textbook-lean-snapshot.json      (514 equations; 169 kernel-verified; ch15: 96/80)
        │
        ├─ PRE-generation (optional, --lean-refs=1)
        │    block question generation gets the section's kernel-verified equations,
        │    with physical preconditions / limitations → generator must state them in
        │    public stems and may not silently rely on unverified equations
        │
        └─ POST-generation (mandatory Lean math gate)
             scripts/lean-verify-block-questions.js → prompt lean-math-audit
             per item: used verified eqs, expression match, public-stem preconditions
             vs Lean assumptions, derivation/claim vs verified statement, key/option checks
             statuses: pass · pass_with_gaps · fail · needs_lean_formalization · error
```

## Snapshot (current export)

- Source: `textbook-lean` workspace DBs — `workspace` (ch15–16 whole-chapter pilot) and `workspace-prog` (ch1–5 progressive build). Read-only; nothing in textbook-lean is modified.
- 514 equations total, **169 kernel-verified**; chapters: 1 (17/42), 2 (40/88), 3 (11/48), 4 (6/76), 5 (12/69), **15 (80/96)**, 16 (3/95).
- Chapter 15 verified per section: 15.1 5/6, 15.2 11/11, 15.3 9/16, 15.4 21/21, 15.6 19/21, 15.7 15/21.
- Every verified equation keeps: `raw_latex`, Lean theorem name/module, source equation numbers, `assumptions` (statement, kind, explicitInSource, necessary, formalizationSideCondition, explanation), `limitations`, `semanticReview.status`/findings, `derivation` title/summary/status/unresolved questions.
- Re-export: `node scripts/export-textbook-lean.js` (default `--lean-root="/Users/xsc/d/git project/textbook-lean"`, `--out=data/lean/gfd-textbook-lean-snapshot.json`).

## Pre-generation Lean references (optional)

`scripts/generate-chapter14-15-block-questions.js --lean-refs=1` loads the snapshot and injects `lean_reference` into each block's `block-qa-set` payload: the section's kernel-verified equations with assumptions, limitations, semantic status and derivation summaries, plus the unverified equations (marked "do not silently rely on"). The prompt rules require:

- do not contradict a verified expression (signs, factors `g/(ρ0 f)`, `g′`, `1/ρ0`, derivatives, powers);
- state the formula's **physical/model preconditions and nonvanishing denominators** in the public stem/statement whenever the item relies on it (Boussinesq/constant ρ0, f-plane + sign of f + f≠0, H>0, g′>0/≥0, nonzero horizontal density gradient, strict range C∈(0,1) vs C=1, …);
- do not claim derivation/necessity beyond `limitations`/`semantic_status` (a definitional Lean record does not prove a derivation);
- do not silently use `unverified_equations_do_not_rely_on`.

Lean-reference runs use a separate cache (`qa-lean-<snapshot-hash>`), so enabling Lean never reuses the plain generation cache. It is optional; turning it off leaves the original generation path unchanged.

## Post-generation Lean math gate (mandatory for math items)

`scripts/lean-verify-block-questions.js` (prompt `config/prompts/lean-math-audit.md`) audits each item of the target chapters:

1. loads the section's kernel-verified equations + assumptions + limitations + semantic-review status (+ unverified equation list);
2. asks which verified equation(s) the stem/statement/options/key/rationale actually use, whether every used expression matches the verified formula, whether the **public** stem states the physical/model preconditions and nonzero-denominator conditions (technical smoothness like C²/mixed partials is not required unless the item makes a boundary/singularity claim), and whether any derivation/claim goes beyond what Lean proves;
3. deterministic coverage: cited `(15.x)` equations are split into verified / unverified / unknown; a math item with no kernel-verified component cannot pass; unverified reliance → `needs_lean_formalization`; verified + unverified mix → `pass_with_gaps`; cited unknown → fail;
4. statuses: `pass`, `pass_with_gaps`, `fail`, `needs_lean_formalization`, `error` (call failure; retried, never treated as pass).

Failures are traced to **artifact** (question text/precondition/key/rationale → pipeline repair or regeneration) or **flow** (gate prompt/matcher/harness) and iterated; the gate report lists defect types and fixes.

## Web view: Local Stage Preview (Lean review, no separate page)

Per user request (2026-12-30), the standalone **Analytics → Lean Verify** page and nav entry were removed. Lean review now lives inside **Local Stage Preview**, where the content is:

- **Open:** `http://127.0.0.1:3000/#/workflow/local-preview`. If the current root is the main dataset, click **切换到 Lean 试点数据** (the button lands on `ch15.2` / chunk `c104`); or set Output Root to `/Users/xsc/d/try/book-lean-pilot` and select a ch15 chunk (`c103`–`c108`). Pilot roots are allowed in `config/web.json` (`allowedRoots`).
- **本小节小逻辑链 → LEAN 数学核验（自然语言）:** each block's small-chain panel now includes a natural-language Lean audit: status badge (`数学组分已验证 / 部分已验证 / 需补形式化 / 发现数学问题`), a self-contained Chinese review, step-by-step reviews, preconditions still missing, unverified equations, and collapsible audit notes. No Lean source code is rendered.
- **Per-question toggle:** every generated question has a **展开 Lean 验证** button at the **bottom-right** of its card (→ **收起 Lean 验证**); clicking expands/collapses a panel with `Lean 已验证本题数学组分` or `部分覆盖 / 需 Lean 形式化 / 门禁未通过`, a Chinese natural-language verification, per-equation natural-language statements + preconditions, any unverified equations, and the natural-language audit note.
- **Data:** `scripts/lean-natural-review.js` (prompts `lean-equation-nl.md`, `lean-small-chain-audit.md`; equation cards + deterministic Chinese composition + 34 small-chain audits) writes into `lean-gate/<gate-id>/`:
  - `equation-nl.json` — 80 ch15 kernel-verified equations → Chinese natural-language cards;
  - `lean-natural-language.jsonl` — 305 per-question natural-language reviews (status: 276 pass, 25 pass_with_gaps, 4 needs_lean_formalization);
  - `small-chain-verification.jsonl` — **34 small logic chains: 2 verified · 32 partial · 0 fail · 0 error** (partials mostly state missing nonzero-denominator/precondition statements or overstrong derivation claims; unverified formulas in small chains are explicit gaps, not fails).
- **Hash join:** `src/workflow/services/lean-natural.js` builds `itemHash` from question text/options/key/rationale and `chainHash` from the small-chain content. `chunk-preview.js` (`readLeanReviewArtifacts`) joins only by these hashes — **never by questionId alone** — so pilot reviews cannot attach to the different main-v5 ch15 questions.
- **Shortcut discovery:** `/api/lean/dashboard` (`src/workflow/services/lean-report.js`) is kept for artifact discovery; it returns `pilotRoot` from the published `pilot-context.json`, which drives the Local Preview “切换到 Lean 试点数据” button. `scripts/publish-lean-pilot.js` still mirrors the main-root context (`lean-gate/<gate>/pilot-items.jsonl`, `pilot-context.json`); it does not change the main dataset.
- **Screenshot:** [`docs/lean-local-preview.png`](lean-local-preview.png).
- Current artifacts: pilot `lean-gate/ch15-lean-gate-v1/` contains `lean-verification.*`, `equation-nl.json`, `lean-natural-language.*`, `small-chain-verification.*`; main root carries the published gate/context for the shortcut, while the review is served from the pilot root.
- To refresh after new audits: `node scripts/lean-natural-review.js --mode=all --output-root=/Users/xsc/d/try/book-lean-pilot --gate-id=ch15-lean-gate-v1` then open/refresh Local Stage Preview. `npm start` is needed only after server-side code changes.

## Usage

```bash
node scripts/export-textbook-lean.js
node scripts/generate-chapter14-15-block-questions.js --lean-refs=1 --target-prefixes=15. ...
node scripts/lean-verify-block-questions.js --target-prefixes=15. --gate-id=ch15-lean-gate-v1 --concurrency=2 --annotate=1
```

Reports: `lean-gate/<gate-id>/lean-verification.jsonl|summary.json`, and `docs/lean-verification-ch15.md`.

## Chapter-15 pilot (full chapter, isolated data copy)

The pilot runs on an isolated copy of the GFD data (`/Users/xsc/d/try/book-lean-pilot`) so the main v5 dataset and its evaluations are not disturbed. Chapter 15 has 6 sections, 34 blocks, and **305 generated items** (61 base QA, 61 counterexample, 61 TF, 61 SC, 61 MC); 183 are objective.

### Generation / quality iteration (before the Lean gate)

- `generate-chapter14-15-block-questions.js --target-prefixes=15. --lean-refs=1` regenerated all ch15 blocks using Lean references (plain cache not reused; `qa-lean-<snapshot-hash>`).
- One block (`15.2#4`) failed the generator's own assumption validator on the first two attempts (`deformation radius / amplitude must use sqrt(g'H)`), leaving 10 items missing; the failed raw is now saved as `*.failed.json`. Retrying the same block produced a valid set and the chapter completed at 305/305 items. Classified as **generation flow/transient**: validator feedback was not retained across failed attempts; no artifact was accepted.
- Quality audit (`audit-question-quality.js`, full 305): **8 invalid** = 3 `audit_error` call failures + 5 real defects:
  - `c104::qb5::base1::tf` (15.2): asserted exact `d = R` and `f→0` unboundedness where the local block only supports "order of R"; repair restricted the statement.
  - `c105::qb1::mc` (15.3): keyed option D about transient/internal-wave energy had no block support; repair removed it (key A,C,D).
  - `c106::qb4::base2::mc` (15.4): stem allowed ω>f while keyed A/C assumed sub-inertial far field; repair restricted/reworded.
  - `c106::qb7::base2::mc` (15.4): symbols I, I_c, d and impulse/front relations were undefined; repair defined/stated them.
  - `c108::qb4::base2::mc` (15.7): keyed B/C claimed unstated rewrites/conditions; repair regrounded (key A,B,D).
- **Flow root of the scope defects**: the first Lean-reference block was section-wide, so a result formalized later in the section (e.g. 15.16 d=R) could be imported into an earlier block even though the local block only says "order of R". Fixed in `lean-knowledge.generationReference()` by **block-scoped references**: only equations whose number/formula appears in the block's own text/small chain are `verified_equations`; all other section equations are `section_context_equations` explicitly marked "do not import". Prompt `block-qa-set.md` now states block scope comes first. (This flow fix applies to the next generation; pilot artifacts were repaired via the pipeline.)
- After repair: 3 audit_error rows cleared and re-audited; quality audit **305/305 valid**.

### Lean math gate — iteration

- `ch15-lean-gate-v1` run on all 305 items (0 call errors).
- First pass: 259 pass, 24 pass_with_gaps, 20 needs_lean_formalization, **2 fail**:
  - `c106::qb8::base2` (15.4 QA): flagged for citing unknown `15.2`; the text was actually "Section 15.2" (a section reference). **Gate flow bug**: citation scanner treated section numbers as equations. Fixed `extractEquationNumbers` to ignore `Section/Sec./§/Chapter` prefixes and range expansion; re-audit passes.
  - `c108::qb8::base1::mc` (15.7): keyed option C appealed to a "superbee limiter test case confirms bounds" claim no verified Lean record supports. **Artifact defect**: routed via new `repair-quality-defects.js --source=lean-gate`; repair replaced C with the pointwise convex-combination bound implied by (15.77); key A,C retained; re-audit passes.
- Coverage-annotation cleanup: auditor sometimes listed sub-steps of verified equations (15.80–15.84, step ids 080–083) as "unverified"; normalized to genuine unverified equation numbers only. `unverified_math` is a **coverage gap**, not a math contradiction (only `fail` = contradiction/missing material precondition/overclaim/key error). Gate result after iterations:

| status | count |
|---|---:|
| pass (verified components, full coverage) | **275** |
| pass_with_gaps (verified components pass; some used formulas unverified) | **26** |
| needs_lean_formalization (relies only on unverified math) | **4** |
| fail | **0** |
| error | **0** |

`gateOk = true` (no fail/error); `coverageComplete = false` — **29 items** rely on textbook-lean equations that are still only extracted, not kernel-verified: **15.20/15.21** (energy changes, 10+10 items), **15.24/15.25** (8–11), **15.31–15.33** (8 each), **15.49** (3), **15.51** (5). These are recorded as explicit coverage backlog (not counted as Lean-verified). No 15.4 or 15.7 gaps remain after repairs. To close them: formalize those equations in textbook-lean, or regenerate the affected items restricted to verified equations (block-scoped Lean refs now make that possible).
- Minor (non-blocking) findings kept in the report: 5 missing_premise, 2 overclaim_derivation, 1 unsupported_claim annotations on pass_with_gaps items; no material missing preconditions in pass items.

### Evaluation & DS error analysis (final, after Lean/quality/DS iterations)

Pilot eval `section-ch15-lean-qa-v1` (183 objective items × DS + Qwen4; pilot root only):

| model | correct / total | accuracy | wrong | errors |
|---|---|---:|---:|---:|
| deepseek-v4.1-flash | 146 / 183 | **79.8%** | 37 | 0 |
| qwen4 | 119 / 183 | **65.0%** | 64 | 0 |

- All 37 DS wrong answers were independently re-judged with v2.3 (`ds-post-analysis-v2.3`): **model 37 · question 0 · both 0 · unclassified 0**, stale 0, audit-incomplete 0, 37/37 carry decision-process Reason; **13 rows are flagged `needs_manual_review` with 13 recorded conflicts** (option-mapping/reasoning conflicts, retained rather than flattened).
- Quality audit final: **305/305 valid**.
- Lean gate final: **276 pass · 25 pass_with_gaps · 4 needs_lean_formalization · 0 fail · 0 error**; `gateOk=true`, `coverageComplete=false`. All 305 pilot items are annotated with `leanGate` (`gateId`, `status`, `usedVerified`, defect types, snapshot/prompt hashes).

#### DS iteration trail (why the final numbers differ)

1. **Run 1** (after generation + quality repairs): 41 wrong → 40 model + 1 question (`c106::qb4::base2::mc`, keyed B/C overclaimed far-field/sub-inertial behavior; repaired).
2. **Run 2**: 3 DS 429 errors + 2 question faults (`c104::qb4::base2::mc`, `c106::qb7::base2::tf`). Root causes were in the **DS post-analysis module**, not the questions alone:
   - `c104::qb4::base2::mc`: arbitration's `correct_answer` was A,B,C (key correct) while the DS answer was A,C; the arbiter mistakenly labelled the DS answer "correct", and `combineVerdict` trusted that label → phantom "grading mismatch". Fixed: `combineVerdict` now **recomputes** `ds_answer_status` from `correct_answer` vs parsed DS answer, treats a key change vs evaluated key as a key defect, and records arbitration self-inconsistencies and key corrections in `audit_conflicts`; cached verdicts are recomputed from cached audits (no model re-calls).
   - `c106::qb7::base2::tf`: arbitration flipped the key true→false claiming the supercritical branch `d=I/f−R, v(d)=√(g'H)` and `I_c=√(g'H)` were wrong, and proposed unverified formulas (`d=R ln(I/√(g'H))`, `v(d)=I−√(g'H)`). Repair per DS produced a new item that **failed the Lean gate** because it contradicted the kernel-verified 15.44–15.46/15.48 records. Repaired again via `--source=lean-gate`: restored the true statement supported by source block 8 and Lean; quality audit valid. **Lean verification caught a wrong DS-driven "repair".**
   - `c107::qb2::base1::sc`: DS arbitration claimed key D, but D says the derivative equals an arbitrary nonzero constant (false); the item's A (derivative zero, Eq. 15.53) is correct and Lean-verified. Quality + Lean gate kept A; DS arbitration was the error. (Shows why DS clean-up is gated by Lean + quality, not applied blindly.)
   - `c108::qb4::base2::tf`: coefficient sign/index wording in the source is ambiguous; after rewordings the final statement focuses on the negative coefficient of `(	ilde c_i^n-	ilde c_{i-1}^n)`, true from the full two-line (15.76) and compatible with Lean 15.76/15.77; quality audit valid; Lean gate pass.
3. **Run 3**: 139 correct, 42 wrong + 2 eval 429 errors; 4 DS rows unclassified because of 429 call failures (retried; cache reuse now retries incomplete rows instead of reusing them).
4. **Run 4 (final)**: 146 correct / 37 wrong / 0 errors; all 37 model; 0 question; 13 conflicts flagged for review.

### Remaining coverage gaps (explicit, not counted as Lean-verified)

- 25 `pass_with_gaps` + 4 `needs_lean_formalization` = **29 items** rely on textbook-lean equations still only extracted/unverified: **15.20/15.21** (energy-change coefficients, 10+10 items), **15.24/15.25**, **15.31–15.33** (multilayer/minimum-energy extensions), **15.49** (equidistribution criterion, 3), **15.51** (5). Their verified components pass; the unverified components are explicitly listed (see `docs/lean-verification-ch15.md`).
- 13 DS `needs_manual_review` rows in the final pilot report have recorded cross-stage conflicts (not question defects per arbitration); they remain flagged.
- Minor non-blocking annotations on pass/pass_with_gaps items: 5 `missing_premise`, 2 `overclaim_derivation`, 1 `unsupported_claim` (detailed in report; no material missing precondition among fully verified pass items).

### Promotion

The main v5 dataset under `/Users/xsc/d/try/book` and its 651-question evaluation/report were **not modified**; the pilot lives only in `/Users/xsc/d/try/book-lean-pilot` (a 492 MB copy). To promote, copy the ch15 questions + Lean gate outputs, then re-run full 651-question eval + DS post-analysis (the v2.3 cache handles unchanged rows). On the next generation, block-scoped Lean refs and `--lean-refs=1` are ready; close the 29 coverage gaps first by formalizing the listed equations in textbook-lean or regenerating those items restricted to verified equations.

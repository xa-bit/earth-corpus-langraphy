# Error ledger — persistent debug record, collective recheck and whitelist

> Feature for user request 9: keep a persistent record of past project errors, merge similar reports, re-check the previous errors after each chapter's question generation, and stop checking an error once it has not recurred for 5 consecutive checks. If an external analysis finds a whitelisted error again, it is re-activated with an explicit recurrence flag.

## Files

| File | Purpose |
|---|---|
| [`scripts/error-ledger.js`](../scripts/error-ledger.js) | CLI and shared CommonJS API: persistent ledger, similarity merge, detectors, chapter recheck, whitelist/reopen, seed data. |
| [`data/error-ledger.json`](../data/error-ledger.json) | Persistent store, seeded with 7 real historical project error families (3 detector-backed + 4 manual). |
| [`tests/workflow/error-ledger.test.js`](../tests/workflow/error-ledger.test.js) | 15 tests: similarity merge, 5-clean whitelist, whitelisted skip, external reopen, real detectors, manual entries, explicit merge, seed integrity, live-data smoke. |
| `docs/error-ledger.md` | This document. |

No generated questions, evaluation rows or the generation script are modified by this feature. The lead hooks the `check` command after generation.

> **Repository note:** `.gitignore` ignores `data/*` runtime data with an explicit `!data/error-ledger.json` exception, so the seeded store is visible to git as an untracked deliverable (`git add data/error-ledger.json`). It can always be rebuilt with `node scripts/error-ledger.js seed --force`.

## Lifecycle

```text
                 record / record --external / reopen --source=external
   (new) ──► active ── check hit ──► active (clean streak reset to 0, lastSeen/examples updated)
                │
                ├── check clean ×1..4 ──► active (consecutiveClean = 1..4)
                │
                └── check clean ×5 ──► whitelisted  (whitelistedAt set; later checks skip it)
                                            │
                                            └── external recurrence (reopen --source=external, or record --external)
                                                    │
                                                    ▼
                                                active: recurred=true, recurrenceCount++, reopenedAt,
                                                previousWhitelistedAt=old whitelistedAt, whitelistedAt=null,
                                                lastRecurrenceSource, consecutiveClean=0,
                                                examples preserved; future checks resume.
```

- **Detector-backed family**: has `detector` set (one of the registered deterministic detectors). Only these are re-checked.
- **Manual family**: `detector: null`, `manual: true`. It is clearly marked `manual`/`MANUAL` in `list`, `show`, `check` and JSON. `check` skips it and never advances its clean streak or whitelists it — a manual error cannot become "clean" by not being scanned.
- **Whitelist**: after `consecutiveClean >= 5` (from `settings.cleanChecksToWhitelist`, default 5) the entry becomes `status: "whitelisted"` and gets `whitelistedAt`. Whitelisted entries are skipped by every later check; they do not accumulate events or occurrences. Their previous examples, sources and event history are kept.
- **External recurrence**: `reopen --id=<id> --source=external` (or `record --external` matching the family) re-activates it, sets `recurred: true`, increments `recurrenceCount`, records `reopenedAt`, `previousWhitelistedAt`, `lastRecurrenceSource` and `lastRecurrenceAt`, resets `consecutiveClean` to 0, and preserves all existing examples/sources. Re-whitelisting later keeps `recurred`/`recurrenceCount` as recurrence history.
- **Clean streak is global per family**: each successful `check` call (one run + one chapter) counts once. A hit resets the streak to 0; five consecutive clean checks after that are needed to whitelist. A hit in another chapter also resets it.
- **An empty or missing chapter is an error, not a clean check**: `check` refuses to record clean checks if the chapter has no rows or the file is missing/malformed. This avoids accidentally whitelisting everything from a bad path.
- **Everything is event-sourced per family**: `events[]` records `seeded`, `recorded`, `check_hit`, `check_clean`, `whitelisted`, `reopened`, `external_recurrence`, `merged` with timestamps and chapter/run IDs. Top-level `checks[]` stores the last 100 check summaries.

## Chapter recheck (`check`)

```bash
node scripts/error-ledger.js check --run-id=section-chunks-review-v2 --chapter=7
node scripts/error-ledger.js check --run-id=section-chunks-review-v2 --chapter=7 --json
node scripts/error-ledger.js check --run-id=section-chunks-review-v2 --chapter=2 --fail-on-hit
```

### Data source and chapter selection

- Default questions root: `/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy-section-review/step 04-knowledge-questions`.
- `check` reads `<output-root>/<run-id>/section-questions.jsonl` (one JSON object per line, generated block-QA rows).
- `--output-root` may be either the `step 04-knowledge-questions` parent (direct layout) or the book root `/Users/xsc/d/try/book` / review root; the resolver tries the known project layouts. `--run-id` is required unless `--questions=<path>` is given.
- Chapter is derived from `sectionKey` first (`2.1` → `2`, `A.2` → `A`), then `sectionTitle`, then `chunkTitle` (`Chapter 12` → `12`, `Introduction — Section 1.2` → `1`). `--chapter` accepts `7`, `07`, `Chapter 7`, `A`, `Appendix B`, etc.; letters are normalised to uppercase, numeric chapters drop leading zeros.
- Rows with `excludedFromActiveEval: true` are skipped by default (they are archived from active evaluation, e.g. the known source-recall `c38::qb7::base2::sc`). They are counted in `excludedItemCount`; pass `--include-excluded` to scan them too.
- `check` never modifies `section-questions.jsonl`, evaluation rows or generation caches. It only updates the ledger JSON.

### What is re-checked

For each non-whitelisted entry:

| Entry type | Behaviour on clean chapter | Behaviour on hit |
|---|---|---|
| detector-backed (`detector` registered) | `consecutiveClean++`, `cleanChecks++`, `lastCheckAt/RunId/Chapter`, `lastCleanAt`; at 5 sets `status=whitelisted` + `whitelistedAt` + event | `consecutiveClean=0`, `lastSeenAt/RunId/Chapter/ItemIds` updated, `lastMatches`, `lastMatchCount`, examples appended, `occurrences++` (one per check hit), `totalChecks++`, event `check_hit` |
| manual (`detector: null`) | skipped, reported as `manualSkipped`; **no clean state change** | n/a — never scanned |
| whitelisted | skipped, reported as `whitelistedSkipped`; **no state change and no event** | n/a — skipped until external reopen |
| unknown detector (hand-edited/old ledger) | skipped, reported as `unsupportedSkipped`; no clean state change | n/a |

A hit is reported per matching item (`matchedItemIds`, `matchedItemCount`) and per match field (`matches[].field/code/excerpt`). `lastMatches` keeps at most `maxMatchesPerCheck` (25) structured matches; `matchCount` is the full count. `<sectionKey> <itemId> [field] code: excerpt` strings are appended to `examples` up to `maxExamples` (60); existing examples are never dropped by a check.

### Exit codes

| Code | Meaning |
|---|---|
| `0` | Check/report/record/merge/reopen/seed/list/show succeeded. A check with hits still exits 0 by default (observational, safe to hook after generation). |
| `1` | Usage/data error: missing args, missing file, malformed JSON line, empty chapter, unknown id/detector, etc. No clean checks are written. With `--json` a `{ok:false,error}` object is also written to stdout. |
| `2` | Only with `--fail-on-hit`: check completed and found at least one hit. The ledger is still saved and the report is printed. Use this if the caller wants a gate; omit it for an observational hook. |

### Suggested hook after generation

The generation script is intentionally not modified here. After a chapter's block-QA rows are written to `section-questions.jsonl`, call for that chapter:

```bash
node scripts/error-ledger.js check --run-id=<run-id> --chapter=<chapter>
# or, if the hook wants structured output / a non-zero signal:
node scripts/error-ledger.js check --run-id=<run-id> --chapter=<chapter> --json
node scripts/error-ledger.js check --run-id=<run-id> --chapter=<chapter> --fail-on-hit
```

Override `--output-root` if the run is not under the default book root, and `--data` for a non-default ledger path. Do not run `check` against the repository `data/error-ledger.json` during exploratory tests; copy it to a temp path (`--data=/tmp/...`) or the repo ledger will record those checks.

## Seed families (real historical project errors)

The seed is concise — 7 families, all grounded in existing project docs and accepted audits. `occurrences` is a documented historical incidence count; `examples` is a representative subset of distinct examples.

| ID | Detector | Occurrences | History / evidence |
|---|---|---|---|
| `source-scaffolding` | `source_scaffolding` | 56 | `c2::qb1::base3::mc` (§1.2 Sumatra/El Niño) asked what is **"supported by the discussion"**; 39 trap items had 54 occurrences of "The source states/says/the block says…"; residual `c38::qb7::base2::sc` ("In the discussion of the Kolmogorov -5/3…", excluded from active eval). Root causes: prompt omitted "discussion", `META_RE` gap, public-only scanner, no self-containedness gate. Fixed via shared `detectSourceScaffolding()`, hard validator, scanner/audit gates, Introduction skip. Sources: [`ch2-6-scope-update-2027-01-02.md`](ch2-6-scope-update-2027-01-02.md), [`base-trap-objective-lessons-audit.md`](base-trap-objective-lessons-audit.md), [`question-contract.js`](../src/workflow/services/question-contract.js). |
| `notation-generic-or-missing` | `notation_generic_or_missing` | 585 | Generic dictionary from `add-ch1-6-notation.js`: `$U$ — horizontal velocity scale` (actually absolute-velocity component), missing `V`, generic unused `x,y,z`/`u,v,w`; `$S$ — salinity` for a source term and `$c$ — phase speed` for concentration; `p/T/φ/f=2Ω sinφ` mislabels; missing `K`/`C`. 585/1314 Ch2–6 items lacked a meaningful symbol before repair; 1314/1314 repaired by the item-aware LLM audit. Sources: [`notation-audit-ch2-6-2027-01-02.md`](notation-audit-ch2-6-2027-01-02.md), [`c13-qb3-rotating-frame-recheck-2027-01-02.md`](c13-qb3-rotating-frame-recheck-2027-01-02.md). |
| `option-truth-key-mismatch` | `option_truth_key_mismatch` | 3 | `c16::qb2::base1::mc` key `[A,B,C] → [A,B]` (option C false with arbitrary `U0`); `c99::qb9::mc` key A,C incomplete (D true; unstated `c1` absorption); `c107::qb6::mc` key A,C incomplete (D true as written; `a,b` undefined). Structural optionTruth/key + TF expected/conclusion checks now run deterministically. Sources: [`ch1-6-benchmark-workflow-2027-01-02.md`](ch1-6-benchmark-workflow-2027-01-02.md), [`chapter14-15-question-defect-audit-2026-12-28.md`](chapter14-15-question-defect-audit-2026-12-28.md). |
| `answer-key-defect` | manual | 4 | Accepted semantic key defects: `c16::qb2::base1::mc`, `c99::qb9::mc`, `c107::qb6::mc`, and `c108::qb4::tf` (CFL `0≤C≤1`; at `C=1` the coefficient vanishes, so "always negative" and keyed True were wrong under the stated range). Same accepted-critique sources as above. |
| `missing-precondition-or-boundary-condition` | manual | 7 | `c103::qb2::base1::mc`/`::sc` missing nonzero horizontal density gradient; `c104::qb1::tf` asserted `d=R=√(g'H)/f` without the block result; `c104::qb1::mc` initial-state detail missing; `c105::qb3::base1::tf` constrained minimum from unconstrained positive definiteness; `c108::qb4::tf` strict `0<C<1` omitted; `c107::qb1::tf` "equivalent to" overstates the approximate finite-difference criterion. The DS post-analysis added the stem-precondition rule; sources [`chapter14-15-question-defect-audit-2026-12-28.md`](chapter14-15-question-defect-audit-2026-12-28.md), [`verification.md`](verification.md). |
| `posthoc-reason-mismatch` | manual | 4 | `c32::qb4::base2::tf` and `c37::qb5::base2::tf`: post-hoc reason says true but parsed answer is false; `c13::qb3::base1::mc`: post-hoc `wrongReason` says `U=u−Ωy`, never says A is true and contradicts `option_truth.A`; `c26::qb2::base3::sc`: report substituted an audit sentence for a missing DS reason. TF answer stage now stores structured `reasoning`/`conclusion`/`answer`; reports no longer fall back to audit reasons. Sources: [`ch1-6-benchmark-workflow-2027-01-02.md`](ch1-6-benchmark-workflow-2027-01-02.md), [`c13-qb3-rotating-frame-recheck-2027-01-02.md`](c13-qb3-rotating-frame-recheck-2027-01-02.md). |
| `snapshot-drift` | manual | 2 | First double-check run used the repaired current `section-questions.jsonl` instead of the original evaluated snapshot → 84 flipped cells; fixed by restoring the evaluated notation snapshot and rebuilding prompts from frozen result-row snapshots (0/1,576 mismatches). `c106::qb6::mc` is the opposite direction: source D was rewritten after evaluation while DS/Qwen rows and the report still carried old D. Sources: [`double-check-wrong-answers-2027-01-02.md`](double-check-wrong-answers-2027-01-02.md), [`chapter14-15-question-defect-audit-2026-12-28.md`](chapter14-15-question-defect-audit-2026-12-28.md). |

**Why four families are manual.** `posthoc-reason-mismatch` and `snapshot-drift` live in evaluation/answer artifacts, not in `section-questions.jsonl`; `answer-key-defect` and `missing-precondition-or-boundary-condition` are semantic audit findings that cannot be decided reliably from the question text alone without solving the physics. They are deliberately `detector: null`, `manual: true`; `check` does not pretend they are clean. Report a recurrence with `reopen --id=<family> --source=external` or `record --external --key=<family> ...`. `snapshot_drift`/`posthoc_reason_mismatch` could later get artifact-level detectors (comparing eval rows with current questions, or comparing reason/conclusion fields), but they do not belong in the per-chapter question scan.

## Detectors

All detectors are deterministic, dependency-free and exposed through `DETECTORS` / individual functions. They receive the chapter's scanned rows (after chapter and excluded-row filtering).

### 1. `source_scaffolding`

- Calls the shared `detectSourceScaffolding()` from [`src/workflow/services/question-contract.js`](../src/workflow/services/question-contract.js) on:
  - public fields: `question`, `stem`, `statement`, `options[].text`;
  - non-public fields: `rationale`, `thinking`, `answer`, `referenceAnswer`.
- Suppresses only a small, documented set of false-positive shapes aligned with the helper's stated intent (it deliberately does not flag mathematical "source term" usage):
  - adverbial `by source` ("the four error types by source");
  - `the source term(s)/equation(s)/function(s)/variable(s)/field(s)` (e.g. "read off from the source terms");
  - physical `the passage of …` ("during the passage of a gravity wave");
  - `away from the source`;
  - literature citations `as discussed by Author` / `as discussed for example by Author`.
- Everything else matched by the shared helper is reported, including rationale/thinking references such as "The text states that…". This is intentionally stricter than the old precision scanner (which only scanned public text): the ledger reports rationale-only scaffolding as a recurring defect. Empty/benign strings and the accepted "the textbook's argument…" hedge (already ignored by the helper) do not flag.

### 2. `notation_generic_or_missing`

Item-aware, not a blanket phrase ban. Codes:

| Code | Condition |
|---|---|
| `missing_notation` | Objective item (`trueFalse`/`singleChoice`/`multiChoice`, or has options/key/expectedAnswer) has no `notation` text. Legacy Ch7+ objective items currently hit this. |
| `empty_notation_symbols` | Objective item uses `$…$` math, has notation text but `notationSymbols` is empty, and the notation is not a no-math/symbols-follow-assumptions placeholder. |
| `unaudited_notation_source` | Notation is substantive (has symbols, or math without the no-math placeholder) and `notationSource` is missing or does not start with `llm-notation-audit`. Flags legacy Ch1 notation and any future non-audited legend. |
| `u_horizontal_velocity_scale` | Symbol `U` is defined as "horizontal velocity scale" while the public item talks about **absolute velocity** (the `c13::qb3` rotating-frame defect). |
| `missing_symbol_v` | Public text uses absolute velocity and `V`, but the notation has no `V` entry (handles combined `$U,V$` entries). |
| `s_salinity_for_source_term` | `S` is defined as "salinity" while the public item's `S` is a **source term** and public text does not mention salinity/salt. |
| `c_phase_speed_for_concentration` | `c` is defined as "phase speed"/"phase velocity" while the public item is about **concentration**, not a wave. |
| `t_temperature_for_period_or_time` | `T` is defined as "temperature" while the public item uses a period / final time / time interval and does not mention temperature. |
| `p_pressure_for_period` | `p`/`P` is defined as "pressure" while the public item talks about a period and not pressure. |
| `phi_latitude_for_phase` | `φ`/`phi`/`varphi` is defined as "latitude" while the public item talks about phase and not latitude. |
| `f_sin_latitude_on_f_plane` | `f` (or the combined `$f=2Ω\sinφ$` entry) is defined with `sin`/latitude while the item is on an f-plane / `f=2Ω` setting and does not use latitude. |

`notationSymbols` is split into individual symbols (`$U,V$` → U and V; `$x,y,z$` → x, y, z) with a markdown-bullet fallback if the array is absent. The detector does **not** flag merely because a generic phrase such as "horizontal velocity scale" appears — it must conflict with the item's actual usage. It only checks objective items for missing notation; QA/trap/base rows are checked for generic/mislabel/source issues, not for missing legends.

### 3. `option_truth_key_mismatch`

| Code | Condition |
|---|---|
| `missing_answer_key` | MC/SC item has no `correctOptions`/`correctOption`. |
| `duplicate_key_labels` | MC `correctOptions` repeats a label. |
| `key_label_not_in_options` | A keyed label is absent from `options[].label`. |
| `key_field_conflict` | SC has both `correctOption` and a conflicting `correctOptions`. |
| `invalid_option_truth` | `optionTruth` is not an object or a truth value is not boolean-like. |
| `incomplete_option_truth` | `optionTruth` is present but omits an option label. |
| `option_truth_label_not_in_options` | `optionTruth` has labels not present in options. |
| `option_truth_key_mismatch` | True set of `optionTruth` ≠ MC `correctOptions` set / SC `correctOption` (single true option). |
| `missing_tf_expected_answer` / `invalid_tf_expected_answer` | `trueFalse` item has no boolean-like `expectedAnswer`. |
| `tf_conclusion_expected_mismatch` | TF `conclusion`/`expected`/`correctAnswer`/boolean `answer` disagrees with `expectedAnswer`. |
| `tf_option_truth_expected_mismatch` | TF `optionTruth` (e.g. `{T:{truth:…},F:{truth:…}}`) disagrees with `expectedAnswer`. |

If `optionTruth` is absent, only the structural key checks run (old rows without per-option truth are not falsely flagged as mismatches). Current Ch2–6 rows have complete optionTruth where present; the historical accepted key defects in `c99`/`c107` are semantic (option text true even though the key excludes it) and live in the manual `answer-key-defect` family unless a structural optionTruth/key mismatch is present.

## Similarity merge and explicit merge

When `record` creates a report (no explicit `--id`/`--key` match), it resolves the best existing family:

1. **Normalised key equality** — `normalizeKey` lowercases, camel-splits, replaces punctuation with `-`, and folds `post-hoc`/`post hoc` to `posthoc`; e.g. `optionTruth_Key_Mismatch` → `option-truth-key-mismatch`. Matches `entry.key` or any `entry.aliases`.
2. **Token Jaccard similarity** — `tokenize` produces Latin/digit words (camel-split, stopwords removed) plus CJK bigrams; `jaccard` compares candidate tokens with the entry's key, aliases, summary and description. Default threshold **0.5**, configurable with `--threshold` or `ledger.settings.similarityThreshold`.
3. **Short key-phrase containment** — if a multi-word family key/alias (e.g. `source scaffolding`, `option truth true set`, `posthoc reason`) appears verbatim in the candidate text, it is a match (score 0.8).

On merge:

- increments `occurrences` (default +1; `--occurrences=N` adds N);
- appends distinct examples and source refs (deduped case-insensitively; existing examples preserved; caps `maxExamples=60`, `maxSources=80`);
- resets `consecutiveClean` to 0 because the error was just observed again;
- adds candidate key as an alias if different;
- appends a `recorded` event with `merged: true` and `matchedBy`/`similarity`;
- recording against a whitelisted family reopens it (see lifecycle); `--external` on an active family sets `recurred`/`recurrenceCount`/`lastRecurrenceSource` without `reopenedAt`.

`record --no-merge` creates a new family even when similar (`key`/`id` collision gets a numeric suffix).

**Explicit `merge`** is for when auto-merge picked the wrong family or reports were created separately:

```bash
node scripts/error-ledger.js merge --from=err-old --into=source-scaffolding
node scripts/error-ledger.js merge --from=id1,id2 --into=id3 --force
node scripts/error-ledger.js merge --ids=id3,id1,id2            # first id is the target
node scripts/error-ledger.js merge --id=id1 --into=id3          # --id is treated as the source when --into is given
```

It sums occurrences, unions distinct examples/sources/aliases, keeps the target `id`/`key`/summary, appends the source's events and a `merged` event, and removes the source entries. Detector conflicts require `--force` (target detector wins); merging an active source into a whitelisted target reopens the target with `lastRecurrenceSource:"merge"` and a recurrence count increment. Merging active families resets clean streak to 0. Merging two whitelisted families keeps whitelisted status.

## Record / reopen CLI examples

```bash
# New manual family (no detector): clearly marked manual, never auto-checked.
node scripts/error-ledger.js record \
  --summary="Snapshot drift: retest used current questions instead of frozen evaluation snapshot" \
  --example="84 flipped cells in first double-check run" \
  --source="docs/double-check-wrong-answers-2027-01-02.md"

# New detector-backed family; if summary/key is similar to a seed it merges instead.
node scripts/error-ledger.js record \
  --summary="Source scaffolding in public stems" \
  --key=source-scaffolding --detector=source_scaffolding \
  --example="item X asks what is supported by the discussion" \
  --source="external review 2027-01-02"

# External analysis found a historical error again:
node scripts/error-ledger.js reopen --id=source-scaffolding --source=external \
  --note="external reviewer saw 'supported by the discussion' again" \
  --example="item Y: supported by the discussion"

# Or record the external recurrence directly (matches by key/similarity):
node scripts/error-ledger.js record --external --key=source-scaffolding \
  --summary="Source scaffolding recurrence from external analysis" \
  --example="item Y: supported by the discussion"

node scripts/error-ledger.js list
node scripts/error-ledger.js list --status=whitelisted --json
node scripts/error-ledger.js show --id=source-scaffolding
```

`record --detector=<name>` must be one of `source_scaffolding`, `notation_generic_or_missing`, `option_truth_key_mismatch` (or `manual`/`none`/omitted → manual). Unknown detectors fail with exit 1 before writing.

## Persistent store schema

`data/error-ledger.json` (version 1):

```json
{
  "version": 1,
  "description": "…",
  "createdAt": "2027-01-02T…Z",
  "updatedAt": "2027-01-02T…Z",
  "settings": {
    "cleanChecksToWhitelist": 5,
    "similarityThreshold": 0.5,
    "maxExamples": 60,
    "maxSources": 80,
    "maxMatchesPerCheck": 25,
    "maxEvents": 300,
    "maxCheckHistory": 100
  },
  "entries": [
    {
      "id": "source-scaffolding",
      "key": "source-scaffolding",
      "aliases": ["discussion-reference", "supported-by-the-discussion", "…"],
      "summary": "…",
      "description": "…",
      "severity": "high",
      "detector": "source_scaffolding",
      "manual": false,
      "status": "active",
      "occurrences": 56,
      "examples": ["…distinct examples…"],
      "sources": ["docs/ch2-6-scope-update-2027-01-02.md", "…"],
      "createdAt": "…",
      "updatedAt": "…",
      "lastSeenAt": null,
      "lastSeenRunId": null,
      "lastSeenChapter": null,
      "lastSeenItemIds": [],
      "lastCheckAt": null,
      "lastCheckRunId": null,
      "lastCheckChapter": null,
      "lastCleanAt": null,
      "lastMatches": [],
      "lastMatchCount": 0,
      "consecutiveClean": 0,
      "totalChecks": 0,
      "cleanChecks": 0,
      "whitelistedAt": null,
      "previousWhitelistedAt": null,
      "reopenedAt": null,
      "recurred": false,
      "recurrenceCount": 0,
      "lastRecurrenceSource": null,
      "lastRecurrenceAt": null,
      "events": [{"at": "…", "type": "seeded", "summary": "…", "sources": ["…"], "occurrences": 56, "manual": false}]
    }
  ],
  "checks": [
    {"at": "…", "runId": "…", "chapter": "2", "questionsPath": "…", "itemCount": 3175, "chapterItemCount": 295, "scannedItemCount": 295, "excludedItemCount": 0, "checked": 3, "hitIds": [], "cleanIds": ["source-scaffolding", "…"], "whitelistedNowIds": [], "manualSkippedIds": ["…"], "matchCount": 0}
  ]
}
```

Writes are atomic (temp file + rename). `checks[]` and per-entry `events[]` are capped to keep the store small. `record`, `merge`, `reopen`, `check` and `seed` update `updatedAt`.

## Shared API

`require("./scripts/error-ledger")` exports (all synchronous):

- Ledger: `createLedger`, `loadLedger(path, {allowMissing})`, `saveLedger(path, ledger)`, `findEntry`, `listEntries`, `ledgerCounts`, `createSeedLedger`, `buildSeedEntries`.
- Mutations: `recordError(ledger, input, options)`, `mergeEntries(ledger, {fromIds, intoId, force})`, `reopenEntry(ledger, idOrKey, {source, note, examples})`, `runCheck(ledger, {runId, chapter, outputRoot|questions, includeExcluded, now})`.
- Detectors/utils: `DETECTORS`, `detectSourceScaffoldingIssue`, `detectNotationIssues`, `expandNotationSymbols`, `detectOptionTruthIssues`, `scan*Row`, `normalizeKey`, `tokenize`, `jaccard`, `findSimilarEntry`, `chapterOf`, `normalizeChapter`, `parseArgs`, `main`.
- Constants: `DEFAULT_DATA_PATH`, `DEFAULT_STEP4_ROOT`, `DEFAULT_BOOK_ROOT`, `DEFAULT_SETTINGS`, `DETECTOR_NAMES`.

Example programmatic use:

```js
const { loadLedger, saveLedger, recordError, runCheck } = require("./scripts/error-ledger");
const ledger = loadLedger("data/error-ledger.json");
recordError(ledger, { summary: "Source scaffolding in public stems", detector: "source_scaffolding" });
const report = runCheck(ledger, { runId: "section-chunks-review-v2", chapter: "7" });
saveLedger("data/error-ledger.json", ledger);
console.log(report.totals);
```

## Real-data smoke run (2027-01-02)

Run against `section-chunks-review-v2` with a temp copy of the seed ledger (`--data=/tmp/...`) so the repository ledger stays fresh:

| Chapter | Scanned | Hits found | Notes |
|---|---|---|---|
| 2 | 295/295 | 0 | All three detector families clean → each streak 1/5 (chapter 2 was fully repaired). |
| 3 | 185/185 | `source_scaffolding` ×1 | `c28::qb2::base1::tf` rationale says "the printed `dt` in the source is a typographical error" — the shared helper flags the source reference; notation + optionTruth clean. |
| 5 | 239/240 (1 excluded) | `source_scaffolding` ×2 | `c38::qb7::base2` public question "In the discussion of the Kolmogorov -5/3…" and its trap rationale; the `::sc` row is excluded from active scan by default (`--include-excluded` picks it up). |
| 7 | 40/40 | `source_scaffolding` ×11, `notation_generic_or_missing` ×24 | Legacy Ch7+ rationale references ("the section states", "the source states", …) and 24 objective items with no notation legend. OptionTruth clean. |

These hits are genuine according to the configured detectors and are intentionally recorded; they are not whitelisted until five consecutive clean checks without them (or until items are cleaned and re-generated). The manual families are always listed as skipped and don't affect the streak totals. The test suite also includes an optional live-data smoke test (opt-in via `ERROR_LEDGER_LIVE_SMOKE=1`, skipped by default so regenerating questions does not make the suite flaky) asserting chapter 2 is clean and chapter 7 re-detects the notation gap.

The table used a fresh copy of the seed ledger per chapter. Because the whitelist is global per family, running `check` sequentially for Ch2–6 on one ledger makes `option-truth-key-mismatch` whitelisted after Ch5 and `notation-generic-or-missing` whitelisted after Ch6 (five clean checks each); a later Ch7 check would then skip those whitelisted families. To inspect legacy Ch7+ notation gaps, use a fresh ledger or `reopen --id=notation-generic-or-missing --source=external` first.

## Tests

```bash
node --test tests/workflow/error-ledger.test.js
node --test tests/workflow/question-contract.test.js
ERROR_LEDGER_LIVE_SMOKE=1 node --test tests/workflow/error-ledger.test.js   # also runs the live-data smoke
```

Current result (2027-01-02): `tests/workflow/error-ledger.test.js` **14 pass, 1 skipped** by default (the opt-in live smoke); with `ERROR_LEDGER_LIVE_SMOKE=1` **15/15 pass** on the current `section-chunks-review-v2` data. `tests/workflow/question-contract.test.js` **3/3 pass** (shared helper suite, unchanged). Combined default run: **17 pass, 1 skipped**; with the live smoke enabled: **18/18 pass**. The error-ledger suite covers:

- normalised keys, chapter helpers, CJK/English tokenisation, argument parsing;
- auto similarity merge (English + Chinese), distinct example/source preservation, occurrence/event accounting;
- CLI `check` against a temp output root/run-id: four clean checks → active, fifth → whitelisted; whitelisted entry skipped on a scaffolding-hit chapter with no state/event change;
- hit resets clean streak, updates `lastSeen*`, examples, `lastMatchCount`/`lastMatches`, occurrence count; second hit resets again; five clean after last hit whitelist;
- external `reopen` CLI from whitelist sets `recurred`, `recurrenceCount`, `reopenedAt`, `previousWhitelistedAt`, `lastRecurrenceSource`, clears `whitelistedAt`, resets streak, preserves examples; future checks resume; re-whitelist retains recurrence; `record --external` on whitelisted reopens, on active marks recurrence without `reopenedAt`;
- real `source_scaffolding` detector on fixture rows; chapter filter excludes other chapters; `excludedFromActiveEval` skipped by default and scanned with `--include-excluded`; empty chapter exits 1 with no state change; `--fail-on-hit` exits 2;
- real `notation_generic_or_missing` detector on fixture rows: U horizontal-velocity-scale + missing V + unaudited source; S salinity / c phase speed; missing notation; no-math placeholder and fixed/correct items clean; integration through `check` reports only the 3 bad items;
- real `option_truth_key_mismatch` detector for MC/SC/TF mismatches, missing key label, incomplete optionTruth, clean items, and integration through `check`;
- manual entries: flagged `manual: true`/`detector: null` in `list`/`check` JSON and human output, six clean checks leave them active with zero checks/streak; unknown detector rejected without writing; detector-backed record can whitelist;
- explicit CLI/API merge preserving examples/sources/aliases/events, removing source entries, merging multiple sources, error handling for bad ids;
- seed file integrity: 7 families, 3 registered detectors + 4 manual, real docs sources exist, examples are distinct and reference the documented historical items;
- helper graceful handling of benign source-term/passage/citation forms;
- opt-in live-data check of chapter 2 (clean) and chapter 7 (notation gap); skipped unless `ERROR_LEDGER_LIVE_SMOKE=1`.

## Limitations and extension

- `check` is chapter-scoped because chapter generation is the trigger. It does not scan whole-book runs unless invoked per chapter; use repeated `check` calls (each counts as one check) or the API with your own loop.
- `source_scaffolding` is only as precise as the shared helper plus the narrow benign guards; reviewing new hit shapes may require extending `isBenignScaffoldingOccurrence`.
- Notation rules are targeted at the documented historical mislabels. Other wrong definitions (e.g. generic "rotation rate") are not flagged unless they produce one of the codes above or the item is unaudited/missing — extend `detectNotationIssues` with a new item-aware rule and add a fixture.
- `answer-key-defect`, `missing-precondition-or-boundary-condition`, `posthoc-reason-mismatch` and `snapshot-drift` are manual by design. Snapshot drift needs an eval-vs-current comparison; post-hoc mismatch needs answer artifacts.
- The whitelist is per family, not per chapter: five clean checks in any chapters retire the family until external reopen. If a family is only relevant to a subset of chapters, whitelist only after those chapters have been checked cleanly.
- `check` reads the run's `section-questions.jsonl` and the ledger; it is not safe to run two mutating commands concurrently against the same `--data` file (last atomic rename wins). Sequential hook calls are fine.
- `record --external` on a whitelisted family uses the same reopen path as `reopen`; both are explicit outside triggers. Automated `check` hits against a whitelisted family are ignored until such a trigger.
- Seed regeneration: `node scripts/error-ledger.js seed --force --data=data/error-ledger.json` rewrites the seed and discards learned state/history; use only to reset.


## Post-generation checks (Ch7–10, 2027-01-02)

After each Lean-complete chapter's question generation, the generation script's error-ledger hook and/or the post-notation check ran `error-ledger.js check` on `section-chunks-review-v2`:

- Ch7: 0 hits, all 3 detector families clean.
- Ch8: 0 hits, all 3 clean.
- Ch9: raw generation hook caught missing notation on the newly generated items (expected before the notation pass, 225 matches; source/option clean). After `repair-notation.js --chapters=9 --force`, the recheck was **0 hits** and all 3 clean.
- Ch10: raw generation hook likewise caught missing notation (126 matches) before notation repair; after `repair-notation.js --chapters=10 --force`, the recheck was **0 hits**, all 3 clean.
- Final ledger state (03:33 UTC): `source-scaffolding` **whitelisted 5/5**, `option-truth-key-mismatch` **whitelisted 5/5** (they accumulated 5 consecutive clean post-generation checks across Ch7–Ch10/hook+post-notation), `notation-generic-or-missing` active at **1/5** after the pre-notation hit reset. Manual families (4 seeded + the new Smagorinsky source-formula entry) are skipped and never auto-whitelisted.
- The ledger was re-seeded once after an exploratory pre-generation check sequence, then the Ch7→Ch8→Ch9 post-notation clean checks were replayed; after that the real Ch10 hook / post-notation checks advanced the streaks naturally. Post-notation rechecks are authoritative because raw generation writes items before the notation stage.
- Detailed live-data smoke numbers earlier in this document (Ch7 legacy 11 source + 24 notation) are retained only as detector demonstrations; the generated Ch7–Ch10 items are clean.

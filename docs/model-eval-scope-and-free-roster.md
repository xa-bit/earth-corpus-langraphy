# Model Eval scope, round counts, and free-model roster (2026-12-28)

This note records the 2026-12-28 cleanup requested after the Chapter 14–15 block round:
(1) count what the last round generated and discard result rows for old question sets of the
same chunks from Model Eval, (2) keep only **Beam Contributor** and **Iceman Contributor Free**
as free models, test connectivity, and test only if reachable, and (3) when several models are
checked, only count/display questions tested by **all** selected models (intersection).

## 1. What the last round generated

The Chapter 14–15 block round (`scripts/generate-chapter14-15-block-questions.js`, run
`section-chunks-review-v1`) generated **375 questions** for all 12 processable sections:
14.1–14.6 and 15.1–15.4, 15.6, 15.7 (15.5 has no chunk).

| segment | sections | inner blocks | generated questions |
|---|---:|---:|---:|
| Chapter 14 | 6 | 41 | 205 |
| Chapter 15 | 6 | 34 | 170 |
| **total** | **12** | **75** | **375** |

Per inner block = 5 questions, and **the number of base QA anchors everything else**:

- **75 base QA** (question form, covers the block's causal small chain)
- **75 trap QA** (same knowledge point; single false premise; final forms 38 statement / 37 question)
- **75 true/false**
- **75 single choice**
- **75 multiple choice**

The default Model Eval evaluates **judgement/choice only** (requirement 13), so the evaluable
set of this round is **225 objective questions** (75 × 3: TF / SC / MC). The 75 base QA and
75 trap QA stay in the question artifacts/previews but are not part of Model Eval.

The run now contains **1,090 questions** in total = 143 untouched legacy sections × 5 (715) +
375 current block-round questions. (All five kinds are 218 each.)

## 2. Why Model Eval showed 300 / 264 / 12 before the cleanup

Before this cleanup the dashboard was a union over every historical evaluation run and every
synthetic result row, with no notion of the “current” question set:

- **300** = 225 current block-round objective questions
  + **39 old `segments-c47-c48-v1` questions** (c47/c48, from an earlier segment round)
  + **36 old Chapter 15 base objective questions** (the previous `ch15-objective-v1` round,
  for c103–c108 — old question types for the same chunks).
- **Qwen3.5-9B = 264** = 225 current + 39 old c47/c48 questions (it had never evaluated the
  36 old Ch15 base items).
- **Hy4.1 Flash Free = 12, Big Pickle = 12, …** = the stratified 12-item CLI sample from the
  last round's evaluation.
- **DeepSeek Flash = 0** (configured official-API model, never evaluated).
- **DeepSeek V4.1 Flash = 300** and **Qwen4 = 300** = current 225 + old 75.

## 3. The new scope: only the current question set

`sections-ch14-15-block-qa-eval-v1/config.json` now declares:

```json
"evaluationScope": "current-question-set",
"questionSetVersion": "block-qa-v1",
"questionIds": [ ...225 question ids... ]
```

`getEvaluationDashboard` (`src/workflow/services/evaluation.js`) detects the newest run with
`evaluationScope === "current-question-set"` and then:

- builds Model Eval questions **only from that run's `questionIds`** and result rows;
- loads **only that run**; historical eval runs remain on disk under
  `earth corpus graphy/evaluations/` for audit, but are not merged into the active dashboard;
- filters result rows to models still present in the configured registry (`getRawModels()`),
  so results from removed free models (Hy4.1 Flash Free, Big Pickle, …) are hidden;
- does not read the old segment-question source for this book while a current-scope run exists.

Effect for the current book (`kinds = trueFalse, singleChoice, multiChoice`):

| | before | after |
|---|---:|---:|
| questions in scope | 300 | **225** |
| DeepSeek Flash | 0 | 0 |
| DeepSeek V4.1 Flash 1214 | 300 | **225** |
| Qwen4 35B-A3B | 300 | **225** |
| Qwen3.5-9B Q4_K_M | 264 | **225** |
| Hy4.1 Flash Free | 12 | removed from registry (historical rows hidden) |
| Big Pickle / MiMo / DeepSeek Free / Iceman Free / Nemotron×2 / Muse / Flint | 12 | removed from registry (historical rows hidden) |
| Beam Contributor | not present | **0** (added; currently 403, see §4) |
| Iceman Contributor Free | not present | **0** (added; currently 403) |

Old question types for the same chunks (old Chapter 15 objective set and old segment forms) are
no longer counted or shown. The old runs are preserved as history on disk only.

A future evaluation should set `evaluationScope: "current-question-set"` in its config (the
generator/evaluator script currently writes this field for `chapter14-15-block-qa-round`).
For legacy books/runs without a scoped run, the previous merge behavior is unchanged.

## 4. Free-model roster: only Beam Contributor + Iceman Contributor Free

Per user instruction (2026-12-28): *“free models temporarily only keep these two: Beam
Contributor (unlimited, limited-time) and Iceman Contributor Free. Then see whether they are
reachable; test only if reachable.”*

### Removed

- `hy4-flash` — was an alias to the free CLI model `opencode/hy4-flash-free` (Hy4.1 Flash Free).
- all nine `free-*` Zen CLI models: Big Pickle, MiMo-V2.6-Flash Free, DeepSeek V4.1 Flash Free,
  Iceman Free, Nemotron 3.5 Super VL Free, Nemotron 3.5 Lightning Free, Hy4.1 Flash Free alias,
  Muse Ember 1.1 Free, Flint 1.1 Free.

Their historical evaluation results remain on disk in the old eval run but are **excluded** from
Model Eval (configured-model filter). The old model-routing document is retained as history.

### Added (current free roster)

| key | display name | provider / id | access |
|---|---|---|---|
| `beam-contributor` | Beam Contributor (501B total, 23B active) | `opencode-go` · `beam-contributor` | Go-only free contributor model; unlimited requests, limited time; trains on prompts (30-day retention) |
| `iceman-contributor-free` | Iceman Contributor Free (size undisclosed) | `opencode-go` · `iceman-contributor-free` | Go-only contributor model; limited-time free; trains on prompts |

Both use the shared OpenCode Go key and the Go gateway endpoint
`https://opencode.ai/inference/go/openai/v1` (the transport adds `x-opencode-session`, required
by the Go gateway). They were also tried through the bundled OpenCode CLI (`opencode/beam-contributor`,
`opencode/iceman-contributor-free`), which reports `Model unavailable` because they are Go-only,
not Zen/CLI models.

### Connectivity check (2026-12-28)

`node scripts/test-models.js beam-contributor iceman-contributor-free ... --write-status`:

- **beam-contributor — FAIL (HTTP 403 `permission_error`)**: *Model access is disabled for
  beam-contributor in this workspace.*
- **iceman-contributor-free — FAIL (HTTP 403 `permission_error`)**: *Model access is disabled
  for iceman-contributor-free in this workspace.*
- Both responses link to the workspace Console:
  `https://opencode.ai/console/org_01MA0M261AEQYY7QRMTQYCYZ/go?models=1` — an owner/admin must
  enable the restricted model access (and the “allow paid endpoints that train on request
  data” privacy switch for Beam Contributor).

Per the instruction (“能联通则测试”), **no new evaluation was run for these two** because they
are currently unreachable. They appear in the registry with **0** result counts. Once access is
enabled, `testModel` / `node scripts/test-models.js` should pass, and
`node scripts/evaluate-block-round.js --models=beam-contributor,iceman-contributor-free`
will preflight them and evaluate only if reachable (models failing preflight are skipped and
listed in `skippedModels`).

## 5. Multi-model intersection (requirement 3)

Frontend (`src/web/public/app.js`):

- new `evalCommonQuestions(view, dash)` returns only questions where **every selected model**
  has a result;
- `evalVisibleQuestions` starts from that common set, so the matrix/list, analytics, counts,
  and the wrong-answer board all use the intersection — never the union;
- the console shows **“N questions tested by all selected models”**; analytics uses the same
  common set;
- default display columns are **models that have results** in the current scope (`modelsWithResults`;
  here DSF/Qwen4/Qwen3.5), so zero-result models (DeepSeek Flash, Beam, Iceman) are visible as
  columns but not auto-selected;
- if a user explicitly checks a zero-result model, the common set is empty (0 questions, no
  cards) — no union fallback;
- saved views bump to version 4; pre-v4 saved views reset their model columns to the
  data-backed defaults (and still objective-only), so an old all-models selection can’t empty
  the default page;
- focus options reduce to **All** / **Missed** (gap/unfilled semantics no longer apply to a
  common-tested base set).

Verified live with Playwright:
- fresh page chips: DeepSeek Flash 0 · DSF 225 · Qwen4 225 · Qwen3.5 225 · Beam 0 · Iceman 0;
  active columns = DSF/Qwen4/Qwen3.5; **225 common questions**; 153 wrong-answer cards;
- deselect Qwen4 and Qwen3.5 → DSF only: 225 common, 33 wrong cards (DS only);
- add Beam Contributor → common 0, board empty with “No common tested questions”; 0 CJK,
  0 console/page errors.

Unit/browser tests: `npm test` 91/91, `npm run test:browser` 2/2 (the Model Eval browser test
was rewritten for current-scope defaults, 0-result-model exclusion, alpha+beta intersection,
single-model view, and legacy view migration).

## 6. Files changed for this update

- `config/models.json`, `data/models.local.json` (ignored local secrets) — free roster pruned;
  Beam Contributor / Iceman Contributor Free added.
- `data/model-status.local.json` — refreshed; old keys removed; Beam/Iceman `failed` with 403.
- `scripts/test-models.js` — default keys now Beam/Iceman/Qwen4/DSF/Qwen3.5.
- `scripts/evaluate-block-round.js` — writes `evaluationScope: "current-question-set"`;
  default models include the two contributor models; preflight-failed models are skipped.
- `earth corpus graphy/evaluations/section-ch14-15-block-qa-eval-v1/config.json` — marked
  `evaluationScope: "current-question-set"` (existing 225 questionIds unchanged).
- `src/workflow/services/evaluation.js` — scoped dashboard assembly + configured-model filter.
- `src/web/public/app.js` — intersection helpers, common count, default data-models, v4 migration,
  copy updates.
- `tests/workflow/model-config.test.js` — new roster assertions.
- `tests/browser/eval-ui.test.js` — rewritten for scoped/intersection semantics.
- `docs/model-routing-opencode-cli.md`, `README.md`, `docs/chapter14-15-block-qa-round.md` —
  updated notes; historical sections retained.

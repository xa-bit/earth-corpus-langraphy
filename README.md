# earth-corpus-langraphy

**A standalone LangGraph.js scientific corpus workflow with a local Web Control Center.**

This repository turns Markdown books into traceable scientific reasoning chains and **nine per-segment products**: normal question / thinking / answer, a normal-looking counterexample question / thinking / corrective answer, plus true-false, single-choice and multi-choice items with audited answers and rationales. The former Basic/Single/Cross pipeline remains available with `logicFirst.enabled=false`.

The dependency-aware scheduler moves logic understanding before all question, answer and thinking generation. By default it stops after chunk narrative logic (`logicFirst.stopAfter="logicChunk"`). With `logicFirst.stopAfter="finalQA"` it continues through the following dependency chain:

1. `frameworkBook`: infer the book purpose and concise purpose-driven `globalLogic`, one merged whole-book `role` per chapter, per-sub-section `sectionLogic`, and a `mainThread` for every chunk from the complete ordered title inventory.
2. `logicChunk`: take the chunk main thread directly from that framework, keep the original `buildWindows` starting-paragraph segmentation, and scan the actual source to extract `chunkRoleConfirmed`, `mainTheme`, an abstract `narrativeChain`, and each segment's `role` / `summary` / `transition` with exact source anchors.
3. `segmentChainsChunk`: for **every** segment, use a separate writer and auditor to create the primary intermediate artifact in `segment-chains.jsonl`: the problem, 3–6 reasoning steps, result, conditions, importance, quick self-check and verbatim evidence.
4. `questionFamilyChunk`: derive a normal QA, true-false, single-choice and multi-choice item from each segment chain. Each form has its own narrow prompt and audit. Objective items receive an accepted `answerOrigin="objective-key"` answer/rationale and deliberately do **not** generate Thinking. The normal QA enters classification and the four-stage answer pipeline first.
5. `segmentCounterexampleChunk`: only after the normal question and its accepted answer exist, combine both with the segment chain to construct a normal-looking question containing one hidden false premise. The internal annotation is never included in the answerer's context. Its answer is independently generated, detection-evaluated and repaired by a separate corrective writer when needed; normal and counterexample forms then each generate Thinking and finalQA.
6. Every generated form receives deterministic format/leakage checks and an LLM audit; answers, Thinking and finalQA also pass their hard format/source-leakage gates. No Basic or legacy `knowledgeChunk` / `questionChunk` tasks are scheduled in this narrative branch.

![segment logic-chain and nine-product workflow](docs/workflow.png)

The ten-stage implementation is preserved from the scheduler-v2 refactor. Its business modules, prompts and taxonomy are bundled in this repository; no sibling project is required at runtime.

## Segment logic chains, nine products and model evaluation

Use `config/logic-first.json` (defaults: `logicFirst.enabled=true`, `logicFirst.stopAfter="logicChunk"`). `bookRoleBatchSize` defaults to 30. Set `stopAfter="finalQA"` to generate assessments.

Canonical outputs:
- `step 03-titles/<runId>/book-framework.jsonl` (`book-framework-v3-narrative`);
- `step 04-knowledge-questions/<runId>/chunk-logic.jsonl` (`chunk-narrative-logic-v1`);
- `step 04-knowledge-questions/<runId>/segment-chains.jsonl` and `segment-chains/<safe-chunk-id>.json` (`segment-logic-chains-v1`);
- `questions.jsonl` with five `assessmentKind` values per segment (`qa`, `counterexample`, `trueFalse`, `singleChoice`, `multiChoice`) and `logic-question-families.jsonl` (`segment-assessment-set-v1`);
- accepted answers, Thinking and finalQA under their run-scoped step directories; objective answers are assembled from audited keys, while only QA and counterexamples have Thinking/finalQA.

Real c47/c48 regression (new run, reusing the accepted framework and c48 narrative logic without modifying old runs):

```bash
node scripts/run-segment-regression.js --run-id=segments-c47-c48-v1 --chunks=47,48 --model=deepseek-v4.1-flash
# Resume an interrupted run and retry failed/blocked tasks:
node scripts/run-segment-regression.js --run-id=segments-c47-c48-v1 --chunks=47,48 --retry=1
```

The regression gate requires one accepted chain per segment, five accepted question forms per segment, accepted answers for all five, Thinking/finalQA only for QA and counterexamples, no counterexample-annotation leakage, and regenerated stacked collapsible chunk previews. Results are written to [the segment nine-product regression](docs/segment-nine-regression-c47-c48.md).

Three-model scoring with connection preflight (unavailable models are recorded and skipped):

```bash
node scripts/run-segment-model-evaluation.js --run-id=segments-c47-c48-v1 --models=deepseek-v4.1-flash,qwen4,qwen3.5-9b-local --temperature=0.2
```

### Model registry, persisted default and OpenCode Go IDs

- `config/models.json` is the base registry; `data/models.local.json` stores local overrides, the selected `default`, and disabled keys. The Web **LLM Models** page writes `default` through `POST /api/models/:id/default`; every reload and server start reuses that last-saved default (`data/models.local.json`), even if another model is later edited without the default flag. The UI refresh after Default/Delete now reloads config so its badge and edit form show the same default as the server.
- OpenCode Go official model `deepseek-v4.1-flash` is displayed as **DeepSeek V4.1 Flash 1214** (canonical `deepseek/deepseek-v4.1-flash-1214`, context 1,000,000, output 384,000) at `https://opencode.ai/inference/go/openai/v1`; a live chat response reports `model: deepseek-v4.1-flash`. It is the current persisted default for the segment workflow (`config/model-assignments.json` uses it for all roles in the c47/c48 run).
- **Confirmed 2026-12-27: the section logic-chain + question generation and preview probes use the OpenCode Go gateway, not DeepSeek's official API.** `data/models.local.json` resolves `deepseek-v4.1-flash` → provider `opencode-go`, endpoint `https://opencode.ai/inference/go/openai/v1`, API model ID `deepseek-v4.1-flash`, key env `OPENCODE_API_KEY`; `config/model-assignments.json` and the generation script default (`--model deepseek-v4.1-flash`) both use it. A live probe through `chatCompletion` logged exactly `POST https://opencode.ai/inference/go/openai/v1/chat/completions` → HTTP 200 (`ok`). The catalog also contains an unused `deepseek-flash` entry pointing at `https://api.deepseek.com/v1` (official; no key, not the default and not used by these runs). `default` in `data/models.local.json` is `deepseek-v4.1-flash`.
- **Historical (removed 2026-12-28):** `hy4-flash` was briefly mapped to the free CLI `opencode/hy4-flash-free`; per the 2026-12-28 roster instruction it and all Zen `free-*` CLI entries were removed. Do not reference `hy4-flash` in current commands.
- **Model roster (2026-12-28, later update):** **Hy4.1 Flash** was restored to the registry as a normal model (`hy4-flash`, OpenCode CLI `opencode/hy4-flash-free`; 220B total / 12B active) and fully evaluated on the current 225 objective items (supplement merged; see `docs/model-eval-scope-and-free-roster.md` §7). Configured models now: **DeepSeek Flash** (official API; 0 evaluations), **DeepSeek V4.1 Flash 1214** (OpenCode Go; paid; 225), **Qwen4 35B-A3B** (local vLLM; 225), **Qwen3.5-9B Q4_K_M** (LM Studio; 225), **Hy4.1 Flash** (OpenCode CLI; 225), **Beam Contributor** and **Iceman Contributor Free** (the only two free models; Go-only contributor models; both currently blocked by workspace model access → 0 results). The nine `free-*` Zen CLI models remain removed; their old results remain on disk as history and are filtered out. Both contributor models need the shared OpenCode key and Go gateway; `beam-contributor` = 501B total / 23B active (unlimited, limited-time, trains on prompts), `iceman-contributor-free` = size undisclosed (limited-time, trains on prompts). Enable access in the OpenCode Console workspace (`.../console/org_.../go?models=1`, including “allow paid endpoints that train on request data” for Beam); `node scripts/test-models.js` runs the same preflight. **Simple LLM roles** (`knowledgeFormatJudge`, `questionFormatJudge`, `crossQuestionFormatJudge`, `crossKnowledgeFormatJudge`, `answerValidation`, `disciplineClassification`) still route to local `qwen4` first; on failure the central LLM service probes `http://127.0.0.1:18000/v1/models` (2.5 s), retries once if reachable, and if the tunnel/server is down marks qwen unavailable for the rest of the process and falls back to `deepseek-v4.1-flash`. OpenCode CLI transport remains supported for future CLI models. Current-roster/connectivity details: [docs/model-eval-scope-and-free-roster.md](docs/model-eval-scope-and-free-roster.md); historical transport notes: [docs/model-routing-opencode-cli.md](docs/model-routing-opencode-cli.md).
- Local LM Studio entry added as key `qwen3.5-9b-local`, display **Qwen3.5-9B Q4_K_M (LM Studio · localhost:1235)**: endpoint `http://localhost:1235/v1`, API model ID `qwen3.5-9b`, Q4_K_M GGUF, max context 262144, no API key, `reasoningId: "effort:none"` (LM Studio Qwen3.5 hybrid reasoning accepts `reasoning_effort: "none"`; default thinking otherwise consumes answer budget and can leave content empty under `max_tokens`). Model status verified `available`; 65-question evaluation merged in the Model Eval console. Its evaluation run is `segments-c47-c48-v1-qwen3.5-9b-local-supplement-v1` with report `docs/model-evaluation-segments-c47-c48-v1-qwen3.5-9b-local-supplement.md` (61.5% mean, 34 correct / 12 partial / 19 wrong, 3 judge parse errors). The LM Studio `/v1/models` list also exposes the bundled `phonon-40m-multilingual` TTS and `text-embedding-nomic-embed-text-v1.5` embedding model; only `qwen3.5-9b` is registered as an evaluation chat LLM.

**Analytics → Model Eval** (`#/workflow/eval`) is now an English **Results Console** with an editable persistent view:

- **Top analytics** – KPI cards plus a verdict donut chart and horizontal bar charts for mean score by model and by question type. They always summarise the current console selection (books × question types × displayed models).
- **Evaluation Console** – multi-select books, question types and display models; choose **Merged** or **Separated** (group by Book or Question type); focus on All / With gaps / Missed / Evaluated; search questions/chunks/segments. The console selection, display mode, focus, search and selected result cell are saved in `localStorage` and restored on the next page load (or the last viewed result is restored automatically).
- **Results board — wrong-answer review** – starts from the current console filters (books, question types, displayed models, focus, search) and shows **only questions with a non-correct latest model answer (wrong or partial)**, **ordered by the number of wrong evaluation models**: questions where all displayed models are wrong come first, then fewer wrong models; ties keep the default order. One card per such question, with the **question**, the **options rendered in red/green for incorrect/correct**, the **correct answer**, every selected model's **wrong answer** (verdict + score + model name), and the **judge rationale** below it. Question/reference/model text is rendered server-side with the same Markdown + KaTeX→MathML pipeline as artifact pages, so formulas display correctly. The board header has its own **Refresh** button (reloads the dashboard in place) plus Select all / Clear; selection feeds the Run settings below (default = the wrong questions currently shown). The old per-cell matrix/inspector view is replaced by this review board.
- **Run settings below** – choose answer models (checkboxes), judge model, temperature, source-grounded/closed-book mode and output budget; then start one or more selected questions. Multi-book selections start one evaluation per book and the board fills cells automatically while polling until running evaluations finish. The API endpoint `GET /api/eval/dashboard` builds the merged latest dashboard server-side; the older `/api/eval/runs`, `/api/eval/questions` and scoring APIs remain available for scripts and audit.

![Model Eval console analytics and controls](docs/model-eval-console-top.png)
![Model Eval wrong-answer results board](docs/chapter15-wrong-board-detail.png)
![Model Eval wrong-answer card with colored options and judge rationale](docs/chapter15-wrong-options-card.png)
![Model Eval run settings](docs/model-eval-run-settings.png)

It supports live progress, cancellation, per-model and per-kind scores, wrong/partial filters and question–reference–model-answer–judge-reason comparisons. Each model answers with three concurrent workers by default. Objective keys are compared deterministically when parseable; QA and counterexamples use the judge model. Counterexamples use exactly the same answering directive as normal QA; their hidden annotation is available only to the judge. Results persist under `<book>/earth corpus graphy/evaluations/<evalId>/`.

Web preview locations:
- **Workflow → Logic Understanding** (`#/workflow/logic-preview`): book purpose, global logic, chapter roles and section logic only.
- **Workflow → Local Stage Preview** (`#/workflow/local-preview`): source-first vertical reading. Each segment/knowledge section shows its source paragraphs first (alternating 8-colour highlights, server-side MathML), with narrative role, logic chain and the nine products collapsed below by default. Every section has a bottom-right **展开生成内容 / 收起生成内容** toggle; a global **展开全部 / 收起全部** control and a separate collapsible **Chunk 叙事总览** overview sit above the sections. Generated cards render below the source when opened; counterexample annotations remain inside an internal-details region.
- **Analytics → Model Eval** (`#/workflow/eval`): model scoring and mistake analysis described above.

## Legacy logic-first eight-field families (superseded on narrative chunks)

Use `config/logic-first.json` (or the default `logicFirst.enabled=true`) for the new branch. `logicFirst.familiesPerChunk=1` selects the first central chain per chunk; set it to `0` to use all validated key chains. `bookRoleBatchSize` defaults to 30 and bounds long-book role generation.

Each accepted family produces:

1. normal question;
2. normal thinking;
3. normal answer;
4. normal-looking counterexample question with one hidden false premise;
5. counterexample thinking;
6. counterexample answer that identifies and corrects the premise;
7. justified true-false item (with independently generated answer and thinking);
8. four-option multiple-choice item (with independently generated answer and thinking).

Outputs are written to `step 10-final-statistics/<runId>/logic-families.jsonl`, per-family JSON under `logic-families/`, and `logic-families.md` both in that run directory and at the book output root. The book framework, complete chunk paragraph map and family blueprint remain available as audit artifacts. See [the logic-first workflow diagram](docs/logic-first-workflow.html).

The real chunk 47/48 regression uses an isolated input snapshot and output directory, leaving existing book runs untouched:

```bash
node scripts/run-logic-first-regression.js --run-id=<new-run-id>
```

Its gate requires two complete families, all eight populated output groups, four independently answered variants per family, full one-to-one paragraph coverage, and zero Basic questions. The completed real-model outputs are collected in [the chunk 47/48 regression](docs/logic-first-regression-c47-c48.md).

To inspect the book-level framework in the web UI, open **Workflow → Logic Understanding** (`#/workflow/logic-preview`, backed by read-only `GET /api/logic-preview`). It shows only `bookPurpose`, purpose-driven `globalLogic` steps and each chapter's merged `role` + `sectionLogic`. Use the page's Output Root field to switch output directories (default `/Users/xsc/d/try/book`).

## Legacy Basic, Single and math-track question planning

- **Basic** questions are short definitional/encyclopedia-style questions, one per concept slot from `buildBasicQuestionPlans` (1–3 slots per accepted knowledge point). `question.basic=true` and `question.basicMaxPlans=0` keep all concept-slot plans.
- **Single** questions are advanced individual questions about one knowledge point. The base plan count is controlled by `question.singleMaxPlans` (default 1). They are not capped at one total question per knowledge point: every linked math target adds conditional **aspect plans** (ported from `chunks-q-factual`) for only the aspects the target supports (equations, variables, assumptions, derivation steps, applicability), up to `question.mathMaxAspects` (default 3). `question.mathTrack` defaults to `true`; `question.maxQuestionsPerChunk=0` means no per-chunk cap.
- The knowledge stage preserves the model's `math_targets` in `step 04-knowledge-questions/<runId>/math-targets.jsonl` and links each target to its accepted knowledge point. Each target stores its statement, type, equations, variables, assumptions, derivation steps, applicability, source evidence and source paragraphs. `questionChunk` generates aspect Single questions (`track: "math"`, `aspect`, `mathTargetId`) alongside base Single and Basic questions. `mathTargets`/aspects are stored on question records and shown in the chunk preview.
- Knowledge propositions are concise: prompt `knowledge-analysis-v7` targets one core claim sentence, and the workflow rejects/retries propositions over **140 characters**. Retries keep only the best single complete attempt rather than unioning overlapping attempts.
- Knowledge extraction windows are now **semantically segmented inside each chunk before generation**. `buildWindows` first groups paragraphs into indivisible semantic atoms: a prose lead-in ending in `:`, comma, unfinished word, or no sentence punctuation stays with its display formula; a display formula stays with a lowercase `where`/`with`/`and` continuation; consecutive equations, footnotes and mid-sentence breaks are never cut. Only complete atoms may form a window boundary. `knowledgePointInterval` (default 2000 chars) is a **dynamic target/guide**, not a hard cut: windows are balanced around it, section headings are respected once enough content is present, and `maxWindowChars` remains the model-safe cap. Window metadata records `segmentation.strategy: "semantic-atoms-v1"`, actual `charLen`, `quota`, boundary reasons and dynamic adjustment. Cited source spans are expanded to complete semantic atoms, so a knowledge point / math target never ends on a dangling lead-in or starts with an orphan formula.
- `question.counterexample` controls optional counterexample Single questions separately from the normal Basic/Single/math-aspect pipeline.

## Counterexample Single questions

The Single question stage can also produce normal-looking questions that contain one deliberate scientific error. The intended test is whether the answerer notices and corrects the false premise; the question text never announces that it is a counterexample, and the answerer never receives the counterexample annotation.

- Generation is controlled by `question.counterexample` (default `true`), `question.counterexampleMaxPlans` (default `1`, allowed 0-3 per knowledge point) and `question.counterexampleCheck` (default `true`). Change them in **Web Control Center → Configuration → Question Settings** or in the local workflow config.
- A counterexample is generated as a `single` question from the same knowledge point and source context. It is stored with a `counterexample` annotation (`flawType`, `falsePremise`, `whyFalse`, `expectedCorrection`) and `generationType: "individual_counterexample"`. The annotation is internal metadata; the `question` field itself is the normal-looking question.
- The dedicated construction auditor checks that the question is self-contained, reads normally, has exactly one central false premise, and has a demonstrable source-grounded correction. Failed constructions are regenerated instead of being judged by the normal scientific-value prompt. Normal source-independence and leakage checks still run.
- Counterexample questions keep `questionType: "single"`, so classification, answer generation, thinking generation and final QA work unchanged. The normal batch scientific-value/deduplication pass is skipped for counterexamples because it would reject their intentional false premise.
- The q-a pipeline still performs its own question-premise audit. After an accepted answer, a separate counterexample-answer judge records `counterexampleEvaluation.detectedInAnswer` and the Stage 2 `question_premise_issues` signal. A failure to detect the false premise does not invalidate the answer; it is recorded for evaluation.
- Results are visible in the final QA records, the per-book overview and the two- or three-column Markdown overviews (internal counterexample annotation plus answer detection), the Web Questions/Answers artifacts, and statistics (`counterexampleQuestions`, `counterexampleAnswersEvaluated`, `counterexampleAnswersDetected`, `counterexampleDetectionRate`).
- Prompt IDs: `question-counterexample`, `question-counterexample-check` and `counterexample-answer-check`. They are editable through the prompt manager and the normal override mechanism; see [config/prompts/README.md](config/prompts/README.md).

## Runtime dependency DAG

The coordinator hub is the **control-flow** graph. The real prerequisites of task instances are recorded in each task's `deps` field in `tasks.json`. The Web Workflow Graph exposes those as a separate **runtime dependency DAG** without changing the scheduler:

- `GET /api/runs/:runId/dependency-graph` returns instance-level nodes, edges, filters, facet values and summary counters. Nodes include `id`, `type`, `status`, `attempts`, `deps`, `waitingOn`, `blockedBy`, `depth`, `context` and dependency counts.
- Edges are actual `dep -> task` relationships from `tasks.json`; unresolved dependency IDs become red "missing" nodes. `all_terminal` dependencies are colored as wait conditions.
- The instance view supports `spaceId`, `bookId`, `step`, `type` and `status` filters. When a filter is active, direct upstream dependencies outside the selection are included as dashed context nodes so the DAG does not lose its boundary.
- The type-level graph (`EDGE_SPECS` in `src/workflow/engine/workflow-graph.js`) remains the static logical contract. The mock end-to-end test aggregates runtime dependencies by task type and asserts every runtime pair is declared there, so the type view cannot silently drift.
- Clicking an instance shows its status, retry count, waiting-on/blocked-by sets, incoming/outgoing task IDs and task payload. The node layout uses dependency depth rather than only step number, so parallel question/answer branches stay readable.

Use the mode buttons at the top of **Workflow → Workflow Graph** to switch between **Type-level logical graph** and **Run instance DAG**.

## LangSmith Prompt Hub sync

The project can push its prompt registry to LangSmith Prompt Hub as public prompts by default. The current registry has 49 prompts: 39 locally editable and 10 read-only internal prompts.

- Configure `LANGSMITH_API_KEY` in `.env` (never commit it). If the key's default workspace is not your target workspace, also set `LANGSMITH_WORKSPACE_ID`. The Web server loads `.env` on startup; the CLI sync command loads it directly.
- Set the prompt name prefix with `LANGSMITH_PROMPT_PREFIX` (default `ecl-`). The current uploaded names are `ecl-answer-format`, `ecl-question-single`, and so on. Use an empty prefix to use the raw prompt IDs.
- Visibility is controlled by `LANGSMITH_PROMPT_PUBLIC` (default `true`). Set it to `false` to make subsequent syncs private. Changing this setting reuses existing prompt content and only updates LangSmith visibility.
- Batch upload: `npm run prompts:sync` pushes all prompts, or `npm run prompts:sync -- --only question-single` pushes one. Unchanged prompts are skipped using a local hash manifest; `--force` re-pushes.
- Automatic upload: with the Web Control Center running and `LANGSMITH_API_KEY` configured, saving, importing or resetting a locally editable prompt pushes it to LangSmith immediately. Failures do not block the local save; the UI reports the sync status.
- `LANGSMITH_PROMPT_SYNC` supports `auto` (default), `manual` (batch only) and `off`. A failed sync is reported but local prompts remain the source of truth. Changes made in LangSmith do not automatically flow back into the local runtime.
- Read-only prompts can be uploaded by the batch command but are not editable in the Web Prompt Manager. Local file or code changes should be followed by `npm run prompts:sync`.

The sync state is stored locally in `data/langsmith-prompts.local.json` (gitignored). Each push uses a `ChatPromptTemplate` with one human message and mustache `{{variable}}` placeholders, matching how the workflow submits prompts to models. The prompt description/readme records the local ID, step, role, variables and read-only status.

## 1. Standalone runtime

Normal operation of the CLI and Web Control Center does **not** require:

- `md-clean-factual`, `md-chunks-factual`, `chunks-q-factual`, `q-a-factual`, `qa-r`, `qa-stats` or `wiki-qa` directories;
- a parent workspace root;
- sibling `server/state.json` files;
- sibling CLIs, Web services or taxonomies.

Business code migrated from those projects lives under `src/core/`; taxonomy data is in `data/taxonomy/`. See:

- [Standalone dependency audit](docs/standalone-dependency-audit.md)
- [Migration sources](docs/migration-sources.md)
- [Third-party notices](THIRD_PARTY_NOTICES.md)

The old six-stage implementation remains available as an explicitly optional legacy path (`npm run legacy`). It still uses the old external-adapter model and is not part of the standalone runtime.

## 2. Requirements and installation

Requirements:

- Node.js >= 20 (validated with Node.js 24.21.0)
- a local model endpoint or an API key for a configured OpenAI-compatible model

```bash
cd earth-corpus-langraphy
npm install
```

## 3. Start the Web Control Center

```bash
npm start
# or
npm run web
```

The default binding is loopback only:

```text
Earth Corpus LangGraphy
Web Control Center

Local URL:
http://127.0.0.1:3000
```

Configuration:

```bash
npm run web -- --port 3000
npm start -- --port 3000 --host 127.0.0.1
ECL_WEB_PORT=3000 npm run web
ECL_WEB_HOST=127.0.0.1 npm run web
ECL_WEB_TOKEN=change-me npm run web   # required for non-loopback access
```

### Stopping / restarting safely (no `lsof`)

```bash
npm run stop        # finds the Node server with ps/pgrep, SIGTERM → SIGKILL, verifies port 3000 is free
npm run restart     # npm run stop && npm start
npm run stop -- --port 3000
```

Avoid `kill -9 $(lsof -ti :3000)` when an external volume is unhealthy: **`lsof` enumerates every process/open file and can block in uninterruptible kernel wait (`U`) on a hung mount**, so the command substitution never returns and `kill` never runs. This happened on 2026-12-29 with `/Volumes/Elements SE` (stuck exFAT/fskit volume with CMIP7 downloaders); port 3000 itself was free. Use `npm run stop` instead, and see [docs/troubleshooting-lsof-hang.md](docs/troubleshooting-lsof-hang.md) for the diagnosis, safe manual commands and external-volume recovery steps.

`npm start` with CLI flags (for example `npm start -- --help`, `npm start -- --list-models`, `npm start -- --mode full ...`) is forwarded to the CLI for compatibility with the previous entry point. Web-only flags (`--port`, `--host`, `--token`) also start the Web Control Center. Web startup is `npm start` with no arguments, `npm start -- --port ...`, or `npm run web`.

## 3b. Lean math verification (textbook-lean)

The sibling `textbook-lean` project formalizes textbook equations in Lean 4 + Mathlib. Its kernel-verified results feed this pipeline in two optional places:

```bash
# 1) Export the verified state (eqs, assumptions, semantic status, limitations, derivations) from textbook-lean
node scripts/export-textbook-lean.js
#    -> data/lean/gfd-textbook-lean-snapshot.json  (ch1–5 from workspace-prog + ch15–16 from workspace)

# 2) Optional PRE-generation calibration: inject kernel-verified equations + physical preconditions
#    into block question generation (cache separated as qa-lean-<snapshot-hash>)
node scripts/generate-chapter14-15-block-questions.js \
  --target-prefixes=15. --lean-refs=1

# 3) Mandatory POST-generation Lean math gate for math-related items
node scripts/lean-verify-block-questions.js \
  --target-prefixes=15. --gate-id=ch15-lean-gate-v1 \
  --concurrency=2 --annotate=1
#    -> lean-gate/<gate-id>/lean-verification.jsonl + summary + docs/lean-verification-ch15.md
```

Gate statuses: `pass` (verified equations used, expressions/preconditions/derivations correct), `pass_with_gaps` (verified math passes but some cited/used formulas are not yet Lean-verified), `fail` (wrong expression, missing material precondition, key conflict or overclaim → fix artifact/generator and rerun), `needs_lean_formalization` (math relies only on unverified textbook formulas), `error` (call failure; retried, never treated as pass). The gate requires a kernel-verified Lean component for math items; purely qualitative items may pass as non-mathematical. See [docs/lean-verification.md](docs/lean-verification.md) for the chapter-15 pilot.

**Chapter-15 pilot (full chapter, 305 items, isolated data copy `/Users/xsc/d/try/book-lean-pilot`; main v5 untouched) (2026-12-30: the repaired ch15 content, Lean gate and natural-language layer have been **merged into the main root** — main Local Stage Preview shows the Lean panels for c103–c108 directly; the pilot root is kept as provenance/backup) **:** generated with `--lean-refs=1`, quality-audited to 305/305 valid, then Lean-gated to **277 pass · 24 pass_with_gaps · 4 needs_lean_formalization · 0 fail · 0 error** (`gateOk=true`; 28 coverage-gap items rely on not-yet-formalized 15.20/21/24/25/31–33/49/51). After a second-round human review confirmed 5 real question defects (TVD sufficient-vs-sharpest ambiguity, ω>f domain, "u=0 everywhere" overstatement, f→0+ limit rejection, missing βF≠0) plus 8 sibling items, all were repaired deterministically and the audit/gate/eval loop re-run. Final pilot eval (re-sampled each run, ±3pp variance): **DS 145/183 = 79.2%** (38 wrong), **Qwen4 123/183 = 67.2%** (60 wrong), 0 errors; DS post-analysis re-judged all 38 wrongs as **model** (0 question, 0 both, 0 unclassified), with strict reasoning-to-answer mapping rules preventing auditor-projected mapping conflicts

**Textbook-error pipeline:** when a source-text error is detected (DS arbitration + verification), affected items are repaired against the corrected fact (objective correctness > source fidelity), the error is registered in `earth corpus graphy/textbook-errors.jsonl` with an exact source-span marker, and the web **Workflow → Textbook Errors** page lists every error with the wrong span highlighted for review; later answer/thinking generation automatically avoids registered errors via `known_source_errors`. Report: `docs/textbook-errors.md`.

**Web view — Local Stage Preview (no separate page):** open `http://127.0.0.1:3000/#/workflow/local-preview` and click **切换到 Lean 试点数据** (or set Output Root to `/Users/xsc/d/try/book-lean-pilot` and pick chunk `c104` = §15.2). In each block's 生成内容: under **本小节小逻辑链** a natural-language **LEAN 数学核验** panel shows the verified equations/assumptions and gaps; every question has a **展开 Lean 验证** button at its bottom-right (→ **收起 Lean 验证**) showing the Chinese natural-language verification, per-equation statements/preconditions and any not-yet-verified formulas — **no Lean source code**. The standalone Lean Verify page/nav entry was removed. Reviews join by content hash, so pilot reviews cannot leak onto different main-v5 text. Regenerate the natural-language layer with `node scripts/lean-natural-review.js --mode=all`; publish the pilot context to the main root (for the shortcut) with `npm run lean:publish`. See [docs/lean-verification.md](docs/lean-verification.md), §"Web view".

## 4. CLI usage

```bash
# CLI directly
npm run cli -- --help
npm run cli -- --list-models

# full run
npm run cli -- --mode full \
  --input "/data/Book A.md" \
  --output-root "/data/output" \
  --run-id run-001

# clean → chunk → titles only (a fresh stage run can start from step 1)
npm run cli -- --mode stage --run-id run-001 \
  --input "/data/Book A.md" --output-root "/data/output" --from-step 1 --to-step 3

# rebuild knowledge for one chunk, then one Single question for that chunk
npm run cli -- --mode task --run-id run-001 --input "/data/Book A.md" --output-root "/data/output" \
  --node knowledgeChunk --book-id "Book A" --chunk-id 1
npm run cli -- --mode task --run-id run-001 --input "/data/Book A.md" --output-root "/data/output" \
  --node questionChunk --book-id "Book A" --chunk-id 1 --config config/single-question-debug.json

# every accepted knowledge point: all Basic concept-slot plans + the general Single plan (no per-chunk cap)
npm run cli -- --mode task --run-id run-001 --input "/data/Book A.md" --output-root "/data/output" \
  --node questionChunk --book-id "Book A" --chunk-id 1 --config config/questions-all-knowledge.json

# resume or inspect
npm run cli -- --mode resume --run-id run-001 --output-root "/data/output"
npm run cli -- --mode inspect --run-id run-001 --output-root "/data/output"
```

The same commands can be called directly as `node src/cli.js ...`.

Modes:

| Mode | Meaning |
|---|---|
| `full` | Start a run, or continue an existing run by resetting failed/blocked tasks |
| `stage` | Run a step range, e.g. `--from-step 7 --to-step 9` or `--stage 4-5`; with `--input`, `--from-step 1` can bootstrap a fresh run. |
| `task` | Run a task type or selected task IDs (`--node`, `--task-id`). Use `--book-id` + `--chunk-id <order|chunkId>` for a chunk-debug run. |
| `resume` | Continue an existing run, resetting failed/blocked tasks |
| `inspect` | Read status and failures without acquiring the run lock |

## 5. Inputs, books and outputs

An input Markdown file's stem is the book ID:

```text
/data/input/Book A.md  ->  /data/output/Book A/
```

The directory `/data/output/Book A/` must exist unless `run.createMissingBookDirs` is enabled. For a folder input, this project discovers the raw book Markdown directly under each book directory (for example `/try/book/<Book>/<Book>.md`); old sibling outputs and `earth corpus graphy` folders are never treated as new input. Duplicate book stems are rejected.

Book output lives under the book's canonical local folder:

```text
<outputRoot>/<BookId>/earth corpus graphy/
  step 01-clean/<runId>/
  step 02-chunking/<runId>/
  step 03-titles/<runId>/
  step 04-knowledge-questions/<runId>/
  step 05-cross-chunks/<runId>/
  step 07-answer/<runId>/
  step 08-thinking/<runId>/
  step 09-thinking-validation/<runId>/
  step 10-final-statistics/<runId>/
  step 04-knowledge-questions/<runId>/math-targets.jsonl
  review.md
  previews/chunks/<safe-chunk-id>.html
  overview.md
  overview-cross-chunks.md
  statistics/statistics.json
  statistics/*.svg
```

Step 6 classification updates question records in the step 04 question artifacts; it does not create a separate step 06 directory.

Cross-book canonical records and shared project files use the same top-level layout:

```text
<outputRoot>/earth corpus graphy/
  cross-book/<runId>/...
  runs/<runId>/
    manifest.json
    run-state.json
    tasks.json
    events.jsonl
    control.json        (pause/stop request)
    run.lock
    cache/
    logs/
    tmp/
  overall-statistics.md / .json / .svg
```

The Web **Workflow / Local Stage Preview** page reads these per-book artifacts and the original book files from the local `try/book` workspace. The primary view is the embedded source-first, vertically stacked chunk review. Each **knowledge point and all source paragraphs it cites** form one card section; for narrative chunks each **narrative segment** is a section. The section starts with the original paragraphs together (including formula paragraphs cited by linked math targets), then its generated block is stacked below: narrative role, logic chain, and normal/counterexample QA / Thinking / Answer plus objective questions with answers and rationales once. **Only source text is visible by default**; generated content stays in a hidden panel per section. A pill toggle at each section's lower right reveals/hides that section's generated block (`展开生成内容` ⇄ `收起生成内容`), while the toolbar's `展开全部` / `收起全部` controls all sections and the separate `Chunk 叙事总览` panel opens the summary. Sections keep the 8-colour alternating highlights (yellow · green · blue · purple · orange · teal · brown · slate), with source and its generated cards sharing one colour; uncited source paragraphs stay neutral with a placeholder panel. **Chunk 内问题** and **跨 chunk 问题** tabs remain. The standalone output file is self-contained HTML/CSS/JS and keeps MathML, placeholders and counterexample internal details. The full ten-stage node cards are available under collapsed **全阶段节点卡片（调试视图）**. Chunk-scoped reruns replace the selected chunk's view after the node succeeds because preview reads the task result IDs, while unrelated chunks remain unchanged.

### Clean-stage non-prose resources (figures and tables)

At **Step 1 Markdown cleaning**, after the standard cleaner runs, the workflow separates exposition from non-prose resources:

- `<stem>-processed.md` is rewritten as **prose-only**: standalone figure captions, table captions and table bodies (Markdown pipe tables and HTML tables) are removed before chunking, so a caption/table between a sentence and its formula cannot split the logical paragraph inside the source stream.
- All removed content is preserved verbatim in a sibling JSONL sidecar `<stem>-resources.jsonl` under the cleaned directory. Each row records `resourceId`, `kind` (`figure` / `table`), label, normalized label, caption/captionRaw, table content, full retrieval `text`, nearest heading, source line range and order.
- `clean.json` records `resourcesPath`, `resourceCount`, `resourceStats` and `proseOnly: true`.
- Resources are **retrieved on demand**: `src/workflow/services/resource-store.js` exposes `resourcesReferencedByText` and `formatResourceContext`. Question generation scans a knowledge point's source prose for mentions such as `Figure 5-5` / `Table 1.1` and appends only those cited captions/table bodies to the generation context (not to the prose chunk itself). Non-referenced resources stay dormant in the sidecar.
- Knowledge and math-target source extraction also bridges every intervening paragraph between the first and last cited evidence paragraph, so intermediate equations/explanations stay in the contiguous source span even when only surrounding sentences were quoted.

## 6. Model configuration

Built-in models are in `config/models.json`. They use environment API keys, for example:

```bash
export DEEPSEEK_API_KEY=...
export OPENCODE_API_KEY=...
```

The Web **LLM Models** page can add/edit/delete/test models and set a default model. User models and keys are stored under `data/models.local.json` (not committed, owner-only permissions). API keys are write-only through the Web API and are never returned by GET responses, logs, manifests or run state.

Role assignments are in `config/model-assignments.json`, with local overrides in `data/model-assignments.local.json`. Every role can use a different model; `auto` falls back to the configured default model and then to the highest-scoring usable model.

Model list:

```bash
npm run cli -- --list-models
```

CLI role override:

```bash
npm run cli -- --mode full ... --model answerGeneration=deepseek-flash-answer
```

The default registry includes DeepSeek Flash, DeepSeek Flash with answer temperature, DeepSeek V4 Pro, and a local OpenCode-gateway DeepSeek V4.1 Flash entry. Add or replace models as needed.

### Reusing local sibling settings

`node scripts/import-local-profile.js` is a one-time importer for local machine settings. It reads the sibling project `server/state.json` files, copies only non-secret processing settings into ignored `data/settings.local.json`, and copies API keys into ignored local config (`.env` / `data/models.local.json`). At runtime this project reads only its own data files. The imported profile sets `input`/`outputRoot` to `/Users/xsc/d/try/book`, carries over md-clean options and chunk sizing, and keeps the local DeepSeek/OpenCode credentials available. `config/models.json` and `config/model-assignments.json` contain the local-usage model variants (knowledge extraction, question generation, judging, answers, thinking, cross groups) with their per-role temperatures and output limits.

`node scripts/import-local-graphy.js` copies the graphy project's static selector (`workflow.html`), two standalone route pages/PNGs (`workflow-within.*`, `workflow-cross.*`) and README into the Web public folder. Runtime serves only that copy; the selector tabs let users switch between chunk-local Basic/Single and cross-chunk workflows.

## 7. Web Control Center pages

### Structural section chunking (preview-first) and preview-only bucket

`chunk.splitMode` now supports two deterministic modes:

- `length` (default): the old chapter-aware `md-chunks-factual` min/max packing.
- `section`: one chunk per **unique numbered section** (`N.M`, plus appendix `A.x/B.x/C.x`), in source order; a chapter heading/intro joins its first section. No length packing and no automatic splitting of long sections. Sections shorter than `chunk.skipBelowChars` (default **1,000 characters**), **all exercise blocks** (Analytical Problems / Numerical Exercises / …), and front/back matter (cover/TOC/preface/references/symbols/index) are grouped into **exactly one preview-only chunk** appended at the end. That chunk has `processable:false`, `previewOnly:true`, `skipMembers[]` and `skipCounts`; every model-facing stage filters it out (title task dispatch, logic-first framework inventory/tasks, knowledge/question/logic/cross/pair stages guard and reject it). It exists only for human inspection.

`chunk.shortSectionFormulaMerge` (default **true**; settable in **Chunk Settings**) scans short sections (`<skipBelowChars`) for TeX formulas (`$...$`, `$$...$$`, `\(...\)`, `\[...\]`, environments/common commands). A formula-bearing short section is appended to the nearest preceding **processable** section of the same chapter/appendix (if none exists it is promoted to its own chunk); exercises stay in the preview-only bucket even when they contain formulas; non-formula short sections still go to the preview-only bucket. On the live GFD proposal this merged `3.6→3.5`, `12.3→12.2`, `12.5→12.2` and `20.4→20.3` (12.4 has no formula and remains preview-only), leaving 10 short sections in the bucket and updating 3.5 to 2,121 chars / 12.2 to 11,865 (+2) / 20.3 to 9,373.

`node scripts/plan-section-chunks.js --output-root=... --book="Introduction to Geophysical Fluid Dynamics" --run-id=section-chunks-review-v1 --skip-below=1000 --short-formula-merge=1` creates a **review-only run** (`run-state.status = "chunk_review"`, `previewOnlyRun:true`, zero tasks) in a separate workspace `<Book>/earth corpus graphy-section-review/` so old previews, canonical outputs and existing evaluation runs are not overwritten. It writes step 01/02/03 chunks, one HTML preview per chunk (156 files for the GFD proposal: 155 processable section chunks + 1 preview-only bucket) and manifests. The live proposal is `section-chunks-review-v1`: 155 processable sections (median 6,641 chars, mean 8,343, range 1,223–38,224; 17 long sections >16k kept whole and flagged) + one preview-only bucket of **59 pieces** (47 exercises, 10 non-formula short sections, front/back matter = **252,222** original chars); coverage 1,545,351 covered of 1,545,776 chars (remaining 425 are whitespace separators). Full details: [docs/section-chunk-review-gfd.md](docs/section-chunk-review-gfd.md). No LLM processing has been run on the proposal; review first, then switch `Chunk Settings → Chunking mode` to `Section-first structural chunks` for a new run after approval.

**Smart inner segmentation (`inner-segmenter.js`) — sub-subsection-boundary-priority medium windows (all 155 sections → 693 blocks; 15.4 = 9 blocks):** the previous 15.4 trial (2 atomic-pack blocks, then 9 medium blocks that let block 05 end with the 15.4.3 heading + opening p33) was rejected for crossing a sub-subsection boundary. Current rule: **a block never straddles an `N.M.K` sub-subsection heading**; only a sub-subsection whose total is shorter than `minBlockChars=900` may merge into the previous block (2 such merges in the book: 2.7.2→2.7.1, 20.3.2→20.3.1). Headed sections (10, incl. 15.4) use `subsubsection-aware-medium-window`: group at headings, then per group `buildWindows` (~1800 target, max 3600) + within-group smart repairs (look-back first sentence/paragraph back-shift, short figure-label move, trailing continuation, short-block merge). Sections without internal headings (145) use `smart-medium-window` with the same window/repair rules. Result: **693 blocks** (145 + 10 sections), per-section 1–19 blocks (median 4), block chars 587–5,048 (median 1,849, mean 1,864), 19 sections in 7–10 blocks; >3600 only 12.6's two single-paragraph blocks (p1=5,048, p31=4,139); <900 only 18.1's 613-char chapter-intro block and 12.6's 587-char tail that cannot merge back. **15.4 = 9 blocks, 947–2,476 chars**: 15.4.1→2 (p1–5 1,715; p6–11 2,197); 15.4.2→3 (p12–22 1,856 incl. whole p22 `This set of equations...`; p23–28 1,572 ending with p29 first sentence; p29–32 947 `Far offshore...` + (15.38), ending `...filling the entire basin.`); 15.4.3→3 (p33–43 1,949 **starting with the 15.4.3 heading**; p44–54 1,352 ending with labels; p55–63 2,453); 15.4.4→1 (p64–65 2,476). Block 05 **no longer includes 15.4.3**; block 06 starts at 15.4.3. `scripts/plan-inner-segments.js --all --focus=15.4` defaults to the medium config (`--interval=1800 --max-chars=3600 --min-block-chars=900`) and writes `innerSegmentationExperiment` with `trialScope:"all-sections"` and strategy `subsubsection-aware-medium-window`. Screenshots: `docs/chunk-review-gfd.png`, `docs/local-stage-logic-15-4.png`, `docs/local-stage-logic-15-4-expanded.png`.

**2027-01-01 follow-up — Chapter 4 block 02 contract repair & Lean gate hardening:** review found Base1/Base2 public stems missing mean-field-extraction / general product-rule / incompressibility conditions, block logic missing incompressibility, `supported_by_lean` conflating source support with Lean proof, and LLM-selected required-hypothesis coverage. This change patches block 02 public stems + assumptions + block logic (6 conditions, warnings=[]), adds a strict public-contract gate rule, deterministic expected-hypothesis reconciliation + verbatim `public_evidence` check, derivation evidence fields (`supported_by_source` / `kernel_verified_expression` / `kernel_verified_derivation` / `semantic_review_status`; blocked ⇒ no kernel derivation, `pass_with_gaps`), coverage warnings, prompt guardrails and tests (118/118). LLM re-generation/re-gate is pending (quota/request unavailable); old `ch4-lean-gate-v1` is historical. Report: [docs/ch4-block02-contract-repair-20270101.md](docs/ch4-block02-contract-repair-20270101.md); repaired snapshot: [docs/ch4-block02-repaired-data.json](docs/ch4-block02-repaired-data.json).

**2027-01-01 Lean role report:** standalone report [docs/ch3-4-lean-role-report.md](docs/ch3-4-lean-role-report.md) explains how Lean acts in generation (Ch4-only pre-generation calibration) and in the post-generation gate (all Ch3–4 490 items), with the first three DS wrong items (3.1–3.3, all Ch3) as cases: generated without Lean refs, all gate-pass (full coverage, 0 defects), DS wrongs are model-side errors.

**2027-01-01 preview fix:** the server-rendered Local Stage Preview (`chunk-preview.js` → `renderQuestionCard`) now shows an open “Notation / 符号说明” panel between stem and options for every question kind; previously only the Model Eval dashboard/API + client cards had it, so the “本块 / 仅题面” card view still looked unchanged. Local server restarted; refresh the page.

**2027-01-01 notation update — f_* rendering + variable legend for all Ch3–4:** normalized `f_*` to `$f_{*}$` (27 items; c23 base1 SC options now `$f_{*}\,w-f\,v$`, `$f\,u$`, `$-f_{*}u$`, `$f\,v-f_{*}\,w$`), and added a `notation` / `notationSymbols` / `notationAssumptions` variable-explanation panel to **all 490 Ch3–4 generated items** (438 with matched symbol definitions, 52 conceptual items via assumptions). Dashboard API/UI now returns and displays "Notation / 符号说明" (wrong card, inspector, matrix); evaluation prompt and rows carry notation. Re-evaluated the 14 affected objective items + 2 gate-fix TF items; final Ch3–4 DS **257/294=87.4%** (37 wrong), Qwen **244/294=83.0%** (50 wrong); full current DS 1105/1341=82.4%, Qwen 959/1341=71.5%; DS clean 37/37 & 236/236 model; Qwen 50/50 & 382/382 confirmed. Gate v2: **104 pass / 385 pass_with_gaps / 1 needs_lean_formalization / 0 fail / 0 error, gateOk=true**. DS-only report (37 items, with Notation + Assumptions): [docs/ch3-4-ds-wrong-answer-report.md](docs/ch3-4-ds-wrong-answer-report.md); analysis §11: [docs/ch3-4-wrong-answer-analysis.md](docs/ch3-4-wrong-answer-analysis.md).

**2027-01-01 follow-up — report-review fixes + structured MC check:** repaired the Base1 duplicated pull-out clause, rewrote 4.8 Smagorinsky to the mathematically correct S:S invariant statement (source prose conflict documented), disambiguated 4.15 Richardson (ratio = Ro·Ri; ask Ri), and specified the two-point one-sided baseline for 4.23. MC evaluation now requires per-option truth+reason with deterministic `answer == {truth=true}` validation (`reason_key_inconsistency` / `missing_option_truth`). After re-evaluating all 98 Ch3–4 MC + 5 changed non-MC items: Ch3–4 DS **258/294=87.8%** (36 wrong), Qwen **244/294=83.0%** (50 wrong); DS MC 98/98 complete & consistent, Qwen 96/98 complete with 1 reason_key_inconsistency + 2 missing. Full current 1341: DS 1106/1341=82.5%, Qwen 959/1341=71.5%. DS-only report updated to 36 DS wrongs with per-kind denominators and post-hoc reason labeling: [docs/ch3-4-ds-wrong-answer-report.md](docs/ch3-4-ds-wrong-answer-report.md); analysis: [docs/ch3-4-wrong-answer-analysis.md](docs/ch3-4-wrong-answer-analysis.md).

**2027-01-01 late — Ch3–4 gate repair loop, regression and DS-only wrong report:** after the v1 gate found 36 fails, gate prompt v2 clarified formalization caveats and trap handling, then 21 public-contract/trap items were repaired in two rounds. Final **`ch3-4-lean-gate-v2` = 102 pass / 387 pass_with_gaps / 1 needs_lean_formalization / 0 fail / 0 error; gateOk=true** (1 leapfrog item remains a coverage gap). Changed objective items were re-evaluated (4+8 items) and results propagated to Ch1-3, Ch4, Ch3-4 and full current evals: Ch3–4 DS 242/294=82.3% (52 wrong), Qwen 219/294=74.5% (75 wrong); full current 1341 objective: DS 1090/1341=81.3%, Qwen 934/1341=69.6%. DS clean audit 52/52 & 251/251 model faults; Qwen 75/75 & 407/407 confirmed. Single-model DS wrong report (original question + DS choice + DS reason): [docs/ch3-4-ds-wrong-answer-report.md](docs/ch3-4-ds-wrong-answer-report.md); gate v2 report: [docs/lean-verification-ch3-4.md](docs/lean-verification-ch3-4.md); consolidated report updated: [docs/ch3-4-wrong-answer-analysis.md](docs/ch3-4-wrong-answer-analysis.md).

**2027-01-01 evening — Ch3–4 full new-gate rerun, Model Eval and dedicated wrong-answer report:** `ch3-4-lean-gate-v1` covers all 490 Ch3–4 items (reused block02 v4 cache): 105 pass / 349 pass_with_gaps / 36 fail / 0 error, gateOk=false (36 failures mainly missing premises — recorded for the next repair loop). Ch4 was evaluated (180 objective) and merged with the existing Ch3 results → `section-ch3-4-block-qa-eval-v1`: DS 242/294=82.3%, Qwen 219/294=74.5%; DS clean gate after two adjudications (c32 MC arbitration correction; c36 TF overstrong "only" repair) is clean (52/52 model faults); Qwen 75/75 wrong confirmed as LLM errors. It was then merged into the current scope → `section-ch1-4-13-16-block-qa-final-v1` (1341 objective): DS 1090/1341=81.3%, Qwen 934/1341=69.6%; Model Eval dashboard verified at 1341 questions. Dedicated report: [docs/ch3-4-wrong-answer-analysis.md](docs/ch3-4-wrong-answer-analysis.md); gate report: [docs/lean-verification-ch3-4.md](docs/lean-verification-ch3-4.md).

**2027-01-01 OpenCode Go key switch & new gate:** both keys registered in OpenCode CLI auth + gitignored `data/opencode-keys.local.json`; `go-2` (correct lowercase `r`; fingerprint `7317a7156acb`) is active/default, model remains `deepseek-v4.1-flash`; `go-1` inactive (weekly 429). New gate rerun `ch4-block02-regate-v4` is **10/10 `pass_with_gaps`, 0 error, 0 fail**, `gateOk=true`; required-hypothesis coverage 98/98, 0 missing, 0 invalid evidence; 10 semantic gaps remain (4.3/4.4 semantic review blocked). The earlier `regate-v3` 401 result was a key-case typo (uppercase `R` vs corrected lowercase `r`). See [docs/opencode-key-switching.md](docs/opencode-key-switching.md) and [docs/lean-verification-ch4-block02-regate-v4.md](docs/lean-verification-ch4-block02-regate-v4.md).

**Latest — Chapter 4 Lean-aware block QA pilot (2026-12-31 / 2027-01-01):** First end-to-end block-line generation for Ch4 with `textbook-lean`'s new hypothesis→proof Ch4 results (commit `1aa06e1`; **76/76 kernel-verified**, 60 numbered + 16 unnumbered; **113 implicit/introduced necessary assumptions** + 145 semantic-review additional-assumption strings; 56 latest model reviews 17 blocked / 32 changes_requested / 7 passed). The integration adds Lean **required** vs **source-unclear** hypotheses to `lean-knowledge`, injects them into **block-logic** as well as block-QA prompts, stores deterministic `leanRequirements` on all **33/33** block rows (373 required / 284 source-unclear; **76/76** Ch4 nodes referenced), and makes the Lean gate check public stems for them. Generated **8 sections / 33 blocks / 60 base QAs / 300 items** (`4.1` 35, `4.2` 25, `4.3` 30, `4.4` 20, `4.5` 20, `4.6` 90, `4.7` 25, `4.8` 55). `ch4-lean-gate-v1`: **282 pass · 17 pass_with_gaps · 1 needs_lean_formalization · 0 fail · 0 error**; `gateOk=true` with coverage gaps only (all 17 gaps are source-only **4.21a/b**, not in Lean; the 1 need is the 4.6 leapfrog start-up formula). Gate checks: 939 required-hypothesis checks / 248 items, 711 stated, **0 material missing**, 228 minor. First pass flagged 3 fail + 1 error; repaired 5 items (`c37::qb5::base2`, `qb5::base2::mc`, `qb6::base1::{trap,sc,mc}` — sign of `a` under `ε=ũ−u`, reciprocal-ratio orientation of (4.54), pseudo-trap, SC/MC key A) and retried → 0 fail/error. 4.8 quality audit: 49/55 completed, **49/49 valid**, 6 HTTP-429 audit errors, 0 real invalid. Full report: [docs/chapter4-lean-aware-block-qa-round.md](docs/chapter4-lean-aware-block-qa-round.md); gate: [docs/lean-verification-ch4.md](docs/lean-verification-ch4.md); summary: [docs/ch4-lean-pilot-summary.json](docs/ch4-lean-pilot-summary.json). Boundary context overlap optimization (2027-01-01): `inner-segmenter` now lets a display-math-starting block repeat the previous block’s short trailing lead-in (default ≤240 chars; same text exists in both blocks; `coreText` keeps the disjoint core). 4.1 block 04 preview is now **p16–18 / 1786 chars** starting with “Similar averages … yield”, while block 03 keeps p16; 4.3 block 2 also gets overlap p9. Existing generated block4 logic/QA remain from the pre-overlap 1681 text (LLM quota exhausted, not regenerated); generator caches are tagged for overlap blocks. See [docs/chapter4-block02-pipeline-report.md](docs/chapter4-block02-pipeline-report.md) §I.3.4. Deep dives: [docs/ch4-block02-pipeline-report.md](docs/ch4-block02-pipeline-report.md)（4.1 block 02 全链路 + block 04 纯公式块分析；含 prompt 原文） · [docs/ch4-block02-pipeline-data.json](docs/ch4-block02-pipeline-data.json). Snapshot note: generation used a pinned 23:45:53Z snapshot (`sha256 296de181…`) captured before a concurrent `textbook-lean run --stop-after compile` reset the live DB; re-export after semantic re-audit before the next round.

**Latest — Chapter 3 Lean 对照与严谨性审计 (2026-12-31 midday):** Read-only audit of `textbook-lean`'s current Ch3 workspace (commit `6905b0b`; **48/48 kernel-verified** = 38 numbered + 10 unnumbered; only 7 nodes/8 assumptions; only 3.19 has a non-self premise (3.1); extra non-definitional helpers only 3.1×2 + 3.19×1; semantic snapshot 25 `changes_requested` / 13 `reviewed` / 10 unnumbered `not_started`) vs current Ch3 block line (8 sections / 22 blocks / 38 base QAs / 190 items; 43 section steps + 81 small-chain steps). **No formula/sign/key-level conflict found.** Five rigor gaps in the current Ch3 text: (1) the 3.14 potential-temperature chain needs the ideal-gas premise `p=ρRT` (3.7) plus positivity/nonzero conditions; (2) 3.5 closure mixes dry-air (3.7) and moist-air (3.8) EOS while carrying `q`; (3) 3.7 presents the Boussinesq reduction as an exact consequence of `|ρ′|≪ρ0` without explicit ε/approximation (Lean has only `perturbation_div_bound_3_1`, and `div_u=0` is an explicit assumption); (4) nonzero/positivity conditions for divisions are missing (`Δx_i>0`, `Δt_n>0`, `Cv>0`, `R,T>0`, q/mass domain); (5) “averaging retains only scales >Δx” in 3.9 is an overstatement. Critical boundary: only the 3.1 helpers are non-definitional; 47/48 nodes are self-premise; no Lean theorem derives 3.21 from 3.2, 3.14 from 3.10–3.13, 3.30 from 3.28, or 3.33–3.38 from integrals; 3.29 is just `intdiv=intflux`, not the divergence theorem. Do **not** import `boussinesq_consequence_3_19` (`Dρ′/Dt=0`) as a premise alongside 3.26 (`Dρ′/Dt=κ∇²ρ′`). Report: [docs/ch3-lean-rigor-audit.md](docs/ch3-lean-rigor-audit.md) + [docs/ch3-lean-crosswalk.json](docs/ch3-lean-crosswalk.json); no Ch3 data changed in this round (patch list in §7).

**Latest — Chapters 1–3 re-generated on the block line + merged Model Eval + DS→Qwen wrong-answer flow (2026-12-30 evening):** (1) The Ch1–3 "one base per section" observation was **old production line**, not a browsing bug: before this change Ch1/2/3 were `legacy-section-v1` / `section_logic_questions_only` with 12/9/8 base QAs for 12/9/8 sections. The new block round (`--target-prefixes=1.,2.,3.`) generated **170 base QAs / 850 items over 29 sections and 89 inner blocks** (Ch1 73 bases/365 items, Ch2 59/295, Ch3 38/190; old Ch3 was 8 bases/40 items), with **62/89 blocks having multiple base QAs** and Ch3.1 alone 2 bases vs 1 before; block round total is now 220 blocks / 387 bases / 1,935 items. (2) **510 new objective items** (170×3 TF/SC/MC) were evaluated for DS + Qwen4: DS **441/510 = 86.5%**, Qwen **375/510 = 73.5%**, 0 errors after re-running 16 DS 429 errors. Merged into the current dashboard eval **`section-ch1-3-13-16-block-qa-final-v1`**: **1,161 objective questions × 2 models — DS 947/1161 = 81.6%, Qwen 798/1161 = 68.7%, 0 errors** (TF 387 / SC 387 / MC 387). Details: `docs/ch1-3-block-qa-round.md`. (3) **Wrong-answer analysis order changed to DS first → Qwen confirmation**: DS 214 wrong → all `model` (question 0, both 0, stale 0, unclassified 0; 14 arbitrated model conflicts). Only after DS clean gate passes did the Qwen stage run; **363/363 Qwen wrong answers confirmed LLM errors** (152 reused from DS clean audit + 211 independently reviewed by DeepSeek, not Qwen itself; 0 unresolved) — `docs/wrong-answer-analysis-flow.md`, `docs/qwen-wrong-answer-review.md`. Fixed DS conflict false-positive bug (wrong model answer differing from arbitration correct answer is not a conflict), DS-flagged Ch1–3 defects (c16 TF key True→False rescored; c5 MC numeric-sign arbitration error adjudicated as model; key A,B,D correct), `--max-base=1` fallback for short blocks, evidence/question-form validators, and `merge-evals.js` model check. Tests: 110/110.

**Latest — Chapter 15–16 iteration converged, Qwen4 added, answer-only Reason stage (2026-12-29 09:50 CET):** Regenerated chapters 15 & 16 under **block-qa-v2** (64 blocks → **109 base QAs**, 2–3 per block where needed; each base anchors 4 derived items; all small-chain steps collectively covered) → **545 items** (109 base/trap/TF/SC/MC each; all 109 traps statement-form). Multi-choice policy now allows **2 or 3 correct options** (all-and-only true set; exact-set grading). DS-only iteration: iter1 244/327 (83 wrong: model 65/question 2/both 16) → MC key/rationale & TF repairs → iter2 (model 81/both 1) → iter3 (model 81, zero question) → full **quality audit of all 545 items**: 13 defects found, repaired, re-audit **545/545 valid** → iter4 (DS model 88) → final-v1 DS+Qwen4 → last ambiguity fix on `c108::qb5::base2::mc` → **`section-ch15-16-block-qa-final-v4` (2026-12-29): 4 items regenerated through the fixed pipeline; 545/545 valid; DS 239/327 = 73.1%, Qwen4 213/327 = 65.1%; DS post-analysis model 88 · question 0 — loop converged, zero question-set faults.**
→ **Chapters 13–14 joined the pipeline (2026-12-29 afternoon): 67 blocks → 108 base QAs → 540 items (block-qa-v2), generated with the fixed prompts; 108 items repaired over 3 strict-audit rounds + 2 DS-analysis-driven repairs (incl. a new base-QA repair branch); final audit **1085/1085 valid** (545 ch15–16 + 540 ch13–14).**
→ **`section-ch13-16-block-qa-final-v5` (dashboard current, 2026-12-29): 651 objective items × DS + Qwen4, 0 errors, 0 partial; **DS 506/651 = 77.7%, Qwen4 424/651 = 65.1%**; decision-process Reason for all 372 wrong answers; DS post-analysis **v2.3** (full re-judgment after fixing reviewer defects): **model 145 · question 0 · both 0 · unclassified 0**, with **37 rows flagged `needs_manual_review`** (36 recorded cross-stage conflicts + 1 arbiter overrule) — no longer flattened to model-only. Audit-incomplete rows are retried, never treated as valid. Repairs: `c102::qb5::base2::tf`, `c92::qb3::base1::mc`, `c111::qb3::base1::sc`, `c112::qb3::base2::sc`, `c108::qb7::base1::mc` via pipeline; DS 506 (was 504), wrong 145 (was 147).**
→ **DS analysis v2.3 (2026-12-29 evening):** critic/arbitration **call failure → `audit_incomplete` (never pass)**; cross-stage conflicts recorded in `audit_conflicts`, `needs_manual_review` set; answer audit now enumerates **per-option truth + auditor_true_options + reasoning_conclusion/reasoning_consistent**; stem-precondition, branch/notation, option-equivalence and source-overgeneralization rules added to audit/critic/rework prompts. The two defects raised in review were confirmed and repaired through the pipeline: Patankar time-step (`c102::qb5::base2::tf`, missing P′/D′ sign assumptions) and wave ± frequency (`c92::qb3::base1::mc`, ω>0 vs ±N cosθ → θ∈[0,π/2] added).** Full ladder in `ch15-16-iteration-ledger.json`; audit report [docs/chapter15-16-question-quality-audit.md](docs/chapter15-16-question-quality-audit.md); details [docs/verification.md](docs/verification.md) §54. **Graphy v2 (same day):** the old 1600×1720 dense six-stage page was replaced by a 1740×966 single-row publication figure (2 bullets/node, data-driven metrics) with vector PDF + 2× PNG; selector and app header updated; screenshots refreshed; `node scripts/render-pipeline-figure.js` regenerates everything. See `docs/verification.md` §55.

**Latest follow-up — external question-defect review + formal DS post-analysis v2 + multi-base QA flow (2026-12-28 evening):** The five-item external review was audited against exact block source and is **substantially correct**: `c106::qb6::mc` was a real defect in the *evaluated snapshot* (old D true, key A,C incomplete → both) and the report/eval rows are **stale** (current D was later rewritten to the false long-event claim but DS/Qwen4/Qwen3.5 rows were never re-evaluated); current defects confirmed for `c99::qb9::mc` (c₁ retained in stem but dropped in options; both), `c107::qb1::tf` (heuristic finite-difference criterion called exact equivalence; question), `c107::qb6::mc` (D copies eq. 15.69 and is true; key A,C incomplete; both), `c108::qb4::tf` (CFL 0≤C≤1 includes C=1 where coefficient is 0; “always negative” false; question); a sixth (`c104::qb1::tf`) was flagged by the blind audit for asserting a result outside its block. **DS post-analysis is now a formal feature**: `src/workflow/services/ds-error-analysis.js` + `scripts/analyze-ds-errors.js` + `GET/POST /api/eval/ds-analysis` + Model Eval panel; pipeline = snapshot staleness check → blind question/key audit → adversarial critic → independent DS answer audit → arbitration → deterministic verdict. On the current 31 DS non-correct answers: **model 25 · question 3 · both 3 · unclassified 0**, 6 question-side IDs, 1 stale (`c106::qb6::mc`); the old 31-model v1 attribution is superseded. Evidence: [docs/chapter14-15-question-defect-audit-2026-12-28.md](docs/chapter14-15-question-defect-audit-2026-12-28.md), [docs/chapter14-15-ds-error-analysis.md](docs/chapter14-15-ds-error-analysis.md). **Base QA is no longer fixed 1/block:** `block-qa-set.md` now returns `base_qas` (N ≥ 1, N ≤ small-chain steps; union of `chain_step_ids` must cover every small-chain step; each base anchors 4 derived items → 5N rows/block); validator/generator (block-qa-v2; single-base IDs preserved, multi-base `::baseK::` IDs) updated; 14.4 pilot = 2 blocks → 3+2 bases = 25 questions, then baseline restored. P1 fixes: retry feedback in payload; QA cache version bump / block-logic cache retained; explicit data regimes (`legacy-section-v1`, `block-qa-v1`, block-qa-v2); blind question audit. Default generation scope now chapters 15–16. **Still to run:** chapter 15/16 generation→DS-only eval→post-analysis→repair iteration, Qwen4 supplement, graphy visual redesign.

**Latest follow-up — T/F answer-only, trap statement-only flow, MC exact-only (2026-12-28):** (1) The T/F prompt now asks the model to **choose only True or False, with no explanation**; all **218 existing T/F stems** were adjusted to `Determine whether the following statement is true or false: …` (removing “and explain why / and justify your judgment”), and the **75 block-round T/F items were re-evaluated for all four models** (`section-ch14-15-block-qa-tf-reeval-v1`). (2) Trap generation now **always uses statement form** (`block-qa-set.md` + generator; the old question-form rebalance script/prompt were removed); per instruction existing traps were **not regenerated**, so the current dataset still holds the earlier 38 statement / 37 question traps while future runs are statement-only. (3) Multi-choice grading is now **exact-set only:** missing or extra selections are both **wrong**, with **no partial credit** (`evaluate-block-round.js` changed; 58 former partial rows — Qwen4 1, Qwen3.5 57 — were rescored wrong). New full-set results (225 objective items each, 0 partial): **DeepSeek V4.1 Flash 194/225 = 86.2%** · **Qwen4 170/225 = 75.6%** · **Qwen3.5-9B 94/225 = 41.8%** · **Hy4.1 Flash 210/225, 10 errors, 97.7% of 215 scored**. DS re-attribution after T/F re-eval: **31 non-correct → model 31, question 0, both 0** (12 TF / 11 SC / 8 MC); refreshed report: [docs/chapter14-15-ds-error-analysis.md](docs/chapter14-15-ds-error-analysis.md). Default board now has **163** wrong-answer cards (was 154). Details: [docs/chapter14-15-block-qa-round.md](docs/chapter14-15-block-qa-round.md) §10. **Base-question count control:** block round uses `BASE_QA_PER_BLOCK = 1` per inner block (75 base QA = 75 blocks, so base QA per section = its block count: 14.1→4, 14.2→7, 14.3→19, …); the 143 legacy sections are old `section_logic_questions_only` data with exactly one QA + one counterexample + one TF + one SC + one MC per section (143 base QA); current `generate-section-logic-questions.js` v2 passes `question_counts {min_per_kind:1,target_total:8,max_total:12}` to `section-question-family` if those sections are regenerated, so legacy “1 per section” is historical data, not the block-round control.

**Latest — Model Eval scope + free roster + multi-model intersection (2026-12-28; current objective set = 225):** The block round generated **375 questions** (75 base QA + 75 trap QA + 75 TF + 75 SC + 75 MC) across 12 sections / 75 inner blocks; **225** of them (judgement/choice only) are the Model Eval set. Model Eval previously merged **300** questions = 225 current + 39 old `segments-c47-c48-v1` questions + 36 old Chapter 15 base objective questions, and Qwen3.5 showed 264 = 225 + 39. The eval run now declares `evaluationScope: "current-question-set"` with its 225 `questionIds`; `getEvaluationDashboard` now shows only that run, only its 225 current questions and only models still in the configured registry. Old question types for the same chunks (old Ch15 objective; old segment forms) and results for removed free models are kept on disk as history but are no longer counted/displayed. After cleanup the Display columns are **DeepSeek Flash 0 · DeepSeek V4.1 Flash 1214 225 · Qwen4 225 · Qwen3.5-9B 225 · Hy4.1 Flash 225 · Beam Contributor 0 · Iceman Contributor Free 0** (the four full-result models are auto-selected; default common set 225, wrong-answer cards 163 after the later T/F/MC re-eval (154 before it), 0 CJK). **Follow-up: Hy4.1 Flash was restored** to the registry as a normal model (`hy4-flash`, OpenCode CLI, 220B) and fully evaluated on all 225 items via supplement `section-ch14-15-block-qa-hyf-v1`: **216 correct / 5 wrong / 4 free-usage-limit errors = 97.7% of 221 scored**; `scripts/merge-hy4-eval.js` merged it and replaced the old 12-item sample. Per the user's 2026-12-28 model instruction, **only two free models remain**: **Beam Contributor** (501B/23B, Go-only, unlimited limited-time, trains on data) and **Iceman Contributor Free** (Go-only, size undisclosed, limited-time); all nine Zen `free-*` CLI models stay removed. Connectivity was checked: both free contributors currently return **HTTP 403 “Model access is disabled … in this workspace”** (see `docs/model-eval-scope-and-free-roster.md` §4/§7); per “能联通则测试” they have 0 results and no new evaluation ran. **Multi-model rule:** when several models are checked, only questions tested by **every** selected model are counted/displayed (intersection, not union). Fresh view defaults to data-backed models; unchecking Qwen4/Qwen3.5 leaves DSF with 225 common questions / 33 wrong cards; adding Beam gives common 0 and an empty board; a zero-result model is never a union fallback. Saved views bump to v4 and migrate old columns to data-backed defaults. Files: `src/workflow/services/evaluation.js`, `src/web/public/app.js`, `config/models.json`, `scripts/test-models.js`, `scripts/evaluate-block-round.js`, tests; full detail [docs/model-eval-scope-and-free-roster.md](docs/model-eval-scope-and-free-roster.md).

**Latest — T/F · SC · MC defect lessons → base QA / trap QA transfer audit (2026-12-30 evening):** audit in `docs/base-trap-objective-lessons-audit.md` traces the objective-round lessons (literal-stem audit, setup/preconditions, universal/necessary/approx, notation/branch, option/key/rationale consistency, trap validity, source+blind+adversarial critic, repair/stale sync) into base QA/trap QA. **Verdict: partially borrowed, with real gaps** — 20 base/trap items needed math-audit fixes (11 base + 9 trap), 1 pseudo-trap (`c112::qb3::base2::trap`), 39 traps carried 54 source-scaffolding phrases in answer/thinking, and the old single-pass open audit (0 invalid) did not see answer/thinking or run an adversarial critic. Fixes: `block-qa-set.md` + `open-question-audit.md` rewritten with cross-type rules and mandatory base/trap pre-output truth/derivation audits; **new `open-question-critic.md`**; stronger `item-quality-repair.md`, `ch15-qa-answer-thinking.md`, `ch15-qa-artifact-review.md`; generator now rejects pseudo-traps/source-scaffolding in answers and includes the QA prompt hash in cache identity; `audit-question-quality.js` audits full `answer`/`thinking` + `related_base` with deterministic pseudo-trap/leakage checks then audit+critic; `repair-quality-defects.js` syncs repaired trap rows into `step07/08` + aggregate. Legacy cleanup: 39 traps / 54 source-scaffolding fields cleaned; smoke audit catches c112 deterministically, passes corrected c105/c111/c114/c106 items. Details/verification: `docs/base-trap-objective-lessons-audit.md`, `docs/verification.md` §76.

**Latest — math audit of the 86 both-wrong base/trap answers (2026-12-30 evening):** a reviewer's 10 claimed hard-error groups were re-derived against the source blocks and upstream keys, and adjudicated in `docs/ch15-16-math-audit-verdicts.md`. **No group was pure fabrication, but 1–2, 53–54, 77–78 and 81–82 were overstated/misattributed; 41–42 is only item 41; 3, 9–10, 11–14 (proof gap), 41, 63–64 and 83–84 are real.** For example: `(UL/L)(Q/L)=UQ/L` fixes the QG time-scale balance (the prior `(U/L)(Q/L)` was dimensionally wrong); `ΔPE, ΔKE` need `ρ0`; `a_{i-1/2}=C[1-(1-C)/2(Φ_- - Φ_+/r)]` fixes the gradient-ratio algebra; `∑ψJ` and `∑qJ` have different conservation families (`2α+β=1` vs `α+2β=1`; both give the Arakawa 1/3 only with α=β); `qJ` constraint is `α+2β=1` (not α=β); `u_g`/`v_g` pressure-gradient components were fixed; `u=0` holds on `h>0`, with the front point needing continuity. **20 generated items** (Q/A/T and reference answers) were corrected in aggregate + canonical + previews, with upstream source/reference defects listed separately (including (15.20)–(15.21) missing ρ0, source c114 ψJ/qJ conflation, wrong upstream refs 63/64/83, and the c112 false "trap"). Corrected aggregate: `docs/ch15-16-both-wrong-base-trap-answer-thinking.md/.jsonl`; renderer: `scripts/render-ch15-16-both-wrong-report.js`; verification §75.

**Latest — Ch. 15–16 both-wrong-targeted base/trap Answer + Thinking (2026-12-30):** corrected approach — do **not** generate for all questions. (1) Provenance check: **all Ch.15 questions (305) and Ch.16 questions (240) are from the new block-based production line** (`generationType=chapter14-15-block-qa-round`, `questionSetVersion=block-qa-v2`, 100% have `blockIndex` + `baseQuestionId`; all 183/144 v5-evaluated objective items resolve). (2) Intersect `section-ch13-16-block-qa-final-v5` wrong answers from **deepseek-v4.1-flash and qwen4**: **54** both-wrong objective questions in Ch.15–16 (Ch.15 28, Ch.16 26; TF 19 / SC 10 / MC 25) map to **43** unique base/trap pairs (Ch.15 22, Ch.16 21) → **86** QA items. `scripts/select-both-wrong-ch15-16.js` produces `docs/ch15-16-both-wrong-selection.json`; `scripts/generate-ch15-qa-artifacts.js --selection-file=...` generates only those base QA + trap QA (43+43, all accepted, independent referee), writes canonical artifacts/preview rows for just those items, and emits the extra aggregate: `docs/ch15-16-both-wrong-base-trap-answer-thinking.md` + `.jsonl` (each row: question, thinking, answer, both-wrong objective triggers, scores/verdicts). One upstream defect flagged: `c112::qb3::base2::trap` has **no false premise** (`falsePremise: "None: ..."`, reference answer says the statement is correct); it is handled as `trapDefect: statement_is_correct` (answer affirms the statement correctly) instead of forcing a rejection. The earlier c103 experiment artifacts remain, but bulk c104–c108 generation was stopped and c104–c106 reverted; only the 86 targeted items were added.

**Latest — Chapter 15 base/trap Answer + Thinking experiment (2026-12-30; first chunk c103, 5 base QA + 5 trap QA):** `scripts/generate-ch15-qa-artifacts.js --chunks=c103 --concurrency=2` writes reference **Answer + Thinking** for both base QA and trap QA, updating `step 07-answer/section-chunks-review-v1/answers.jsonl`, `step 08-thinking/section-chunks-review-v1/thinking.jsonl` and the question rows' `answer` / `thinking` / `answerStatus` / `thinkingStatus` (subject to a deterministic sign/leakage/LaTeX check and an independent LLM referee `ch15-qa-artifact-review`). Prompts: `ch15-qa-answer-thinking` + `ch15-qa-artifact-review`. The Local Stage Preview now shows a per-question **展开 Answer 与 Thinking** toggle for generated base/trap artifacts. First-chunk review report: `docs/ch15-c103-qa-answers-thinking.md`; details: `docs/verification.md` §73.

**Latest — Chapter 14–15 block-based QA round with base-QA-driven forms (2026-12-27/28; 155 chains / 1,090 questions / 75 block logic rows):** `scripts/generate-chapter14-15-block-questions.js` regenerated all **12 processable Chapter 14–15 sections** (14.1–14.6, 15.1–15.4, 15.6, 15.7; 15.5 has no chunk) into **75 inner blocks**. For each block the pipeline first assigns its responsible part of the section chain and generates a block-level **small logic chain** (2–4 steps); every section-chain step is covered (100%, 12/12, 9/9, 8/8, 10/10 …; three lexical fallbacks). Then **1 base QA per block** (question form; covers the block's causal small-chain steps and result step) anchors the family, and **each base QA derives exactly one trap QA + one true/false + one single-choice + one multiple-choice** for the same knowledge point. Result: **375 block questions = 75 base QA + 75 trap QA + 75 TF + 75 SC + 75 MC**, replacing the old Ch14/15 rows; total run questions **1,090** = 143 legacy sections × 5 (715) + 375. All 12 chains were source-audited; 15.6 was flagged and rebuilt, and the audit-driven metadata fixes for 15.3 (energy dimensions), 15.6 (α dimensions), 15.1/15.2/15.4 (Boussinesq/f-plane/initial-state/domain assumptions) are in `scripts/patch-ch14-15-chain-metadata.js`. Prompt `block-qa-set.md` requires public assumptions (Boussinesq/constant ρ₀, hemisphere/sign of f, exact sqrt(g′H) formulas, x≤d/h>0 domain, step initial state), question form, trap rules and exactly-one-per-base derivation; validators enforce question form, chain coverage, option counts, trap rules, evidence and the Boussinesq/hemisphere/sqrt clauses (with deterministic repair of missing Boussinesq/f-sign clauses for 15.1–15.3); domain/initial-state triggers remain prompt-level. Trap forms were rebalanced after generation to 38 statement / 37 question (historical; the 2026-12-28 follow-up makes the generation flow statement-only and does not regenerate existing traps). `docs/chapter15-prior-wrong-answer-audit.md` re-audits the old 52 wrongs: `question` 1, `both` 2, `model` 49 (the “missing sqrt” claim was an export artifact; current TeX has sqrt). New display: **one section chain at the very top of the chunk**, then per-block “负责的整节链部分” + “本小节小逻辑链”; block-scoped questions appear only in their block. **Eval:** Chapters 14–15 judgement/choice default (`trueFalse/singleChoice/multiChoice`, 225 items) with DeepSeek V4.1 Flash, local Qwen4 and LM Studio Qwen3.5-9B on all 225 (closed-book, deterministic objective keys); Hy4.1 Flash + other then-configured free CLI models on a stratified 12-item objective sample (one item per section, 4 TF/4 SC/4 MC) due to CLI latency (superseded 2026-12-28: free roster pruned; see cleanup paragraph above). A **DeepSeek wrong-answer attribution report** is produced as a default part of the eval (`docs/chapter14-15-ds-error-analysis.md`; artifacts under `earth corpus graphy/evaluations/section-ch14-15-block-qa-eval-v1/`). Full details: [docs/chapter14-15-block-qa-round.md](docs/chapter14-15-block-qa-round.md); prior audit: [docs/chapter15-prior-wrong-answer-audit.md](docs/chapter15-prior-wrong-answer-audit.md); graphy: [docs/workflow-graph-block-english.png](docs/workflow-graph-block-english.png).

**Previous — Chapter 15 objective round (2026-12-27; 155 chains / 817 questions; superseded by the block round above):** `scripts/generate-chapter15-objective-questions.js` + `scripts/evaluate-chapter15-objective.js` replaced all six processable Chapter 15 sections (15.1, 15.2, 15.3, 15.4, 15.6, 15.7) with **6 base objective questions + 6 one-to-one paired trap questions per section** (2 trueFalse / 2 singleChoice / 2 multiChoice base; multiChoice = 4 options, exactly 2 correct; half traps statement-form, half question-form; each trap carries exactly one explicitly stated false premise and no “If not / whether” hint). Base questions pass source audit + blind review; traps pass a dedicated trap audit; 36 trap reference Thinking + Answer files and 36 trapOf links are included. Old Chapter 15 rows were overwritten (total 817 = legacy 149 sections × 5 + Ch15 72; QA 149 · counterexample 185 · trueFalse 161 · singleChoice 161 · multiChoice 161). Two models only — DeepSeek V4.1 Flash (OpenCode Go) and Qwen4 (local vLLM) — were evaluated closed-book: **144 answers, 92 correct / 7 partial / 45 wrong; overall 66.3% (DeepSeek 72.2%, Qwen4 60.4%)**; all 52 non-correct outcomes were attributed to the **model**, none to a question defect (manual spot-check of the 15 base errors agrees). Full report, error-attribution tables and limitations: [docs/chapter15-objective-round.md](docs/chapter15-objective-round.md). Legacy 149 sections remain v1 and were not re-run (22 legacy multiChoice still have 4 correct options). Eval: `earth corpus graphy/evaluations/section-ch15-objective-ds-qwen4-v1/`.

**Historical — Section logic chains + question sets 15.4 v2 round (questions-only; 155 chains / 779 questions; superseded by the Chapter 15 objective round above):** `scripts/generate-section-logic-questions.js` reuses the previous whole-book framework (`book-framework` from `segments-c47-c48-v1`: bookPurpose/globalLogic/chapterFramework copied as-is; old `chunkRoles` mapped to new sections by source-offset overlap with purity preference, 15.4 → old `c108`; 155/155 mapped, no framework extraction rerun). Current state: **155 chains, 779 questions** = 154 legacy v1 sections × 5 (one per kind) + **15.4 v2 × 9 questions** (3 QA, 2 trueFalse, 2 singleChoice, 1 counterexample, 1 multiChoice); **0 answers, 0 Thinking** generated and no Answers/Thinking artifacts or engine tasks; question records have no `answer`/`thinking` fields. Answer keys/rationales/counterexample annotations are internal metadata only and are **not displayed** in the preview. **v2 logic chain** (`section-logic-chain-v2`) adds `setup_transition` (explicit switch from linear periodic response to finite-amplitude wind-event adjustment), `dimensional_checks` (quantity/formula/dimension; Rω/R must carry the square root, I and I_c have velocity units m/s), 3–12 steps, one mechanism cluster per step (Kelvin-wave variability and front instability must be separate steps; barotropic↔kinetic energy, baroclinic↔potential energy), explicit `I<I_c / I=I_c / I>I_c` branches, and 4-attempt validator retry. **v2 question sets** (`section-question-set-v2`) are variable-length (5–14 items, min one per kind; target 8; multiple questions per kind allowed and encouraged) and atomic: one focused task per item, no compound (a)(b)(c) mega-questions; every symbol/relation must be given for a source-blind, non-specialist STEM reader; distractors must be different plausible conceptual errors and unambiguously wrong under the stated assumptions (not just contrary to this book's convention); counterexample tasks must be coherent consistency questions ("can these conditions hold? if not, identify the conflict and correct regime"), not computations from contradictory premises. **Dual review gate** per attempt: (1) source-grounded audit sees source+chain+keys and checks keys, missing/extra correct options, formulas, units, inequalities and distractor quality; (2) blind review sees only public stems/options (no source/keys), answers as a reader who has not read the section and is not an oceanographer, audits every option (`correct|incorrect|depends_on_unstated_assumptions|context_dependent`) and flags compound/missing-definition/too-obvious-distractor issues. Both must pass or the set is regenerated with the failures (max 3 attempts). **15.4 v2** passed both on attempt 1: 12-step chain (setup switch at step 6; Kelvin at 10; front instability at 11; numerical implications at 12), 9 questions; early drafts were rejected/repaired (e.g. source-blind mismatch on PV option B → 9-question set rebuilt). The other 154 sections remain v1 until a full v2 rerun is approved. Artifacts: `step 04-knowledge-questions/section-chunks-review-v1/{section-logic.jsonl, section-questions.jsonl, section-task-map.json, section-logic-questions-summary.json, section-questions/<id>.json (qualityGate)}`; model `deepseek-v4.1-flash` via OpenCode Go. `sectionLogicQuestionsPreviewHtml` restores the source-first per-block fold pattern: page/blocks name the owning section; default only the 9 subsection-aware alternating blocks, generated content hidden; each block has top-right quick expand and bottom-right expand (`展开生成内容 · 逻辑链 1 · 问题 9`), plus expand/collapse all. Expanding shows the reused task, 12-step chain (with `Setup transition` block), and all 9 questions (stems/options only; no answer keys/rationales/annotation; `本块证据`/`整节共用` marks). Local Stage Preview defaults to `#106 · 15.4 Coastal upwelling`. Chinese UI label for the `counterexample` kind is **陷阱题 / Trap question** (internal `kind` remains `counterexample` for schema compatibility). Screenshots: `docs/local-stage-logic-15-4.png`, `docs/local-stage-logic-15-4-expanded.png`, `docs/section-questions-15-4.png`; full details and fact-check table in [docs/section-chunk-review-gfd.md](docs/section-chunk-review-gfd.md).

The Web Control Center is a local single-page application served by the Node.js backend. It uses the same `WorkflowService` as the CLI; it does not run the CLI as a child process.

Navigation:

- **Dashboard** — latest completed run, active runs, real artifact counts and recent failures.
- **Workflow / Run Plan Preview** — deterministic preflight: books, estimated chunks, exact pair count, task-type estimates, models, warnings and readiness.
- **Workflow / Workflow Graph** — the project-specific graphy view is now a clean publication-style six-stage figure for the **Chapters 15–16 block-based QA round (v2)**: Frame → Logic → Compose → Verify → Evaluate → Attribute. Each node carries at most two short bullets + one data snapshot; metrics are read from the iteration ledger and eval outputs. Exports: `src/web/public/graphy/output/workflow-block-qa.{html,png,pdf}` (2× PNG + vector PDF), docs screenshots `docs/workflow-graph-block-english*.png`; regenerate with `node scripts/render-pipeline-figure.js`. Selector `workflow.html` defaults to the block tab and keeps the older routes as history. See [src/web/public/graphy/README.md](src/web/public/graphy/README.md).
- **Workflow / Node Info** — dedicated node-definition browser (route `#/workflow/nodes`). Lists all 21 task-type nodes with step, worker, inputs, outputs, prompts, config toggles, retry policy and resolved model role assignments; the graphy page presents the new logic-first route by default and preserves the two legacy diagrams for comparison.
- **Workflow / Logic Understanding** — read-only book/chapter framework preview (`#/workflow/logic-preview`, `GET /api/logic-preview`): book purpose, purpose-driven global logic steps, and per-chapter merged `role` + `sectionLogic`. No chunk-level details here; the page links straight into Local Stage Preview with the selected root/run.
- Formulas inside server-rendered previews are compiled to native MathML with bundled KaTeX. In addition to explicit `$...$` / `$$...$$` LaTeX, `renderMarkdownWithMath` now detects **undelimited plain math** emitted by an LLM (for example `∂c/∂t = −∂q_x/∂x − ∂q_y/∂y − ∂q_z/∂z`, raw `q_x = -D c_x`, Unicode Greek/operators or raw TeX) and compiles the contiguous math token group to MathML while leaving prose, currency, HTML tags/attributes, inline code, fenced code blocks and long identifiers untouched. All question-generation prompts also require every mathematical expression to be written as inline LaTeX wrapped in single dollar delimiters.

- **Workflow / Local Stage Preview** — with Output Root, Run and Chunk selectors, embeds `previews/chunks/<safe-chunk-id>.html` **inline** as the primary preview (plus an **Open in new tab** link). The preview is a source-first vertical stack rather than a left/right table. For narrative chunks, a separate collapsed **Chunk 叙事总览** panel holds the main thread and abstract narrative chain; below it, each `buildWindows` narrative segment is a section whose source paragraphs (with server-side MathML) appear first, followed by a bottom-right expand pill and the hidden generated block: narrative role, primary segment logic chain, normal QA / Thinking / Answer, counterexample QA / Thinking / Answer, then true-false, single-choice and multi-choice cards with answers/rationales. Objective items intentionally have no Thinking. All generated panels are hidden on load, so the default view is source text only; clicking a section's pill expands its generated content below the source and clicking again collapses it. A toolbar offers **展开全部 / 收起全部**. Sections keep the 8-colour alternating highlights; missing artifacts retain placeholders; counterexample annotations stay inside a labelled internal-details region. Legacy chunks use the same stacked/collapsible sections grouped by knowledge point (source → hidden generated block). The all-stage node cards remain under a collapsed debugging section.
- **Workflow / Chunk Review** (`#/workflow/chunk-review`, `GET /api/chunk-review`) — human review workspace for the structural chunk proposal and generated questions. Header now reflects the **Chapter 14–15 block-based QA round**: `155 chains · 1,090 questions · 75 陷阱题参考 Answer / 75 陷阱题参考 Thinking（内部）`; KPI cards cover chunks, preview-only bucket, sizes, formula-scan summary (ON; 4 merged), **Logic chains 155**, and **Questions generated 1,090** (QA 218 · counterexample 218 · trueFalse 218 · singleChoice 218 · multiChoice 218; the 375 Ch14–15 block questions = 75 blocks × 5, trap forms 38 statement / 37 question). Rows show per-chunk counts (Ch14–15 blocks × 5, e.g. 15.4 = `Q45`; legacy 143 sections = `Q5`), `智能内切 N 块`, merged/inner badges; default selected chunk is **15.4 Coastal upwelling** (`#106`, 9 smart medium blocks, 45 questions). The preview shows **one section task + chain at the top**, then each block’s **负责的整节链部分 + 本小节小逻辑链 + 本块 5 题**. Legacy 143 sections still show 5 shared questions with evidence marks but the chain is likewise shown once at top. `Open in new tab` / Local Stage Preview provide the same page. Preview-only bucket has 59 members / 252,222 chars; reviewed progress (`reviewed X / 156`) persists in localStorage; nothing is auto-dispatched.
- **Workflow / Artifact Preview** — generates each book's `review.md` from the latest run and lists `review.md`, overviews, the clean report and the human-readable chunk report. **Open in browser** renders each Markdown document as a server-side MathML page; relative links between reports are rewritten to the same Web viewer. No VS Code or browser extension is needed.
- The sidebar has a collapse/expand toggle (the « / » button at the top) and remembers its state locally; collapsing frees the full width for the graph and preview pages.
- **Configuration** — Input & Books, Chunk Settings, Knowledge Settings, Question Settings, Cross-chunk Settings.
- **LLM Models** — registry, connection test, default model.
- **Model Assignments** — role-to-model mapping with a “use for all roles” action.
- **Prompts** — view/edit/reset/import/export with content-hash versions; optional batch and save-time LangSmith Prompt Hub sync. Runtime pipeline prompts from q-a/qa-r and Basic dedup are shown read-only.
- **Taxonomy** — select bundled or imported JSON taxonomy/content-types files.
- **Runs** — Active Runs, Run History and Run Monitor (pause, resume, stop, retry failed, run selected tasks, task details, logs, live SSE).
- **Run Artifacts** — raw record browser, not the stage preview: Chunks, Knowledge Points, Questions (Basic/Single/Counterexample Single/Cross), Answers, Thinking and Overview. Chunks now loads lightweight summary rows first and fetches full content only for the selected chunk; one chunk is shown by default instead of rendering every chunk body.
- **Statistics** — per-book and overall statistics, classification, lengths, charts.
- **System** — Environment, Logs and About.

The Web API is under `/api/*`; run events are available at `GET /api/runs/:runId/events` using Server-Sent Events. The backend binds to `127.0.0.1` by default.

## 8. Security and file access

The Web API only reads/writes paths inside the configured allowed roots. By default these are the repository root and the server's working directory. Add local data roots explicitly:

```bash
ECL_ALLOWED_ROOTS="/data/books:/data/output" npm run web
```

The local profile importer adds this workspace's `../../try/book` root to `config/web.json` so the local preview can read it. This is a local path allowance only; the server still binds to loopback by default.

Other safeguards:

- non-loopback binding requires `ECL_WEB_TOKEN`;
- API authentication accepts `Authorization: Bearer ...`, `X-Web-Token`, or a `token` query parameter (needed for SSE and chart/image URLs);
- JSON request body size limit (default 1 MiB);
- model keys are write-only and stored with owner-only permissions when entered through the Web;
- artifacts and overviews are read through run manifests, not arbitrary filesystem paths;
- the overview iframe is sandboxed and rendered from workflow output files;
- errors and logs are redacted for common secret patterns.

This is a local scientific tool. It does not provide multi-tenant isolation or enterprise authentication.

## 9. Run lifecycle, pause and recovery

The CLI and Web Control Center write the same business run files. A run started by one entry point can be inspected by the other.

- **Pause** writes `control.json`; the coordinator stops dispatching new tasks after in-flight tasks finish and the run status becomes `paused`.
- **Resume** clears the control file and continues pending work without rerunning succeeded tasks.
- **Stop** requests no further dispatch, preserves unfinished tasks, and records `stopped`.
- **Retry Failed** resets failed/blocked tasks and continues; pending tasks may also continue.
- **Run selected tasks** uses the task scheduler on specific task IDs.
- **Concurrency** is guarded by both the in-process runtime registry and the durable `run.lock`: a second process using the same run and output root is rejected while the run is active.

Stage/task reruns that regenerate knowledge, question or pair IDs do not perform the artifact cleanup used by `--override`. For re-extraction, re-chunking or re-pairing, prefer a new run or the `chunks`/`knowledge` override path.

## 10. Caching, model roles and run snapshots

- LLM cache keys include role, prompt, model, temperature, max tokens and task-attempt salt.
- Validation LLM calls bypass the cache so format/value retries can obtain a fresh result.
- Every run writes a manifest with input files, books, model assignments, prompt hashes, taxonomy version, chunk/knowledge settings, concurrency and retry policy.
- API keys are never written to the manifest.
- Changing global settings does not modify an already-started run's manifest.
- The scheduler worker skips already-terminal tasks on repeated full/resume runs, so it does not re-execute already-succeeded expensive tasks; an explicit `stage`/`task` invocation resets its selected scope. An in-flight task interrupted mid-run may retry (its `attempts` can increase).

## 11. Tests

```bash
npm test                 # 57 tests: legacy + workflow + evaluation + Web API
npm run test:workflow    # scheduler-v2 unit and end-to-end tests
npm run test:web         # Web API integration tests
npm run test:browser     # Playwright Core + installed Chrome
npm run test:standalone  # copied repo: npm install + its own npm test + CLI + Web
npm run test:legacy      # old six-stage tests
```

Current verification:

- `npm test`: **57 passed**; coverage includes per-segment chains, all nine products, counterexample answer dependencies, model evaluation and mistake filtering, narrative previews, legacy workflows, Web APIs, runtime dependency consistency and prompt synchronization.
- Playwright browser smoke: **1 passed**.
- standalone copy smoke: **passed** with no sibling projects (26 tests: 23 pass, 3 sibling-only skips; CLI `finalQA: 3`, including the default counterexample branch; Web preview, graph and CLI-shared state verified).
- CLI real LLM smoke: **27/27 tasks**, 5 final QA from one chapter.
- counterexample real LLM smoke: `ce-real-001` (CLI full run, default counterexample settings, real DeepSeek) completed **39/39 tasks, 8 final QA**; 2 counterexample Single questions were generated, both detected by q-a Stage 2 and by the post-answer judge, with final QA/overview/statistics counters consistent.
- LangSmith Prompt Hub upload: the registry now contains 49 prompts. Run `npm run prompts:sync` to upload new or changed prompts; unchanged prompts are skipped by content hash.
- Web API tests cover config, model CRUD/test, assignments, prompt save/reset, input scan, preview, run start, pause/resume, SSE, selected-task rerun, artifacts, overview, statistics and CLI-shared state.

See [docs/verification.md](docs/verification.md) for details and honest scope limits.

## 12. Troubleshooting

**No usable model**: run `npm run cli -- --list-models`; ensure an API key is set through the environment or the Web model registry. A model with no key can still be selected by `auto` if it is the only usable model, but real calls will fail.

**Book directory not found**: create `<outputRoot>/<input-stem>/` or enable `run.createMissingBookDirs`. Web users can do this on Input & Books.

**Web preview not ready**: check the Run Plan errors and warnings. Inputs must be Markdown, output paths must be inside `ECL_ALLOWED_ROOTS`, taxonomy must validate, required prompts must load, and at least one usable model must exist.

**Port already in use**: choose another `--port` or `ECL_WEB_PORT`.

**Remote access is refused**: non-loopback binding without a token is rejected by design. Set `ECL_WEB_TOKEN` and send it as `Authorization: Bearer ...` / `X-Web-Token` (browser prompt).

**Run locked**: another process is using the same `runId`. Check `run.lock` in the run directory; stale locks are detected by PID.

**A rerun duplicates old records**: stage/task mode does not clean every regenerated-ID artifact. Use a fresh `runId` or `--override`.

**Legacy path fails without siblings**: the legacy six-stage path still expects the old sibling workspace. It is not part of the standalone runtime.

## 13. Documentation map

- [Standalone dependency audit](docs/standalone-dependency-audit.md)
- [Migration sources](docs/migration-sources.md)
- [Third-party notices](THIRD_PARTY_NOTICES.md)
- [Verification record](docs/verification.md)
- [Workflow architecture / contracts](docs/workflow-v2.md)
- [Workflow diagram SVG](docs/workflow.svg)
- [Imported workflow graphy snapshot](src/web/public/graphy/README.md)
- [Legacy six-stage diagram](docs/workflow-v1.png)
- [Historical project integration audit](docs/project-integration-audit.md)
- [Historical project interfaces](docs/project-interfaces.md)

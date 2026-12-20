# Workflow architecture and contracts

Date: 2026-12-20. Current implementation: standalone scheduler-v2 plus Web Control Center and LangGraph Studio. The legacy six-stage path is documented separately and is not used by the default CLI, Web or Studio entry point.

## 1. Architecture

```text
CLI (src/cli.js)    Web (src/web)      Studio (langgraph.json -> src/studio/graphs.js)
        \                  |                         /
         \                 |                        /
          +--> shared engine session + node bodies (src/workflow/engine)
                         |
                         v
              LangGraph coordinator + TaskStore
                         |
        +----------------+----------------+
        v                                 v
  step handlers                     run/control files
  (src/workflow/stages)             manifest, tasks, events, state
        |
        v
  bundled core modules (src/core)
```

The Web server never shells out to the CLI for workflow execution. CLI, Web and Studio use the same scheduler node bodies, task handlers and business run state. Studio uses the official LangGraph Studio/Agent Server graph lifecycle; CLI/Web use `WorkflowService`. The Web frontend is plain HTML/CSS/JavaScript and uses REST plus Server-Sent Events.

Standalone sources:

| Concern | Location |
|---|---|
| Workflow graph/scheduler | `src/workflow/engine/` |
| Task handlers | `src/workflow/stages/` |
| Workflow service | `src/workflow/service/` |
| Shared services | `src/workflow/services/` |
| Migrated Markdown core | `src/core/markdown/` |
| Migrated chunker and knowledge normalizer | `src/core/chunking/` |
| Migrated question prompts/plans/dedup | `src/core/questions/` |
| Migrated q-a answer pipeline | `src/core/answers/` |
| Migrated qa-r thinking pipeline | `src/core/thinking/` |
| Migrated taxonomy logic | `src/core/classification/` |
| Migrated overview/math helpers | `src/core/overview/` |
| Web API/static server | `src/web/server/` |
| Web frontend | `src/web/public/` |
| Studio graph entry | `src/studio/graphs.js` |
| Studio input/config/runtime | `src/studio/studio-input.js`, `studio-config.js`, `studio-runtime.js` |
| Shared scheduler state schema | `src/workflow/engine/state.js` |

## 2. Task graph and dependencies

| Task type | Step | Main dependencies | Creates |
|---|---:|---|---|
| `cleanBook` | 1 | none | cleaned Markdown |
| `chunkBook` | 2 | `cleanBook` | chapter-aware raw chunks |
| `titleBook` | 3 | `chunkBook` | titled chunks; knowledge/question/basic-dedup tasks |
| `pairInit` | 5 | all `titleBook`, `depPolicy: all_terminal` | allowed unordered pairs |
| `knowledgeChunk` | 4 | `titleBook` | knowledge points, value/format verdicts |
| `questionChunk` | 4 | `knowledgeChunk` | Basic + Single + optional counterexample Single questions; accepted Single downstream tasks |
| `basicDedupBook` | 4 | all `questionChunk`, `all_terminal` | Basic-only dedup; kept Basic downstream tasks |
| `pairScreen` | 5 | `pairInit` | title-only pair decision; related pairs create `pairRelation` |
| `pairRelation` | 5 | `pairScreen`, both chunk knowledge tasks | relation/variable analysis |
| `crossSynthesis` | 5 | `pairRelation` | cross-chunk knowledge |
| `crossQuestion` | 5 | `crossSynthesis` | cross questions and downstream tasks |
| `classifyQuestion` | 6 | question-producing task | classification and question statistics |
| `answerQuestion` | 7 | question-producing task | q-a four-stage answer and validation |
| `thinkingQuestion` | 8/9 | `answerQuestion` | qa-r prepare/generate and format check |
| `finalStatsQuestion` | 10 | `thinkingQuestion`, `classifyQuestion` | length stats and final QA |

Key semantics:

- no global barrier between the single-chunk and cross-chunk branches;
- `pairInit` waits for all titles; `pairRelation` waits only for its two chunks;
- Basic questions wait for `basicDedupBook`; Single questions go directly to classification/answer;
- cross-book QA is stored once in the cross-book space and counted once in overall statistics;
- the Web type-level graph preview is generated from the same task-type metadata/dependency map used for the graph view;
- the Web **Run instance DAG** projects the task store's real `deps` into nodes/edges, separate from the coordinator control-flow graph.

The coordinator remains the scheduler. `GET /api/runs/:runId/dependency-graph` reads `tasks.json` and returns instance nodes (status, attempts, waiting-on/blocked-by, depth, context) and `dep -> task` edges. The Web graph offers type and instance modes, Space/Step/Status filters, and dashed direct-upstream context nodes when a filter is active. The e2e test aggregates runtime dependency pairs by task type and asserts they are declared in `EDGE_SPECS`, keeping the type-level contract and the executable dependency graph aligned.

## 3. Pipeline semantics

### Steps 1-3: preparation

1. Bundled Markdown cleaner runs in conservative mode and writes the processed Markdown, change report and validation.
2. Bundled chapter-aware chunker runs with knowledge extraction and semantic enrichment disabled.
3. Titles are deterministic from `chapterPath` + `headingPath`; no LLM is used.

### Step 4: single-chunk branch

Per chunk and knowledge window:

- 4-1 knowledge extraction from complete paragraphs;
- 4-2 value judgment;
- 4-3 hard source/format checks plus the bundled LLM check;
- 4-4 Basic and Single question generation;
- 4-5 question value judgment (counterexample Single questions use a dedicated construction auditor);
- 4-6 deterministic format checks plus independence/leakage checks;
- 4-7 Basic-only dedup through the migrated chunks-q-factual functions.

Windows never split a paragraph. Coverage is recorded; `knowledge.strictCoverage` controls whether an uncovered window fails the chunk task.

The Single generator can also emit normal-looking questions with one intentional false premise. They remain `questionType: "single"` and carry an internal `counterexample` annotation plus `generationType: "individual_counterexample"`. The annotation is not passed to the answerer. Counterexamples use `question-counterexample` for generation and `question-counterexample-check` for construction validation; the normal batch value pass skips them, while independence/leakage checks still run. `question.counterexample`, `question.counterexampleMaxPlans` and `question.counterexampleCheck` control the branch.

### Step 5: cross-chunk branch

1. Generate every allowed unordered pair across chunks and books; self-pairs and A–B/B–A duplicates are omitted.
2. Optional title-only screening.
3. Wait for both chunk knowledge tasks.
4. Relation/variable analysis.
5. Cross-chunk knowledge synthesis using both complete source sides.
6. Cross-knowledge value and format/traceability checks.
7. Cross-chunk question generation.
8. Value, two-chunk necessity, format and leakage checks.
9. Accepted questions enter the per-question pipeline.

No similarity embedding pre-filter is used. `cross.enabled`, `cross.sameBook`, `cross.crossBook`, `cross.titleScreen`, `pairing.maxPairs`, and `cross.maxConcurrency`/`batchSize` control the branch. `cross.maxConcurrency`/`batchSize` cap cross-worker tasks in a dispatch round.

### Step 6-10: per question

6. Taxonomy classification (up to 2 L1 and 2 L2 labels) and basic statistics.
7. q-a answer pipeline: extract → enhance → answer → correct, then answer format/source-leak validation and repair. For counterexample questions, a post-answer judge additionally records whether the answer detected and corrected the intended false premise (`counterexampleEvaluation`); the answerer is not given the counterexample annotation.
8. qa-r thinking: prepare → generate.
9. Thinking validation: qa-r validator plus hard `<think>` structure checks.
10. Final length statistics, final QA JSONL and statistics/overview refresh.

## 4. Workflow service and run lifecycle

`createWorkflowService()` exposes:

```text
validateConfig()        previewRun()
startRun()              pauseRun()
resumeRun()             stopRun()
retryTasks()            runStage()
runSelectedTasks()      inspectRun()
getRunStatus()          getTaskDetails()
getDependencyGraph()    getRunLogs()
listRuns()              getWorkflowGraph()
getArtifacts()          getOverview()
getStatistics()         getActiveRuns()
```

Run control uses `<runDir>/control.json`:

```json
{ "pause": true }
{ "stop": true }
```

The coordinator checks the file before dispatching new tasks. In-flight tasks finish; the run then reaches `paused` or `stopped` without marking remaining tasks as blocked. Resume clears the control file and continues pending work. The CLI and Web both use this mechanism.

The session preparation/finalization functions (`createRunSession`, `finishRunSession`, `failRunSession`, `finalizeStudioSession`) are shared by the CLI and Studio. Web executes the same engine through `WorkflowService`.

Each run writes:

```text
manifest.json
run-state.json
tasks.json
events.jsonl
control.json (when requested)
run.lock
cache/
logs/
tmp/
```

`events.jsonl` contains `run.started`, `run.resumed`, `run.paused`, `run.stopped`, `run.completed`, `run.failed`, task events and artifact-update events. The Web SSE endpoint follows this file, so it works for runs started by either CLI or Web.

## 5. Run manifest and configuration snapshot

The manifest records:

- input files and per-book paths;
- output root and run directory;
- model assignments and model descriptions (no keys);
- prompt hashes (including q-a/qa-r/basic-dedup read-only prompts);
- taxonomy path and version;
- chunk, knowledge, question, cross, pairing, text and retry settings;
- code/tool version and mode.

API keys are supplied through environment variables or local Web storage and are not written to the manifest. The manifest pins prompt/taxonomy/chunk settings for the run. Model credentials themselves are not persisted in the manifest.

## 6. Configuration, models, prompts, taxonomy and cache

- Model registry: `config/models.json` plus `data/models.local.json`; keys come from `apiKeyEnv`/environment or local write-only storage.
- Assignments: `config/model-assignments.json` plus `data/model-assignments.local.json`.
- Local settings: `data/settings.local.json`.
- Prompt defaults: `config/prompts/`; local overrides: `data/prompts/`; an explicit `--prompts-dir` adds on top.
- Read-only internal prompts: q-a four-stage/check prompts, qa-r thinking prompts, and Basic dedup prompts remain bundled with their migrated modules.
- Optional LangSmith Prompt Hub sync: `npm run prompts:sync` uploads all prompts; Web Prompt Manager Save/Import/Reset auto-pushes editable prompts when configured. Local prompts remain the source of truth, and `data/langsmith-prompts.local.json` tracks content hashes to skip unchanged prompts.
- Taxonomy defaults: `data/taxonomy/taxonomy-mainstream.json` and `content-types.json`.
- LLM cache: keyed by role, prompt, model, temperature, max tokens and task-attempt salt. Validation calls bypass the cache.

## 7. LangGraph Studio

`langgraph.json` registers the graph `scheduler` at `./src/studio/graphs.js:scheduler`. The Studio graph is built by the same `buildSchedulerGraphFromRuntime` node bodies and handler map used by the CLI, with these Studio-specific integration points:

- The top-level graph now uses one node per task type (`cleanBook` through `finalStatsQuestion`) plus `coordinator` and `finalize`; `Send` still dispatches individual task instances dynamically.
- `src/workflow/engine/state.js` defines the workflow `StateSchema` and the flat `StudioInput` schema. The input schema exposes input/output paths, selected books, step/task filters, concurrency, role assignments, prompt configuration, taxonomy, chunk/knowledge/retry settings and force flags; it contains no model credentials.
- `src/studio/studio-runtime.js` lazily creates the shared run session on the first coordinator/task-node invocation. It keys runtimes by Studio thread/run, writes `<runDir>/studio-request.json`, and rehydrates interrupted runs from the checkpoint State and business task store, falling back to that request for task nodes.
- The compiled graph has no checkpointer. The Studio Agent Server installs its own checkpoint store under `.langgraph_api/`; CLI/Web per-invocation `MemorySaver` and the business files are unchanged.
- The compiled graph sets `recursionLimit: 100000` because one real run can execute hundreds of coordinator/task-node supersteps.
- The graph stream/invoke lifecycle wrapper releases the business run lock when a Studio run is cancelled or its stream closes. It records `paused`/`phase: "running"` for an interrupted run so the same thread can resume.
- The task-node terminal-task guard prevents checkpoint replay and repeated `full`/`resume` invocation from re-executing already-succeeded expensive tasks. An explicit `stage`/`task` invocation resets its selected scope. An in-flight task interrupted mid-run may retry and increment `attempts`.
- An optional machine-local `data/studio-defaults.local.json` (gitignored) can supply input/outputRoot and other Studio fields. The graph input schema applies these as defaults; `input`/`outputRoot` stop being required only when both defaults are valid. The hosted Studio form does not render schema defaults, so an empty Submit is the intended direct-run path. `ECL_STUDIO_DEFAULTS_FILE=0` disables the loader for isolated tests; credentials are never stored in this file.
- Studio supports `full`, `resume`, `stage` and `task` modes. `inspect` remains a CLI/Web command; Studio itself exposes graph/State inspection.

The Studio UI is a hosted interface; Chrome may block its direct fetch of `http://localhost` via Private Network Access. The official `--tunnel` mode was used for verification and requires adding the temporary `trycloudflare.com` domain to Studio's allowed domains. See [LangGraph Studio integration](langgraph-studio.md).

## 8. Web Control Center

Default startup:

```bash
npm start
# or npm run web
```

Default address: `http://127.0.0.1:3000`. Non-loopback binding requires `ECL_WEB_TOKEN`.

API groups:

- system status/version/config/environment/logs;
- inputs scan/validate;
- config get/put/defaults/validate;
- models CRUD, model test, default model, assignments;
- prompts list/get/put/reset/export/import;
- workflow graph/nodes/preview/validate;
- runs list/start/get/pause/resume/stop/retry/selected-tasks/tasks/logs/events;
- artifacts summary/rows, overview, overview-cross, statistics and chart files;
- taxonomies list/get/import.

Security:

- paths are checked against `ECL_ALLOWED_ROOTS` plus the repository root;
- API keys never appear in GET responses;
- authentication accepts a bearer/header token or a query token for browser SSE and chart requests;
- JSON bodies have a size limit;
- overview HTML is displayed in a sandboxed iframe;
- errors/logs are redacted.

## 9. Known gaps

- Overview files embed stable chunk/pair markers, but refreshes currently rebuild the Markdown file; true section-level in-place replacement is not implemented.
- Statistics are correct and avoid cross-book double counting, but they recompute from artifacts rather than updating counters incrementally.
- `TaskStore` rewrites `tasks.json` on mutations; exhaustive pairing will need a more scalable store for very large corpora.
- `stage`/`task` reruns do not perform the full artifact-cleanup pass used by `--override`; regenerated knowledge/question/pair IDs can leave old append-only records. Use a new run or override for those operations.
- Model objects and API keys are not restored from a redacted manifest. Resuming a run uses the current local model registry/credentials.
- q-a, qa-r and Basic-dedup internal prompts are shown read-only in the Web UI; editing them requires changing bundled modules.
- Cross-chunk live LLM generation was verified with mock runs; the post-migration CLI and Studio real-provider smoke runs were single-chunk.
- LangGraph Studio Desktop / Docker and full LangSmith prompt/trace views were not verified in this environment (no Docker or `LANGSMITH_API_KEY`). The no-Docker `langgraph dev` graph/API/UI path was verified through the official tunnel workaround.
- The Studio UI in Chrome required the official temporary tunnel because of Private Network Access blocking public-Studio → localhost fetches. The tunnel is public and temporary, not a production deployment path.
- An interrupted/time-traveled Studio run is rehydrated from its checkpoint State (with `studio-request.json` fallback) without resetting succeeded tasks; a completed run can instead be deliberately rerun for a stage/task range or started with a new `runId`.

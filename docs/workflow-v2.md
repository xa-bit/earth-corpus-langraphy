# Workflow architecture and contracts

Date: 2026-12-20. Current implementation: standalone scheduler-v2 plus Web Control Center. The legacy six-stage path is documented separately and is not used by the default CLI or Web entry point.

## 1. Architecture

```text
CLI (src/cli.js)    Web (src/web)
        \                  |
         \                 |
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

The Web server never shells out to the CLI for workflow execution. CLI and Web use the same scheduler node bodies, task handlers and business run state. The Web frontend is plain HTML/CSS/JavaScript and uses REST plus Server-Sent Events.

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
| Shared scheduler state schema | `src/workflow/engine/state.js` |

## 2. Default logic-first branch

`logicFirst.enabled` defaults to `true`. The branch deliberately moves all logic construction upstream of question, answer and thinking generation:

| Task type | Step | Main dependencies | Creates |
|---|---:|---|---|
| `frameworkBook` | 3 | `titleBook` and complete title inventory | Global teaching architecture plus validated per-chunk roles; global call and bounded role batches are separate |
| `logicChunk` | 4 | `frameworkBook` | Title-based hypothesis, full paragraph map, corrected logic network, key chains and chain-knowledge artifacts |
| `questionFamilyChunk` | 4 | `logicChunk` | Normal, counterexample, true-false and four-option choice variants around each selected chain; no Basic questions |
| `finalFamily` | 10 | all four variants' `finalStatsQuestion` | Eight-field `logic-families.jsonl`, per-family JSON and `logic-families.md` |

The four variants share `logicContext` and exact supporting paragraphs, but are independently classified, answered and reasoned. Counterexample annotations and judgment/choice answer keys stay in the family blueprint and are not included in the answerer's source. The final Markdown exposes the answer keys only as post-answer review metadata.

`book-framework.md` handles only global architecture. `book-chunk-roles.md` handles bounded batches (default 30 chunks); every batch must cover its assigned IDs exactly once, preventing long-book omissions and truncated all-book role output. `logicChunk` likewise rejects any map that omits or duplicates a source paragraph.

The legacy task graph below remains executable with `logicFirst.enabled=false`. Cross-chunk pairing is skipped in logic-first mode; it is not silently connected to incompatible legacy knowledge tasks.

## 3. Legacy task graph and dependencies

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

## 4. Pipeline semantics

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

## 5. Workflow service and run lifecycle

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

The session preparation/finalization functions (`createRunSession`, `finishRunSession`, `failRunSession`) are shared by the CLI and Web. Web executes the same engine through `WorkflowService`.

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

## 6. Run manifest and configuration snapshot

The manifest records:

- input files and per-book paths;
- output root and run directory;
- model assignments and model descriptions (no keys);
- prompt hashes (including q-a/qa-r/basic-dedup read-only prompts);
- taxonomy path and version;
- chunk, knowledge, question, cross, pairing, text and retry settings;
- code/tool version and mode.

API keys are supplied through environment variables or local Web storage and are not written to the manifest. The manifest pins prompt/taxonomy/chunk settings for the run. Model credentials themselves are not persisted in the manifest.

## 7. Configuration, models, prompts, taxonomy and cache

- Model registry: `config/models.json` plus `data/models.local.json`; keys come from `apiKeyEnv`/environment or local write-only storage.
- Assignments: `config/model-assignments.json` plus `data/model-assignments.local.json`.
- Local settings: `data/settings.local.json`.
- Prompt defaults: `config/prompts/`; local overrides: `data/prompts/`; an explicit `--prompts-dir` adds on top.
- Read-only internal prompts: q-a four-stage/check prompts, qa-r thinking prompts, and Basic dedup prompts remain bundled with their migrated modules.
- Optional LangSmith Prompt Hub sync: `npm run prompts:sync` uploads all prompts; Web Prompt Manager Save/Import/Reset auto-pushes editable prompts when configured. Local prompts remain the source of truth, and `data/langsmith-prompts.local.json` tracks content hashes to skip unchanged prompts.
- Taxonomy defaults: `data/taxonomy/taxonomy-mainstream.json` and `content-types.json`.
- LLM cache: keyed by role, prompt, model, temperature, max tokens and task-attempt salt. Validation calls bypass the cache.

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
- Cross-chunk live LLM generation was verified with mock runs; the post-migration CLI real-provider smoke runs were single-chunk.

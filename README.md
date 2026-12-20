# earth-corpus-langraphy

**A standalone LangGraph.js scientific corpus workflow with a local Web Control Center.**

This repository turns one or more Markdown books into traceable scientific knowledge points, Basic/Single/Cross questions (including optional counterexample Single questions), classified final QA, answers, thinking sections, statistics, charts and two- or three-column overviews.

The workflow is a dependency-aware task scheduler, not a linear chain:

1. Markdown cleaning.
2. Chapter-aware chunking.
3. Deterministic title assignment.
4. Single-chunk branch: windowed knowledge extraction → value → format/source check → Basic + Single + optional counterexample Single questions → value/construction → format/leakage check → Basic-only dedup.
5. Cross-chunk branch: exhaustive chunk pairing → title screening → wait for both chunk knowledge sets → relation/variable analysis → cross synthesis → value/format → cross questions → value/necessity/format.
6. Question classification and basic statistics (at most 2 L1 + 2 L2).
7. Per-question Answer generation.
8. Per-question Thinking generation.
9. Thinking validation.
10. Final length statistics, per-book/overall statistics and overviews.

![scheduler v2 workflow](docs/workflow.png)

The ten-stage implementation is preserved from the scheduler-v2 refactor. Its business modules, prompts and taxonomy are now bundled in this repository; no sibling project is required at runtime.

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

The project can push its prompt registry to LangSmith Prompt Hub as public prompts by default. The current registry has 31 prompts: 21 locally editable and 10 read-only internal prompts.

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
- for LangGraph Studio, `npm install` also installs the official `@langchain/langgraph-cli` development dependency. Docker Desktop 4.24+ / docker-compose 2.22+ are needed only for Studio Desktop or `langgraph up`; `npm run studio` uses `langgraph dev` and does not require Docker.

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

`npm start` with CLI flags (for example `npm start -- --help`, `npm start -- --list-models`, `npm start -- --mode full ...`) is forwarded to the CLI for compatibility with the previous entry point. Web-only flags (`--port`, `--host`, `--token`) also start the Web Control Center. Web startup is `npm start` with no arguments, `npm start -- --port ...`, or `npm run web`.

## 4. LangGraph Studio

LangGraph Studio can load the real scheduler graph through the root `langgraph.json`:

```text
./src/studio/graphs.js:scheduler
```

The graph is the actual Coordinator / 15 task-type nodes / Finalize graph with conditional routing and dynamic `Send` dispatch. The task-type nodes are `cleanBook`, `chunkBook`, `titleBook`, `pairInit`, `knowledgeChunk`, `questionChunk`, `basicDedupBook`, `pairScreen`, `pairRelation`, `crossSynthesis`, `crossQuestion`, `classifyQuestion`, `answerQuestion`, `thinkingQuestion` and `finalStatsQuestion`; task instances remain dynamic `Send` payloads. It is not a single wrapper node.

![LangGraph Studio showing the real scheduler graph and finalized State](docs/langgraph-studio.png)

### Graph granularity: execution graph vs task graph

- **Studio execution graph:** 17 LangGraph nodes (`coordinator`, 15 task-type nodes and `finalize`). Task instances are dynamic `Send` payloads handled by the task-type nodes; the 4-1/4-2/5-1... internal stages are not separate Studio nodes.
- **Web type-level graph:** run `npm start`, then open **Workflow → Workflow Graph** (`/#/workflow/graph`). It renders the same 15 task types with their dependency, conditional, fan-out and wait-condition edges. Click a node for inputs, outputs, prompts, model roles, controls, retry policy and incoming/outgoing dependencies. Node colors follow a selected run's task states.
- **Web runtime instance DAG:** the same page has a **Run instance DAG** mode. It builds one node per real task from `tasks.json` and draws edges from each task's `deps`; select Space/Step/Status to filter, with direct upstream dependencies outside the filter shown as dashed context nodes. Click an instance for status, attempts, waiting/blocked diagnostics, incoming/outgoing tasks and payload. This is the runtime/data-dependency view; the type-level view is the static logical contract.
- **README pipeline diagram:** the diagram at the top of this README shows the 10 workflow steps and sub-steps such as `4-1`, `4-2` and `5-1`–`5-5`. It is generated by `npm run diagram` from `scripts/render-workflow-diagram.js`.
- **Internal task stages:** q-a's four stages + checks, thinking prepare/generate/validate and knowledge extraction/value/format are executed inside task handlers. They are not graph nodes; they are described in the node detail and recorded in logs/artifacts.
- **Making Studio itself finer-grained than task types:** exposing 4-1, 4-2, 5-1 and similar phases as nodes requires a further refactor (task/worker subgraphs). The current top-level graph is at task-type granularity.

Visual note: because all 15 task nodes connect to the coordinator, the Studio auto-layout is very wide and node labels are small in **Fit graph to view**. Use the zoom/pan controls, click task rows in the trace, or use the Web **Workflow Graph** type-level and runtime instance views for dependency edges.

### Prerequisites

- Node.js >= 20 and `npm install` (this installs the official `@langchain/langgraph-cli` dev dependency);
- a local model registry or environment API keys (the same `data/` + environment configuration as the CLI/Web);
- optional: a LangSmith account/API key for run history and full traces. In this repository's verification, the local Agent Server loaded and executed the graph without a key, with a Studio warning that LangSmith runs are not visible. Add `LANGSMITH_API_KEY` to `.env` for traces;
- **Docker Desktop 4.24+ and docker-compose 2.22+** are required only for the LangGraph Studio Desktop app or `langgraph up`; `npm run studio` / `langgraph dev` does **not** require Docker. Docker was not installed in this verification environment, so the Desktop path was documented but not executed;
- a browser with access to the Studio web UI. Chrome may block a public HTTPS Studio page from reaching `localhost` because of Private Network Access. Use `npm run studio:tunnel` if `npm run studio` reports `Failed to fetch` / `Permission was denied for this request to access the loopback address space`.

### Start and open the local repository

From the repository root:

```bash
npm install
cp .env.example .env       # optional: add model and LangSmith keys
npm run studio
```

`npm run studio` uses the official JavaScript CLI (`langgraphjs dev`), starts the local Agent Server at `http://localhost:2024`, and opens:

```text
https://smith.langchain.com/studio?baseUrl=http://localhost:2024
```

Useful variants:

```bash
npm run studio:no-browser          # start the API + Studio URL without opening a browser
npm run studio:tunnel             # temporary Cloudflare tunnel if the hosted Studio cannot reach localhost
npm run studio:tunnel -- --no-browser
npm run studio:input              # print the effective default input JSON (with local defaults)
```

The tunnel flag downloads/runs `cloudflared`, prints the temporary tunnel URL, and uses it as Studio's `baseUrl` when browser opening is enabled. If Studio does not open automatically, use `https://smith.langchain.com/studio?baseUrl=<the-printed-tunnel-url>`. The tunnel is temporary and public; stop it when done.

When Studio reports that a domain is not allowed, use **Configure connection → Add to allowed domains → Add domain → Connect**. This applies to the temporary `trycloudflare.com` hostname used by the tunnel.

The Docker/Desktop alternative is to start **LangGraph Studio Desktop** and open this repository directory after Docker Desktop and docker-compose are running. That path is not required for the commands above and was not tested here because Docker is absent.

### Run a graph

In Studio, select graph **scheduler**, open the Input panel, and submit. The flat input form has the same fields as the validation schema; use **View Raw** to paste JSON:

```json
{
  "input": ["/data/Book A.md"],
  "outputRoot": "/data/output",
  "runId": "studio-run-1",
  "mode": "full",
  "concurrency": 4
}
```

`input` accepts one path or an array of Markdown files/directories. `<outputRoot>/<bookId>/` must exist unless `createMissingBookDirs` is true. Optional fields include `selectedBooks`, `fromStep`/`toStep`, `taskTypes`/`taskIds`, `modelAssignments`, `promptsDir`, `promptOverrides`, `taxonomy`, `chunk`, `knowledge`, `retry`, `force` and `createMissingBookDirs`.

**Optional local input defaults:** `data/studio-defaults.local.json` (gitignored) can supply input/outputRoot/runId/mode/selectedBooks/concurrency/modelAssignments/taxonomy/chunk/knowledge/retry/force/createMissingBookDirs. The server applies them when Studio fields are omitted. When input and outputRoot defaults are present, they become optional in Studio, so an empty Submit uses them. The hosted Studio form does **not** render these schema defaults, so it may look blank even though Submit will run. Run `npm run studio:input` to print the effective request (on macOS, pipe to `pbcopy` to paste into **View Raw**). Mode-specific fields (`fromStep`/`toStep`, `taskTypes`/`taskIds`) must stay empty for a full run. The file is machine-local and must not contain credentials. Set `ECL_STUDIO_DEFAULTS_FILE=0` to disable it. Reusing the same default `runId` resumes/completes that run; change it for a fresh trial.

### Inspect nodes and State

Use the right-hand thread history (the **Interact** view) for per-node State. The graph on the left shows topology; the thread rows on the right show the actual node executions. The **Trace** tab is the LangSmith trace when tracing is configured; without a LangSmith key, use **Interact** and the local State rows.

1. Submit a run or select an existing thread.
2. Use **Fit graph to view** to show the coordinator, the 15 task-type nodes and `finalize`.
3. In the right pane under `TURN 1`, click a node row, then expand its chevrons to inspect State keys. A node can appear more than once; each row is one execution/state update, and the previous row is its input State.
4. Use the thread detail slider (and **Pretty/JSON** when shown) to change the level of detail.
5. For the final result, expand `finalize`. It displays `mode`, `phase`, `runId`, `status`, `taskStatus`, `errors`, `lastTask`, `artifactPaths`, `bookStatus`/space indexes, `statistics`, `runConfig` and `invocation`.

| Node | Step | State to expand |
|---|---:|---|
| `coordinator` | routing | `pendingSends`, `finalizeNext`, `lastTask`, `taskStatus`, `errors`, `phase` |
| `cleanBook` | 1 | `artifactPaths`, `bookStatus`, `lastTask`, `errors` |
| `chunkBook` | 2 | `chunkIndex`, `artifactPaths`, `lastTask`, `errors` |
| `titleBook` | 3 | `chunkIndex`, `lastTask`, `errors` |
| `pairInit` | 5 | `pairIndex`, `lastTask`, `errors` |
| `knowledgeChunk` | 4 | `knowledgeIndex`, `lastTask`, `errors` |
| `questionChunk` | 4 | `questionIndex`, `lastTask`, `errors` |
| `basicDedupBook` | 4 | `questionIndex`, `lastTask`, `errors` |
| `pairScreen` | 5 | `pairIndex`, `lastTask`, `errors` |
| `pairRelation` | 5 | `pairIndex`, `knowledgeIndex`, `lastTask`, `errors` |
| `crossSynthesis` | 5 | `pairIndex`, `knowledgeIndex`, `lastTask`, `errors` |
| `crossQuestion` | 5 | `questionIndex`, `lastTask`, `errors` |
| `classifyQuestion` | 6 | `questionIndex`, `statistics`, `lastTask`, `errors` |
| `answerQuestion` | 7 | `questionIndex`, `lastTask`, `errors` |
| `thinkingQuestion` | 8 | `questionIndex`, `statistics`, `lastTask`, `errors` |
| `finalStatsQuestion` | 10 | `statistics`, `lastTask`, `errors` |
| `finalize` | finalization | Full final State (all fields above, plus `statistics`, `runConfig`, `invocation`) |

`lastTask` is only the most recent task executed by that node; `taskStatus` is cumulative. For all task payloads/results, inspect the durable run files:

```text
<outputRoot>/.langgraphy/runs/<runId>/tasks.json
```

Each task record has `worker`, `type`, `step`, `payload`, `status`, `attempts`, `error` and `result`. The Studio graph node name is the task `type`; `worker` remains the internal execution-group metadata. Filter by `type` (or by `worker`) to see every task belonging to that node. `logs/pipeline.log` has the step logs, and the actual produced files are under `<outputRoot>/<bookId>/langgraphy output/step ...` (plus `<outputRoot>/cross-book/langgraphy output/`).

For full LLM prompt/token/tool traces, set `LANGSMITH_API_KEY` in `.env` and restart Studio. Local graph execution and business State inspection work without it.

### Debug a failed task

1. Check the failed task in Studio State (`errors` and `lastTask`) and the node sequence on the graph.
2. Read the durable business evidence under `<outputRoot>/.langgraphy/runs/<runId>/`: `tasks.json`, `run-state.json`, `events.jsonl`, `logs/pipeline.log`, and the cache.
3. Retry with `mode: "task"` and `taskTypes` / `taskIds`, or use the Web Run Monitor / CLI task or resume modes.
4. Already-succeeded tasks are skipped by the worker guard during checkpoint replay and repeated full/resume invocation. An explicit `stage`/`task` invocation intentionally resets its selected scope. An in-flight task interrupted mid-run may be retried once, so its `attempts` can increase.

### Preserve and resume existing runs

- Studio manages its own thread checkpoint store under `.langgraph_api/`. The graph is compiled without a custom checkpointer, so the Agent Server and CLI/Web checkpointing do not conflict.
- Business persistence is unchanged: `tasks.json`, `run-state.json`, `manifest.json`, artifacts, cache, events and `run.lock` remain the source of truth.
- `studio-request.json` in the run directory keeps the sanitized Studio request as a rehydration fallback when a worker node resumes without a full checkpoint State.
- Reuse the Studio thread and submit the same run (or resume with no new input) to continue. Cancelling a Studio run releases the business lock, writes a `paused` run-state with `phase: "running"`, and leaves it resumable.
- A second Studio thread with the same `runId`, or a CLI process with the same run and output root, is rejected by the active-run/lock checks. Concurrent runs with different `runId`s on separate threads work.
- To deliberately rerun a completed step range or task type, submit `mode: "stage"` or `"task"` with the existing `runId` (or use the CLI/Web controls); the shared engine resets the selected tasks. Replaying/resuming an interrupted or time-traveled run uses the preserved Studio request/config and does not reset succeeded tasks.
- Graph-shape migration: a Studio thread paused while executing the earlier worker-group graph (`prepWorker`, `knowledgeWorker`, ...) cannot be resumed on the new task-type-node graph. Use a new `runId`; completed old runs remain inspectable.

### Differences from CLI/Web execution

| Aspect | LangGraph Studio | CLI / Web Control Center |
|---|---|---|
| Runtime | Official LangGraph Agent Server + hosted Studio UI | `WorkflowService` + local Web server / CLI |
| Checkpointer | Agent Server-owned (`.langgraph_api/`) | Per-invocation `MemorySaver` for the scheduler graph |
| Business state | Same `tasks.json`, `run-state.json`, manifest, artifacts, cache | Same files |
| Modes | `full`, `resume`, `stage`, `task` | `full`, `resume`, `stage`, `task`, `inspect` |
| Rerun control | New `runId`, task-mode input, or CLI/Web | New run, stage/task, Web Run Monitor |
| Recursion default | 100000 set on the compiled Studio graph | 100000 passed by the CLI |

See [docs/langgraph-studio.md](docs/langgraph-studio.md) for the detailed verified workflow and troubleshooting.

## 5. CLI usage

```bash
# CLI directly
npm run cli -- --help
npm run cli -- --list-models

# full run
npm run cli -- --mode full \
  --input "/data/Book A.md" \
  --output-root "/data/output" \
  --run-id run-001

# resume or inspect
npm run cli -- --mode resume --run-id run-001 --output-root "/data/output"
npm run cli -- --mode inspect --run-id run-001 --output-root "/data/output"
```

The same commands can be called directly as `node src/cli.js ...`.

Modes:

| Mode | Meaning |
|---|---|
| `full` | Start a run, or continue an existing run by resetting failed/blocked tasks |
| `stage` | Run a step range, e.g. `--from-step 7 --to-step 9` or `--stage 4-5` |
| `task` | Run a task type or selected task IDs (`--node`, `--task-id`) |
| `resume` | Continue an existing run, resetting failed/blocked tasks |
| `inspect` | Read status and failures without acquiring the run lock |

## 6. Inputs, books and outputs

An input Markdown file's stem is the book ID:

```text
/data/input/Book A.md  ->  /data/output/Book A/
```

The directory `/data/output/Book A/` must exist unless `run.createMissingBookDirs` is enabled. A folder input is scanned recursively for `.md` files; duplicate book stems are rejected.

Book output:

```text
<outputRoot>/<BookId>/langgraphy output/
  step 01-clean/<runId>/
  step 02-chunking/<runId>/
  step 03-titles/<runId>/
  step 04-knowledge-questions/<runId>/
  step 05-cross-chunks/<runId>/
  step 07-answer/<runId>/
  step 08-thinking/<runId>/
  step 09-thinking-validation/<runId>/
  step 10-final-statistics/<runId>/
  overview.md
  overview-cross-chunks.md
  statistics/statistics.json
  statistics/*.svg
```

Step 6 classification updates question records in the step 04 question artifacts; it does not create a separate step 06 directory.

Cross-book canonical records:

```text
<outputRoot>/cross-book/langgraphy output/
```

Run state and task state:

```text
<outputRoot>/.langgraphy/runs/<runId>/
  manifest.json
  run-state.json
  tasks.json
  events.jsonl
  control.json        (pause/stop request)
  run.lock
  cache/
  logs/
  tmp/
```

## 7. Model configuration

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

## 8. Web Control Center pages

The Web Control Center is a local single-page application served by the Node.js backend. It uses the same `WorkflowService` as the CLI; it does not run the CLI as a child process.

Navigation:

- **Dashboard** — latest completed run, active runs, real artifact counts and recent failures.
- **Workflow / Run Plan Preview** — deterministic preflight: books, estimated chunks, exact pair count, task-type estimates, models, warnings and readiness.
- **Workflow / Workflow Graph** — type-level logical graph plus the run-instance dependency DAG from `tasks.json`; filters, context nodes and instance status/wait/blocked diagnostics. Type nodes include inputs, outputs, model roles, prompts, toggles, retry policy and task counts; node colors follow the selected run's task states.
- **Configuration** — Input & Books, Chunk Settings, Knowledge Settings, Question Settings, Cross-chunk Settings.
- **LLM Models** — registry, connection test, default model.
- **Model Assignments** — role-to-model mapping with a “use for all roles” action.
- **Prompts** — view/edit/reset/import/export with content-hash versions; optional batch and save-time LangSmith Prompt Hub sync. Runtime pipeline prompts from q-a/qa-r and Basic dedup are shown read-only.
- **Taxonomy** — select bundled or imported JSON taxonomy/content-types files.
- **Runs** — Active Runs, Run History and Run Monitor (pause, resume, stop, retry failed, run selected tasks, task details, logs, live SSE).
- **Artifacts** — Chunks, Knowledge Points, Questions (Basic/Single/Counterexample Single/Cross), Answers, Thinking and Overview.
- **Statistics** — per-book and overall statistics, classification, lengths, charts.
- **System** — Environment, Logs and About.

The Web API is under `/api/*`; run events are available at `GET /api/runs/:runId/events` using Server-Sent Events. The backend binds to `127.0.0.1` by default.

## 9. Security and file access

The Web API only reads/writes paths inside the configured allowed roots. By default these are the repository root and the server's working directory. Add local data roots explicitly:

```bash
ECL_ALLOWED_ROOTS="/data/books:/data/output" npm run web
```

Other safeguards:

- non-loopback binding requires `ECL_WEB_TOKEN`;
- API authentication accepts `Authorization: Bearer ...`, `X-Web-Token`, or a `token` query parameter (needed for SSE and chart/image URLs);
- JSON request body size limit (default 1 MiB);
- model keys are write-only and stored with owner-only permissions when entered through the Web;
- artifacts and overviews are read through run manifests, not arbitrary filesystem paths;
- the overview iframe is sandboxed and rendered from workflow output files;
- errors and logs are redacted for common secret patterns.
- LangGraph Studio's input schema never accepts model API keys; Studio runs use the same local model registry/environment keys as the CLI/Web. `langgraph.json`, `.env` and `.langgraph_api/` are not committed/shareable credential stores.
- The Studio Agent Server is a local development server. `npm run studio:tunnel` deliberately exposes it through a temporary public Cloudflare tunnel; use it only while debugging, do not expose it on an untrusted network, and stop it when finished.

This is a local scientific tool. It does not provide multi-tenant isolation or enterprise authentication.

## 10. Run lifecycle, pause and recovery

The CLI, Web and LangGraph Studio all write the same business run files. A run started by one entry point can be inspected by the others.

- **Pause** writes `control.json`; the coordinator stops dispatching new tasks after in-flight tasks finish and the run status becomes `paused`.
- **Resume** clears the control file and continues pending work without rerunning succeeded tasks.
- **Stop** requests no further dispatch, preserves unfinished tasks, and records `stopped`.
- **Retry Failed** resets failed/blocked tasks and continues; pending tasks may also continue.
- **Run selected tasks** uses the task scheduler on specific task IDs.
- **Studio cancellation** releases the business lock and writes `paused` run-state with `phase: "running"`; the Studio thread/run can be resumed without rerunning tasks that already succeeded.
- The active Studio run request is also stored as `<runDir>/studio-request.json` so a restarted Studio server can rehydrate worker nodes when the checkpoint State lacks the full input.
- **Studio concurrency** is guarded by both the in-process runtime registry and the durable `run.lock`: a second Studio thread with the same `runId`, or a CLI process using the same run/output root, is rejected while the run is active.

Stage/task reruns that regenerate knowledge, question or pair IDs do not perform the artifact cleanup used by `--override`. For re-extraction, re-chunking or re-pairing, prefer a new run or the `chunks`/`knowledge` override path.

## 11. Caching, model roles and run snapshots

- LLM cache keys include role, prompt, model, temperature, max tokens and task-attempt salt.
- Validation LLM calls bypass the cache so format/value retries can obtain a fresh result.
- Every run writes a manifest with input files, books, model assignments, prompt hashes, taxonomy version, chunk/knowledge settings, concurrency and retry policy.
- API keys are never written to the manifest.
- Changing global settings does not modify an already-started run's manifest.
- The scheduler worker skips already-terminal tasks. Repeated full/resume Studio invocation and replay from an earlier Studio checkpoint therefore do not re-execute already-succeeded expensive tasks; an explicit `stage`/`task` invocation resets its selected scope. An in-flight task interrupted mid-run may retry (its `attempts` can increase).

## 12. Tests

```bash
npm test                 # 29 tests: legacy + workflow + Studio graph + Web API
npm run test:workflow    # scheduler-v2 unit and end-to-end tests
npm run test:web         # Web API integration tests
npm run test:browser     # Playwright Core + installed Chrome
npm run test:studio      # official LangGraph CLI: graph load, schema, run, replay, cancel, concurrency, locks
npm run test:standalone  # copied repo: npm install + its own npm test + CLI + Web
npm run test:legacy      # old six-stage tests
```

Current verification:

- `npm test`: **29 passed**; the mock end-to-end and retry tests cover counterexample generation, dedicated construction retry, no-meta question checks, answerer prompt isolation, final QA detection evaluation, and overview/statistics counters; the runtime dependency graph has unit, Web API, browser and runtime-vs-`EDGE_SPECS` consistency coverage; LangSmith prompt sync has template, hash-skip, forced-update and disabled-mode coverage;
- `npm test` Studio schema/request probe: local-defaults loading is exercised in an isolated child process; the normal/test Studio graph schema remains `required: ["input", "outputRoot"]` when defaults are disabled;
- `npm run test:studio`: **1 passed** against the official JavaScript LangGraph CLI (real graph nodes/edges, input schema, new thread, task-mode selected rerun, repeated invocation, checkpoint replay, cancellation/resume, concurrent runs, duplicate-run rejection and CLI lock rejection);
- Playwright browser smoke: **1 passed**;
- standalone copy smoke: **passed** with no sibling projects (29 tests: 26 pass, 3 sibling-only skips; CLI `finalQA: 3`, including the default counterexample branch);
- post-Studio-refactor CLI real LLM smoke: **27/27 tasks**, 5 final QA from one chapter;
- post-Studio-refactor Studio API real LLM smoke: **31/31 tasks**, 6 final QA, no errors;
- counterexample real LLM smoke: `ce-real-001` (CLI full run, default counterexample settings, real DeepSeek) completed **39/39 tasks, 8 final QA**; 2 counterexample Single questions were generated, both detected by q-a Stage 2 and by the post-answer judge, with final QA/overview/statistics counters consistent;
- LangSmith Prompt Hub upload: 31 public prompts uploaded under the `ecl-` prefix; the first batch synced 30 and skipped the already-synced `answer-format`, a rerun skipped all 31 by content hash, and visibility was then changed to public for all 31;
- local Studio defaults direct-run smoke: `studio-ui-verify-001` with only a `runId` override used the default input/outputRoot/taxonomy/chunk/knowledge/retry settings (and resolved the current 23 model role assignments) and completed **23/23 tasks, 4 final QA, no errors**; the Agent Server schema showed `required: []` and Studio's empty form had **Submit** enabled;
- task-node graph refactor: Studio now exports `coordinator` + all 15 task-type nodes + `finalize` (17 substantive nodes). `npm test` and `npm run test:studio` assert the task nodes and conditional routes; no `prepWorker`/`qaWorker`-style group nodes remain. Real run `studio-tasknode-verify-001` completed **31/31 tasks, 6 final QA, no errors**;
- Studio UI manual verification through the official CLI and a temporary tunnel: the real coordinator/workers/finalize graph loaded, an input form run (`studio-ui-001`) completed with 15 succeeded tasks, and finalize State showed `phase: finalized`, `status: completed`, `errors: []`;
- Web API tests cover config, model CRUD/test, assignments, prompt save/reset, input scan, preview, run start, pause/resume, SSE, selected-task rerun, artifacts, overview, statistics and CLI-shared state.

Runs through `studio-ui-verify-001` used the previous 7-node worker-group graph. `studio-tasknode-verify-001` is the current task-type-node graph.

See [docs/verification.md](docs/verification.md) for details and honest scope limits.

## 13. Troubleshooting

**No usable model**: run `npm run cli -- --list-models`; ensure an API key is set through the environment or the Web model registry. A model with no key can still be selected by `auto` if it is the only usable model, but real calls will fail.

**Book directory not found**: create `<outputRoot>/<input-stem>/` or enable `run.createMissingBookDirs`. Web users can do this on Input & Books.

**Web preview not ready**: check the Run Plan errors and warnings. Inputs must be Markdown, output paths must be inside `ECL_ALLOWED_ROOTS`, taxonomy must validate, required prompts must load, and at least one usable model must exist.

**Port already in use**: choose another `--port` or `ECL_WEB_PORT`.

**Remote access is refused**: non-loopback binding without a token is rejected by design. Set `ECL_WEB_TOKEN` and send it as `Authorization: Bearer ...` / `X-Web-Token` (browser prompt).

**Run locked**: another process is using the same `runId`. Check `run.lock` in the run directory; stale locks are detected by PID.

**A rerun duplicates old records**: stage/task mode does not clean every regenerated-ID artifact. Use a fresh `runId` or `--override`.

**Legacy path fails without siblings**: the legacy six-stage path still expects the old sibling workspace. It is not part of the standalone runtime.

**Studio says "Failed to fetch" / "Permission was denied ... loopback"**: a public HTTPS Studio page is being blocked from reaching `localhost` by Private Network Access. Use `npm run studio:tunnel`, then add the generated `trycloudflare.com` domain in Studio's **Configure connection → Add to allowed domains**. The tunnel is temporary and public; stop it when finished.

**Studio says "Domain not allowed"**: open **Configure connection**, choose **Add to allowed domains**, confirm **Add domain**, then click **Connect**.

**Studio shows "Not seeing LangSmith runs? ... API key is missing"**: this only affects LangSmith run history/tracing. The local Agent Server can still load and inspect the graph and business State. Add `LANGSMITH_API_KEY` to `.env` and restart Studio for full prompts/token/tool traces.

**Studio Input looks empty but Submit is enabled**: the hosted Studio form does not render JSON-schema defaults. If `data/studio-defaults.local.json` supplies input/outputRoot, the server applies the defaults on an empty Submit. Use **View Raw** or `npm run studio:input` to inspect/paste the effective request. The Input history arrows only remember inputs typed into the form; an empty submit stores an empty history entry because defaults are applied server-side.

**A repeated trial seems to finish instantly**: the default `runId` was already used and is completed. Change `runId` for a fresh run, or use the thread's rerun controls.

**Studio `GraphRecursionError`**: the compiled Studio graph sets a default recursion limit of 100000 for the scheduler's coordinator/worker supersteps. If you supply a lower `config.recursion_limit` through the API, raise it for full runs.

**Studio Desktop / Docker issues**: start Docker Desktop 4.24+ and ensure docker-compose 2.22+ is available before opening the Desktop app or running `langgraph up`. The `npm run studio` path in this repository does not require Docker.

## 14. Documentation map

- [Standalone dependency audit](docs/standalone-dependency-audit.md)
- [Migration sources](docs/migration-sources.md)
- [Third-party notices](THIRD_PARTY_NOTICES.md)
- [Verification record](docs/verification.md)
- [Workflow architecture / contracts](docs/workflow-v2.md)
- [LangGraph Studio guide, verified behavior and troubleshooting](docs/langgraph-studio.md)
- [LangGraph Studio screenshot](docs/langgraph-studio.png)
- [Workflow diagram SVG](docs/workflow.svg)
- [Legacy six-stage diagram](docs/workflow-v1.png)
- [Historical project integration audit](docs/project-integration-audit.md)
- [Historical project interfaces](docs/project-interfaces.md)

# LangGraph Studio integration

This repository loads its real ten-step scheduler through the official JavaScript LangGraph CLI and Agent Server. Studio shows the actual Coordinator, `prepWorker`, `knowledgeWorker`, `questionWorker`, `crossWorker`, `qaWorker` and `finalize` nodes, the conditional routing edges, and the dynamic `Send` task dispatch.

![LangGraph Studio with the real scheduler graph and finalized State](langgraph-studio.png)

## 1. Files

| File | Purpose |
|---|---|
| `langgraph.json` | Registers `scheduler` at `./src/studio/graphs.js:scheduler` |
| `src/studio/graphs.js` | Exports the compiled scheduler graph and Studio lifecycle instrumentation |
| `src/studio/studio-input.js` | Validates/normalizes the flat Studio input and maps it to shared engine options |
| `src/studio/studio-config.js` | Graph schema options and interrupted-run detection |
| `src/studio/studio-runtime.js` | Lazy runtime initialization, rehydration, run lock/checkpoint-lifecycle cleanup |
| `src/workflow/engine/state.js` | StateSchema workflow channels and the validated `StudioInput` schema |
| `src/workflow/engine/graph.js` | Shared node bodies and real scheduler graph builder |
| `src/workflow/engine/engine.js` | Shared `createRunSession` / finalization / failure services |
| `data/studio-defaults.local.json` (gitignored, optional) | Machine-local Studio input defaults applied by the input schema |
| `scripts/studio-defaults.js` | `npm run studio:input`: prints the effective request with local defaults |

The Studio entry does **not** wrap `runWorkflow()` in one node. It calls the same node factories and handler map used by the CLI/Web scheduler graph.

## 2. Prerequisites

- Node.js >= 20.
- `npm install` from the repository root (installs `@langchain/langgraph-cli` as a dev dependency).
- Local model configuration or environment API keys, the same as CLI/Web.
- A browser that can reach the hosted Studio UI.
- Optional: a LangSmith API key for run history and full LLM/tool traces. The local graph and business state can be inspected without it; Studio shows a warning.
- **Docker Desktop 4.24+ and docker-compose 2.22+** are required only for the LangGraph Studio Desktop app and `langgraph up`. They are not required for `npm run studio` / `langgraph dev`. Docker was not installed in the verification environment, so the Desktop execution path was not tested.

Dependency note: `npm audit --omit=dev` reports 0 vulnerabilities. The full audit currently reports dev-only advisories in the official `@langchain/langgraph-cli` transitive `extract-zip` / `create-langgraph` chain (no fix available in CLI 1.10.2). That CLI is a development dependency and is not used by the CLI/Web runtime.

## 3. Install and start

```bash
cd earth-corpus-langraphy
npm install
cp .env.example .env       # optional keys
npm run studio
```

`npm run studio` executes the official CLI:

```bash
langgraphjs dev
```

It starts the local Agent Server at `http://localhost:2024` (loopback) and opens:

```text
https://smith.langchain.com/studio?baseUrl=http://localhost:2024
```

The graph ID is `scheduler`.

Headless startup:

```bash
npm run studio:no-browser
```

### If the hosted Studio cannot reach loopback

Chrome can block a public HTTPS Studio page from fetching `http://localhost` because of Private Network Access:

```text
Failed to fetch
Permission was denied for this request to access the `loopback` address space.
```

Use the official tunnel flag:

```bash
npm run studio:tunnel
```

This downloads/runs `cloudflared`, creates a temporary `trycloudflare.com` HTTPS endpoint for the local Agent Server, and prints the tunnel URL. In a browser-enabled run the CLI opens Studio with that endpoint; otherwise manually open `https://smith.langchain.com/studio?baseUrl=<the-printed-tunnel-url>`. The domain must be allowed in Studio:

1. **Configure connection**
2. **Add to allowed domains**
3. **Add domain**
4. **Connect**

The tunnel is temporary, public and account-less. Use it only while debugging and stop the process afterwards. It requires outbound network access.

### Studio Desktop / Docker

If you prefer the Desktop app:

1. Install and start Docker Desktop 4.24+.
2. Ensure `docker compose version` is 2.22.0+.
3. Start **LangGraph Studio Desktop** and open this repository directory.
4. Use the same `langgraph.json` and graph ID `scheduler`.

`npx @langchain/langgraph-cli up` also uses Docker and a LangSmith key for local development; see the official CLI documentation. This path was not executed here.

## 4. Input schema and running a graph

Studio's flat input schema is:

```json
{
  "input": ["/data/Book A.md"],
  "outputRoot": "/data/output",
  "runId": "studio-run-1",
  "mode": "full",
  "concurrency": 4
}
```

Required fields (unless local defaults supply them, see below):

- `input`: one Markdown file/folder path or an array of paths;
- `outputRoot`: output root containing `<bookId>/` directories.

Optional fields:

- `runId`, `mode` (`full`, `resume`, `stage`, `task`);
- `selectedBooks`;
- `fromStep`, `toStep`;
- `taskTypes`, `taskIds`;
- `concurrency`;
- `modelAssignments`;
- `promptsDir`, `promptOverrides`;
- `taxonomy` (path or `{path, contentTypes}`);
- `chunk`, `knowledge`;
- `retry` (`maxTaskAttempts`, `maxValidationRetries`, and per-section values);
- `force`, `createMissingBookDirs`.

No model API keys are accepted in the input schema. Models come from `data/models.local.json` / environment keys, exactly as in the CLI and Web.

In Studio, use **View Raw** to paste the JSON, then **Submit**. A successful run creates a thread; use **Interact** and **Trace** to follow coordinator/worker execution and state changes.

### Optional local input defaults

The hosted Studio Input form starts empty and does not render JSON-schema defaults. The server can still apply local defaults when a field is omitted from a submission.

Create the gitignored file `data/studio-defaults.local.json` (or point `ECL_STUDIO_DEFAULTS_FILE` at another file) with the same fields as Studio input, for example:

```json
{
  "input": ["/Users/me/books/Book A.md"],
  "outputRoot": "/Users/me/books-output",
  "runId": "studio-try-001",
  "mode": "full",
  "selectedBooks": ["Book A"],
  "concurrency": 4,
  "promptOverrides": {},
  "createMissingBookDirs": true
}
```

Behaviour:

- when both `input` and `outputRoot` defaults are valid, they are removed from Studio's `required` list, so an empty Submit is accepted and the server fills the defaults;
- the hosted Input form can therefore look blank while **Submit** is enabled and executes the default request;
- click **View Raw** to inspect/paste values, or run `npm run studio:input` to print the effective request (on macOS, `npm run studio:input | pbcopy` copies it);
- defaults are read when the graph module loads; after editing the file, restart/hot-reload Studio and refresh the browser;
- `fromStep`/`toStep`, `taskTypes` and `taskIds` are mode-specific. Do not set them in a `full` run; use View Raw and the matching `mode` when needed;
- `ECL_STUDIO_DEFAULTS_FILE=0` disables local defaults (the test suite uses this isolation);
- this file is machine-local and must not contain credentials. Model keys stay in `.env` or `data/models.local.json`.

The server applies these defaults to the run state, so the thread/run will show the effective input even though the form looked empty.

If the default `runId` is already completed, submitting the same default resumes/completes that run instead of doing fresh work. Change `runId` for a new trial.

## 5. Inspecting nodes and State

Use the right-hand thread history (the **Interact** view) for per-node State. The graph shows topology; the thread rows show actual node executions. The **Trace** tab is the LangSmith trace when tracing is configured; without a LangSmith key, use **Interact** and the local State rows.

1. Submit a run or select an existing thread.
2. Use **Fit graph to view** to see `coordinator`, `prepWorker`, `knowledgeWorker`, `questionWorker`, `crossWorker`, `qaWorker` and `finalize` plus their conditional edges.
3. Under `TURN 1`, click a node row and expand its chevrons. A node can appear multiple times; each entry is one execution/state update, and the preceding entry is its input State.
4. Use the thread detail slider and **Pretty/JSON** (when shown) to change the rendering.
5. Expand `finalize` for the final State: `mode`, `phase`, `runId`, `status`, `taskStatus`, `errors`, `lastTask`, `artifactPaths`, `bookStatus`, indexes, `statistics`, `runConfig` and `invocation`.

| Node | Task types it runs (step) | State to expand |
|---|---|---|
| `coordinator` | Routing and dynamic `Send` dispatch | `pendingSends`, `finalizeNext`, `lastTask`, `taskStatus`, `errors`, `phase` |
| `prepWorker` | `cleanBook` (1), `chunkBook` (2), `titleBook` (3), `pairInit` (5) | `stageStatus`, `artifactPaths`, `bookStatus`, `chunkIndex`, `lastTask`, `errors` |
| `knowledgeWorker` | `knowledgeChunk` (4) | `knowledgeIndex`, `lastTask`, `errors` |
| `questionWorker` | `questionChunk` (4), `basicDedupBook` (4) | `questionIndex`, `lastTask`, `errors` |
| `crossWorker` | `pairScreen`, `pairRelation`, `crossSynthesis`, `crossQuestion` (5) | `pairIndex`, `knowledgeIndex`, `questionIndex`, `lastTask`, `errors`; only rows when pairs exist |
| `qaWorker` | `classifyQuestion` (6), `answerQuestion` (7), `thinkingQuestion` (8), `finalStatsQuestion` (10) | `questionIndex`, `statistics`, `lastTask`, `errors` |
| `finalize` | Finalization and statistics | Full final State |

`lastTask` is the most recent task executed by that worker; `taskStatus` is cumulative. For every task's payload and result, inspect:

```text
<outputRoot>/.langgraphy/runs/<runId>/tasks.json
```

Each task record contains `worker`, `type`, `step`, `payload`, `status`, `attempts`, `error` and `result`; filter by `worker` or `type` to view one node's tasks. `logs/pipeline.log` contains step logs, and produced artifacts are under `<outputRoot>/<bookId>/langgraphy output/step ...` and `<outputRoot>/cross-book/langgraphy output/`.

For LLM prompt/token/tool traces, add `LANGSMITH_API_KEY` to `.env` and restart Studio. Without it, the local graph and State remain inspectable; Studio shows a warning that LangSmith runs are not visible.

## 6. Debugging a failed task

1. In Studio State, inspect `errors` and `lastTask`.
2. Inspect the node trace and its State update.
3. Inspect the durable run directory:

```text
<outputRoot>/.langgraphy/runs/<runId>/
  tasks.json
  run-state.json
  manifest.json
  events.jsonl
  logs/pipeline.log
  cache/
  run.lock
  studio-request.json
```

4. Fix the input/model/prompt and retry through Studio with `mode: "task"`, `taskTypes` and/or `taskIds`, or use the Web Run Monitor / CLI `task` or `resume` modes.

Already-succeeded tasks are skipped by the worker terminal-task guard. Replaying a completed checkpoint or repeating a Studio invocation in `full`/`resume` mode does not re-execute finished expensive tasks. An explicit `stage`/`task` invocation intentionally resets its selected scope. A task that was in flight when the run was cancelled may be retried; its `attempts` can increase.

## 7. Persistence, cancellation, replay and locks

### Studio checkpointing and business persistence

The compiled Studio graph is constructed with **no** checkpointer. The Agent Server installs its own checkpointer under `.langgraph_api/`. This avoids conflicting with the CLI/Web per-invocation `MemorySaver`.

The business persistence layer remains unchanged and authoritative:

- `tasks.json`: task dependency/status/attempts;
- `run-state.json`: business run status/phase/summary;
- `manifest.json`: input/config/model/prompt/taxonomy snapshot;
- artifact files and LLM cache;
- `events.jsonl` and `logs/pipeline.log`;
- `run.lock` for cross-process run exclusion.

`studio-request.json` stores the sanitized Studio input as a fallback for worker-node rehydration when the checkpoint State does not carry the full input.

### Cancellation and resume

When a Studio run is cancelled, the graph stream wrapper releases the business run lock and writes:

```json
{
  "status": "paused",
  "phase": "running",
  "control": "interrupted"
}
```

The same thread can then be resumed. The runtime manager rehydrates from the checkpoint State and task store, with `studio-request.json` as the worker-node fallback. Already-succeeded tasks are not rerun; unfinished/in-flight tasks continue.

### Review and replay

Reusing the same thread and submitting again (or resuming from the thread state) continues from the durable task store. Replaying from an earlier checkpoint is detected through the checkpoint configuration; it reuses the existing runtime/business task state instead of restarting expensive work.

A completed run can be deliberately rerun for a step range or task type by submitting `mode: "stage"` / `"task"` with the existing `runId`; the shared engine resets the selected tasks. This is distinct from resuming/replaying an interrupted or time-traveled run, which uses the preserved request and does not reset succeeded tasks.

### Concurrency and locks

- Two independent Studio threads with different `runId`s can run concurrently.
- A second Studio thread with the same `runId` is rejected while the first is active.
- A CLI process using the same `runId` and output root is rejected by the durable `run.lock`.
- The same run is readable from the CLI/Web run files and APIs; CLI `--mode inspect` was verified against a Studio-created run. `mode: "inspect"` is a CLI/Web feature (the Studio input mode set is `full`/`resume`/`stage`/`task`).

### Recursion limit

The scheduler graph executes many coordinator/worker supersteps. The compiled Studio graph sets a default `recursionLimit` of **100000**. If an API caller supplies an explicit lower `config.recursion_limit`, the caller must raise it for full runs.

## 8. CLI/Web differences

| Aspect | LangGraph Studio | CLI / Web Control Center |
|---|---|---|
| Entry | Official `langgraphjs dev` Agent Server + hosted Studio UI | `WorkflowService` + local Web server / CLI |
| Checkpoint | Agent Server `.langgraph_api/` | Per-invocation `MemorySaver` |
| Business state | Same durable files | Same durable files |
| Modes | `full`, `resume`, `stage`, `task` | `full`, `resume`, `stage`, `task`, `inspect` |
| UI | Studio graph/trace/State | Web Control Center pages + REST/SSE |
| Model keys | Local registry/env | Local registry/env |

The scheduler graph, handlers, task store, cache, run lock and persistence are shared; Studio does not replace or simplify the workflow.

## 9. Actual verification

The repository tests and manual checks recorded:

| Check | Result |
|---|---|
| `npm test` | 27 passed (12 legacy + 8 workflow + 3 Studio graph/engine + 4 Web API) |
| `npm run test:studio` | 1 passed against the official JavaScript LangGraph CLI |
| `npm run test:standalone` | 27 tests in the no-sibling copy: 24 passed, 3 sibling-only legacy skips |
| Real CLI LLM run after Studio refactor | `real-studio-refactor-001`: 27/27 tasks, 5 final QA |
| Real Studio API LLM run | `studio-real-002`: 31/31 tasks, 6 final QA, no errors |
| Studio UI via official CLI + tunnel | Graph loaded; `studio-ui-001` run completed with 15 succeeded tasks; finalize State showed `phase: finalized`, `status: completed`, `errors: []` |
| Local Studio input defaults | `npm run studio:input` printed the effective default request; Agent Server schema showed `required: []`; Studio Input/OutputRoot were Optional and Submit enabled |
| Real Studio direct run with local defaults | `studio-ui-verify-001`, with only a `runId` override, completed **23/23 tasks, 4 final QA, no errors** |

The `npm run test:studio` test starts a fresh Agent Server with a local model, verifies:

- the graph contains the real coordinator, all five workers and finalize;
- conditional edges exist for every worker and finalize;
- the sample input schema has required `input`/`outputRoot` when local defaults are disabled (`ECL_STUDIO_DEFAULTS_FILE=0`) and the documented fields;
- a new Studio thread runs successfully;
- Studio task mode re-executes only the selected task type on a completed run (unrelated succeeded tasks keep their finished timestamps);
- repeated `full` invocation does not re-execute succeeded tasks;
- replay from an earlier checkpoint does not duplicate execution;
- cancellation releases the lock and resumes to completion;
- two independent Studio threads run concurrently;
- a duplicate `runId` is rejected, and a concurrent CLI process is rejected by the run lock.

The verification environment had no Docker installed. The no-Docker `langgraph dev` path was tested; Studio Desktop / `langgraph up` was not. The no-key Studio UI loaded (through the temporary tunnel in Chrome) and ran locally but showed the expected LangSmith warning; full LangSmith traces require `LANGSMITH_API_KEY`.

## 10. Troubleshooting

**`Failed to fetch` / loopback permission denied**: use `npm run studio:tunnel` and add the temporary tunnel domain to Studio's allowed domains.

**Domain not allowed**: Configure connection → Add to allowed domains → Add domain → Connect.

**Missing LangSmith key warning**: set `LANGSMITH_API_KEY` in `.env` and restart for traces; local graph/State inspection does not require it.

**GraphRecursionError**: the Studio graph defaults to 100000. Do not supply a lower explicit `config.recursion_limit` for a full run.

**Book directory not found**: create `<outputRoot>/<bookId>/` or set `createMissingBookDirs: true`.

**Input looks empty while Submit is enabled**: the hosted Studio form does not render schema defaults. Local defaults are applied server-side. Use **View Raw** or `npm run studio:input` to see the effective request.

**Repeated trial finishes immediately**: the default `runId` already has a completed run; change `runId` or rerun from the thread.

**Run locked**: the same `runId` is active in another Studio thread/process. Use a different `runId`, wait for completion, or resume from the existing Studio thread.

**Docker errors for Studio Desktop / `langgraph up`**: upgrade Docker Desktop to 4.24+ and docker-compose to 2.22.0+, then start Docker Desktop.

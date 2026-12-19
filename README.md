# earth-corpus-langraphy

**A standalone LangGraph.js scientific corpus workflow with a local Web Control Center.**

This repository turns one or more Markdown books into traceable scientific knowledge points, Basic/Single/Cross questions, classified final QA, answers, thinking sections, statistics, charts and two- or three-column overviews.

The workflow is a dependency-aware task scheduler, not a linear chain:

1. Markdown cleaning.
2. Chapter-aware chunking.
3. Deterministic title assignment.
4. Single-chunk branch: windowed knowledge extraction → value → format/source check → Basic + Single questions → value → format/leakage check → Basic-only dedup.
5. Cross-chunk branch: exhaustive chunk pairing → title screening → wait for both chunk knowledge sets → relation/variable analysis → cross synthesis → value/format → cross questions → value/necessity/format.
6. Question classification and basic statistics (at most 2 L1 + 2 L2).
7. Per-question Answer generation.
8. Per-question Thinking generation.
9. Thinking validation.
10. Final length statistics, per-book/overall statistics and overviews.

![scheduler v2 workflow](docs/workflow.png)

The ten-stage implementation is preserved from the scheduler-v2 refactor. Its business modules, prompts and taxonomy are now bundled in this repository; no sibling project is required at runtime.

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

`npm start` with CLI flags (for example `npm start -- --help`, `npm start -- --list-models`, `npm start -- --mode full ...`) is forwarded to the CLI for compatibility with the previous entry point. Web-only flags (`--port`, `--host`, `--token`) also start the Web Control Center. Web startup is `npm start` with no arguments, `npm start -- --port ...`, or `npm run web`.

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

## 5. Inputs, books and outputs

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

## 7. Web Control Center pages

The Web Control Center is a local single-page application served by the Node.js backend. It uses the same `WorkflowService` as the CLI; it does not run the CLI as a child process.

Navigation:

- **Dashboard** — latest completed run, active runs, real artifact counts and recent failures.
- **Workflow / Run Plan Preview** — deterministic preflight: books, estimated chunks, exact pair count, task-type estimates, models, warnings and readiness.
- **Workflow / Workflow Graph** — graph generated from backend task metadata and dependencies; node details include inputs, outputs, model roles, prompts, toggles, retry policy and task counts. Node colors follow the selected run's task states.
- **Configuration** — Input & Books, Chunk Settings, Knowledge Settings, Question Settings, Cross-chunk Settings.
- **LLM Models** — registry, connection test, default model.
- **Model Assignments** — role-to-model mapping with a “use for all roles” action.
- **Prompts** — view/edit/reset/import/export with content-hash versions. Runtime pipeline prompts from q-a/qa-r and Basic dedup are shown read-only.
- **Taxonomy** — select bundled or imported JSON taxonomy/content-types files.
- **Runs** — Active Runs, Run History and Run Monitor (pause, resume, stop, retry failed, run selected tasks, task details, logs, live SSE).
- **Artifacts** — Chunks, Knowledge Points, Questions (Basic/Single/Cross), Answers, Thinking and Overview.
- **Statistics** — per-book and overall statistics, classification, lengths, charts.
- **System** — Environment, Logs and About.

The Web API is under `/api/*`; run events are available at `GET /api/runs/:runId/events` using Server-Sent Events. The backend binds to `127.0.0.1` by default.

## 8. Security and file access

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

This is a local scientific tool. It does not provide multi-tenant isolation or enterprise authentication.

## 9. Run lifecycle, pause and recovery

The CLI and Web both write the same run files. A run started by one entry point can be inspected by the other.

- **Pause** writes `control.json`; the coordinator stops dispatching new tasks after in-flight tasks finish and the run status becomes `paused`.
- **Resume** clears the control file and continues pending work without rerunning succeeded tasks.
- **Stop** requests no further dispatch, preserves unfinished tasks, and records `stopped`.
- **Retry Failed** resets failed/blocked tasks and continues; pending tasks may also continue.
- **Run selected tasks** uses the task scheduler on specific task IDs.

Stage/task reruns that regenerate knowledge, question or pair IDs do not perform the artifact cleanup used by `--override`. For re-extraction, re-chunking or re-pairing, prefer a new run or the `chunks`/`knowledge` override path.

## 10. Caching, model roles and run snapshots

- LLM cache keys include role, prompt, model, temperature, max tokens and task-attempt salt.
- Validation LLM calls bypass the cache so format/value retries can obtain a fresh result.
- Every run writes a manifest with input files, books, model assignments, prompt hashes, taxonomy version, chunk/knowledge settings, concurrency and retry policy.
- API keys are never written to the manifest.
- Changing global settings does not modify an already-started run's manifest.

## 11. Tests

```bash
npm test                 # 24 tests: legacy + workflow + Web API
npm run test:workflow    # scheduler-v2 unit and end-to-end tests
npm run test:web         # Web API integration tests
npm run test:browser     # Playwright Core + installed Chrome
npm run test:standalone  # copied repo: npm install + its own npm test + CLI + Web
npm run test:legacy      # old six-stage tests
```

Current verification:

- `npm test`: **24 passed**;
- Playwright browser smoke: **1 passed**;
- standalone copy smoke: **passed** with no sibling projects;
- post-migration real LLM smoke: **39/39 tasks**, 8 final QA from one chapter;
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
- [Legacy six-stage diagram](docs/workflow-v1.png)
- [Historical project integration audit](docs/project-integration-audit.md)
- [Historical project interfaces](docs/project-interfaces.md)

# Verification record

Date: 2026-12-20. Environment: Node.js 24.21.0, LangGraph.js 1.8.1, `@langchain/langgraph-cli` 1.10.2, macOS. Repository: `/Users/xsc/d/git project/earth-corpus-langraphy`.

## 1. Automated tests after standalone, Web and Studio changes

```bash
npm test
```

Result: **29 tests passed, 0 failed**:

- 12 legacy six-stage/adapters tests;
- 10 scheduler-v2 tests (unit, two-book mock end-to-end, stage/task/resume/override, validation retries, runtime dependency graph projection, LangSmith prompt sync);
- 3 Studio graph/engine tests (real graph shape, validated input schema, request mapping, Studio scheduler execution and CLI-shared durable state). The graph/schema test also probes the optional local-defaults loader in an isolated child process; machine-local defaults are disabled for the normal test path via `ECL_STUDIO_DEFAULTS_FILE=0`;
- 4 Web API integration tests (config/model/prompt/preview/run/artifacts/statistics, pause/resume/SSE, secret redaction and token authentication).

The counterexample feature is covered by the two-book mock end-to-end test (generation, internal annotation, no meta language in the question, final QA detection evaluation, overview/statistics counters, and proof that answer-generation prompts do not contain counterexample metadata) and by the validation-retry test (counterexample construction retry without changing the normal value/format retry coverage).

The runtime dependency graph is covered by a unit test (instance edges, waiting-on/blocked-by diagnostics, depth/context filters, missing dependencies), by a Web API test (instance endpoint, filters, context on/off), by the browser test (Run instance DAG mode and task detail), and by a two-book mock end-to-end assertion that every runtime dependency type pair is declared in `EDGE_SPECS`.

LangSmith prompt sync is covered by a unit test (mustache template variables, local hash skip, forced update, read-only description, disabled modes) and by the Web API/browser prompt UI tests with automatic sync explicitly disabled. The real upload verification is recorded below.

Additional suites:

| Command | Result |
|---|---|
| `npm run test:web` | 4 passed |
| `npm run test:studio` | 1 passed against the official JavaScript LangGraph CLI |
| `npm run test:browser` | 1 passed via Playwright Core + installed Chrome (counterexample UI/statistics changes plus the Run instance DAG mode and task detail) |
| `npm run test:integration` | 6 passed |
| `npm run test:standalone` | passed in a copied repository with no sibling projects; copied `npm test` 29 tests: 26 passed, 3 skipped; CLI `finalQA: 3` |

## 2. Standalone smoke test

`scripts/standalone-smoke.js`:

1. copies this repository's `package.json`, `package-lock.json`, `langgraph.json`, `src/`, `config/`, `data/` and `tests/` into a temp directory;
2. runs `npm install --omit=dev` there;
3. runs the copy's own `npm test`;
4. configures a local OpenAI-compatible mock model and role assignments;
5. runs the copied CLI in full mode;
6. starts the copied Web server and checks status, graph, model loading, preview and visibility of the CLI-created run.

Result:

```json
{
  "ok": true,
  "siblingProjectsPresent": false,
  "npmInstall": "ok",
  "npmTest": { "tests": 29, "pass": 26, "fail": 0, "skipped": 3 },
  "cli": { "status": "completed", "finalQA": 3 },
  "web": {
    "graphNodes": 15,
    "mockModelLoaded": true,
    "previewReady": true,
    "cliRunVisible": true
  }
}
```

The temp parent directory contains no `md-clean-factual`, `md-chunks-factual`, `q-a-factual` or other sibling project directories. The copy's own `npm test` ran 29 tests: 26 passed, 0 failed, and the 3 legacy real-tools tests skipped because their sibling fixtures are intentionally absent. The copied repository includes `langgraph.json`; the Studio graph-level tests run without the Studio CLI dev dependency, and the standalone copy removes machine-local Studio defaults before testing.

## 3. Real LLM smoke runs after the Studio refactor

These runs used environment credentials only. No credentials were read by the runtime from a sibling project and none were written to manifests, run state, logs or the repository.

| Run | Entry point | Result |
|---|---|---|
| `real-studio-refactor-001` | CLI full run | 27/27 tasks, 5 final QA, 8 Basic, 3 Single, 3 accepted knowledge points |
| `studio-real-002` | Official LangGraph Studio/Agent Server API, graph `scheduler` | 31/31 tasks, 6 final QA, 6 Basic, 2 Single, 2 accepted knowledge points |
| `studio-ui-verify-001` | Studio Agent Server, input containing only a `runId` override; input/outputRoot/settings from local defaults, model roles resolved to the current 23 assignments | 23/23 tasks, 4 final QA, no errors |
| `studio-tasknode-verify-001` | Studio Agent Server, current task-type-node graph; input containing only a `runId` override, defaults applied | 31/31 tasks, 6 final QA, no errors |
| `ce-real-001` | CLI full run with the default counterexample feature (`ce-real-001` in a temporary output root, real DeepSeek) | 39/39 tasks, 8 final QA: 4 accepted Basic, 4 accepted Single of which 2 are counterexamples; both counterexamples detected by q-a Stage 2 and by the post-answer judge; no errors |

The Studio real-provider run used the compiled Studio graph and its default recursion configuration. During implementation, Studio initially inherited LangGraph's default recursion limit of 25 and failed a real run with `GraphRecursionError`; the Studio graph now compiles with `recursionLimit: 100000`, matching the CLI scheduler. The successful `studio-real-002` run was executed after that fix.

An earlier pre-Studio run (`real-standalone-001`) completed 39/39 tasks with 8 final QA; it remains useful as a larger baseline but predates the Studio engine refactor.

The counterexample default (`question.counterexample=true`, `counterexampleMaxPlans=1`, `counterexampleCheck=true`) was exercised by `ce-real-001` on the one-chapter trial book. `questionChunk` accepted 4 Basic questions and 4 Single questions, 2 of them counterexamples. Both generated counterexample questions were normal-looking (one yes/no question and one presupposing "Why does..."), contained no counterexample/trick/error-finding meta language, and were accepted after the dedicated construction audit. The q-a Stage 2 premise audit set `detectedAtStage2=true` for both, and the post-answer judge set `detectedInAnswer=true` for both; the final QA `counterexampleEvaluation`, overview internal annotations, and statistics (`counterexampleQuestions=2`, `counterexampleAnswersEvaluated=2`, `counterexampleAnswersDetected=2`, rate 1) all agreed. The answer-generation prompts did not receive the counterexample annotation. One unrelated answer-pipeline stage failure on a normal Single was recovered by the existing retry path; the run completed with no errors.

Projecting `ce-real-001` into the runtime dependency DAG produced 39 task nodes and 46 edges with maximum dependency depth 8, no missing dependencies and no cycles. The instance nodes preserved waiting/dependency metadata and the full task payload; the same edge set was checked against the declared type-level `EDGE_SPECS`.

The task-node graph refactor (17 substantive nodes: `coordinator` + 15 task-type nodes + `finalize`) was verified with `studio-tasknode-verify-001`. The earlier `studio-real-002` and `studio-ui-verify-001` runs used the previous 7-node worker-group graph.

## 4. Official LangGraph Studio CLI integration

`npm run test:studio` starts a fresh Agent Server with the official `@langchain/langgraph-cli` and a local mock model. The child server runs with `ECL_STUDIO_DEFAULTS_FILE=0` so the no-defaults schema is asserted deterministically. It verifies:

- `langgraph.json` registers graph `scheduler` from `./src/studio/graphs.js:scheduler`;
- the loaded graph contains the real `coordinator`, all 15 task-type nodes and `finalize`;
- no `prepWorker`/`knowledgeWorker`/`questionWorker`/`crossWorker`/`qaWorker` group nodes remain;
- conditional edges from the coordinator exist for every task-type node and finalize;
- the input schema exposes required `input`/`outputRoot` plus all documented Studio fields and does not expose model credentials;
- a new Studio thread runs to completion;
- Studio task mode re-executes only the selected `finalStatsQuestion` tasks on a completed run while unrelated succeeded tasks keep their finished timestamps;
- a repeated `full` invocation does not re-execute already-succeeded tasks;
- replay from an earlier checkpoint does not duplicate succeeded work;
- cancellation releases `run.lock`, records `paused`/`phase: "running"`, and resumes to completion;
- two independent Studio threads/runs execute concurrently;
- a second Studio thread with the same `runId` is rejected, and a concurrent CLI process using the same run/output root is rejected by the durable run lock.

Result: **1 test passed**.

Manual official-CLI/Studio-UI verification:

1. Started `langgraphjs dev` and the temporary official tunnel (`--tunnel`).
2. Opened the hosted Studio UI, allowed the tunnel domain, and connected.
3. Confirmed the real graph and flat input form were displayed.
4. Submitted `studio-ui-001` through the Studio UI Input form; the run completed with 15 succeeded tasks.
5. Confirmed the finalize State showed `mode: full`, `phase: finalized`, `runId: studio-ui-001`, `status: completed`, `errors: []`.

The screenshot is [docs/langgraph-studio.png](langgraph-studio.png).

The refreshed screenshot shows the current 15-task-node graph, the completed `studio-tasknode-verify-001` trace and its finalize State.

Chrome blocked the direct public-Studio → `http://localhost` connection with Private Network Access (`Permission was denied ... loopback`). The official `--tunnel` route worked. The tunnel domain must be added once in Studio's **Configure connection → Add to allowed domains** dialog.

No Docker installation was available. The no-Docker `langgraph dev` path was tested; LangGraph Studio Desktop and `langgraph up` were not executed. Docker Desktop 4.24+ and docker-compose 2.22+ are documented as the Desktop/`up` prerequisites.

At the time of the Studio verification no `LANGSMITH_API_KEY` was available. The local Studio UI loaded and ran with a warning that LangSmith runs are not visible; local graph execution and State inspection worked. Full LangSmith prompt/token/tool traces were therefore not verified. A key was added later for Prompt Hub sync only; tracing remains disabled for the automated tests.

### Local input defaults / direct run

The hosted Studio input form starts empty and does not render JSON-schema defaults. The integration adds an optional machine-local `data/studio-defaults.local.json` (gitignored) that the server applies to omitted fields. The local test environment used:

- a one-chapter input copied from the previous real Studio run's record into a stable local trial directory;
- a new trial output root (preserving the prior run's artifacts);
- the prior project's local model credential, stored only in gitignored `.env` and `data/models.local.json`;
- `runId: studio-try-001` initially (moved to `studio-try-002` after the task-node graph change because the `studio-try-001` thread is a paused worker-group run), `mode: full`, `selectedBooks: ["Real Studio Book"]`, concurrency 4, the 23 current model role assignments, taxonomy, chunk, knowledge, retry, promptOverrides `{}`, force `false` and `createMissingBookDirs: true`.

`npm run studio:input` prints this effective request. The running Agent Server's `/assistants/.../schemas` showed `required: []` and the defaults above. In Chrome the Studio Input panel showed Input/OutputRoot as **Optional** and the Submit button enabled.

A real-provider direct run was submitted with only `{ "runId": "studio-ui-verify-001" }`; all other request fields came from the local defaults. It completed **23/23 tasks with 4 final QA and no errors** (recorded in the section 3 table). After the graph refactor, the default local request uses `studio-try-002` for an empty-form Submit.

## 5. Web browser smoke

The browser suite starts the real Web server with the mock model, then uses a real Chrome browser to:

1. load the dashboard and left navigation;
2. save chunk target size through the Chunk Settings form;
3. render the workflow graph from `/api/workflow/graph`;
4. open the Prompts page and verify the LangSmith sync control is disabled under test conditions;
5. open the model registry;
6. run the deterministic preflight and start a run;
7. watch the run reach `completed` in the Run Monitor;
8. open the generated overview iframe and verify MathML is present;
9. open the Questions artifact viewer and Statistics charts.

No page-level JavaScript errors were recorded.

## 6. LangSmith Prompt Hub sync

The Web Prompt Manager was extended with batch and save-time LangSmith Prompt Hub sync. The 31 project prompts (21 locally editable, 10 read-only internal prompts) are pushed as public `ChatPromptTemplate` prompts with one human message and mustache input variables.

Verification:

- `npm run prompts:sync -- --only answer-format`: 1 synced, 0 failed.
- `npm run prompts:sync`: 31 total, 30 synced, 1 skipped, 0 failed.
- A second `npm run prompts:sync`: 31 skipped, 0 synced, 0 failed (local hash state prevents duplicate commits).
- Visibility update: 31 prompts reported `visibility-updated` to public, with 0 new content commits; LangSmith listing then showed 31 public and 0 private prompts.
- LangSmith API listing: 31 public prompts present under the `ecl-` prefix, including `ecl-question-single`, `ecl-answer-format` and the q-a/thinking prompts; the prompt descriptions carry the local step/role/read-only metadata.
- The configured LangSmith organization ID matched the Prompt Hub page supplied for the task. The credential is stored only in the gitignored `.env` and is not present in the prompt sync state file.

## 7. Scope and honesty notes

- The real LLM runs were intentionally small (one chapter/one chunk); they are correctness smoke tests, not corpus-scale benchmarks.
- The local Studio defaults file and model credentials are machine-local and gitignored; they are not part of the repository or commit. Automated tests explicitly disable local defaults.
- The hosted Studio input form does not visually render schema defaults. The direct-run verification relies on server-applied defaults and an enabled empty Submit; it is not a claim that the hosted form pre-populates visible field values.
- Cross-book live LLM generation was not run; it is covered by the mock two-book workflow, Web API, Studio graph test and browser tests.
- Browser automation requires a local Chrome/Chromium and the devDependency `playwright-core`; it is intentionally separate from `npm test`.
- The standalone copy test uses a mock model endpoint. A real-provider standalone copy run would additionally require the user's API key in its environment.
- Studio's `test:studio` uses a mock model; the `studio-real-002` API run is the separate real-provider verification.
- The Studio task-node graph now has 17 substantive nodes; the previous 7-node worker-group graph is retained in historical run records. A thread paused on a worker-group checkpoint cannot resume on the task-node graph; start a new `runId`.
- Studio Desktop / Docker and LangSmith full traces were not verified in this environment for the reasons recorded above.
- The LangSmith key used for Prompt Hub sync was provided after the Studio tracing verification; `LANGSMITH_TRACING` remains disabled, so full Studio traces are still not claimed. The key is stored only in the gitignored `.env` and should be rotated because it was shared in the conversation.
- The temporary Cloudflare tunnel is public and account-less; it is a debugging workaround, not a production deployment mechanism.

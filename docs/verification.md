# Verification record

Date: 2026-12-19. Environment: Node.js 24.21.0, LangGraph.js 1.8.1, macOS. Repository: `/Users/xsc/d/git project/earth-corpus-langraphy`.

## 1. Automated tests after standalone + Web changes

```bash
npm test
```

Result: **24 tests passed, 0 failed**:

- 12 legacy six-stage/adapters tests;
- 8 scheduler-v2 tests (unit, two-book mock end-to-end, stage/task/resume/override, validation retries);
- 4 Web API integration tests (config/model/prompt/preview/run/artifacts/statistics, pause/resume/SSE, secret redaction and token authentication).

Additional suites:

| Command | Result |
|---|---|
| `npm run test:web` | 4 passed |
| `npm run test:browser` | 1 passed via Playwright Core + installed Chrome |
| `npm run test:standalone` | passed in a copied repository with no sibling projects |

The browser test covers page load, navigation, saving chunk settings, backend graph rendering, model table, run preflight, run start, live run monitor, tasks/logs, overview iframe math and statistics charts.

## 2. Standalone smoke test

`scripts/standalone-smoke.js`:

1. copies this repository's `package.json`, `package-lock.json`, `src/`, `config/`, `data/` and `tests/` into a temp directory;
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
  "npmTest": { "tests": 24, "pass": 21, "fail": 0, "skipped": 3 },
  "cli": { "status": "completed", "finalQA": 2 },
  "web": {
    "graphNodes": 15,
    "mockModelLoaded": true,
    "previewReady": true,
    "cliRunVisible": true
  }
}
```

The temp parent directory contains no `md-clean-factual`, `md-chunks-factual`, `q-a-factual` or other sibling project directories. The copy's own `npm test` ran 24 tests: 21 passed, 0 failed, and the 3 legacy real-tools tests skipped because their sibling fixtures are intentionally absent.

## 3. Real LLM smoke run after migration

One small synthetic book was run through the standalone core with real model calls. The credential was supplied through the process environment (`DEEPSEEK_API_KEY`); the runtime did not read any sibling project state.

```text
Run: real-standalone-001
Input: one synthetic one-chapter Markdown book
Result: completed
Tasks: 39/39 succeeded
Chunks: 1
Knowledge points: 3 accepted
Basic questions: 9 generated
Single questions: 3
Final QA: 8
```

This run covered steps 1-4 and 6-10 with real Markdown cleaning, chunking, knowledge extraction, Basic/Single question generation, Basic dedup, classification, q-a answers, qa-r thinking and final statistics. Step 5 had no pair because the input was one chunk; cross-chunk/cross-book language was exercised by the mock tests and the Web API test.

## 4. Web browser smoke

The browser suite starts the real Web server with the mock model, then uses a real Chrome browser to:

1. load the dashboard and left navigation;
2. save chunk target size through the Chunk Settings form;
3. render the workflow graph from `/api/workflow/graph`;
4. open the model registry;
5. run the deterministic preflight and start a run;
6. watch the run reach `completed` in the Run Monitor;
7. open the generated overview iframe and verify MathML is present;
8. open the Questions artifact viewer and Statistics charts.

No page-level JavaScript errors were recorded.

## 5. Scope and honesty notes

- The real LLM run was intentionally small (one chapter, one chunk, 8 final QA). It is a correctness smoke test, not a corpus-scale benchmark.
- Cross-book live LLM generation was not run; it is covered by the mock two-book workflow, Web API and browser tests.
- Browser automation requires a local Chrome/Chromium and the devDependency `playwright-core`; it is intentionally separate from `npm test`.
- The standalone copy test uses a mock model endpoint. A real-provider standalone copy run would additionally require the user's API key in its environment.

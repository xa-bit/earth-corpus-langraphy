> **2026-12-28 roster update (current state):** the 9 Zen `free-*` models described below were **removed** per user instruction. **Hy4.1 Flash was restored** as a normal model (`hy4-flash`, OpenCode CLI `opencode/hy4-flash-free`) and fully evaluated on the current 225 items (216/225 correct, 4 usage-limit errors). Only two free models remain: **Beam Contributor** and **Iceman Contributor Free** (both `opencode-go`, Go-only contributor models; access currently disabled → HTTP 403, not evaluated). The CLI transport is in active use for Hy4.1. See the current-state write-up in [model-eval-scope-and-free-roster.md](model-eval-scope-and-free-roster.md) §7. The rest of this file is retained as the historical 2026-12-27 implementation record.

# Model routing: OpenCode CLI free models and qwen4-first simple roles

Date: 2026-12-27. Scope: requirements 6, 7 and 9 (model config, CLI transport, qwen4 fallback).

## 1. `hy4-flash` was failing: root cause and fix

`hy4-flash` used to point at the OpenCode **Go** gateway
(`https://opencode.ai/inference/go/openai/v1`, model `hy4-flash`). That endpoint returns:

```
HTTP 403: Model access is disabled for hy4-flash in this workspace
```

`GET https://opencode.ai/inference/go/openai/v1/models` does not list `hy4-flash`.

The **Zen** catalogue (`GET https://opencode.ai/zen/v1/models`) does list a free
`hy4-flash-free` model (220B total / 12B active per Tencent's model card). However,
OpenCode's free tier is restricted to the OpenCode client: calling the Zen HTTP
endpoint with the API key returns `429 FreeUsageLimitError`. The bundled CLI works:

```
/Applications/OpenCode.app/Contents/Resources/opencode-cli run --format json \
  -m opencode/hy4-flash-free "Reply with exactly: OK"
```

The local `hy4-flash` entry (base `config/models.json` + local override in
`data/models.local.json`) now targets that CLI model, so
`testModel(getRawModel("hy4-flash"))` returns `{ ok: true, detail: "OK" }`.
`hy4-flash` is kept as a convenience alias of `free-hy4-flash`.

## 2. OpenCode CLI transport

Implemented in `src/core/answers/server/llm.js`; the central workflow service
(`src/workflow/services/llm.js`) forwards the required fields, and the Web model
test route (`src/web/server/api.js`) passes them too. Any direct caller of
`chatCompletion` / `testModel` (for example `src/workflow/services/evaluation.js`)
only needs to pass the raw model config.

A model uses CLI transport when `transport === "opencode-cli"` or
`provider === "opencode-cli"`. Relevant fields:

```json
{
  "provider": "opencode-cli",
  "transport": "opencode-cli",
  "cliModel": "opencode/hy4-flash-free",
  "endpoint": "https://opencode.ai/zen/v1",
  "modelId": "hy4-flash-free",
  "modelName": "hy4-flash-free",
  "apiKeyEnv": "OPENCODE_API_KEY",
  "contextWindow": 1048576,
  "maxOutputTokens": 65536,
  "temperature": 0.3
}
```

- `endpoint`/`modelId` are kept for display and model-list tooling; the CLI path
  does not use them. The CLI uses the logged-in OpenCode client, not the API key.
  The same OpenCode key is still present in `data/models.local.json` for HTTP
  fields/metadata only; it cannot unlock free models over HTTP.
- Invocation: `opencode-cli run --format json -m <cliModel>`. The prompt (with any
  `system` text prepended) is written to **stdin**, so prompt sizes are not
  limited by `ARG_MAX`, and arguments are passed as an array (no shell, no
  injection). The process runs with `cwd` set to the OS temp directory.
- JSONL output is parsed line by line: `{"type":"text","part":{"text":...}}`
  parts are joined; `step_start`/`step_finish` are ignored (token usage from
  `step_finish` feeds `onUsage`); `{"type":"error", ...}` events and non-zero exit
  codes become thrown errors. `testModel` timeout is at least 90 s for CLI
  models (HTTP stays 60 s); normal evaluation callers already allow 600 s.
- Optional overrides: `OPENCODE_CLI_PATH` env var or `cliPath` on the model
  config; `cliStandalone: true` adds `--standalone` (works but slower).
- Caveats: the CLI has no flag for temperature / max tokens / reasoning level,
  so those config fields are ignored on the CLI path; `system` is prepended to
  the user prompt because `run` has no separate system flag. Startup time is
  ~1–4 s per call (measured below). The CLI requires its background service
  (default mode) or `--standalone`; `testModel` proves the CLI/auth path works.
- `config-store.js` exposes `transport`/`cliModel` in public model objects and
  persists them through `saveModel`; CLI models do not require an endpoint in
  `saveModel` validation.

## 3. Free chat models added

Added to the non-secret base catalogue `config/models.json` and, with the
OpenCode key + `source: "local"`, to ignored `data/models.local.json`. These are
exactly the Zen models whose `/models` entry reports zero input and zero output
cost and which are chat models; `jev-1.13-free` is excluded (decision model).
Sizes are shown in every display name; labels such as "community-reported" and
"undisclosed" are intentional.

| Model key | Zen / CLI id (`opencode/...`) | Display name | Context / configured max output |
|---|---|---|---|
| `free-big-pickle` | `big-pickle` | Big Pickle (355B community-reported; stealth) | 200,000 / 32,000 |
| `free-mimo-v2.6-flash` | `mimo-v2.6-flash-free` | MiMo-V2.6-Flash Free (309B total, 15B active) | 200,000 / 32,000 |
| `free-deepseek-v4.1-flash` | `deepseek-v4.1-flash-free` | DeepSeek V4.1 Flash Free (552B) | 200,000 / 32,000 |
| `free-iceman` | `iceman-free` | Iceman Free (size undisclosed) | 262,144 / 65,536 |
| `free-nemotron-3.5-super-vl` | `nemotron-3.5-super-vl-free` | Nemotron 3.5 Super VL Free (120B total, 12B active) | 1,048,576 / 65,536 |
| `free-nemotron-3.5-lightning` | `nemotron-3.5-lightning-free` | Nemotron 3.5 Lightning Free (30B total, 3B active) | 262,144 / 65,536 |
| `free-hy4-flash` | `hy4-flash-free` | Hy4.1 Flash Free (220B total, 12B active) | 1,048,576 / 65,536 |
| `free-muse-ember-1.1` | `muse-ember-1.1-free` | Muse Ember 1.1 Free (proprietary, size undisclosed) | 1,048,576 / 65,536 |
| `free-flint-v1.1` | `flint-v1.1-free` | Flint 1.1 Free (39.8B total, 2.5B active) | 262,144 / 65,536 |

`hy4-flash` (alias) and `free-hy4-flash` both use `opencode/hy4-flash-free`.

Notes on the numbers (for honesty):

- Hy4.1 Flash: 220B total / 12B active, per [Tencent's model card](https://huggingface.co/tencent/Hy4.1-flash).
- MiMo-V2.6-Flash: 309B total / 15B active, per [Xiaomi's release notes](https://mimo.mi.com/docs/en-US/news/previous-news/news20251216).
- DeepSeek V4.1 Flash: 552B MoE, per [DeepSeek API docs](https://api-docs.deepseek.com/news/news260910).
- Nemotron 3.5 Super VL / Lightning: 120B-A12B / 30B-A3B, per [NVIDIA's Nemotron 3.5 page](https://research.nvidia.com/labs/nemotron/Nemotron-3.5-Super-and-Lightning).
- Flint 1.1: 39.8B total / ~2.5B active, per [Recursive's model card](https://huggingface.co/RecursiveSI/flint-v1.1).
- Big Pickle: stealth model; 355B is a community-reported figure, not an official release.
- Iceman Free: stealth model, parameter count not disclosed by OpenCode.
- Muse Ember 1.1: Meta proprietary model; OpenCode does not publish a parameter count.
- Context windows and max-output limits come from the live `GET /v1/models` payload.
  `maxOutputTokens` in these entries is a pragmatic per-call cap for this pipeline
  (65,536 where the provider allows more, 32,000 where that is the advertised
  limit), not a claim about the provider's hard ceiling.

All nine free models and `hy4-flash` passed `testModel` via the CLI on
2026-12-27; see section 5.

## 4. Role routing: simple checks go to local qwen4 first

Updated in **both** `config/model-assignments.json` and
`data/model-assignments.local.json` (the local file previously overrode the
format judges back to `deepseek-v4.1-flash`; it now explicitly sets them to
`qwen4`):

- `knowledgeFormatJudge`
- `questionFormatJudge`
- `crossQuestionFormatJudge`
- `crossKnowledgeFormatJudge`
- `answerValidation` (format / source-leakage checks; also used for the other
  answer-validation prompts)
- `disciplineClassification`

`basicQuestionDedup` deliberately stays on `deepseek-v4.1-flash`: it is not a
mechanical format check. It compares all basic questions within a chunk and
across the whole book for semantic duplication, chooses which wording to keep,
and also flags low-value questions. That is judgment-heavy long-context work,
so moving it to qwen would not be "obviously simple".

### qwen4 resilience in `createLlmService`

All role-based calls go through `src/workflow/services/llm.js`. When the resolved
model is qwen4 / a local-vllm model (`provider: "vllm-local"`, key `qwen4`, or an
endpoint on port 18000):

1. The normal call runs with the usual retries. If it succeeds, nothing changes
   (no probe, no fallback).
2. If it fails after retries, the service probes
   `http://127.0.0.1:18000/v1/models` with a 2.5 s timeout (`probeQwenHealth`).
3. **Probe unreachable** (connection error, timeout, non-2xx): qwen is marked
   down for the rest of this process, the service logs
   `qwen unavailable; falling back to deepseek-v4.1-flash for rest of process (...)`
   and performs the call on `deepseek-v4.1-flash`. Later qwen4 role calls in the
   same process skip qwen and go straight to the fallback (no further probes).
   A new process starts optimistic again.
4. **Probe reachable** (HTTP 2xx): the service logs the reachable probe, retries
   qwen **once more** (0 retries on that attempt), and only if that still fails
   falls back to `deepseek-v4.1-flash` **for that call only**. qwen is not marked
   down, so the next call tries qwen again.
5. If the fallback also fails, the thrown error names both qwen's and the
   fallback's failure, with `error.model = "qwen4"` and
   `error.fallbackModel = "deepseek-v4.1-flash"`.
6. Non-qwen/local failures keep the old behavior: no probe, no fallback, same
   wrapped error (`LLM_CALL_FAILED` / `CONTEXT_LENGTH`).

The health probe is injectable (`healthProbe`) for tests; `fallbackModelKey`
defaults to `deepseek-v4.1-flash`. A reachable probe that keeps failing does not
mark qwen down, so a degraded-but-running tunnel can still serve later calls.

`scripts/watch-model-health.cjs` is an older, separate config-level watcher (it
rewrites local assignments when its own `/health` probe fails). It was not
changed here; the in-process fallback above is what the workflow uses. If the
watcher is run, note its `QWEN_ROLES` list predates `answerValidation`.

## 5. How to verify / use

Connectivity preflight (real transport, no keys printed; `--write-status`
updates `data/model-status.local.json`):

```bash
node scripts/test-models.js hy4-flash free-deepseek-v4.1-flash free-big-pickle qwen4 deepseek-v4.1-flash --write-status
node scripts/test-models.js --all
```

Measured 2026-12-27 (sequential, `testModel` "Reply with exactly: OK"):

| Model | Transport | Result | Latency |
|---|---|---|---:|
| `hy4-flash` | opencode-cli (`opencode/hy4-flash-free`) | OK | 3.1 s (re-run 3.8 s) |
| `free-deepseek-v4.1-flash` | opencode-cli | OK | 1.1 s |
| `free-big-pickle` | opencode-cli | OK | 2.7 s |
| `free-mimo-v2.6-flash` | opencode-cli | OK | 2.3 s |
| `free-iceman` | opencode-cli | OK | 2.1 s |
| `free-nemotron-3.5-super-vl` | opencode-cli | OK | 1.5 s |
| `free-nemotron-3.5-lightning` | opencode-cli | OK | 1.7 s |
| `free-hy4-flash` | opencode-cli | OK | 3.3 s |
| `free-muse-ember-1.1` | opencode-cli | OK | 1.3 s |
| `free-flint-v1.1` | opencode-cli | OK | 1.0 s |
| `qwen4` | vllm-local (`127.0.0.1:18000`) | OK | 0.6 s |
| `deepseek-v4.1-flash` | opencode-go gateway | OK | 1.5 s |

`data/model-status.local.json` was updated with these results.

Use a CLI model programmatically exactly like any other model:

```js
const { getRawModel } = require("./src/workflow/services/config-store");
const { chatCompletion, testModel } = require("./src/core/answers/server/llm.js");

const out = await chatCompletion(getRawModel("free-hy4-flash"), "Reply with exactly: OK", {
  timeoutMs: 120000,
  retries: 0,
});
```

Or in scripts that accept `--models=...` (for example
`scripts/run-segment-model-evaluation.js`), pass `hy4-flash` or
`free-deepseek-v4.1-flash` / `free-big-pickle` / any `free-*` key; preflight uses
`testModel` and therefore uses the CLI transport automatically.

Automated tests:

- `tests/workflow/llm-cli-transport.test.js` — JSONL parsing, stdin/args
  delivery without a shell, CLI success + error events, 90 s preflight path,
  timeout kill.
- `tests/workflow/llm-fallback.test.js` — unreachable probe → rest-of-process
  fallback, reachable probe → one retry + per-call fallback, healthy qwen path
  unchanged, non-local failures unchanged, CLI field pass-through, combined
  fallback error.
- `tests/workflow/model-config.test.js` — base registry/assignments assertions
  (CLI models, size labels, qwen4 roles) and config-store
  expose/save round-trip for `transport`/`cliModel`.
- `npm test` on 2026-12-27: **86 passed, 0 failed**.

## 6. Known caveats

- Free models work only through the OpenCode CLI (client auth), not through the
  HTTP API key; the API key in `data/models.local.json` is needed only for the
  paid Go gateway (`deepseek-v4.1-flash`) and HTTP metadata calls.
- The CLI inherits the OpenCode background service/session; concurrent CLI
  invocations each get their own session. If the service is unhealthy, fall back
  to `cliStandalone: true` (slower) or restart OpenCode.
- CLI calls ignore `temperature`, `maxTokens` and `reasoningId`; `system` is
  prepended to the prompt. Complex structured generation that depends on those
  knobs should stay on the HTTP gateway models.
- Free Zen models can change or disappear; re-check
  `GET https://opencode.ai/zen/v1/models` and rerun `scripts/test-models.js`.
- Only `src/core/answers/server/llm.js` gained CLI transport. Other legacy core
  LLM modules (`chunking/questions/thinking/markdown`) are not routed through
  this transport; the Web UI test route and the workflow/evaluation paths are.

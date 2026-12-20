# Standalone dependency audit

Date: 2026-12-20. Scope: runtime dependencies of the new ten-stage workflow, the Web Control Center, LangGraph Studio, and the legacy six-stage path.

Method:

- inspected `package.json`, `langgraph.json`, `src/cli.js`, `src/start.js`, `src/workflow/**`, `src/core/**`, `src/web/**`, `src/studio/**`, `config/**` and `tests/**`;
- traced `require()` graphs for Markdown cleaning, chunking, knowledge/question prompts, q-a, qa-r, qa-stats taxonomy and wiki-qa overview helpers;
- searched for sibling paths, `server/state.json`, `OCEAN_WORKSPACE_ROOT`, `resolveProject`, `resolveProjectRoots`, child-process calls and taxonomy/prompt asset reads.

## 1. Pre-change baseline

The baseline was measured before the standalone and Web changes:

| Command | Result |
|---|---|
| `npm install` | passed |
| `npm test` | 20 passed (12 legacy + 8 workflow) |
| `npm run test:workflow` | 8 passed |
| `npm run test:integration` | 6 passed |
| `npm start -- --help` | exit 0 |
| `npm start -- --list-models` | exit 0; models discovered from sibling `server/state.json` |

## 2. Dependency inventory

| Dependency | Previous use | Runtime required now? | Standalone solution | Verification |
|---|---|---|---|---|
| `md-clean-factual/scripts/run-file.js` | Step 1 child process | No | `src/core/markdown/service.js` calls the migrated cleaning modules directly | CLI/Web run produces step 1 artifacts without sibling paths; standalone copy test |
| `md-clean-factual/server/*` | Markdown cleaning, preview, change report | No external; bundled copy is used | Migrated to `src/core/markdown/server/` (MIT, source commit `0f51252`) | `src/core` syntax check; full mock run; real LLM run |
| `md-chunks-factual/server/state.js` and `pipeline.js` | Step 2 chunker | No external; bundled copy is used | Migrated to `src/core/chunking/server/`, `prep.js` requires it directly | Step 2 artifacts in every run; standalone CLI/Web preview |
| `md-chunks-factual/server/knowledge.js` | Knowledge extraction prompt + normalizer | No external; bundled copy is used | Migrated to `src/core/chunking/server/knowledge.js` | Prompt service loads it; real LLM run produced 3 accepted knowledge points |
| `md-chunks-factual/server/split-markdown/**` | Chunker implementation | No external; bundled copy is used | Migrated to `src/core/chunking/server/split-markdown/` | Chapter-aware chunking in mock and real runs |
| `chunks-q-factual/server/prompts.js` | Knowledge assessment, Basic/Single/Cross prompts, QCHECK, format prompts | No external; bundled copy is used | Migrated to `src/core/questions/server/prompts.js` | Workflow prompt snapshot and run logs |
| `chunks-q-factual/server/basic-plans.js` | Basic question planning | No external; bundled copy is used | Migrated to `src/core/questions/server/basic-plans.js` | Basic questions generated in mock and real runs |
| `chunks-q-factual/server/basic-dedup.js` | Basic-only dedup | No external; bundled copy is used | Migrated to `src/core/questions/server/basic-dedup.js` | Basic dedup task in mock and Web runs |
| `q-a-factual/server/{pipeline,llm,prompts,refs,...}.js` | Step 7 four-stage answer pipeline | No external; bundled copy is used | Migrated to `src/core/answers/server/`; prompt assets at `src/core/answers/prompts.md` | Full mock run; real LLM run produced 8 final QA |
| `q-a-factual/server/selfcheck-prompt.md` | Answer self-check prompt asset | No external; bundled copy is used | Migrated to `src/core/answers/server/selfcheck-prompt.md` | Bundled prompt asset present; no external read |
| `qa-r/server/{pipeline,llm,prompts,...}.js` | Step 8/9 thinking generation and validation | No external; bundled copy is used | Migrated to `src/core/thinking/server/`; prompt asset at `src/core/thinking/prompts.md` | Thinking outputs in mock/real/Web runs |
| `qa-stats/server/taxonomy.js` | Taxonomy validation and fallback label | No external; bundled copy is used | Migrated to `src/core/classification/server/taxonomy.js` | `loadTaxonomySync` validation in every preview/run |
| `qa-stats/presets/taxonomy-mainstream.json` | Default taxonomy tree | Bundled data, not external | Moved to `data/taxonomy/taxonomy-mainstream.json` | Classification in mock/real runs; Web taxonomy page |
| `qa-stats/presets/content-types.json` | Default content types | Bundled data, not external | Moved to `data/taxonomy/content-types.json` | Taxonomy validation and classification |
| `wiki-qa/server/{overview,format,math,paragraphs,questions}.js` | Overview Markdown/math rendering | No external; bundled copy is used | Migrated to `src/core/overview/server/` | Overview files and Web overview iframe; MathML test |
| `wiki-qa/vendor/katex` | MathML rendering dependency | Bundled asset | Migrated to `src/core/overview/vendor/katex/` | Overview contains `<math>` in tests |
| Sibling `*/server/state.json` model discovery | Model auto-selection | No | Removed from new workflow. Models come from `config/models.json`, `data/models.local.json`, env keys and Web model registry | `--list-models` reports local models; standalone copy has no sibling states |
| `config/projects.js` | Old six-stage project path resolution | No for new workflow | Retained only for the optional legacy path (`npm run legacy`) | New CLI/Web do not import it; static source scan |
| `OCEAN_WORKSPACE_ROOT` | Old workspace root lookup | No | Removed from new workflow. Legacy path still supports it | Standalone copy sets no such variable |
| `resolveProject` / `resolveProjectRoots` | Old adapter project discovery | No | Removed from new workflow; legacy adapter files remain optional | Source scan of `src/workflow`, `src/web`, `src/cli.js` |
| Child-process project CLI calls | Step 1 and old adapters | No | New workflow calls bundled modules directly; no `child_process` in `src/workflow/**` for core work | Source scan; full runs |
| External prompt files from sibling projects | Knowledge/question/answer prompts | No | Prompt constants, `prompts.md` assets and `config/prompts` are all inside this repository | Prompt registry and manifest prompt hashes |
| `@langchain/langgraph-cli` | Official JavaScript LangGraph development server/CLI for Studio | No for CLI/Web runtime; dev-only for Studio | Added as a devDependency; the compiled Studio graph itself uses the production `@langchain/langgraph` package | `npm run test:studio`; standalone copy `npm test` does not require the CLI devDependency |
| `langsmith` | Prompt Hub sync client | Optional; only needed when `LANGSMITH_API_KEY` is configured | Added as a direct dependency for `npm run prompts:sync` and Web save-time sync | Unit test with an injected fake client; real upload of 31 prompts to the supplied workspace |

## 3. Runtime configuration

The new default runtime is configured as:

```json
{
  "runtime": {
    "mode": "standalone",
    "allowExternalAdapters": false
  }
}
```

`allowExternalAdapters` is reserved for the legacy adapter path. The new workflow does not load the legacy project resolver even when legacy files exist in the repository.

Model configuration is local:

- built-in definitions: `config/models.json`;
- user models/keys: `data/models.local.json` (ignored by Git, permissions `0600`);
- base role assignments: `config/model-assignments.json`;
- user assignments: `data/model-assignments.local.json`;
- environment API keys: `DEEPSEEK_API_KEY`, `OPENCODE_API_KEY`, or model-specific `apiKeyEnv`.

## 4. Verification results

Commands run after the migration:

| Command | Result |
|---|---|
| `npm test` | 29 passed (12 legacy + 10 workflow + 3 Studio graph/engine + 4 Web API) |
| `npm run test:web` | 4 passed |
| `npm run test:studio` | 1 passed against the official LangGraph CLI |
| `npm run test:browser` | 1 passed with installed Chrome + `playwright-core` |
| `npm run test:standalone` | passed in a temporary copy with no sibling projects; its own `npm test`: 29 tests, 26 passed, 0 failed, 3 sibling-only legacy real-tools tests skipped |
| Real LLM smoke runs after migration | `real-studio-refactor-001` CLI: 27/27 tasks, 5 final QA; `studio-real-002` Studio API: 31/31 tasks, 6 final QA |

The standalone smoke test (`scripts/standalone-smoke.js`):

1. copies this repository's package/config/source/data, `langgraph.json` and tests into a temp directory;
2. runs `npm install --omit=dev` in that copy;
3. runs the copy's own `npm test`;
4. writes local model/assignment/settings files pointing to a local OpenAI-compatible mock endpoint;
5. runs the copied CLI with `--mode full`;
6. starts the copied Web server and verifies `/api/system/status`, `/api/workflow/graph`, `/api/models`, `/api/workflow/preview` and visibility of the CLI-created run.

The temporary parent directory contains no `md-clean-factual`, `md-chunks-factual`, or other sibling project directories. The copy installs production dependencies only; the three Studio graph/engine tests run without the Studio CLI dev dependency, while the separate `npm run test:studio` CLI integration test is intentionally not part of the copy's `npm test`.

The real LLM smoke runs used environment-provided credentials only. No API key was read from a sibling project at runtime, and no key was written to Git, logs, manifest or browser responses. `@langchain/langgraph-cli` is a dev-only dependency for starting Studio and is not used by the CLI/Web runtime.

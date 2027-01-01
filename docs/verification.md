# Verification record

Date: 2026-12-24. Environment: Node.js 24.21.0, LangGraph.js 1.8.1, macOS. Repository: `/Users/xsc/d/git project/earth-corpus-langraphy`.

This record covers the local CLI and Web Control Center only. The local Web server and CLI share the same workflow service, task store, run state and event log.

## 1. Automated tests

```bash
npm test
```

Result: **27 tests passed, 0 failed**:

- 12 legacy six-stage/adapters tests;
- 11 scheduler-v2 tests (unit, two-book mock end-to-end, stage/task/resume/override, validation retries, runtime dependency graph projection, LangSmith prompt sync, local stage preview and chunk-scoped rerun);
- 4 Web API integration tests (config/model/prompt/preview/run/artifacts/statistics, pause/resume/SSE, secret redaction and token authentication).

The counterexample feature is covered by the two-book mock end-to-end test (generation, internal annotation, no meta language in the question, final QA detection evaluation, overview/statistics counters, and proof that answer-generation prompts do not contain counterexample metadata) and by the validation-retry test.

The runtime dependency graph is covered by a unit test (instance edges, waiting-on/blocked-by diagnostics, depth/context filters, missing dependencies), by a Web API test (instance endpoint, filters, context on/off), by the browser test (Run instance DAG mode and task detail), and by a two-book mock end-to-end assertion that every runtime dependency type pair is declared in `EDGE_SPECS`.

LangSmith prompt sync is covered by a unit test (mustache template variables, local hash skip, forced update, read-only description, disabled modes) and by the Web API/browser prompt UI tests with automatic sync explicitly disabled.

Additional suites:

| Command | Result |
|---|---|
| `npm run test:web` | passed |
| `npm run test:browser` | 1 passed via Playwright Core + installed Chrome |
| `npm run test:integration` | 6 passed |
| `npm run test:standalone` | passed in a copied repository with no sibling projects; copied `npm test` 27 tests: 24 passed, 3 skipped; CLI `finalQA: 3` |

## 2. Standalone smoke test

`scripts/standalone-smoke.js`:

1. copies this repository's `package.json`, `package-lock.json`, `src/`, `config/`, `data/` and `tests/` into a temporary directory;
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
  "npmTest": { "tests": 27, "pass": 24, "fail": 0, "skipped": 3 },
  "cli": { "status": "completed", "finalQA": 3 },
  "web": {
    "graphNodes": 15,
    "mockModelLoaded": true,
    "previewReady": true,
    "cliRunVisible": true
  }
}
```

The temporary parent directory contains no `md-clean-factual`, `md-chunks-factual`, `q-a-factual` or other sibling project directories. The three legacy real-tools tests skip because their sibling fixtures are intentionally absent in the copy.

## 3. Real LLM smoke runs (CLI, historical)

These runs used environment credentials only. No credentials were read by the runtime from a sibling project and none were written to manifests, run state, logs or the repository.

| Run | Entry point | Result |
|---|---|---|
| `real-standalone-001` | CLI full run | 39/39 tasks, 8 final QA, completed without errors |
| `ce-real-001` | CLI full run with the default counterexample feature, real DeepSeek | 39/39 tasks, 8 final QA: 4 accepted Basic, 4 accepted Single of which 2 are counterexamples; both counterexamples detected by q-a Stage 2 and by the post-answer judge; no errors |

The counterexample default (`question.counterexample=true`, `counterexampleMaxPlans=1`, `counterexampleCheck=true`) was exercised by `ce-real-001` on a one-chapter trial book. Both generated counterexample questions were normal-looking, contained no counterexample/trick/error-finding meta language, and were accepted after the dedicated construction audit. The q-a Stage 2 premise audit set `detectedAtStage2=true`, the post-answer judge set `detectedInAnswer=true`, and the final QA, overview and statistics agreed. The answer-generation prompts did not receive the counterexample annotation.

Projecting `ce-real-001` into the runtime dependency DAG produced 39 task nodes and 46 edges with maximum dependency depth 8, no missing dependencies and no cycles.

## 4. Local Web browser smoke

The browser suite starts the real Web server with the mock model, then uses a real Chrome browser to:

1. load the dashboard and left navigation;
2. save chunk target size through the Chunk Settings form;
3. render the workflow graph from `/api/workflow/graph`;
4. open the Prompts page;
5. open the model registry;
6. run the deterministic preflight and start a run;
7. watch the run reach `completed` in the Run Monitor;
8. open the generated overview iframe and verify MathML is present;
9. open the Questions artifact viewer and Statistics charts.

No page-level JavaScript errors were recorded.

## 5. LangSmith Prompt Hub sync

The optional Web Prompt Manager batch/save-time sync pushes the 31 project prompts (21 locally editable, 10 read-only internal prompts) as public `ChatPromptTemplate` prompts with one human message and mustache input variables.

Verification:

- `npm run prompts:sync -- --only answer-format`: 1 synced, 0 failed.
- `npm run prompts:sync`: 31 total, 30 synced, 1 skipped, 0 failed.
- A second `npm run prompts:sync`: 31 skipped, 0 synced, 0 failed (local hash state prevents duplicate commits).
- Visibility update: 31 prompts reported `visibility-updated` to public, with 0 new content commits; LangSmith listing then showed 31 public and 0 private prompts.
- LangSmith API listing: 31 public prompts present under the `ecl-` prefix, including `ecl-question-single`, `ecl-answer-format` and the q-a/thinking prompts; the prompt descriptions carry the local step/role/read-only metadata.
- The configured LangSmith organization ID matched the Prompt Hub page supplied for the task. The credential is stored only in the gitignored `.env` and is not present in the prompt sync state file.

## 6. Scope and honesty notes

- The real LLM runs were intentionally small (one chapter/one chunk); they are correctness smoke tests, not corpus-scale benchmarks.
- Local model credentials are machine-local and gitignored; they are not part of the repository or commit. Automated tests that exercise real sibling adapters skip when the sibling fixtures are absent.
- Cross-book live LLM generation was not run; it is covered by the mock two-book workflow, Web API and browser tests.
- Browser automation requires a local Chrome/Chromium and the devDependency `playwright-core`; it is intentionally separate from `npm test`.
- The standalone copy test uses a mock model endpoint. A real-provider standalone copy run would additionally require the user's API key in its environment.
- The LangSmith key used for Prompt Hub sync is stored only in the gitignored `.env` and should be rotated because it was shared in the conversation.


## 7. Current local try/book run

Date: 2026-12-24. Workspace root: `/Users/xsc/d/try/book`.

- Input: raw `Introduction to Geophysical Fluid Dynamics/Introduction to Geophysical Fluid Dynamics.md`.
- Run: `intro-gfd-local`, using local profile settings (`clean.mode=legacy`, chunk min/max 6211/15371, local DeepSeek/OpenCode credentials, local per-role models).
- Completed stages: `cleanBook`, `chunkBook`, `titleBook` → **166 chunks** (all titled).
- Chosen debug chunk: `Introduction to Geophysical Fluid Dynamics::c51` (order 51, "5. Diffusive Processes — Section 5.3 One-dimensional numerical scheme").
- Knowledge: **10 accepted knowledge points** across 4 windows.
- Question: **1 accepted Single** (Basic 0, counterexample 0). The Single run used `config/single-question-debug.json` with `maxQuestionsPerChunk=1`.
- Output: `/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy/`; shared run state: `/Users/xsc/d/try/book/earth corpus graphy/runs/intro-gfd-local/`.

Generated Single question:

> What boundary conditions govern constant-diffusivity vertical diffusion of a horizontally homogeneous tracer in a layer of thickness h with no top or bottom exchange?

The run is `partial` by design: only the prefix and one chunk were executed; the other 165 chunk/question tasks remain pending. The Web **Workflow / Local Stage Preview** was browser-smoke-tested with this run: 10 stage cards render, missing stages use placeholders, and chunk c51 shows 10 knowledge rows and 1 Single question. The stage preview reads accepted task-result IDs, so rerunning a chunk updates that chunk only while unrelated chunk results remain unchanged.

## 8. Graph consolidation and loading strategy (2026-12-24)

- **Workflow Graph** is the run-backed runtime view: type-level task graph or the selected run's task-instance dependency DAG. A fresh page load now selects the latest existing run and defaults to its instance DAG; the type-level view remains one click away. Invalid prior selections fall back to the latest run. No run results are recomputed to render it.
- **Workflow Structure Audit** (previously the separate "Workflow Graphy" nav item) is the static, source-level graphy snapshot: handler internals and code evidence, with no task status. It is not a duplicate of the runtime graph, and it is now reached from the **Structure Audit** button inside Workflow Graph instead of a second top-level nav item.
- **Local Stage Preview** now defaults to a chunk that already has node results (GFD `c51`: 10 knowledge, 1 Single) rather than the first empty chunk. Existing selections remain while the Web page is open.
- **Run Artifacts → Chunks** is the raw artifact browser, not a stage preview. It now fetches `view=summary` rows first (166 chunks: 6,089 KB → 174 KB in the local measurement) and fetches the full 35 KB chunk only when selected. Browser latency for the page dropped from about 205 ms to 89 ms in the same local headless test; the default page now selects and renders one chunk detail rather than all 166 chunk bodies.

Regression checks after this change: `npm test` 27/27 passed; `npm run test:browser` 1/1 passed. The local-preview test also asserts summary rows omit `content`, that exact `chunkId` detail returns content, and that summary mode remains compatible with all-stage preview.

## 9. Graphy-first graph, sidebar collapse and review (2026-12-24; VS Code part superseded by §13)

- **Workflow Graph is now the graphy view.** `#/workflow/graph` serves the imported graphy snapshot (compact square layout, large labels, three-column branches, handler internals below the chart). It is no longer the old sparse type-level SVG. The previous runtime graph remains available at `#/workflow/runtime-graph` via the **Run Instance DAG** button; it still defaults to the latest run's instance DAG. The old `#/workflow/graphy` route aliases to the graphy main page.
- **Sidebar collapse** — the « button at the top-left collapses the 250 px sidebar to 58 px and frees the content width; a persisted `eclSidebarCollapsed` state restores it on reload. Navigation items retain tooltips/aria labels when labels are hidden.
- **Artifact Preview** — new Workflow section. It generates/refreshes per-book `review.md` (stage snapshot, review material by chunk, accepted knowledge/questions/answers/thinking, links to overview/clean/chunk reports) from the latest run's artifacts. Run finalization now refreshes it automatically. At initial implementation this opened documents through the local VS Code CLI; §13 replaces it with in-browser Markdown rendering and MathML. Other listed docs include `overview.md`, `overview-cross-chunks.md`, the clean processed Markdown and the human-readable chunk report.
- API additions: `GET /api/local-review`, and initially `POST /api/local-review/open` (the latter is removed in §13).
- Verification: `npm test` 27/27 passed; `npm run test:browser` 1/1 passed (including sidebar collapse, graphy iframe, runtime route and Artifact Preview). Manual local API smoke returned 200 for review listing and VS Code open. The current GFD `review.md` is 21,843 chars and includes the 10 accepted knowledge points + 1 Single question for chunk c51.

### Graphy zoom controls follow-up

The graphy toolbar `− / 适合宽度 / +` controls were inert at wide widths because a hard-coded `min-width:1200px` prevented zooming out when the iframe/container was wider than 1200 px (more visible after sidebar collapse). The snapshot now uses `min-width:0` and shows the current zoom percentage. Browser smoke after collapse: 100% → 115% (+), back to 100% (−), 85% (−), and 100% (适合宽度), with the SVG width changing each time.

### Stale async page writes / null innerHTML

The intermittent `Cannot set properties of null (setting 'innerHTML')` was a route-change race: a slow page request (for example Input scan, preflight or an artifact fetch) resolved after the user had already navigated away, so a lookup such as `#inputScanView` or `#previewResult` returned null. Page renders now carry a route epoch; async continuations check `isActiveView(content)` before touching the DOM, and late `content.innerHTML` writes are ignored. Input scan/validation, preview, overview, artifacts, run monitor and other async page entry points include guards. A browser regression delays `/api/inputs/scan`, navigates to Dashboard while it is pending, and confirms no error toast appears.

## 10. Node Info UI (2026-12-24)

The workflow is made of 15 top-level task-type nodes and 28 handler substructures (27 visible in the graphy chart; title assignment is hidden in that chart but still implemented). Previously node definitions were only embedded in the graph/graphy and Runtime Task Graph detail panels; there was no searchable node-definition page. Added **Workflow → Node Info** (`#/workflow/nodes`) backed by the existing `/api/workflow/graph` endpoint. It lists all 15 task types sorted by step, supports filtering, and shows step, worker, description, inputs, outputs, prompt ids, config toggles, retry policy and resolved model roles. Browser test asserts 15 nodes and that selecting `knowledgeChunk` shows "Windowed knowledge extraction", prompt id `knowledge-extraction` and role `knowledgeGeneration`.

## 11. Per-chunk HTML preview (2026-12-24)

- Every chunk now gets `<book>/earth corpus graphy/previews/chunks/<safe-chunk-id>.html`; the current GFD run generated 166 files at run finalization.
- The file has two tabs: **Chunk 内问题** and **跨 chunk 问题**. Both use a two-column layout with the chunk's original text on the left and knowledge / questions / answers / thinking on the right. Missing knowledge, questions, answers, thinking or cross-chunk data render as explicit placeholders.
- `Chunk Preview` opens the selected chunk's file in a new browser tab from **Local Stage Preview** (and from the Run Artifacts chunk detail). The endpoint is `GET /api/local-preview/chunk-preview?outputRoot=...&book=...&chunk=...` and regenerates the file from current artifacts.
- Preview data follows task results: after a rerun of `knowledgeChunk` / `questionChunk` for one chunk, only that chunk's accepted knowledge/questions are displayed; unrelated chunks remain unchanged.
- Current GFD c51 preview: 10 accepted knowledge cards, 1 Single question card; answer/thinking and cross-chunk sections show placeholders because those stages have not run. Browser smoke verified both tabs switch and the left source text is 8,858 chars.

## 12. Three-chunk GFD debug run (2026-12-24)

Run `intro-gfd-local` was advanced to knowledge + one accepted Single question per selected chunk. Completed successfully: clean/chunk/title + three knowledgeChunk tasks + three questionChunk tasks (9 succeeded tasks, partial by design).

| Chunk | Title | accepted knowledge | accepted Single |
|---|---|---:|---:|
| `Introduction to Geophysical Fluid Dynamics::c50` | 5.2 Turbulent diffusion | 9 | 1 |
| `Introduction to Geophysical Fluid Dynamics::c51` | 5.3 One-dimensional numerical scheme | 10 | 1 |
| `Introduction to Geophysical Fluid Dynamics::c52` | 5.4 Numerical stability analysis | 22 | 1 |

The accepted Single questions:

- c50: "Why is heuristic parameterization required for unresolved turbulent dispersion in numerical models?"
- c51: "What boundary conditions govern constant-diffusivity vertical diffusion of a horizontally homogeneous tracer in a layer of thickness h with no top or bottom exchange?"
- c52: "How does von Neumann stability analysis determine whether a numerical scheme is stable?"

All 166 chunk preview HTML files were regenerated after the run; c50/c51/c52 have 9/10/22 knowledge cards and 1 Single question each, with placeholder blocks for the not-yet-run answer/thinking and cross-chunk sections. A preview file can be opened from Local Stage Preview or Run Artifacts chunk detail at `GET /api/local-preview/chunk-preview?outputRoot=...&book=...&chunk=...`.

## 13. Inline left/right preview, MathML, and Web-only Markdown (2026-12-24)

The previous implementation had a design bug: Local Stage Preview showed a ten-stage card grid and only linked to a chunk preview in a new tab. The original left/right review layout was absent from the main preview; the saved preview also escaped source/right-column text into `<pre>`, so `$...$` / `$$...$$` stayed raw.

Corrections:

- Local Stage Preview now embeds the chunk preview HTML as the primary view. Left = original chunk, right = knowledge / questions / answers / thinking; tabs = **Chunk 内问题** and **跨 chunk 问题**. The ten-stage cards remain as a collapsed **全阶段节点卡片（调试视图）**.
- Removed the misleading **Chunk Preview** and **Workflow Graph** header buttons from this page; there is an **Open in new tab** link beside the embedded preview.
- Chunk preview text now goes through server-side Markdown → MathML with the bundled KaTeX bundle. Curly formulas are compiled in both the left source and right outputs; no CDN/Chrome extension/client JS is required.
- `POST /api/local-review/open` and the `spawn`/VS Code CLI path are removed. New `GET /api/local-review/view?outputRoot=...&book=...&id=...` renders Markdown to an HTML page with MathML; relative `.md` links are rewritten to the same viewer. Artifact Preview buttons now say **Open in browser**.
- Browser test: inline iframe uses a CSS grid (`left/right`), the frame contains compiled `<math>`, the review Markdown viewer returns `<math>`, and no VS Code text remains. Unit tests still pass (27/27); browser regression 1/1.

## 14. Desktop two-column breakpoint fix (2026-12-24)

The chunk preview page was correct, but a CSS media query collapsed `.two-col` to one column at viewport widths up to 1100 px. The embedded iframe is narrower than the browser window: at a 1366 px browser the inner width was 1062 px and the preview stacked vertically, so the left/right design appeared missing.

Fix: lower the single-column breakpoint from 1100 px to 640 px in the generated chunk preview CSS. At browser widths 1280/1366 the embedded view remains two columns (verified); only very narrow/mobile widths stack. All 166 chunk preview files were regenerated. Browser regression sets the viewport to 1280 px and asserts `gridTemplateColumns` has exactly 2 tracks.

## 15. wiki-qa-style aligned paragraph rows and alternating highlights (2026-12-24)

The separate left/right card stacks from §13 were replaced after comparing with `wiki-qa/server/overview.js` and its generated `overview*.md`: wiki-qa uses one table with a source paragraph per row, top-aligned generated QA cards in the second cell, and the same cyclic highlight color on both sides. The chunk preview now follows that model:

- One `table.alignment-table` per tab, always two fixed columns (no separate scrolling columns; source cells are not sticky and have no max-height/overflow scroll). Whole preview scrolls as one page.
- Left: each `chunk.paragraphs[]` paragraph as its own row. Right: generated knowledge points, questions, answers, thinking whose source paragraph IDs cite that paragraph. A knowledge/QA citing several source paragraphs appears in each corresponding paragraph row (same K/Q number), so alignment is faithful to window-level citations.
- Rows with artifacts share one of the 8 wiki-qa palette colors (background + 2px shadow) across source and cards; colors alternate in paragraph order and wrap. Paragraphs without artifacts have no highlight and a placeholder in the right cell; missing Answer/Thinking and question artifacts keep compact placeholders.
- Cross-chunk tab uses the same aligned table: cross knowledge/questions attach to current-chunk paragraph rows via `sourceParagraphsA/B` and `sourceContexts`; partner source chunks remain available below as `<details>`.
- Artifacts with no paragraph IDs matching the current chunk render in a highlighted "未定位到具体段落 — 占位" row instead of being dropped. Questions without own paragraph IDs inherit from their `knowledgeTargets` knowledge record.
- `PALETTE`, alignment helper and synthetic alignment/render tests added. Current GFD c50/c51/c52 previews have 32/35/43 paragraph rows with 26/24/38 highlighted rows; formulas still compile to MathML. All 166 preview files regenerated; `npm test` and browser tests pass.

## 16. One Single question per accepted knowledge point for c50 (2026-12-24)

Question types used by the workflow: **Basic** = short encyclopedia-style definitional questions for one named concept per plan (up to 3 concept slots per knowledge point); **Single** = the normal advanced individual question testing mechanisms/relationships of one knowledge point; **Counterexample** = a Single-style question that deliberately embeds exactly one false scientific premise, with correction metadata and construction/answer checks (not a regular question and not used as a normal QA target).

Added `config/single-question-all-knowledge.json`: `basic=false`, `single=true`, `counterexample=false`, `singleMaxPlans=1`, `maxQuestionsPerChunk=0` (0 = unlimited). Reran `questionChunk` for `intro-gfd-local` chunk c50 only with this config. Result: **9 accepted Single / 0 Basic / 0 Counterexample / 0 rejected / 0 invalid / 0 failures**, one accepted question for each of the 9 accepted knowledge points (previously only 1 because `maxQuestionsPerChunk=1`). c50 task total acceptedIds=9; downstream `classifyQuestion` / `answerQuestion` tasks were created/reset to pending (11 each across the whole run). Whole-book accepted questions in `review.md` grew from 3 to 11. All 166 chunk previews and review.md were regenerated; c50 within-tab now has 9 distinct question IDs (26 card instances following their cited paragraph rows) alongside 9 knowledge points. Answer/Thinking stages remain unrun and show placeholders.

## 17. Correct the per-knowledge/per-chunk cap: Basic + Single all plans for c50 (2026-12-24)

Correction to §16: the reference `chunks-q-factual` does not generate one question per knowledge point. It generates one general individual plan per knowledge plus 1–3 Basic plans from concept slots (and optional math-aspect plans); `wiki-qa` allows up to 3 atomic QAs per paragraph (default) and up to 40 per article. The previous single-only config was therefore removed and replaced by `config/questions-all-knowledge.json`:

```json
{"question":{"basic":true,"single":true,"counterexample":false,"basicMaxPlans":0,"singleMaxPlans":1,"maxQuestionsPerChunk":0}}
```

`basicMaxPlans=0` keeps every plan produced by the concept-slot planner; `maxQuestionsPerChunk=0` removes the per-chunk cap. For `intro-gfd-local` chunk c50, reran `questionChunk`: **23 Basic accepted + 8 Single accepted = 31 accepted questions**, 3 rejected, 1 invalid, 0 failures. Every one of the 9 accepted knowledge points now has 2–3 accepted Basic questions plus (for 8/9) one accepted Single question. K8's original Single was rejected by the final batch value check; its 3 accepted Basic questions remain. Counterexample is intentionally off for this normal QA run. Preview files and review.md regenerated; c50 has 31 distinct accepted question IDs.

### Rerun consistency fix

A chunk-scoped question rerun can regenerate a plan with a different attempt-numbered `questionId`; older accepted rows from the prior run could then remain `accepted` and leak into `review.md`, overview and statistics even though the task's accepted ID set excluded them. `questionChunk` now appends explicit `rejected / superseded-by-rerun` tombstones for prior accepted questions of the rerun chunk before generating. The two stale c50 Single rows from the earlier single-only run were tombstoned, outputs refreshed, and the local-preview regression now inserts an old accepted row then verifies a rerun supersedes it. Final c50 accepted count is **31** (23 Basic + 8 Single); whole book accepted questions is **33** (c51 and c52 each still 1 Single), matching task accepted IDs and review/statistics. 29 unit, 1 browser, 6 integration and standalone smoke tests pass.

## 18. Fix source/question display grouping (2026-12-24)

§15's per-paragraph rows were semantically wrong for window-derived knowledge points: a knowledge point derived from p1–p2 (or more paragraphs) was rendered as a full card plus all its questions under **every** cited paragraph row. For example c50 K1 appeared under p1 alone with the full proposition and every K1 question, even though p1 is only one short sentence and K1 actually cites p1 + p2. Questions were duplicated per cited paragraph, and global Q numbers made the right cell look like a long, unjustified list beside one short paragraph.

Fix: `buildReviewRows()` now groups by **knowledge point**. Each knowledge row's left cell renders every paragraph cited by that knowledge point, in source order (one highlighted source group block, with dashed separators between paragraphs); the right cell renders the knowledge card once and then every Basic/Single question generated from that knowledge point once, numbered locally Q1..Qn. Colors cycle per knowledge group and the source group + cards share the same color, still top-aligned in one table. Paragraphs not cited by any accepted knowledge remain source-only rows with a placeholder; unmatched questions get their own fallback row. Cross-chunk rows group by cross-knowledge entity the same way.

c50 after the fix: within tab = **9 knowledge rows + 6 uncovered source rows = 15 rows**; **9 knowledge cards and 31 question cards each appear exactly once**. The K1 row now shows original paragraphs p1 + p2 on the left, K1 once on the right followed by Q1..Q4 (3 Basic + 1 Single). It does **not** show 9 questions: 9 is c50's number of accepted knowledge points (and was the earlier single-only accepted question count), while 31 is c50's total question count across all 9 knowledge points. All 166 preview files were regenerated; unit tests (3 local-preview cases including grouping/shared-color/local-number checks) and browser regression pass.

Follow-up: the generated preview/review/clean-preview HTML routes now send `cache-control: no-store`, preventing an iframe or new tab from showing an older cached preview after regeneration. `/api/local-preview/chunk-preview` returned 200 with `cache-control: no-store` in the smoke check; 29 unit and 1 browser tests pass.

## 19. Math-track continuation, conditional Single plans, orphan formula rows and concise knowledge (2026-12-24)

### 19.1 Uncolored formula rows are coverage, not a rendering bug

The standalone formula in c50 was `p7` (`q = -(ů Δx) Δc/Δx.`); its MathML was rendered correctly but the paragraph was in a **source-only row** because no accepted knowledge point listed `p7` in `sourceParagraphs`. The same applies to c51 `p33` (`∂c/∂t = κ ∂²c/∂z² ... Δc/T ... κΔc/h²`) and several other formula/figure paragraphs. The preview now labels these rows `该段落未被任何知识点或数学目标引用 — 占位`.

After the c50 knowledge rerun below, c50 `p7` and `p14` are cited by persisted math targets and appear inside colored knowledge groups. c51/c52 were not rerun in this change; their older artifacts therefore still show their formula-only rows as unhighlighted until the same knowledge + question rerun is done for those chunks.

### 19.2 Math-track wiring (previous gap found)

The bundled core `src/core/chunking/server/knowledge.js` already had `math_targets` prompt/normalization and audit helpers, but the live workflow discarded `inventory.mathTargets` in `extractFromWindow`, and `questionChunk` had no math-aspect planner. Consequently no math targets were saved and no aspect questions were generated.

Now implemented:
- `extractFromWindow` returns `inventory.mathTargets`; `knowledgeChunk` persists active linked targets to `math-targets.jsonl` via artifact kind `mathTarget` (`artifacts.readMathTargets`). Each target stores `mathTargetId = <windowId>::<rawId>`, type, statement, equations, variables, assumptions, derivation steps, applicability, evidence, source paragraphs and the linked accepted knowledge ID. Targets are linked by `linked_points` when present, else by shared source paragraphs, else the window's first accepted knowledge.
- Knowledge reruns tombstone prior accepted knowledge, prior math targets and prior accepted questions for the chunk (same `superseded-by-rerun` contract as question reruns).
- `questionChunk` reads active math targets; `mathAspectPlansFor` ports `chunks-q-factual`'s aspect directives/type table (governing equation, quantitative relationship, derivation, assumption set, applicability, limiting case, empirical/scaling relation). Each aspect plan is conditional on the target type plus available equations, >=2 variables, assumptions, derivation steps and applicability; at most `question.mathMaxAspects` (default 3) per target. Settings: `question.mathTrack` (default true), `question.mathMaxAspects` (1–3), exposed in Question Settings UI and `workflow-defaults.json`. Question records now carry `track`, `aspect`, `mathTargetId`; `sourceParagraphs` uses the math target's source paragraphs for aspect questions.
- `chunk-preview.js` renders a `math-target-card` (statement, equations as MathML, variables) in the linked knowledge row, includes the target's source paragraphs in the left source group, and shows only questions for matching `mathTargetId` beneath it. Unlinked targets get standalone rows. Legend updated; question cards show `aspect:<name>` badges.

### 19.3 Single count was forced, now conditional as in reference

Before: `singleMaxPlans=1` and no math-aspect planner, so exactly one base Single per knowledge point. `chunks-q-factual` generates one base individual plan per knowledge plus up to 3 aspect plans per linked math target (conditional), in addition to Basic concept-slot plans (1–3) and optional math aspects. This port now does the same; `question.maxQuestionsPerChunk=0` has no cap.

`config/questions-all-knowledge.json` was replaced with `basic:true, single:true, counterexample:false, basicMaxPlans:0, singleMaxPlans:1, mathTrack:true, mathMaxAspects:3, maxQuestionsPerChunk:0` and used for c50.

### 19.4 Concise knowledge points and retry selection

- `KNOWLEDGE_PROMPT_VERSION` is now `knowledge-analysis-v7`; prompt requires one concise core-claim sentence (target ~18 English words / 35 Chinese chars, never >140 chars). Workflow `validateKnowledgeFormat` hard-rejects propositions over `MAX_KNOWLEDGE_PROPOSITION_CHARS = 140` and feeds the issue into retry.
- Retry logic now keeps only the **best single complete attempt** per window instead of unioning accepted points from different attempts (which had produced near-duplicates when a format failure forced a full-window retry). For the current c50 artifacts the best complete attempt per window was retained (9 points).

### 19.5 c50 final result (after rerunning knowledgeChunk + questionChunk with the new settings)

- Accepted knowledge: **9**, proposition lengths **115–139 chars** (average **128.3**), down from old lengths **279–451** (average 342): about **62.5% shorter**, every new point below half of even the shortest old point (139.5).
- Math targets: **7 active** (types governing_equation, quantitative_relationship, scaling_relation, derivation), covering c50 formula/source paragraphs including `p7` and `p14`; example targets: w1/M1 → w1::a2::k2 (p3,p5,p6); w2/M1 → w2::a1::k1 (p7,p8,p9,p10,p13); w3/M1 → w3::a3::k1 (p14,p15); w3/M2 → w3::a3::k2 (p17–p20); w3/M3 → w3::a3::k4 (p21); w4/M1 → w4::a2::k1 (p24–p28); w4/M2 → w4::a2::k2 (p29–p31).
- Accepted questions: **40 total** = **15 Basic** + **25 Single**, where the 25 Single = **9 base Single** (one per knowledge) + **16 math-aspect Single**. Aspect distribution across the 7 targets: mathematical_expression 5, derivation 5, applicability 2, variable_effects 2, term_meaning 2 (some K have 2–3 aspects, some 0 where no linked math target). Task stats: rejected 1, invalid 1, failures 0; every knowledge point has at least one accepted Basic and its base Single.
- Preview c50 within tab: 15 rows = 9 knowledge groups + 6 uncovered source-only paragraphs; 9 knowledge cards, 7 math-target cards, 40 question cards (each once); `review.md` c50 = Knowledge (9), Questions (40); whole-book accepted questions = 42 (c50 40 + c51 1 + c52 1).

Tests after changes: 31 unit tests (including math-aspect conditional plan test, math-target preview grouping/shared-color test), browser regression and integration/standalone smoke (see final run). c51/c52 old artifacts remain long/single-only until rerun.

## 20. Clean-stage figure/table separation, on-demand retrieval and chunk47 regression (2026-12-24)

### 20.1 Change implemented

- Added `src/workflow/services/resource-store.js`. It scans cleaned Markdown for standalone figure captions, table captions and complete table bodies (Markdown pipe tables and HTML tables), removes those blocks from the prose stream, and writes them verbatim to a sibling `<stem>-resources.jsonl` under the cleaned directory. Each resource stores `resourceId`, `kind` (`figure`/`table`), `label`, normalized label, caption, raw caption, table content, retrieval text, nearest heading, source line range and order.
- `cleanBook` now runs the extraction after `md-clean`, overwrites `<stem>-processed.md` with the prose-only Markdown, and records `resourcesPath`, `resourceCount`, `resourceStats` and `proseOnly: true` in `clean.json`. Captions/tables are therefore absent before chunking and can no longer split a logical paragraph; they remain available separately.
- Added on-demand access in `resource-store.js`: `resourcesReferencedByText` and `formatResourceContext` only fetch resources whose Figure/Table label is actually mentioned by the current text. `questionChunk` reads the Step-1 sidecar through `clean.json` and appends only those mentioned captions/table bodies to the generation context (bounded by max chars); unreferenced resources are not injected.
- Knowledge/math-target source mapping now bridges every intervening paragraph between the first and last matched evidence paragraph. If the model quotes only sentences around a formula, the intermediate formula paragraph is retained in `sourceParagraphs` instead of producing a broken source span.

### 20.2 Fresh clean/chunk/title run

Run `intro-gfd-resources` on the same GFD book:

- Input: 33,336,591 chars / 21,135 lines; Step-1 mode legacy.
- Cleaned prose-only size: about 1.55M chars (before resource extraction 1,635,531 chars).
- Extracted resources: **303** = **282 figure resources** + **21 table resources**; 282 figure captions, 11 table captions, 17 table bodies (some tables are captions only or appendix table blocks without a caption).
- Example: `fig-5-5` (line 3058, heading 5.2 Turbulent diffusion) contains the full Figure 5-5 caption; `fig-5-6` (line 3108); `tab-1.1` contains both caption and the 258-char table body; `tab-4.1` body present. `processed.md` no longer contains `Exchange between two adjacent cells` or the table rows.
- Chunker: **158 chunks** after cleanup (coverage 96.1% of cleaned source).

### 20.3 Regression on nearby chunk47 (the relocated Section 5.2/formula passage)

Because chunk boundaries shifted, new chunk 47 is the chunk containing the formerly orphaned Figure 5-5 / formula sequence (new chunk 50 is Section 5.6 and no longer contains it). Chunk 47 has 14,791 chars / 62 paragraphs. Its cleaned paragraphs are now:

- p3: “Consider the two adjacent cells of Figure 5-5 … The net flux q … is:”
- p4: `$$ q = c1 u - c2 u = -u Δc $$`
- p5: “where Δc … Multiplying and dividing by distance Δx … we may write:”
- p6: `$$ q = -(u Δx) Δc/Δx $$`
- p7: “When considering the variation … we may approximate the previous equation to”
- p8: `$$ q = -D dc/dx, tag{5.11} $$`

The Figure 5-5 caption is not a paragraph in the chunk; p3–p7 are contiguous in the same paragraph group and formula paragraphs are retained. The prose still mentions `Figure 5-5`, so the caption is available for on-demand retrieval from `fig-5-5`.

Chunk47 regression with `config/questions-all-knowledge.json` (Basic + base Single + conditional math-aspect Single):

- Knowledge: **17 accepted**, proposition lengths **117–136 chars** (concise ≤140 validator).
- Math targets: **17 active** linked to knowledge, spanning types governing_equation / quantitative_relationship / scaling_relation / other_mathematical / derivation.
- Specific continuity: knowledge `w1::a2::k2` source paragraphs are **p3–p7** (proposition: adjacent-cell eddy exchange yields net flux proportional to concentration difference, recast with Δc/Δx when eddy size is small); linked math target `w1::M1` source paragraphs are exactly **p3–p7**. Both include the intermediate display formulas p4 and p6 (the old caption/figure split is gone).
- Questions: **95 accepted** = **35 Basic** + **60 Single**; the 60 Single = **16 base Single** + **44 math-aspect Single** (one knowledge point has no accepted base Single but still has 3 accepted Basic; aspects across 14 knowledge points). Rejected 10, invalid 3, generation failures 0; every accepted knowledge point has at least one accepted question (per-knowledge total 2–8).
- Preview regenerated only for chunk47: **17 knowledge rows + 3 uncovered source-only rows**, 17 math-target cards, 95 question cards and 111 MathML nodes. Row for `w1::a2::k2` contains source p3–p7, formulas `q = c1 u - c2 u = -u Δc` and `q = -(u Δx) Δc/Δx`, six local questions Q1–Q6, and does **not** contain the Figure 5-5 caption text; `Figure 5-5` remains only as an inline reference.

Automated tests after changes: `npm test` **35/35** (3 resource-store tests + source-bridging test added), browser **1/1**, integration **6/6**, standalone smoke passed (standalone copied repo 35 tests: 32 pass / 3 skipped).

## 21. Dynamic semantic windows inside chunks; chunk47 second regression (2026-12-24)

### 21.1 Root cause

`buildWindows` previously cut a chunk as soon as a fixed character interval (default `knowledgePointInterval=2000`) was crossed, at whatever paragraph boundary came next. In chunk47, window w1 reached the target immediately after p7, whose text ends with the unfinished lead-in “… we may approximate the previous equation to”; the next window began with p8 `$$ q = -D dc/dx, tag{5.11} $$`. The window boundary, not the cleaned source, was splitting the lead-in from its display formula. `sourceParagraphsFor` also expanded only the first-to-last matched quote span, so trailing formulas/continuations belonging to the cited sentence could be omitted even inside one window.

### 21.2 Implemented semantic-inside-chunk partition

- Added `analyzeParagraphBoundary`, `segmentSemanticAtoms`, `expandSpanToSemanticAtoms` and rewrote `buildWindows` in `src/workflow/stages/knowledge.js`.
- Before packing windows, paragraphs are grouped into indivisible **semantic atoms**:
  - next display formula (`$$`, `\[`, equation environments) attaches to the preceding lead-in;
  - after a display formula, a lowercase/connector continuation (`where`, `with`, `and`, `on`, `to`, etc.), another formula, or a footnote stays attached;
  - a prose paragraph ending in `:`, comma, unfinished suffix (`to`, `we have`, `following equation`, etc.) or without sentence punctuation never closes a boundary;
  - heading-only, footnote and continuation paragraphs are attached to the unit they belong to;
  - a new capitalized sentence or a section heading is a safe boundary after completed prose.
- Windows are packed only at whole-atom boundaries. The configured interval is a dynamic guide: add atoms until reaching the target; if the next atom crosses the target, stop before it only when the current boundary is closer to the target than the overshoot; never split an atom; `maxWindowChars` remains a hard model-safe cap. Section headings start a fresh window once the current window has at least half the target.
- Window records now carry `dynamicWindow`, `quota`, `boundaryStartReason`, `boundaryEndReason`, `semanticBoundaryAfter` and `semanticSegmentation` (atoms, target/actual chars, dynamic adjustment, forced cap splits if any); `knowledge-windows.jsonl` and `window-coverage/<chunk>.json` record the strategy and lengths/quotas/boundaries. `extractFromWindow` uses the dynamically computed `window.quota`.
- `sourceParagraphsFor` and math-target persistence now bridge the first/last cited paragraphs and then expand to complete semantic atoms. A citation inside a lead-in/formula/continuation unit always returns the whole unit, so a QA context cannot end on “to” or begin with an orphan formula.

### 21.3 Chunk47 new semantic partition (configured target 2000; max safe cap much larger)

23 semantic atoms → 7 windows:

| Window | Paragraphs | Chars | Quota | End boundary |
|---|---|---:|---:|---|
| w1 | p1–p6 | 1903 | 1 | balanced semantic boundary before target |
| w2 | p7–p13 | 2236 | 2 | target reached at semantic boundary |
| w3 | p14–p24 | 2306 | 2 | target reached at semantic boundary |
| w4 | p25–p35 | 1796 | 1 | balanced semantic boundary before target |
| w5 | p36–p45 | 1894 | 1 | balanced semantic boundary before target |
| w6 | p46–p52 | 1790 | 1 | balanced semantic boundary before target |
| w7 | p53–p62 | 2744 | 2 | chunk end |

Critical atoms include p3–p6 (lead-in + formula p4 + “where” + formula p6), p7–p10 (lead-in p7 + formula q=−D dc/dx p8 + “where D…” p9 + p10) and all later equation/continuation groups. w1 now ends at the completed p6 formula instead of p7; w2 starts with p7 and contains p8/p9—no boundary between a lead-in and its formula.

### 21.4 Chunk47 final regression (run `intro-gfd-resources`, after code fix)

- Accepted knowledge: **15**; lengths **91–139 chars** (all ≤140), source spans expanded to complete semantic atoms.
- Active math targets: **18**.
- Accepted questions: **87** = **32 Basic** + **55 Single**; the 55 Single = **15 base Single** + **40 math-aspect Single**. Every accepted knowledge point has exactly one accepted base Single and 1–4 accepted Basic; rejected 4, invalid 2, generation failures 0.
- Per-window accepted knowledge: w1 1, w2 2, w3 3, w4 2, w5 1, w6 4, w7 2. Accepted per-knowledge question totals range 3–11 (w4::a2::k1 and w5::a2::k2 each have 7 aspect Singles because they carry multiple linked targets).
- Example continuity check: `w1::a1::k1` source is **p2–p6** (window w1 p1–p6) and ends at completed formula p6; `w2::a1::k1` source is **p7–p11** (window w2 p7–p13), including the formerly cut lead-in p7 → formula p8 `q=-D dc/dx` → continuation p9 “where D …” → p10 → p11. No knowledge row ends on p7's dangling “to”. The Figure 5-5 caption remains in the sidecar only.
- Regenerated preview: 15 knowledge rows + 2 uncovered source-only rows, 18 math-target cards, 87 question cards, 121 MathML nodes. Local question numbering now follows render order (base/general first, then aspects beneath each target card).

Tests after final changes: `npm test` **37/37**, browser **1/1**, integration **6/6**, standalone smoke passed (37 tests copied: 34 pass / 3 skipped).

## 22. Undelimited math in generated question text rendered as raw notation (2026-12-24)

- Reported chunk47 question: `In infinitesimal-volume tracer conservation, ∂c/∂t = −∂q_x/∂x − ∂q_y/∂y − ∂q_z/∂z, what physical meaning does each term on the right-hand side have?`.
- Root cause: KaTeX/MathML masking only recognized `$...$` / `$$...$$`. This generated question contained plain Unicode math (∂, −, Unicode fraction style) with raw `_` subscripts and no delimiters, so `renderMarkdownWithMath` left it as literal text.
- Fix 1 (display robustness): `src/web/server/markdown.js` now runs a second masking pass over undelimited plain math token groups. A group is converted only when it contains a strong math signal (Unicode math/Greek symbol, raw TeX command, short base raw subscript/superscript such as `q_x`, `c_{2}`, standalone math operator) plus adjacent math-like tokens; dangling operator groups are rejected. Inline code, fenced code, HTML tags/attributes, currency and long snake_case identifiers are skipped; existing `$...$` / `$$...$$` handling is unchanged. The reported question now yields `<math>` with proper `<msub>` for q_x/q_y/q_z and no visible raw underscore in the preview.
- Fix 2 (generation): all five question prompt templates (Basic, Individual, Counterexample, Within-document group, Cross-document group) now explicitly require inline LaTeX wrapped in single dollar delimiters and forbid bare Unicode/ASCII math with raw underscores/carets.
- Regenerated the existing chunk47 preview in `intro-gfd-resources`; the reported card shows one MathML expression and no raw `q_x` underscore. Current stored question text remains source-faithful; the renderer handles it at display time.
- Tests added `tests/workflow/math-render.test.js`: reported Unicode equation compiles, raw ASCII math compiles, prose/currency/code/snake_case remain literal, explicit dollar math still works, all five prompts contain the delimiter rule.
- Verification: `npm test` **40/40**, browser **1/1**, integration **6/6**, standalone smoke passed (40 copied tests: 37 pass / 3 skipped).

## 23. Three-model registry, OpenCode session routing, chunk47 answers/thinking and whole-book pipeline

### 23.1 Model registry (3 unique models)

`config/models.json` + `data/models.local.json` now contain exactly three registered models; duplicate per-role aliases and `deepseek-v4-pro` were removed. All roles formerly bound to role-specific DeepSeek aliases now use the canonical official model, except simple format/classification checks which use local Qwen4:

| Model key | Provider / endpoint | Model | Context | Max output |
|---|---|---|---:|---:|
| `deepseek-flash` (default) | DeepSeek official `https://api.deepseek.com/v1` | `deepseek-flash` | 1,048,576 | 393,216 |
| `deepseek-v4.1-flash` | OpenCode Go `https://opencode.ai/inference/go/openai/v1` | `deepseek-v4.1-flash` | 1,000,000 | 384,000 |
| `qwen4` | local tunnel `http://127.0.0.1:18000/v1` (SSH `tethys-llm`) | `Mohammed-nabulsi/Qwen4-35B-A3B-AWQ-W4A16` | 266,240 | 266,240 |

- Official and OpenCode limits were read from each provider's `/models` metadata (`context_window`/`max_output_tokens` and `limit.context`/`limit.output`). Qwen4 limits were read from vLLM `/v1/models` `max_model_len` and its launch command (`--max-model-len 266240`); a max_tokens=266240 chat probe succeeded.
- `config/model-assignments.json`: `knowledgeFormatJudge`, `questionFormatJudge`, `crossQuestionFormatJudge`, `crossKnowledgeFormatJudge`, `disciplineClassification` → `qwen4`; all other roles → official `deepseek-flash`. OpenCode Go is registered as fallback (not default for main generation).
- All three models passed project `testModel` after adding OpenCode Go's required `x-opencode-session` header to every embedded OpenAI-compatible client (`answers`, `chunking`, `questions`, `thinking`, `classification`, `markdown`). Without that header OpenCode Go returns HTTP 400 `MissingSessionID`.
- Added `scripts/watch-model-health.cjs`: polls Qwen4 `/health` and OpenCode Go `/models`; if Qwen4 is down, it moves the five simple roles to OpenCode Go, and if OpenCode is also down, to official `deepseek-flash`; if OpenCode fails while any role still points to it, that role is moved to official DeepSeek Flash. Logs to `data/logs/model-watch.log`; PID to `data/logs/model-watch.pid`.
- Added `scripts/run-intro-gfd-pipeline.cjs` and `config/knowledge-tolerant.json` (`knowledge.strictCoverage=false`) to resume the long run. The tolerant setting is needed for TOC/front-matter chunks (c1–c22) whose windows legitimately yield zero knowledge points; their knowledge tasks now succeed with 0 accepted instead of blocking all downstream question tasks.

### 23.2 Chunk47 answer + thinking execution (`intro-gfd-resources`)

- 87 accepted chunk47 questions were given downstream tasks: 55 Single + 32 Basic. Stale downstream tasks from superseded questions (34 pairs) were removed.
- Answers: **87/87 accepted** (55 Single + 32 Basic), model recorded as `deepseek-flash` (official); answer length 363–4388 chars.
- Thinking: **87/87 accepted**, thinking length 643–3681 chars.
- Every accepted chunk47 question has both an accepted answer and accepted thinking artifact.

### 23.3 Whole-book question pipeline (background, in progress at documentation time)

Orchestrator PID in `data/logs/intro-gfd-pipeline.pid`, log `data/logs/intro-gfd-pipeline.log`. Sequence:
1. chunk47 answer/thinking (completed)
2. whole-book `knowledgeChunk` for remaining 157 chunks using `knowledge-tolerant` (running; TOC chunks c1–c22 complete with 0 points; c23 3 accepted points; c47 already 15 points)
3. whole-book `questionChunk` for remaining 157 chunks with `config/questions-all-knowledge.json`
4. `basicDedupBook`
5. `classifyQuestion` for all accepted questions (classification + basic stats; discipline classification/format judges on Qwen4)

Status at 2026-12-24 19:02 local: knowledge 24/158 succeeded, 1 running, 133 pending, 0 failed in the tolerant rerun; watcher reports qwen=ok opencode=ok qwenRoles=5. The question/statistics phases are queued in the same resumable orchestrator and will run after knowledge reaches the whole book.

## 24. Workflow Graph split into two selectable standalone routes (2026-12-25)

- The combined graphy audit diagram mixed two independent question-generation routes. Added `graph/scripts/workflow-routes.mjs` and route-aware rendering/HTML/build/verification.
- **Route A — Chunk 内 Basic / Single 问题** (`output/workflow-within.html` + `.png`): cleanBook/chunkBook → knowledgeChunk (4-1..4-3) → questionChunk (4-4..4-6) → basicDedupBook (4-7) → question stream → per-question classify/answer/thinking/final stats. **9 visible route boxes, 17 substructures, 23 route edges**. Initial release used a 1520×1520 square canvas and left large empty areas; a later 2026-12-25 layout pass placed prep/outputs/legend in one top band and the three generation phases in a full-width horizontal row (`knowledgeChunk → questionChunk → basicDedupBook`), producing a content-hugging **1520×1060 SVG / 3040×2120 PNG** (verifier requires width 1520, height ≤1150, aspect ≥1.25). No pairInit/pairScreen/pairRelation/crossSynthesis/crossQuestion or 5-x nodes.
- **Route B — 跨 Chunk 问题生成** (`output/workflow-cross.html` + `.png`): shared prep + chunk knowledge prerequisite → pairInit/pairScreen/pairRelation → crossSynthesis → crossQuestion → shared per-question QA. **12 visible route boxes, 23 substructures, 30 route edges**, same square dimensions. No questionChunk/basicDedupBook or 4-4..4-7 nodes. The 4-3 → 5-2 wait dependency remains visible.
- Shared preparation (clean/chunk), chunk-knowledge prerequisite (4-1..4-3), and per-question QA (6–10) intentionally appear in both standalone graphs so each can be read end-to-end; the two generation branches themselves are disjoint. Union covers all 27 visible substructures; titleBook remains hidden.
- `output/workflow.html` is now a selector with two tabs (线路 A / 线路 B); switching tabs hides the other iframe and updates full-page/PNG links. Each route page has its own title, route note, stats, filtered structure-details cards (17 vs 23), findings and PNG link. The main Web **Workflow Graph** page embeds this selector and also exposes direct links to both standalone route pages.
- Graph outputs now exactly: `workflow.html` (selector), `workflow-within.html/.png`, `workflow-cross.html/.png`. `scripts/import-local-graphy.js` imports all five files plus README; obsolete combined `workflow.png` removed from both graph output and the main Web snapshot.
- Verification: graphy `npm run build` (analyzer + SVG + PNG + route isolation gate) passed; graphy `npm test` **7/7**; main `npm test` **40/40**, `npm run test:browser` **1/1**; Playwright selector smoke verified tab switch loads route titles and 17/23 `.wf-node` groups.

- Follow-up layout optimization verified: Route A SVG `1520×1060`, PNG `3040×2120`; Route B unchanged `1520×1520` / `3040×3040`. Graphy `npm run build` and `npm test` 7/7 passed; main `npm test` 40/40 and `npm run test:browser` 1/1 passed after re-import.

## 25. Chunk Preview: Thinking-before-Answer stack and LaTeX delimiter math (2026-12-25)

- `src/workflow/services/chunk-preview.js`: question cards now render a single-column `.qa-stack` instead of the previous two-column `.qa-grid`; **Thinking is shown first, Answer below it**, separated by a dashed rule. Legacy `.qa-grid` rules removed (including the mobile override).
- Root cause of uncompiled math: c47 answer/thinking artifacts use standard LaTeX `\(...\)` inline and `\[...\]` display delimiters, while `src/web/server/markdown.js` only masked `$...$` / `$$...$$` and plain-math heuristics; `\\` was consumed by Markdown leaving raw TeX or fragments.
- `src/web/server/markdown.js`: `maskMathForRender` now scans unescaped `\(...\)` and `\[...\]`, renders the body through the existing vendored KaTeX MathML renderer (display mode for `\[...\]`), and restores tokens after Marked. Currency `$` handling and plain-math fallback are unchanged; malformed/unsupported formulas fall back gracefully.
- Regenerated all **158** intro-gfd chunk preview HTML files using the new renderer. c47 preview now has 87 stacked question cards; 734 source answer/thinking rows render with zero residual `\(`, `\)`, `\[`, `\]` or raw TeX commands. Browser smoke: 87 cards, `.qa-stack` computed `display:flex/flex-direction:column`, Thinking top < Answer top (e.g. 503px vs 930px), 2860 MathML `<math>` elements (589 display), no raw delimiters, no page errors.
- Tests added: backslash-delimited inline/display LaTeX compiles to MathML without raw LaTeX; generated chunk preview has `.qa-stack`, no side-by-side grid, and Thinking heading before Answer in each card. `npm test` **41/41**, `npm run test:browser` **1/1** passed.
- Pipeline remains paused at the user's earlier request; preview regeneration only rewrote static HTML and did not restart workers.

## 26. Basic question source-grounding + Basic answer/thinking concision (2026-12-25)

### 26.1 Why "What are turbulent eddies in fluid flow?" happened

Observed c47 artifact: `questionId ...::c47::w1::a1::k1::plan:basic:1::a3`, `basicConcept/concept: "turbulent eddies"`. Source c47 only says "random turbulent fluctuations" and "single eddy"; proposition says "Turbulent diffusion arises from random eddies..." and does not contain "turbulent eddies".

Root-cause chain:
1. Knowledge extraction (`src/core/chunking/server/knowledge.js`) required `source_evidence` to be verbatim, but `key_entities/key_processes/key_variables` were only trimmed/deduped/sliced in `normalizeInventory`. The model normalized "random turbulent fluctuations" + "single eddy" into the new anchor `turbulent eddies`; it entered accepted `knowledge.jsonl` under `keyEntities`.
2. `src/core/questions/server/basic-plans.js` built concept slots from `keyEntities ∪ keyProcesses` using word hit ratio `>=60%` against the proposition. `turbulent` + `eddies` both occurred separately in the proposition, so the combined phrase became a plan concept. A non-existent fallback concept `"the core claim of this knowledge point"` could also seed a Basic plan.
3. The Basic generation prompt said the concept must appear in the plan or proposition; once the plan carried the invented concept this rule was self-satisfying. It asked for an encyclopedic definition of the plan concept.
4. `judgeQuestionValue` (QCHECK) explicitly allowed "answerable from established fluid dynamics knowledge" and QCHECK said not to treat the chunk as a hard boundary; the accepted reason was literally "answerable from established fluid dynamics knowledge".
5. `validateQuestionFormat` only checks independence; `question-leakage` only checks leakage/copying; hard checks only check non-empty/IDs/sourceParagraphs. `evidenceQuotes` were not verified or required to cover the question's subject in the new workflow; the two real quotes (about "turbulent diffusion"/"single eddy") passed despite neither containing "turbulent eddies".

Fixes:
- `knowledge.js`: `normalizeInventory` filters `keyEntities/keyProcesses/keyVariables` to complete normalized surface phrases appearing verbatim in the current source window; dropped counts are logged in `dropped`. Prompt rule now forbids merging words/synonyms into a new term (uses the turbulent eddies example explicitly).
- `basic-plans.js`: concept slots must pass `isConceptGrounded` — full phrase in BOTH accepted proposition and source context; word-ratio slotting removed; fake "core claim" fallback removed; no grounded concept → no Basic plan.
- New `src/core/questions/server/grounding.js`: deterministic `validateBasicQuestionGrounding` requires grounded concept in proposition + Source Context, question's head asks directly about that concept, evidence quotes are verbatim in Source Context, and at least one quote contains the concept phrase. Retry feedback is explicit; exhausted grounding failures are recorded `status=invalid`, `businessStatus=grounding-invalid`, never accepted. Stage `questions.js` runs this before value/format checks, stores `groundingCheck`, and includes concept/question_type/evidence/proposition in value-judge payloads.
- Basic prompt and QCHECK now explicitly reject normalized/synthesized technical terms and outside-knowledge definitions; real quotes about related words are not sufficient.

### 26.2 Why Basic answers/thinking were extremely long

- Basic only branched at question generation. `answerQuestion`, `thinkingQuestion`, `qaSettingsFor`, `runAnswerPipeline` and QA-R prompts never received `questionType`; Basic answers used the same four-stage "complete scientific synthesis" pipeline and same 393k-token model output ceiling as advanced questions.
- Stage 2 enhancement demanded `integrated_knowledge` + completed definitions/mechanisms/qualifications; Stage 3 received the full Stage 1+2 JSON and was told to produce a "complete" answer, with only generic proportionality guidance. Thinking prepare received all four answer-stage outputs; thinking generate had to preserve the whole plan and explicitly "Do not impose a universal word limit"; thinking validate only checks format and never compressed. ACHECK/answer-format rewarded completeness, with no length penalty. Repair was not the cause (13 c47 repairs all shortened; many long Basic answers passed first try).
- c47 measured (unique accepted set): Basic answer median 1738 chars / max 4388; Basic thinking median 1721 / max 3681 — longer than non-math Single. 15/32 Basic answers exceeded 1900 chars and all passed on attempt 1.

Fixes:
- New `src/core/common/question-budget.js`: Basic answer target 35–90 words, **hard max 900 chars**; Basic thinking target 40–100 words, **hard max 800 chars**; type-aware directive text for all answer stages and thinking prepare/generate. Non-Basic types are unaffected.
- `src/core/answers/prompts.md` + `thinking/prompts.md`: added `{{question_type_directive}}` to four answer stages and thinking prepare/generate; loaders validate/fill it.
- `runAnswerPipeline` accepts `questionType`; `qa.js` passes it; QA-R `settings.questionType` flows to both prepare and generate prompts. Directives tell Basic to extract only definitional info, keep Stage 2 minimal, not reproduce derivations/examples/unrelated mechanisms, avoid source-reporting prose, and respect the hard length budget.
- `validation.js` hard checks now reject over-budget Basic answers/thinking before LLM judges; issues flow into answer repair and thinking retry. Answer repair / answer-format prompts receive the Basic contract and explicit no-source-leak rule. `config/prompts/answer-{format,repair}.md` updated accordingly; thinking candidates now carry `questionType`.
- Tests: new `tests/workflow/question-grounding.test.js` (5 tests: anchor filtering, grounded plans/no fallback, reject reported question with real related quotes, accept grounded/ reject off-concept/fake/concept-free quotes, directives + hard budgets). Mock Basic responses now grounded (`What is <concept>?` + verbatim concept quote). `npm test` **46/46**, `npm run test:browser` **1/1** passed.
- Existing c47 artifacts/previews were generated before this fix and are intentionally not mutated while the pipeline is paused; rerun/reset of c47 question + downstream answer/thinking/classification/finalStats is required to replace the old accepted records. On new c47 plan evaluation only 10 grounded Basic concepts remain (vs 68 distinct accepted Basic concepts in the raw old ledger; 32 accepted in the final c47 result after value/dedup).

## 27. Reading-note extraction experiment on chunk c48 (2026-12-25)

- User asked to change knowledge extraction from atomic scientific propositions toward study notes using the fixed form: `这段话讲了……。我应该从这段文字中掌握……知识。`, and to test it on chunk c48. Old c48 knowledge/task state was backed up under `runs/intro-gfd-resources/rerun-backups/c48-reading-notes-*` before rerun.
- Added an opt-in extraction style `knowledge.extractionStyle = "reading_notes"` (`config/knowledge-reading-notes.json` for the experiment); legacy proposition extraction remains the default for other chunks/pipelines.
- `src/core/chunking/server/knowledge.js`: new `KNOWLEDGE_READING_NOTES_PROMPT_ZH` asks for paragraph-group study notes rather than atomized claims: Chinese `passage_summary` + `learning_objective`, exact source-evidence quotations (English verbatim), 1–3 notes per window. `composeReadingNote` deterministically composes `note = 这段话讲了{summary}。我应该从这段文字中掌握{objective}知识。`; `normalizeInventory` accepts `note/passage_summary/learning_objective` and stores note + proposition/knowledgeText + `extractionStyle: reading_notes`; strips accidental duplicate `这段话…` prefixes; anchor grounding still filters key entities/processes/variables to source surface phrases.
- `src/workflow/stages/knowledge.js`: passes style to the prompt builder; in reading-note mode bypasses the questionability value judge (notes are study notes, not candidate question claims) and uses deterministic note validation: exact two-part pattern, max 600 chars, non-empty verbatim sourceEvidence (plus existing hard source-paragraph checks). Legacy 140-char proposition cap applies only to proposition mode.
- `src/workflow/services/prompts.js`: `knowledgeExtraction` forwards `style` to `buildKnowledgePrompt`.
- c48 rerun result: **14 accepted reading notes across 6 windows**, all matching exact two-part form, lengths **157–375 chars**, each with 3–4 verbatim evidence quotes and mapped source paragraphs; preview c48 regenerated and shows the notes; old 19 propositions are tombstoned rejected and 13 old math targets superseded. Reading-note mode currently emits `math_targets: []`, so c48 has no active math targets in this experiment; downstream question/answer/thinking/classification were not rerun for c48.
- Tests: reading-note normalization/composition/prompt mode covered in `tests/workflow/question-grounding.test.js`. `npm test` **47/47**, `npm run test:browser` **1/1** passed.

## 28. Conceptual reading-note workflow v2 and c48 regression through question generation (2026-12-25)

- User refined the learning-note format to three parts: `title` (concept heading), `passage_summary` (holistic "这段话讲了什么", not detail-grubbing and not over-broad), `learnings` (2–4 "可以学到什么" learning objectives). Notes are conceptual study notes; questions are then generated from them. Asked how the original math scan and Basic question generation fit the new workflow.
- Extraction v2 (`src/core/chunking/server/knowledge.js`, `KNOWLEDGE_READING_NOTES_PROMPT_ZH` v2, `concept-notes-v2`): one LLM window call outputs title/passage_summary/learnings + verbatim source_evidence + source-grounded `key_concepts` **and** the retained `math_targets` math scan schema. Math scan is integrated into the same extraction rather than dropped. `composeReadingNote({title,passageSummary,learnings})` produces the Markdown note. `normalizeInventory` validates title/summary/learnings; `key_concepts` are filtered to verbatim source phrases that also occur in the note's verified evidence quotes.
- Workflow integration: (a) **Math scan** → `math_targets` linked to note IDs → existing `mathAspectPlansFor` math-track Single branch (unchanged aspects: derivation/expression/variable_effects/assumptions/applicability/limiting_case) generates math-aspect questions. (b) **Basic questions** → retained separate `basicPlansFor` + deterministic Basic grounding gate; concept slots now come from source-grounded note `key_concepts` (note mode accepts concept in `keyEntities` instead of Chinese summary), with a note-aware English definition prompt overlay. (c) **Advanced Single** → now driven by note `learnings`: `singleMaxPlans` default `1` creates one **integrated** Single plan per note covering its learning objectives together; `singleMaxPlans` 2–5 creates one plan per learning objective. Generic old Single plan is replaced only for note extraction.
- Value/format grounding bridge: reading-note Single plans attach note title/summary/learnings/key concepts and learning objective; math plans merge target `sourceParagraphs` into plan context and attach `math_target_focus` so generation + QCHECK see equations/variables/conditions beyond the parent note's paragraph subset. Note mode records `noteTitle/noteSummary/learnings/groundedConcepts/noteLearningObjective`; preview renders structured title + summary + bullets.
- c48 v2 extraction result (`config/knowledge-reading-notes.json`): **14 accepted conceptual notes across 6 windows**, each title + holistic summary (59–133 chars) + 3–4 learnings, 1–4 verbatim English evidence quotes; **19 active math targets** linked to notes. Note prompt also generates key concepts like Fourier series, vertical wavenumber, amplification factor, Lax-Richtmyer Theorem, diffusion time scale, etc.
- c47/c48 question regression (`config/questions-reading-notes.json`: basic true, singleMaxPlans 1, mathTrack true, mathMaxAspects 3, counterexample false): **69 plans = 27 Basic + 14 integrated-learning Single + 28 math-aspect Single**. Clean run (after purging partial first attempt; backup `runs/intro-gfd-resources/rerun-backups/c48-reading-notes-question-attempt1`): final active artifacts **35 accepted = 11 Basic + 9 learning Single + 15 math-aspect Single**; 32 rejected (incl. duplicate/value-batch removals and ambiguity rejections), 2 invalid (format/grounding); 24 Single downstream answer/classify tasks pending; no c48 answer/thinking/classification was run. c48 preview now shows 14 structured notes + 35 questions.
- `src/workflow/services/chunk-preview.js`: structured reading-note cards (title, 这段话讲了什么, 可以学到什么 bullets) in preview; legacy knowledge cards unchanged. `src/workflow/stages/questions.js`: note-mode inventory, integrated Single planning, note/math overlays, note fields in question records, QCHECK payload, and post-batch `acceptedMath` stat fix.
- Tests added for v2 normalization/composition, grounded key concepts as Basic plans, math-target preservation, and note-mode Basic grounding. `npm test` **50/50**, `npm run test:browser` **1/1**. Regression stopped at question generation; only c48 knowledge/question tasks rerun, watcher/pipeline otherwise unchanged.

## 29. Logic-first book/chunk framework and chunk 47/48 real regression (2026-12-25)

### 29.1 Architecture and regression gate

- The default `logicFirst.enabled=true` branch now performs understanding before assessment generation: `frameworkBook` (book purpose, chapter framework, title-only chunk-role hypotheses) → `logicChunk` (title-based task/search hypothesis, then complete-source paragraph map, logic nodes/edges and central chains) → `questionFamilyChunk` (normal, hidden-false-premise counterexample, true/false and four-option choice around the same chain) → four independent QA/thinking branches → `finalFamily` (eight output groups).
- Book-chunk roles are generated in bounded batches (default 30), with exact per-batch ID coverage and duplicate/omission rejection. The real 158-title book inventory produced 26 chapter entries and 158 chunk roles in six validated batches.
- Every source paragraph must be assigned exactly once in `paragraphMap`; unknown, omitted and duplicate paragraph IDs are hard failures. No Basic or legacy `knowledgeChunk`/`questionChunk` tasks are created on this branch. The former workflow remains available with `logicFirst.enabled=false`; legacy Web/API/browser tests now set that switch explicitly.
- The regression script requires two complete eight-group families, four completed variants per family, full one-to-one paragraph coverage and zero Basic questions. The diagram is `docs/workflow.{svg,png}` / `docs/logic-first-workflow.html`, also installed as the default Web workflow view.

### 29.2 Real model run `logic-first-c47-c48-v2`

Input was copied into `data/regression-input/intro-gfd-resources/`; all output was isolated under `data/regression-output/logic-first-c47-c48-v2/` so existing user runs were not overwritten. The run used real `deepseek-flash` generation and finished `completed` with exit code 0, 40 task records, 0 failed tasks and 0 open tasks.

| Chunk | Source/map paragraphs (unique) | Logic nodes / edges | Key chains found | Families emitted |
|---|---:|---:|---:|---:|
| c47 | 62 / 62 | 15 / 18 | 1 | 1 |
| c48 | 42 / 42 | 17 / 21 | 3 | 1 (the configured first central chain) |

- Final result: **2 families, 8 accepted question variants, 8 completed final QA records, 0 Basic questions**. Each family contains populated normal question/thinking/answer, counterexample question/thinking/corrective answer, true/false question/thinking/answer, and four-option multiple-choice question/thinking/answer.
- c47 targets the chain from unresolved eddy exchange to down-gradient closure, grid-dependent anisotropic diffusivities and the conservation-form diffusion equation. Its counterexample hides the reversed sign `q=+D∂c/∂x`; the answer derives the anti-diffusive consequence and then corrects it using symmetric exchange. Both counterexample answer evaluations recorded `detectedInAnswer=true` (c47 and c48).
- c48 targets the von Neumann derivation `ρ=1−4D sin²(kzΔz/2)`, the sawtooth-mode limit `D≤1/2`, equality at `ρ=−1`, and applicability qualifications. Its counterexample hides the claim that the general boundary caveat makes this constant-diffusivity criterion insufficient at `D=0.45`; the answer corrects it using the convex-update/discrete-maximum-principle argument. Both true/false keys are false and agree with the independently generated judgments; both choice keys are A and agree with the independently generated answers.
- Human-readable deliverable: `docs/logic-first-regression-c47-c48.md`. Canonical JSONL and per-family JSON remain under the isolated run's `step 10-final-statistics/logic-first-c47-c48-v2/` directory.

### 29.3 Automated verification

- `npm test`: **51/51 passed, 0 failed**. This includes the logic-first mock end-to-end test, full paragraph coverage, eight-field assembly, no Basic tasks/questions, runtime dependency declaration coverage, and legacy Web pause/resume/API regressions with the legacy switch explicit.
- `npm run test:browser`: **1/1 passed**. The browser checks the new default logic-first diagram, all 19 node definitions, `logicChunk` details, and the existing legacy run/artifact workflow.
- All changed JavaScript files passed `node --check`.

## 30. Logic Understanding web preview for pre-understanding nodes (2026-12-26)

- Added read-only service `src/workflow/services/logic-preview.js` (`getLogicFirstPreview`) and HTTP endpoint `GET /api/logic-preview` with `outputRoot` allow-list checks. It never calls directory-creating `paths.js` helpers, ignores manifests whose `outputDir` escapes `outputRoot`, and defaults to the book's latest run that actually has `book-framework`/`chunk-logic` artifacts (so a newer legacy run does not hide logic-first output).
- Added sidebar entry **Workflow → Logic Understanding** (`#/workflow/logic-preview`) showing sections A–G: book purpose/global logic/chapter framework, current chunk role and neighbours, pre-reading title hypothesis, source-verified task and hypothesis review, side-by-side source paragraphs and `paragraphMap` divisions, logic nodes/edges, and key chains (problem/reasoning/result/conditions/importance/quick check). Includes Book/Run/Chunk selectors, Output Root loader (also in the error state), JSON download, and clean placeholders for legacy runs.
- Tests added in `tests/workflow/logic-preview.test.js` (run selection fallback, c47→c48/numeric short ID switching, paragraph alignment, external `outputDir` isolation, legacy run placeholder, HTTP 200 and disallowed-root rejection) and in `tests/browser/ui.test.js` (sidebar navigation to Logic Understanding and back).
- Real-data Playwright verification against isolated root `data/regression-output/logic-first-c47-c48-v2/output`: loaded `Introduction to Geophysical Fluid Dynamics`, run `logic-first-c47-c48-v2` (26 chapters, 158 chunk roles); c47 rendered 62 source paragraphs and the eddy-diffusion key chain; switching the Chunk dropdown to `Introduction to Geophysical Fluid Dynamics::c48` rendered 42 source paragraphs and the von Neumann stability chain; zero `pageerror` events; screenshots visually inspected and removed.
- Full verification results: `npm test` **53/53 passed, 0 failed**; `npm run test:browser` **1/1 passed**; changed JavaScript files passed `node --check`; `git diff --check` clean. All temporary servers, browsers and screenshots from verification were closed and removed.

## 31. Narrative-only logic stage (book global logic -> chapter role/section logic -> buildWindows chunk narrative logic) (2026-12-26)

- `frameworkBook` rewritten for purpose-driven abstract global logic: `globalLogic` items follow the "第N步：… 目的是…；为了达成该目的，需要讲解…；因此，第X–Y章讲述…" pattern (appendix handled as a final step). Chapter `purpose`/`contribution` merged into one `role` ("为了讲清楚…，本章将…") plus ordered `sectionLogic` (`{section, logic}`). Batched `chunkRoles` now carry `mainThread` (主旋律). `logicFirst.narrativeLanguage` defaults to `"Chinese"`. Global chapter `chunk_ids` exact cover is validated before role batches run.
- `logicChunk` no longer runs a blind pre-reading hypothesis (`chunk-expectations` prompt deleted; registry now 36 prompts = 26 editable + 10 readonly). It takes `mainThread` directly from `book-framework` and segments source text with the original `buildWindows` knowledge-window splitter (`knowledge.knowledgePointInterval` default 2000, `windowOverlapParagraphs` default 0). LLM returns `chunkRoleConfirmed`, `mainTheme`, `narrativeChain` and `segmentMap` validated 1-to-1 against window segment IDs with exact `startParagraphId` anchor checks; source paragraph union coverage verified 100%. No `paragraphMap` / per-paragraph role, no `hypothesisReview`, no pseudo `knowledge` rows.
- Pipeline pauses after `logicChunk` by default (`logicFirst.stopAfter="logicChunk"`): `questionFamilyChunk` and all QA/knowledge tasks are not spawned, and `questionFamilyChunk` explicitly guards against narrative-only records lacking `keyChains`. Engine finishes with status `completed`.
- Web separation per user requirement: **Logic Understanding** shows ONLY book purpose/global logic steps and per-chapter merged role + `sectionLogic` (no Chunk selector, no chunk logic). **Local Stage Preview** gained Output Root input and Run selector (`getLocalPreview` now accepts `runId` and returns `book.runs`), displays the **Chunk 叙事逻辑** card (main thread, confirmed role, abstract narrative chain, segment role/summary/transition with expandable original text) above legacy previews, and is reachable directly from Logic Understanding's handoff button carrying root/book/run. Legacy iframe preview is only rendered inline when legacy knowledge/questions exist so legacy browser tests keep passing.
- Workflow graph metadata updated (`logicChunk` label/inputs/outputs/promptIds/toggles, paused edge condition), node count still 19. `docs/workflow.{svg,png}` and `docs/logic-first-workflow.{html,svg,png}` regenerated to show the active narrative stage, the two preview pages, and dashed paused downstream stages.
- Real-model regression (`scripts/run-chunk-narrative-regression.js --run-id=narrative-c48-v1 --chunks=48`, `deepseek-flash`) on isolated root `data/regression-output/narrative-c48-v1/output`: `status=completed`, exitCode 0, 3 tasks (`titleBook` seeded + `frameworkBook` + `logicChunk`), 0 question/knowledge/QA tasks. Book framework: 9 global logic steps, 25 chapters all with `role` and `sectionLogic`, 158 chunk main threads (6 batches). c48: 6 `buildWindows` segments covering all 42 source paragraphs (p1–p8, p9–p22, p23–p30, p31–p35, p36–p37, p38–p42), 6-step abstract narrative chain, start anchors exact. Report written to `docs/narrative-logic-regression-c48.md`.
- Automated verification: `npm test` **53/53 passed**, `npm run test:browser` **1/1 passed**. Real-data Playwright verification: Logic Understanding loaded `narrative-c48-v1` (9 global steps, 25 chapter cards, no chunk selector), handoff button navigated to `#/workflow/local-preview` and auto-rendered c48's narrative card (6 segments, 42 paragraphs), expanding segment S1 showed original von Neumann source text, 0 `pageerror` events. Screenshots visually checked and deleted; all temporary servers closed. All changed JS passed `node --check`; `git diff --check` clean.

### 31.1 Transferred `narrative-c48-v1` into default `/Users/xsc/d/try/book` (2026-12-26)

- Copied only run-scoped directories from the isolated regression root into `/Users/xsc/d/try/book`: run ledger `earth corpus graphy/runs/narrative-c48-v1/`, book `step 03-titles/narrative-c48-v1/`, and book `step 04-knowledge-questions/narrative-c48-v1/`. Existing runs (`intro-gfd-local`, `intro-gfd-resources`), shared `statistics/statistics.json`, overviews and non-run folders were untouched. Path strings in copied JSON files were rewritten to `/Users/xsc/d/try/book` and the book's original Markdown `inputPath`.
- Verified default queries with NO explicit `bookId`/`runId`: `getLogicFirstPreview({ outputRoot: "/Users/xsc/d/try/book" })` and `getLocalPreview({ outputRoot: "/Users/xsc/d/try/book" })` both auto-select `Introduction to Geophysical Fluid Dynamics` and `narrative-c48-v1` (Logic Understanding returns 9 global steps / 25 chapters; Local Stage returns c48 with 6 segments and narrativeLogic).
- `scripts/run-chunk-narrative-regression.js` now defaults `--output-root` to `/Users/xsc/d/try/book` (override with `--output-root=...`) and stages input Markdown in workspace `data/regression-input/narrative-stage/<runId>/` so future runs write run-scoped outputs straight into the default book root without polluting book discovery or overwriting existing runs (`--run-id` must be new).
- Headless Playwright verification with default Output Root `/Users/xsc/d/try/book` and no manual input: Logic Understanding immediately rendered 9 steps for `narrative-c48-v1`, handoff button opened Local Stage and rendered the 6-segment narrative card, 0 `pageerror` events; temporary servers closed.

## 32. Original two-column preview restoration and c48 four-type QA/thinking/answer regression (2026-12-26)

### 32.1 Preview fix

- Cause of the broken UI: the previous Local Stage implementation hid the chunk preview iframe when a narrative chunk had no legacy knowledge/questions and substituted a custom HTML table that escaped source text without MathML compilation, without the original 8-color alternating highlight, card alignment or placeholders. Also `writeChunkPreviews` and `getLocalPreview` filtered questions through legacy `acceptedForTask("questionChunk", ...)`, which dropped all logic-generated questions.
- Restored `src/workflow/services/chunk-preview.js` to the original alignment-table structure (`table-layout: fixed`, 50%/50% columns, tabs `Chunk 内问题` / `跨 chunk 问题`, 8-color `PALETTE`, matching left/right `backgroundColor` and `2px` box-shadow, top alignment, single-page scroll, original `尚无思考 — 占位` / `尚无回答 — 占位` / knowledge placeholders, server-side KaTeX MathML via `renderMarkdownWithMath`).
- Narrative chunks render a top summary block (main thread, `chunkRoleConfirmed`, `narrativeChain`) and one alignment row per `segmentMap` segment: left = all original paragraphs of that `buildWindows` segment; right = narrative role card (counts as a highlighted card so per-row highlight assertions hold) + four-type cards belonging to that segment. Cards show `问答 QA` / `判断题` / `单选题` / `多选题` labels, Thinking above Answer, and choice options one per line; `assessmentMeta` answer keys/rationales are never rendered. Segments without assessments keep a placeholder card.
- `local-preview.js` and `writeChunkPreviews` now include accepted/completed logic-generated questions directly for logic chunks, and `app.js` (`pageLocalPreview`) always renders the chunk preview iframe when `chunkPreviewUrl` exists.

### 32.2 Four-type generation and c48 real-model run

- `questionFamilyChunk` on narrative `segmentMap` logic runs `runNarrativeAssessmentSets` (`assessmentSetsPerChunk`, default 1): `logic-question-family.md` + `logic-question-family-check.md` produce four English-stem items (`qa`, `trueFalse`, `singleChoice` with 4 options/1 key, `multiChoice` with 4–5 options/≥2 keys and ≥1 distractor) mapped to distinct segments when ≥4 segments exist. `normalizeAssessmentSet` validates non-empty stems, leakage phrases, option counts/uniqueness and key bounds; `assessmentQuestionText` adds the option/TF instruction to the stem.
- Records keep `questionType: "single"` for downstream compatibility and carry `assessmentKind` (`qa`/`trueFalse`/`singleChoice`/`multiChoice`); answer keys/rationale live only in `assessmentMeta`. Downstream reuses `addQuestionDownstreamTasks` (classify + answer → thinking → `finalQA`, no `finalFamily`).
- `logicChunk` schedules `questionFamilyChunk` when `logicFirst.stopAfter !== "logicChunk"` (default stays `"logicChunk"`).
- Script `scripts/run-chunk-assessment-regression.js --run-id=narrative-c48-v1 --chunks=48 --sets=1` resumed `narrative-c48-v1` in `/Users/xsc/d/try/book` with `deepseek-flash` and `logicFirst.stopAfter="finalQA"` without re-running `frameworkBook` or `logicChunk`. Result: `status=completed`, exit code 0, duration **314 s**, 0 errors/failed tasks, 4 accepted questions, 4 accepted thinking records, 4 accepted answers, 4 completed `finalQA` records.
  - QA (S2, p9–p22): derive von Neumann amplification factor `ρ(θ)=1−4D sin²(θ/2)` and explain `|ρ|≤1` vs `1+O(Δt)`.
  - True/false (S4, p31–p35, `expectedAnswer=false`): `D≤1/2` alone ensures non-oscillatory decay — answer false (`1/4<D≤1/2` gives `ρ<0` high-wavenumber oscillation; monotone damping needs `D≤1/4`).
  - Single choice (S1, p1–p8, `correctOption="C"`): trial-solution wavenumber/frequency and instability criterion — answer C (with precision notes on `[0, π/Δz]` and sign convention).
  - Multi choice (S6, p38–p42, `correctOptions=["A","C","D"]`): consistency, convergence and truncation error — answer A, C, D matching the internal key.
- Deliverables: `/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy/{step 04-knowledge-questions,step 07-answer,step 08-thinking,step 10-final-statistics}/narrative-c48-v1/`, preview HTML `previews/chunks/Introduction_to_Geophysical_Fluid_Dynamics_c48.html`, and report `docs/assessment-regression-c48.md`. All legacy runs (`intro-gfd-local`, `intro-gfd-resources`) untouched.

### 32.3 Automated and browser verification

- `npm test`: **56/56 passed, 0 failed** (includes new `normalizeAssessmentSet` validation tests, `stopAfter="finalQA"` mock end-to-end four-type test with all dependency edges in `EDGE_SPECS` and `getLocalPreview` returning all 4 questions, and narrative `previewHtml` tests for MathML, 8-color cycling, placeholders, four kinds and answer-key non-leakage).
- `npm run test:browser`: **1/1 passed** (all original legacy DOM/alignment/highlight/MathML assertions still pass).
- Real-data Playwright verification on Local Stage (`Output Root=/Users/xsc/d/try/book`, auto-selected run `narrative-c48-v1 · completed`, Chunk `#48 · 叙事✓ · K 0 / Q 4`): iframe `table-layout: fixed`, columns 50%/50%, 6 segment rows with `data-color` sequence `#FFF3B0, #D9F2D9, #D9E8FB, #F6DCF3, #FFE3CC, #D6F0F0`; each row left `.source-piece` and first right card share identical backgroundColor, `topDelta ≤ 2`, `2px` shadow, `position: static`/`overflow: visible`; **426 `<math>` elements**, **0 raw `\frac`/`$$` leaks** in source; 4 question cards with populated Thinking (1869–2488 chars) and Answer (2129–3319 chars); S3 and S5 placeholders intact; Thinking before Answer; cross-chunk tab switch works; **0 `pageerror` events**. Screenshots visually inspected. All temporary servers and browsers closed.


## 33. Segment nine-product regression completion, thinking envelope repair, model registry and evaluation (2026-12-27)

### 33.1 Regression progress and completion

- Resumed interrupted real run `segments-c47-c48-v1` after inspecting `tasks.json`: 65/65 questions accepted (c47 35 = 7 segments × 5 forms; c48 30 = 6 × 5), 65/65 answers accepted, 26/26 thinking + finalQA only for QA/counterexample, 39 objective answers assembled from inspected keys; six QA/counterexample Thinking tasks were previously failed after three attempts, causing `partial` exit 1.
- Root cause of the six failures: Stage-2 thinking drafts were complete scientific prose but lacked one or both outer think tags (one draft also had a stray outer `{ ... }` wrapper), and Stage-3 LLM format repair was nondeterministic/unparseable on retry. `src/core/thinking/server/pipeline.js` now performs deterministic envelope-only repair (`repairThinkEnvelope`): wraps missing outer tags, strips one stray outer brace pair and returns valid `valid:true, mode:"code_minimal_repair"`; ambiguous cases still go to the LLM validator. LLM-repaired valid outputs now also record `valid:true` instead of being rejected downstream. Scientific text, equations and LaTeX are untouched.
- Resume command `node scripts/run-segment-regression.js --run-id=segments-c47-c48-v1 --chunks=47,48 --retry=1 --model=deepseek-v4.1-flash` finished in 94 s: run `completed`, exitCode 0; `tasks.json` **114/114 succeeded**, 0 failed/pending; report `docs/segment-nine-regression-c47-48.md` and `segment-regression-summary.json` have **no errors**; c47 thinking 14 (7 QA + 7 CE), c48 thinking 12 (6 + 6); previews regenerated at 07:15 local.

### 33.2 Segment logic-chain-first dependency verification (actual S2 example)

- Verified from actual run tasks/artifacts, not just design:
  - `logicChunk` -> `segmentChainsChunk` -> `questionFamilyChunk` -> `answerQuestion` (QA) -> `segmentCounterexampleChunk` (also depends on all normal QA answers) -> `answerQuestion` (counterexample) -> `thinkingQuestion` (depends on accepted answer) -> `finalStatsQuestion` (depends on classify + thinking). Objective items are generated from the same chain, receive deterministic `objective-key` answers/rationales, and deliberately have no Thinking.
  - The primary artifact `segment-chains.jsonl` is accepted separately per segment with writer/auditor. Actual c48 **S2 · 复放大因子与扩散格式的稳定判据** chain (p9–p22) has problem, 5 reasoning steps, result, conditions, importance, quick check and verbatim evidence. Its chain text is copied into each derived question's `logicContext`; `sourceTextForQuestion` includes that `logicContext`, so answer generation and thinking preparation see the primary chain + question/answer rather than only isolated snippets.
  - Actual S2 produced five accepted forms linked to `chainId ...c48::S2::chain`: `qa`, `trueFalse`, `singleChoice`, `multiChoice` and `counterexample` (the counterexample records `falsePremise` and `chainId`; its answer detects/corrects it and is generated only after normal answers).
- Preview `/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy/previews/chunks/Introduction_to_Geophysical_Fluid_Dynamics_c48.html` (894 KB) shows narrative role + chain before derived artifacts per segment, with 12 Thinking/Answer cards for QA + counterexample and objective placeholders/answers.

### 33.3 Model registry, default persistence and OpenCode IDs

- Persisted default is `deepseek-v4.1-flash`; base `config/models.json`, `data/models.local.json` and live `GET /api/models` all agree. Added `tests/web/api.test.js`: set model-b default, edit model-a without default, start a fresh server/service on the same dataDir, reload `/api/config` and `/api/models`; default remains model-b and local file records it. UI `pageModels` now uses `data.defaultModel` for badge/checkbox and reloads config after Default/Delete. `npm test` **59/59** and `npm run test:browser` **1/1** pass.
- Confirmed live OpenCode Go `/v1/models`: ID `deepseek-v4.1-flash`, display **DeepSeek V4.1 Flash 1214**, canonical `deepseek/deepseek-v4.1-flash-1214`, context 1,000,000 / output 384,000; a real chat completion returned `model:"deepseek-v4.1-flash"`. Display name updated to include 1214 in base/local config.
- Hy4.1 config: key/API model ID `hy4-flash`, display **Hy4.1 flash (OpenCode Go gateway)**, same Go endpoint/key as DeepSeek. Per models.dev OpenCode Go catalog the ID is `hy4-flash` (display “Hy4.1 flash”); `hy4.1-flash` is not a valid Go model ID (probe: “isn't included in OpenCode Go”). Real probe of `hy4-flash` currently returns HTTP 403 `Model access is disabled for hy4-flash in this workspace`; enable it in OpenCode Console workspace model access before scoring.

### 33.4 Post-regression evaluation

- Ran `node scripts/run-segment-model-evaluation.js --run-id=segments-c47-c48-v1 --models=deepseek-v4.1-flash,hy4-flash,qwen4 --temperature=0.2`; completed 65/65 on `deepseek-v4.1-flash` only (hy4-flash and qwen4 recorded as skipped in preflight; qwen tunnel down). Report `docs/model-evaluation-segments-c47-c48-v1.md`, canonical results under `evaluations/segments-c47-c48-v1-three-model-score-v1/`.
- deepseek-v4.1-flash: **86.9% average** (55 correct, 3 partial, 7 wrong; 5 rows flagged judge-error with score 0 and counted in wrong). Per kind: multiChoice 13/13, singleChoice 13/13, trueFalse 13/13, QA 10 correct +1 partial +2 wrong (80.8%), counterexample 6 correct +2 partial +5 wrong (53.8%). Three-model comparison remained blocked on workspace access for hy4-flash and the local Qwen4 tunnel at that time.
- **Qwen4 supplement (2026-12-27 07:46–08:00 local):** after the tunnel recovered (`127.0.0.1:18000/health` 200, same `Mohammed-nabulsi/Qwen4-35B-A3B-AWQ-W4A16`), reran the identical 65 questions as separate eval `segments-c47-c48-v1-qwen4-supplement-v1` with judge `deepseek-v4.1-flash`, temperature 0.2, source mode, concurrency 3 (script gained `--report`/`--title` for supplement reports). Completed 65/65: **87.7% average**, 52 correct, 10 partial, 3 wrong, 2 errors. Per kind: all 39 objective items exact (100%); QA 5 correct +8 partial +0 wrong (69.2%); counterexample 8 correct +2 partial +3 wrong (69.2%, including two empty-response failures `c47::S5::ce` and `c48::S6::ce` on the 4096-token budget). DeepSeek remains higher in fully correct count (55 vs 52), QA; Qwen4 is higher on counterexample full credit. Report `docs/model-evaluation-segments-c47-c48-v1-qwen4-supplement.md`; combined table inserted into the main evaluation report. Hy4.1 still requires workspace access enablement.


## 34. Model Eval UI redesign: English Results Console, persistent last view, latest-cell board (2026-12-27)

### 34.1 Backend latest-result dashboard

- New read-only service `getEvaluationDashboard({outputRoot, bookIds, kinds})` in `src/workflow/services/evaluation.js` and endpoint `GET /api/eval/dashboard` in `src/web/server/api.js`.
- It scans evaluable books/runs (eligible narrative segment questions; legacy fallback when evaluations already exist), loads every historical evaluation in ascending creation order, and builds `latest[questionId][modelKey]` so the newest result for each **question × model** pair wins. Missing pairs are absent in `latest` (rendered as blank "Not evaluated" cells), and all questions for the selected books/kinds are present even when unevaluated (normal blank board).
- Returns `books` catalog (counts by kind, sourceRun, eval run metadata), `questions`, `latest`, `modelsWithResults`, `evaluationRunCount`. Evaluations remain immutable on disk for audit; no result batch view is shown in the UI.
- Tests in `tests/workflow/evaluation.test.js`: first run populates cells; second run `latest-eval-override` overwrites the same model’s latest cell; kind filter limits questions; unfilled model absent. Existing API tests also smoke `GET /api/eval/dashboard`.

### 34.2 Frontend Model Eval page (all English)

- Rebuilt `src/web/public/app.js` Model Eval section and added dedicated CSS in `src/web/public/styles.css`:
  - **Top analytics**: KPI cards (Questions, Evaluated cells, Mean score, Full-credit rate) + SVG donut for verdict mix (Correct / Partial / Wrong / Not evaluated, 0–100% coverage in center) + horizontal bars for mean score by model and by question type. With real c47/c48 data: 65 questions, 130/260 evaluated cells (50% coverage), mean 87.3%, full-credit rate 82%; donut Correct107/Partial13/Wrong10/Not evaluated130; model bars show DeepSeek V4.1 Flash 1214 86.9%, Qwen4 35B-A3B 87.7%, and “No results yet” for the two configured-but-unevaluated models.
  - **Evaluation Console** (dark operation center below analytics): multi-select books, question types, display-model columns; Merged vs Separated; Group by Book / Question type; Focus All / With gaps / Missed / Evaluated; search. All configured models are columns by default, so unevaluated models render blank cells and a new evaluation fills only those cells; hiding a model column is one click. Console selection is persisted to `localStorage` key `eclModelEvalConsoleV2` together with the selected cell; initial page load restores the last viewed state, and after reload the saved display mode/focus/model columns/cell remain (verified in Playwright).
  - **Results board**: one row per question × one column per model, with sticky matrix header, colored score buttons (`1.0 Correct` / `0.5 Partial` / `0.0 Wrong` / dashed `— Not evaluated`), kind badges, location/book labels, blank-state message on blank cells, and per-cell selection. Clicking a filled cell shows a sticky inspector with score pill, grading method, latency, judge rationale, question, model answer, reference answer and source eval ID; clicking a blank cell explains that the cell is waiting for evaluation and shows the question. Separated mode renders per-book or per-question-type result sections with coverage/mean headers; charts remain aggregate at top.
  - **Run settings below**: answer-model checkboxes, judge model, temperature, source-grounded/closed-book answer mode, max output tokens, selected question count, Start evaluation, running spinner/banner, workspace/output-root loader. Selected questions are checkboxes in the board (Select all / Clear); multi-book selections start one evaluation per book, add evaluated models as visible columns immediately, poll every 3 s while running, and cells fill as results arrive. Latest results overwrite prior cells.
- Fixed matrix column overflow with `table-layout: fixed` + 112 px model columns so all four configured models fit at 1600 px (measured wrapScroll 868 = wrapClient 868, no horizontal clipping).
- Browser test updated for English labels (`Results Console`, `Evaluation Console`, `Latest evaluation results`, `.eval-console`, `#evalSearch`, run controls). `npm test` **59/59**, `npm run test:browser` **1/1** passed.
- Screenshots from live `/Users/xsc/d/try/book` data: `docs/model-eval-console-top.png`, `docs/model-eval-results-board.png`, `docs/model-eval-run-settings.png`. Live Web server was restarted on port 3000 to load the new API/UI; manual Playwright checks on live data confirmed 65 rows, 260 cells (130 filled, 130 blank), zero page errors; selecting DeepSeek Flash adds 65 blank cells, Separated+Question type gives 5 sections, blank/filled cell inspector works, and reload restores the saved view and selected cell.


## 35. Local LM Studio Qwen3.5-9B model registration and third-model evaluation supplement (2026-12-27)

### 35.1 API discovery and configuration

- Queried local LM Studio server on port 1235:
  - `GET http://localhost:1235/v1/models` → `phonon-40m-multilingual`, **`qwen3.5-9b`**, `text-embedding-nomic-embed-text-v1.5`.
  - `GET http://localhost:1235/api/v0/models` → `qwen3.5-9b` type `vlm`, publisher `lmstudio-community`, arch `qwen35`, compatibility `gguf`, quantization `Q4_K_M`, state `loaded`, `max_context_length` 262144, `loaded_context_length` 184576, capability `tool_use`. The other two entries are TTS and an embedding model, so only `qwen3.5-9b` was added as an evaluation chat model.
- Added base registry entry in `config/models.json`:
  - key `qwen3.5-9b-local`; name `Qwen3.5-9B Q4_K_M (LM Studio · localhost:1235)`; provider `lmstudio`; endpoint `http://localhost:1235/v1`; modelId/modelName `qwen3.5-9b`; contextWindow 262144; maxOutputTokens 65536; temperature 0.2; timeoutMs 600000; `reasoningId: "effort:none"`; no API key.
  - `src/core/answers/server/llm.js`: added `effort:none` reasoning probe (`reasoning_effort: "none"`) ahead of minimal/low/medium/high. Real probes showed LM Studio Qwen3.5-9B thinking by default (`max_tokens:64` produced 61 reasoning tokens, empty content; `max_tokens:256` produced 219 reasoning tokens before answer), while `reasoning_effort:"none"` returned 2 content tokens and 0 reasoning tokens; `chat_template_kwargs.enable_thinking:false`, `reasoning_effort:"minimal"` and `/no_think` did not disable thinking. The model is therefore run in non-thinking mode for the same evaluation harness/source prompts; thinking-on quality is not measured here.
  - Web server restarted (port 3000) to load the registry and reasoning support; `POST /api/models/qwen3.5-9b-local/test` returned `ok:true, status:available, detail:OK`; `GET /api/models` reports the new model `available` with modelId `qwen3.5-9b`, endpoint `http://localhost:1235/v1`, reasoningId `effort:none`. Model Eval console shows a fifth model chip and column; after results arrived, dashboard has 65 cells for the local model (three models with 65 results each, 195 filled / 130 blank of 325 question × model cells).

### 35.2 Same 65-question evaluation

- Command: `node scripts/run-segment-model-evaluation.js --run-id=segments-c47-c48-v1 --eval-id=segments-c47-c48-v1-qwen3.5-9b-local-supplement-v1 --models=qwen3.5-9b-local --judge=deepseek-v4.1-flash --temperature=0.2 --concurrency=3 --report=docs/model-evaluation-segments-c47-c48-v1-qwen3.5-9b-local-supplement.md --title="Chunk 47 / 48 Qwen3.5-9B Local Supplement"`.
- Run completed exit 0 (`completed`, 65/65) after ~32.7 minutes wall time (engine latency: 5,726,931 ms total across requests; local 9B Q4 on M5 24 GB, reasoning off). Same source-grounded answer mode, max output tokens 4096, concurrency 3, temperature 0.2, judge DeepSeek V4.1 Flash 1214 as other runs.
- Result: **61.5% average** (score 40/65): 34 correct, 12 partial, 19 wrong; 3 rows flagged `judge-error` (`S5::qa`, `S3::ce`, `S6::qa` — evaluation judge returned invalid score undefined) and counted wrong. All 65 model answers returned; no local-answer transport failures.
- Per kind: multiChoice 11 correct / 2 wrong (84.6%); singleChoice 12 correct / 1 wrong (92.3%); trueFalse 5 correct / 8 wrong (38.5%); QA 2 correct / 9 partial / 2 wrong (50%); counterexample 4 correct / 3 partial / 6 wrong (42.3%).
- Comparison with same 65 items: DeepSeek V4.1 Flash 1214 86.9%, Qwen4-35B-A3B 87.7%, local Qwen3.5-9B Q4_K_M (no thinking) 61.5%. Local 9B is relatively adequate on objective choice items but weak on scientific QA derivations, counterexample premise detection and true/false; its lower average is model quality/hybrid-thinking mode, not a harness failure. Report `docs/model-evaluation-segments-c47-c48-v1-qwen3.5-9b-local-supplement.md`; combined table added to main report. `npm test` 59/59, `npm run test:browser` 1/1 after config/client changes.


## 36. English graphy pages + source-first stacked Local Stage Preview with per-section expand/collapse (2026-12-27)

### 36.1 Workflow Graph / graphy — pure English

- Localized all four graphy display pages under `src/web/public/graphy/output/`: selector `workflow.html`, default `workflow-logic-first.html`, legacy `workflow-within.html` and `workflow-cross.html`. All visible text, titles, ARIA labels and route-manifest tabs are English; each document uses `<html lang="en">` and contains **0 Chinese characters** in the text/HTML. Main app `/workflow/graph` buttons and description are English too (`Route A · Within-Chunk Questions`, `Route B · Cross-Chunk Questions`).
- Translation: extracted 257 unique Chinese text segments (9,731 chars) from the four pages, translated with the configured DeepSeek model in 24-segment batches using a technical glossary (task ids, module names, artifacts, `→`, entities preserved) into `scripts/graphy-i18n-en.json`. `scripts/localize-graphy.js` applies the map by exact text segment, sets `lang="en"`, and is called by `scripts/import-local-graphy.js` and `scripts/render-workflow-diagram.js` so re-import/re-render stays English for current upstream strings.
- Layout guard: longer English labels initially overflowed fixed node boxes and group headings. Added an idempotent inline SVG fitter (`data-graphy-en-fit`) that measures every `<text>` against its smallest containing `<rect>` and shrinks font size (to 9.6 px minimum) until it fits; added shorter labels for the two overlong logic-first lines and shortened the cross-chunk `Prerequisite · Chunk Knowledge` heading. Logic-first caption updated to “Source on top; generated info collapsed below per section”.
- Playwright check at 1800 px on all three diagrams: 0 Chinese characters, **0 overlapping text pairs**, **0 labels overflowing their host box**; screenshots visually inspected. Live `/workflow/graph` iframe test checks both selector and nested default logic-first document are English and contain no CJK characters. Saved screenshot: `docs/workflow-graph-english.png`.

### 36.2 Local Stage Preview — vertical source-first layout and collapsible generated content

- `src/workflow/services/chunk-preview.js`: replaced both `renderAlignedTable` and `renderNarrativeAlignedTable` table markup (and old `.alignment-table` CSS) with `preview-section` cards inside `data-preview-layout="stacked"`.
  - Each section contains, in DOM/visual order: `.section-source-wrap` (`.section-index`, `.section-meta`, original `.source-piece` with alternating 8-colour inline highlight and MathML) → `.section-controls` (collapsed count hint + right-bottom pill button `展开生成内容` with generated-card count and chevron) → `.section-generated[data-generated-panel][hidden]` (artifact stack with shared highlight colour and placeholders).
  - Default: every generated panel has `hidden` and zero visible generated cards; only original source is visible. Alternating pastel source highlights, formula rendering, placeholders, QA stack order, internal counterexample details and segmented colors are preserved.
  - Per-section toggle: clicking the pill expands only that section (`.is-open`, removes `hidden`, `aria-expanded="true"`, label becomes `收起生成内容`, icon `▴`); clicking again hides it and restores `展开生成内容` / `▾`. Each section has its own button with `aria-controls` pointing to its panel.
  - Toolbar provides `展开全部` / `收起全部` (`data-toggle-all`) for all sections in the active tab; narrative overview (`Chunk 叙事总览`) is a separate collapsed bar (`data-toggle-overview` → `data-overview-panel hidden`) above sections, which expand-all also opens. Every row (including source-only rows with placeholders) is a card with its own toggle.
  - CSS redesign: rounded white cards, 4 px coloured left accent, tinted source gradient, pill counter button, dashed separator + subtle gradient reveal animation (`sectionReveal .22s`), sticky tabs/header unchanged. The old fixed two-column table and `vertical-align:top` rules are gone.
- Regenerated all live preview HTML files: `segments-c47-c48-v1` 158, `intro-gfd-resources` 158, `intro-gfd-local` 166, `narrative-c48-v1` 1. Live web server restarted to load the new service module; live `/workflow/local-preview` defaults to run `segments-c47-c48-v1` with 7 sections (6 narrative segments + 1 trailing source), all 7 panels hidden, 0 visible generated panels; first section shows `展开生成内容 7 ▾`; clicking expands exactly 1 panel, label becomes `收起生成内容 7 ▴`, `aria-expanded=true`, `.is-open` present; 0 page errors. Screenshots: `docs/local-preview-collapsed.png`, `docs/local-preview-expanded.png`.
- Main page header description updated from “原版左右对照预览” to the source-first vertical collapsible instructions.
- Tests updated for the new contract:
  - `tests/workflow/local-preview.test.js`: stacked within/cross layouts, no alignment table, source → controls → hidden generated order, per-section toggle + hidden panels, shared highlight colors, placeholders, `data-preview-layout`.
  - `tests/workflow/logic-first.test.js`: narrative stacked layout, collapsed overview panel, hidden per-section panels, source-before-generated, alternating section colors, content/placeholders/MathML preserved.
  - `tests/browser/ui.test.js`: live inline iframe checks vertical section width, source-only default (panels display none), pill at lower right below source, click expands only one section with generated cards below source, second click collapses, expand-all/collapse-all counts, alternating section colors, no side-by-side table; graphy assertion checks pure English selector + default logic-first and English Workflow Graph title. Result: `npm test` **59/59**, `npm run test:browser` **1/1**.


## 37. Structural section-first chunk proposal with single preview-only bucket — cut now, human preview next (2026-12-27)

### 37.1 Section chunker and skip policy

- New service `src/workflow/services/section-chunker.js` (`buildSectionChunks`) and config flag `chunk.splitMode = "section"` (default remains `length`; `chunk.skipBelowChars` default 1,000 added to `config/workflow-defaults.json`). `chunkBook` uses the new path for `section/sections/structural`; the old `md-chunks-factual` path is untouched.
- Rules: one chunk per unique numbered section `N.M` and appendix `A.x/B.x/C.x`; chapter heading/intro joins its first section; sub-subheadings `N.M.K` stay inside their `N.M` chunk; duplicate section headings are deduped (`159` unique chapter sections + `10` appendix sections = `169` candidates from `165` raw heading matches; duplicates `2.2, 9.8, 13.8, 14.7, 16.6, 22.6`); section `<1000` chars → skip bucket; all exercise blocks (`Analytical Problems`, `Numerical Exercises`, `Computer Exercises`, `Problems`) → skip bucket; front matter (cover/TOC/foreword/preface) and back matter (REFERENCES/Symbols/Index) → skip bucket. **Exactly one** preview-only chunk is appended after all processable chunks (`processable:false`, `previewOnly:true`, `skipReason:"preview_only"`, `skipReasons`, `skipCounts`, `skipMembers[]`, title `Preview only — short sections, exercises & front/back matter`). Long sections are **not** split; one section = one chunk as requested.
- Task safety: `titleBook` preserves preview-only title and legacy dispatch filters it out; `logic-first.titleInventory` filters processable chunks and `frameworkBook` only dispatches `logicChunk` for processable chunks; `knowledgeChunk`, `questionChunk`, `logicChunk`, `questionFamilyChunk`, `segmentChainsChunk`, `crossQuestion` throw on preview-only; `pairInit` and `cross.chunkAndKnowledgeMap` filter it. `isPreviewOnlyChunk` exported from `prep.js`.

### 37.2 Generated proposal (GFD, review-only, no model calls)

- Script `scripts/plan-section-chunks.js` (run with `--run-id=section-chunks-review-v1 --book="Introduction to Geophysical Fluid Dynamics" --clean-run=intro-gfd-resources --skip-below=1000`) wrote:
  - preview-only run dir `<outputRoot>/earth corpus graphy/runs/section-chunks-review-v1/` (`manifest.json`, `run-state.json` status `chunk_review`, `tasks.json` with 0 tasks, `preview-manifest.json`, `chunk-review.json`);
  - isolated preview workspace `<Book>/earth corpus graphy-section-review/` (copied `step 01-clean`, new `step 02-chunking`, `step 03-titles`, 156 preview HTML files) so canonical `earth corpus graphy` outputs, old previews and all three existing Model Eval runs are untouched;
  - state `chunk_review` / `awaiting-human-review`, **0 LLM/task calls**; no knowledge/questions/answers/thinking/evaluation produced.
- Proposal numbers (JS string length on cleaned Markdown, formulas included): **156 chunks = 155 processable section chunks + 1 preview-only bucket**. Processable: total 1,291,171 chars, mean 8,330, median 6,641, min 1,180 (3.5 Salt and moisture budgets), max 38,224 (14.3 Turbulence closure: k-models); buckets 1–3k 15 / 3–6k 55 / 6–10k 45 / 10–15.371k 23 / 15.371–16k 0 / >16k 17; >20k 8. Long sections list in `docs/section-chunk-review-gfd.md`. Skip bucket `c156`: 254,170 original chars, 63 members = 47 exercises + 14 short sections + front matter (23,828) + back matter (58,117); short sections listed in doc. Source span coverage: 1,545,341 covered of 1,545,776 (remaining 435 are whitespace separators; gaps all whitespace).
- Comparison to old length mode (136 body chunks, mean 10,850, median 10,599, 2,094–15,358): section mode adds 19 processable chunks (+14%) but removes all 47 exercise blocks and 14 short sections from processing; long tail is now the review risk (17 >16k, max 38,224).
- Preview implementation: `previewHtml` early branches: processable chunk with no generated artifacts → `sourceOnlyPreviewHtml` (“Awaiting Human Review”, source-only Markdown/MathML, long-section warning, states no model task has run); preview-only chunk → `previewOnlyChunkHtml` (dedicated “仅预览 · 不处理” page, explanation, KPI strip, 63 `<details class="skip-member">` grouped members with reason badges, searchable nav-ish chips, expand-all/collapse-all). Normal generated chunks keep the existing stacked collapsible preview. `getLocalPreview` exposes `processable`, `previewOnly`, `skipReasons`, `skipMembersCount`; Local Stage Preview labels preview-only chunks `仅预览/不处理`.
- New `src/workflow/services/chunk-review.js` + `GET /api/chunk-review?outputRoot=...&runId=...`; new Web page **Workflow → Chunk Review** (`#/workflow/chunk-review`): status card (`Awaiting human preview · 0 model tasks executed`), KPI cards, long-section warning strip, All/Processable/Preview-only filters, search, reviewed-progress persistence (`eclChunkReviewReviewedV1`), Prev/Next, Mark reviewed, inline iframe preview per chunk and preview-only bucket. `Chunk Settings` gained `Chunking mode` (length/section) and `Preview-only threshold` controls; defaults remain `length` until human approval. Live Playwright check: 156 rows, 155 processable, c156 skip bucket with 63 members/0 open by default; opening c1 shows source-only page (`CHUNK PREVIEW · AWAITING HUMAN REVIEW`), selecting skip shows `CHUNK PREVIEW · PREVIEW ONLY`; mark reviewed persists across reload; Local Stage Preview defaults to review run with c156 labeled 仅预览/不处理; Dashboard loads without error; 0 page errors. Screenshots: `docs/chunk-review-gfd.png`, `docs/chunk-review-gfd-skip.png`.
- Tests: new `tests/workflow/section-chunker.test.js` (4 tests: unique section + dedupe + skip bucket grouping + coverage; strict 1000/999 threshold; `chunkBook` section mode + legacy `titleBook` dispatch excludes preview-only; preview HTML for preview-only + source-only). `tests/web/api.test.js` smoke checks `/api/chunk-review`. `npm test` **63/63**, `npm run test:browser` **1/1**.
- Status: **cut complete; awaiting human preview of every chunk. No processing run has been started.** Review at http://127.0.0.1:3000/#/workflow/chunk-review ; after approval, switch Chunk Settings to Section-first structural chunks and start a new run.

## 38. Formula-scan merge for short sections + 15.4 Coastal upwelling inner-segmentation experiment (2026-12-27)

> Supersedes the round-37 proposal counts: after formula merging the single preview-only bucket has 59 members / 252,222 chars (not 63 / 254,170) and 10 short sections remain (not 14), while total chunks stay 156 = 155 processable + 1 preview-only.

### 38.1 New setting: short-section formula scan and backward merge

- `config/workflow-defaults.json` chunk adds `shortSectionFormulaMerge: true` (with existing `splitMode:"length"` default; section review run explicitly uses section mode + merge on). Chunk Settings UI adds **“Scan short sections for formulas and merge into the preceding section”** checkbox; browser save includes the field.
- `buildSectionChunks({..., shortSectionFormulaMerge})` and `containsFormula()` in `src/workflow/services/section-chunker.js`: formula detection covers `$...$`, `$$...$$`, `\(...\)`, `\[...\]`, common math environments and commands (`\frac`, `\partial`, `\nabla`, `\mathbf`, `\tag`, etc.).
- Rule implemented: short section (`<1000`) with formula is appended to the nearest preceding **processable** section in the same chapter/appendix (chapter intro stays in first section; all exercises remain preview-only even if they contain formulas). If no previous processable section exists in that group, the formula-bearing short section is promoted to its own chunk (`promotedShortSection:true`). Non-formula short sections remain in the single preview-only bucket. With setting OFF, all short sections go to preview-only.
- Applied to GFD: **4** formula-bearing short sections merged — `3.6→3.5` (3.5=2,121 chars), `12.3→12.2`, `12.5→12.2` (12.2=11,865, +2), `20.4→20.3` (20.3=9,373). **12.4** has no formula (only plain-text notes/η mentions) and remains preview-only; this is why 12.5 merged to 12.2 rather than 12.4. Remaining 10 short sections: 12.4, 13.7, 13.8, 14.7, 15.5, 19.6, 20.5, A.1, C.2, C.3. Target chunks carry `mergedSections:[{sectionKey,title,chars,reason:"short-section-formula",mergedInto}]`; source end offsets updated so coverage shows only whitespace gaps.
- Regenerated proposal `section-chunks-review-v1` (156 chunks): processable 155, total 1,293,127 chars, mean 8,343, median 6,641, min 1,223 (19.1; 3.5/20.4 lifted above 1k), max 38,224; 17 >16k unchanged. Preview-only bucket `c156`: **59** members (47 exercises + 10 short sections + front 23,828 + back 58,117) = **252,222** original chars; skipReasons/skipCounts updated; `formulaMerge:{enabled,mergedCount:4,merged:[...]}` attached to skip chunk and manifest; preview page banner explicitly explains which formula short sections are not in the bucket. Coverage: 1,545,351 / 1,545,776 covered; 425 gap chars all whitespace; no non-whitespace gaps.
- Chunk Review API/UI updated: summary `formulaMerge` (4 merged, pairs), per-chunk `mergedSections`; target rows show `merged +3.6` subtext and `Merged +1`/`Merged +2` badge; preview page for target shows green “公式短小节已合并入本节” note and appended raw text; KPI counts show 59 pieces, 10 short sections, 252,222 chars. Screenshots refreshed: `docs/chunk-review-gfd.png`, `docs/chunk-review-gfd-skip.png`.

### 38.2 Next stage experiment: inner section segmentation for 15.4 Coastal upwelling

- New `scripts/plan-inner-segments.js` uses existing `src/workflow/stages/knowledge.js#buildWindows` deterministically (no LLM): `interval=2000`, `overlap=0`, `maxChars=16000`, keeping complete semantic atoms and stopping at section-internal headings or target boundaries. For each target section it writes `previews/inner-segments/<runId>/<safeChunkId>.json` (segments: index, paragraphStart/End/Count, chars, start/end offset, text, config), regenerates the chunk HTML preview, sets `manifest.focusChunkId` and `manifest.innerSegmentationExperiment`, and writes `runs/<runId>/inner-segments-experiment.json`; run status stays `chunk_review`, tasks remain 0.
- Executed for `15.4 Coastal upwelling` = `c106` (order 106): 16,533 chars / 65 paragraph blocks → **9 blocks**, paragraph ranges p1–5, p6–11, p12–21, p22–31, p32–42, p43–51, p52–62, p63–64, p65–65; chars 1,707 / 2,187 / 1,633 / 2,364 / 2,027 / 1,518 / 2,025 / 1,284 / 1,660; average 1,823, min 1,284, max 2,364; 68 MathML formula elements. Blocks cycle the 8-colour palette (yellow/green/blue/purple/orange/teal/brown/slate), each block has a `切分块 NN / 09` header, paragraph range, paragraph count and chars, plus top jump chips and palette legend. Only source blocks are displayed; no narrative logic, knowledge, questions, answers, thinking, stats or evaluation were run. Other sections remain source-only review; `--all` is available for later rollout.
- `chunk-preview.js`: added `innerSegmentedPreviewHtml`; `previewHtml(..., innerData)` shows it only when a chunk has no generated artifacts and an inner-segments experiment file exists; `writeChunkPreviews` reads the experiment JSON per chunk. `getLocalPreview` reads inner files, adds `innerSegmentCount` to chunk options, and prefers `manifest.focusChunkId` when no explicit chunk is selected; Local Stage Preview shows `内切9块` in the chunk selector and defaults to the review run + c106. `chunk-review.js` exposes `innerSegmentCount`, `innerExperiment`, `focusChunkId`, `innerSegmentationExperiment`; Chunk Review page defaults to the experiment chunk, shows `Inner ×9` badge, `Inner split 9 blocks` stage badge, banner tag `inner split: 15.4 · 9 blocks`, and an “实验：15.4 Coastal upwelling · 9 个切分块 → 查看” jump button. Local Stage Preview page description mentions the experiment.
- Live Playwright verification: Chunk Review initially selects c106 and iframe shows `CHUNK PREVIEW · INNER SEGMENTATION EXPERIMENT`, 9 `.inner-block`s, first block p1–5/1,707 chars, colours #FFF3B0/#D9F2D9/#D9E8FB/#F6DCF3…, 68 MathML, 0 page errors; merged 3.5 preview shows green merge note + 3.6 heading/formula; preview-only c156 shows 59 members, 10 short sections, formula-scan note; Local Stage Preview defaults to run `section-chunks-review-v1`, chunk c106 (`内切9块`), and shows the same 9-block experiment. Screenshot: `docs/local-stage-inner-15-4.png`; `docs/chunk-review-gfd.png` updated.
- Tests: section-chunker tests expanded to 6 (`containsFormula`, 4 merge cases, setting OFF, promoted short with no previous section, exercise formula stays skipped, offset/coverage, inner-preview alternating blocks + merge notes); `npm test` **65/65**, `npm run test:browser` **1/1**. All work is preview-only; no processing run started.

## 39. Smart inner re-cut + reuse of existing whole-book framework + section logic chains & questions-only generation (2026-12-27)

> Supersedes §38.2's 15.4 experiment: the 9-window cut was replaced by a smart 2-block cut (see below); all 155 sections now have inner blocks, logic chains and five question types. Answers / Thinking remain 0.

> **Superseded for 15.4 by §42 (sub-subsection-boundary-priority 9-block re-cut).** The 2-block atomic-pack result below was found too long; v3 medium trial then crossed the 15.4.3 heading; final state is `subsubsection-aware-medium-window` with 9 blocks that never cross a 15.4.x boundary.

### 39.1 Smart inner segmentation (`inner-segmenter.js`)

- Added `src/workflow/services/inner-segmenter.js` (`buildInnerSegments`, `repairWindowBoundaries`) reusing prior splitter experience (`splitSentencesProtected` from `core/chunking/server/derivation`): internal sub-subsections act as atomic units; sections with internal headings (10) pack whole units up to `maxChars=16000` and never cut inside a unit unless it alone exceeds the cap; sections without internal headings (145) use `buildWindows` semantic windows with sentence-level boundary repair:
  - Look-back first sentences move to the previous block: e.g. p22 `This set of equations contains two independent x-derivatives and thus calls for two boundary conditions.` (moved to previous block; remainder begins `naturally, u vanishes…`); p43 `During the oceanic adjustment… Equation (15.39) …`; p32 `At superinertial frequencies …`; p63 `If we were now … relation (15.42)…`.
  - A single trailing continuation paragraph (e.g. p65 `Adding to this variability …`) moves whole to the previous block when it fits; otherwise only the look-back first sentence moves. Formula/where clauses remain in the same block via protected atoms + rules.
- Rerun for all 155 sections via `scripts/plan-inner-segments.js --all --focus=15.4 --max-chars=16000 --interval=2000`: **622 blocks** total; methods `buildWindows+smart-boundary` 145 chunks, `subsubsection-atomic-pack` 10 chunks; blocks per chunk min 1 / median 3 / max 15. JSON artifacts under `previews/inner-segments/section-chunks-review-v1/`; previews regenerated for all 155 + preview-only.
- **15.4 Coastal upwelling** (`c106`, 16,533 chars, 65 paragraphs, units 15.4 intro+15.4.1, 15.4.2, 15.4.3, 15.4.4): new **2 blocks** — B1 p1–63 = **14,055 chars** (15.4 intro + 15.4.1 + 15.4.2 + all 15.4.3), B2 p64–65 = **2,476 chars** (15.4.4). Assertions: B1 contains `At superinertial frequencies`, `This set of equations contains two independent x-derivatives`, `15.4.3 Finite-amplitude upwelling`, `full upwelling`, and not `15.4.4`; B2 starts with 15.4.4. This implements “15.4.3 内容归前一个小节” and removes dangling cuts at p22/p32/p43. `innerSegmentedPreviewHtml` banner now reports the smart strategy (atomic pack vs window+repair); blocks retain alternating 8-colour highlights; header counts updated.
- `scripts/plan-inner-segments.js` now supports `--all`, `--focus=15.4`; manifest focus remains c106; default Local Stage Preview chunk is forced to `focusChunkId` before legacy result-based selection (fix so the 15.4 generated page is the default; verified after server restart).

### 39.2 Reuse of existing whole-book logic chain and old per-section tasks

- New `src/workflow/services/section-task-map.js`: reuses `book-framework.jsonl` from old run `segments-c47-c48-v1` — `bookPurpose`, `globalLogic`, `chapterFramework` copied as context; old `chunkRoles` (158) mapped to the 155 new section chunks by source-offset overlap, preferring the old chunk most purely contained in the new section (purity), tie by overlap. Result: **155/155 mapped, 0 missing**; e.g. 15.4 → old `c108` (pure; overlap fraction 1.0; role “聚焦海岸上升流机制与表现”, mainThread “继续围绕海岸上升流展开…”) and 15.3 → old `c107`; chapter role/sectionLogic matched from old chapter framework. **No book-framework / whole-book logic extraction was rerun.** Mapping written to `step 04-knowledge-questions/section-chunks-review-v1/section-task-map.json`; preview “Reused section task” card shows old run/chunk/overlap/role/mainThread.
- 15.4 re-cut did not alter any old canonical chunks, framework, previews, evaluations or scores; all new artifacts live in the isolated `earth corpus graphy-section-review` workspace and review run.

### 39.3 Logic chains + five question types (questions-only)

- New prompts `config/prompts/section-logic-chain.md` and `config/prompts/section-question-family.md`; new `scripts/generate-section-logic-questions.js`. Per processable section: 1 Chinese logic chain (`chain_title`, problem, 3–6 reasoning_steps, result, conditions, importance, quick_check, evidence quotes) + 1 English five-item family: QA, counterexample (hidden false premise + annotation), true/false (expected boolean + rationale), singleChoice (4 A–D options, one correct), multiChoice (4–5 options, ≥2 correct, ≥1 wrong). Hard validator: 5 unique kinds, option/key constraints, TF boolean, no passage/section/chain scaffolding, no counterexample wording leak, evidence quotes must match source text verbatim; failed attempts rerun with error feedback (3 attempts).
- Ran `--all --concurrency=4` on DeepSeek V4.1 Flash (`effort:none`, temp 0.2 chain / 0.25 family): main pass 15:58:05–16:11:47 local, 151 sections succeeded; 4 validation failures (1.1/1.2/5.5: scaffolding phrase; 10.4: multiChoice had only one correct option). Retried with improved prompt/validator; 3 passed, then 1.2 passed after strengthening “never write According to the section/text” rule. Final: **155 logic chains, 775 questions = 155 QA + 155 counterexample + 155 trueFalse + 155 singleChoice + 155 multiChoice; 0 failures; answersGenerated 0; thinkingGenerated 0**; 0 `answer`/`thinking` fields in question records; no answers file in review run; `step 08-thinking` has no artifacts (an empty directory may be created by preview read), 0 thinking rows. Keys/rationales/counterexample annotations are internal metadata only and are **not rendered** in preview (only stems/options shown; footer states keys are stored for later grading and no model answers/Thinking were generated).
- Artifacts in `earth corpus graphy-section-review/step 04-knowledge-questions/section-chunks-review-v1/`: `section-logic.jsonl` (155), `section-questions.jsonl` (775), per-section `section-logic/<safe>.json` and `section-questions/<safe>.json`, `section-task-map.json`, `section-logic-questions-summary.json`. Manifest `logicQuestionsGeneration = {status:"completed", logicChains:155, questions:775, answersGenerated:0, thinkingGenerated:0, ...}`; run-state `status:"questions_generated"`, `phase:"awaiting-question-review"`; `tasks.json` remains empty (no engine/answer/thinking/eval tasks).
- Preview integration: `previewHtml` accepts `sectionArtifacts` → new `sectionLogicQuestionsPreviewHtml`: reused task card → section logic chain (steps/conditions/importance/quickCheck rendered with MathML) → 5 question cards (QA/counterexample/TF/SC/MC; options; no answers/rationales; counterexample annotation hidden) → `<details open>` source blocks from smart inner segmentation (alternating colours; B1/B2 for 15.4). `writeChunkPreviews` reads section logic/questions JSONL; `getLocalPreview` attaches `sectionLogic/sectionQuestions` + counts; selectors show `内切2块 · 逻辑✓ · Q5 · K0/Q5`; Local Stage Preview defaults c106; Chunk Review defaults c106, header `Logic chains & questions generated · awaiting review`, KPIs `LOGIC CHAINS 155` / `QUESTIONS GENERATED 775 (… · 0 回答 / 0 Thinking)`, rows show `逻辑✓ · Q5`; preview-only c156 remains 59 members and hidden from logic/question generation. Live Playwright checks: Chunk Review status/KPIs/155/775, c106 iframe has title/chain/5 q cards/2 inner blocks p1–63 14,055 + p64–65 2,476 and reused old c108 task; Local Stage Preview default c106 after focus-first fix; c1.2 also renders 5 questions/2 blocks; 0 page errors. Screenshots: `docs/chunk-review-gfd.png`, `docs/local-stage-logic-15-4.png`, `docs/section-questions-15-4.png`.
- Tests: new `tests/workflow/inner-segmenter.test.js` (4 tests: atomic packing incl. 15.4-like layout, look-back/trailing-continuation boundary repair, legacy task overlap mapping, section logic/questions-only preview with 5 cards/no answer-key display/alternating source blocks). Total `npm test` **69/69**, `npm run test:browser` **1/1**.
- Status: section chunks + formula merge + smart inner re-cut + 155 logic chains + 775 questions generated; **no answers / Thinking**; awaiting human question review. Old whole-book logic chain and old evaluations untouched.

## 40. Restore source-first per-block accordion preview for generated section logic/questions (2026-12-27)

- Problem: the first questions-only preview put the section logic chain & five questions as separate top cards, while the smart inner blocks lived below in a plain expandable `<details>` with no per-block toggle. It broke the previous Local Stage reading convention ("默认只显示原文；交替高亮每一节；每节右下角展开键显示该节的逻辑链与问题"), and the chain card appeared standalone without its owning section. Chunk Review's default iframe showed the same.
- Fix in `sectionLogicQuestionsPreviewHtml` (`src/workflow/services/chunk-preview.js`): page title now `book — 15.4 Coastal upwelling`; each `.qa-block` is a source-first card with explicit `切分块 01 / 02 · 所属小节 15.4 Coastal upwelling · 整节逻辑链与小节内切换分块 · p1–63 · 63 段 · 14,055 字符` heading. All generated content is inside `[data-qa-panel][hidden]`; each block has a top-right `展开生成内容` shortcut (`[data-qa-jump]`, auto-scrolls to the opened panel) plus the bottom-right expand button (`展开生成内容 · 逻辑链 1 · 问题 5 ▾`); both buttons share state, flip to `收起生成内容 ▴`, and a toolbar offers `展开全部生成内容` / `收起全部`. Expanding a block shows, inside that block: reused section task (old c108, overlap 1.0), section logic chain, five question cards; `本块证据` / `整节共用` badges on questions; no answer keys/rationales/counterexample annotations rendered; no separate top chain/question cards.
- Shared-content semantics: generation granularity remains one chain + five questions per **section** (155 chains / 775 questions); smart inner blocks are the highlighted reading cuts. For 15.4 (2 blocks p1–63, p64–65), both blocks expand to the section's shared `15.4` chain and 5 questions; questions are assigned by evidence position (block 01 marks 4 as own, block 02 marks multiChoice as own; others `整节共用`). The page states this explicitly; per-block independent chains/questions would require a separate ~4× generation pass (622 blocks) and were not generated.
- Docs updated: `docs/section-chunk-review-gfd.md` §5–6; README generation + Chunk Review paragraphs. Screenshots refreshed: `docs/local-stage-logic-15-4.png` (collapsed source-first blocks with top-right shortcut), `docs/local-stage-logic-15-4-expanded.png` (block 01 expanded: chain/five questions inside block), `docs/section-questions-15-4.png` (questions inside expanded block), `docs/chunk-review-gfd.png` (Chunk Review default iframe collapsed accordion).
- Tests: `tests/workflow/inner-segmenter.test.js` preview test rewritten for the accordion contract (2 `[data-qa-block]`, 4 toggle buttons = top+bottom per block, 2 hidden panels, source→controls→panel order per block, top shortcut before source, 5 question cards per expanded block with `本块证据`/`整节共用`, no answer key display). Live Playwright: default c106 shows 2 blocks, 0 open, no visible chain, top toggle visible; click top toggle opens only B1 (chain visible, 6 steps, 5 questions, 4 own-evidence, panel scrolled into view) and both labels become 收起生成内容; B2 opens independently with multiChoice own evidence; collapse-all → 0 open; expand-all → 2 open; 0 page errors. `npm test` **69/69**, `npm run test:browser` **1/1**.

## 41. 15.4 medium-granularity smart re-cut trial (9 blocks) + OpenCode Go API confirmation (2026-12-27)

> **Superseded by §42**: v3 put the 15.4.3 heading + opening p33 into block 05, crossing a sub-subsection boundary; §42 re-cuts all 155 sections so blocks never straddle N.M.K headings. The OpenCode Go API confirmation in §41 still stands.

- Feedback: the 2-block atomic-pack result (§39.1) fixed the cuts but blocks were too long; requested roughly **7–10 inner blocks with shorter lengths**, while keeping the smart-cut rules; **try re-cut first**.
- `src/workflow/services/inner-segmenter.js` rewritten as `smart-medium-window` (defaults `interval=1800`, `maxChars=3600`, `minBlockChars=900`; buildWindows semantic windows + boundary repair). Rules: (a) look-back first sentence/paragraph back-shift — whole p22 (`This set of equations… naturally, u vanishes…`, remainder lowercase) to previous block; only first sentence of p29 (`From the preceding solution…`) and p59 (`Formula (15.46)…`) moves so `Far offshore…` + formula (15.38) and `The offshore Ekman velocity…` + formula (15.47) stay with their lead-ins; p43 (`During … Equation (15.39)…`) moves whole to previous block; (b) non-final internal heading absorption — `15.4.3` heading + opening p33 join the end of block 05; `Because of…` starts block 06 and continues 15.4.3; final `15.4.4` must start a clean block (09); (c) leading short figure labels `Initially / After adjustment, case I / After adjustment, case II` (p52–54) move to block 07 so block 08 starts `In case I, the particle…`; (d) trailing continuation (`Adding to this variability…`, p65) merges into 15.4.4 block; short blocks (<900) merge backwards when within maxChars; `enforceFinalHeadingBoundary` splits before the last internal heading.
- `scripts/plan-inner-segments.js` defaults changed to `--interval=1800 --max-chars=3600 --min-block-chars=900`; `--section=15.4` re-cuts only 15.4; manifest `innerSegmentationExperiment` merges the other 154 summaries from disk (`trialScope:["15.4"]`, `mixedStrategies:true`, `chunks` 155, `config` new, `note` trial). `inner-segments-experiment.json` contains only the target summary.
- **15.4 result = 9 blocks** (16,533 source chars; p ranges/chars): 01 p1–5 / 1,715; 02 p6–11 / 2,197; 03 p12–22 / **1,856** (15.4.2 + eq 15.30–15.33 + whole p22 `This set of equations…`); 04 p23–28 / **1,572** (starts `The solution to the problem…`, ends with p29 first sentence); 05 p29–33 / **1,359** (starts `Far offshore…`, has (15.38), `At superinertial…`, ends with **15.4.3 heading + p33**); 06 p34–43 / **1,537** (`Because of…` … `During…` p43); 07 p44–54 / **1,352** (`If the wind is laterally uniform…` … labels); 08 p55–63 / **2,453** (`In case I, the particle…` … formula 15.46); 09 p64–65 / **2,476** (`15.4.4` heading … `Adding to…` merged). Min 1,352 / max 2,476 / avg 1,835; total 16,517 (whitespace differences from block joins). Assertions: no block starts with `This set of equations`, `From the preceding solution`, `During the oceanic adjustment`, `15.4.3`, or `Adding to`; `15.4.3` heading is not at block start; block 09 starts `#### 15.4.4`; joined block text normalizes exactly to the original paragraph text (no lost/reordered text).
- Scope: only 15.4 was re-cut (trial). Other 154 sections keep previous inner artifacts; total artifact blocks now **629** (145 `buildWindows+smart-boundary`, 9 `subsubsection-atomic-pack`, 1 × `smart-medium-window` 9). Dry-run of all 155 with the new defaults: **696 blocks** (median 4/section, range 1–19; 19 sections 7–10 blocks; 12.6 has one 5,048-char single-paragraph block >3600). Section logic chains/questions are section-level and unchanged: **155 chains / 775 questions / 0 answers / 0 Thinking**; question evidence-to-block marking recomputed for the 9 blocks (qa→B01, trueFalse→B05, counterexample + singleChoice→B08, multiChoice→B09; other blocks have 0 own-evidence questions → all `整节共用`).
- Previews (`sectionLogicQuestionsPreviewHtml`, `innerSegmentedPreviewHtml`) method copy now explains `smart-medium-window`; Local Stage page description / Chunk Review description updated to “15.4 试切 9 块（1.3k–2.5k 字符）；其余小节暂沿用上一版内切”. Playwright after server restart: Local Stage default c106 shows 9 blocks / 0 open / no chain visible; block headings `切分块 0N / 09` with owning section; top-right shortcut opens B05 (only that block; chain title, 6 steps, 5 question cards, `trueFalse` own-evidence, labels flip to 收起生成内容), B03 opens independently; collapse-all/expand-all work; Chunk Review `Smart inner split 9 blocks`, tags `smart inner split: 15.4 · 9 blocks`, selector `内切9块`; 0 page errors.
- Tests: `tests/workflow/inner-segmenter.test.js` first two tests rewritten: synthetic 15.4-like long section → 10 blocks, 900≤chars≤3600, text preserved, smart-boundary assertions; boundary repair unit cases (whole-paragraph vs sentence-only look-back, trailing continuation, non-final heading absorption, final heading clean split). Preview accordion test unchanged (2-block synthetic still supported). `npm test` **69/69**, `npm run test:browser` **1/1**.
- **API confirmation**: `getRawModel('deepseek-v4.1-flash')` → `{name:"DeepSeek V4.1 Flash 1214 (OpenCode Go gateway)", provider:"opencode-go", endpoint:"https://opencode.ai/inference/go/openai/v1", modelId:"deepseek-v4.1-flash"}`; `data/models.local.json` default `deepseek-v4.1-flash`, key present (`OPENCODE_API_KEY`); `config/model-assignments.json` uses `deepseek-v4.1-flash` for all roles. Live probe through `chatCompletion` (monkeypatched fetch) recorded exactly `POST https://opencode.ai/inference/go/openai/v1/chat/completions` → HTTP 200 and reply `ok`. A catalog entry `deepseek-flash` points at official `https://api.deepseek.com/v1`, but it has no key, is not the default and was not used; generated `section-logic.jsonl` / `section-questions.jsonl` record `model: "deepseek-v4.1-flash"` from the opencode-go config. No DeepSeek official API calls made.
- Screenshots refreshed: `docs/local-stage-logic-15-4.png` (9 collapsed blocks, top-right shortcut on block 01), `docs/local-stage-logic-15-4-expanded.png` (block 05 expanded; `整节 1 条 · 本小节共 9 块共用`), `docs/section-questions-15-4.png` (question cards inside expanded block), `docs/chunk-review-gfd.png`.

## 42. Sub-subsection-boundary-priority medium re-cut (all 155 sections → 693 blocks; 15.4 = 9 blocks) (2026-12-27)

- Feedback on v3 (§41): block 05 ended with `15.4.3 Finite-amplitude upwelling` + opening p33; that is still a block **crossing a sub-subsection** boundary. Requirement: avoid crossing sub-subsection boundaries when inner-splitting; only a too-short sub-subsection may merge.
- `inner-segmenter.js` final policy (`subsubsection-aware-medium-window` for the 10 chunks with internal `N.M.K` headings; `smart-medium-window` for the 145 without):
  - `splitParagraphGroups(paragraphs)` splits at every internal heading (leading content before the first heading becomes its own intro group);
  - each group is segmented independently with `buildWindows` (`interval=1800`, `maxChars=3600`) + `repairWindowBoundaries`; repairs (whole-paragraph/sentence look-back, figure-label back-move, trailing continuation, short-block merge) are restricted to the group, so a block **never straddles two sub-subsections**;
  - a group whose total chars < `minBlockChars=900` may merge into the previous group's last block when combined ≤ 3600 (short-subsection exception; first group stays alone if it cannot merge); `15.4` subsections are all ≥ 2,476 so none merged;
  - fixed a regex-state bug in heading detection (`INTERNAL_HEADING_LINE_RE` was global and `matchAll` started from a stale `lastIndex`); now heading detection splits lines and uses `internalHeadingTitleOfParagraph` per line, deterministic across repeated chunk calls.
- All 155 processable sections re-cut via `scripts/plan-inner-segments.js --all --focus=15.4` (4.6s, no LLM): **693 blocks**; 145 `smart-medium-window` + 10 `subsubsection-aware-medium-window`; manifest `innerSegmentationExperiment = {config:{strategy:"subsubsection-aware-medium-window", interval:1800, maxChars:3600, minBlockChars:900}, trialScope:"all-sections", mixedStrategies:false, chunks:155}`. Per-section blocks 1–19 (median 4); block chars 587–5,048 (median 1,849, mean 1,864, q25 1,565, q75 2,108, p90 2,463); 19 sections are 7–10 blocks; 8 >10 blocks. Headed-section group outputs: 2.7=6, 4.6=8, 4.8=6, 5.1=7, 8.1=5, 13.4=11, 13.6=4, 15.4=9, 18.1=11, 20.3=4. Short-subsection merges (2): 2.7.2 (622)→2.7.1 block, 20.3.2 (560)→20.3.1 block. Outliers: 12.6 has two single-paragraph blocks p1=5,048 and p31=4,139 (>3600) and a 587-char last block that cannot merge back; 18.1 has a 613-char chapter-intro block (no previous). 15.4 has 9 blocks, 947–2,476 chars, all within 900–3,600.
- **15.4 final 9 blocks** (every block wholly inside one sub-subsection): 01 p1–5 / 1,715 (15.4.1); 02 p6–11 / 2,197 (15.4.1); 03 p12–22 / 1,856 (15.4.2, includes whole p22 `This set of equations...`); 04 p23–28 / 1,572 (15.4.2, ends with p29 first sentence `From the preceding solution...`); 05 p29–32 / **947** (15.4.2: `Far offshore...` + (15.38) + `At superinertial...`, ends `...filling the entire basin.` — **does not include 15.4.3**); 06 p33–43 / 1,949 (**starts `#### 15.4.3 Finite-amplitude upwelling`**, ends p43 `During...`); 07 p44–54 / 1,352 (15.4.3, ends with labels `Initially / case I / case II`); 08 p55–63 / 2,453 (15.4.3, starts `In case I...`, ends formula 15.46); 09 p64–65 / 2,476 (**starts `#### 15.4.4`**, includes `Adding to...`). Group counts 2+3+3+1 = 9. Assertions in tests: each block's paragraph range lies in exactly one group; each internal heading appears in exactly one block and (except 15.4.1 inside p1) starts its block; no block starts with look-backs; text preserved.
- Previews: `innerSegmentedPreviewHtml` / `sectionLogicQuestionsPreviewHtml` copy updated for `subsubsection-aware-medium-window` (`按 15.4.1→2块、15.4.2→3块、15.4.3→3块、15.4.4→1块 分组，块不跨小小节…`). Local Stage / Chunk Review page descriptions changed to “全部 155 节按小小节边界优先重切…”. All 155 preview HTMLs regenerated. Playwright after restart: default c106 9 blocks/0 open; B05 tail ends `These radiate outward, filling the entire basin.` and does not contain 15.4.3; B06 starts `15.4.3 Finite-amplitude upwelling`; B05 expands with chain/5 questions and `trueFalse` own evidence; B06 expands with chain/5 questions (0 own-evidence → all `整节共用`); Chunk Review `smart inner split: 15.4 · 9 blocks`; 0 page errors. Evidence mapping unchanged: qa→B01, trueFalse→B05, counterexample+singleChoice→B08, multiChoice→B09.
- Tests: `tests/workflow/inner-segmenter.test.js` now 5 tests: updated medium test (synthetic → `subsubsection-aware-medium-window`, 10 blocks, stats `[2,3,4,1]`, boundary invariant group-wise, heading start, smart boundaries), new short-subsection merge test (15.9.2 82 chars → merged into previous block), boundary repair unit tests, legacy task map, preview accordion. `npm test` **70/70**, `npm run test:browser` **1/1**.
- Docs: `docs/section-chunk-review-gfd.md` §2/§5/§6 rewritten for the boundary-priority rule and 9-block 15.4; README smart-inner paragraph rewritten; screenshots refreshed: `docs/local-stage-logic-15-4.png` (9 collapsed blocks), `docs/local-stage-logic-15-4-expanded.png` (block 06 = 15.4.3 heading expanded), `docs/section-questions-15-4.png`, `docs/chunk-review-gfd.png`. Logic chains/questions unchanged: 155 / 775, 0 answers, 0 Thinking. API confirmation (§41) still stands: OpenCode Go endpoint, not DeepSeek official.

## 43. Fact-check of 15.4 review + v2 logic chain / multi-question set / dual source+blind review gate (2026-12-27)

### 43.1 Which review claims were factually true

- **Missing square root: NOT present in the artifacts.** Raw `section-logic.jsonl` 15.4 chain has `R_\omega=\sqrt{g'H/(f^2-\omega^2)}` (step 3/4/5, result, quickCheck) and `R=\sqrt{g'H}/f` (step 5/result/quickCheck); rendered MathML has `<msqrt>` (checked element screenshot: radical visible). Cause of the report: copying rendered MathML as plain text drops the radical glyph (`innerText` gives `Rω=g'H/(f²−ω²)`), while the raw JSON/TeX annotation is correct. Added structured `dimensional_checks` + a validator guard against rootless deformation-radius formulas; docs note MathML copy caveat.
- **Q5 option D not sufficiently supported: NOT true.** Source p65 explicitly: “Irregularities in the topography and coastline may play influential roles and require adequate spatial resolution, while accurate simulation of the instabilities is only possible if the numerical dissipation of the model is not excessive.” (evidenceQuote exists). D is directly source-grounded.
- **Q2 premise contradiction: true task defect** (annotation was right, question asked to compute A/v(0) from inconsistent premises). Fixed by permitting a coherent consistency task.
- **Q4 (singleChoice)**: stem indeed did not define R; overlapping I≤/I≥; some distractors were dimension-error/obvious. Valid.
- **Q1 too long / compound; Q3 shallow & duplicate; Q5 stem (front only) vs A (Kelvin) scope mismatch**: valid design-quality issues.
- **Logic chain clarity**: no explicit linear→finite-amplitude transition; step 3 omitted long-period inertial-oscillation comparison; step 5 did not flag I=Ic boundary; step 6 mixed Kelvin wave + front shear + instability. All valid; all fixed in v2 chain. (Old chain did include A=He^{d/R} and sqrt; no factual math error.)
- **New issue found during re-audit:** a v2 draft had Q5 PV option source-true but blind-solver-false (uniform wind → PV conserved during wind event per source p44–46); blind gate caused key flip, so added source audit; final set removes that ambiguous PV option. Also caught `I` unit slips ("velocity×time" instead of m/s) in drafts → validators + prompt now reject.

### 43.2 v2 logic-chain prompt/validator

- `config/prompts/section-logic-chain.md` v2: `setup_transition`; `dimensional_checks` (≥2); 3–12 steps; one mechanism cluster per step; Kelvin-wave vs front-instability must be separate steps; explicit branch boundary `I<Ic`, `I=Ic`, `I>I_c`; unit guard (I, Ic = m/s, not velocity×time); barotropic↔kinetic, baroclinic↔potential pairing; Rω/R square roots; 4-attempt retry with validator feedback (`--chain-only` exists).
- Validator rejects: mixed Kelvin+instability step; both setups without setup_transition; any “速度×时间/velocity×time” unit phrase; merged/swapped barotropic/baroclinic energy pairing; invalid steps count; evidence not verbatim; dimensional_checks <2; rootless radius regex. **15.4 final chain = 12 steps** (`section-logic-chain-v2`): 1 mechanism, 2 other upwelling examples, 3 model equations, 4 linearized periodic solution, 5 frequency regimes + far field, 6 **setup switch** + wind impulse, 7 PV/geostrophic steady state, 8 critical impulse & two branches (with I=Ic critical point), 9 d=I/f−R interpretation, 10 alongshore Kelvin variability, 11 front instability (barotropic↔KE, baroclinic↔PE), 12 numerical resolution/dissipation. `setup_transition` explicitly says 15.4.2 linear periodic → 15.4.3 finite-amplitude wind-event adjustment and previous linear solution no longer applies.

### 43.3 v2 question set + dual review gate

- `section-question-family.md` v2: variable items 5–14 (target 8; min one each kind, multiple per kind allowed); atomic/focused tasks; source-blind non-specialist self-containment; symbols/relations in stem; distractors distinct & unambiguously wrong (not book-convention-only); equality/critical boundary handled explicitly; counterexample must ask coherent consistency question; no compound mega-question.
- New `section-question-source-audit.md` (sees source, chain, items + keys/rationales/annotations): checks key vs source, missing/extra correct options, formula/unit/parenthetical/inequality errors, self-containment, distractor validity. New `section-question-blind-review.md` (sees only public stems/options; no source/keys): answers as non-specialist who has not read source, audits every option (`correct|incorrect|depends_on_unstated_assumptions|context_dependent`), flags `compound_task`, `undefined_symbol`, `not_self_contained`, `distractor_too_obvious`, etc.
- `generate-section-logic-questions.js`: for each section, family → rows → source audit → blind review; if either fails, regenerate with both raw reports + instruction (never flip a source-true key; state missing assumption/add or replace option; max 3 rounds). Validator checks: 5–14 items, all 5 kinds present, duplicate text rejection, single 4 A–D/one key, multi 4–5 options/≥2 correct/≥1 wrong, TF bool, counterexample consistency wording & annotation, no scaffolding/leakage, evidence verbatim; key set stored in section JSON `qualityGate` (source audit + blind review reports). `--force` v2 full regeneration; `--chain-only` refreshes chain; `--all` ready for rollout.
- **15.4 v2 result = 9 questions**: 3 QA, 2 TF, 2 singleChoice, 1 counterexample, 1 multiChoice, sequence IDs `::q::01`…`::q::09`; `questionSetVersion:v2`, `qualityStatus:source+blind-passed`. Final run (full regenerate) passed both gates on attempt 1; an earlier draft had been rejected on blind/source conflict and was replaced by the improved set. 15.4 chain regenerated after with `--chain-only`; question set retained. Total questions **779** (155 chains; qa 157, counterexample 155, trueFalse 156, singleChoice 156, multiChoice 155); **0 answers, 0 Thinking**; no answer/thinking fields; blind answers/source audits internal only.
- Supporting source facts verified: Q5/Q7 D (numerical dissipation + resolution) from p65; Q3/Q2 kelvin statement p64; Q7 equatorial p6; p44–46 PV conservation during uniform wind; Rω formula p28; R formula p51; critical I p55–58; Q3 (old) far-field p31–32.
- Preview: `sectionLogicQuestionsPreviewHtml` now iterates `questions` sequence (no per-kind `Map` collapsing duplicates), supports 5–14 items, shows `Setup transition` block, dynamic question count (`9 题`), question card types repeated; total 81 cards across 9 block panels. Local Stage `#106` shows `内切9块 · 逻辑✓ · Q9`. Chunk Review: `155 chains · 779 questions`, KPIs 157 QA/155 counterexample/156 TF/156 single/155 multi. Verified via Playwright: 9 blocks collapsed; B06 expanded shows 12-step chain + setup transition + 9 questions; B03 independent; 0 errors. Test added: variable 7-question set (2 QA, 2 singleChoice, etc.) renders all 7 and `Setup transition` (no per-kind collapse).
- Other 154 sections remain v1 (5 questions) awaiting approval for a full v2 rollout; 15.4 inner segmentation remains subsubsection-aware 9 blocks. Docs: `docs/section-chunk-review-gfd.md` §4–6 rewritten incl. fact-check table; README generation paragraph updated to 779/v2. Screenshots refreshed: `docs/local-stage-logic-15-4.png`, `docs/local-stage-logic-15-4-expanded.png` (block 06 = 15.4.3, 12-step chain + 9 questions), `docs/section-questions-15-4.png`, `docs/chunk-review-gfd.png`.
- Tests: `npm test` **71/71**, `npm run test:browser` **1/1**.


## 44. Rename visible counterexample label to 陷阱题 (Trap question) (2026-12-27)

- User: “反问题 · Counterexample” is an inaccurate Chinese name; the item kind should be called **陷阱题**. Changed all user-visible Chinese labels: question card type `陷阱题 · Trap question`, Chunk Review KPI `陷阱题`, toolbar/banner/kind-summary `陷阱题`, internal-annotation wording `内部陷阱题标注`; docs/README use 陷阱题. Internal schema stays `kind: "counterexample"` and the `counterexample` metadata object (backward compatible); no data fields changed.
- All 155 preview HTMLs regenerated with the new label; server restarted; Playwright confirms block 06 question cards show `陷阱题 · Trap question`, Chunk Review KPI `157 QA · 155 陷阱题 · 156 判断 · 156 单选 · 155 多选`, 0 errors. Screenshots refreshed: `docs/local-stage-logic-15-4.png`, `docs/local-stage-logic-15-4-expanded.png`, `docs/section-questions-15-4.png`, `docs/chunk-review-gfd.png`.
- Tests: `npm test` **71/71**, `npm run test:browser` **1/1**.

## 45. Chapter 15 objective round: paired base + trap questions, DeepSeek/Qwen4 eval, error attribution (2026-12-27)

- **Scope.** Processed all six processable Chapter 15 sections (`15.1, 15.2, 15.3, 15.4, 15.6, 15.7`; no separate 15.5 chunk exists in the current 155-section split). Replaced their previous chains/questions. Result: **Chapter 15 = 72 questions** (36 base + 36 paired traps), run total **817 questions** (QA 149, counterexample 185, trueFalse 161, singleChoice 161, multiChoice 161); legacy 149 sections unchanged v1. Old 15.4 v2 (9 questions) and the five other Ch15 v1 sets were overwritten.
- **Design.** 6 base questions per section: 2 trueFalse (1 true/1 false) + 2 singleChoice (4 options) + 2 multiChoice (**4 options, exactly 2 correct**; prompt validator rejects >3). No QA. 6 trap questions per section paired 1:1 via `trapOf` to the section's base questions; the trap must change one load-bearing premise and **the false premise must be explicit in the question text**. Trap forms are seeded-shuffled to **3 statement + 3 question per section** (18/18); statement-form traps read as plain declarative claims and their reference answer must point out the problem. Banned hint phrases (`If not`, `whether`, `is this correct`, `identify the error`, etc.) are checked by validator + `chapter15-trap-audit`. Traps are grounded in their own chunk only.
- **Trap reference artifacts.** 36 trap `answer` + 36 `thinking` generated (`step 07-answer/.../answers.jsonl`, `step 08-thinking/.../thinking.jsonl`); base questions have keys/rationales only. Trap `kind` remains `counterexample` / UI 陷阱题.
- **Text/formula cleanup.** prompt now mandates LaTeX-delimited math and typo-free text; six new chains have no Unicode math (`√/ω/²`). Fixed 15.4 leftovers: `沿传播 → 沿岸传播`, `开阔水 → 开阔水面`; previews rebuilt.
- **Prompts/scripts.** Added `chapter15-base-questions.md`, `chapter15-trap-questions.md`, `chapter15-trap-answers.md`, `chapter15-trap-audit.md`, `chapter15-error-attribution.md`; updated `section-question-family.md` (multiChoice 2–3) and `section-logic-chain.md` (LaTeX cleanup). Scripts: `scripts/generate-chapter15-objective-questions.js` (cache + resume + previews), `scripts/evaluate-chapter15-objective.js`.
- **Eval.** Models only `deepseek-v4.1-flash` (OpenCode Go) and `qwen4` (local vLLM); closed-book, temp 0.2, 144 answers, 0 API/judge errors. Base = exact key; traps = `eval-judge` with hidden annotation (judge = DeepSeek, temp 0). Result: overall 92 correct / 7 partial / 45 wrong, **66.3%** (DeepSeek 72.2%: 50/4/18; Qwen4 60.4%: 42/3/27). Base 79.2% correct (57/72); trap statements 25/36 correct (DS 15/18, Qwen 10/18); trap questions only 10/36 correct (DS 6/18, Qwen 4/18).
- **Error attribution.** All 52 non-correct items audited by `chapter15-error-attribution` (all high confidence): **fault=model 52, question 0, both 0, uncertain 0**. Manual spot-check of the 15 wrong base items confirmed the source supports the keys; trap failures mostly accept the explicit false premise; Qwen4 15.7 B2 emitted a base64 image fragment + self-contradictory True/False (model-side glitch). No item required fixing/re-placement. Caveat: single sample per item/model, closed-book; attribution is LLM-based (same family as one evaluated model).
- **Artifacts.** `earth corpus graphy/evaluations/section-ch15-objective-ds-qwen4-v1/{results.jsonl, summary.json, config.json, error-analysis.jsonl, error-analysis-summary.json}`; manifest/run-state synced (`chapter15_objective_evaluated`); full report `docs/chapter15-objective-round.md`; screenshot `docs/chapter15-model-eval.png` (aggregate console; 4 runs merged, 137 questions shown because old 65 remain in dashboard). UI verified: Chunk Review shows 817 questions + 36/36 trap refs; Local Preview c106 shows 12 cards (base + trap, 4 type labels incl. 陷阱题).
- **Tests.** `npm test` 71/71; `npm run test:browser` 1/1.


## 46. Model Eval Results board → wrong-answer review with Refresh and MathML (2026-12-27)

- User request: on the Results board header add a Refresh button; after that the board should show only the console-filtered **wrong model answers**; only question, correct answer (formula rendering correct), and model's wrong answer are needed.
- `src/workflow/services/evaluation.js`: for every non-correct latest result row, `getEvaluationDashboard` now attaches `questionHtml`, `referenceAnswerHtml`, `modelAnswerHtml` rendered via `src/web/server/markdown.js` (`renderMarkdownWithMath`, KaTeX→MathML; cached per dashboard call). Correct rows stay lightweight. Dashboard parse time on current workspace: ~0.23s.
- `src/web/public/app.js`: Results board replaced by wrong-only cards: `evalWrongQuestions()` filters `evalVisibleQuestions()` to questions with any selected-model non-correct result; one card per question includes question, correct answer, and each wrong/partial model answer (model label, Wrong/Partial pill, score). Added `#evalBoardRefresh` in board header (reloads dashboard + “Results refreshed” toast); selection defaults to shown wrong questions; Select all / Clear retained. Old matrix/inspector removed from board DOM.
- `src/web/public/styles.css`: wrong-card + MathML display styles (`math[display="block"]` horizontal scroll etc.).
- Verified (Playwright, filtered 15.1, models DS+Qwen4): **4 wrong questions / 6 wrong answers**, all cards rendered; filtered 15.×: **37 wrong questions / 52 wrong answers**, 37 correct-answer blocks, 1987 MathML nodes; Refresh reloads in place; no-match search shows empty message; no page errors. Screenshots: `docs/chapter15-wrong-board.png`, `docs/chapter15-wrong-board-detail.png`, `docs/chapter15-wrong-options-card.png`.
- Tests: `npm test` 71/71; `npm run test:browser` 1/1 (new assertions for `#evalBoardRefresh`, wrong-only title, empty wrong board in mock workspace). Server restarted, PID 67415.


## 47. Wrong-answer card display optimization: complete stem + colored options + judge rationale (2026-12-27)

- User request: for each question, first show the question and options completely; color options red/green for wrong/correct (same idea as before); below that list the model's wrong answer and the judgment.
- `src/workflow/services/evaluation.js`: non-correct eval rows now also get `stemHtml` (question stem with the appended option block stripped from `question`), `optionHtml` (`[{label, html, correct}]`), and `correctOptionLabels` (parsed from reference answer; supports legacy `Correct option: B` / `Correct options: A, B, C` and Ch15 `Answer: B.` / `Answer: A, C.`). Stems and option texts go through the same Markdown + KaTeX→MathML pipeline.
- `src/web/public/app.js` wrong card order: **题目 → 选项（绿=正确 / 红=错误，✓/✗，legend）→ 正确答案 → 模型回答（错误）→ 判断（judge rationale + judge/grading meta）**; `stemHtml` replaces full `questionHtml` to avoid duplicated options.
- `src/web/public/styles.css`: green/red option rows (`.eval-wrong-option.correct/.incorrect`), option legend, judgment box styles.
- Verified by Playwright (15.1 filter, DS+Qwen4): 4 cards; one singleChoice card shows 4 options with 1 green / 3 red; every wrong answer block has 判断 (6 blocks). Checked legacy rows as well: old `Correct option(s)` references derive labels correctly (`c47::S3::sc` → C; `c47::S5::mc` → A,C,D). Screenshots: `docs/chapter15-wrong-options-card.png`, `docs/chapter15-wrong-board-detail.png`.
- Tests: `npm test` 71/71; `npm run test:browser` 1/1. Server restarted, PID 70322.


## 48. Results board ordering: all-models-wrong first, then by wrong-model count (2026-12-27)

- User request: prioritize questions where all evaluated models are wrong; then show by number of wrong evaluation models; ties keep default display order.
- `evalWrongQuestions()` now tags each filtered question with `wrongCount = evalWrongCells(...).length` (non-correct = wrong + partial), sorts `wrongCount` descending, and uses the original filtered index as stable tie-break (default order: book/chunk/kind/questionId). Cards are grouped after sorting so both Merged and Separated views inherit it.
- Card badge now shows `全部测评模型答错 · N 条错误回答` when every selected display model is wrong (red solid badge), otherwise `N/M 测评模型错误 · N 条错误回答` (with `· K 已评` if some selected models lack results). Denominator = selected display models (`view.models`).
- Verified with real workspace (Ch15 filter, models DeepSeek + Qwen4): 37 wrong questions = **15 all-wrong + 22 one-wrong**; first 15 cards all show `全部测评模型答错`; actual card order exactly equals computed expected order (count desc, stable default order). 15.1 view order `T01, T03, B01, B03` = two 2/2 then two 1/2 in default order. No page errors. Screenshots refreshed: `docs/chapter15-wrong-board.png`, `docs/chapter15-wrong-board-detail.png`, `docs/chapter15-wrong-options-card.png`.
- Tests: `npm test` 71/71; `npm run test:browser` 1/1. Server running PID 70322.


## 49. Chapter 14–15 block-based QA round: per-block logic, base-QA-derived forms, model routing, English eval/graphy and DS analysis (2026-12-27/28)

- **Scope & data.** All 12 processable Chapter 14–15 sections (14.1–14.6, 15.1–15.2, 15.3, 15.4, 15.6, 15.7; 15.5 has no chunk) → **75 inner blocks** → `block-logic.jsonl` (75 rows: `stepIndices`, `role`, `smallChain` 2–4 steps, evidence), **375 new questions = 75 base QA + 75 trap QA + 75 TF + 75 SC + 75 MC** (1 base QA per block; each base QA → exactly one of each derived type, same knowledge point; trap form rebalanced to **38 statement / 37 question**). Run total **1,090 questions** = 143 legacy sections × 5 + 375; each kind 218; 218/218/218/218/218. Ch14 = 205, Ch15 = 170. Old Ch14/15 rows removed; 75 trap reference answers/thinking in step 07/08 replace old Ch15 36. Evidence: `chapter14-15-block-qa-summary.json`, `block-logic.jsonl`, `section-questions.jsonl`, per-chunk mirrors.
- **Chain grounding (req 3).** New `section-chain-source-audit.md`; all 12 chains audited; **15.6 flagged/rebuilt/re-audited**. Manual audit `docs/chapter15-prior-wrong-answer-audit.md` found and `scripts/patch-ch14-15-chain-metadata.js` fixed c105 (ΔPE/E dimensions) and c107 (α = L/(TF) has L T⁻¹[f]⁻¹; eqn 15.58 consistent), and added c103/c104/c106 Boussinesq, f-plane/hemisphere, h>0/x≤d and initial-state conditions. Section-step coverage after lexical fallback (3 steps): **100%** — 5/5, 6/6, 6/6, 6/6, 6/6, 5/5, 10/10, 9/9, 8/8, 12/12, 12/12, 8/8.
- **Preview & display (req 1–2).** `chunk-preview.js`: one collapsible **section task + full chain at the very top**; each block shows only its **`本小节负责的整节链部分`** (from `stepIndices`, original 1-based numbers, role) + **`本小节小逻辑链`** + its own block-scoped questions (5 per block in Ch14/15); legacy 143 sections keep shared questions but chain also shown once at top. 156 previews rebuilt (c106: 1 overview, 9 block-logic panels, 9 small chains, 45 block questions, 0 leftovers; legacy c24 unchanged 2 blocks/10 shared cards). New tests `section-preview-block-logic.test.js` (4).
- **Question hardening (req 4–5, 8).** `block-qa-set.md` + setup-trigger checklist (Boussinesq/constant ρ₀; f-plane hemisphere/sign; exact √(g′H) formulas; x≤d/h>0; step initial state; nondissipative/energy; r, CFL, symbol definitions); validators for base-QA question form/coverage, exactly-one-each derived, trap form/single false premise/no hints, option counts, statement-trap corrective reference, evidence, Boussinesq/hemisphere/sqrt; deterministic public-text repair for missing 15.1–15.3 Boussinesq/f-sign clauses. Prior 52-wrong re-audit: **question 1 / both 2 / model 49** (vs previous all-model); claimed missing sqrt was a MathML/export artifact — TeX contains `\sqrt{g'H}`.
- **Models (req 6–7, 9).** `hy4-flash` fixed to working OpenCode CLI `opencode/hy4-flash-free` (old Go HTTP 403; model absent from Go list); 9 free chat models registered with parameter-size labels (`free-*`; Jev decision model excluded). OpenCode CLI transport in `src/core/answers/server/llm.js` (`transport: opencode-cli`, stdin prompt, JSONL parsing, testModel). All 9 free + hy4 + qwen4 + DS passed real `testModel`. Simple roles → qwen4; central LLM service probes local tunnel, retries once, then falls back to `deepseek-v4.1-flash` for rest of process if unreachable. New tests: CLI transport, qwen fallback, model-config; doc `docs/model-routing-opencode-cli.md`.
- **English eval UI / objective default (req 12–13).** Wrong board/cards/console labels translated; system Chinese reason templates localized at display; fresh/default Model Eval selects only `trueFalse/singleChoice/multiChoice` (QA/counterexample opt-in; old unversioned saved views migrate to objective-only). New browser test `tests/browser/eval-ui.test.js`. Graphy new English default page `workflow-block-qa.html` + selector; 0 CJK/console errors/overflow at 1400–1600; screenshots `docs/workflow-graph-block-*.png`; builder `scripts/render-block-qa-graphy.js`.
- **Evaluation (req 11, 13).** Eval `section-ch14-15-block-qa-eval-v1` (225 objective items; QA/trap excluded; closed-book; deterministic keys): **DeepSeek V4.1 Flash 192 correct/0 partial/33 wrong = 85.3%**, **Qwen4 175/1/49 = 78.0%** (strict 77.8), **Qwen3.5-9B 98/57/70 = 56.2%** (strict 43.6; partials = MC named one of two). OpenCode CLI sample (12 items, one per section, 4 TF/4 SC/4 MC): Hy4.1 Flash, Big Pickle, DeepSeek V4.1 Flash Free, Iceman, Nemotron 3.5 Super VL, Nemotron 3.5 Lightning all **11/12 = 91.7%**; MiMo/Muse Ember/Flint **12 errors each** (CLI batch timeout; `failures.jsonl`). Full models 225; CLI models sample-12 (documented in config/scope; CLI latency tens of seconds to >5 min per batch).
- **DS wrong-answer analysis (req 11, default pipeline).** `scripts/evaluate-block-round.js` automatically attributes every non-correct DS row with `block-ds-error-attribution.md` (exact block text, small chain, public item, key/rationale, assumptions, DS raw answer). **33 analyzed: model 31 · question 1 · both 1**; by kind 14 TF/11 SC/8 MC. Two flagged items: `c103::qb2::tf` (both; missing nonzero density-gradient premise) and `c106::qb6::mc` (question; option D actually true while key A,C). Both repaired post-eval by `scripts/repair-ds-flagged-questions.js` (+ caches/mirrors/previews; rationale cleaned); report/appended post-eval note; numbers above are pre-repair wording. Report: `docs/chapter14-15-ds-error-analysis.md` + eval dir `ds-error-analysis.*`; manifest/run-state `chapter14-15-block-qa-evaluated`.
- **Decisions/limitations.** One base QA per block (coverage of causal small-chain steps + result step); CLI models sampled 12; no full per-item blind/source audit of all 75 blocks (chain audit + deterministic validators + sampled DS attribution); trap form seed initially skewed, rebalanced; 3 free CLI models timed out on sample; legacy 143 sections remain v1; repair of two flagged items not re-evaluated. See `docs/chapter14-15-block-qa-round.md` §9.
- **Tests.** `npm test` **91/91**; `npm run test:browser` **2/2** (after final UI changes); `git diff --check` clean.

- **Live verification (server restarted, PID 5954).** Playwright `#/workflow/eval`: 300 objective questions / 12 models loaded; default scope objective-only; wrong-answer board shows 181 wrong cards; **0 Chinese characters** in the rendered page; no page/console errors. `#/workflow/chunk-review`: header/API shows **1,090 questions / 75 trap references**; new 15.4 block preview present. `#/workflow/graph`: iframe defaults to `workflow-block-qa.html`; 0 CJK, 0 errors. Browser tests 2/2; unit tests 90/90.

## 50. Model Eval scoped to the current 225-question block set; free roster pruned to Beam/Iceman; multi-model intersection (2026-12-28)

- **Round count audit.** Block round generated **375** questions (12 sections / 75 blocks): 75 base QA + 75 trap QA + 75 TF + 75 SC + 75 MC. Model Eval default (judgement/choice) = **225** (75 each). Dashboard before cleanup showed 300 = 225 current + 39 old c47/c48 segment questions + 36 old Chapter 15 base questions; Qwen3.5 264 = 225 + 39; DeepSeek Flash 0; Hy4/free 12 sample. All 300/264 rows included old question sets for the same or other chunks.
- **Current-set scope.** `section-ch14-15-block-qa-eval-v1/config.json` now has `evaluationScope: "current-question-set"` and the 225 `questionIds`. `getEvaluationDashboard` uses the newest scoped run only: builds the question list from that run's allowed result rows, filters to configured models (`getRawModels`), loads only that run, hides historical runs from the dashboard while keeping them on disk. Live API: `questions=225`, `total=225`, counts `trueFalse/singleChoice/multiChoice = 75/75/75` (QA/CE 0), `modelsWithResults=[deepseek-v4.1-flash,qwen4,qwen3.5-9b-local]`, `evaluationRunCount=1`.
- **Free roster (req 2).** Removed `hy4-flash` and all nine `free-*` Zen CLI models from `config/models.json` / local overrides; added `beam-contributor` (501B total / 23B active) and `iceman-contributor-free` (size undisclosed) as **opencode-go** Go-gateway models sharing the OpenCode key. Connectivity: both **HTTP 403 “Model access is disabled … in this workspace”** (Console org URL in the detail); CLI also reports Model unavailable (Go-only). Per “能联通则测试”, not evaluated; both show 0 columns. Status file pruned to the 6 configured models; Beam/Iceman recorded failed. Old free/hy4 evaluation rows remain on disk but are filtered out of the dashboard. See `docs/model-eval-scope-and-free-roster.md`.
- **Multi-model intersection (req 3).** `app.js`: new `evalCommonQuestions`; `evalVisibleQuestions` now returns only questions with a result for **every selected model**; analytics/board/stats/counts run on that common set; console shows “N questions tested by all selected models”; default columns = models with results (zero-result models shown as 0 chips but not auto-selected); selecting a zero-result model yields an empty common set (no union fallback); saved-view version bumped to 4 (old model columns reset to data-backed defaults; old kinds migration retained); focus options All/Missed. Live Playwright: fresh chips DSF 225 / Qwen4 225 / Qwen3.5 225 / DeepSeek Flash 0 / Beam 0 / Iceman 0; active 3 full models; common 225; wrong cards 153; deselect Qwen4+Qwen3.5 → DSF only, 225 common / 33 wrong cards; add Beam → common 0, empty board, no cards; 0 CJK, 0 console/page errors.
- **Tests.** `tests/workflow/model-config.test.js` updated (only two contributor models; old roster removed); `tests/browser/eval-ui.test.js` rewritten for current-scope defaults, 0-result-model exclusion, alpha+beta intersection, single-model view, legacy view migration, persistence. `npm test` 91/91; `npm run test:browser` 2/2.
- **Files.** `src/workflow/services/evaluation.js`, `src/web/public/app.js`, `config/models.json` (+ ignored data overrides/status), `scripts/test-models.js`, `scripts/evaluate-block-round.js`, docs/tests above.

## 51. Hy4.1 Flash restored to the model registry + full 225-item evaluation merged (2026-12-28)

- **Request:** “model注册表加回正常的hyf”. Re-added `hy4-flash` to `config/models.json` (and the ignored local key override): display **Hy4.1 Flash (220B total, 12B active)**, provider/transport `opencode-cli`, `cliModel: opencode/hy4-flash-free`, shared OpenCode key. It is treated as a normal model; the narrowed free roster stays Beam Contributor + Iceman Contributor Free (both still HTTP 403 / 0).
- **Connectivity:** `test-models.js hy4-flash ...` → **PASS** (2077 ms); status refreshed (`hy4-flash: available`).
- **Full evaluation:** `scripts/evaluate-block-round.js` extended with `--eval-id`, `--supplement`, `--no-ds-analysis`, `--full-cli`. Ran supplement `section-ch14-15-block-qa-hyf-v1` on all 225 objective questions: **216 correct, 0 partial, 5 wrong, 4 errors (OpenCode CLI free usage limit) = 97.7% of 221 scored; 216/225 = 96.0% raw**. Errors kept as `verdict: error`, not counted correct; no DS analysis/report overwrite. `scripts/merge-hy4-eval.js` merged 225 rows into `section-ch14-15-block-qa-eval-v1`, replacing the old 12-item sample and dropping removed-free rows (current results = 900 rows, 4 models × 225); config/summary/failures/manifest/run-state updated.
- **Current live state (Playwright):** chips **DeepSeek Flash 0 · DeepSeek V4.1 Flash 1214 225 · Qwen4 35B-A3B 225 · Qwen3.5-9B Q4_K_M 225 · Hy4.1 Flash 225 · Beam Contributor 0 · Iceman Contributor Free 0**. Fresh default selects the four full-result models → **225 common questions**, **154** wrong-answer cards; Hy4-only → 225 common, **9** non-correct cards (5 wrong + 4 error); 0 CJK, 0 page errors. Intersection still applies (adding Beam → 0).
- **Graphy:** hero stat `7 configured models · 4 full results`; models card lists all 7; Hy4.1 Flash shown as restored normal CLI model with full 225; free contributor callout updated; HTML rebuilt and screenshots refreshed; 0 CJK / no overflow.
- **Tests/docs:** `tests/workflow/model-config.test.js` updated (Hy4 present; only two contributor free models; no `free-*`); `docs/model-eval-scope-and-free-roster.md` §7 + README + `model-routing` notice + graphy README + chapter doc updated. `npm test` **91/91**, `npm run test:browser` **2/2**.

## 52. T/F answer-only + trap statement-only flow + multi-choice exact-only; prompt/stem changes and re-evaluation (2026-12-28)

- **Trap flow (req 1; no regeneration).** `block-qa-set.md` fixes `trap_form: "statement"` (question-form option removed); `generate-chapter14-15-block-questions.js` always passes `trap_form: "statement"`, rejects non-statement traps, and no longer seeds random statement/question forms. `scripts/rebalance-trap-forms.js` and `config/prompts/trap-qa-question-form-rewrite.md` removed. Per “陷阱题只修改流程，不重新生成”, the existing 75 trap QAs were not regenerated: data remains 38 statement / 37 question-form traps (legacy), future runs statement-only.
- **T/F answer-only (req 2).** `src/workflow/services/evaluation.js` T/F directive → “Reply with exactly one word: 'True' or 'False'. Do not explain or justify your answer.”; `evaluate-block-round.js` single/batch prompts now ask T/F only `{"answer": true|false}` (no reason; `modelReason` ignored for T/F). All 218 existing T/F stems updated from “and explain why” / “and justify your judgment” to `Determine whether the following statement is true or false:` in `section-questions.jsonl`, all 155 per-section JSON files, and regenerated chunk previews. Generator/repair paths using the old prefixes were also updated (`generate-section-logic-questions.js`, `generate-chapter15-objective-questions.js`, `logic-first.js`, `repair-ds-flagged-questions.js`).
- **T/F re-evaluation.** `evaluate-block-round.js --kinds=trueFalse --eval-id=section-ch14-15-block-qa-tf-reeval-v1 --supplement=1 --no-ds-analysis=1 --models=deepseek-v4.1-flash,qwen4,qwen3.5-9b-local,hy4-flash` → 300 rows (75 T/F ×4). Results: DSF 63/75, Qwen4 50/75, Qwen3.5 55/75, Hy4 65 correct / 2 wrong / 8 CLI errors. `scripts/merge-tf-reeval.js` replaced the 75×4 old T/F rows in `section-ch14-15-block-qa-eval-v1` (900 rows total).
- **Multi-choice exact-only (req 3).** Verified `evaluation.js` objective grading already uses `keysEqual(actual, expected)` (exact set). Changed `evaluate-block-round.js` `scoreAnswer` to exact set only: proper subsets are now `wrong`, score 0 (old partial 0.5 removed); notes list missing/extra options. Rescored existing MC rows from stored `answerParsed`: **58 former partial rows** (Qwen4 1, Qwen3.5 57) → wrong. All 225×4 rows now have `partial=0`.
- **New full-set result** (225 objective each; 0 partial): DSF **194/225 = 86.2%**; Qwen4 **170/225 = 75.6%**; Qwen3.5 **94/225 = 41.8%**; Hy4 **210/225, 5 wrong + 10 errors, 97.7% of 215 scored**. Default board wrong-answer cards now **163** (was 154).
- **DS re-attribution.** After T/F re-eval: 31 DS non-correct answers → **model 31 · question 0 · both 0 · unclassified 0** (12 TF / 11 SC / 8 MC). `docs/chapter14-15-ds-error-analysis.md` regenerated; manifest/run-state updated.
- **Tests.** `npm test` 91/91 (updated T/F mock prompt indicators; added assertions that T/F prompt asks choice only and contains no reason/justification request). `node --check` on changed scripts.

## 53. External five-item question-defect review + formal DS post-analysis v2 + multi-base QA flow (2026-12-28 evening)

- **External review confirmed (details: `docs/chapter14-15-question-defect-audit-2026-12-28.md`).** `c106::qb6::mc` was a real evaluated-snapshot defect (old D true → key A,C incomplete → both) and is still stale in the report/eval rows: current source already rewrote D to the false long-event claim, but DS/Qwen4/Qwen3.5 rows and the report were never re-evaluated. Current-source defects confirmed for `c99::qb9::mc` (c₁ retained in stem, dropped in options; both), `c107::qb1::tf` (finite-difference heuristic turned into exact equivalence; question), `c107::qb6::mc` (D copies source 15.69 and is true; key A,C incomplete; both), `c108::qb4::tf` (CFL 0≤C≤1 includes C=1 where coefficient is 0; “always negative” false; question). A sixth item, `c104::qb1::tf`, was also flagged by the blind audit: it asserts d=R=√(g'H)/f but block 1 only gives the qualitative setup, not the result.
- **Formal DS post-analysis v2.1.** New `src/workflow/services/ds-error-analysis.js`, CLI `scripts/analyze-ds-errors.js`, prompts `ds-question-audit`, `ds-question-critic`, `ds-answer-audit`, `ds-arbitration`, API `GET/POST /api/eval/ds-analysis`, and Model Eval panel. Pipeline: evaluated-snapshot staleness check → blind question/key audit (no DS answer) → adversarial critic → independent DS answer audit (no key, compares exact parsed answer) → arbitration on disagreement/key conflict/question defect → deterministic `model | question | both | unclassified`; stale rows get verdict on evaluated snapshot + `requires_reevaluation`.
- **Current 31 DS non-correct results:** `model 25 · question 3 · both 3 · unclassified 0`; question IDs 6: `c99::qb9::mc` (both), `c104::qb1::tf` (question), `c106::qb6::mc` (both, stale), `c107::qb1::tf` (question), `c107::qb6::mc` (both), `c108::qb4::tf` (question). Previously false positives `c106::qb7::sc` and `c108::qb7::sc` (auditor algebra/solver mistakes) were corrected to `model` by consistency checks + arbitration. `c106::qb6::mc` remains the only stale row; it must be re-evaluated on the rewritten D before counting as a current model error. Report: `docs/chapter14-15-ds-error-analysis.md`; raw: eval dir `ds-post-analysis.jsonl` / `ds-post-analysis-summary.json`; v1 archived as `ds-error-analysis.v1.*`.
- **Base QA no longer fixed 1/block.** `block-qa-set.md` now asks for `base_qas: [{base_qa, derived}]` with `N ≥ 1` (`N ≤ small_chain.steps.length`); collective `chain_step_ids` union must cover every small-chain step `0..n-1`; each base covers ≥1 step; duplicate coverage/questions rejected; each base anchors its own 4 derived items. Validator `validateQuestionSet` loops bases and enforces collective coverage; generator `VERSION="block-qa-v2"` (question QA cache invalidated while block-logic cache keeps `block-qa-v1`); single-base blocks preserve old IDs, multi-base use `::baseK::` IDs, `baseIndex/baseCount` metadata, 5N rows per block. Pilot on 14.4: 2 blocks → 5 base QAs (3 + 2), 25 questions (all 5 traps statement), run 1105; pilot output saved `/tmp/pilot144-generated`, then 14.4 baseline restored to keep the current 225 eval consistent. Default target prefixes now `15.`/`16.`; use `--sections=...` for any explicit subset.
- **P1 fixes:** (a) block-logic and block-QA retry payloads now include `review_feedback.failures` and instruction; (b) cache/policy versions separated (`block-qa-v2` vs `block-logic-v1`); (c) explicit data regimes: legacy rows `questionSetVersion`/`dataRegime = legacy-section-v1`, block rows `block-qa-v1`/`block-qa-v2` via `scripts/tag-question-regimes.js`; (d) blind question audit + critic + arbitration implemented for DS post-analysis.
- **Tests:** `npm test` 91/91; `npm run test:browser` 2/2; live API/Model Eval panel shows v2.1 summary (`model 25 · question 3 · both 3`), 0 page errors.
- **Not yet done at this checkpoint:** chapter 15/16 iteration loop (generation → DS-only eval → post-analysis → repair), Qwen4 supplement, graphy visual redesign, and the 2-way/trap question repair pass for the six flagged items.

### §53a Iteration handoff (2026-12-28 21:05 CET)

- First multi-base chapter-16 attempt: 6 chain audits all `ok`; block-logic + QA generation ran with successes cached. Validator rejected a few blocks (trap reference wording, a base `question` not matching question-form start regex, a multi-choice with not exactly 2 correct, one single-choice containing source-scaffolding wording). Generator exits 0 and prints `FAILED block-qa ... | lastRaw=...`; rerunning the same `--sections=...` reuses successful QA caches and only retries failed blocks. A clean retry is required until `generated base QA for N/N blocks` (no `WARNING`).
- Because a full chapter 16 pass was still incomplete and chapter 15 was not yet regenerated, the whole artifact tree was restored from `/tmp/ch15-16-iteration-backup` to the pre-iteration baseline (1,090 questions = 715 legacy + 375 block-qa-v1; current 225 eval untouched). `manifest.json`/`run-state.json` restore must target `/Users/xsc/d/try/book/earth corpus graphy/runs/section-chunks-review-v1/` (NOT inside the book directory). `/tmp/pilot144-generated` holds the 14.4 multi-base pilot.
- Next iteration commands:
  1. `node scripts/generate-chapter14-15-block-questions.js --sections=16.1,16.2,16.3,16.4,16.5,16.6 --concurrency=4` (repeat until no missing blocks; then 15.1–15.7 with `--skip-chain-audit=1`).
  2. `node scripts/evaluate-block-round.js --eval-id=section-ch15-16-block-qa-ds-iter1 --models=deepseek-v4.1-flash --kinds=trueFalse,singleChoice,multiChoice --concurrency=2` (DS-only; default target prefixes 15.,16.; v2 questions; automatic v2 post-analysis is invoked by the evaluator).
  3. Inspect `byFault` (only `model` = no question defects among DS wrongs), stale rows, and the six known defective items; repair/re-generate affected questions, then repeat. Only after quality gate passes: Qwen4 supplement; graphy redesign.

## 54. Chapter 15–16 multi-base generation → DS-only eval → post-analysis → repair → quality gate → Qwen4 (2026-12-28 21:00–22:30 CET)

- **Generation (block-qa-v2):** regenerated all 15.1–15.4/15.6/15.7 (34 blocks) and 16.1–16.6 (30 blocks) = 64 blocks. Ch16 chains audited `ok`; ch15 reused audited chain/block-logic caches. Final: **109 base QAs** for 64 blocks (distribution 1 base: 22 blocks / 2 bases: 39 blocks / 3 bases: 3 blocks; all small-chain steps covered by union); derived **109 each** of trap/TF/SC/MC → **545 ch15–16 items**; traps all statement (109/109). Total run questions now **1,435** = legacy 685 + block-qa-v1 ch14 205 + block-qa-v2 ch15/16 545. Fixed generator crash (`uniq` vs `unique`), broadened question-form acceptance for context+imperative prompts, and trap reference negation regex. `chapter14-15-block-qa-summary.json` now aggregates ALL block rounds (not only last targeted sections); handoff note §53a corrected.
- **Iteration ladder (DS only):**
  - `iter1`: 327 objective; DS **244/327 (74.6%)**, 83 wrong; post-analysis `model 65 · question 2 · both 16`; 18 defect items.
  - **Policy fix:** multi-choice now allows **2 or 3** correct options (all-and-only true set); prompt + validator + audit prompt updated. `mc-key-repair`/`tf-repair` repaired 16 MC keys/rationales + 2 TF statements.
  - `iter2`: 246/327 (75.2%), 82 wrong; `model 81 · question 0 · both 1` (remaining c114 qb2 base2 mc — D unsupported by block). Rewrote D to a grounded false claim, key A,C.
  - `iter3`: 246/327 (75.2%), 81 wrong; **model 81 · question 0 · both 0 · stale 0**.
  - **Full quality audit** (`scripts/audit-question-quality.js`; 545 items, independent of DS answer): first pass **13 invalid** (MC 9, TF 2, SC 1, trap 1; base QA 109/109 valid). Repaired via `item-quality-repair` (`scripts/repair-quality-defects.js`); re-audit **545/545 valid**. Report: `docs/chapter15-16-question-quality-audit.md`.
  - `iter4`: DS **239/327 (73.1%)**, 88 wrong; **model 88**; quality audit 545/545 valid.
  - `final-v1`: DS + Qwen4; DS 238/327, Qwen4 204/327; post-analysis exposed one ambiguity in repaired `c108::qb5::base2::mc` (option A worst-case wording) → rewrote A to a clearly false necessity claim, key C,D, rationale; quality audit re-check 545/545 valid.
  - **`final-v2` (current dashboard):** 327 objective items; **DS 238/327 = 72.8%**, **Qwen4 210/327 = 64.2%**, 0 errors, 0 partial. DS post-analysis (**89 non-correct**): **model 89 · question 0 · both 0 · unclassified 0**, stale 0. Quality audit: **545/545 valid** (base QA 109/109). Ledger: `/Users/xsc/d/try/book/earth corpus graphy/runs/section-chunks-review-v1/ch15-16-iteration-ledger.json`; manifest/run-state `chapter1516Iteration`.
- **New formal scripts/prompts:** `scripts/audit-question-quality.js`, `scripts/repair-iter1-question-defects.js`, `scripts/repair-quality-defects.js`; prompts `open-question-audit`, `mc-key-repair`, `tf-repair`, `item-quality-repair`.
- **Still open:** graphy node/visual redesign for publication quality; optional final re-run of Model Eval UI verification after restart.

## 55. Graphy v2 — concise publication-style pipeline figure (2026-12-28 22:35–22:45 CET)

- **Problem with old graphy:** 1600×1720 page with six dense cards, repeated narrative blocks, 10–12 px body text (≈3–4 pt if scaled to a 180 mm journal figure), stale numbers (225 items, 1 base/block), dead-end arrows and a 3×2 layout from inserted connectors. It was readable as a web dashboard but not as a publication figure.
- **New figure (`scripts/render-pipeline-figure.js` → `src/web/public/graphy/output/workflow-block-qa.html`):** 1740×966 standalone page, one row of **six concise nodes** (Frame → Logic → Compose → Verify → Evaluate → Attribute), each with **two short bullets + one data snapshot**; serif title / sans body; cool-paper background; thin rules; six restrained accent rules; no shadows/gradients. Feedback loop drawn once under the row: `QA defect → repair or regenerate → re-audit → re-evaluate`.
- **Data-driven:** counts/scores come from `ch15-16-iteration-ledger.json`, final-v2 eval summary, DS post-analysis summary and the 545-item quality audit — no hand-typed stale numbers. Current figure shows 64 inner blocks, 109 base QAs, 545 items, 327 objective items, 545/545 valid, DS 238/327 (72.8%), Qwen4 210/327 (64.2%), DS post-analysis `model 89 · question 0 · both 0`.
- **Typography for print:** body 21 px, heading 32 px, title 64 px at 1740 px width (≈7 pt body when printed at 180 mm). Playwright export: 2× PNG `workflow-block-qa.png` (3480 px wide), vector `workflow-block-qa.pdf` (1740 px wide page), 1× docs screenshots, live `docs/workflow-graph-block-in-app.png`; zero horizontal overflow, zero page errors, frame width 1296 px responsive (figure reflows without horizontal scroll in-app).
- **Selector/app integration:** `workflow.html` updated to Chapters 15–16 v2, includes PDF link and new route labels; `pageGraphy` app header/copy and primary button updated (`Current · Block-Based QA · Ch 15–16`, `Figure PDF`); old routes remain history. `src/web/public/graphy/README.md` rewritten around the new figure/data/export process.

## 56. Model Eval appeared empty after restart — stale saved model subscriptions (2026-12-29)

- **Symptom:** after restarting the Web server, `#/workflow/eval` showed "No common tested questions" and no cards although `#/api/eval/dashboard` returned 327 questions for `section-ch15-16-block-qa-final-v2`.
- **Cause:** the console view is persisted in `localStorage` (`eclModelEvalConsoleV2`). A version-4 view saved during the earlier Ch14–15 4-model evaluation still selected `deepseek-v4.1-flash`, `qwen4`, `qwen3.5-9b-local`, `hy4-flash`. The new final-v2 scope only has results for DSF and Qwen4; the two old zero-result columns were still kept (they remain in the registry), so the "every selected model has a result" intersection became empty. Fresh browser profiles (our earlier verification) defaulted to models with data, so this only reproduced when seeding a saved v4 view.
- **Fix (app.js):** `EVAL_VIEW_VERSION = 5`; migration from version <5 resets saved `view.models`, and stored views now include `scopeKey` + `modelsWithData`. When the dashboard scope (`evalId`) changes, saved model columns reset once to models with results; explicit zero-result selections inside the same scope still work. Reproduced via Playwright: seeded v4 view → now shows 327 common questions / 147 cards, saved state becomes version 5 with models `[deepseek-v4.1-flash, qwen4]`.
- **Tests:** added browser regression 3b in `tests/browser/eval-ui.test.js`; `npm run test:browser` 2/2 pass.

## 57. Answer-only objective scoring, eval-stage wrong-answer Reason, and backend-only Judgment (2026-12-29)

User feedback on the wrong-answer card: (1) `Judgment` is only a key comparison and should stay in the backend — it should not be displayed, and it should not contain the model's full reasoning; (2) T/F had no reason while choice items did — unify: the answering stage must only choose T/F or option letters, while a separate **eval-stage** step summarizes a reason **only when the answer is wrong** and records it. (The user's point 3 was empty in the message and has not been acted on.)

### Judgment → backend only, short

- `scripts/evaluate-block-round.js` no longer appends `Model reasoning: …` to the grading `reason`. Objective `reason` is now only the short deterministic comparison, e.g. `Objective key comparison: model A, D vs key A, C (missing C; extra D).` Max length across final-v3: **76 chars** (previously hundreds of chars for MC/SC).
- `src/workflow/services/evaluation.js` already used a short key comparison for objective rows (`客观键精确比对：…`); it stays in `row.reason` as backend diagnostics.
- `src/web/public/app.js`: the wrong-answer card no longer renders `Judgment`; it renders **Reason** (the eval-stage `row.wrongReason`, with legacy `row.modelReason` fallback for old runs). The inspector's `Judge rationale` section was removed/replaced by `Reason`. Text `Judgment` / `Objective key comparison` no longer appears in the UI (only the legacy localization mapping remains in code).
- Backend fields unchanged for audit: `row.reason` (grading comparison), `row.gradingMethod` (`objective-key` / `deterministic-key`), `row.score` / `row.verdict`; final-v3 rows also carry `wrongReason`, `wrongReasonSource: "wrong-answer-reason-v1"`, `wrongReasonLatencyMs`.

### Answering: choice only; Reason: separate eval step only when wrong

- Answer prompts (`scripts/evaluate-block-round.js` single + batch; `src/workflow/services/evaluation.js`):
  - true/false → `{"answer": true|false}` only;
  - single choice → `{"answer": "A"}` only;
  - multiple choice → `{"answer": ["A","C"]}` only (2 or 3 correct options; exact set);
  - no `"reason"` field, no justification; batch prompts likewise.
- New prompt [config/prompts/wrong-answer-reason.md](../config/prompts/wrong-answer-reason.md) (registered in `prompt-registry.js` + `config/prompts/README.md`): in the eval stage, after a `wrong` verdict, the **same answering model** is asked for a 1–2 sentence / ≤70-word summary of the reasoning or mistaken assumption that led to its wrong choice (correct key shown; no re-solve). Correct rows get no reason; errors get none.
- `scripts/evaluate-block-round.js` adds `generateWrongReasons()` after answering and before summaries; writes `wrongReason` only on wrong rows; logs counts; summary has `wrongReasonCount` / `wrongReasonMissing`; config records `answerFormat`, `wrongReasonStage`, `judgmentDisplay`.
- `src/workflow/services/evaluation.js` adds the same post-hoc stage inside `evaluateOne` for wrong deterministic objective rows; returns `wrongReason` / `wrongReasonSource` / `wrongReasonError`.
- DS post-analysis (`ds-error-analysis.js`) now reads `row.wrongReason || row.modelReason` for `model_reason`; legacy runs still work.

### Real run — `section-ch15-16-block-qa-final-v3`

A new full run (not a display-only patch; `final-v2` remains history) with the new contract:

- 327 objective items × DSF + Qwen4 = 654 rows; 0 errors, 0 partial; **654/654 raw answers are answer-only** (`{"answer": …}`; no `reason` key).
- **DS 246/327 = 75.2%** (81 wrong); **Qwen4 214/327 = 65.4%** (113 wrong). Answer-only scoring improved both vs final-v2 (238 / 210).
- Wrong reasons: **194/194 wrong rows have a Reason** (81 DS + 113 Qwen4), `wrongReasonMissing = 0`; all 460 correct rows have no reason (`modelReason` empty everywhere). Reason length 1–2 sentences (max 530 chars / ~77 words for one Qwen4 row; typically 150–330 chars).
- DS post-analysis of **81 non-correct**: **model 81 · question 0 · both 0 · unclassified 0 · stale 0**; quality audit still **545/545 valid** (questions unchanged).
- `ch15-16-iteration-ledger.json` final → final-v3; manifest/run-state updated; `docs/chapter14-15-ds-error-analysis.md` regenerated; graphy `EVAL_ID` + metrics refreshed to DS 246 (75.2%), Qwen4 214 (65.4%), 81 model-attributed wrongs; README/graphy README updated.
- Live UI check: wrong cards show `MODEL ANSWER (WRONG) {"answer":false}` + `REASON …`, no Judgment/key comparison; inspector shows Reason; cards 137 (at least one model wrong), 0 page errors.
- Tests: `node --test tests/workflow/evaluation.test.js` 2/2; `npm run test:browser` 2/2; new assertions cover choice prompts having no reason request, short backend judgment, wrongReason populated on wrong objective rows, no wrongReason on correct, UI showing Reason and not Judgment.

## 58. Question-defect loop converged: DS v2.2 analysis → pipeline repair → final-v4 (2026-12-29 10:15–10:55 CET)

User directive: verify an external review claiming #103 thermal-wind MC is defective; if real, do NOT hand-edit questions — fix the DS error-analysis pipeline until it catches such defects, re-analyse, then fix the question-*generation* flow, regenerate defective items through the pipeline, re-evaluate and re-analyse until the DS analysis reports zero question-set faults.

- **External analysis verified correct.** `c103::qb2::base1::mc` option C ("velocity must vary with height and cannot vanish except possibly at discrete levels") needs a nonzero horizontal density gradient; the stem only states steady/geostrophic/hydrostatic/Boussinesq/f-plane/ρ0/f≠0. Horizontally uniform density ⇒ zero shear ⇒ velocity constant with height, so C is not literally true under the stem; DS's `["A"]` was defensible but graded wrong. DS v2.1 missed it because both the blind audit and the critic anchored on the block text (the block asserts C in its front context) instead of testing literal truth under the stem's assumptions.
- **DS post-analysis v2.2** (`src/workflow/services/ds-error-analysis.js`, prompts `ds-question-audit/critic/answer-audit`): new **stem-precondition rule** (options must be literally true under exactly the stem's assumptions; block context never supplies a missing precondition), **counterexample-state probe** in the critic (construct a stem-consistent state falsifying a keyed option), answer-audit **leak removed** (`grading_reason` with the evaluated key no longer sent), deterministic **universal_claims** hints injected into every audit payload, arbitration made authoritative over sticky first-pass flags (recorded as `model_only_arbiter_overruled_audit`), cache version bumped (schema v2.2 + all four prompt texts hashed).
- **Re-analysis of final-v3** (81 non-correct): **model 79 · question 2 · both 0** — found `c103::qb2::base1::mc` (missing precondition) and `c105::qb3::base1::tf` (statement inferred a constrained minimum from unconstrained positive definiteness — a justification the source never makes). Exactly the class the external review predicted.
- **Reason stage redesigned (user point 1)**: the eval-stage prompt no longer reveals the verdict or the key; it neutrally extracts the decision process behind the recorded answer (1–2 sentences). Verified in final-v3/final-v4: wrong answers now read like "Thermal wind constrains only vertical shear… a constant-in-height geostrophic flow can be added…" instead of self-corrections induced by the old "you were wrong + here is the key" prompt.
- **Generation-flow fixes** (no hand edits): `config/prompts/block-qa-set.md` gained universal-consequence preconditions triggers, a mandatory counterexample test on every must/cannot/only option, justification-fidelity and modal-claim rules; `item-quality-repair.md` got the same stem-precondition rule; `audit-question-quality.js` now injects `universal_claims` hints (cache v3). Repairs run through `scripts/repair-quality-defects.js` (new `--source=ds-analysis` mode feeding DS verdicts into the same repair prompt).
- **Loop:** repair round 1 (2 items) → full audit found 2 more (`c103::qb2::base1::sc` same missing precondition; `c104::qb1::mc` initial-state detail not in stem) → repair round 2 → **full quality audit 545/545 valid** → **full eval `section-ch15-16-block-qa-final-v4`**: DS 239/327 = 73.1%, Qwen4 213/327 = 65.1%, 0 errors, 0 partial, 654/654 answer-only rows, 202/202 wrong rows have decision-process records → **DS post-analysis v2.2: model 88 · question 0 · both 0 · stale 0**. Loop converged in one repair cycle; dashboard current is final-v4 (ledger final updated; graphy figure/README refreshed).

## 59. Chapters 13–14 joined the pipeline → combined final-v5 (2026-12-29 10:58–13:20 CET)

User directive: extend the block-QA generation pipeline to chapters 13 and 14 with the same flow (generate → quality audit → DS eval → DS error analysis report).

- **Generation.** `generate-chapter14-15-block-questions.js` now accepts `--target-prefixes=13.,14.` (the hardcoded 15./16. scope is an arg). Sections 13.1–13.6 / 14.1–14.6 already had accepted section chains; block logic generated fresh. Result: **67 blocks → 108 base QAs → 540 items** (108 base/trap/TF/SC/MC each, all `block-qa-v2`); ch14 v1 rows (205) were replaced by the multi-base v2 design; block-round rows total 1085.
- **Strict quality audit** (v2.2 prompts, universal_claims hints, cache v3): first pass flagged **106/540** — the strict rules bite harder on fresh generation (vs 13/545 for ch15–16 under the old lenient prompt). Repairs run through the pipeline (`item-quality-repair`): 91 + 14; a new **base-QA (`qa`) repair branch** was added to `repair-quality-defects.js` + prompt (open items were previously unsupported). The one remaining defect was an exact-operator option not grounded in the block; after repair **540/540 valid** (concurrency dropped to 2 via `--concurrency`; audit 429 storms cleared by deleting `audit_error` cache entries and retrying).
- **DS eval** `section-ch13-14-block-qa-ds-iter1`: 324 objective items, DS 262/324 = 80.9% (0 errors after a 19-row 429 retry + merge). DS post-analysis converged over 3 force re-runs (low-concurrency, arbitration-completing): **model 62 · question 0 · both 0 · unclassified 0**; 6 items repaired DS-analysis-driven on the way (c94::qb5::mc, c99::qb19::base2::tf/mc, c102::qb5::base1::mc, c94::qb10::base2::mc, c99::qb16::base2::mc — several first faults were 429 artifacts resolved by arbitration).
- **Combined final `section-ch13-16-block-qa-final-v5`** (13.–16., DS + Qwen4): **651 objective items**, 43 answer-stage 429s retried via `v5-retry-scratch` + merge → **0 errors, 0 partial**; **DS 504/651 = 77.4%**, **Qwen4 424/651 = 65.1%**. Reason records filled for all **374/374** wrong answers (21 stragglers filled post-hoc via the same prompt). DS post-analysis after a 2-pass retry loop (88 pending → 0): **model 147 · question 0 · both 0 · unclassified 0 · stale 0** — zero question-set faults across chapters 13–16. Report regenerated at `docs/chapter14-15-ds-error-analysis.md`.
- **Dashboard/figure**: ledger final → final-v5 (131 blocks · 217 base QAs · 1085 items · 651 objective; quality 1085/1085); graphy figure refreshed (kicker/Logic/Attribute metrics; `--target-prefixes` regenerates everything); README + graphy README updated; live `#/workflow/eval` shows 270 wrong cards, 651-question scope, no Judgment text, 0 page errors.

## 60. Score distribution counts by questions, not model cells (2026-12-29 17:50 CET)

- User report: the Score distribution headline (and the question total above it) did not match the expected chapter 13–16 question total (651, same as the DeepSeek chip "651 evaluated").
- Verified against the live API: the scoped dashboard is already deduplicated — 651 questions, 651 latest keys, 0 stale rows from superseded generations (old ch14 v1 / iter evals are excluded by the current-question-set scope), 1,302 model cells (651 × 2 models), verdict mix 928 correct / 374 wrong.
- Root cause of the mismatch: the Score distribution headline counted **model cells** (651 × 2 models = 1,302) while the user's reference number (651) is the **question count** from the per-model chips.
- Fix: the Score distribution subtitle now leads with evaluated **questions** — "651 of 651 questions evaluated · 1,302 of 1,302 model cells" (`evalStats` gained `evaluatedQuestions`: a question counts as evaluated when every selected model has a result). The question total card already shows 651.
- Verified live: headline renders "651 of 651 questions evaluated · 1,302 of 1,302 model cells", QUESTIONS card 651, 0 page errors; tests pass (unit 91/91, browser 2/2).

## 61. Audit-integrity rework (v2.3): failures never pass, conflicts kept, 145 DS wrongs re-judged (2026-12-29 18:45–22:10 CET)

The user's review of the previous 147-row "all model" report was largely correct; its three workflow findings were verified against the v2.2 files before changing anything:

- **25 critic call failures** (`HTTP 429`): all 25 had been recorded as `model`, `needs_manual_review = 0`. Confirmed defect: a failed oversight step was effectively a pass.
- **22 rows** with `answer audit: model_answer_status = correct` while the deterministic key comparison graded wrong: all 22 ended as `model`. Confirmed defect: first-pass answer-audit disagreements were flattened by arbitration without being recorded as conflicts.
- **1 row** (`c108::qb3::mc` in the earlier pass) where the first-pass question audit found material defects and arbitration overruled it: `needs_manual_review = 0`. Confirmed: an overrule left no trace.

### v2.3 workflow fixes (`ds-error-analysis.js`, prompts, schema `ds-post-analysis-v2.3`)

1. **Failures are never passes** — `critical audit failure → audit_incomplete` (`unclassified`, `needs_manual_review: true`, confidence low): failed critic or required arbitration cannot produce a model/question verdict; call helper retries 429 with backoff (3 attempts) and error text records the cause. Such rows are retried, never counted as valid.
2. **Conflicts recorded, not flattened** — `audit_conflicts` captures: answer audit says DS correct vs key comparison wrong; answer auditor's independent true set differs from the evaluated key; `reasoning_consistent: false` (DS reasoning concludes a different option than the one parsed — option-mapping mismatch); arbitration overrule is recorded in `subtype: model_only_arbiter_overruled_audit`. Any of these sets `needs_manual_review: true` even when arbitration makes a final ruling.
3. **Complete per-option truth** — answer-audit prompt now requires `per_option_truth` (every option true/false/undetermined), `auditor_true_options`, `reasoning_conclusion`, `reasoning_consistent`; `normalizeAnswerAudit` stores them; the markdown report and `ds-post-analysis.jsonl` carry them.
4. **New audit/critic rules** — stem-precondition (already in v2.2), **notation/branch consistency** (ω>0 vs ± forms), **option equivalence** (reduce options via source-stated identities, e.g. ρ′ = ρ0 N² a/g), **source overgeneralization** (block's own claim may need preconditions the stem omits), plus universal-quantifier hints extended to optimality words ("least restrictive", "best", "minimal").
5. **Repair pipeline** — same `item-quality-repair` prompt now carries branch and equivalence rules; `repair-quality-defects.js --source=ds-analysis`; **base-QA repair branch**; and **audit_error rows are no longer treated as defects** (skip + re-audit instead).
6. Cache/version: `promptVersion` (all four DS prompts + schema) stored in every record and included in cache keys; audit caches include `universal_claims`; concurrency lowered to 2 (and 1 for retries) after sustained 429s.

### Both reported question defects confirmed and fixed through the pipeline

- **`c102::qb5::base2::tf` (Patankar time-step)** — confirmed: the stem only gives P,D≥0 and monotone approach, but the derivation of "α=0, β=1 least restrictive" needs P′,D′≥0. Counterexample P=2−c, D=1 (0≤c≤2, c*=1): α=1 is less restrictive than α=0,β=1. → v2.3 question audit flagged `overstrong_claim`; repaired via prompt (adds derivative assumptions), then re-evaluated. Final: item valid, DS false → **model**.
- **`c92::qb3::base1::mc` (internal-wave ± frequency with ω>0)** — confirmed: stem says ω>0 but option C wrote ω=±N cosθ. Pipeline first repair changed C to ω=N cosθ (keeping ω>0); **follow-up audit found that still false for θ>90°** (cosθ<0); second repair added `θ∈[0,π/2]` to the stem. Final: item valid, DS still omits C → **model**.
- Additional real defects found by v2.3 re-judgment and repaired: `c111::qb3::base1::sc`, `c112::qb3::base2::sc` (options A and C algebraically identical under the source identity ρ′=(ρ0N²/g)a → key not unique; arbitration evidence; repair rewrote C with a 1/g factor), `c108::qb7::base1::mc` (key omitted D — "Φ=0 at local extrema" is true TVD construction; DS's A,B,D had been graded wrong; repaired key A,B,D, DS then correct). A quality-audit round also found/repaired `c108::qb4::base2::mc` (option A claimed 0<C<1 although CFL includes C=1; option B not grounded); 3 objective items re-evaluated after repair (all correct for DS and Qwen4).

### Final state (v2.3 full re-judgment; 145 rows)

- Every one of the 147 rows was force re-judged in small batches under v2.3 (several hundred calls; 429 storm handled by retry/backoff, concurrency 1–2, cache-index scheduler). After repairs: DS wrong-set shrank 147 → **145** (c108::qb7 DS became correct after key fix; c111::qb3::base1::sc DS correct).
- **DS post-analysis v2.3: model 145 · question 0 · both 0 · unclassified 0 · stale 0 · audit-incomplete 0**; **37 rows flagged `needs_manual_review`** (36 recorded cross-stage conflicts: 34 reasoning→option mapping mismatches, 2 auditor true-set vs key disagreements — `c94::qb5::mc` and `c99::qb18::sc`; + 1 arbitration overrule). The 37 are NOT silently model-only: Model Eval's DS panel shows a `needs review 37` badge and lists the conflicts; the markdown report prints each conflict and the per-option truth table.
- Final eval summary after the extra question repairs: **DS 506/651 = 77.7%** (145 wrong), **Qwen4 424/651 = 65.1%** (227 wrong), 0 errors/partial; 372/372 wrong rows carry decisions-process Reason; quality audit **1085/1085 valid** (full 1085-item audit with cached reuse; 6 invalid → 5 were 429 `audit_error` (re-audited) + 1 real defect repaired; note: 5 audit_error rows were also rewritten by the old repair script before the skip rule was added — they were re-audited + 3 objective ones re-evaluated, all valid/correct).
- Report regenerated in the 3-part layout for all 145 rows, now with per-option truth, conflicts, and needs-review flags; updated 145-item summary.

## 62. Lean math verification module + chapter-15 pilot (2026-12-29 22:20–23:45 CET)

### Module

- **Snapshot export** (`scripts/export-textbook-lean.js` → `data/lean/gfd-textbook-lean-snapshot.json`, 829 KB): read-only export of textbook-lean `workspace` + `workspace-prog` SQLite: 514 equations, **169 kernel-verified**; ch15 **80/96** verified (15.1 5/6, 15.2 11/11, 15.3 9/16, 15.4 21/21, 15.6 19/21, 15.7 15/21); ch1 17/42, ch2 40/88, ch3 11/48, ch4 6/76, ch5 12/69, ch16 3/95. Per verified equation: raw/normalized LaTeX, Lean theorem name/module, source equation numbers, assumptions (statement/kind/explicitInSource/necessary/formalizationSideCondition), limitations, semantic-review status/findings, derivation summary/unresolved. `contentHash` pins the snapshot.
- **Knowledge service** (`src/workflow/services/lean-knowledge.js`): snapshot loader, equation-number extractor (ranges; ignores `Section/Sec./§/Chapter` references), per-section verified/unverified records, block-scoped generation references, gate context and item projection.
- **Pre-generation** (`generate-chapter14-15-block-questions.js --lean-refs=1`): injects `lean_reference` into each block's question payload; prompt `block-qa-set.md` requires block-scope-first use, physical preconditions stated publicly, no contradiction of verified expressions, no claims beyond Lean `limitations`/semantic status, no silent use of unverified equations. Separate cache `qa-lean-<snapshot-hash>`.
- **Post-generation Lean gate** (`scripts/lean-verify-block-questions.js`, prompt `config/prompts/lean-math-audit.md`, registered in prompt registry): audits each item on used verified equations, expression match, public-stem preconditions vs Lean assumptions, derivation/claim vs verified statement, option/key consistency; deterministic citation coverage; statuses `pass | pass_with_gaps | fail | needs_lean_formalization | error`; cache keyed by item+context+prompt+snapshot; 429 retry; failed calls are `error`, never a pass; `--annotate=1` attaches `leanGate` to all 305 pilot items; writes `lean-gate/<id>/lean-verification.jsonl|summary.json` + report.
- `repair-quality-defects.js`: `--source=lean-gate` routes gate fails to item repair; `--source=ds-analysis` mapping now includes key corrections (`corrected_key != evaluatedKey`, including boolean `false`) and arbitration question defects; `--output-root` added to repair & audit scripts for isolated pilots.
- DS post-analysis v2.3 fixes discovered by the pilot (`src/workflow/services/ds-error-analysis.js`): `combineVerdict` now recomputes the DS answer status from arbitration `correct_answer` vs parsed DS answer (no longer trusts a wrong `ds_answer_status`), treats arbitration key change as a key defect (`key_or_question_defect`, `answer_key_correct=false`, `corrected_key`), records arbitration self-inconsistency and key-vs-evaluated-key as `audit_conflicts`/needs-review, and **recomputes cached verdicts** from cached audits. Cache reuse now retries rows with audit errors/`audit_incomplete` instead of treating them as done.

### Pilot scope & generation

- Isolated copy `/Users/xsc/d/try/book-lean-pilot` (492 MB) — main v5 dataset untouched.
- Ch15 (6 sections, 34 blocks) regenerated with `--target-prefixes=15. --lean-refs=1`: **305 items** (61 base QA, 61 counterexample, 61 TF, 61 SC, 61 MC; 183 objective), 0 missing after rerun. Block `15.2#4` failed the generator's assumption validator twice (`deformation radius / amplitude must use sqrt(g'H)`), then succeeded on retry; failure raw now saved as `*.failed.json`.
- Quality audit: 8 invalid = 3 `audit_error` (call failures; re-audited, not rewritten) + 5 real defects in 15.2/15.3/15.4/15.7 (exact d=R / f→0 limit beyond block scope; option D transient-energy claim; far-field sub-inertial claim allowed by ω>f stem; undefined I/I_c/d; ungrounded B/C rewrites) → repaired via pipeline; **305/305 valid**.
- Flow root: first Lean reference was section-wide and could import later-block results into earlier blocks. Fixed: `generationReference` now puts only equation-number/formula matches from THIS block's text/small chain into `verified_equations`; other section equations are `section_context_equations` with explicit "do not import" rule (e.g. 15.2 blocks: 0–5 in-block vs 6–11 context).

### Lean gate iterations

- Initial full run: 259 pass, 24 gaps, 20 needs-formalization, **2 fail**, 0 error.
  - `c106::qb8::base2` fail was a gate flow bug: "Section 15.2" parsed as an equation citation → fixed extractor (section prefixes ignored); pass after re-run.
  - `c108::qb8::base1::mc`: keyed superbee test-case claim unsupported by Lean → repaired via new `--source=lean-gate` to a convex-combination pointwise bound from (15.77); pass.
- Annotation cleanup: sub-steps of verified equations (15.80–15.84, step ids 080–083) mistakenly listed as unverified → normalized; `unverified_math` reclassified as coverage gap, not failure; qualitative items with no formula dependency can pass as non-math (5 such items); no material defect → fail except contradiction/missing material precondition/overclaim/key error.
- Final Lean gate: **276 pass · 25 pass_with_gaps · 4 needs_lean_formalization · 0 fail · 0 error**; `gateOk=true`, `coverageComplete=false`. 29 coverage-gap items (25 pass_with_gaps + 4 needs_formalization) rely on unverified **15.20/21/24/25/31–33/49/51** — backlog for textbook-lean formalization or block-scoped regeneration. Minor non-blocking annotations: 5 missing_premise, 2 overclaim_derivation, 1 unsupported_claim.

### Eval + DS iteration (pilot `section-ch15-lean-qa-v1`, 183 objective × 2 models)

| run | state | DS correct | DS wrong | DS errors | DS question faults | notes |
|---|---|---:|---:|---:|---:|---|
| 1 | after quality repairs | 142 | 41 | 0 | 1 | `c106::qb4::base2::mc` repaired |
| 2 | after repair | 140 | 40 | 3 | 2 | 429s; combine bug found (`c104::qb4`), DS→wrong key fix (`c106::qb7`) later reversed by Lean |
| 3 | after DS/Lean/quality loop | 139 | 42 | 2 | 2 (+4 unclassified) | 429s → cache retry; 3 question faults: `c106::qb2::base1::mc`, `c107::qb2::base1::sc`, `c108::qb4::base2::tf` |
| **4 final** | after final repairs | **146/183 = 79.8%** | **37** | **0** | **0** | Qwen4 119/183 = **65.0%** (64 wrong); all 37 DS wrong = model; 13 conflicts + 13 needs-review; auditIncomplete 0; stale 0; 37/37 wrong Reason |

Key DS cross-check finding: for `c106::qb7::base2::tf`, DS arbitration claimed the keyed supercritical formulas were wrong using unverified `d=R ln(I/√(g'H))`, `v(d)=I−√(g'H)`; a DS-driven repair produced an item that then **failed the Lean gate** (contradicted kernel-verified 15.44–15.46/15.48). Repaired back per Lean gate; final DS classifies DS's false answer as model error. Also `c104::qb4::base2::mc` was not a question defect (arbitration said key A,B,C correct but DS answered A,C; the arbiter's "DS correct" label was internally inconsistent) and `c107::qb2::base1::sc` did not need key D (D says derivative equals arbitrary nonzero constant; A/15.53 stays correct). These show the Lean gate and quality audit must cross-check DS-driven repairs.

### Deliverables

- Reports: `docs/lean-verification.md` (module + pilot), `docs/lean-verification-ch15.md` (all 305 gate outcomes), `docs/lean-pilot-ch15-ds-error-analysis.md` (37 wrong + 13 flagged conflicts), `docs/lean-pilot-ch15-quality-audit.md`.
- Code: `scripts/export-textbook-lean.js`, `src/workflow/services/lean-knowledge.js`, `scripts/lean-verify-block-questions.js`, `config/prompts/lean-math-audit.md`, generator `--lean-refs`, repair `--source=lean-gate`, DS v2.3 combine fixes, `tests/workflow/lean-knowledge.test.js` + ch15 fixture.
- **Web view (first version, superseded next day):** standalone **Analytics → Lean Verify** at `http://127.0.0.1:3000/#/lean` (page removed in §63; API `GET /api/lean/dashboard` and `lean-report.js` kept for Local Preview shortcut discovery).
- `npm test` / `npm run test:browser` results recorded in commit message; snapshot at `data/lean/gfd-textbook-lean-snapshot.json` (regenerable).

## 63. Lean review embedded in Local Stage Preview (2026-12-30 12:20–13:05 CET)

Per user request: remove the standalone Lean page/section; embed Lean review in **Local Stage Preview**; first add Lean verification of each block's **本小节小逻辑链** math components; show **reviewable natural language only** (no Lean source); add an expand/collapse button at the **bottom-right of every question card** showing the Lean-verified natural language.

### Natural-language Lean layer

- `scripts/lean-natural-review.js` + prompts `lean-equation-nl.md`, `lean-small-chain-audit.md` (registered in prompt registry):
  - `equation-nl.json`: 6 section calls → **80** kernel-verified ch15 equations converted to Chinese natural-language cards (`statement_nl`, `preconditions_nl`, `scope_nl`); cached in `nl-cache/eq-<section>.json`.
  - `lean-natural-language.jsonl`: **305** per-question reviews composed deterministically from the gate record + equation cards: headline, status-matched Chinese narrative, verified points (equation/statement/precondition/scope), unverified list, audit note. Statuses: 276 pass, 25 pass_with_gaps, 4 needs_lean_formalization. No Lean source code or theorem names.
  - `small-chain-verification.jsonl`: **34** block small-chain audits with status, self-contained Chinese `natural_language`, per-step reviews, used verified/unverified equations, missing preconditions, defects. Result: **2 verified · 32 partial · 0 fail · 0 error** (partial mostly missing nonzero-denominator/precondition statements in the chain, overstrong derivation wording, or reliance on unverified equations such as 15.20/21/24/25/31–33/49/51); defects aggregated: missing_premise 36, overclaim_derivation 33, unverified_math 19, unsupported_claim 14, wrong_expression 2, other 1. These are review findings shown in the UI; none is a `fail` contradiction.
- `src/workflow/services/lean-natural.js`: content hashes (`questionHash`: kind + text + options + key + rationale; `smallChainHash`: chain title/problem/steps/result/conditions) and the Chinese question-review composer. Joins are by hash, never questionId alone (main v5 and pilot share 245 ids with different text; a hash join prevents pilot reviews leaking to main text).
- `src/workflow/services/chunk-preview.js`: `readLeanReviewArtifacts(book)` loads `lean-natural-language.jsonl` / `small-chain-verification.jsonl` from `<bookDir>/earth corpus graphy/lean-gate/*`; `sectionLogicQuestionsPreviewHtml({..., lean})` renders:
  - after **本小节小逻辑链**: `.sec-lean-panel` with status badge, natural-language review, per-step reviews, missing preconditions, unverified equations, collapsible audit notes;
  - on every question card: bottom-right **展开 Lean 验证** (`data-lean-toggle`, `aria-expanded`, `aria-controls`) → expands `.sec-q-lean-body` with natural-language headline/narrative/verified points/unverified list/audit note; label changes to **收起 Lean 验证**; 0 pre-rendered visible panels (all `hidden` until click);
  - all natural-language artifacts and HTML checked to contain no Lean code (`theorem …`, `:=`, declaration names): `theorem? false`, `:= false`, `thermal_wind_15_3 false` for c104 HTML.
- **Standalone page removed:** nav item, `#/lean` route and `pageLean` function removed from `app.js`; standalone `.lean-*` CSS removed; `docs/lean-verify-page.png` replaced by `docs/lean-local-preview.png`. `/api/lean/dashboard` + `lean-report.js` remain only to discover the published `pilotRoot` for the Local Preview shortcut.
- **Local Stage Preview shortcut:** when the main root has published `pilot-context.json` (`pilotRoot=/Users/xsc/d/try/book-lean-pilot`), the page shows **切换到 Lean 试点数据**, which switches Output Root to the pilot and lands on `c104` (§15.2, 5 blocks / 50 questions). `config/web.json` now allows `../../try/book-lean-pilot` in `allowedRoots` so the preview/API can read it. The main v5 dataset still is not modified; users can also enter the pilot root manually and choose any ch15 chunk (`c103`–`c108`).

### Verification

- Unit tests: new `tests/workflow/lean-local-preview.test.js` (hash identity/isolation; pass/gap/needs natural-language composer; Local Preview HTML includes small-chain panel, per-question toggle, natural language, no `theorem`/`:=`, toggle JS wired). All tests pass (see commit); browser tests pass.
- Browser (Playwright, `http://127.0.0.1:3000`): from `#/workflow/local-preview` main root, shortcut visible; click → iframe c104: **5 small-chain Lean panels**, **50 question toggles**, 0 visible Lean bodies before opening; expand first block → small panel visible; click first toggle → `aria-expanded=true`, label `收起 Lean 验证`, 1 visible natural-language body; click again → collapsed; **0 page errors**; nav has no `#/lean` link. Screenshot `docs/lean-local-preview.png`.
- All 305 NL records match by `questionHash`; all 34 small-chain records match by `smallChainHash` (exact coverage).
- Natural-language artifacts live in the pilot root; web shortcut uses the main-root published context. Re-running `node scripts/lean-natural-review.js --mode=all` refreshes equation cards/question NL/small-chain audits.

## 64. Second-round review of the ch15 Lean pilot DS report (2026-12-30 12:40–14:10 CET)

The user reviewed `docs/lean-pilot-ch15-ds-error-analysis.md` (37 DS wrong / 13 conflicts at that point) and challenged both specific question defects and the DS-capability conclusions. Each claim was verified against the source block, the Lean records and independent derivation; genuine defects were fixed and the full loop (quality audit → Lean gate → eval → DS post-analysis) re-run until consistent.

### Verified user claims (question defects) — all confirmed and fixed

Patched deterministically by `scripts/apply-ch15-review-fixes.js` (kept for provenance; re-runnable):

1. **#34 `c108::qb6::sc` (15.7 TVD limiter)** — confirmed ambiguous: with stem "which pair is sufficient", both A (fixed-C bounds 15.83) and B (uniform bounds 15.84) are sufficient; even the "Courant-independent" wording leaves C (Φ≤1, Φ/r≤1) sufficient. Stem now asks for the **sharpest (least restrictive) Courant-number-independent** uniform conditions → B unique.
2. **#15/#16 `c106::qb4::base1::mc/tf` (15.4 periodic upwelling)** — confirmed: stem allowed ω>f, where R_ω=√(g'H/(f²−ω²)) is imaginary and exp(−x/R_ω) oscillates instead of decaying (Lean 15.37 requires f²−ω²>0). Added **0<ω<f (subinertial)** to both items; keys unchanged (A,C,D / true).
3. **#1/#2 (+SC variant) `c104::qb3::base2::mc/tf/sc` (15.2 geostrophic adjustment)** — confirmed: hu=0 with h=0 at the front implies u=0 only **where h>0**, not at the dry point; "u=0 everywhere" was overstrong. Reworded to "throughout the region occupied by the upper layer (wherever h>0)"; public stem/statement now also includes the u-momentum equation needed for option C. Keys unchanged.
4. **#5 `c104::qb4::base2::mc` (15.2 spill distance)** — confirmed: D ("d becomes infinite as f→0") is true as the one-sided limit lim_{f→0+}√(g'H)/f=+∞, consistent with the source's unlimited no-rotation spreading. The first fix (key A,B,C,D) was itself rejected by the 2–3-true-options policy; final fix keeps key **A,C,D** and rewrites B from the source's ambiguous "transcendental equation" wording to the unambiguous false claim "no closed-form solution" (the exponentials cancel and d=R is explicit). Both D-true and B-false now check out under arbitration.
5. **#24 `c107::qb3::base1::tf` (15.6 grid relocation weights)** — confirmed: βF/L keeps w nonzero in flat regions only if βF≠0; stem said only L≠0. Added **β>0, F>0, L>0**.
- The strengthened Lean gate then flagged the **same defects in sibling items** of blocks 15.2/15.4/15.6 (8 more items: e.g. `c106::qb4::base1::sc`, `c106::qb4::base2::tf`, `c107::qb3::base1::sc/mc`, `c107::qb3::base2::tf` overclaim, `c104::qb3::base1::tf` PV-conservation overclaim); all fixed in the same patch round.

### Verified user claims (DS capability vs mapping) — mostly confirmed, two false positives found

- Genuine **capability errors** confirmed: `c105::qb1::tf` (energy-partition factor), `c105::qb3::base1::mc` + `c104::qb3::base2::mc` (sign/conclusion errors, mapping consistent), `c106::qb7::base2::tf`, `c107::qb5::base1::tf`, `c106::qb9::base2::mc`, `c108::qb5::base2::mc`, `c108::qb7::base1::sc`, `c106::qb8::base1::mc/tf`.
- **False-positive mapping conflicts** confirmed and fixed at the prompt level: the old answer-audit prompt let the auditor project the *correct* answer into the model's reasoning. Round-2 rules in `config/prompts/ds-answer-audit.md`: `reasoning_conclusion` is the model's own final conclusion; wrong sign/fact + consistent parsed answer ⇒ `reasoning_consistent=true` (math error, not mapping); never replace the model's conclusion with the auditor's. This removed the bogus mapping flags for `c105::qb1::tf`, `c107::qb5::base1::tf` etc. — only 3 genuine mapping mismatches remain (c106::qb5::tf, c108::qb4::base2::tf, c108::qb7::base1::sc, now reported with subtype `model_reasoning_answer_mismatch`).
- `config/prompts/lean-math-audit.md` gained a round-2 trap checklist (sufficient-vs-sharpest quantifiers, square-root domains/ω>f, hu=0 division, one-sided f→0+ limits, βF≠0 nonzero additive terms, public equations for option claims) with materiality upgraded from minor notes to fail.
- `config/prompts/ds-question-audit.md` / `ds-question-critic.md` / `ds-arbitration.md` gained the same decisive round-2 rules so first-pass audits now catch these traps before the gate does.
- `src/workflow/services/ds-error-analysis.js`: new `model_reasoning_answer_mismatch` subtype + report now prints `model_errors` and the recorded `reasoning_conclusion` for easier capability-vs-mapping triage.

### Re-run results (pilot `section-ch15-lean-qa-v1`, 183 objective × 2 models)

- Quality audit: **305/305 valid** (was 305/305 but with the traps undetected; the strengthened prompt now guards them).
- Lean gate `ch15-lean-gate-v1`: **277 pass · 24 pass_with_gaps · 4 needs_lean_formalization · 0 fail · 0 error**, `gateOk=true` (was 276/25/4); all 8 repaired sibling items now pass; gap causes unchanged (15.20/21/24/25/31/32/33/49/51).
- Eval: DS **145/183 = 79.2%** (38 wrong, 0 errors), Qwen4 **123/183 = 67.2%** (60 wrong, 0 errors). Note: the eval **re-samples model answers every run** (temperature > 0), so DS accuracy fluctuates ~±3pp between runs on unchanged items (observed 139-146 across this round); run-to-run comparison is indicative only. A pipeline-integrity slip found during closeout: the `sharpest (least restrictive)` stem wording for `c108::qb6::sc` had been lost to a later script edit (docs claimed it, data held the intermediate wording); it was restored from the kept fix script and quality audit / Lean gate / NL / eval / DS analysis re-run - all numbers in this section are from that fully consistent final pass.
- DS post-analysis v2.3: **38/38 analyzed -> 38 model / 0 question / 0 both / 0 unclassified**, 0 stale, 0 audit-incomplete, `wrongReasonMissing=0`; 11 recorded cross-stage conflicts (all informational, arbitration-resolved); this run recorded no reasoning-mapping mismatches (run-to-run variance; the strict mapping rules in `ds-answer-audit.md` govern the classification either way).
- Question NL regenerated (305 records, hash-matched); small chains unchanged (34).

### Deliverables

- `scripts/apply-ch15-review-fixes.js` (deterministic, re-runnable review patch), updated prompts (`ds-answer-audit`, `ds-question-audit`, `ds-question-critic`, `ds-arbitration`, `lean-math-audit`), `src/workflow/services/ds-error-analysis.js` subtype/report additions.
- Reports: `docs/lean-pilot-ch15-ds-error-analysis.md` (regenerated), `docs/lean-pilot-ch15-quality-audit.md`, `docs/lean-verification-ch15.md`, `docs/lean-pilot-ch15-summary.json` (updated; main docs `chapter14-15-ds-error-analysis.md` / `chapter15-16-question-quality-audit.md` untouched).


## 65. Lean pilot ch15 merged into the main dataset (2026-12-30 14:55–15:35 CET)

Per user request, the Lean pilot's repaired chapter-15 content replaced the corresponding generated content in the main output root (`/Users/xsc/d/try/book`); the pilot root remains as provenance/backup. Pre-merge backups: `Introduction to Geophysical Fluid Dynamics/backup-pre-lean-merge-20261230/` (step04/07/08 files + full v5 eval copy).

### Replaced in the main root

- `step 04-knowledge-questions/section-chunks-review-v1/`: **section-questions.jsonl** ch15 rows (305: 245 kept ids with repaired text/keys/leanGate annotations + 60 regenerated ids), the six per-section caches (`section-questions/c103–c108.json`), `chapter14-15-block-qa-summary.json`, and the `qa-lean-<snapshot>` generation cache. section-logic/block-logic rows were already identical.
- `step 07-answer` / `step 08-thinking`: ch15 rows (61 each) replaced with the pilot versions.
- `earth corpus graphy/lean-gate/ch15-lean-gate-v1/`: full gate + natural-language artifacts copied from the pilot (lean-verification, equation-nl.json, lean-natural-language.jsonl, small-chain-verification.jsonl) so the **main root** Local Stage Preview now shows the Lean panels and per-question toggles for c103–c108 without switching output roots (26/51/26/86/61/60 toggles verified).

### Eval consistency (no old/new mixing)

- The main v5 eval `section-ch13-16-block-qa-final-v5` contained 366 rows for the **old** ch15 items. Replaced via a supplement run on the repaired content (`section-ch15-lean-main-v1`, DS+Qwen4, 4 rate-limit rows re-run to 0 errors) spliced into `results.jsonl`; summary recomputed. Merged v5: DS **505/651 = 77.6%** (146 wrong, 0 errors), Qwen4 **422/651 = 64.8%** (229 wrong, 0 errors), `wrongReasonMissing=0`.
- DS post-analysis re-run over the merged eval (cache reused for ch13/14/16): **145 model / 1 question / 0 both / 0 unclassified**. The one question fault is **pre-existing ch16** (`c113::qb6::base1::tf`, §16.5): the **source block itself** states the baroclinic lower bound is approached at `k_x²+k_y²→∞`, which contradicts the dispersion relation (bound approached at k²→0; the source's parenthetical is wrong). Flagged for a source-aware repair; not silently altered during this merge.
- Quality audit re-run for ch15 on the main eval (305/305 valid) and merged with the carried-over ch13/14/16 audit rows (1085 rows, 0 invalid); `docs/chapter15-16-question-quality-audit.md` regenerated.
- `docs/chapter14-15-ds-error-analysis.md` regenerated from the merged eval (145 model / 1 question / 30 needs-manual-review).
- All 156 main-root chunk previews regenerated; dashboard unchanged (277/24/4).


## 66. Textbook-error pipeline: source errors detected → items corrected first (2026-12-30 16:20–16:45 CET)

Per user request: **objective correctness of generated items takes priority over matching the textbook.** When the pipeline determines the SOURCE TEXT itself is wrong, the affected items are repaired against the corrected fact, the source span is registered (never mutated), and the error is surfaced for review.

### New components

- **Registry** `<bookDir>/earth corpus graphy/textbook-errors.jsonl` (`src/workflow/services/textbook-errors.js`): each entry = errorId, chunkId/sectionKey/blockIndex, status (`open / repair_applied / acknowledged / dismissed`), wrongQuote (exact source span, whitespace/plural-tolerant `locateSpan`), correctedQuote, explanation/evidence, affectedItemIds, generation `guidance`.
- **CLI** `scripts/textbook-errors.js`: `--detect` (scans DS post-analysis question-fault rows whose arbitration corrected key differs from the evaluated key → suspected source-error entries), `--repair` (patches affected items — statement/question/focus/rationale/referenceAnswer/answer/options + `assessmentMeta` snapshot + per-section cache — away from the wrong span, records `sourceErrorFix` on each item), `--report` (regenerates `docs/textbook-errors.md`).
- **Generation guard**: `block-logic` and `block-qa-set` payloads now carry `known_source_errors` (wrongQuote + correctedQuote + guidance); prompts state that the corrected fact overrides the printed source and the qa cache key is suffixed with an errors hash so stale caches cannot mask it.
- **Audit guard**: quality-audit payloads carry `block.known_source_errors`; `ds-question-audit` / `ds-question-critic` / `open-question-audit` must treat the corrected fact as ground truth (new error class `reproduces_known_source_error` fires when an item still copies the wrong span).
- **Web UI**: new **Workflow → Textbook Errors** page (`#/workflow/textbook-errors`, `docs/textbook-errors-page.png`) + `GET /api/textbook-errors` / `POST /api/textbook-errors/status`: lists every registry entry with the chunk/section/block, the source segment rendered with the wrong span **highlighted in red** (and the corrected fact in green), explanation, and affected items with their repair state; status can be acknowledged/reopened in place.

### First case resolved: §16.5 planetary waves (c113, main dataset)

- DS arbitration on the merged v5 eval flagged `c113::qb6::base1::tf`: the source sentence after (16.49) claims the baroclinic lower bound −β₀R_n² is approached at k_x²+k_y²→∞, but c_n=−β₀/(k²+(nπf₀/NH)²) increases monotonically in k² — the bound is approached at **k²→0**; the printed parenthetical points at the short-wave limit where c_n→0.
- Registry entry `texerr-e0010109` (repair_applied) with the exact source span; **3 affected items repaired** (base QA reference answer, TF statement+rationale, MC option C + rationale — all `k²→∞ → k²→0`; keys unchanged: TF true, MC {A,C}).
- Re-audit of section 16.5: all items valid; re-evaluation of the two objective items (4 model rows, all correct) spliced into the v5 eval; DS post-analysis re-run: **145 model / 0 question / 0 both / 0 unclassified**, 0 audit-incomplete.
- Full quality audit re-merged: **1085 rows, 0 invalid**; `docs/chapter15-16-question-quality-audit.md` and `docs/textbook-errors.md` regenerated.


## 67. Workflow Graph: compact steps-only view + restored zoom controls (2026-12-30 17:15–17:35 CET)

Per user request: a steps-complete but minimal graphy view, plus the zoom controls that were missing when browsing the graphy pages.

- **Compact view** (`scripts/render-compact-graphy.js` → `graphy/output/workflow-compact.html`, new **default tab "Compact · Steps Only"** in the graph selector): rounded rectangles only (each &le;3 words: 框架构建 / 逻辑链提取 / 内切分块 / 题目生成 / Lean 门禁 / 质量审计 / 闭卷评测 / 错误归因 / 原文错误 / 题目修复), three arrow types (solid = 主流程, dashed = 修复循环, dotted = 原文错误修正) with a legend in the bottom-left corner, the whole diagram confined to a square canvas. Screenshot: `docs/graphy-compact.png`.
- **Zoom controls restored**: every graphy diagram now ships with a +/−/reset toolbar, wheel-zoom at the cursor and drag-pan (shared script exported as `ZOOM_SCRIPT`; applied to the compact canvas and the block-QA diagram card; verified via Playwright: transform applies, reset clears, no page errors). The selector page stays English-only; the compact page is authored in Chinese directly.
- Tests updated for the new default tab (`tests/browser/ui.test.js`); `npm test` 101/101, `test:browser` 2/2; `render-block-qa-graphy.js --check` consistent.

## 68. Compact graphy: detailed English nodes (2026-12-30 18:20–18:35 CET)

Per follow-up request: the default compact graphy view now shows **more detailed nodes, all English**.

- `scripts/render-compact-graphy.js` rewritten: **14 rounded step nodes** in two columns (7 per side), each with a step number, a title and a one-line detail, e.g. `Input Manifest — books · runs · config`, `Section Chunks — section keys + inner blocks`, `Question Set — QA · TF · SC · MC`, `Lean Gate — kernel + trap checks`, `Wrong-Answer Analysis — reasoning + arbitration`, `Textbook Errors — source span registry`, `Item Repair — corrected fact first`, `Generation Guard — known_source_errors`.
- Arrows: solid = main flow (Manifest→Chunks→Chain→Block Logic→Question Set→Quality Audit→Lean Gate→Closed-Book Eval→Analysis→Attribution), dotted = source-error branch (Attribution→Textbook Errors→Item Repair, Textbook Errors→Generation Guard→Question Set), dashed = repair / re-audit loop (Item Repair→Re-Audit & Eval→Quality Audit). Legend bottom-left.
- Whole page is **English-only**; `workflow-compact.html`, `workflow.html` and `workflow-block-qa.html` all contain 0 CJK characters. Selector label is now `Compact · Detailed Steps`; header/subtitle mention 14 detailed nodes.
- Zoom/pan unchanged (toolbar + wheel + drag); screenshots refreshed (`docs/graphy-compact.png`, `docs/graphy-compact-zoom.png`, `docs/graphy-compact-tab.png`). Browser test updated to assert the English compact view and no CJK; `npm test` 101/101, `test:browser` 2/2; `render-block-qa-graphy.js --check` consistent.

## 69. Compact graphy: 16 near-square detailed nodes (2026-12-30 18:20–18:40 CET)

Per follow-up request: each node is now a near-square rounded box, all detail nodes are shown, and the layout was refined for a cleaner look.

- `scripts/render-compact-graphy.js` rewritten again: **16 nodes in a 4×4 square grid** (186×186 px boxes, corner radius 26, soft shadow, left color accent, numbered badge 01–16, title + one-line detail): Input Manifest, Section Chunks, Section Chain, Block Logic, Question Set, Quality Audit, Lean Gate, Closed-Book Eval, Wrong-Answer Analysis, Fault Attribution, Textbook Errors, Item Repair, Model-Error Report, Final Reports, Generation Guard, Re-Audit & Eval.
- Flow: main snake (row 0 L→R, row 1 R→L, row 2 L→R) with row transfers; solid model-error branch (Fault Attribution → Model-Error Report → Final Reports); dotted source-error branch (Fault Attribution → Textbook Errors → Item Repair; Textbook Errors → Generation Guard → Question Set; Textbook Errors → Final Reports); dashed repair / re-audit loop (Item Repair → Re-Audit & Eval → Question Set, right margin).
- Legend moved to a horizontal strip along the bottom; zoom toolbar and top-left hint; equal margins (89 px) around the 4×4 grid; all English.
- New regression test `tests/workflow/graphy-compact.test.js` (3 tests: 16 square nodes + all titles + step numbers + English-only; arrows/legend/zoom; committed output == generator). Full suite: **104/104**; browser **2/2**; screenshots refreshed (`docs/graphy-compact.png`, `docs/graphy-compact-zoom.png`, `docs/graphy-compact-tab.png`).

## 70. Compact graphy: name-only tight boxes + explanation table below (2026-12-30 18:40–18:55 CET)

Per follow-up request: remove the excessive padding and small annotations inside nodes; keep only the node name in each near-square box; move the explanations into a table below the image.

- `scripts/render-compact-graphy.js` rewritten: 16 content-fitted rounded boxes (widths 86–142 px, heights 86 or 117 px; 26 px bold name, 14 px horizontal / 12 px vertical padding; 3-line hyphenated names where needed), each containing **only the node name** (no step numbers, no detail lines, no legend text inside the SVG). 4×4 grid on the square canvas; arrows unchanged in meaning (solid main flow, dashed repair/re-audit loop, dotted source-error correction).
- **Outside the image, directly below it**: an arrow key (three CSS line samples + labels) and a 16-row explanation table (`#`, `Node`, `What it does`, `Connects to`), rendered as normal HTML outside the SVG.
- Page remains English-only; zoom toolbar/wheel/drag still applies to the image. Tests rewritten (`tests/workflow/graphy-compact.test.js`: 16 compact boxes, one 26px text element per node, no detail/legend strings inside SVG, table + arrow key after `</svg>`, 16 explanation rows, English-only, output==generator). `npm test` 104/104, `test:browser` 2/2, render `--check` consistent. Screenshots refreshed (`docs/graphy-compact.png` full page with table, `docs/graphy-compact-zoom.png`, `docs/graphy-compact-tab.png`).

## 71. Compact graphy: all quality/format check nodes included (2026-12-30 18:55–19:15 CET)

Per follow-up request: the graph now explicitly shows every quality check and format check node.

- Layout expands to **20 nodes in a 5×4 grid** (same content-fitted name-only rounded boxes, same arrows/table):
  - row 0: Input Manifest → Section Chunks → Section Chain → **Chain Audit** → Block Logic
  - row 1: **Format Check** → Question Set → **Quality Audit** → **Lean Gate** → Closed-Book Eval
  - row 2: Wrong-Answer Analysis → **Answer Audit** → **Arbitration** → Fault Attribution → Model-Error Report
  - row 3: Textbook Errors → Item Repair → Re-Audit & Eval → Generation Guard → Final Reports
- Check nodes (amber, plus Lean Gate indigo): **Chain Audit** (source-grounded section-chain audit; 4), **Format Check** (deterministic schema / hint / source-scaffolding / evidence-quote validators; 6), **Quality Audit** (source-grounded audit + adversarial critic; 8), **Lean Gate** (Lean-kernel math + trap checklist; 9), **Answer Audit** (independent solve + exact parsed-answer comparison; 12), **Arbitration** (tie-break disputed items; 13), plus **Re-Audit & Eval** (re-run quality/Lean/eval after repair; 18). The table below the image describes each check and its outgoing links.
- Arrows updated: Chain Audit inserted before Block Logic; Format Check between Block Logic and Question Set; Answer Audit/Arbitration between Wrong-Answer Analysis and Fault Attribution; dotted source-error branch now runs Fault Attribution → Textbook Errors (row gap) → Item Repair / Generation Guard; dashed repair loop runs Item Repair → Re-Audit & Eval → Question Set and Re-Audit & Eval → Final Reports; model-error branch runs Fault Attribution → Model-Error Report → Final Reports.
- Tests updated to 20 boxes / 20 table rows / 6 explicit check nodes; `npm test` 104/104, `test:browser` 2/2, render `--check` consistent. Screenshots refreshed.

## 72. Model Eval showed only 2 questions — temp eval scope + stale questionIds fixed (2026-12-30 20:00–20:20 CET)

Root cause (two combined issues):
1. **Temporary repair evals hijacked the dashboard scope.** `section-ch13-16-c113-fix` (2 questions), `section-ch15-lean-main-fix4` (4 questions) and `section-ch15-lean-main-v1` (183 questions) were created by `evaluate-block-round.js` **without `--supplement=1`**, so their `config.evaluationScope` was `current-question-set`. The dashboard picks the newest `current-question-set` run as its scope; the newest was the 2-question c113 fix, so Model Eval exposed only those 2 questions. Those runs were only ever meant as supplements spliced into v5.
2. **v5 config still had 36 stale ch15 questionIds.** After the Lean pilot merge replaced 60 ch15 question ids, `section-ch13-16-block-qa-final-v5/config.json` kept the old 651-id list; 36 of those ids no longer existed in results, and 36 new ids were absent from the config. Even after scope demotion, the dashboard union would have shown 615 of 651 questions.

Fixes:
- Demoted the three partial runs to `evaluationScope: "supplement"` (with `previousScope`, `demotedAt`, note); v5 remains the only full current-question-set run.
- Set v5 `config.questionIds` / `questionCount` to the actual unique ids in `results.jsonl` (651); cleared stale historical `failures.jsonl`/summary failures (0 errors now).
- `scripts/evaluate-block-round.js`: `--question-ids` / `--limit` / `--kinds` selections now automatically set `evaluationScope: "supplement"` even if `--supplement` is omitted.
- `src/workflow/services/evaluation.js`: guard — a tiny same-version, newer `current-question-set` run (<50% of the largest scoped run) cannot replace the full scoped question set; added regression assertions in `tests/workflow/evaluation.test.js`.
- Verified Model Eval page: **651 questions · 1,302 evaluated cells · 651/651 evaluated · DS 506 correct / 145 wrong · Qwen4 423 correct / 228 wrong**, scope `section-ch13-16-block-qa-final-v5`. Screenshot: `docs/model-eval-651.png`. `npm test` 104/104.

## 73. Chapter 15 base/trap Answer + Thinking — c103 experiment (2026-12-30 20:10–20:50 CET)

Request: generate Answer + Thinking for chapter 15's generated **base questions and traps**, starting with the first chunk (c103).

Scope: c103 = §15.1 Thermal wind (3 inner blocks) → **5 base QA + 5 trap QA = 10 items**. The 5 traps already had block-round reference answer/thinking rows; the base QA had only reference answer keys (`answerStatus: reference-answer`, `thinkingStatus: not-generated`), so this round adds base Answer + Thinking and refreshes trap Answer + Thinking through one uniform stage.

Implementation:
- New prompts: `config/prompts/ch15-qa-answer-thinking.md` (standalone answer + 4–8 numbered-step thinking per item; trap answers must reject the false premise and give the corrected fact) and `config/prompts/ch15-qa-artifact-review.md` (independent strict physics referee; checks signs, derivation, trap consistency with related base QA, grounding, leakage).
- New `scripts/generate-ch15-qa-artifacts.js`: reads section questions, block logic, inner source segments, Lean/known source errors; selects base QA (`qa`) + trap QA (`counterexample`) for the requested chunks; calls `deepseek-v4.1-flash`; caches per-item prompt-hash; writes both `step 07-answer` and `step 08-thinking` rows (12 fields mirroring existing trap rows), updates question `answer`/`thinking`/`answerStatus`/`thinkingStatus` + `qaArtifact`, syncs the per-chunk section-questions cache; emits a review report.
- Deterministic validation: answer/thinking length, balanced `$` delimiters, no raw LaTeX outside math, ≥3 numbered steps, no source-leakage/meta phrases, trap answer opens by rejecting the claim, and **thermal-wind sign consistency** (with the standard $f$-plane convention, $\partial u/\partial z=+g/(
ho_0 f)\partial
ho/\partial y$ and $\partial v/\partial z=-g/(
ho_0 f)\partial
ho/\partial x$ must have opposite signs). Reviewer failure triggers regeneration with the referee's issues.
- UI: `src/workflow/services/chunk-preview.js` now shows a per-question **展开 Answer 与 Thinking** toggle for generated QA/trap artifacts (Answer + Thinking blocks; model tag; note updated); trap reference counts now count only counterexample rows (not the newly added base QA rows). `writeChunkPreviews` re-run for c103; preview screenshot `docs/graphy-c103-preview-answer.png`.

Result (10/10 accepted):
- **5 base QA**: qb1::base, qb2::base1, qb2::base2, qb3::base1, qb3::base2 → answer 898–1,122 chars, thinking 1,357–1,909 chars.
- **5 trap QA**: qb1::trap, qb2::base1::trap, qb2::base2::trap, qb3::base1::trap, qb3::base2::trap → answer 597–930 chars, thinking 1,165–1,588 chars.
- **Caught + fixed during QC:** the first draft of `c103::qb2::base1::trap` wrote both thermal-wind component equations with reversed signs (inconsistent with its base QA); the deterministic sign check rejected it and regeneration produced the correct $\partial u/\partial z=+g/(
ho_0 f)\partial
ho/\partial y$, $\partial v/\partial z=-g/(
ho_0 f)\partial
ho/\partial x$. All 10 then passed the independent referee.
- Files: `step 07-answer/section-chunks-review-v1/answers.jsonl` (217 → **222** rows; c103 has 10), `step 08-thinking/.../thinking.jsonl` (217 → **222**; c103 has 10); other chunks untouched; c103 questions show `answerStatus=generated`, `thinkingStatus=generated`. Report: `docs/ch15-c103-qa-answers-thinking.md` (all 10 full answers + thinking, summary table, review status).
- Tests: `npm test` 104/104, `npm run test:browser` 2/2.

## 74. 15/16 新生产线确认 + DS & Qwen4 双错题的 base/trap Answer+Thinking 定向生成 (2026-12-30 20:30–20:55 CET)

用户纠正：不要为所有 question 生成 thinking/answer；先确认 15、16 章是否都是新生产线，再对所有 DS 与 Qwen4 都做错的题，为其对应的 base question 与 trap question 生成 answer/thinking，并额外汇总到 md/jsonl（含 question、thinking、answer）。

**中止/回退**：此前按 c106 示例启动的全 chunk 批量生成在 c106/c104/c105 写完、c107 生成中被中止；这三个 chunk 的 answers/thinking/questions/caches 已从 pilot 副本（逐字段确认只差 artifact 字段）恢复，c107/c108 未写入；三个批量报告已删除。仅保留 c103 实验产物。

**1) 新生产线确认（脚本 `scripts/select-both-wrong-ch15-16.js` 内自动断言）**
- Ch.15：305/305 questions，305 unique ids，全部 `generationType=chapter14-15-block-qa-round`，`questionSetVersion=block-qa-v2`，305/305 有 `blockIndex`、305/305 有 `baseQuestionId`；其中 v5 评测 objective 183 道（61 TF / 61 SC / 61 MC）也全部来自新线。
- Ch.16：240/240 questions，全部同名 generationType/version，240/240 有 block/base；v5 objective 144 道（48×3）全部来自新线。
- 结论：**15、16 章全部问题均为新（block-based QA）生产线问题**；无旧轮残留/重复 id（`nonNewLineRows=0`，`rowsMissingBlockOrBase=0`，unique = total）。
- 明细写入 `docs/ch15-16-both-wrong-selection.json` → `provenance`；同时打印在汇总 md 第一节。

**2) DS & Qwen4 双错 → base/trap 映射**
- 来源：`section-ch13-16-block-qa-final-v5/results.jsonl`（651 题 × 2 models）；只取 15/16 章 objective，要求两者 `verdict !== "correct"`。
- **双错题 54 道**：Ch.15 28 · Ch.16 26；按 kind：trueFalse 19 · singleChoice 10 · multiChoice 25。
- 去重映射：每道双错 objective → 其 `baseQuestionId` 的 base QA + 共享同一 `baseQuestionId` 的 trap QA；得到 **43 对**（Ch.15 22 · Ch.16 21）→ **86 个 QA 项**（43 base + 43 trap）。例：c106::qb1::base1（用户贴出的 15.4 QA）由 `c106::qb1::base1::mc` 触发，已包含。
- 映射/触发关系：`docs/ch15-16-both-wrong-selection.json`（`bothWrongQuestions` 54、`pairs` 43、`targetQuestionIds` 86）；聚合 jsonl 每行带 `triggeredByBothWrongQuestionIds` 与 `triggeredByBothWrong`（question/kind/verdicts/scores）。

**3) 定向生成与聚合产物**
- `scripts/generate-ch15-qa-artifacts.js` 增加 `--selection-file=`（按 questionId 精准选取）、`--aggregate=`（额外写 `.jsonl` + `.md`）与 `trapDefect` 处理；仅生成 86 个目标，不触碰其它 base/trap。
- 结果：**86/86 accepted**；43 base + 43 trap；answer 350–1,612 chars，thinking 786–2,587 chars；确定性校验 + 独立 LLM referee `ch15-qa-artifact-review` 全部通过。Canonical artifacts：`answers.jsonl` / `thinking.jsonl` 222 → **265** 行（+43 base + 43 trap 覆盖；c103 实验 10 行保留）；仅 86 个目标 question 行的 `answer/thinking/answerStatus/thinkingStatus` 更新为 generated。预览仅对这 11 个受影响 chunk 重建（c103 实验 + 定向项），未选中的 base 仍显示“仅题面”。
- **聚合文件**（额外交付）：
  - `docs/ch15-16-both-wrong-base-trap-answer-thinking.md` — 新线确认表、选样统计、缺陷标注、86 项完整 Question / Answer / Thinking（含触发它的双错题）
  - `docs/ch15-16-both-wrong-base-trap-answer-thinking.jsonl` — 86 行，每行含 `question`、`thinking`、`answer`、`questionId`、`artifactType`、`chapter`、`sectionKey`、`blockIndex`、`baseQuestionId`、`triggeredByBothWrongQuestionIds`、`triggeredByBothWrong`、`reviewPassed`、`trapDefect`
- **发现的缺陷 trap**：`c112::qb3::base2::trap` 的 upstream `counterexample.falsePremise = "None: the statement's sign conditions are correct under the block."`、`expectedCorrection = "No correction is needed."`，reference answer 也明确 "The statement is correct."——它不是陷阱题。第一次生成因强制拒绝正确陈述而失败；新增 `trapDefect: "statement_is_correct"` 例外（生成/审稿 prompt + 校验同步）后，答案正确地以 "The statement is correct." 开头并推导 APE 符号条件；聚合文件已标注。**该 trap 的缺陷建议上游清理/替换。**
- 用户示例 c106::qb1::base1 现在在预览中可展开 Answer/Thinking（`docs/graphy-c106-preview-answer.png`）；未选中的 c106::qb1::base2 仍为仅题面，符合“只对双错题对应的 base/trap 生成”。
- 测试：`npm test` 104/104，`npm run test:browser` 2/2。

## 75. 双错题 base/trap Answer+Thinking 数学审计：10 组真伪裁决 + 20 项修正 (2026-12-30 20:55–21:30 CET)

外部评审列出 10 组“必须修正的硬错误”。逐组对照 source block、small chain、上游 reference 独立重推，Jacobian 另用随机周期网格数值验证；结论写入 `docs/ch15-16-math-audit-verdicts.md`。**没有任何一组纯属捏造，但 1–2、53–54、77–78、81–82 有夸大/误归位；41–42 只有 41 有错；3、9–10、11–14（证明缺口）、41、63–64、83–84 为真。**

### 裁决要点
- **1–2 部分真**：$hu=C$ 且 $h=0$ 处得 $C=0$，故 $h>0$ 上 $u=0$；但 front 单点 $h=0$ 时 $hu=0$ 对任意有限 $u$ 成立，不能直接推出 $u=0$，需连续性/运动学边界条件。item 2 Question 是故意 false premise 的 trap 题干，不算错；item 1 Question “everywhere” 已改为 “wherever $h>0$”。属于边界正则性/表述问题，非核心结论错误。
- **3 真（局部）**：item 3 Thinking 第 5 步写 $v_x=-(g'/f)h_{xx}$，应为 $+(g'/f)h_{xx}$；Answer 与第 4 步正确；另修正为 $v_{xx}-(f^2/(g'H))v=0$。
- **9–10 真**：$PE_i,KE_f,PE_f$ 均带 $\rho_0$，故 $\Delta PE=\rho_0 g'H^2R/4$、$\Delta KE=\rho_0 g'H^2R/12$；原 A/T 漏 $\rho_0$，item 10 Q 也漏；item 9 Q 正确；比值 1/3 不变。上游 (15.20)–(15.21) 与 reference 同样漏 $\rho_0$（源文缺陷）。
- **11–14 真（证明缺口，结论仍对）**：正定能量泛函不凸（$hu^2$ Hessian 不定），正定≠约束极小；$\delta^2E=\rho_0\int[g'(H/f)^2(\delta v_x)^2+h_0(\delta u)^2+H(\delta v)^2]dx>0$ 才是正确证明（约束 $\delta v_x=(f/H)\delta h$，分部积分交叉项）。实际为严格局部约束极小。已用二阶变分替换原“正定⇒min”推理（11 A+T、12 T、13 A+T、14 T；ref 11 同错）。
- **41–42 部分真（仅 41）**：$r=(c_i-c_{i-1})/(c_{i+1}-c_i)=d/e$，故 $e=d/r$（非 $-rd$）；正确 $a_{i-1/2}=C[1-\frac{1-C}{2}(\Phi_{i-1/2}-\Phi_{i+1/2}/r_{i+1/2})]$。原 A/T 的 $e=-rd$、倒数与符号皆错；item 42 无 r 运算，**一字未改**。
- **53–54 部分真（仅 53 Answer 措辞）**：53 A 写 “negligible” 却保留 $\partial_t\rho'$，自相矛盾；53 T 只说 small 且保留，54 A/T 未称忽略时间导数。已改 “small ... retained at leading order”；54 仅小澄清；非数学错。
- **63–64 真（硬量纲错，最终 T 对）**：正确 $Q/T\sim(UL/L)(Q/L)=UQ/L$（量纲 $T^{-2}$），$Q$ 消去得 $T\sim L/U$；原 63/64 A/T 与 64 Q 写 $(U/L)(Q/L)=UQ/L^2$（量纲错）；64 T 原还有 “$T\sim L^2/U$? No — recheck” 的内部自纠。上游 reference 63/64 同错。已重写 63/64、修 64 Q/reference。
- **77–78 部分真（仅两题 Answer）**：$v_g=(1/(\rho_0 f))\partial p/\partial x$ 由纬向梯度驱动；77 A 误称 “uniform meridional pressure gradient”；78 A 误写 $u_g\propto(1/f)\partial p/\partial y$。两题 T 原本正确；Q 只欠明确（未写 zonal）。已在 Q 补 “zonal pressure gradient ($\partial p/\partial x$)”，修正 A/T/ref；并修 `block-logic` c113 b8 的 “along the meridional flow” 条件。
- **81–82 部分真（概念错位）**：设 $w_{++}=1-\alpha-\beta,w_{+\times}=\alpha,w_{\times+}=\beta$，数值验证 $\sum\psi J$ 守恒 $\iff w_{++}=w_{+\times}$（$2\alpha+\beta=1$），$\sum qJ$ 守恒 $\iff w_{++}=w_{\times+}$（$\alpha+2\beta=1$）；两者不等价（$J^{+\times}$ 只保 qJ；$J^{\times+}$ 与 $J^{++}+J^{+\times}$ 保 $\psi J$；全三者保两者）。81 A 的 “equivalently qJ” 真错（上游 ref 同错）；81 T 未说等价；82 A/T 的 “only all three for ψJ” 是必要性问题（$J^{++}+J^{+\times}$ 已足够）；81 Q 欠明确、82 Q 是 trap 题干。已修 81/82 A+T+ref。
- **83–84 真（硬代数）**：qJ 条件 $w_{++}=w_{\times+}\iff\alpha+2\beta=1$（不是 $\alpha=\beta$）；反称 $\alpha=\beta$；联立得 $3\beta=1\Rightarrow\alpha=\beta=1/3$（无需额外 normalization）。83 A/T 与上游 ref 把 qJ 条件误作 $\alpha=\beta$；84 A/T 又虚构 “$J^{++}$ 单独守恒 qJ”（数值 $\sum qJ(J^{++})\ne0$）并错列守恒族；两题最终 1/3 对。已重写 83/84 A+T+ref。

### 落盘修正
- **20 个生成项**（Q/A/T）及对应 referenceAnswer 更新：`c104::qb3::base2{,::trap}`、`c104::qb3::base3`、`c105::qb1::{base,trap}`、`c105::qb3::{base1,base1::trap,base2,base2::trap}`、`c108::qb4::base2`、`c110::qb6::{base1,base1::trap}`、`c111::qb3::{base1,base1::trap}`、`c113::qb8::{base,trap}`、`c114::qb3::{base,trap}`、`c114::qb4::{base1,base1::trap}`；item 42 未改。
- 修改题干：item 1/10/64/77/78；修改 `block-logic.jsonl` c113 b8 condition；aggregate JSONL/MD、canonical `section-questions.jsonl`、`answers.jsonl`、`thinking.jsonl`、section-question cache、qa-artifact cache 同步（`mathAudit` 标记 20 项）；7 个受影响 chunk preview 重建；`scripts/render-ch15-16-both-wrong-report.js` 重建 MD。
- 上游缺陷记录：源文 (15.20)–(15.21) 漏 ρ0；源文 c105 “正定⇒min”缺证明；源文 c114 的 ψJ/qJ 混用与全三必要性；上游 reference 63/64/83 及 81/82；`block-logic` c113 b8 条件；既有 c112 假 trap。
- 独立数值验证：随机周期网格上 $\sum\psi J,\sum qJ$ 权重条件与反称性均按上表；修正后 20 项 $\$$ 平衡、trap 开头检查通过。`npm test` 104/104，`npm run test:browser` 2/2（见最终提交）。

## 76. 选择题/判断题缺陷经验 → base QA / trap QA 的迁移审计与修补 (2026-12-30 21:15–21:50 CET)

用户要求：检查过去多轮 T/F · SC · MC 审查/迭代的根因经验是否被 base question 与 trap question 借鉴，并修补生成中类似隐患（提示词或流程）。完整对照见 `docs/base-trap-objective-lessons-audit.md`。

### 审计结论（借鉴了一部分，缺口真实存在）
- 已借鉴：`block-qa-set.md` 的共享 setup triggers（Boussinesq/ρ0、f-plane/sign、domain h>0、initial state、√、CFL 范围等）、universal-consequence/modal/justification/approx 规则、trap statement-only/no-hint、MC truth audit、known_source_errors。
- 未真正落到 base/trap：
  1. **open 审计只收 question+reference_answer**（不收 `answer`/`thinking`）、且只有**单审**；objective 有 audit+critic 双审。旧 `chapter15-16-question-quality-audit.md` 显示 545/545 valid/0 defect，但随后 math audit 查出 20 项错误（11 base + 9 trap）、1 个假 trap、39 trap 的 answer/thinking source-scaffolding。
  2. **pseudo-trap 无确定性拦截**：c112::qb3::base2::trap 的 `falsePremise = "None: ..."`、reference 说 statement is correct，旧 validator/audit 放过。
  3. **证明缺口被当证明**：c105 的 “positive definite ⇒ constrained minimum” 是 non sequitur（正确证明是约束二阶变分；我们独立数值验证公式误差 4.3e-14）；c105 base1 题域上限 `a` 与 answer `0` 也不一致。
  4. **answer/thinking 54 处 source-scaffolding**：39 个旧 trap 的 reference/answer/thinking 共 54 处 “The source states/says/the block says…”（objective rounds 的 answer-format/thinking-format 本就禁止，但未移植）；已清理，保留合法文献引用。
  5. **repair 不同步**：旧 `repair-quality-defects.js` 只写 section-questions+preview，不同步 step07/08 与 both-wrong aggregate。
  6. **cache 不随 prompt 失效**：block QA cache 只看 `VERSION=block-qa-v2`；已加 `QA_PROMPT_REV` prompt hash。
  7. 缺 base↔trap 确定性对齐检查（chainStepIds 至少共享一步）；缺 answer/thinking/rationale 的 source-scaffolding/`$` 平衡校验。

### 修改
- 提示词：`block-qa-set.md` 加 “Cross-type defect lessons…” + “Pre-output truth / derivation audits are mandatory for every kind…”；重写 `open-question-audit.md`（answer/thinking/related_base/universal_claims、逐式重算、proof validity、trap 真伪、source leakage、base↔trap 对齐，final 对但中间错也 material）；新增 `open-question-critic.md`（adversarial 第二审 + false-positive guard）；`item-quality-repair.md` 加 `qa`、cross-type repair rules、post-repair self-audit；`ch15-qa-answer-thinking.md`/`ch15-qa-artifact-review.md` 同步 lessons。
- 生成：`generate-chapter14-15-block-questions.js` 加 `PSEUDO_TRAP_RE`/`TRAP_CORRECT_REF_RE`/`assertOpenMath`（含 META source-scaffolding、`$` 平衡）、base↔trap shared chain step、`QA_PROMPT_REV` 进 cache 身份；trap 必须真 false，reference/thinking 不得说 statement correct。
- 审计：`audit-question-quality.js` open 路径改为 `openSnapshot`（question+reference+answer+thinking+related_base+universal_claims+det flags）→ 确定性 open 缺陷（pseudo-trap、source-scaffolding、unbalanced math、hint、base↔trap 无交集）→ `open-question-audit` → `open-question-critic`；cache key v5+prompt hash；新增 `--only=` 与 `--out-suffix=`（沙盒抽样，不覆盖全量 audit）。
- 修复：`repair-quality-defects.js` 拒绝 pseudo-trap/statement-correct/source-scaffolding；repair 后同步 step07/08 与 aggregate。
- 数据：39 个旧 trap / 54 处 source-scaffolding 清理（answer/ref/thinking；同步 step07/08/cache/aggregate 4 rows/17 chunk preview）；c105 base1 题域 `a→0` + 边界扰动措辞；20 项 math-audit 修正仍保留。
- 守卫测试：`tests/workflow/base-trap-lessons.test.js`（3 tests）检查以上 prompt/process 规则不回退。

### 验证
- `node --check` 6 个改动脚本通过；prompt registry 能加载 6 个 prompt（含新 `open-question-critic`）。
- 沙盒 smoke：`c112::qb3::base2::trap` 被 deterministic 判 `pseudo_trap`（不调用 LLM）；修正后的 `c111::qb3::base1::trap`、`c106::qb1::base1`、`c105::qb3::base1` 及 derived 5/5 过 audit+critic（此前 critic 曾把正确二阶变分误判，已加 false-positive guard；c105 base1 的题域上限由 minor note 触发修正）。`c105` 约束二阶变分数值试验直接积分 vs 简化式差 4.3e-14。
- 旧 `chapter15-16-question-quality-audit.md` 的 0 invalid 不能作为 base/trap 无缺陷证据；未重跑全 545 项（成本/429），下一轮 QA 用 `--out-suffix=-v2` 走新流程。
- `npm test` **107/107**（新增 3 个守卫测试 `tests/workflow/base-trap-lessons.test.js`）；`npm run test:browser` **2/2**。


## 77. 第三章“每节 1 base”确认 + 前三章新生产线生成 + Model Eval 合并 + 错题分析改为 DS→Qwen (2026-12-30 21:40–23:10 CET)

### 1) Ch3 “一个小节只有 1 个 base question” 确认
- 改动前 Ch1–3 全部是 **旧 `section_logic_questions_only` 生产线** (`legacy-section-v1`)：每 chunk = 1 base + 1 trap + 1 TF + 1 SC + 1 MC；Ch1 12 chunks/12 sections/12 base、Ch2 9/9/9、Ch3 8/8/8。**不是浏览/渲染错误**。
- 新 block 生产线 (`chapter14-15-block-qa-round` / `block-qa-v2`) 的规则一直是 **≥1 base per inner block**（`base_qa_min=1`，N≤small_chain.steps.length，覆盖整条 small chain）；从未强制 1 base/小节。旧 chunk preview 无 `blockIndex`，按 legacy 5 项渲染；新 block 行自动走 block-scoped preview。
- 备份：`/tmp/ch1-3-pre-block-backup-20261230-213854/`。

### 2) 新生产线生成 Ch1–3
- 命令：`node scripts/generate-chapter14-15-block-questions.js --target-prefixes=1.,2.,3. --concurrency=4`。
- 修复管线 bug：block-logic payload 的 `knownSourceErrors` 作用域错误、question 循环 TDZ、`isQuestionForm` 过严（Name/Define/Based on…list/A particle…, determine 等）、`--max-base=1` 短 block fallback（3.8#1）、证据失败/MC 失败反馈更可操作。
- 生成：**29 sections / 89 inner blocks / 170 base QA / 850 items**（Ch1 73 bases/365；Ch2 59/295；Ch3 38/190）。**89/89 blocks 都有 base**；**62/89 blocks 多 base**（Ch1 26/35, Ch2 22/32, Ch3 14/22）；Ch3 旧 8 bases → 新 38 bases；3.1 1 block 2 bases；3.7 10 bases；3.8 3 bases。
- Block round 合计：**220 blocks / 387 base / 1,935 items**（旧 131/217/1,085）；summary 已加 `chapters`。850 题 deterministic 扫描（source-scaffolding、pseudo-trap、hint、math balance、base↔trap chain）0 缺陷。
- 失败块重试：首轮 7 个失败块（1.1#1, 1.2#2, 1.5#1, 1.12#3, 2.4#2, 2.7#6, 3.8#1）；修 validator 后 6 个重跑成功；3.8#1 因第二次 base 的证据落在下一 inner block，以 `--max-base=1` 重试成功（1 base 覆盖整条 small chain）。

### 3) 选择/判断题加入 Model Eval
- Ch1–3：`node scripts/evaluate-block-round.js --target-prefixes=1.,2.,3. --eval-id=section-ch1-3-block-qa-eval-v1 --models=deepseek-v4.1-flash,qwen4 --supplement=1 --no-ds-analysis=1 --concurrency=3`。**510 objective（170×3）**。首跑 16 个 DS 429 error；`--question-ids=<16>` 重跑到 `section-ch1-3-ds-error-rerun-v1`（16/16 正确）；`scripts/merge-supplement-rows.js` 回填。最终 DS **441/510=86.5%**, Qwen **375/510=73.5%**, 0 errors。
- 合并：`scripts/merge-evals.js --base-eval=section-ch13-16-block-qa-final-v5 --add-eval=section-ch1-3-block-qa-eval-v1 --eval-id=section-ch1-3-13-16-block-qa-final-v1 --target-prefixes=1.,2.,3.,13.,14.,15.,16.`（修复 `x.key === m.key` bug；复制两侧 DS cache）。
- 新 current 评测：**1,161 objective（387 TF/SC/MC）× DS + Qwen4，0 errors**；DS **947/1161=81.6%**（214 wrong；TF 318/387, SC 355/387, MC 274/387）；Qwen **798/1161=68.7%**（363 wrong；TF 270, SC 330, MC 198）。v5 保留为历史。

### 4) 错题分析新顺序：DS → 优化 → Qwen 确认
- **DS stage**：合并评测 214 wrong → `model 214 / question 0 / both 0 / unclassified 0`，stale=0，DS error=0；14 行模型侧 `audit_conflicts` 经 arbitration 裁决（单列，不阻塞）。gate 通过。
- 修 DS false-conflict bug：旧逻辑把“arbitration correct answer ≠ 错误模型答案”也计为 conflict；修复后 v5 flagged 28→11，合并后 14。
- Ch1–3 DS 首轮 flagged 2 题（已修正，最终 0 question）：
  - `c16::qb3::base3::tf`：`For arbitrary initial conditions…` 对 special initial conditions 为假（点/过原点圆）；**key True→False**，改 rationale；DS/Qwen 原答案 false，直接 rescore，无需重新询问模型。
  - `c5::qb1::base1::mc`：arbitration 数值符号误判；$2π/24h + 2π/365.24d = 7.2921e-5 s^{-1} = 2π/(23h56m4.1s)$，B true，key A,B,D 正确；DS/Qwen 都漏选 B，属 model error；cache 中 arbitration 改为 model。脚本 `scripts/repair-ch1-3-ds-adjudications.js`。
- **Qwen stage**（`scripts/analyze-qwen-wrong-answers.js` / `runQwenWrongAnswerReview`）：DS clean gate（question/both/unclassified/stale/auditIncomplete/DS error 都必须 0；model 侧 arbitrated conflicts 允许单列）通过后才运行。363 个 Qwen wrong：**152 复用 DS clean audit + 211 由 DeepSeek 独立复核**（`qwen-wrong-answer-confirm.md`，不是 Qwen 自审）；**363/363 全部确认 LLM error，allLlmErrors=true，unconfirmed=0，unresolvedIds=[]**。报告 `docs/qwen-wrong-answer-review.md`。
- 流程文档：`docs/wrong-answer-analysis-flow.md`；Model Eval 面板标题改为 **Wrong-answer analysis · DS first → Qwen confirmation**，显示 DS clean / Qwen pending / locked / Qwen counts & unresolved；API `GET /api/eval/ds-analysis` 返回 `qwenReview`，POST 支持 `{stage:"qwen"}`。
- `manifest.chapter1415BlockEval` / `run-state` 指向合并评测 + DS + Qwen 结果。
- `evaluate-block-round.js` 默认 DS 后若 clean 会自动尝试 Qwen stage（`--qwen-review=0` 可关）；DS gate 不过只记录 locked，不会落到 Qwen。
- qwen4 tunnel 曾 503，重启 `/Users/xsc/.local/bin/tethys-llm-tunnel` 后恢复；最终评测 0 errors。

### 5) 文档/守卫/测试
- 新增：`docs/ch1-3-block-qa-round.md`、`docs/wrong-answer-analysis-flow.md`、`docs/qwen-wrong-answer-review.md`；更新 README、config/prompts/README、verification。
- 新增脚本：`scripts/analyze-qwen-wrong-answers.js`、`scripts/merge-evals.js`、`scripts/merge-supplement-rows.js`、`scripts/repair-ch1-3-ds-adjudications.js`、service `src/workflow/services/qwen-wrong-answer-review.js`、prompt `config/prompts/qwen-wrong-answer-confirm.md`。
- 测试：`npm test` **110/110**（新增 `tests/workflow/wrong-answer-flow.test.js` 3 tests）；`npm run test:browser` **2/2**；live Model Eval 页面实测（Chrome headless）：`Wrong-answer analysis · DS first → Qwen confirmation` 显示 DS 214/0/0/0、14 arbitrated conflicts、`Qwen: 363/363 LLM errors · all confirmed`，无 page errors。


## 78. Chapter 3 Lean 对照：当前逻辑与问题的严谨性审计 (2026-12-31 12:00–12:20 CET)

- **只读来源**：`textbook-lean` commit `6905b0b`；`workspace/database/textbook-lean.sqlite`；`lean/Books/Gfd/Chapter03/`；`examples/gfd-combined-all-formalizations.json`。未改 `textbook-lean`。
- **快照（12:17 CET）**：Ch3 **48 个节点**（38 numbered 3.1–3.38 + 10 unnumbered eq011–014/023/025/026/032/044/047），**48/48 `kernel_verified`**；只有 **7 个节点 / 8 条**显式 assumption（3.1, 3.19, 3.21, 3.22, 3.24, 3.34, 3.35）；**47/48 直接前提只有自身**，唯一跨公式前提是 **3.19 → 3.1**；额外 helper 仅 **3** 个（3.1 `continuity_expansion_identity_3_1`、`perturbation_div_bound_3_1`；3.19 `boussinesq_consequence_3_19`）。Semantic review 仍在运行：**25 changes_requested / 13 reviewed / 10 not_started**（10 个 not_started 均是无编号节点；38 个 numbered 已有 review 结果；3.14/3.25/3.28/3.29/3.34/3.38 review 为 blocked）。
- **当前 Ch3 数据（未修改）**：8 sections / 22 blocks / 43 section steps / 81 small-chain steps / **38 base QA / 190 items**（base+trap+TF+SC+MC）。
- **公式层面**：逐项对照 190 items 与 48 Lean 定义，**未发现公式/符号/因子/分量/objective key 冲突**；(3.30) 的 `dt → dV` 校勘在 logic/items 中正确保留；3.11/3.18/3.23/3.36 未按编号引用但均有 Lean 节点或按公式出现。
- **关键结论**：48/48 kernel 覆盖 ≠ 每个公式已从物理前提推导。47/48 为定义型谓词（`rfl`/定义展开）；**没有** Lean theorem 把 (3.2)→(3.21)、3.10–3.13→3.14、3.27+3.19→3.28、3.28+3.29→3.30、3.30→3.33–3.38 证明出来；3.29 `divergence_theorem_definition_3_29` 只是 `intdiv ↔ intflux`，不是散度定理；3.30 `passed` 是标量抽象通过。
- **本轮 5 个严谨性发现（Ch3 文本；不改数据）**：
  1. **F1 高 — 3.4/3.14 位温链缺 `p=ρRT` 与定义域**：`RT/ρ → p/ρ²` 需要 (3.7)；block 3.4#2 / section 3.4 / `c25::qb2::base2` 组（5 items）均未列 (3.7)、`ρ>0, T>0, Cv>0`；Lean 3.14 blocked、3.13/3.11 changes。
  2. **F2 高 — 3.5 air closure 干/湿 EOS 混用**：`c26::qb2::base1`、`base3`（10 items）与 block 3.5#2 在含 `q` 时仍用 dry (3.7) 且写 “air (or any ideal gas)”；Lean 3.7/3.8/3.9 已分开，应 dry q=0 用 3.7、moist 用 3.8。
  3. **F3 高 — 3.7 Boussinesq 近似写成由 `|ρ′|≪ρ0` 精确推出**：block 3.7#2 / section 3.7 / `c27::qb1`、`qb2` 两组（10 items）缺显式 ε 与 approximation 标签；Lean 只有 `perturbation_div_bound_3_1`（ε-界）与 `happrox: div_u=0` assumption；3.19 changes。
  4. **F4 中 — 除法非零/正性条件不齐**：`c29::qb2` 组（5）缺 `Δx_i>0`；block 3.9#1/#3 与 section 3.9 缺 `Δx_i>0 / Δt_n>0`；`c25::qb2::base2`、`c27::qb4::base2`、`qb5::base1` 使用 `Cv`/`R`/`T` 分母未写 `Cv>0, R>0, T>0`；`c24::qb1::base3`、`c24::qb2::base1` 的 3.7/3.8/3.9 分母或 q 质量域亦未显式。Lean 有 3.21/22/24 的 `ρ0≠0`、3.34/35 的 `dx≠0`，但 3.11/3.13/3.14/3.36–3.38 缺条件，semantic 已标。
  5. **F5 中 — 3.9 平均尺度说法过强**：block 3.9#2 与 `c29::qb2::base1::mc` option D/rationale 说平均“只保留 >Δx 尺度/消除短于 Δx 尺度”；cell average 不是尖锐低通滤波，严格说法是“不能确定次网格分布与界面通量”。key 可保留。
- **不要引入的 Lean 结果**：`boussinesq_consequence_3_19` 在“精确 3.1 恒等式 + 精确 `div_u=0`”下推出 `Dρ′/Dt=0`；而 3.26 写 `Dρ′/Dt=κ∇²ρ′`。作为普遍精确律二者冲突；3.19 semantic 已标 changes（`happrox` 是精确等式、`dL=0` 不在原文、小量论证未形式化）。当前 Ch3 未引用 `dL=0`，应保持。
- **3.1 rule-audit**：唯一 `changes_requested` 来自 `rule-audit-v1`，指 helper 参数不在主定理 binders；`Eq_3_1.lean` 的两条 helper 实际有显式 binders，疑似 rule-audit 机械误报，反馈 textbook-lean 复核，不是 3.1 物理/数学失败。
- **产出**：新增 `docs/ch3-lean-rigor-audit.md`（完整逐节对照、F1–F5、§5 覆盖边界、§7 修正清单）与机器可读 `docs/ch3-lean-crosswalk.json`（48 节点 assumption/前提/semantic/helper 与受影响 item 组）；README 最新段落、`docs/lean-verification.md` 顶部更新提示；**未改** Ch3 logic/questions/key、未重跑生成/eval、未改 `textbook-lean`。
- **下一步**：先按报告 §7 做 P1–P3 小修（assumptions/conditions/解释文字；预计不改 key），再重新导出/跑 Ch3 Lean gate；textbook-lean 侧先处理 3.14/3.19/3.29 等 semantic 与 helper binder 问题。
- **本轮校验**：`npm test` **110/110**；`git diff --check` clean；报告附录表 48 行（38 numbered + 10 unnumbered），JSON parse OK。仅文档改动，无代码/Ch3 数据改动；未重跑 Ch3 生成/eval。

## 79. Chapter 4 Lean-aware block QA pilot：source-unclear 假设进入逻辑与问题生成 (2026-12-31 23:42–2027-01-01 00:20 CET)

- **指令**：以第四章为试点，把 `textbook-lean` 刚完成的 Ch4 hypothesis→proof 细节（尤其 Lean 要求、原文可能未说清的假设）融入逻辑生成→问题生成工作流并执行一遍。只改 Ch3 之前结果/Ch4 试点；Ch1–3/13–16 数据未动。
- **冻结 Lean 快照**：`textbook-lean` commit `1aa06e1`；`data/lean/gfd-textbook-lean-snapshot.json`（pinned copy `/tmp/ch4-lean-snapshot-pinned-20261231.json`），sha256 `296de181da3fa87a2ff920315fc43aa362f2fc40dd140ddb28ed4b8fccfc665e`，generatedAt `2026-12-31T22:45:53.712Z`。Ch4 **76/76 kernel**（60 numbered + 16 unnumbered）；**187 assumptions** = 113 implicit/introduced necessary + 73 explicit necessary + 1 optional；**46** 个公式含 non-explicit necessary assumption；**48** 个公式含 semantic-review additional_assumptions（共 145 条）；latest model reviews 56 = **17 blocked / 32 changes_requested / 7 passed**（20 行无 model review）；semantic_status 7 reviewed / 69 changes_requested。全局 1591 eq / 361 verified / 121 semantic-reviewed。
  - **稳定性**：生成开始后另一个 `textbook-lean run --book gfd-combined-selection.json --stop-after compile` 重建 live DB，曾重置为 pending/not_started；本试点始终用上述冻结快照，不用 live 中间态。重建后来 kernel 完成（Ch4 76/76），semantic re-audit 仍在跑。正式下一轮须等稳定后重导出（快照 hash 校验）。
- **工作流改动**：
  - `src/workflow/services/lean-knowledge.js`：assumptions 增 `leanRepresentation`；新增 `requiredHypothesesForEquation` / `collectRequiredHypotheses`（Lean 必要假设 + semantic-review additional，去重），`generationReference` 增 `required_hypotheses` / `source_unclear_hypotheses`；block 显式跨节引用（4.21 等）纳入；4.21 组展开 4.21a–e、4.7→4.7a–c；`4.21a/b` 作为 source-only 记 unverified 而非 unknown；修复科学计数法 `7.3×10⁻⁵`/`7.3e-5` 误判为 equation 7.3；`gateContext` 全局解析引用、纳入 trap thinking/counterexample；新增/扩展测试（5 tests in `tests/workflow/lean-knowledge.test.js`）。
  - `config/prompts/block-logic.md`：接收 `lean_reference`；small_chain.conditions 必须含本块实际依赖的 source-unclear hypotheses，步骤/结果写明；不得写“Lean says”，不得把近似写成精确，不得引入 context 公式。
  - `config/prompts/block-qa-set.md`：Lean required hypotheses 高于原文省略；相关 source-unclear 条件必须进入 **public** stem/statement 与 assumptions；用普通科学语言；缺失且改变真值/唯一性为 material；不要求无关公式的假设。
  - `config/prompts/lean-math-audit.md` / `scripts/lean-verify-block-questions.js`：gate 输入 required/source-unclear；输出 `required_hypothesis_checks`；material missing → `missing_premise`；只对实际使用公式检查；4.54 等 data-range、Taylor、closure/linearization 条件纳入 checklist；4.21a/b source-only 处理；trap thinking/counterexample 纳入；科学计数法修复。
  - `scripts/generate-chapter14-15-block-questions.js`：block-logic 阶段也注入 `lean_reference`；block row 写确定性 `leanRequirements`（snapshotHash/equations/required/source_unclear）；block-logic cache key 含 prompt revision + snapshot hash；summary 写 `leanCalibration`；QA cache 继续用 snapshot hash 目录。
  - `scripts/repair-ch4-lean-gate-defects.js`：修复 gate/人工发现的 5 项（见下）；同步 mirrors/answers/thinking。
- **生成（Ch4 全 8 节）**：**33 blocks / 60 base QA / 300 items**（4.1 35, 4.2 25, 4.3 30, 4.4 20, 4.5 20, 4.6 90, 4.7 25, 4.8 55；60 base/trap/TF/SC/MC 各 60）；22 个 multi-base blocks；旧 Ch4 legacy 40 items 已替换；`generationType=chapter14-15-block-qa-round`、`questionSetVersion=block-qa-v2`。**33/33 blocks** 带 `leanRequirements`：373 required / 284 source-unclear（逐 block 去重后）；**76/76** Ch4 nodes 至少被一个 block ref 覆盖。示例：4.54 的 `m>0, Δt≠0, a≠0`；4.43 的 `Δx≠0, κT≠0, 2κT+ubΔx≠0`；4.23–4.27 的 `Ω,L,H,U>0, νE≠0`；4.4 的 `ρ0>0`/可微性。第一遍 4.8#4 因 2 base 同 chain_step_ids 失败；`--sections=4.8 --max-base=1` 重跑补齐（4.8 11 bases/55 items）；4.1 step 3 由 lexical fallback 补到 block 2。
- **Lean gate (`ch4-lean-gate-v1`, 300 items)**：
  - 首轮：277 pass / 17 gaps / 2 needs / **3 fail** / **1 error**；gateOk=false。失败：`c37::qb5::base2`（系数 a 符号）、`qb5::base2::mc`（option B 符号）、`qb6::base1::mc`（key 漏 A）；error `c37::qb2::base1`（重试成功）。
  - 人工复核 4.54 同组又修 2 个 gate 漏掉：`c37::qb6::base1::trap` 原陈述其实是真命题（伪 trap）→ 改倒数比值假命题；`qb6::base1::sc` key B→A。加 `qb6::base1::mc` key B,C→A,B,C；`qb5::base2` 与 mc 的 a 符号按 `ε=ũ−u` 改为正；见 `scripts/repair-ch4-lean-gate-defects.js`。
  - 复跑：**282 pass / 17 pass_with_gaps / 1 needs_lean_formalization / 0 fail / 0 error**；gateOk=true，gateStatus=pass_with_coverage_gaps，coverageComplete=false。17 gaps 全部因 source-only 4.21a/b；1 needs 是 `c35::qb3::base2::tf`（leapfrog 启动步，Ch4 Lean 未覆盖）。
  - required-hypothesis 检查：939 checks / 248 items；711 stated；**0 material missing**；228 minor；explicit 195 / not-explicit 635 / semantic-additional 109；defects 仅 `unverified_math: 2`。**注意**：gate 首轮漏了伪 trap 与 SC——gate 不是唯一审计。
- **4.8 质量审计**：`ch4-lean-pilot-quality`（prefix 4.8）：55 items → 49 valid / 6 audit_error（HTTP 429 workspace limit；**0 real invalid**）；完成审计的 **49/49 valid**。默认生成 `docs/chapter15-16-question-quality-audit.md` 被覆盖，已 `git checkout` 恢复、不纳入本轮。
- **文档/产物**：新增 `docs/chapter4-lean-aware-block-qa-round.md`、`docs/ch4-lean-pilot-summary.json`、`docs/lean-verification-ch4.md`、`scripts/repair-ch4-lean-gate-defects.js`；更新 README 最新段、`docs/lean-verification.md` 顶部、本文件 §79；`config/prompts/README.md` 待同步。Ch4 数据在 ignored `step 04...`，旧数据备份 `/tmp/ch4-pre-block-backup-20261231-235015`。
- **验证**：`node --test tests/workflow/lean-knowledge.test.js` 5/5；`npm test` **112/112**；4.8 quality audit 49/49 valid（6 项 429 未完成）；gate 300 items 0 fail/error；`git diff --check` clean。
- **未做/下一步**：未做全 300 项质量审计（只 4.8；6 项 429）；未做 DS/Qwen eval；未补 4.21a/b 与 leapfrog 的 Lean；未全章二次生成；等 textbook-lean 稳定后重新导出并复跑；生产化前建议把 `source_unclear` 拆 `public_contract` vs `formalization_caveat` 减少题面噪声（当前 0 material missing 是正面信号，但 228 minor）。

## 80. Chapter 4 block 02 全链路报告与 4.1 block 04 纯公式块分析 (2027-01-01)

- **问题**：用户指出 (1) 4.1 的 inner block 04/04（"所属小节 4.1 Reynolds-averaged equations"）只有公式、没有文字，如何获取信息；(2) 以 block 02/04 为例，详细说明“读取切分块 → 逻辑链 → 借鉴 Lean → 生成问题 → 后置质量检验”的完整链路、必要原始内容和 LLM prompt。
- **新增报告**：`docs/chapter4-block02-pipeline-report.md`（~1140 行，含原始 block.text、4.1 section chain、block 02 的 16 条 Lean required hypotheses、小链/2 base+8 派生题、gate 记录、可读原样 prompt 全文 5 个）；**支持数据** `docs/chapter4-block02-pipeline-data.json`（block 2/4 原文、block-logic、10+10 问题、Lean gate 记录、质量审计尝试、prompt sha256）。README 最新 Ch4 段与 `docs/lean-verification.md` 已加指向。
- **Block 04 纯公式原因（已核实）**：`c30` block 4 = paragraphs 17–18（1681 chars），仅 (4.5)/(4.6) 两条 display 公式；前导句（paragraph 16，103 chars “Similar averages…yield”）留在 block 3 末尾。无 LLM 的 `smart-medium-window`（interval 1800 / maxChars 3600 / minBlockChars 900）在 block 3 = 1621 chars 时按 target 平衡规则（stopDistance 179 ≤ overshoot 654）停在 p17 前；`repairWindowBoundaries` 只有 look-back（当前块首段）、无 forward lead-in；两 block 均 ≥900，`mergeShortBlocks` 不触发。不是抽取失败。报告 §I 给出读取/重组方法（block 3 tail + section chain step 5 + Lean 4.5/4.6 + 已生成 block-logic/10 题/gate 10/10 pass）和推荐修复（forward lead-in repair：c30 可将 p16 移入 block 4 → block3 1516 / block4 1786；备选 formula-only merge 或 UI 提示）。**未改切分代码或数据**。
- **Block 02 链路事实**：`c30::block:2`（paragraphs 6–12, 2149 chars）；section chain 4.1 既有 6 步，`section-chain-source-audit` = ok (6 steps)，无 known_source_errors；block-logic prompt hash `c2872e2160c2`（cache 一致），Lean ref 4.2/4.3/4.4，16 required / 16 source-unclear；stepIndices final `[1,2,3]`，其中 3 由 lexical coverage fallback 补入（`stepIndicesFallback:[3]`；日志 `coverage fallback: step 3 assigned to 4.1 block 2`）；small chain 3 steps、5 conditions、5 evidence quotes；block-QA prompt hash `af0cda3d6820`，base1 `[0]` / base2 `[1,2]`，→ 10 items；validators 通过。**重要限定**：Lean 4.3 `semanticReview=blocked`（h44 假设了 4.4，未证明 3.21→4.3），4.4 `changes_requested`，4.2 仅 rule-audit；gate 仍 10/10 pass 且 base2 `derivation_checks.supported_by_lean=true`——报告指出这是证据过度声明风险，建议把 blocked semantic 暴露为 gap 或改精确字段。另：block small chain 漏 incompressibility（QA 补回）；`rho0≠0`/differentiability 只在 assumptions（gate minor, material=false）；`4.2:semantic-review-0` 是内部 ID。
- **Gate/质量状态**：Ch4 `ch4-lean-gate-v1` 300 items 结果见 §79；block 02 子集 10/10 pass，40 条 required checks（36 stated, 4 minor, 0 material），0 defects。对 block 02 的独立 `audit-question-quality` 尝试因 workspace 周额度 429（OpenCode Go usage limit reached, resets 2d12h）得到 10/10 `audit_error`，**无质量审计结论**；`docs/chapter15-16-question-quality-audit.md` 被默认覆盖后已恢复。全 Ch4 质量审计仅此前 4.8 的 49/55 完成（6 项 429）；无 DS/Qwen eval、无 lean-natural-review。
- **未做**：报告只读分析，没有改 4.1 数据、切分算法、prompt 或 gate 规则；建议的 forward lead-in repair 与 gate semantic 规则尚未实现。

## 81. Inner-block boundary context overlap：允许相邻块共享少量文字 (2027-01-01)

- **用户指示**：优化问题 1 暴露的切分算法问题；允许每个块少量包含相邻块开头/结尾文字，让同一段文字同时存在于多个块中，以保留“引导句 → 公式”的连贯性。
- **实现**：`src/workflow/services/inner-segmenter.js`
  - 新增 `attachBoundaryContextOverlap`；`buildInnerSegments` 默认启用 `contextOverlapChars=240`（CLI/plan：`--context-overlap-chars=240`；`0` 关闭；`contextOverlap:false` 也可关）。
  - 触发（保守）：当前块首段以 display math 开头；前后块属于同一 sub-subsection（有内部 heading 时不跨组）；上一块末段是短 narrative（整段 ≤240 字符，或长段末句是 lead-in 且 ≤240；不含 heading/display math）；加入后当前块 ≤ maxChars=3600。只复制**一段**（不是任意相邻正文全复制）。
  - 语义：克隆上一块末段到当前块开头；保留 `coreText/coreChars/coreParagraphStart/coreParagraphEnd` 表示不重叠的原始块；`overlap.leading={fromBlock,fromBlockId,paragraphOrder,chars,maxChars,reason:"lead-in-context"}`；上一块完全不变。`stats.overlapChars/overlapBlocks` 记录重叠量。
  - 同一段文字现在合法地同时属于两个块；不改变 `paragraphStart/End` 所指示的可见范围（当前块 p16–18，上一块仍 p13–16，范围可重叠）。
- **预览/数据**：`scripts/plan-inner-segments.js` 透传 `contextOverlapChars`，segment JSON 增 `coreChars/coreParagraphStart/coreParagraphEnd/overlap`；`src/workflow/services/chunk-preview.js` 的 inner/section 两种预览显示 `↳ 含上块 pN 末句 · +N 字符（重叠）` badge 与方法说明；`manifest.innerSegmentationExperiment` / `inner-segments-experiment.json` 记录 `contextOverlapChars`。
- **Ch4 应用（已重跑 preview，无 LLM）**：
  - 4.1 c30：block4 p17–18/1681 → **p16–18/1786**（core 1681 + 重叠 p16 103 字符 + 分隔 2），开头为 “Similar averages of the y- and z-momentum equations (3.22)–(3.24) over the turbulent fluctuations yield” 后接 (4.5)/(4.6)；block3 仍 p13–16/1621（仍含 p16）；block1/2 不变（1485/2149）；4.1 stats overlapBlocks=1, overlapChars=103, totalChars 7041。`previews/.../c30.json` 与两种 HTML 已更新。
  - 4.3 c32：block2 也自然触发（p10–18/1656 → p9–18/1764；重叠 106 字符），验证是通用规则、非 c30 硬编码；其余 Ch4 section 无触发。
- **下游**：`scripts/generate-chapter14-15-block-questions.js` 为带 `overlap` 的块在 block-logic 与 QA cache 文件名加 `__ctx<hash>` tag（hash of 可见 `seg.text`）；下一次生成 block4（以及 4.3 block2 等）会用新 text 并绕过旧 cache，避免旧 1681 结果掩盖新 lead-in。**本次因 workspace LLM 周额度 429 未重跑 LLM**：`block-logic.jsonl` / `section-questions.jsonl` 的 4.1 block4 仍为优化前 1681 文本的生成结果（10/10 gate pass）；block02 文本未变，报告 §II 仍适用。
- **测试/文档**：`tests/workflow/inner-segmenter.test.js` 新增 helper 级测试（重叠/关闭/maxChars cap/核心拼接）；`npm test` **113/113**；`git diff --check` clean；`docs/chapter4-block02-pipeline-report.md` §I.3.4 已把“建议 forward lead-in repair”更新为已实现 overlap 方案与数据；`README.md` 最新 Ch4 段加说明。未改 Lean snapshot、未改 4.1 block-logic/questions 内容、未改 4.1 的 section chain、也未改其他 section 数据。

## 82. Block 02 public-contract 修复、Lean gate 确定性与证据等级加固 (2027-01-01 下午)

- **来源**：用户/评审对 Ch4 block 02 报告提出 5 类问题：(1) Base1 public stem 缺 mean-field extraction（只有 idempotence；Lean 4.2 第 3 条实际要求 `⟨⟨u⟩v′⟩=⟨u⟩⟨v′⟩`），gate 却 3/3 stated；(2) block-logic 漏不可压缩（4.3 h44；QA 才补）；(3) 4.3 semanticReview=blocked，但 gate `derivation_checks.supported_by_lean=true` 混淆 source support/Lean kernel/Lean semantic proof；(4) required-hypothesis 只检查 LLM 自己列出的条目，无 expected-set 对账；(5) generation prompt 严格、gate 宽松（ρ0≠0/differentiability 被判 minor），Base2 也缺一般 Reynolds rules/符号说明。
- **数据修复**（`scripts/repair-ch4-block02-hypotheses.js`，无 LLM）：10 条 block-02 题的 public stem/statement 与 assumptions；Base1 及派生补 mean-field extraction；Base2 及派生补 idempotence/extraction、一般 product-average rule、incompressibility、ρ0≠0、differentiability、f/f*/ρ0/ν 定义（assumptions 统一 6 条）；block 4.1#2 `small_chain.conditions` 5→6（新增不可压缩），step0 补 extraction、step1 明确不可压缩/光滑/导数可交换前提；`leanCoverageWarnings=[]`；同步 c30 mirror、2 条 trap answers/thinking；快照 `docs/ch4-block02-repaired-data.json`。未改 key/answer。
- **Gate 加固**：新增 `src/workflow/services/lean-gate.js`：`expectedHypotheses` 按 used verified equations 全集；`reconcileRequiredHypothesisChecks` 要求每个 expected hypothesis 有 check 行（缺 → `required_hypothesis_unchecked` audit gap，不能 full pass；`applicable:false` 可显式返回）；`stated_in_public:true` 需 `public_evidence` 为 public stem/statement 逐字子串（harness 校验，失败强制 false；material 则 missing_premise fail）；`applySemanticEvidenceRules` 拆 `supported_by_source / kernel_verified_expression / kernel_verified_derivation / semantic_review_status`，仅 `semantic_status=reviewed && semanticReview.status=passed` 才允许 kernel_verified_derivation=true；否则强制 false + semantic gap，整体 pass→pass_with_gaps，不把 source-supported 推导判 fail。`lean-knowledge` 的 gateContext 给 `required_hypotheses` 加稳定 `hypothesis_key`。gate 输出/摘要新增 audit_gaps/semantic_gaps/evidence_complete/required_hypothesis_coverage，去掉了旧 supported_by_lean 默认 true 行为。
- **Prompt 防复发**：`block-logic.md` 加 hidden-condition guardrails（通量形式→不可压缩、幂等≠提出、非零/光滑进 conditions+step）；`block-qa-set.md` 加 “State every clause” 段（idempotence vs extraction、一般 product rule、incompressibility、ρ0≠0、符号名、smoothness）；`lean-math-audit.md` 加 Strict public-contract policy（与 QA 统一：source-unclear 相关条件 missing 即 material；`1/ρ0` 不等于显式 ρ0≠0；仅未使用公式/proof-structure caveat 可跳过，且必须给 applicable:false 行）、要求 hypothesis_key/public_evidence、新 derivation schema 与 coercion 规则。三个 prompt hash 改变，旧 generation/gate cache 下次自动失效。
- **确定性覆盖检查**：`lean-knowledge.leanCoverageWarnings` 对 block small_chain 检查常见物理/数学条件（不可压缩、平均场可提出、零均值、线性、幂等、导数可交换、常系数、可微）是否在 conditions 且 steps/result 提到；generator 写入 `leanCoverageWarnings` + summary 计数；block 02 修复后 warnings=[]。
- **验证**：`npm test` **118/118**（新增 `tests/workflow/lean-gate.test.js` 5 项，覆盖 expected set/漏检查、public_evidence 子串、semantic blocked coercion、combineStatus、coverage warnings；inner-segmenter 7 项）；`git diff --check` clean；确定性检查 10/10 block-02 public 标记齐全，block conditions 含不可压缩，warnings=[]。
- **未完成/限制**：新 gate 对 Base1 的探测因 LLM 不可用（`fetch failed`）失败（gate id `ch4-block02-regate-v2`，未产生新结论）；未重跑 LLM 生成/全 300 项 gate/质量审计。`docs/lean-verification-ch4.md` 的 `ch4-lean-gate-v1` 是修复前记录，已标注历史。Base2 4.3/4.4 semantic gaps 未通过 Lean 重形式化消除，只是正确标记；public_evidence 仍是子串存在性，不是 clause-level 语义证明；expected set 依赖 LLM 的 used 集。详见 `docs/ch4-block02-contract-repair-20270101.md`。

## 83. OpenCode Go 双 key 注册/切换与新 key gate 重跑（2027-01-01 下午）

- **注册**：新 key（`go-2`，fingerprint `ddf4a081aad9…oFAQ`）与旧 key（`go-1`，`af75a85c6018…xV94`）均通过交互式 `opencode auth login opencode-go --method key` 注册进 OpenCode CLI auth（credential IDs：新 `cred_2d1c0e61a001pQQqxggsY4l036` / 旧 `cred_2d1c249eb001827vAZ3AKR4Ygw`；`go-2` active）；同时登记到 gitignored `data/opencode-keys.local.json`。完整 key 未进入 tracked 文件/输出。
- **切换**：新增 `scripts/opencode-key.js`（`list|current|use|register`）；`use go-2` 同步 `.env` `OPENCODE_API_KEY`、`data/models.local.json` 中 4 个 OpenCode 模型（`deepseek-v4.1-flash`、`beam-contributor`、`iceman-contributor-free`、`hy4-flash`）inline key、以及 OpenCode CLI active credential。默认模型保持 `deepseek-v4.1-flash`（`dsf`）；`deepseek-flash` 官方 API key、qwen4、glm-5.3-flash 未动。备份在 `/tmp/ecl-env-before-keyswitch-20270101`、`/tmp/ecl-models-before-keyswitch-20270101.json`。
- **新 key 校验**：注册后仍被 OpenCode 服务端拒绝：带 `x-opencode-session` 的 `POST /inference/go/openai/v1/chat/completions` → 401 `Invalid credential`；`/inference/go/v1/models`、`/inference/go/v1/usage`、`/inference/v1/models`、`/console/api/v1/models` 均 401；`opencode run --model opencode-go/deepseek-v4.1-flash` → provider.auth 401。同 endpoint 旧 key 返回 429 `GoUsageLimitError`（weekly，约 2d 9h 重置），说明请求格式正常、新 key 本身无效/未激活，需在 OpenCode Console 核查（本地注册无法使服务端接受）。
- **新 gate 重跑**：`node scripts/lean-verify-block-questions.js --target-prefixes=4.1 --gate-id=ch4-block02-regate-v3 --question-ids=<block2 10 ids> --concurrency=2 --model=deepseek-v4.1-flash`（snapshot `296de181da3f`，新 prompt `61d38445f395877d`）；结果 **10/10 error，全部 `HTTP 401 Invalid credential`**，无 pass/pass_with_gaps/fail 结论；`gateOk=false`。报告 [lean-verification-ch4-block02-regate-v3.md](lean-verification-ch4-block02-regate-v3.md)。未改回旧 key（旧 key 仍 weekly 429），保留用户要求的 new default；待新 key 在 Console 修复后可直接重跑。
- **未提交 secrets**：`docs/opencode-key-switching.md` 仅记录 label、fingerprint、末 4 位、credential IDs；`.env` / `data/` 仍 ignored。
- **更正（2027-01-01 16:xx）：首次 key 大小写错误 + 正确 key 重跑成功**：首次收到的 key 在 `oc_sk_c8f36f6bdf91_` 后是大写 `R`，该串 401；确认可用的版本同位置为小写 `r`（fingerprint `7317a7156acb…oFAQ`）。已将 `go-2` 的 registry / `.env` / `data/models.local.json` / OpenCode auth 全部更正：新 credential `cred_2d1c9d02c001ZjZVyjGtBtP753`（label `OpenCode Go`，active），旧错误 credential `cred_2d1c0e61a001pQQqxggsY4l036` 已移除；`go-1` 保留（`cred_2d1c249eb001827vAZ3AKR4Ygw`，inactive weekly 429）。正确 key 直接 chat 200（`deepseek-v4.1-flash`，带 `x-opencode-session`）。用正确 key 重跑 **`ch4-block02-regate-v4`**（10 items，snapshot `296de181da3f`，prompt `61d38445f395877d`）：**10/10 `pass_with_gaps`、0 error、0 fail**；`gateOk=true`、`gateStatus=pass_with_gaps`、`coverageComplete=false`；`required_hypothesis_coverage` expected 98 / returned 98 / missing 0 / invalidEvidence 0；`auditGapItems=0`；`semanticGapItems=10`（4.3/4.4 semantic blocked 导致，source-supported 推导按新口径降为 pass_with_gaps，不是 full Lean pass）。报告 [lean-verification-ch4-block02-regate-v4.md](lean-verification-ch4-block02-regate-v4.md)；`regate-v3` 的 10/10 401 是错误大小写历史。另：本轮新 gate 暴露 Base2/派生 public 只给“e.g.”提取示例、未完整写出 `⟨⟨u⟩v′⟩`/`⟨⟨v⟩u′⟩`/`⟨⟨u⟩⟨v⟩⟩`，已在 `repair-ch4-block02-hypotheses.js` 中补全并重跑（所有 10 题 public 均有三条 average-field 属性）。修复 gate evidence 归一化：LaTeX/Unicode（`\langle`/`⟨`、`\rho_0`/`ρ0`、`\neq`/`≠` 等）视作等价。测试数 119。

## 84. Ch3–4 新 Lean gate 全量重跑 → Model Eval → 专属错题报告（2027-01-01 晚）

- **新 gate 全量重跑**：`node scripts/lean-verify-block-questions.js --target-prefixes=3.,4. --gate-id=ch3-4-lean-gate-v1 --concurrency=4 --model=deepseek-v4.1-flash`（prompt `61d38445f395877d`，snapshot `296de181da3f`）。先把 `ch4-block02-regate-v4` 的 10 个 cache 复制到新 gate cache，block02 的 10 题直接跳过；Ch3 190 + Ch4 290 = 480 新调用。重试 error（含提高 maxTokens 到 10000）后：**490 题 = pass 105 / pass_with_gaps 349 / fail 36 / error 0**；gateOk=false、gateStatus=fail、coverageComplete=false；Ch3 fail 12、Ch4 fail 24；fail 以 `missing_premise` 为主（197 个 defect），另有 cited_equation_unknown / overclaim / wrong_expression / unsupported_claim 等。`auditGapItems=125`、`semanticGapItems=371`、required-hypothesis coverage expected 3550 / missing 25 / invalidEvidence 337。**36 个 fail 项是 pre-Lean 数据按严格新合同暴露的真实 public-contract 缺口；本轮按用户指令只重跑并记录，未在 model eval 前修复**（报告 §0 列全；下一轮需修题/补条件并复评）。报告 [lean-verification-ch3-4-v1.md](lean-verification-ch3-4-v1.md)、[ch3-4-lean-gate-v1-summary.json](ch3-4-lean-gate-v1-summary.json)。
- **Model Eval**：`section-ch4-block-qa-eval-v1`（Ch4 180 objective × DS/Qwen4；`--no-ds-analysis=1 --qwen-review=0`）→ DS 143/180=79.4%（37 wrong）、Qwen 136/180=75.6%（44 wrong）、0 error。Ch3 复用 `section-ch1-3-block-qa-eval-v1` 的 114 objective rows（已逐题比对 question/options/key 与当前 Ch3 数据 0 mismatch；TF 前缀规范化后一致），用 `merge-evals.js` 合并为 **`section-ch3-4-block-qa-eval-v1`**（294 objective = 98 TF / 98 SC / 98 MC）：**DS 242/294 = 82.3%（52 wrong），Qwen 219/294 = 74.5%（75 wrong）**；两者都错 34、仅 DS 错 18、仅 Qwen 错 41、两者都对 201。Ch3 DS 15 wrong / Qwen 31 wrong；Ch4 DS 37 / Qwen 44。
- **DS clean-loop 修复**（脚本 `repair-ch3-4-ds-adjudications.js`）：`c32::qb3::base2::mc` 首轮仲裁把正确 option B 误判 false（`P/(ρ0H)=ΩU(L/H)`，ΩU 与 P/(ρ0H) 比值 H/L≪1；key A,B,C 正确，DS A,C 是 model error）→ 修正 DS cache 仲裁；`c36::qb3::base1::tf` 旧题面 “only in limit Δx→0” 过度强（原文 “sometimes may be tolerated”）→ 改写题面/理由去掉 only、保留 sometimes 与极限、key 仍 True；两题在 Ch4/merged eval 的题面或缓存同步更新，重跑 gate（c36 TF 仍 pass）。复跑后 DS `byFault={model:52,question:0,both:0,unclassified:0}`、stale 0、auditIncomplete 0；Qwen Stage 2：**75/75 wrong 确认为 LLM error**（34 reuse DS clean audit + 41 independent），`allLlmErrors=true`、unresolved=0。
- **专属报告**：[ch3-4-wrong-answer-analysis.md](ch3-4-wrong-answer-analysis.md)（中文；含 §0 gate fail 清单、总分/章节/题型/小节准确率、DS/Qwen 错题重叠、DS 归因与错误类型、Qwen 确认、DS/Qwen 全部错题明细、修复记录）。生成脚本 `scripts/render-ch3-4-wrong-answer-report.js`。
- **交给 Model Eval（当前 scope）**：再把 Ch4 eval 合并进既有 current（`section-ch1-3-13-16-block-qa-final-v1` + Ch4 → **`section-ch1-4-13-16-block-qa-final-v1`，1341 objective** = 447 TF / 447 SC / 447 MC）：DS **1090/1341=81.3%**（251 wrong）、Qwen **934/1341=69.6%**（407 wrong）；DS 251/251 model fault、Qwen 407/407 confirmed（174 reuse + 233 independent）。已从 `GET /api/eval/dashboard` 实测：当前显示 **1341 questions / 2 models / 1 current eval**。Ch3–4 eval 仍保留为独立记录；历史 Ch1–3+13–16 评测保留。
- **限制**：36 gate fail 未修，模型评估仍按当前题面跑，不能把 gateOk=false 隐藏；`c32` 仲裁修正和 `c36` 改题是人工/数学审定（不是自动 gate 通过）；Ch4 其余 290 题、Ch3 全量未做本轮 gate 修复；评测仅 two models (DS+Qwen4)，其他 roster 模型未跑。

## 85. Ch3–4 新 gate 修复循环、回归与单 DS 错题报告（2027-01-01 晚）

- **触发**：gate v1 的 36 个 fail（Ch3–4）。先修 gate 口径（`config/prompts/lean-math-audit.md`：formalization caveats 可 `applicable:false`；trap/counterexample 的故意错误公式不得判 `wrong_expression`；真实科学前提仍严格），v2 prompt hash `1ddbf2d36a701c1d`。
- **修复循环**：v1 36 fail → v2 probe 10 fail（修 10 项）→ 全量 v2 又出 11 fail（补 11 项，含 c25 TF/trap、c26 QA、c27 两题、c30 MC/SC、c31 SC、c32 MC、c36 TF/SC）→ 最终全量 v2 **零 fail/error**。全部修复脚本：`scripts/repair-ch3-4-gate-content.js`、`repair-ch3-4-gate-v2-fails.js`、`repair-ch3-4-gate-v2-fails-2.js`；只改公开前提/引用/题面，未改任何 objective key 或选项真值（c23 去掉不支持的 (2.20) 引用；c36 trap 保留故意错误公式作 trap）。
- **最终 gate**：`ch3-4-lean-gate-v2` 490 题 = **102 pass / 387 pass_with_gaps / 1 needs_lean_formalization / 0 fail / 0 error**；`gateOk=true`、`gateStatus=pass_with_coverage_gaps`、`coverageComplete=false`；`auditGapItems=146`、`semanticGapItems=370`、expected 3504 / missing 8 / invalidEvidence 361。唯一 needs 为 `c35::qb3::base2::tf`（leapfrog 无 kernel-verified 4.6 方程，coverage gap，非题面 defect）。报告 [lean-verification-ch3-4.md](lean-verification-ch3-4.md)、summary [ch3-4-lean-gate-summary.json](ch3-4-lean-gate-summary.json)；v1 历史 [lean-verification-ch3-4-v1.md](lean-verification-ch3-4-v1.md)、[ch3-4-lean-gate-v1-summary.json](ch3-4-lean-gate-v1-summary.json)。
- **回归**：`section-ch3-4-fix-eval-v1`（4 题）+ `section-ch3-4-fix-eval-v2`（8 题）按新题面重评 DS/Qwen；`scripts/apply-ch3-4-fix-eval.js` 回写到 Ch1-3、Ch4、Ch3-4、全量 current 结果并重算 summary。最终 Ch3–4：DS 242/294=82.3%（52 wrong）、Qwen 219/294=74.5%（75 wrong）；全量 current：DS 1090/1341=81.3%（251 wrong）、Qwen 934/1341=69.6%（407 wrong）。DS clean audit：Ch3–4 52/52 model fault、full 251/251；Qwen 75/75、407/407 全部确认 LLM error，unconfirmed=0，DS clean gate 通过。Model Eval dashboard 仍为 1341 current objective。
- **单 DS 错题报告**：[ch3-4-ds-wrong-answer-report.md](ch3-4-ds-wrong-answer-report.md)（52 道 DS 错题，逐题含原题/选项、DS 选择、DS reason、审计归因；`scripts/render-ch3-4-ds-wrong-answer-report.js`）；综合错题报告已更新到 gate v2：[ch3-4-wrong-answer-analysis.md](ch3-4-wrong-answer-analysis.md)（§0 gate 已 ok；§11 DS clean-loop；§12 修复循环）。
- **验证**：`npm test` 119/119；`git diff --check` clean；gate v2 `gateOk=true` 已验证；最终工作数据仅本地 ignored。

## 86. 复核意见修订：4.8/4.15/4.23/4.1 修复、MC 逐项 truth 与报告口径（2027-01-01 晚）

- **触发**：用户复核指出 (a) MC 错题以漏选为主、缺总题数分母；(b) 推理与最终答案/选项集合不一致；(c) 模型用外部理论覆盖教材语境；(d) 4.15 Richardson key 缺 Ro~1/定义歧义、4.8 Smagorinsky 审计的“遗漏反对称部分”理由错误、4.23 精度比较缺 stencil、4.1 重复 mean-field 子句、4.36 原始 reasoning/parsed 疑点、4.2 `f_*` 术语疑点。
- **数据/题面修订**（`scripts/repair-ch3-4-followup.js`）：删除 Base1 派生 trap/tf/sc/mc 重复的 pull-out 子句；4.8 改写为“根号内 = S:S、旋转不变”的数学正确陈述（教材原句与公式冲突在 rationale 记录）；4.15 题干写明 raw ratio = Ro·Ri、求 Ri（key B）；4.23 明确比较两点单边差分与对称中心差分（排除任意更宽 stencil）。重评：4.8 DS/Qwen 仍 wrong；4.15 DS/Qwen 转为 correct B；4.23 DS/Qwen 仍 wrong。
- **MC 结构化逐项 truth**：`scripts/evaluate-block-round.js` 对 multiChoice 要求 `option_truth`（每项 truth+reason）和 `answer`，确定性检查 answer == {truth=true}；`reason_key_inconsistency` / `missing_option_truth` 落盘。Ch3–4 98 MC + 5 修订非 MC 重评（`section-ch3-4-followup-eval-v1` + retry）；结果：DS MC 98/98 完整且一致；Qwen 96/98 完整，1 条 `reason_key_inconsistency`（c23 qb1 base1 mc，verdict=correct）、2 条 `missing_option_truth`（c36 qb2 base1 mc、c37 qb6 base1 mc）。report `docs/ch3-4-wrong-answer-analysis.md` §4b 列明。
- **回归结果**：Ch3–4 DS **258/294=87.8%**（36 wrong），Qwen **244/294=83.0%**（50 wrong）；DS wrong 按题型 MC 17 / TF 13 / SC 6（各 98 题，17.3% / 13.3% / 6.1%）。DS clean：36/36 model；Qwen 50/50 confirmed。全量 current 1341：DS **1106/1341=82.5%**（235 wrong）、Qwen **959/1341=71.5%**（382 wrong）；DS 235/235 model、Qwen 382/382 confirmed；dashboard 仍 1341。
- **Gate v2**：follow-up 数据后重跑仍 gateOk=true，102 pass / 387 pass_with_gaps / 1 needs_lean_formalization / 0 fail / 0 error；expected 3502 / missing 8 / invalid 358；auditGapItems 144、semanticGapItems 370。
- **报告/脚本**：`render-ch3-4-wrong-answer-report.js` 增加 MC 一致性表与 fault category 计数（posthoc_reason_final_contradiction 1、option_set_incomplete 11、option_label/component 3、derivation/knowledge 13、other 8）；`render-ch3-4-ds-wrong-answer-report.js` 改为 DS 36 题、补齐题型分母/错误率，明确 wrongReason 是 post-hoc 摘要而非原始 CoT。数据修复：4.1 重复清理（4 题）、4.8/4.15/4.23、c32 MC 仲裁再次校正（cache 修正, 保持 key A,B,C 正确）。
- **更正对上一轮数字的表述**：此前“Ch3–4 DS 52 wrong / Qwen 75 wrong / full 251 & 407”是结构化 MC 重评与 4.8/4.15/4.23 修订前的旧结果；当前有效数字为上文 36/50/235/382。
- **限制**：原始 CoT 未保存，`posthoc_reason_final_contradiction` 仅指 post-hoc 摘录与最终答案矛盾；MC 结构化重评未覆盖 Ch1–2/13–16；Qwen 2 题缺 option_truth；`f_* reciprocal Coriolis parameter` 是教材 c17 原文命名（不是 1/f），本轮澄清但不改题。

## 87. Ch3–4 全部 490 题的 f_* 规范化与变量说明栏（Notation）

- **触发**：用户指出 `c23::qb1::base1::sc` 选项的 `f_*` 显示异常（应为 f 右下角 *），且几乎所有题目的符号未解释，路人无法作答。
- **f_* 修正**：`scripts/add-ch3-4-notation.js` 将 Ch3–4 中 27 题（含 c23 qb1 base1 TF/SC/MC、base2 SC）统一为 `$f_{*}$` 规范 LaTeX，并重写 c23 base1 TF/SC/MC 的题干/选项/理由/假设；当前 raw `f_*` = 0。SC 选项现为 `$f_{*}\,w-f\,v$` / `$f\,u$` / `$-f_{*}u$` / `$f\,v-f_{*}\,w$`，dashboard API 已由 KaTeX 输出 MathML。
- **变量说明栏**：全部 490 条 Ch3–4 生成结果加入 `notation`（Markdown：Notation + Assumptions）、`notationSymbols`、`notationAssumptions`、`assessmentMeta.notation`；490/490 有 notation，438 题有符号定义（均值 5.34 条），52 道概念题仅 assumptions；原有 assumptions 全部公开。mirrors/16 文件同步。
- **UI/API/评测**：`src/workflow/services/evaluation.js` 在 dashboard 返回 `notation` + `notationHtml`；`app.js` 在 wrong card/inspector/matrix 显示 “Notation / 符号说明”；`styles.css` 增加样式；`evaluate-block-round.js` 的 prompt 与结果 rows 携带 notation；本地服务已重启并验证 `/api/eval/dashboard` 返回。
- **回归**：f_* 改动的 14 道 objective + 2 道补前提 TF 重评（`section-ch3-4-notation-eval-v1`、`section-ch3-4-notation-gate-fix-eval-v1`），回写 Ch3-4/Ch4/Ch1-3/full 四个 eval 并重算 summary；DS clean、Qwen review 重跑。最终：Ch3–4 DS **257/294=87.4%**（37 wrong；TF14/SC7/MC16），Qwen **244/294=83.0%**（50 wrong）；全量 1341：DS **1105/1341=82.4%**（236 wrong），Qwen **959/1341=71.5%**（382 wrong）。DS 37/37、236/236 model；Qwen 50/50、382/382 confirmed。MC 一致性：DS 98/98 完整 0 冲突；Qwen 96/98 完整，1 `reason_key_inconsistency` + 2 `missing_option_truth`。
- **Gate v2**：cache key 排除 notation 元数据（不改变数学文本），f_* 改动后重跑并补 c30 qb4 base2 tf、c32 qb4 base2 tf 公开前提；最终 **104 pass / 385 pass_with_gaps / 1 needs_lean_formalization / 0 fail / 0 error**，`gateOk=true`；expected 3493/missing 8/invalid 352；auditGap 141、semanticGap 368。
- **产物**：DS-only 报告 37 题并逐题展示 Notation/Assumptions；分析报告 §11。脚本：`scripts/add-ch3-4-notation.js`、`apply-ch3-4-notation-evals.js`、`apply-ch3-4-notation-gate-fix.js`、`repair-ch3-4-notation-gate-fails.js`。范围：仅 Ch3–4；仅重评 16 道 objective，其他 objective 结果保留原评测（notation 为阅读辅助，不改 key）。

### 87.1 补充：Local Stage Preview 服务端题卡显示 Notation

用户反馈在 “本块 / 仅题面 · 不生成回答 / Thinking” 的题卡看不到符号说明。该页面是 `src/workflow/services/chunk-preview.js` 的**服务端渲染** `renderQuestionCard`（不是 Model Eval API）。已在题干与选项之间加入默认展开的 `<details class="sec-q-notation" open>` “Notation / 符号说明”，对全部题型（QA / trap / TF / SC / MC）生效；样式加入 `chunk-preview.js` 内嵌 CSS。重启本地服务后请求 `/api/local-preview/chunk-preview?book=...&run=section-chunks-review-v1&chunk=...c25` 验证：c25 block 1（用户示例 Q4，c25::qb1::sc）题卡已包含 Notation/Assumptions 与 KaTeX 渲染；c23/c25 预览分别含 20/15 个 Notation 面板。请刷新浏览器页面查看。

## 88. Lean 在 Ch3–4 题目生成与检查中的作用报告（以 DS 错题前三道为例）

新增独立报告 [ch3-4-lean-role-report.md](ch3-4-lean-role-report.md)。核心事实：
- Lean 在流水线中分两层：生成前参考约束（`generate-chapter14-15-block-questions.js --lean-refs=1`，只对 `targetPrefixes=["4."]` 的 Ch4 300 题启用；Ch3 190 题生成时无 Lean 参考），生成后 gate（`lean-verify-block-questions.js`，Ch3–4 全 490 题）。
- DS 错题前三道（3.1 c23 qb1 base1 sc；3.2 c23 qb1 base2 tf；3.3 c23 qb1 base2 sc）全部属于 Ch3（生成于 2026-12-30，早于 snapshot；c23 block-logic 无 `leanRequirements`），因此它们**生成阶段未使用 Lean，仅生成后过 gate**。
- 三题 gate 均为 `pass` / full coverage / 0 defects：3.1 用 verified (3.3)，3.2 用 (3.2)(3.3)(3.4)，3.3 用 (3.2)(3.3)(3.4)；DS 错答仍为 model fault（3.1 model_reasoning_answer_mismatch；3.2/3.3 model_only）。
- 报告还记录 Lean 快照的 kernelVerified 判据与 limitations（(3.2)–(3.4) 是 `def ... ↔ ... := by rfl` 定义性形式化，导数项为 scalar parameters，不等于完整物理推导），以及 Lean 能/不能抓到什么、后续建议与复现命令。

# Project integration audit

> Historical note: this audit describes the pre-standalone integration where the workflow read sibling project modules and state files at runtime. The current runtime bundles the required modules under `src/core/`, moves taxonomy to `data/taxonomy/`, and no longer reads sibling projects. See `docs/standalone-dependency-audit.md` for the current state. This document remains for migration provenance only.

Audit date: 2026-12-19. Scope: `earth-corpus-langraphy` refactor and the sibling scientific projects in the workspace.

Baseline before the refactor: `npm test` in `earth-corpus-langraphy` ran 12 tests, all passing. The legacy six-stage workflow remains in `src/main.js`, `src/graphs/`, `src/adapters/` and the original tests; the new workflow uses `src/cli.js` and `src/workflow/`.

## 1. Projects inspected

| Project | Actual role in the new workflow | Primary interfaces checked |
|---|---|---|
| `md-clean-factual` | Step 1 Markdown cleaning | `scripts/run-file.js`, `server/clean.js`, `server/pipeline` output naming |
| `md-chunks-factual` | Step 2 chapter-aware chunking; source of `KNOWLEDGE_ANALYSIS_PROMPT_EN` and normalization helpers | `server/pipeline.js` `processDocument`, `server/segment.js`, `server/knowledge.js` |
| `chunks-q-factual` | Step 4-2/4-4..4-7 prompts and validators; Step 4-7 basic dedup implementation | `server/prompts.js`, `server/basic-plans.js`, `server/basic-dedup.js`, `server/generation.js`, `server/pipeline.js` |
| `chunks-knowledge-groups` | Reference for cross-chunk relation prompts, but Step 5 is rebuilt around the new task contracts | `server/prompts.js`, `server/cross-chunk-pipeline.js`, `server/outputs.js` |
| `q-a-factual` | Step 7 answer pipeline and answer check | `server/pipeline.js` `runAnswerPipeline`, `server/prompts.js` `ACHECK_PROMPT` |
| `qa-r` | Step 8 thinking generation and Step 9 format validation | `server/pipeline.js` `processFile`, `validateThinkFormat`, `server/prompts.js` |
| `qa-stats` | Taxonomy loading/validation, content types, reference for statistics/classification | `server/taxonomy.js`, `server/rules.js`, `server/classify.js`, `server/stats.js` |
| `wiki-qa` | Overview visual style and Markdown/math rendering helpers | `server/overview.js` (`escapeHtml`, `mdToHtml`, two-column table style) |

No project source was copied into the LangGraph project. The new workflow requires existing modules directly from their project paths or invokes their CLI/API; project paths are configurable.

## 2. Interface mapping

| Workflow function | Source project | Existing interface | Existing product | Planned use | Adjustment / gap |
|---|---|---|---|---|---|
| Step 1 cleaning | `md-clean-factual` | `node scripts/run-file.js <md> --out <dir>` | `<stem>-processed.md`, changes JSON | Direct Adapter call via child process | Confirmed; outputs to the run's `step 01-clean/<runId>/` |
| Step 2 chapter-aware chunking | `md-chunks-factual` | `server/pipeline.js#processDocument` via CLI/Node | `-chunks.jsonl`, chapterPath/headings/sourceRange | Use existing chapter-aware chunker with configured min/max split lengths; normalize rows into the new chunk contract | Confirmed; chunker is hard chapter boundary. Its `targetChunkSize` is recorded as a guide; existing min/max settings drive the actual split |
| Step 3 titles | new workflow | — | — | Deterministic title from chapterPath + headings; no LLM | New logic; reuses existing heading metadata |
| 4-1 knowledge extraction | `md-chunks-factual` | `KNOWLEDGE_ANALYSIS_PROMPT_EN`, `normalizeInventory` | knowledge JSONL | New windowed extraction using the existing prompt; source paragraphs and window offsets are added | New window scheduler and contract; existing prompt retained |
| 4-2 knowledge value judgment | `chunks-q-factual` | `INDIVIDUAL_ASSESSMENT_PROMPT_EN` | eligible/conditional/exclude | Reuse prompt; run per window/knowledge set | Adapter maps dispositions to accepted/rejected |
| 4-3 knowledge format check | new validation layer | — | — | Deterministic checks plus LLM light check | New; existing knowledge normalizer/evidence checks reused as hard checks |
| 4-4 Basic questions | `chunks-q-factual` | `INDIVIDUAL_BASIC_GENERATION_PROMPT_EN`, `basic-plans.js` | basic question rows | Reuse prompt and `buildBasicQuestionPlans`; generate per knowledge point | Existing plan/prompt retained; new record IDs/statuses |
| 4-4 Single questions | `chunks-q-factual` | `INDIVIDUAL_GENERATION_PROMPT_EN` | single-question rows | Reuse prompt per knowledge point | Same |
| 4-5 question value judgment | `chunks-q-factual` | `QCHECK_PROMPT` | keep/reason | Reuse prompt; lightweight check | Existing prompt retained |
| 4-6 question format/leak check | `chunks-q-factual` + new validation | `FORMAT_CHECK_PROMPT`, `formatCheckQuestion`, plus new leakage prompt | format/overlap fields | Deterministic `formatCheckQuestion` + LLM independence/leak checks | New combined validation layer; prompt reuse |
| 4-7 basic dedup | `chunks-q-factual` | `dedupWithinChunk`, `dedupWholeBook` | `excluded`/`excludedBy`/`exclusionReason` | Reuse functions directly on Basic question rows | Only Basic questions; source mapping preserved in new records |
| 5-1 exhaustive pairing | new workflow | — | — | Stable unordered pair keys; title-only LLM screening; no similarity/embedding prefilter | New; old KG screening is not used |
| 5-2 relation variable analysis | new workflow + KG reference | — | — | New prompt over two chunks' accepted knowledge sets | New prompt; old KG Stage 2 prompt was inspected but not copied because its input contract requires old bundle format |
| 5-3 cross-chunk synthesis | new workflow + KG reference | — | — | New prompt using both sides' knowledge and complete source paragraphs | New prompt |
| 5-4 cross knowledge value | new workflow | — | — | New value prompt | New prompt |
| 5-5 cross knowledge format | unified validator | — | — | Deterministic traceability plus LLM check | New |
| 5-6 cross question generation | new workflow + q-factual group prompt reference | `CROSS_DOCUMENT_GROUP_GENERATION_PROMPT_EN` | group question arrays | Reuse prompt shape with cross knowledge plan/inventory/context | Adapter adapted to two chunks and both source texts |
| 5-7 cross question value | `chunks-q-factual` | `QCHECK_PROMPT` | keep/reason | Reuse prompt | Same |
| 5-8 two-chunk necessity | new workflow | — | — | New necessity prompt | New |
| 5-9 cross question format | unified validator | `FORMAT_CHECK_PROMPT` + new leakage prompt | format checks | Reuse + new | New combined validator |
| 6 question classification | `qa-stats` + new prompt | `taxonomy.js` validation, rules, classification architecture | classification JSON | Load/validate taxonomy and content types; per-question LLM classification with up-to-2 L1/L2 contract | qa-stats' own prompt is one top-level subject for its file classifier; new prompt needed to meet the two-subject requirement |
| 6 basic statistics | new workflow + qa-stats reference | — | — | Per-question length/sentence/type stats written incrementally | qa-stats aggregate functions are file-batch oriented; new incremental tracker |
| 7-1 answer generation | `q-a-factual` | `runAnswerPipeline` | `answer_pipeline` + answer | Direct module call per accepted question; retain S1-S4 flow | Confirmed; model settings adapted |
| 7-2 answer format check | `q-a-factual` + new validation | `ACHECK_PROMPT`, new answer-format prompt | score/reasons | Deterministic plus LLM light check with retry | Confirmed prompt plus new format/leak layer |
| 8 thinking generation | `qa-r` | `processFile` | `thinkingPlan`, `thinkingDraft`, `thinkingValidation`, `thinking` | Direct module call per question using one-record files | No CLI; Node API used. Outputs rendered into new QA contract |
| 9 thinking format check | `qa-r` + new validation | `validateThinkFormat`, stage 3 validation | validation object | Hard check and qa-r's existing validation result | Confirmed |
| 10 length statistics | new workflow | — | — | Per-final-QA length stats and charts | New |
| Overview | `wiki-qa` reference | `escapeHtml`, `mdToHtml`, two-column style | `overview*.md` | New book and cross-book overview generators using same HTML table + math-safe rendering approach | Existing overview module is wiki-entry shaped; new renderer required |

## 3. Items requiring new workflow logic (not present in existing projects)

- Chapter-aware chunk contract with stable IDs, complete paragraphs, source char offsets, windows, coverage verification.
- Exhaustive title-only chunk pairing across all books.
- Per-pair dependency scheduling: pair relation waits for both chunk knowledge tasks while other pairs continue.
- Cross-chunk integrated knowledge using two complete source sides.
- Two-chunk necessity judgment.
- Per-question task scheduling into classification, answer, thinking and final statistics.
- Book/cross-book overviews and statistics files (section markers exist; true incremental overview replacement remains a gap).
- Unified model registry, model-role assignments, and global/task prompt configuration.

## 4. Truthful integration status

| Area | Status |
|---|---|
| `md-clean-factual` CLI | Confirmed and executed in the new mock end-to-end tests and the real smoke run |
| `md-chunks-factual` `processDocument` chunker | Confirmed and executed in the new mock end-to-end tests and the real smoke run |
| `md-chunks-factual` knowledge prompt/normalizer | Confirmed exports; windowed Adapter executed with live models in the real smoke run |
| `chunks-q-factual` Basic/Single prompts and validators | Confirmed exports; executed with live models in the real smoke run |
| `chunks-q-factual` basic dedup | Confirmed exports; executed with live models in the real smoke run |
| `q-a-factual` `runAnswerPipeline` | Confirmed export; executed per question with live models in the real smoke run |
| `qa-r` `processFile`/`validateThinkFormat` | Confirmed exports; executed per question with live models in the real smoke run |
| `qa-stats` taxonomy validation/classification | Taxonomy validation reused; per-question two-L1 prompt is new; executed with live models in the real smoke run; qa-stats batch classifier not used directly |
| `wiki-qa` overview style | Markdown/math helpers reused; new overview renderer executed for mock and real runs |
| Full real LLM end-to-end run | One-chunk, 8-final-QA real run recorded in `docs/verification.md`; 39/39 tasks succeeded. Cross-book live generation is not claimed |
| New workflow test suite | 22 tests passing: 12 legacy + 10 workflow (planning, mock e2e, modes/override, retries, runtime dependency graph, LangSmith prompt sync) |
| Cross-book live LLM | Not run live; covered by the two-book mock end-to-end test |

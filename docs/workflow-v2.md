# Nonlinear scientific corpus workflow (scheduler v2)

Date: 2026-12-19. Entry point: `src/cli.js`. This document describes the refactor that replaces the earlier six-stage global chain with a dependency-aware task scheduler. The legacy six-stage chain is still available through `npm run legacy`.

## 1. Why the graph is nonlinear

The workflow is no longer a sequence of six root nodes. The LangGraph graph has:

- one `coordinator` node that asks the file-backed `TaskStore` for runnable tasks;
- five worker targets (`prepWorker`, `knowledgeWorker`, `questionWorker`, `crossWorker`, `qaWorker`);
- one `finalize` node that refreshes overviews/statistics and writes the final run state.

The coordinator returns `Send` objects for currently ready tasks. A worker runs exactly one step handler and returns `{}`; the next coordinator round decides what is ready. There is no global barrier between steps. For example, while one pair is waiting for both of its chunk knowledge tasks, other pairs and all Single questions can already run.

State is intentionally path/status based. The graph state records run metadata, book/step status, indexes of artifact paths and errors. Corpus text is not embedded in the graph state or `run-state.json`.

## 2. Task graph and dependencies

| Task type | Step | Main dependencies | Creates |
|---|---:|---|---|
| `cleanBook` | 1 | none | cleaned Markdown |
| `chunkBook` | 2 | `cleanBook` | chapter-aware raw chunks |
| `titleBook` | 3 | `chunkBook` | titled chunks; `knowledgeChunk`, `questionChunk`, `basicDedupBook` |
| `pairInit` | 5 | all `titleBook` tasks, `depPolicy: all_terminal` | every unordered pair across all chunks and books (`C(N,2)`) |
| `knowledgeChunk` | 4 | `titleBook` | windows, knowledge points, value/format verdicts |
| `questionChunk` | 4 | `knowledgeChunk` | Basic + Single question attempts/verdicts, accepted Single downstream tasks |
| `basicDedupBook` | 4 | all `questionChunk` tasks, `all_terminal` | Basic-only dedup; downstream tasks for kept Basic questions |
| `pairScreen` | 5 | `pairInit` | title-only screening decision; related pairs create `pairRelation` |
| `pairRelation` | 5 | `pairScreen`, both chunk `knowledgeChunk` tasks | relation/variable analysis |
| `crossSynthesis` | 5 | `pairRelation` | cross-chunk knowledge tiers |
| `crossQuestion` | 5 | `crossSynthesis` | cross question, value/necessity/format verdicts, downstream tasks |
| `classifyQuestion` | 6 | question-producing task | classification (max 2 L1 and 2 L2) + basic question statistics |
| `answerQuestion` | 7 | question-producing task | four-stage q-a answer pipeline + format/leak validation |
| `thinkingQuestion` | 8/9 | `answerQuestion` | qa-r prepare/generate, final `<think>` check |
| `finalStatsQuestion` | 10 | `thinkingQuestion`, `classifyQuestion` | length stats and final QA record |

Important semantics:

- `pairInit` uses `all_terminal`: pairing starts only after all titles are available. This is the only global wait in the pairing branch.
- `pairRelation` waits only for the two chunks in that pair. It never waits for unrelated chunks or the whole knowledge stage.
- Basic questions wait for `basicDedupBook`; Single questions can enter classification/answer immediately. Basic downstream tasks are created only for kept Basic questions.
- Cross-book canonical QA is stored in `<outputRoot>/cross-book/langgraphy output/`. It appears in both participating books' cross overviews, but overall statistics count it once.

## 3. Step semantics

### Steps 1-3: preparation

1. `md-clean-factual` cleans each input Markdown file in conservative mode.
2. `md-chunks-factual#processDocument` runs with knowledge extraction disabled. Its hard chapter boundaries and heading metadata are preserved.
3. Titles are deterministic from `chapterPath` + `headingPath`; no LLM is used. The title task also records paragraph IDs/offsets.

### Step 4: single-chunk branch

Per chunk and per knowledge window:

- 4-1 windowed knowledge extraction, reusing the md-chunks-factual knowledge prompt/normalizer;
- 4-2 value judgment (eligible/conditional/exclude);
- 4-3 hard source/format checks plus a light LLM check; retries feed the rejected evidence back;
- 4-4 Basic and Single question generation;
- 4-5 per-question value judgment;
- 4-6 deterministic format checks plus LLM independence and leakage checks;
- 4-7 Basic-only deduplication via chunks-q-factual's dedup functions.

Knowledge windows are complete paragraphs, with configured overlap and a character target. Coverage is checked before a knowledge task is marked complete. The workflow does not split a paragraph to hit a target.

### Step 5: cross-chunk branch

1. Pair every unordered pair of chunks across all books. There is no embedding or similarity pre-filter.
2. Screen each pair from titles only.
3. Wait for both chunks' knowledge tasks.
4. Analyze relations and variables across the two knowledge sets.
5. Synthesize cross-chunk knowledge using both sides' knowledge and complete source paragraphs.
6. Run cross-knowledge value and format/traceability checks.
7. Generate cross-chunk questions using a two-chunk adapted group-question prompt.
8. Run value, two-chunk necessity, and format/leak checks.
9. Accepted cross questions enter the same per-question classification/answer/thinking/final pipeline as Single and kept Basic questions.

### Steps 6-10: per-question pipeline

6. Classification against the loaded taxonomy (content types, up to two L1 and two L2 labels) and basic question statistics.
7. Answer generation through q-a-factual's `runAnswerPipeline` (extract → enhance → answer → correct), followed by answer format/source-leak validation and repair.
8. Thinking generation through qa-r's `processFile` (prepare → generate).
9. Thinking format check, using qa-r's validation and a hard `<think>` structure check.
10. Length statistics, final QA record, per-book/overall statistics and charts.

## 4. File contracts

Book outputs live in:

```text
<outputRoot>/<BookId>/langgraphy output/
  step 01-clean/<runId>/
  step 02-chunking/<runId>/
  step 03-titles/<runId>/
  step 04-knowledge-questions/<runId>/
  step 05-cross-chunk/<runId>/
  step 07-answer/<runId>/
  step 08-thinking/<runId>/
  step 09-thinking-validation/<runId>/
  step 10-final-statistics/<runId>/
  overview.md
  overview-cross-chunks.md
  statistics/statistics.json
  statistics/question-classification.svg
  statistics/question-length.svg
  statistics/answer-length.svg
  statistics/thinking-length.svg
```

Cross-book canonical records live in:

```text
<outputRoot>/cross-book/langgraphy output/
```

Run internals live in:

```text
<outputRoot>/.langgraphy/runs/<runId>/
  manifest.json
  run-state.json
  run.lock
  tasks.json
  cache/
  logs/
  tmp/
  overrides.jsonl        (when overrides are used)
```

Key artifact fields:

| Artifact | Important fields |
|---|---|
| chunk | `chunkId`, `bookId`, `title`, `chapterPath`, `headingPath`, `content`, `paragraphs[]` with paragraph IDs/offsets, `contentHash` |
| knowledge | `knowledgeId`, `windowId`, `chunkId`, `proposition`, `status`, `valueCheck`, `formatCheck`, `sourceParagraphs`, `sourceEvidence` |
| question | `questionId`, `questionType` (`basic`/`single`/`cross`), `canonicalSpaceId`, `bookIds`, `knowledgeTargets`, `sourceParagraphs`, `sourceContexts`, `status`, `businessStatus`, `attempt`, `valueCheck`, `formatCheck`, `classification` |
| pair | stable `pairId`; `chunkAId`, `chunkBId`, `spaceId`; cross-book pairs use the cross-book space |
| cross knowledge | `crossKnowledgeId`, `pairId`, `knowledgeIdsA/B`, `sourceParagraphsA/B`, value/format checks |
| answer | `questionId`, `answer`, `answer_pipeline` (stages 1-4), `answerValidation` |
| thinking | `questionId`, `thinkingPlan`, `thinkingDraft`, `thinkingValidation`, `thinking` |
| final QA | question fields + `answer`, `thinking`, `classification`, `lengthStats`, `status: completed` |

## 5. Models, prompts, taxonomy, cache

- Model registry: defaults in `config/models.json` plus auto-discovery of sibling `server/state.json` files. Model keys are namespaced by project (for example `chunks-q-factual:primary`).
- Role assignments: `config/model-assignments.json` maps each role to `auto` or an explicit model key. `auto` prefers an explicitly configured model over a discovered one and prefers models with an API key.
- API keys are kept in memory and redacted from manifests/run state/CLI output. They are not written to disk by this workflow.
- Prompt overrides: new workflow prompts and override-enabled existing prompts live in `config/prompts/`. `--prompts-dir` adds files on top of that directory. Existing prompts for knowledge extraction/value, Basic/Single/cross question generation, question value and question format can be overridden this way; Basic dedup, the q-a four-stage/check prompts and qa-r's thinking prompts are not overridable through this project.
- Taxonomy: loaded and validated through qa-stats interfaces; the classification prompt enforces the configured label caps.
- LLM cache: keyed by role, prompt, model, temperature, max tokens, and a task-attempt salt. Validation calls bypass the cache so a validation retry can obtain a genuinely different result.

## 6. CLI modes

```bash
node src/cli.js --mode full --input <md|dir> --output-root <dir> [--run-id <id>]
node src/cli.js --mode stage --run-id <id> --output-root <dir> --from-step 7 --to-step 9
node src/cli.js --mode task --run-id <id> --output-root <dir> --node answerQuestion --task-id <id>
node src/cli.js --mode resume --run-id <id> --output-root <dir>
node src/cli.js --mode inspect --run-id <id> --output-root <dir>
node src/cli.js --list-models
```

For `stage`, `task`, `resume` and `inspect`, missing run details (inputs, chunking, knowledge, taxonomy) are restored from the run manifest. Model objects are intentionally not restored from the redacted manifest; supply current model configuration or rely on auto-discovery. This avoids writing secrets into the manifest.

`--mode node` is accepted as an alias for `task`. `--stage 1-3` is shorthand for `--from-step 1 --to-step 3`.

## 7. Artifact override

`--override <kind>=<file>` accepts JSON or JSONL and supports:

- `chunks`
- `knowledge`
- `questions`
- `answers`

The merge is keyed by `chunkId`, `knowledgeId`, `questionId`/`id`. After merging, only related downstream tasks are reset. Existing obsolete downstream records and tasks are removed so that a rerun does not leave stale accepted QA or orphan tasks. Examples:

- replacing a chunk refreshes its knowledge, questions, answers, thinking, final QA and affected pair data;
- replacing knowledge refreshes questions, pair relations, cross knowledge, cross questions and downstream QA for that chunk, while unrelated chunks keep their task attempts;
- replacing a question keeps the question record and resets classification/answer/thinking/final for that question;
- replacing an answer resets thinking/final for that question.

This is a targeted invalidation path, not a generic provenance graph over every possible edit.

## 8. Test scope

`npm test` runs 20 tests:

- 12 legacy tests for the original six-stage workflow;
- 8 new tests covering unit behavior, a two-book mock LLM end-to-end run, stage/task/resume/override modes, and validation retry/value rejection.

The mock run covers cross-book pairing, all question strategies, Basic-only dedup, cross knowledge/questions, per-question answers/thinking, overviews and statistics. A separate small real LLM run is recorded in `docs/verification.md`.

## 9. Known gaps

- The overview generator embeds stable chunk/pair markers, but it currently rebuilds the overview Markdown from artifacts on refresh. True section-level in-place replacement is not implemented.
- Statistics are correct and avoid cross-book double counting, but they recompute from artifact files rather than updating counters incrementally.
- `TaskStore` rewrites `tasks.json` on mutations. Exhaustive pairing is intentionally unbounded by similarity; very large corpora will need a more scalable task store or deferred persistence.
- `stage`/`task` mode resets task state and reruns the selected handlers, but it does not perform the artifact-cleanup pass that `--override` does. Rerunning steps that regenerate knowledge/question/pair IDs can therefore leave old records in the append-only artifact files; for re-extraction, re-chunking or re-pairing, prefer a new run or the `chunks`/`knowledge` override path. The artifact-cleanup guarantee is currently scoped to `--override`.
- The overlap/independent format checks are LLM-based plus deterministic checks; they are not a formal verification.
- The q-a and qa-r internal prompt files are not overridable through this project's `--prompts-dir`; edit those sibling projects or extend the adapter if their prompts must change.
- Custom model credentials are deliberately not persisted in the run manifest. Resuming a run with custom models requires supplying model configuration again; auto-discovery is the zero-config path.
- The real LLM verification used a one-chunk synthetic book (8 final QA). Real cross-book generation was exercised with the mock server, not with live models.

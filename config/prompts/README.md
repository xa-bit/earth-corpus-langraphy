# Prompt configuration

New workflow prompts are stored here as Markdown files. They are loaded by role name (file name without `.md`), and include `{{placeholders}}` that the workflow fills before the LLM call.

Runtime prompt overrides are written to `data/prompts/` (ignored by Git) by the Web Prompt Manager or placed there manually. An explicit `--prompts-dir` is merged on top of both directories.

The following prompts are new for the refactored workflow:

| File | Role |
|---|---|
| `book-framework.md` | Step 3-1a purpose-driven global logic steps, merged chapter roles and section logic |
| `book-chunk-roles.md` | Step 3-1b bounded per-chunk role and main-thread batches with exact coverage |
| `chunk-logic-map.md` | Step 4-1a source-grounded chunk narrative logic over `buildWindows` starting-paragraph segments |
| `logic-question-family.md` | Step 4-2 narrative four-type set (QA / true-false / single choice / multiple choice) over chunk segments |
| `logic-question-family-check.md` | Step 4-3 four-type set scientific, construction and leakage audit |
| `pair-screening.md` | Step 5-1 title-only pair screening |
| `relation-variables.md` | Step 5-2 relation / variable analysis |
| `cross-synthesis.md` | Step 5-3 integrated knowledge synthesis |
| `cross-knowledge-value.md` | Step 5-4 cross knowledge value judgment |
| `cross-knowledge-format.md` | Step 5-5 cross knowledge format/traceability check |
| `question-leakage.md` | Step 4-6 / 5-9 question leakage and copying check |
| `knowledge-format.md` | Step 4-3 knowledge format/source check |
| `cross-necessity.md` | Step 5-8 two-chunk necessity check |
| `answer-format.md` | Step 7-2 answer format/source-leakage check |
| `answer-repair.md` | Step 7-2 repair after a failed answer validation |
| `classification.md` | Step 6 discipline classification |
| `wrong-answer-reason.md` | Eval stage, only after a wrong objective answer: 1–2 sentence summary of the reasoning that led to the wrong choice (answer prompts never request a reason) |
| `qwen-wrong-answer-confirm.md` | Stage-2 wrong-answer confirmation (after the DS clean gate): DeepSeek independently verifies whether each Qwen wrong answer is an LLM error or exposes a question/key defect |
| `lean-math-audit.md` | Post-generation Lean math gate (textbook-lean): checks expressions, public-stem preconditions (including `required_hypotheses` / `source_unclear_hypotheses` via `required_hypothesis_checks`), derivations and keys against kernel-verified equations |

The following mature prompts are loaded from the migrated bundled modules and can be overridden by a file with the corresponding override key:

| Override file | Replaces | Bundled prompt source |
|---|---|---|
| `knowledge-extraction.md` | Step 4-1 knowledge extraction | `src/core/chunking/server/knowledge.js` (`KNOWLEDGE_ANALYSIS_PROMPT_EN`) |
| `knowledge-value.md` | Step 4-2 knowledge value | `src/core/questions/server/prompts.js` (`INDIVIDUAL_ASSESSMENT_PROMPT_EN`) |
| `question-basic.md` | Step 4-4 Basic generation | `src/core/questions/server/prompts.js` (`INDIVIDUAL_BASIC_GENERATION_PROMPT_EN`) |
| `question-single.md` | Step 4-4 Single generation | `src/core/questions/server/prompts.js` (`INDIVIDUAL_GENERATION_PROMPT_EN`) |
| `question-counterexample.md` | Step 4-4 counterexample Single generation | `src/core/questions/server/prompts.js` (`COUNTEREXAMPLE_GENERATION_PROMPT_EN`) |
| `question-counterexample-check.md` | Step 4-5 counterexample construction check | `src/core/questions/server/prompts.js` (`COUNTEREXAMPLE_CHECK_PROMPT`) |
| `question-cross.md` | Step 5-6 cross question generation | `src/core/questions/server/prompts.js` (`CROSS_DOCUMENT_GROUP_GENERATION_PROMPT_EN`) |
| `question-value.md` | Step 4-5 / 5-7 question value | `src/core/questions/server/prompts.js` (`QCHECK_PROMPT`) |
| `question-format.md` | Step 4-6 / 5-9 format/independence | `src/core/questions/server/prompts.js` (`FORMAT_CHECK_PROMPT`) |
| `counterexample-answer-check.md` | Step 7-2 counterexample answer detection judgment | `src/core/answers/server/prompts.js` (`COUNTEREXAMPLE_ANSWER_CHECK_PROMPT`) |

Override files use the same placeholders as the built-in prompt they replace. If no override file exists, the built-in prompt is used. `--prompts-dir` adds files on top of this directory and `data/prompts/` rather than replacing them, so the bundled defaults remain available.

Not overridable through this directory:

- Basic-question deduplication (the chunk/whole-book prompts inside `src/core/questions/server/basic-dedup.js`);
- the four-stage q-a answer pipeline and `ACHECK_PROMPT` inside `src/core/answers/server/`;
- the qa-r `thinking_prepare` / `thinking_generate` / `thinking_validate` prompts inside `src/core/thinking/`.

The Web Prompt Manager shows those as read-only. The prompt hashes for the answer check and repair prompts are recorded in the manifest as `answer-check` and `answer-repair`.

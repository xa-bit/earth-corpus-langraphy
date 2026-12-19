# Prompt configuration

New workflow prompts are stored here as Markdown files. They are loaded by role name (file name without `.md`), and include `{{placeholders}}` that the workflow fills before the LLM call.

The following prompts are new for the refactored workflow:

| File | Role |
|---|---|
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

The following mature prompts are loaded from the existing projects and can be overridden by a file with the corresponding override key:

| Override file | Replaces | Source project prompt |
|---|---|---|
| `knowledge-extraction.md` | Step 4-1 knowledge extraction | `md-chunks-factual/server/knowledge.js` (`KNOWLEDGE_ANALYSIS_PROMPT_EN`) |
| `knowledge-value.md` | Step 4-2 knowledge value | `chunks-q-factual/server/prompts.js` (`INDIVIDUAL_ASSESSMENT_PROMPT_EN`) |
| `question-basic.md` | Step 4-4 Basic generation | `chunks-q-factual/server/prompts.js` (`INDIVIDUAL_BASIC_GENERATION_PROMPT_EN`) |
| `question-single.md` | Step 4-4 Single generation | `chunks-q-factual/server/prompts.js` (`INDIVIDUAL_GENERATION_PROMPT_EN`) |
| `question-cross.md` | Step 5-6 cross question generation | `chunks-q-factual/server/prompts.js` (`CROSS_DOCUMENT_GROUP_GENERATION_PROMPT_EN`) |
| `question-value.md` | Step 4-5 / 5-7 question value | `chunks-q-factual/server/prompts.js` (`QCHECK_PROMPT`) |
| `question-format.md` | Step 4-6 / 5-9 format/independence | `chunks-q-factual/server/prompts.js` (`FORMAT_CHECK_PROMPT`) |

Override files use the same placeholders as the built-in prompt they replace. If no override file exists, the built-in prompt is used. `--prompts-dir` adds files on top of this directory rather than replacing it, so the new-workflow defaults remain available.

Not overridable through this directory:

- Basic-question deduplication (the chunk/whole-book prompts inside `chunks-q-factual/server/basic-dedup.js`);
- the four-stage q-a answer pipeline and `ACHECK_PROMPT` inside `q-a-factual`;
- the qa-r `thinking_prepare` / `thinking_generate` / `thinking_validate` prompts.

Change those in their source projects if needed. The prompt hashes for the answer check and repair prompts are recorded in the manifest as `answer-check` and `answer-repair`.

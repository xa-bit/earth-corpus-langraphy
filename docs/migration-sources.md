# Migration sources

Date: 2026-12-19. All migrated source files remain under this repository's `src/core/` tree and are called directly by the new workflow.

## Source projects

| Function | Original project | Original path | Current path | Migration method | Modified? |
|---|---|---|---|---|---|
| Markdown cleaning | md-clean-factual 2.0.0 (`0f51252`, MIT) | `scripts/run-file.js`, `server/clean.js`, `server/preview.js`, `server/changes.js`, related server modules | `src/core/markdown/service.js`, `src/core/markdown/server/` | Copied MIT modules; added direct-call service around the old CLI file operations | Yes: direct Node API; no child process |
| Chapter-aware chunking | md-chunks-factual 1.0.0 (`f37d031`, MIT) | `server/pipeline.js`, `state.js`, `docpipe.js`, `segment.js`, `split-markdown/**`, related modules | `src/core/chunking/server/` | Copied; workflow requires pipeline/state directly | Yes: workflow settings are passed by `src/workflow/stages/prep.js`; knowledge extraction disabled there |
| Knowledge extraction prompt/normalizer | md-chunks-factual 1.0.0 (`f37d031`, MIT) | `server/knowledge.js` | `src/core/chunking/server/knowledge.js` | Copied | No prompt rewrite; workflow windowing is new |
| Knowledge value / Basic / Single / Cross prompts | chunks-q-factual 1.0.0 (`f54a5a3`, MIT) | `server/prompts.js` | `src/core/questions/server/prompts.js` | Copied | No prompt rewrite |
| Basic question plans | chunks-q-factual 1.0.0 (`f54a5a3`, MIT) | `server/basic-plans.js` | `src/core/questions/server/basic-plans.js` | Copied | No |
| Basic-only dedup | chunks-q-factual 1.0.0 (`f54a5a3`, MIT) | `server/basic-dedup.js` | `src/core/questions/server/basic-dedup.js` | Copied | No |
| Answer four-stage pipeline | q-a-factual 1.0.0 (`64f7c27`, MIT) | `server/pipeline.js`, `llm.js`, `prompts.js`, `refs.js`, `report.js`, `scanner.js`, `selfcorrect.js`, `selfcheck-prompt.md`, `prompts.md` | `src/core/answers/server/`, `src/core/answers/prompts.md` | Copied; prompt asset paths preserved by directory layout | Yes: unused Web entrypoint/state files removed |
| Thinking pipeline | qa-r 1.0.0 (MIT; no Git metadata in workspace) | `server/pipeline.js`, `llm.js`, `prompts.js`, `scanner.js`, `thinking-report.js`, `prompts.md` | `src/core/thinking/server/`, `src/core/thinking/prompts.md` | Copied; prompt asset path preserved | Yes: unused Web entrypoint/state files removed |
| Taxonomy validation / fallback | qa-stats 1.0.0 (`7f5ac46`, MIT) | `server/taxonomy.js` and LLM/prompt utility deps | `src/core/classification/server/` | Copied; preset directory redirected to local data | Yes: `PRESETS_DIR` points to `data/taxonomy` |
| Taxonomy data | qa-stats 1.0.0 (`7f5ac46`, MIT) | `presets/taxonomy-mainstream.json`, `presets/content-types.json` | `data/taxonomy/` | Copied unchanged | No |
| Overview/math helpers | wiki-qa 1.0.0 (`d983875`, MIT) | `server/overview.js`, `format.js`, `math.js`, `paragraphs.js`, `questions.js`, `vendor/katex` | `src/core/overview/server/`, `src/core/overview/vendor/katex/` | Copied | No |
| Cross-chunk relation/synthesis/question prompts | New workflow design; `chunks-knowledge-groups` inspected for reference only | — | `config/prompts/` and `src/workflow/stages/cross.js` | New prompts and contracts for exhaustive title-only pairing and per-pair source synthesis | New |
| Model definitions | q-a-factual / qa-r / chunks-q-factual / md-chunks-factual / wiki-qa state definitions | `server/state.json` (no keys copied) | `config/models.json` | Migrated model endpoints/model IDs/temperatures; keys replaced by env names | Yes: no secrets; local registry |

## Prompt provenance

- The original q-a and qa-r `prompts.md` assets are preserved with their source copies.
- The md-chunks and chunks-q prompt constants are preserved inside the migrated modules.
- New workflow prompt files are in `config/prompts/`.
- User overrides are supported through `data/prompts/` and `--prompts-dir`.

## License and attribution

All seven source packages declare `MIT` in their `package.json`. `md-clean-factual` also ships a `LICENSE` file, copied to `src/core/markdown/LICENSE`. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for package attribution and the MIT license text.

The source copies were made from the local workspace snapshots listed above. No sibling package is required at runtime; the copies under `src/core/` are now part of this repository.

# 现有项目接口勘查记录

本文件记录本次编写 `earth-corpus-langraphy` 时，从当前工作区现有项目源码/README 中确认的调用入口和文件契约。这里只记录事实与未决项，不修改任何现有项目。

## 1. 工作区项目名与默认映射

任务名称与当前目录的对应关系：

| 任务中的名称 | 当前工作区实际目录 | 说明 |
|---|---|---|
| `md-clean` | `md-clean-factual`（另有 `md-clean` 期刊论文版） | 默认使用 factual 版，适配 `chunks-q-factual` 链路 |
| `md-chunks` | `md-chunks-factual`（无同名 `md-chunks`） | factual 切分 + 可选知识提取 |
| `chunks-knowledge-group` | `chunks-knowledge-groups` | 复数目录名 |
| `chunks-q-factual` | `chunks-q-factual` | 同名 |
| `q-a` | `q-a-factual` | q-a 的 factual 版 |
| `qa-thinking` | `qa-r`（无 `qa-thinking` 目录） | qa-r 生成三阶段 thinking 与 `<think>` |

默认路径在 `config/projects.js` 中；路径均可覆盖。

## 2. 确认的 CLI / API

### md-clean-factual

- 入口：`scripts/run-file.js`
- 用法：`node scripts/run-file.js <input.md> [--out <dir>] [--mode conservative|legacy]`
- 输出：`<out>/<stem>-cleaned/<stem>-processed.md`
- 同时输出：`<stem>-changes.md`、`<stem>-changes.json`、`<stem>-preview.html`
- 注意：`run-file.js` 在保真校验失败时仍可能以 0 退出；Adapter 检查 `changes.json` 的 `validation.ok`。
- 默认模式：`conservative`。

### md-chunks-factual

- 切分入口：`scripts/run-files.js`
- 用法：`node scripts/run-files.js <md 或 -chunks.jsonl...> --out <dir> [--force] [--limit N] [--knowledge] [--knowledge-point-length N]`
- 切分输出目录：`<out>/md-chunks-factual/`
- 切分产物：`<stem>-chunks.jsonl`、`<stem>-chunks.md`、`<stem>-resources.json`、`<stem>-refs.json`、`<stem>-chunks-meta.json`
- 知识提取入口：`scripts/run-knowledge.js <stem>-chunks.jsonl [--out <dir>] [--force] [--knowledge-point-length N]`
- 知识提取输出：`<dir>/<stem>-knowledge.jsonl`，过程量在 `<stem>-knowledge/` 或合并进 chunks 目录
- 模型配置：`server/state.json`；`KNOWLEDGE_API_KEY` / `DEEPSEEK_API_KEY` 可覆盖知识提取 key
- 注意事项：`run-files.js --knowledge` 把知识提取异常捕获后只打印，仍可能以 0 退出；因此流水线 Adapter 拆成两次调用并检查最终文件。

### chunks-knowledge-groups

- 当前下游 `chunks-q-factual` 消费的知识群文件契约是 `<groups.jsonl>`（关系中也可给 `relations.jsonl`）。
- 兼容模式 CLI：`scripts/run-knowledge-groups.js --mode within-document --input <stem>-knowledge.jsonl --out <dir> [--run-name <name>] [--force]`
- 产物：`groups.jsonl`、`relations.jsonl`、`candidates.jsonl`、`manifest.json`、`statistics.json`、`review.md`、`audit.md`、`meta.json`、`review-state.json`
- 主流程 CLI：
  - `scripts/run-chunk-pairing.js --mode ... --input <stem>-chunk-knowledge.jsonl ... --out <dir>`
  - `scripts/run-cross-chunk.js --stage1 <chunk-pairing 目录> --input <stem>-knowledge.jsonl ... --out <dir>`
  - 主流程产物：`chunk-pairing/` 与 `cross-chunk-synthesis/qualified-knowledge.jsonl`
- **未解决**：`qualified-knowledge.jsonl` 没有在 `chunks-q-factual` 中确认的消费入口；目前 `chunks-q-factual --groups` 期望 groups 格式。因此本流水线使用兼容模式，并保留主导流程为后续 TODO。

### chunks-q-factual

- 入口：`scripts/run-questions.js`
- 单教材模式：

```bash
node scripts/run-questions.js --mode single \
  --chunks <stem>-chunks.jsonl --knowledge <stem>-knowledge.jsonl \
  [--groups groups.jsonl] [--relations relations.jsonl] \
  --out <dir> --run <runName> [--force] [--only ...] [--only-chunks ...]
```

- 输出（`<out>/<run>-*` 命名）：`<run>-q.jsonl`（保留的问题）、`<run>-q-all.jsonl`、`<run>-q-plan.jsonl`、`<run>-q-stats.json`、`<run>-q-review.md`、`<run>-q-browse.md`、`<run>-q-status.md`、`<run>-q-audit.md`、`<run>-q-audit.json`、`<run>-q-meta.json`、`<run>-q-refs.json`
- 模型配置：CLI 通过 `DEEPSEEK_API_KEY` 或兄弟项目 state 解析；`server/state.json` 也有配置。
- 人工审阅：生成后可能是 `awaiting_manual_review`；流水线不改写其审阅状态。
- 跨教材模式：`--mode cross --doc <chunks>:<knowledge> ... --groups cross-groups.jsonl`。已确认 CLI 存在，但本次未接入（需要多文档输入）。 

### q-a-factual

- 入口：`scripts/run-files.js`
- 用法：`node scripts/run-files.js <-q.jsonl 文件...> --out <输出目录> [--force] [--limit N]`
- 输出：`<out>/<stem>-qa/<stem>-qa.jsonl`、`<stem>-qa-meta.json`、`<stem>-qa-report.md`、可能的 `-qa-list.md`、`-qa-compare.jsonl`、`-qa-self-check-correction.md`
- 模型配置：`server/state.json`
- 产出的 `-qa.jsonl` 保留上层 ID 与 `references`、`eval`、`qCheck`、`answer_pipeline` 等，但不保留 `knowledgeTargets/sourceContexts`（q-factual 的答题步骤本身未透传这些字段）。

### qa-r（qa-thinking 的实际实现）

- 无 CLI。`server/pipeline.js` 导出 `processFile({ entry, settings, log, stop })`。
- `entry` 需要 `stem`、`qaPath`、`outDir`，可选 `qFile`（用于补齐 chunkContent）。
- `settings` 来自 `server/state.js` 的 `loadState()` / `sanitizeSettings()`。
- 输出：`<outDir>/<stem>-qa-r.jsonl`、`<stem>-qa-r-meta.json`、`<stem>-qa-r-report.md`（及英文报告）。
- 最终行含 `thinkingPlan`、`thinkingDraft`、`thinkingValidation`、`thinking`；`thinking` 保留完整 `<think>...</think>`。
- `qa-r` 既有字段透传逻辑只保留它自己的白名单字段，不保留 `knowledgeTargets` 等上游字段；因此本流水线在 `-qa-r.jsonl` 之外增加可选 `-final-qa.jsonl` 透传补齐。

## 3. 检查中发现但未改变的既有行为

- 六个项目各自维护 `server/state.json`（含模型 endpoint/key），与流水线配置分离；本次没有迁移、复制或重写这些配置。
- `md-chunks-factual/server/state.json` 当前可能含 `force` 等本地设置；流水线的 `--force` 只是额外传入 CLI 选项，不会重置项目自己的设置。
- `chunks-q-factual` 的问题生成可通过 `--only-chunks` / `--only` 做小范围生成，但流水线 Adapter 首版未暴露这些参数；可后续扩展 stageOptions。
- 所有现有项目入口都通过 `child_process` 子进程调用，除了 `qa-r` 的 helper 也通过子进程加载它的 Node API。这样项目内部异常不会污染流水线进程状态。
# Historical note

> This file documents the interfaces of the original sibling projects as inspected before the standalone migration. The current workflow uses bundled modules under `src/core/` and does not require the sibling directories at runtime. See `docs/standalone-dependency-audit.md` and `docs/migration-sources.md`.

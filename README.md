# earth-corpus-langraphy

**基于 LangGraph.js 的非线性科学语料生产工作流。**

GitHub: <https://github.com/xa-bit/earth-corpus-langraphy>

本项目从一个或多个已经转换好的 Markdown 文件开始，用 LangGraph.js 调度一个带依赖关系的任务图，完成：

1. Markdown 清洗；
2. 章节优先切块；
3. 根据章节/节标题确定 chunk 标题；
4. 单 chunk 分支：窗口化知识提取 → 价值判断 → 格式/来源检查 → Basic + Single 问题生成 → 问题价值/格式/泄漏检查 → Basic 专属去重；
5. 跨 chunk 分支：所有 chunk 的两两配对 → 标题级筛选 → 等待该 pair 两侧知识任务 → 关系/变量分析 → 跨 chunk 综合 → 价值/格式检查 → 跨 chunk 问题 → 价值/必要性/格式检查；
6. 问题分类（最多 2 个 L1、2 个 L2）与基础统计；
7. 逐题 Answer 生成；
8. 逐题 Thinking 生成；
9. Thinking 格式检查；
10. Final QA 长度统计、统计图表、两栏/三栏 overview、总体统计。

核心变化是：**不再把六个阶段串成一条全局顺序链**。工作流会根据任务依赖决定哪些任务可以立即执行；一个跨 chunk pair 只等待它自己的两个知识任务，Basic 问题只等待 Basic 去重，Single 问题在通过检查后立即进入逐题链路。

![earth-corpus-langraphy scheduler v2 workflow](docs/workflow.png)

- 新流程图：`docs/workflow.png`（SVG 源图：`docs/workflow.svg`）
- 旧六阶段流程图保留为：`docs/workflow-v1.png`、`docs/workflow-v1.svg`
- 架构、契约、CLI 与缺口详解：`docs/workflow-v2.md`
- 真实运行与测试记录：`docs/verification.md`
- 工作区项目接口审计：`docs/project-integration-audit.md`

> 重要说明：`qa-thinking` 在工作区中不存在；实际负责 thinking 三阶段生成与校验的是 `qa-r`。本项目的 factual 链路默认使用 `md-clean-factual`、`md-chunks-factual`、`q-a-factual`，以及 `chunks-q-factual`、`qa-r`、`qa-stats`、`wiki-qa` 的既有接口。

## 1. 快速开始

要求 Node.js >= 20；当前验证环境为 Node.js 24.21.0、LangGraph.js 1.8.1。

```bash
cd earth-corpus-langraphy
npm install

# 查看 CLI 帮助、步骤和任务类型
node src/cli.js --help

# 查看发现到的模型与角色分配（密钥不会输出）
node src/cli.js --list-models

# 运行完整工作流
node src/cli.js --mode full \
  --input "/path/to/converted/Book A.md" \
  --output-root "/path/to/output-root" \
  --run-id my-run-001

# 机器可读输出
node src/cli.js --mode full \
  --input "/path/to/converted/Book A.md" \
  --output-root "/path/to/output-root" \
  --json

# 重新生成流程图（SVG + PNG；存在 Chrome/Chromium 时）
npm run diagram
```

`--output-root` 下必须已经存在与 Markdown 文件同名的书目录，例如：

```text
/path/to/output-root/
  Book A/
  Book B/
```

也可以传 `--create-missing-book-dirs` 让工作流创建缺失的目录。一个输入文件对应一个 `bookId`（文件 stem）。

## 2. CLI 模式

```bash
# 全量运行
node src/cli.js --mode full --input <md|dir> --output-root <dir> [--run-id <id>]

# 从已有 run 的指定步骤区间运行（可先只跑某几步）
node src/cli.js --mode stage --run-id <id> --output-root <dir> --from-step 7 --to-step 9

# 只跑某个任务类型或具体任务
node src/cli.js --mode task --run-id <id> --output-root <dir> --node answerQuestion
node src/cli.js --mode task --run-id <id> --output-root <dir> --node answerQuestion --task-id <task-id>

# 恢复：重置 failed/blocked 任务后继续
node src/cli.js --mode resume --run-id <id> --output-root <dir>

# 查看 run 状态和失败任务
node src/cli.js --mode inspect --run-id <id> --output-root <dir>

# 修改中间产物后只重跑相关下游
node src/cli.js --mode resume --run-id <id> --output-root <dir> \
  --override knowledge=edited-knowledge.jsonl

# 标题筛选/步骤区间简写
node src/cli.js --mode stage --run-id <id> --output-root <dir> --stage 4-5
```

`stage`、`task`、`resume`、`inspect` 模式会从 run 的 `manifest.json` 恢复输入、切块参数、知识参数、分类法和步骤配置，因此通常不需要再次提供 `--input`。**模型对象不会从脱敏后的 manifest 恢复**：继续使用自定义模型时请重新提供模型配置，或者让模型自动发现机制读取兄弟项目的 `server/state.json`。

完整任务类型：

```text
cleanBook, chunkBook, titleBook, pairInit,
knowledgeChunk, questionChunk, basicDedupBook,
pairScreen, pairRelation, crossSynthesis, crossQuestion,
classifyQuestion, answerQuestion, thinkingQuestion, finalStatsQuestion
```

## 3. 架构：调度器 + 任务存储

LangGraph 图包含：

- `coordinator`：读取 `TaskStore`，调用 `nextReady()` 选出可运行任务，按并发上限派发；
- 五类 worker 节点：`prepWorker`、`knowledgeWorker`、`questionWorker`、`crossWorker`、`qaWorker`；
- `finalize`：刷新 overview/statistics，写入最终 run state。

coordinator 用 LangGraph `Send` 分派任务。worker 执行一个 step handler 后返回，下一轮 coordinator 再决定后续任务。任务依赖、重试次数、失败/阻塞状态、运行锁、任务结果和恢复信息都存在文件型 `TaskStore` 中。

关键调度语义：

- `pairInit` 依赖所有 `titleBook`，`depPolicy: all_terminal`；
- `pairRelation` 依赖 `pairScreen` 和该 pair 两侧的 `knowledgeChunk`；
- Basic 问题下游任务由 `basicDedupBook` 创建；
- Single 问题通过检查后立即进入分类/答案链路；
- 跨 chunk 问题与 Single/Basic 问题共用分类、Answer、Thinking、Final QA 任务；
- 跨书 QA 只存一份，放在 `cross-book` 空间。

## 4. 输出目录与数据契约

单书输出：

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

跨书规范记录：

```text
<outputRoot>/cross-book/langgraphy output/
```

运行状态、任务、缓存和锁：

```text
<outputRoot>/.langgraphy/runs/<runId>/
  manifest.json
  run-state.json
  tasks.json
  run.lock
  cache/
  logs/
  tmp/
  overrides.jsonl
```

主要产物：

| 文件/目录 | 内容 |
|---|---|
| `step 03-titles/<runId>/chunks.jsonl` | chunk、标题、章节路径、段落与字符偏移 |
| `step 04-knowledge-questions/<runId>/knowledge.jsonl` | 窗口知识点、价值/格式结论、原句证据 |
| `step 04-knowledge-questions/<runId>/questions.jsonl` | Basic/Single 问题尝试、去重、分类、来源段落 |
| `step 05-cross-chunk/<runId>/pairs.jsonl` | 穷举 pair 列表（含跨书） |
| `step 05-cross-chunk/<runId>/pair-relations.jsonl` | 关系/变量分析 |
| `step 05-cross-chunk/<runId>/cross-knowledge.jsonl` | 跨 chunk 知识点 |
| `step 05-cross-chunk/<runId>/cross-questions.jsonl` | 跨 chunk 问题 |
| `step 07-answer/<runId>/answers.jsonl` | Answer 与 q-a 四阶段 `answer_pipeline` |
| `step 08-thinking/<runId>/thinking.jsonl` | qa-r prepare/generate 结果 |
| `step 10-final-statistics/<runId>/final-qa.jsonl` | Final QA：answer、thinking、classification、lengthStats、来源 |
| `overview.md` | 两栏：原文 ↔ 知识/问题/答案/thinking |
| `overview-cross-chunks.md` | 三栏：chunk A 原文 ↔ chunk B 原文 ↔ 跨 chunk 结果 |
| `statistics/*.json`、`*.svg` | 单书统计与图表 |
| `<outputRoot>/overall-statistics.md/.json/.svg` | 总体统计 |

所有 overview 中的 Markdown 数学公式通过 wiki-qa 的渲染接口保留；下游字段缺失时省略对应卡片，不输出空占位。

## 5. 配置与模型

配置文件：

| 文件 | 作用 |
|---|---|
| `config/workflow-defaults.json` | 并发、重试、切块、知识窗口、文本、分类法、输出目录 |
| `config/models.json` | 显式模型定义与自动发现配置 |
| `config/model-assignments.json` | 每个模型角色的 `auto` 或具体模型 key |
| `config/prompts/*.md` | 新工作流提示词模板（可覆盖） |
| `config/taxonomy/README.md` | 分类法覆盖说明 |

模型角色示例：

```text
knowledgeGeneration, knowledgeValueJudge, knowledgeFormatJudge,
questionGenerationBasic, questionGenerationSingle, questionValueJudge, questionFormatJudge,
pairScreening, relationAnalysis, crossKnowledgeSynthesis,
crossKnowledgeValueJudge, crossKnowledgeFormatJudge,
crossQuestionGeneration, crossNecessityJudge,
basicQuestionDedup, answerGeneration, answerValidation,
thinkingGeneration, thinkingValidation, disciplineClassification
```

默认角色为 `auto`：优先选择显式配置的模型，其次从兄弟项目 `server/state.json` 自动发现；有 API key 的模型优先。API key 只在内存中使用，写入 manifest/run state/CLI 输出前会脱敏。

模型配置示例（也可通过 `--model role=modelKey` 覆盖角色）：

```json
{
  "input": ["/data/Book A.md"],
  "outputRoot": "/data/output",
  "runId": "custom-models-001",
  "models": {
    "discoverFromProjectState": false,
    "models": {
      "my-model": {
        "endpoint": "https://api.example.com/v1",
        "modelId": "example-model",
        "apiKey": "env-or-local-key",
        "contextWindow": 128000,
        "maxOutputTokens": 8192
      }
    }
  },
  "modelAssignments": {
    "knowledgeGeneration": "my-model",
    "questionGenerationSingle": "my-model",
    "answerGeneration": "my-model"
  }
}
```

## 6. 中间产物覆盖（override）

支持 `chunks`、`knowledge`、`questions`、`answers` 四类 JSON/JSONL 覆盖：

```bash
node src/cli.js --mode resume \
  --run-id my-run-001 --output-root /data/output \
  --override knowledge=edited-knowledge.jsonl
```

覆盖后会：

1. 按 `chunkId` / `knowledgeId` / `questionId` 合并记录；
2. 重置受影响的、且仅受影响的 downstream 任务；
3. 删除已失效的旧 downstream 记录/任务，避免留下旧的 accepted QA 或孤儿任务；
4. 不影响无关 chunk 的任务尝试次数和已生成内容。

例如：修改某个 knowledge 记录后，会重跑该 chunk 的问题、Basic 去重、涉及的 pair 关系/跨 chunk 知识/跨 chunk 问题以及相关答案/thinking/final QA；不重跑 knowledge 提取本身，也不影响其他 chunk。

## 7. 测试与真实运行

```bash
npm test          # 20 个测试
npm run test:workflow
npm run test:legacy
```

当前结果：**20 passed, 0 failed**。

- 12 个 legacy 六阶段测试；
- 8 个新工作流测试：单元测试、两本书的 mock LLM 端到端（含跨书配对、Basic/Single/Cross、Basic-only 去重、Answer、Thinking、overview、统计图表）、stage/task/resume/override、格式重试与价值拒绝。

另做了一次小规模真实 LLM 冒烟运行（单 chunk、单章节合成书）：

- 39/39 任务成功，0 失败/阻塞；
- 3 个知识点、8 个最终 accepted 问题、8 个 Answer/Thinking/Final QA；
- 步骤 1-4 与 6-10 真实运行通过；
- 跨 chunk 分支未在该单 chunk 真实运行中触发；跨 chunk/跨书由 mock 端到端测试覆盖。

详细数字见 `docs/verification.md`。

## 8. 与现有项目的关系

本仓库不复制、不重写兄弟项目的业务逻辑，而是通过现有模块/文件契约复用：

| 阶段 | 复用来源 |
|---|---|
| Markdown 清洗 | `md-clean-factual/scripts/run-file.js` |
| 章节切块、知识 prompt 与 normalizer | `md-chunks-factual` |
| 知识价值/格式、Basic/Single 生成、QCHECK、Basic 去重 | `chunks-q-factual` |
| Answer 四阶段与 ACHECK | `q-a-factual` |
| Thinking 三阶段与格式校验 | `qa-r` |
| Taxonomy 校验、内容类型、分类参考 | `qa-stats` |
| Overview 风格、Markdown/数学渲染 | `wiki-qa` |

跨 chunk 的关系、综合、跨 chunk 问题、必要性判断使用本项目新增的 prompt 与契约；原有 `chunks-knowledge-groups` 的 bundle 格式不适用于本任务要求的“全 chunk 穷举 title-only 配对 + 单 pair 两侧知识等待”，因此只作为接口参考。

## 9. 已知缺口

详见 `docs/workflow-v2.md` 第 9 节。简要列出：

- overview 已嵌入稳定的 chunk/pair 标记，但目前刷新时仍重建整个 Markdown 文件；真正的 section 级增量原地替换尚未实现；
- 统计结果正确且跨书只计一次，但目前从 artifact 全量重算，不是增量计数器；
- `TaskStore` 每次变更写整个 `tasks.json`；超大语料和极多 pair 需要更可扩展的任务存储；
- `stage`/`task` 模式会重置任务状态并重跑 handler，但不执行 `--override` 那套 artifact 清理；重跑会重新生成 knowledge/question/pair ID 的步骤时，append-only 文件里可能留下旧记录。重新提取、重新切块或重新配对，优先使用新 run 或 `chunks`/`knowledge` override；
- 覆盖仅支持 `chunks` / `knowledge` / `questions` / `answers` 四类；
- 自定义模型密钥不落盘，恢复带自定义模型的 run 时需要重新提供模型配置；
- Basic 去重以及 q-a/qa-r 内部提示词文件不经过本项目的 `--prompts-dir`，需要在其项目中修改；
- 真实 LLM 运行只覆盖单 chunk 路径；跨书路径目前由 mock 端到端测试验证。

## 10. legacy 六阶段工作流

旧实现仍保留，便于回归和比较：

```bash
npm run legacy          # node src/main.js
npm run graph           # 旧六阶段 Mermaid
npm run list            # 旧阶段/项目列表
npm run test:legacy
```

旧六阶段流程图保留在 `docs/workflow-v1.png` / `docs/workflow-v1.svg`。新默认入口是 `src/cli.js`。

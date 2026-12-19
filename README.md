# earth-corpus-langraphy

**基于 LangGraph.js 的统一科学 QA 数据生产工作流原型。**

GitHub: <https://github.com/xa-bit/earth-corpus-langraphy>

它从一个已经转换好的 Markdown 文件开始，用 LangGraph 的 StateGraph 依次编排六个已有项目：

```text
Converted Markdown
  -> md-clean
  -> md-chunks（切分 + 知识提取）
  -> chunks-knowledge-group（关系/知识群）
  -> chunks-q-factual（问题生成）
  -> q-a（答案生成）
  -> qa-r（thinking 生成，对应任务中的 qa-thinking）
  -> Final QA（带 <think>...</think> 的 JSONL）
```

本项目**不复制、不重写**六个现有项目的业务逻辑，只新增 LangGraph 编排、Adapter、运行目录、状态记录和 CLI。六个现有项目通过文件契约交换数据，以及 `qa-r` 的 Node API 被调用。已有项目仍在演进，当前版本是初步可运行框架，不是最终生产版。

> 重要提示：任务中写的 `qa-thinking` 项目在当前工作区不存在；最接近且实际负责 thinking 的是 `qa-r`，因此默认接入 `qa-r`。`md-clean`、`md-chunks`、`q-a` 也有 `*-factual` 姊妹项目；默认使用 **factual 系列**（`md-clean-factual`、`md-chunks-factual`、`q-a-factual`），因为它们与 `chunks-q-factual` 的文件契约一致。所有路径都可以通过配置覆盖。

## 视觉流程图

下面这张是可直接查看的具象化流程图（PNG）；同时保留可编辑的 SVG 源图和 Mermaid 文本版本。

![earth-corpus-langraphy LangGraph.js workflow](docs/workflow.png)

- PNG：`docs/workflow.png`
- SVG 源图：`docs/workflow.svg`
- 由代码定义生成的 Mermaid：`node src/main.js --graph`

## 关键文件速查

| 想了解什么 | 看哪个文件 |
|---|---|
| 统一入口 / CLI | `src/main.js` |
| 六个阶段的顺序、输入输出、artifact 文件规则 | `config/pipeline.js` |
| LangGraph 图构建 | `src/graphs/graph-builder.js`、`src/graphs/full-pipeline.js`、`src/graphs/stage-graphs.js` |
| 每个阶段对应的 LangGraph 节点 | `src/nodes/<stage>.node.js` |
| 调用六个现有项目的 Adapter | `src/adapters/*.adapter.js` |
| 共享 Workflow State | `src/state/workflow-state.js` |
| run-state.json / 阶段状态 / 恢复 | `src/services/run-manager.js` |
| 流程图 | `docs/workflow.png`、`docs/workflow.svg` |
| 测试 | `tests/` |

## 1. 快速开始

要求：Node.js >= 20（安装的 `@langchain/core` 要求 >= 20），当前环境已验证 Node.js 24.21.0、LangGraph.js 1.8.1。

```bash
cd earth-corpus-langraphy
npm install

# 查看阶段与项目映射
node src/main.js --list

# 查看完整工作流结构（同时输出 Mermaid）
node src/main.js --graph

# 运行完整流水线（需要已配置的模型 API Key；见第 9 节）
node src/main.js --mode full \
  --input "/path/to/converted/book.md" \
  --run-id example-run-001

# 机器可读输出
node src/main.js --mode full \
  --input "/path/to/converted/book.md" \
  --run-id example-run-001 \
  --output-dir ./runs/example-run-001/final \
  --json
```

默认输出最终 QA 到 `runs/<runId>/final/`，也可用 `--output-dir` 指定。

## 2. 本次实际验证范围

当前版本已经验证：

- npm 依赖安装成功；LangGraph.js 可以构建并编译六节点图、子范围图和单节点图。
- CLI 能解析 `full`、`stage`、`node`、`resume` 四种模式，以及 `--json`、`--input-artifact`、`--config` 等参数。
- **真实运行**：`md-clean`（`md-clean-factual`）和 `md-chunks`（`md-chunks-factual`）的真实 CLI 调用。
- **真实运行**：中间产物替换（`--input-artifact cleanedMarkdown=<edited.md>`）后真实调用 `md-chunks`。
- **真实运行**：人为让 `md-clean` 指向不存在的项目时，运行失败在 `md-clean`，后续节点不执行，退出码为 1。
- **契约模拟运行**：用一个模拟六个项目契约的临时工作区跑通 full / stage / node / resume、下游失效、最终 QA 复制和上游字段透传。

尚未做真实 LLM 端到端运行的部分：

- `chunks-q-factual`、`q-a-factual`、`qa-r` 的真实模型调用。其 Adapter 已按现有源码中的 CLI/Node API 接入，但为避免在开发验证阶段消耗模型额度，完整六阶段真实链路尚未执行。详见第 10、11 节。
- 知识群项目的新主流程（chunk-pairing + cross-chunk-synthesis → `qualified-knowledge.jsonl`）尚未接入；当前使用下游 `chunks-q-factual` 实际消费的 `groups.jsonl` 兼容流程。

测试结果：`npm test` 共 12 个测试，全部通过（2026-12-19）。

## 3. 目录结构

```text
earth-corpus-langraphy/
├── package.json
├── package-lock.json
├── README.md
├── .gitignore
├── .env.example
├── docs/
│   ├── project-interfaces.md
│   ├── workflow.png
│   └── workflow.svg
├── config/
│   ├── projects.js              # 六个项目路径、默认映射、环境变量
│   └── pipeline.js              # 阶段顺序、输入/输出 artifact、文件匹配规则
├── src/
│   ├── main.js                  # 统一 CLI
│   ├── graphs/
│   │   ├── full-pipeline.js
│   │   ├── graph-builder.js
│   │   └── stage-graphs.js
│   ├── nodes/
│   │   ├── md-clean.node.js
│   │   ├── md-chunks.node.js
│   │   ├── knowledge-group.node.js
│   │   ├── qa-generation.node.js
│   │   ├── answer-generation.node.js
│   │   ├── qa-thinking.node.js
│   │   └── stage-node.js        # 共享节点包装：输入检查、运行状态、错误记录
│   ├── adapters/
│   │   ├── base.adapter.js
│   │   ├── md-clean.adapter.js
│   │   ├── md-chunks.adapter.js
│   │   ├── knowledge-group.adapter.js
│   │   ├── q-factual.adapter.js
│   │   ├── qa.adapter.js
│   │   ├── qa-thinking.adapter.js
│   │   └── helpers/qa-r-runner.js
│   ├── state/workflow-state.js  # LangGraph State Annotation
│   ├── services/
│   │   ├── file-manager.js      # artifact 发现、覆盖、最终输出
│   │   ├── run-manager.js       # run-state.json、阶段状态、运行目录
│   │   └── logger.js
│   └── utils/
│       ├── cli-args.js
│       ├── env.js
│       ├── files.js
│       └── process-runner.js
├── data/
├── runs/
│   └── .gitkeep
└── tests/
    ├── adapters/
    ├── graphs/
    └── helpers/
```

## 4. LangGraph 结构

`config/pipeline.js` 是唯一阶段定义源。`src/graphs/graph-builder.js` 根据阶段 id 构建线性 `StateGraph`；full、stage 范围、node 单节点都是**真正编译出来的 LangGraph 图**，不是在一个大图里用条件跳过：

```mermaid
flowchart LR
    START --> md-clean
    md-clean --> md-chunks
    md-chunks --> knowledge-group
    knowledge-group --> qa-generation
    qa-generation --> answer-generation
    answer-generation --> qa-thinking
    qa-thinking --> END
```

每个节点都是 `src/nodes/<stage>.node.js` 创建的 LangGraph 节点，内部调用对应 Adapter。图执行顺序固定为：

| 顺序 | stage id | 项目（默认） | 主要输入 artifact | 主要输出 artifact |
|---|---|---|---|---|
| 1 | `md-clean` | `md-clean-factual` | `inputMarkdown` | `cleanedMarkdown` |
| 2 | `md-chunks` | `md-chunks-factual` | `cleanedMarkdown` | `chunks`、`knowledge` |
| 3 | `knowledge-group` | `chunks-knowledge-groups` | `knowledge` | `knowledgeGroups`、`relations` |
| 4 | `qa-generation` | `chunks-q-factual` | `chunks`、`knowledge`（可选 `knowledgeGroups`、`relations`） | `questions` |
| 5 | `answer-generation` | `q-a-factual` | `questions` | `answers` |
| 6 | `qa-thinking` | `qa-r` | `answers`（可选 `questions`） | `finalQA` |

### Workflow State

共享 State 只保存 run 上下文、artifact 路径和执行状态，不保存大文件内容：

```js
{
  runId,
  mode,
  runDir,
  outputDir,
  force,
  inputMarkdown,
  currentStage,
  artifacts: {
    inputMarkdown, cleanedMarkdown, chunks, knowledge,
    knowledgeGroups, relations, questions, answers, finalQA
  },
  stageStatus: {},
  overrides: {},
  errors: []
}
```

实际 Markdown / JSONL 保存在 `runs/<runId>/` 磁盘中。`stageStatus` 会增量合并，`errors` 使用 concat reducer。LangGraph checkpointer 使用 `MemorySaver`（仅当前进程内存）；真正的跨进程 resume 依赖文件式 `run-state.json` 和已保存的中间产物。

## 5. 现有项目接口与默认路径

默认项目根是 `earth-corpus-langraphy` 的父目录，也可用 `--workspace-root` 或 `OCEAN_WORKSPACE_ROOT` 指定。

| 逻辑项目 | 默认实际项目 | 调用入口 | 输入 | 输出 | 接入状态 |
|---|---|---|---|---|---|
| `md-clean` | `../md-clean-factual` | `scripts/run-file.js <input.md> --out <dir>` | 原始 Markdown | `<out>/<stem>-cleaned/<stem>-processed.md` | 已接入并真实验证 |
| `md-chunks` | `../md-chunks-factual` | `scripts/run-files.js <input.md> --out <dir>`；知识提取：`scripts/run-knowledge.js <chunks> --out <dir>` | 清洗后 Markdown | `<out>/md-chunks-factual/<stem>-chunks.jsonl`、`<stem>-knowledge.jsonl` | 已接入；分块真实运行验证，知识提取需模型 |
| `chunks-knowledge-group` | `../chunks-knowledge-groups` | `scripts/run-knowledge-groups.js --mode within-document ...` | `-knowledge.jsonl` | `groups.jsonl`、`relations.jsonl` | 已接入兼容模式；新主流程未接入 |
| `chunks-q-factual` | `../chunks-q-factual` | `scripts/run-questions.js --mode single ...` | chunks + knowledge + groups | `<run>-q.jsonl` | 已按确认 CLI 接入；真实模型调用未在本次测试中执行 |
| `q-a` | `../q-a-factual` | `scripts/run-files.js <q.jsonl> --out <dir>` | `<stem>-q.jsonl` | `<stem>-qa/<stem>-qa.jsonl` | 已按确认 CLI 接入；真实模型调用未在本次测试中执行 |
| `qa-thinking` | `../qa-r` | 无 CLI；通过 helper 调用 `server/pipeline.js` 的 `processFile()` | `-qa.jsonl`（+ 可选 `-q.jsonl`） | `<stem>-qa-r.jsonl` | 已接入 Node API；真实模型调用未在本次测试中执行 |

### 已确认的调用细节

- **md-clean-factual**：`run-file.js` 输出目录为 `<out>/<stem>-cleaned/`，清洗结果叫 `<stem>-processed.md`，同时写 `<stem>-changes.json`。本 Adapter 除了检查文件存在，还读取 `changes.json` 的 `validation.ok`；如果保真校验失败，会让阶段失败（该脚本本身仍可能以 0 退出）。
- **md-chunks-factual**：切分和知识提取分成两个命令执行，避免 `run-files.js --knowledge` 内部吞掉知识提取异常。切分产物在 `<out>/md-chunks-factual/`。开启 `--knowledge` 或单独运行 `run-knowledge.js` 才会产生 `-knowledge.jsonl`。
- **chunks-knowledge-groups**：当前 `chunks-q-factual` 消费的是 `--groups groups.jsonl`，因此 Adapter 使用 `run-knowledge-groups.js`（旧 groups/relations 兼容模式）。项目 README 中更新后的主流程是 `run-chunk-pairing.js` + `run-cross-chunk.js`，产物为 `chunk-pairing/` 与 `cross-chunk-synthesis/qualified-knowledge.jsonl`；该新格式目前没有确认的下游消费接口。
- **chunks-q-factual**：`--mode single` 单教材模式需要 `--chunks` 和 `--knowledge`，`--groups` 可选；Adapter 显式传入 `--run <runName>`，从 `<run>-q.jsonl` 取保留的问题。它的 `awaiting_manual_review` 人工审阅状态不会被流水线代替完成，也不会被改写。跨教材 `--mode cross` 尚未接入。
- **q-a-factual**：`run-files.js <stem>-q.jsonl --out <out>` 的输出布局是 `<out>/<stem>-qa/<stem>-qa.jsonl`。其模型配置来自 `q-a-factual/server/state.json`。
- **qa-r**：该工作区没有 `qa-thinking/` 目录。`qa-r/server/pipeline.js` 导出 `processFile()`，没有现成 CLI；`src/adapters/helpers/qa-r-runner.js` 通过子进程加载该 Node API，传入 QA 路径、可选问题路径、输出目录和 `settings`。模型配置来自 `qa-r/server/state.json`。

更详细的接口记录见 [docs/project-interfaces.md](docs/project-interfaces.md)。

## 6. CLI 运行模式

### A. Full Mode

```bash
node src/main.js --mode full --input ./data/example.md --run-id example-run-001
```

行为：

1. 从 `inputMarkdown` 开始，始终执行全部六个阶段。
2. 每个阶段输出写到 `runs/<runId>/NN-<stage>/`。
3. 最终 QA 复制到 `--output-dir`（默认 `runs/<runId>/final/`）。
4. 任一阶段失败后图立即停止，后续阶段保持 `pending`，不会伪造成功。

### B. Stage Mode

只运行一个阶段：

```bash
node src/main.js \
  --mode stage \
  --stage qa-generation \
  --run-id example-run-001
```

或运行连续阶段区间：

```bash
node src/main.js \
  --mode stage \
  --from knowledge-group \
  --to qa-thinking \
  --run-id example-run-001
```

提供外部输入：

```bash
# 目录中按约定命名包含 chunks / knowledge / groups 等产物
node src/main.js \
  --mode stage \
  --stage qa-generation \
  --input ./prepared/chunks-knowledge-groups/ \
  --run-id example-stage-run
```

`--input` 可以是文件或目录。目录递归扫描会产生：

- `<stem>-chunks.jsonl` → `chunks`
- `<stem>-knowledge.jsonl` → `knowledge`
- `groups.jsonl` → `knowledgeGroups`
- `relations.jsonl` → `relations`
- `<stem>-q.jsonl` → `questions`
- `<stem>-qa.jsonl` → `answers`
- `<stem>-final-qa.jsonl` / `<stem>-qa-r.jsonl` → `finalQA`
- `<stem>-processed.md` → `cleanedMarkdown`
- 其他 `.md` → `inputMarkdown`（在 md-chunks 起始阶段会视为已清洗 Markdown）

如果某个外部输入角色同时匹配多个文件，CLI 会列出候选并退出，要求用 `--input-artifact` 指定，不会悄悄选择。

### C. Node Mode

只执行一个 LangGraph 节点：

```bash
node src/main.js \
  --mode node \
  --node answer-generation \
  --input ./runs/example-run-001/04-qa-generation/Example-q.jsonl
```

也可以利用已有 run 中的中间产物：

```bash
node src/main.js \
  --mode node \
  --node qa-thinking \
  --run-id example-run-001
```

Node Mode 仍然构建并执行一个真正的 LangGraph 单节点图，也会创建/更新 run 目录和日志。

Node Mode 的输入角色由阶段契约决定：例如 `answer-generation` 消费的是 `questions`（`<run>-q.jsonl`），不是 `answers`（`<stem>-qa.jsonl`）；`qa-thinking` 消费 `answers`，可选 `questions`。如果文件名不符合约定，可用 `--input-artifact <role>=<file>` 显式指定角色。

### D. Resume Mode

```bash
node src/main.js \
  --mode resume \
  --run-id example-run-001 \
  --from answer-generation
```

如果省略 `--from`，自动从第一个状态不是 `success` 的阶段开始；如果六个阶段都已成功，则不做任何事并以 0 退出。Resume 读取 `run-state.json` 中的 artifact 路径，不依赖内存状态。`--from`/`--to` 可以指定范围。

### E. Intermediate Artifact Override

支持直接替换某个上游输入，再用该替换结果继续执行：

```bash
node src/main.js \
  --mode stage \
  --from knowledge-group \
  --to qa-thinking \
  --run-id example-run-001 \
  --input-artifact knowledge=./edited/knowledge-edited.jsonl
```

这个命令会：

1. 复用 run 中已有的 `chunks`（区间其他外部输入）；
2. 用指定的 edited knowledge 作为知识群阶段输入，并记录到 `overrides` 和阶段 `input-manifest.json`；
3. 使 `knowledgeGroups` 及以下所有下游 artifact 失效；
4. 从知识群阶段继续运行到 thinking，下游读取新的中间产物。

`--input-artifact` 只接受所选阶段区间的**外部输入**角色；对输出角色做覆盖会报配置错误，避免混淆。

## 7. 配置文件

`--config` 接受 JSON；命令行参数优先于配置文件。相对路径按**当前工作目录**解析。

```json
{
  "mode": "stage",
  "runId": "example-run-001",
  "stage": "qa-generation",
  "input": "./runs/example-run-001",
  "outputDir": "./runs/example-run-001/final",
  "force": false,
  "inputArtifacts": {
    "knowledge": "./edited/knowledge-edited.jsonl"
  },
  "projectPaths": {
    "mdClean": "/Users/xsc/d/git project/md-clean-factual",
    "mdChunks": "/Users/xsc/d/git project/md-chunks-factual",
    "knowledgeGroup": "/Users/xsc/d/git project/chunks-knowledge-groups",
    "qFactual": "/Users/xsc/d/git project/chunks-q-factual",
    "qa": "/Users/xsc/d/git project/q-a-factual",
    "qaThinking": "/Users/xsc/d/git project/qa-r"
  },
  "stageOptions": {
    "md-chunks": {
      "extractKnowledge": true
    },
    "qa-thinking": {
      "requireAllThinking": true,
      "enrichFromUpstream": true
    }
  }
}
```

配置文件的 `input` 也支持直接写成 artifact 角色到文件的对象（等价于 `inputArtifacts`），适合 Agent 生成的运行配置：

```json
{
  "mode": "stage",
  "runId": "example-run-001",
  "stage": "qa-generation",
  "input": {
    "chunks": "./runs/example-run-001/02-md-chunks/md-chunks-factual/book-chunks.jsonl",
    "knowledge": "./runs/example-run-001/02-md-chunks/md-chunks-factual/book-knowledge.jsonl",
    "knowledgeGroups": "./runs/example-run-001/03-knowledge-group/groups.jsonl"
  },
  "outputDir": "./runs/example-run-001/final"
}
```

注意：`outputDir` 是本流水线的**最终 QA 输出目录**；阶段产物仍固定写入 `runs/<runId>/NN-<stage>/`。

也可以用环境变量或 `--project <key>=<path>` 覆盖项目路径，例如：

```bash
OCEAN_PROJECT_QA_THINKING=/path/to/qa-r node src/main.js --mode full --input ./data/book.md
node src/main.js --mode full --input ./data/book.md --project qaThinking=/path/to/qa-r
```

环境变量名：`OCEAN_PROJECT_MD_CLEAN`、`OCEAN_PROJECT_MD_CHUNKS`、`OCEAN_PROJECT_KNOWLEDGE_GROUP`、`OCEAN_PROJECT_Q_FACTUAL`、`OCEAN_PROJECT_QA`、`OCEAN_PROJECT_QA_THINKING`。

可选 stageOptions：

- `md-chunks.extractKnowledge`（默认 `true`）：是否运行知识提取。设为 `false` 仅用于调试/部分运行；此时 `md-chunks` 只产出 chunks，后续 `knowledge-group` 会因缺少 knowledge 失败。不会伪造 knowledge。
- `md-chunks.chunkLimit`、`md-chunks.knowledgePointLength`：传给下游 CLI 的可选参数。
- `md-clean.mode`：`conservative` 或 `legacy`，对应 `run-file.js`。
- `knowledge-group.runName`：覆盖知识群运行名。
- `qa-thinking.requireAllThinking`（默认 `true`）：任何一行缺少完整 `<think>...</think>` 时让阶段失败，便于重跑补全；设为 `false` 可保留部分结果。
- `qa-thinking.enrichFromUpstream`（默认 `true`）：是否在 `-qa-r.jsonl` 之外生成带上游溯源字段的 `-final-qa.jsonl`。
- `qa-thinking.questionLimit`：传给 QA-R 的题量限制。

`force` 会作为可选 `--force` 传给各 Adapter 对应 CLI；不会删除或重写各项目的内容寻址缓存。

## 8. 运行目录与状态

每次运行：

```text
runs/
└── example-run-001/
    ├── run-state.json
    ├── logs/
    │   └── pipeline.log
    ├── 01-md-clean/
    │   ├── input-manifest.json
    │   ├── stage-result.json
    │   └── <stem>-cleaned/...
    ├── 02-md-chunks/
    │   ├── input-manifest.json
    │   ├── stage-result.json
    │   └── md-chunks-factual/...
    ├── 03-knowledge-group/
    │   ├── groups.jsonl
    │   ├── relations.jsonl
    │   └── ...
    ├── 04-qa-generation/
    │   └── <run>-q.jsonl
    ├── 05-qa-answer/
    │   └── <stem>-qa/
    ├── 06-qa-thinking/
    │   ├── <stem>-qa-r.jsonl          # qa-r 原生输出（未修改）
    │   └── <stem>-final-qa.jsonl      # 可选：上游字段透传后的最终 QA
    └── final/
        └── <stem>-final-qa.jsonl      # 或原生 -qa-r.jsonl（若关闭 enrichment）
```

`run-state.json` 主要字段：

```json
{
  "runId": "example-run-001",
  "status": "partial",
  "mode": "stage",
  "runDir": "...",
  "outputDir": "...",
  "artifacts": {},
  "stageStatus": {},
  "overrides": {},
  "errors": [],
  "lastInvocation": {},
  "invocations": [],
  "finalOutput": null
}
```

阶段记录包含：`status`、开始/结束时间、耗时、输入角色与路径、输出路径、命令参数、退出码、notes、stats、错误信息。每个阶段的 `input-manifest.json` 记录输入文件路径和覆盖信息；大文件不复制进 State。

`--json` 会把最终摘要写到 stdout，把人类日志/子项目日志写到 stderr，stdout 可直接被其他 Agent 程序解析。退出码约定：

- `0`：本次调用成功（`completed` 或 `partial`，例如只运行了一个阶段）
- `1`：预检或阶段失败
- `2`：参数/配置错误

## 9. 最终 QA 与 thinking

- thinking 的生成规则和 `<think>...</think>` 格式完全沿用 `qa-r`，本流水线不重写。
- `06-qa-thinking/<stem>-qa-r.jsonl` 是 `qa-r` 原生输出，原样保留。
- 当 `enrichFromUpstream=true`（默认）时，额外生成 `<stem>-final-qa.jsonl`：
  - 保留 `qa-r` 已有字段（`id`、`question`、`answer`、`thinkingPlan`、`thinkingDraft`、`thinkingValidation`、`thinking` 等）不覆盖；
  - 从 `questions` 文件补齐 `knowledgeTargets`、`sourceContexts`、`chunkRefs`、`documentIds`、`generationType`、`scope`、`groupId`、`groupTitle`、`evidence`、`evidenceQuotes` 等；
  - 从 `answers` 文件补齐 `references`、`qCheck`、`eval`、`answer_pipeline`、`selfCheck`、`finishReason`、`tokens`。
- 如果 `qa-thinking` 没拿到 `questions`（例如单独 Node Mode 只给 answers），仍可运行，但会记录无法补齐知识点/原文来源的 note。
- `requireAllThinking=true` 时，若任意一行最终没有完整 `<think>` 标签，阶段会失败并在错误中给出数量与示例 ID，避免把不完整数据集当成成功产物；可用配置改为允许部分结果。

这样做不改变 `qa-r` 的生成规则；原始输出仍可用于审计和对照。

## 10. 失败与状态失效语义

- 阶段 Adapter 失败、进程非零退出、缺少预期输出文件、JSONL 为空、thinking 不完整，都会让该阶段记为 `failed`。
- 节点抛出 `StageExecutionError` 后 LangGraph 停止，后续节点不执行。
- 每次从某阶段重跑时，该阶段及其所有下游阶段会先被置为 `pending`，对应下游 artifact 从运行状态中移除；之前复制到 final 目录的旧最终 QA 也会在它是本流水线产出时清理。
- 这避免出现“上游已经变了，但下游还显示成功”的假状态。
- 输入预检失败（缺必填 artifact、歧义、覆盖非法）不会破坏已有下游状态，但本次调用会记录为 `failed` 和 `preflight` 错误。

## 11. Cache / Checkpoint / Run State 的区别

三者分开处理：

| 层次 | 本项目的处理 |
|---|---|
| LangGraph Checkpoint | 使用 `MemorySaver`，只保存当前进程内图执行快照；不假设跨进程恢复。 |
| Workflow Run State | `runs/<runId>/run-state.json` + 各阶段 `stage-result.json` / `input-manifest.json`；Resume Mode 的真正依据。 |
| 现有项目 Cache | 不重写。强制刷新时通过 `force` 传给已有 CLI，由各项目自己决定是否忽略缓存。 |

修改中间文件后，Resume/Stage 会按新的文件路径读取，不会复用 LangGraph State 里的旧内容；但已有项目内部是否复用某份业务缓存仍由它自己的内容哈希/元数据决定。若希望完全重算，请加 `--force` 或直接换用新输入路径。

## 12. 模型配置

本项目不保存模型 API Key，也不把 Key 写进命令行参数。调用到的项目继续使用它们原有配置：

- `md-chunks-factual` 知识提取：`md-chunks-factual/server/state.json`；环境变量 `KNOWLEDGE_API_KEY` 或 `DEEPSEEK_API_KEY` 可覆盖。
- `chunks-knowledge-groups`：`chunks-knowledge-groups/server/state.json`，可用 `--endpoint/--api-key/--model` 覆盖（本 Adapter 未主动传这些参数）。
- `chunks-q-factual`：`chunks-q-factual/server/state.json`，或 `DEEPSEEK_API_KEY`、兄弟项目 state 文件。
- `q-a-factual`：`q-a-factual/server/state.json`。
- `qa-r`：`qa-r/server/state.json`。

可以先在对应项目里用它们的 Web 设置页或 CLI 验证模型可用，再运行本流水线。

## 13. 测试

```bash
npm test
```

测试内容：

- `tests/graphs/full-pipeline.test.js`：完整图、阶段图、节点图编译；`--list/--graph` 输出。
- `tests/adapters/input-resolution.test.js`：文件名→artifact 角色映射、目录发现、歧义报错、覆盖校验。
- `tests/adapters/real-tools.integration.test.js`：真实 `md-clean-factual` / `md-chunks-factual` 调用；真实中间产物覆盖；真实失败阶段报告。
- `tests/graphs/fake-full.integration.test.js`：临时模拟六个项目契约，覆盖 Full / Stage / Node / Resume、输出目录、下游失效、最终 QA 复制和上游字段透传。

没有测试会调用 LLM；真实项目测试只用 `md-clean` 和 `md-chunks` 的确定性部分。`tests/helpers/fake-projects.js` 只用于契约模拟，不属于生产代码。

## 14. 已知接口缺口与后续工作

1. **`qa-thinking` 目录不存在**。当前默认映射 `qa-r`。如果后续新建了独立的 `qa-thinking` 项目并暴露 CLI，需要修改 `config/projects.js` 的默认路径/project 配置，以及 `src/adapters/qa-thinking.adapter.js` 的调用方式（当前通过 `qa-r` 的 `processFile()` Node API）。
2. **知识群新主流程尚未接入**。`chunks-knowledge-groups` 当前主推 `chunk-pairing/` 与 `cross-chunk-synthesis/qualified-knowledge.jsonl`，但 `chunks-q-factual` 当前 CLI 消费 `groups.jsonl`。要在 full mode 用新主流程，需要先确定两者之间的转换/接口，再扩展 `knowledge-group.adapter.js`，并修改 `md-chunks` 是否额外生成 `-chunk-knowledge.jsonl`。目前不要假设 `qualified-knowledge.jsonl` 可以直接喂给 `chunks-q-factual`。
3. **单文档模式**。`chunks-q-factual` 的跨教材 Mode B、跨教材知识群、多个 Markdown 合并为一次运行尚未实现；当前每次 run 面向一个 Markdown。
4. **真实下游端到端验证**。`chunks-q-factual`、`q-a-factual`、`qa-r` 的真实模型调用尚未在本次验证中执行；Adapter 入参/出参路径来自源码确认和模拟契约测试。首次真实运行时建议先用单独阶段和 `--force` / 小输入测试。
5. **人工审阅**。`chunks-q-factual` 产出后可能处于 `awaiting_manual_review`，流水线不会代替人工审阅，也不会修改其 review 状态；最终 QA 使用的是其保留的 `<run>-q.jsonl`。
6. **qa-r 的模型配置统一**。当前未实现统一模型配置透传，仍依赖 `qa-r/server/state.json`。如果需要在流水线配置文件里集中指定模型 endpoint/key，需要在 helper 中扩展 settings 覆盖。
7. **Checkpoint 持久化**。当前 LangGraph 内存 checkpointer 只用于图内运行；跨进程恢复使用 run state 文件。若需要真正的图 checkpoint 数据库，可替换 `MemorySaver` 为持久化 checkpointer 并接入 thread id。
8. **并发/多文档**。当前是线性单文档图，没有并行分支、批处理调度或分布式 worker；`Save`/`Send` 等并行能力有意未引入，符合首版范围。
9. **`md-clean` 姊妹项目选择**。默认用 `md-clean-factual`。如果目标输入实际是期刊论文、应使用通用 `md-clean`，需要先确认其输出契约与 `md-chunks-factual` 是否匹配，再通过 `projectPaths.mdClean` 覆盖并验证；不要仅凭名称替换。
10. **部分 knowledge 提取**。`md-chunks` 的 `extractKnowledge=false` 只用于调试，不是完整流水线的合法配置；下游会如实失败。

## 15. 扩展方式

要新增一个 stage：

1. 在 `config/pipeline.js` 增加阶段定义、输入/输出 artifact、项目映射；
2. 在 `config/projects.js` 增加项目元数据或复用已有路径；
3. 新建 `src/adapters/<name>.adapter.js`，把调用细节集中在 Adapter；
4. 新建 `src/nodes/<name>.node.js`，用 `createStageNode` 包装；
5. 在 `src/graphs/graph-builder.js` 注册 node factory；
6. 在 `config/pipeline.js` 的 artifact 匹配规则和 README 更新文件契约；
7. 添加测试：Adapter 契约测试 + 图测试 + 至少一个真实调用（如果接口可用）。

Adapter 返回统一结构：

```js
{
  artifacts: { role: "/abs/path" },
  outputs: ["/abs/path"],
  relatedArtifacts: {},
  commands: [],
  notes: [],
  stats: {},
  durationMs
}
```

大型内容永远通过路径/文件传递。

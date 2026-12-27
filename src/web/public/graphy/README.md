# Workflow substructure audit

**当前默认线路已更新为逻辑链前置模式。** 选择页首先展示 `workflow-logic-first.html/.png`：全书框架（全局 + 分批分块角色）→ 分块标题假设 → 原文逐段逻辑网 → 同链四题型 → 独立回答与思考 → 八项汇总。下述 within/cross 两张旧图保留用于对照，不再代表默认单分块线路。

内部审核/调试版工作流图。结构图的节点是真实处理动作，不是项目名称；顶层方框是当前执行的 task-type，方框内部是 handler 的子结构。

**产物：一个可切换的线路选择页 + 两张完全独立的 workflow graph（各自 HTML + 2× PNG）：**

1. [output/workflow.html](output/workflow.html) — 线路选择页，标签可切换浏览“线路 A · Chunk 内 Basic / Single 问题”与“线路 B · 跨 Chunk 问题生成”。
2. [output/workflow-within.html](output/workflow-within.html) / [output/workflow-within.png](output/workflow-within.png) — 线路 A：准备 → chunk 知识点 → Basic / Single → Basic 去重 → 逐题分类、回答、思考、最终统计。
3. [output/workflow-cross.html](output/workflow-cross.html) / [output/workflow-cross.png](output/workflow-cross.png) — 线路 B：准备 → chunk 知识点（前置）→ pair 初筛/关系 → 跨 chunk 综合 → 跨 chunk 问题 → 逐题 QA。

```bash
cd "/Users/xsc/d/git project/graph"
npm run build   # 分析当前源码 → 两条线路独立 SVG/HTML/2× PNG + 选择页 → 验证
npm test
npm run verify  # 源码契约 + 线路隔离 + 输出文件门禁
npm run watch   # 当前源码或 spec 改变后自动重建
```

构建只需 Node 和本机 Chrome，无 npm 依赖。每张线路 HTML 都内含自己的结构图、结构详解和“打印 / 导出 PDF”按钮；默认不单独生成 PDF。

## 结构图

- **结构图只保留大字号内容**：顶层 task-type 名称、内部结构名称、阶段分组和输出结构。节点描述、代码证据、统计数字、差异说明全部移出图面。
- 结构图不再显示编号式章节标号；节点按动作命名（如“窗口化知识点提取”“知识点保留价值判断”）。
- 节点标题字号明显放大；结构图中的最小字号已由构建验证约束。每个块使用窄卡片、较小左右留白、紧凑行距和更大的箭头（更深颜色、更粗线、更大箭头头部）。
- **两条线路完全分开显示**：线路 A 不出现 pair/cross 节点，线路 B 不出现 questionChunk/basicDedupBook 与 4-4~4-7 节点。共享的准备（1–2）、chunk 知识点（4-1~4-3）和逐题 QA（6–10）会作为各自独立上下文出现在两张图中，使每张图都能从头到尾单独阅读。
- **线路 A 使用紧凑横向布局**：顶部一行依次放准备（左）、输出（中）、图例（右）；下方三个 chunk 内阶段方框 `knowledgeChunk → questionChunk → basicDedupBook` 横向排满整行，接受问题直接向下进入 question stream，逐题 QA 占满底行。画布随内容收至 **1520×1060**（PNG 3040×2120），不再保留原来的大块底部/右侧空白。构建与测试会约束其保持宽幅紧凑（宽 1520、高 ≤1150、宽高比 ≥1.25）。
- **线路 B 仍为 1520×1520 方形**（PNG 3040×3040）：左列为 chunk 知识点前置与输出/图例，中、右列为跨 chunk 关系、综合和问题生成。
- **实线** = 正常流转；**蓝色虚线** = 等待/依赖；**琥珀色虚线** = 条件路径；**红色虚线** = 失败重试。
- 按本次要求，两张结构图与各自下方结构详解都不显示原来的“确定性标题”块；该 task 仍在当前实现和构建校验中。线路 A 为 **9 个可见顶层方框 / 17 个内部结构 / 23 条线路边**，线路 B 为 **12 个可见顶层方框 / 23 个内部结构 / 30 条线路边**；两图内部结构并集为当前实现的 **27 个可见结构**（全量 `15 task types / 28 substructures / 17 scheduler nodes / 21 type-level edges / 23 model roles`）。

每张线路 HTML 下方都有该线路自己的**结构详解**界面：

- 按顶层 task-type 分组列出当前线路的全部内部结构（线路 A 17 个，线路 B 23 个），另一条线路的生成节点不会出现在其结构图或详解中；
- 每个结构包含名称、详细行为说明、所属顶层 task、模型角色、prompt 和精确到行号的代码证据；
- 标注初稿差异与当前实现缺口；
- 图线语义、输出结构、顶层节点化取舍和本地来源项目；所有内容都在同一页面内，可检索、可打印。

图中不含项目名称；构建门禁会检查 SVG。

## 本地依据项目

下列项目是图中规则/子结构的来源与对照；当前执行副本已经内嵌，运行时不是跨项目调用。HTML 的图外表格也列出这些项目。

| 本地项目 | 当前 commit | 依据角色 |
|---|---:|---|
| `md-clean-factual` | `0f51252` | Markdown 清洗与保真校验的来源。 |
| `md-chunks-factual` | `f37d031` | 章节切分、知识提取提示词与标准化逻辑的来源。 |
| `chunks-q-factual` | `f54a5a3` | Basic/Single 生成、价值/格式/泄漏检查、Basic dedup 的逻辑来源。 |
| `chunks-knowledge-groups` | `97d86d4` | 跨 chunk 关系、综合与审核结构的参考/对照。 |
| `q-a-factual` | `64f7c27` | 四阶段答案流水线的来源。 |
| `qa-r` | 无 git | thinking plan/generate 与 validate 的来源；工作区没有 `.git` 元数据。 |
| `qa-stats` | `7f5ac46` | taxonomy、字段概念与统计设计的参考；完整统计报告尚未接入。 |

当前工作流的 task-type、图结构、stages 与输出实现直接在当前工作区读取并核对，但不列为来源项目。

## “每一步一个顶层节点”可行吗？

**技术可行，但当前采用“task-type 顶层 + handler 内子结构”的中和方案。**

- 当前已有 15 个顶层 task-type（不是单个包装节点）；每个 task 的实例由 dynamic Send 产生。内部结构目前都在 handler 内，而不是独立 调度节点——除本次省略的标题块外，本图把其余内部结构逐一展开并可查看。
- 若把全部 28 个内部结构逐个升为顶层：需要拆 15 个 handler，把“格式/来源失败 → 窗口提取”“格式/泄漏失败 → 问题重新生成”“格式/溯源失败 → 综合”“格式/泄漏失败 → 跨 chunk 问题生成”“答案校验失败 → 答案生成”“thinking 校验失败 → thinking 生成”等反馈变成显式条件边/子图；还要重做任务记录、缓存键、重试、断点与事件粒度。节点数、布局复杂度和重试碎片化会显著增加。
- 建议：
  1. 顶层继续按工作单元（book / chunk / pair / question）的 task-type 划分与恢复；
  2. handler 内的子阶段用子图、阶段事件或审计产物展开（本图就是审计展开）；
  3. 只把确实需要跨任务等待、独立恢复或独立选择的结构提升为顶层节点，不把每个 LLM 检查都变成 checkpoint 节点。

## 当前实现差异与缺口

- 知识点格式/来源失败会重新进入窗口提取，再做价值判断和格式检查；不是只回到“知识点保留价值判断”。这是一条实际实现与初稿不同的回路。
- 配对穷举与标题初筛拆成 `pairInit` 与可选 `pairScreen`；默认 `titleScreen=on`，关闭时直接创建 `pairRelation`，并等两侧知识格式检查完成。
- 问题分类/统计只有“一级学科分类/二级学科分类 + 基础统计”；没有独立的问题统计目录（结果回写问题记录）；完整交互式统计报告尚未融入。
- 思考格式验证没有独立 task-type，和 thinking 生成同属 `thinkingQuestion`，输出分落生成与验证目录。
- overview / statistics 在任务 accepted 后刷新，但当前重建 Markdown、从 artifacts 全量重算；不是 section-level 增量。
- `maxOutputTokens` 默认仍是 8192，`contextWindow=128000`；若要很大的输出上限，需要改配置。
- 生成阶段额外支持 counterexample Single：隐藏错误前提，专用价值/答案检查，答案侧不告知。

默认配置也在构建时核对：chunk 1500–4500（target 3000）、知识窗 2000 字符（overlap 0、strictCoverage）、taxonomy 最多 2 个一级 + 2 个二级、23 个 model roles、maxTaskAttempts 3、validation retries 2。

## 真实性与复现

`scripts/workflow-analyze.mjs` 每次构建都会：

- 读取当前源码的 15 个顶层 task type，并逐一核对；本图按请求只绘制其中 14 个顶层方框，目标块被明确标记为 hidden；
- 核对 21 条 type-level 边、23 个 model-role 赋值；
- 对 28 个结构节点的每条 `file › symbol` 证据匹配当前源码并计算行号；找不到即失败；
- 核对图中所有默认值、当前差异与文档声明；
- 计算源快照哈希；
- 核对 output 恰好为选择页 + 每条线路 HTML/PNG，且两张结构 SVG 均不含本地项目名称、不泄漏另一条生成分支。

HTML 不再嵌入旧版长 JSON；所有结构详解内容已渲染在页面下方。

## 项目布局

```text
graph/
├── spec/workflow.mjs             # 28 个结构节点、15 个顶层 task 容器（其中 1 个按请求隐藏）、边、详情
├── scripts/workflow-analyze.mjs  # 对照当前源码/配置的实时验证器
├── scripts/workflow-render.mjs   # 线路感知的结构图 SVG 布局
├── scripts/workflow-routes.mjs   # within/cross 两条线路的定义与节点/边过滤
├── scripts/workflow-html.mjs     # 线路 HTML + 详解界面 + 线路选择页
├── scripts/workflow-export.mjs   # Chrome 2× PNG
├── scripts/workflow-verify.mjs   # 源码契约 + 输出门禁
├── scripts/workflow-build.mjs    # 默认构建入口
├── scripts/workflow-watch.mjs
├── scripts/svg.mjs
├── tests/workflow.test.mjs
├── output/
│   ├── workflow.html             # 线路选择页（标签切换）
│   ├── workflow-within.html/.png # 线路 A
│   └── workflow-cross.html/.png  # 线路 B
└── README.md
```

## 范围

- 只生成内部审核调试版的两条线路图；不产出 publication/clean 版，不产出按项目拆分的子图。
- 结构图不含项目名称，也不显示编号式章节标号。
- 不修改任何来源项目；本目录只读源码并产图。

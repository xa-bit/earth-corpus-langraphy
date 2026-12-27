# GFD 按小节结构切分 Chunk — 人工预览提案（Review-only）

- 书籍：**Introduction to Geophysical Fluid Dynamics**
- 提案 run：`section-chunks-review-v1`
- 状态：**awaiting human preview / chunk_review**；`0` 个模型任务已执行
- 正式输出（原 `earth corpus graphy` 与已有测评）**未被改写**
- 预览输出目录：`/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy-section-review/`
- Web 人工预览页：**http://127.0.0.1:3000/#/workflow/chunk-review**
- 兼容入口：`Local Stage Preview` 现在默认也指向该 review run；可选择任意 chunk，或最后一个 `仅预览/不处理` chunk
- 所有 chunk HTML 预览：`earth corpus graphy-section-review/previews/chunks/`（156 个）

## 1. 本次切分规则

按**小节（编号 N.M，附录 A.x / B.x / C.x）**切分，不按长度装箱：

1. 每个唯一的编号小节 = 一个候选 chunk；按原文顺序排列。
2. 每章 `Chapter N` 标题、章标题与导语并入该章**第一个小节**。
3. **正文/公式长度 < 1000 字符**的小节，不单独作为可处理 chunk，归入唯一的“不处理 Chunk”。
4. 所有习题部分（`Analytical Problems`、`Numerical Exercises`、`Computer Exercises` 等）全部归入同一个“不处理 Chunk”。
5. 前置页（封面、目录、前言等）与后置页（References、Symbols、Index 等）也归入同一个“不处理 Chunk”。
6. 重叠/重复的章节标题按编号去重：原清洗稿有 165 个编号标题，6 个重复（`2.2、9.8、13.8、14.7、16.6、22.6`）不产生重复/空 chunk。
7. **长小节不自动拆分**：按“每小节一个 chunk”原样保留，预览页会标注长小节提醒。
8. 全书的 169 个编号小节（159 个章内小节 + 10 个附录小节）分成：**155 个可处理小节 chunk** + **1 个仅预览/不处理 chunk**，共 **156 个 chunk**。

> 本次按“小节”理解“按章节切分”。整章作为一个 chunk 的长度会达到数万至数十万字符，未采用；如果需要真的“每章一块”，可以另出提案。

## 2. 规模统计

### 可处理 chunk（155 个）

| 指标 | 数值 |
|---|---:|
| chunk 数 | 155 |
| 字符总量 | 1,291,171 |
| 平均 | 8,330 字符（约 2.4k tokens） |
| 中位数 | 6,641 字符 |
| 最小 | 1,180 字符（3.5 Salt and moisture budgets） |
| 最大 | 38,224 字符（14.3 Turbulence closure: k-models） |
| > 16,000 字符（旧分段安全上限） | 17 个 |
| > 20,000 字符 | 8 个 |

| 字符区间 | chunk 数 |
|---|---:|
| 1,000–3,000 | 15 |
| 3,000–6,000 | 55 |
| 6,000–10,000 | 45 |
| 10,000–15,371 | 23 |
| 15,371–16,000 | 0 |
| > 16,000 | 17 |

### 长小节（> 16,000 字符，按小节原样保留）

| 小节 | 字符数 |
|---|---:|
| 14.3 Turbulence closure: k-models | 38,224 |
| 6.4 Centered and upwind advection schemes | 31,718 |
| 9.7 Arakawa’s grids | 23,649 |
| 18.1 Front and jets | 22,415 |
| 18.2 Vortices | 22,066 |
| 7.8 Laplacian inversion | 21,367 |
| 8.8 Numerical simulation of shallow flows | 21,165 |
| 22.3 Optimal interpolation | 21,083 |
| 13.4 Vertical modes and eigenvalue problems | 19,614 |
| 9.8 Numerical simulation of tides and storm surges | 19,426 |
| 20.7 Coordinate systems | 19,234 |
| 17.4 Linear theory of baroclinic instability | 19,195 |
| 16.5 Planetary waves in a stratified fluid | 17,608 |
| 6.6 Multi-dimensional approach | 17,148 |
| 12.6 Numerical layered models | 16,857 |
| 4.6 Boundary conditions | 16,741 |
| 15.4 Coastal upwelling | 16,533 |

这些小节仍是一个 chunk，但后续若启动处理：narrative 分段会在 chunk 内按约 2,000 字符切窗（单块可能 10–20 个起分段），单次 chunk 级叙事逻辑请求会明显大于旧 6–15k chunk；预计会增加 prompt 长度、输出映射复杂度与重试风险，建议人工重点确认是否接受或要求对这几个小节按 N.M.K / 语义段落再拆。

### 仅预览/不处理 Chunk（1 个，最后一块 `c156`）

- 原始字符：**254,170**；归集 **63 个片段**
- 归集原因：

| 类型 | 数量 | 说明 |
|---|---:|---|
| 习题 | **47** | 每章的 Analytical Problems / Numerical Exercises（含附录 B、C 习题） |
| 短小节（<1000 字符） | **14** | 3.6(939)、12.3(584)、12.4(364)、12.5(216)、13.7(43)、13.8(51)、14.7(148)、15.5(51)、19.6(953)、20.4(209)、20.5(73)、A.1(300)、C.2(54)、C.3(117) |
| 前置页 | 1 | 封面、目录、Foreword、Preface（23,828 字符） |
| 后置页 | 1 | References、Symbols、Index 等（58,117 字符） |

该 chunk 同时具有：

- `processable = false`、`previewOnly = true`、`skipReason = "preview_only"`
- 汇总元数据 `skipReasons`、`skipCounts`、`skipMembers`（每个片段的类型、标题、字符数、原文）
- 预览页是专门的“仅预览 · 不处理”视图：顶部说明 + 63 个可展开片段（默认折叠，可按类型/标题/字数检查）

**它不会进入**：知识点提取、叙事逻辑、segment chain、出题、Answer、Thinking、最终统计、Model Eval。后续版本已在任务派发、pairInit、cross、knowledge/question/logic 等入口显式过滤/拒绝 `previewOnly` chunk；只用于人工预览。

## 3. 与旧切分的对比（正文）

| 项目 | 旧 length 模式（正文 136 chunks） | 本次 section 模式（155 可处理 + 1 不处理） |
|---|---:|---:|
| 正文可处理块 | 136 | 155（+19，+14%） |
| 中位数 | 10,599 | 6,641 |
| 平均 | 10,850 | 8,330 |
| 范围 | 2,094–15,358 | 1,180–38,224 |
| 超旧 max 15,371 的块 | 0 | 23（>15,371；其中17 >16k） |
| < 3,000 的块 | 1 | 15（均已 ≥1,000，未触发 skip） |
| 习题 | 混在最后小节 | 全部移出到预览专用 chunk |
| 短小节 | 被合并 | 14 个归入预览专用 chunk |

旧 chunked 正文总量约 1,475,590 字符；本提案可处理 1,291,171 + 不处理 254,170 = 1,545,341 非空白字符；另有 435 个空白分隔字符，总源文 1,545,776 字符。

## 4. 人工预览操作

1. 打开 **http://127.0.0.1:3000/#/workflow/chunk-review**
2. 左侧列表：All 156 / Processable 155 / Preview only 1；可按小节号、标题、章节、字符数搜索。
3. 点击任意一行，右侧 iframe 显示该 chunk 的原文预览（MathML 公式照常渲染）；processable 块是“切分后原文，尚未运行任何模型任务”的 source-only 预览。
4. 右上角可 **Previous / Next** 逐块检查，**Open in new tab** 单独打开；**Mark reviewed** 记录人工已检查状态（浏览器 localStorage，刷新保留；显示 `reviewed X / 156` 进度）。
5. 选择 **Preview only** 过滤，打开 `c156`：检查 63 个被排除片段（短小节、习题、前置/后置页）；每个片段默认折叠，点击展开。
6. 预览完成后，如需启动正式处理：把 Chunk Settings 的 `Chunking mode` 切到 `Section-first structural chunks`（或 run config `chunk.splitMode=section`）。**目前尚未开始任何处理/出题/测评**；正式 run 应使用新的 run-id，不覆盖现有 c47/c48 测评。

## 5. 截图

- ![Chunk Review](chunk-review-gfd.png)
- ![Preview only bucket](chunk-review-gfd-skip.png)

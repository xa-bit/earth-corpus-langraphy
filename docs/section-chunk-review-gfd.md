# GFD 按小节结构切分 Chunk + 公式短小节合并 + 15.4 小节内切分实验

- 书籍：**Introduction to Geophysical Fluid Dynamics**
- 提案 run：`section-chunks-review-v1`
- 状态：**awaiting human preview / chunk_review**；`0` 个模型任务已执行
- 正式输出（原 `earth corpus graphy`、旧预览、c47/c48 的三模型测评）**未被改写**
- 隔离预览目录：`/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy-section-review/`
- 人工预览：**http://127.0.0.1:3000/#/workflow/chunk-review**
- Local Stage Preview：**http://127.0.0.1:3000/#/workflow/local-preview**（默认自动跳到 15.4 内切实验）
- 156 个 chunk 预览：`earth corpus graphy-section-review/previews/chunks/`
- 15.4 内切实验产物：`earth corpus graphy-section-review/previews/inner-segments/section-chunks-review-v1/Introduction_to_Geophysical_Fluid_Dynamics_c106.json`

## 1. 本次规则

### 1.1 按小节结构切分

1. 每个唯一的编号小节 `N.M`（附录 `A.x / B.x / C.x`）一个候选 chunk，按原文顺序排列。
2. 每章 `Chapter N` 标题、章标题与导语并入该章**第一个小节**。
3. 小节内的 `N.M.K` 小小节保持在同一 `N.M` 块中，不再单独成块。
4. 重复编号标题去重：原清洗稿 165 个编号标题中有 6 个重复（`2.2、9.8、13.8、14.7、16.6、22.6`），只保留第一次出现。
5. 长小节不自动拆：按“每小节一个 chunk”保留，并在预览中标记 `Long section`。
6. 全书 169 个候选小节（159 章内 + 10 附录）最终生成 **156 个 chunk = 155 个可处理小节 + 1 个仅预览/不处理 chunk**。

### 1.2 短小节公式扫描（新增设置 `chunk.shortSectionFormulaMerge`，默认开启）

设置位置：**Chunk Settings → Scan short sections for formulas and merge into the preceding section**，对应 run config：

```json
{
  "chunk": {
    "splitMode": "section",
    "skipBelowChars": 1000,
    "shortSectionFormulaMerge": true
  }
}
```

扫描逻辑（`section-chunker.js#containsFormula`）：检查短小节原文是否包含 TeX 行内/行间公式（`$...$`、`$$...$$`、`\(...\)`、`\[...\]`、`equation/align/array` 等环境）或常见数学命令（`\frac`、`\partial`、`\nabla`、`\mathbf`、`\tag` 等）。

处理规则：

- 短小节（`<1000` 字符）**含公式** → 合并入**同章最近的前一个可处理小节**，保留原文顺序（追加在目标小节原文之后，并在目标小节预览中显示“公式短小节已合并入本节”）。
- 若同章之前没有可处理小节 → 将该短小节保留为独立可处理 chunk（`promotedShortSection:true`），不丢公式。
- 短小节**不含公式** → 仍归入唯一的“不处理 Chunk”。
- 所有习题部分即使含公式，也仍然全部归入“不处理 Chunk”，不参与合并。
- 关闭设置（`shortSectionFormulaMerge:false`）时：所有短小节一律进入“不处理 Chunk”。

本次扫描结果（4 个含公式短小节完成合并）：

| 短小节 | 字符数 | 公式示例 | 合并到 |
|---|---:|---|---|
| 3.6 Summary of governing equations | 939 | 行内 `$(u,v,w,p,\rho ,T$` | **3.5**（3.5 → 2,121 字符） |
| 12.3 Potential vorticity | 584 | 行间 `$$ \zeta = ... $$` | **12.2**（12.2 → 11,865 字符，+2） |
| 12.5 Wind-induced seiches and resonance in lakes | 216 | 行内 `$(f = 0)$` | **12.2**（同上；12.4 不含公式仍 skip） |
| 20.4 Western boundary currents | 209 | 行间 `$$ \tau^y = ... $$` | **20.3**（20.3 → 9,373 字符） |

> 12.5 的前一小节 12.4 不含公式且本身 <1000，会被归入不处理 Chunk，因此 12.5 合并到“同章最近的前一个可处理小节”12.2，和 12.3 一起追加；12.4 仍留在不处理 Chunk。这样既保留公式内容，也不把不含公式的短小节混入处理链。

其余 **10 个不含公式的短小节**仍进入不处理 Chunk：
`12.4 Two-layer models(364)`、`13.7 Nonlinear effects(43)`、`13.8 The Garrett-Munk Spectrum(51)`、`14.7 Penetrative convection(148)`、`15.5 Atmospheric frontogenesis(51)`、`19.6 Cloud parameterizations(953)`、`20.5 Abyssal circulation(73)`、`A.1 Budgets(300)`、`C.2 1D finite difference schemes of various orders(54)`、`C.3 Time stepping algorithms(117)`。

## 2. 最终规模（公式合并后）

### 可处理 chunk：155 个

| 指标 | 数值 |
|---|---:|
| chunk 数 | **155** |
| 字符总量 | **1,293,127** |
| 平均 | **8,343 字符**（约 2.4k tokens） |
| 中位数 | **6,641 字符** |
| 最小 | **1,223 字符**（19.1 Climate versus weather） |
| 最大 | **38,224 字符**（14.3 Turbulence closure: k-models） |
| >16,000 字符 | **17** 个 |
| >20,000 字符 | **8** 个 |

| 字符区间 | chunk 数 |
|---|---:|
| 1,000–3,000 | 15 |
| 3,000–6,000 | 55 |
| 6,000–10,000 | 45 |
| 10,000–15,371 | 23 |
| 15,371–16,000 | 0 |
| >16,000 | 17 |

合并后的目标块：3.5 = 2,121；12.2 = 11,865（+12.3、+12.5）；20.3 = 9,373。原来的 3.5(1,180) 与 20.4 合并后，可处理最小块变为 19.1 的 1,223。

### 长小节（>16,000 字符，仍按“一节一块”保留）

14.3(38,224)、6.4(31,718)、9.7(23,649)、18.1(22,415)、18.2(22,066)、7.8(21,367)、8.8(21,165)、22.3(21,083)、13.4(19,614)、9.8(19,426)、20.7(19,234)、17.4(19,195)、16.5(17,608)、6.6(17,148)、12.6(16,857)、4.6(16,741)、15.4(16,533)。

### 唯一的“仅预览 / 不处理 Chunk”（`c156`）

- 原始字符：**252,222**；归集 **59 个片段**
- 原因明细：**47 个习题** + **10 个不含公式短小节** + 前置页 1（23,828 字符） + 后置页 1（58,117 字符）
- `processable:false`、`previewOnly:true`、`skipReason:"preview_only"`；包含 `skipMembers[]`、`skipCounts`、`formulaMerge` 元数据
- 预览页明确显示“公式扫描：开启 · 已把 4 个含公式的短小节合并入前一小节（3.6→3.5、12.3→12.2、12.5→12.2、20.4→20.3），因此它们不在本块；其余短小节（不含公式）10 个仍在下方”
- 所有模型处理阶段（标题派发、logic-first framework/logicChunk、knowledge/question/logic/segment/cross/pair）都显式过滤或拒绝它；后续真实 run 不会处理此块。

覆盖：源文 1,545,776 字符，覆盖区间 1,545,351，剩余 425 字符全部为空行/空白分隔；0 个非空白缺口。`processableChars` 包含合并时追加的 `\n\n` 分隔符，因此与源文字符口径略有差异。

## 3. 下一阶段实验：15.4 Coastal upwelling 小节内切分

已新增脚本 `scripts/plan-inner-segments.js`，复用现有 `buildWindows`（knowledge 窗口切分器）做**确定性**的小节内切分，不调用任何 LLM。`15.4 Coastal upwelling` 实验已生成并显示。

- 目标 chunk：`Introduction to Geophysical Fluid Dynamics::c106`（order 106）
- 原文：**16,533 字符 / 65 个段落块**（内含 `15.4.1`–`15.4.4` 四个小小节标题）
- 切分参数：`interval=2000`、`overlap=0`、`maxChars=16000`（沿用 `buildWindows` 的目标/安全上限；按完整段落/公式语义原子微调边界，遇小节内标题在语义边界停下）
- 结果：**9 个切分块**，全部交替高亮显示，无 LLM 生成内容：

| 块 | 段落范围 | 字符数 | 高亮色 |
|---:|---|---:|---|
| 01 | p1–p5 | 1,707 | yellow `#FFF3B0` |
| 02 | p6–p11 | 2,187 | green `#D9F2D9` |
| 03 | p12–p21 | 1,633 | blue `#D9E8FB` |
| 04 | p22–p31 | 2,364 | purple `#F6DCF3` |
| 05 | p32–p42 | 2,027 | orange `#FFE3CC` |
| 06 | p43–p51 | 1,518 | teal `#D6F0F0` |
| 07 | p52–p62 | 2,025 | brown `#F0E6D6` |
| 08 | p63–p64 | 1,284 | slate `#E3E3F0` |
| 09 | p65–p65 | 1,660 | yellow（循环） |

- 平均 **1,823 字符/块**，最小 1,284、最大 2,364；保留 68 个 MathML 公式元素；块头显示 `切分块 01 / 09`、段落范围、段数与字符数；顶部有 9 个跳转 chip 与 8 色 palette 图例。
- 该实验**仅展示切分结果**：没有运行叙事逻辑、知识点、问题、Answer、Thinking、统计或测评；run 仍为 `chunk_review`、`0` 个任务；不修改 chunk/question/eval 数据。
- 显示入口：
  - **Chunk Review** 默认选中 `#106 · 15.4 Coastal upwelling`，右侧 iframe 直接显示 9 个交替高亮切分块；顶部“实验：15.4 Coastal upwelling · 9 个切分块 → 查看”可随时跳回。
  - **Local Stage Preview** 默认 run 仍为 `section-chunks-review-v1`，默认 chunk 自动切到 `#106 · 15.4 Coastal upwelling`，iframe 显示同一“Inner Segmentation Experiment”预览；chunk 下拉显示 `内切9块`。
  - 打开 9 个块的原始 JSON：`previews/inner-segments/section-chunks-review-v1/Introduction_to_Geophysical_Fluid_Dynamics_c106.json`。
- `scripts/plan-inner-segments.js` 支持 `--section=15.4`（或逗号列表）和 `--all`；本次只生成 15.4 的实验产物。若批准推广，可用 `--all` 为全部 155 个可处理小节生成内切预览。切分参数来自 `buildWindows` 的现有配置；本轮显式使用 `interval=2000 / maxChars=16000`。

## 4. 人工预览建议

1. 打开 **Chunk Review**，默认直接看到 15.4 内切实验（9 块、交替高亮、MathML 公式正常）。
2. 搜索 `3.5`、`12.2`、`20.3`，确认合并目标块内追加的公式短小节原文（顶部有绿色“公式短小节已合并入本节”提示），以及 `Merged +1` / `Merged +2` 标记。
3. 搜索 `12.4` 或点 **Preview only**，查看 `c156` 的 59 个归集片段：47 习题 + 10 不含公式短小节 + 前后置页；公式合并说明在页首。确认 `12.4` 仍在不处理块中（不含公式）。
4. 如需看其他小节原文：Chunk Review 任意行，或 Local Stage Preview 选择对应 chunk；未做内切实验的块仍为 `source-only · Awaiting Human Review` 预览。
5. 用 **Mark reviewed** 记录已检查块（进度 `reviewed X / 156`，刷新保留）；**Prev / Next / 搜索 / 过滤** 逐块检查。
6. 确认后可切换 **Chunk Settings → Chunking mode = Section-first structural chunks** 并开新 run 处理；目前默认仍为 length 模式，未启动任何处理。

## 5. 截图

- ![Chunk Review — 15.4 inner segmentation experiment](chunk-review-gfd.png)
- ![Local Stage Preview — 15.4 inner blocks](local-stage-inner-15-4.png)
- ![Preview-only bucket after formula merge](chunk-review-gfd-skip.png)

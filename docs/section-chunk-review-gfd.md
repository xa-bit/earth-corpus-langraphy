# GFD 小节 Chunk、智能内切、逻辑链与五类问题（questions-only）

- 书籍：**Introduction to Geophysical Fluid Dynamics**
- Run：`section-chunks-review-v1`
- 当前状态：**`questions_generated` / `awaiting-question-review`**；`155` 条小节逻辑链、`775` 道问题
- **Answers：0；Thinking：0**（没有生成任何回答 / 思考，也没有 Answers / Thinking 文件或任务）
- 原 `earth corpus graphy`、旧预览、此前三次模型测评 **未被改写**
- 隔离工作区：`/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy-section-review/`
- 人工预览：**http://127.0.0.1:3000/#/workflow/chunk-review**
- Local Stage Preview：**http://127.0.0.1:3000/#/workflow/local-preview**（默认落在 15.4）
- 15.4 示例页（Local Stage iframe 同款）：`earth corpus graphy-section-review/previews/chunks/Introduction_to_Geophysical_Fluid_Dynamics_c106.html`

## 1. Chunk 划分（沿用上一轮规则）

- 每个唯一编号小节 `N.M`（附录 `A.x/B.x/C.x`）一个可处理 chunk；章标题/导语并入首节；`N.M.K` 不单独成块。
- 重复编号去重（`2.2、9.8、13.8、14.7、16.6、22.6`）。
- `<1000` 字符短小节：公式扫描 **ON**，含公式则合并入同章最近的前一个可处理小节；其余进入唯一的“仅预览/不处理 chunk”；所有习题始终进入不处理 chunk。
- 公式合并：`3.6→3.5`（3.5=2,121）、`12.3→12.2`、`12.5→12.2`（12.2=11,865，+2）、`20.4→20.3`（20.3=9,373）；`12.4` 无公式留在 skip。
- 最终：**156 chunks = 155 可处理 + 1 不处理**；可处理 1,293,127 字符，中位数 6,641、平均 8,343、范围 1,223–38,224；长小节 17 个 >16k 仍整节保留；不处理 `c156` = **59 片段 / 252,222 字符**（47 习题 + 10 不含公式短小节 + 前后置页）。

## 2. 智能内切（重新切分）

新增 `src/workflow/services/inner-segmenter.js`，把旧 chunk 切分的“小节整体进块、原子保护、句子级安全切分”经验引入小节内部：

1. **有内部小标题的小节**：以 `15.4.1` 这类小小节为原子单位整体装箱，按 `maxChars=16000` 上限贪心装入同一块；**绝不在小小节中间断开**（仅当单个小小节 >16000 时才用语义窗口继续切并修复边界）。共 10 个这种小节。
2. **没有内部小标题的小节**：复用 `buildWindows`（interval=2000、overlap=0、maxChars=16000，保持语义原子/完整公式），再做**句级边界修复**（可复用旧 `splitSentencesProtected`，不切坏行内公式、小数、缩写）：
   - 回指上一块的首句前移：`This set of equations …`、`During … Equation (15.39) …`、`At superinertial …`、`If we were now … relation (15.42) …` 等，移到前一块末尾；
   - 尾随续段整段前移：`Adding to this variability …` 这类最后一块的单段续写，整段并入前一块；
   - 保持公式与其 `where/上述` 解释不拆（窗口原子已保护，句级规则再兜底）。
3. 以 `section-chunks-review-v1` 全部 155 个可处理小节回放：共 **622 个原文切分块**；145 个小节使用 `buildWindows+smart-boundary`，10 个使用 `subsubsection-atomic-pack`；每小节块数中位数 3、范围 1–15。全部产物写入 `previews/inner-segments/section-chunks-review-v1/`，`15.4` 为 focus。

### 15.4 Coastal upwelling 重新切分结果

- 原文 16,533 字符 / 65 段落，含 4 个小小节；旧实验的 9 个 ~1.8k 窗口切口已替换为 **2 个智能块**：

| 块 | 段落 | 字符 | 内容 |
|---:|---|---:|---|
| 01 | p1–p63 | **14,055** | 15.4 导语 + 15.4.1 + 15.4.2 + **15.4.3 全部** |
| 02 | p64–p65 | **2,476** | 15.4.4 Variability of the upwelling front |

- 用户指出两处切口的处理结果：
  1. `15.4.3 Finite-amplitude upwelling` 的整段内容（p33–p63，含 “If the wind … full upwelling”）并入前一块（与 15.4.1/15.4.2 同块），不再被切成多个窗口；`15.4.4` 独立一块。`At superinertial frequencies …`（p32）、“full upwelling” 全部在块 01 内。
  2. `This set of equations contains two independent x-derivatives …`（p22）所在的公式链（15.31–15.33）与后续边界条件/解同属块 01，不再出现指向上一块公式的悬空切口；`During … Equation (15.39)`（p43）等回指句也按规则处理。
- 验证：块 01 含 `At superinertial frequencies`、`This set of equations contains two independent x-derivatives`、`15.4.3 Finite-amplitude upwelling`、`full upwelling`，且不含 `15.4.4`；块 02 以 `15.4.4` 开头。切块标题/段落范围/字符数在预览页显示。

## 3. 复用已有全书逻辑链与“每个小节的总任务”

**未重新运行 book-framework / 全书总逻辑链提取。** 复用旧 run `segments-c47-c48-v1` 的 `book-framework`：

- `bookPurpose`、`globalLogic`、`chapterFramework`（chapter role / sectionLogic）原样作为上下文；
- 旧 `chunkRoles`（158 个旧 chunk 的 `roleInChapter / roleInBook / mainThread`）按**原文 source offset 重叠**映射到新 155 个小节：优先选择被小节最完整覆盖（purity 最高）的旧 chunk；新小节任务映射 **155/155 成功，0 missing**；
- 15.4 → 旧 **`c108`**（旧块整体落在 15.4 内，overlap fraction = 1.0；总任务：“聚焦海岸上升流机制与表现”，mainThread “继续围绕海岸上升流展开，将前述地转调整与能量学主线落到该过程。”）；
- 15.3 → 旧 `c107`；其它小节均得到映射后的总任务。
- 映射保存：`step 04-knowledge-questions/section-chunks-review-v1/section-task-map.json`（含每条新→旧 chunk、重叠率、role、mainThread、chapter sectionLogic）；预览页顶部显示 “Reused section task” 与旧 run / 旧 chunk 来源，注明未重跑框架。

## 4. 每小节逻辑链 + 五类问题（仅问题）

脚本：`scripts/generate-section-logic-questions.js`；提示词：`config/prompts/section-logic-chain.md`、`config/prompts/section-question-family.md`。

- 输入：小节原文、`section_task`（旧框架复用）、`book_purpose/global_logic/chapter_role/section_logic`。
- **每个小节 1 条逻辑链**（中文；`chain_title / problem / 3–6 reasoning_steps / result / conditions / importance / quick_check / evidence_quotes`），共 **155 条**。
- **每条逻辑链 1 个五题族**，共 **775 道问题**，每类各 155：
  - `qa` 正常开放问题（155）
  - `counterexample` 反问题 / hidden false premise（155）
  - `trueFalse` 判断题（155）
  - `singleChoice` 单选题（155）
  - `multiChoice` 多选题（155）
- **只生成问题**：`answersGenerated=0`、`thinkingGenerated=0`；没有调用任何 answer/thinking 阶段，没有 `answers.jsonl`、没有 thinking 产物（`step 08-thinking` 若有空目录只是预览读取时创建的，0 个文件），也没有 engine tasks（`tasks.json` 仍为空）。问题记录中**没有** `answer` / `thinking` 字段。
- 内部元数据：客观题的答案键 / `rationale`、反例题的 `false_premise / why_false / expected_correction` 会保存用于后续评分（不是模型回答）；**预览页不展示这些答案键与 rationale**，只展示题干/选项，并注明“答案键与反例标注已存内部元数据，本阶段未生成回答/Thinking”。`section-questions.jsonl` 内确实不含 `answer`/`thinking` 字段。
- 模型：`deepseek-v4.1-flash`（`effort:none`，温度 0.2 链 / 0.25 问题族）；并发 4；主生成 15:58:05–16:11:47（约 13m42s），之后对验证失败的 4 个小节（1.1、1.2、5.5、10.4）重试并修正；最终 **155/155 成功、0 failures**。重试原因：3 个问题文本含 “According to the section” 等脚手架词（加强 prompt 后通过）、1 个多选题只有 1 个正确项（重试通过）。
- 硬验证：5 类各 1 且不重复；单选择 4 个 A–D 唯一正确；多选 4–5 选项、≥2 正确且≥1 错误；TF 布尔 expected_answer；反例无泄漏词、标注完整；题面不得出现 passage/chunk/section/chain/无答案提示；证据引文需为原文逐字子串（匹配失败会重试）。
- 产物（`earth corpus graphy-section-review/step 04-knowledge-questions/section-chunks-review-v1/`）：
  - `section-logic.jsonl`（155）
  - `section-questions.jsonl`（775；每小节 5，ID `::q::qa/ce/tf/sc/mc`）
  - `section-logic/<safeChunkId>.json`、`section-questions/<safeChunkId>.json`
  - `section-task-map.json`、`section-logic-questions-summary.json`
  - 旧框架源：`.../earth corpus graphy/step 03-titles/segments-c47-c48-v1/book-framework.jsonl`
- 状态：`runs/section-chunks-review-v1/manifest.json` 更新 `logicQuestionsGeneration.status=completed`、`answersGenerated=0`、`thinkingGenerated=0`；`run-state.json` = `questions_generated` / `awaiting-question-review`。

### 15.4 生成示例

- 逻辑链标题：**海岸上升流：Ekman辐散、线性响应与有限振幅锋面**
- 6 步推理链：Ekman 辐散/跨岸环流 → 线性化方程(15.30–15.33) → 周期解(15.34–15.37) 与 $R_\omega$ → 有限振幅冲量 $I$ 与位涡守恒 → 定常调整解/case I/II 临界冲量 $(g'H)^{1/2}$、锋距 $d=I/f-R$ → 15.4.4 沿岸 Kelvin 波与锋面不稳定。
- 五题覆盖：QA（线性+有限振幅综合推导）、反例（$I>(g'H)^{1/2}$ 与“界面未出露”假设矛盾——hidden false premise）、TF（超惯性频率 $R_\omega$ 为虚数/惯性重力波）、单选（$A$ 与 $d$ 的 case I/II）、多选（15.4.4 Kelvin 波、正压/斜压不稳定、数值耗散要求）。
- 5 题证据引文均验证为原文逐字；问题中未出现 passage/section/chain 等脚手架词。

## 5. 预览与人工检查

### Local Stage Preview / Chunk Review

- 新增 `sectionLogicQuestionsPreviewHtml`：对已生成的小节显示
  1. **Reused section task** 卡片（旧 run、旧 chunk、mainThread、重叠率）
  2. **小节逻辑链**（标题、problem、3–6 步推理链、result、conditions、importance、quick_check；MathML 渲染）
  3. **五类问题**（QA、反例、判断、单选、多选；题干/选项；不展示答案键/rationale；不生成回答/Thinking）
  4. **原文智能内切块**（默认展开的 `<details>`；8 色交替高亮；块头显示块号、段落范围、段数、字符数）
- Local Stage Preview 默认 run=`section-chunks-review-v1`、默认 chunk=`#106 · 15.4 Coastal upwelling`（chunk 下拉显示 `内切2块 · 逻辑✓ · Q5`）；Chunk Review 默认同样选中 15.4，状态卡显示 `Logic chains & questions generated · awaiting review`，KPI 显示 `LOGIC CHAINS 155`、`QUESTIONS GENERATED 775（155 QA · 155 反例 · 155 判断 · 155 单选 · 155 多选 · 0 回答 / 0 Thinking）`；151→155 修复失败后全绿。
- Chunk Review 行显示 `逻辑✓ · Q5`、`智能内切 N 块`；点击任意小节在右侧 iframe 查看其逻辑链+问题+原文块；`Open in new tab` / Local Stage Preview 同样可用。
- 当前 run 仍为 `previewOnlyRun`（在 Chunk Review 可选）；tasks 为空；0 model engine tasks；本次脚本调用了 LLM 生成逻辑链与问题（2 类调用），但未运行 answer/Thinking/statistics/evaluation。
- 预览不展示答案键/rationale 是刻意设计：本阶段“只生成问题”，这些字段只存 JSON 供后续答题/评分阶段；如需查看内部兼容可读 `section-questions.jsonl`。

### 截图

- ![Chunk Review with generated logic/questions](chunk-review-gfd.png)
- ![Local Stage Preview — 15.4 logic chain, 5 questions, 2 smart source blocks](local-stage-logic-15-4.png)
- ![15.4 five question cards (questions only, no answers)](section-questions-15-4.png)
- ![Preview-only bucket after formula merge](chunk-review-gfd-skip.png)

## 6. 下一步（等待人工审阅）

请人工检查：

1. 15.4 的 2 块切分（15.4.1–15.4.3 合并、15.4.4 独立）及两处 cited 切口是否满意；
2. 其它 154 个小节的智能内切块（尤其内部小小节整块与无小标题的句级修复）；
3. 每个小节的逻辑链与五类问题是否正确、是否覆盖核心推理、是否有题面泄漏/歧义；
4. 确认后：不启动回答/Thinking 的前提下可先做去重/分类或继续按需求进入答案阶段。

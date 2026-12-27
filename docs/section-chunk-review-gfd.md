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

## 5. 预览与人工检查（已恢复“原文优先 · 逐块展开”）

上一版把“小节逻辑链 / 五类问题”作为页面顶部独立卡片，切分块另在下方、没有各自展开键，导致看起来脱离所属小节，也破坏了之前 Local Stage 的折叠阅读约定。现已按旧模式重做 `sectionLogicQuestionsPreviewHtml`：

- **页面标题直接给出所属小节**：`Introduction to Geophysical Fluid Dynamics — 15.4 Coastal upwelling`；每个切分块顶部也明确写 `切分块 01 / 02 · 所属小节 15.4 Coastal upwelling` 与段落范围/字符数，不再有“不知道属于哪个小节”的孤立逻辑链卡片。
- **默认只显示原文**：按智能内切结果交替高亮展示各个切分块（15.4 为块 01 p1–63 / 14,055 字符、块 02 p64–65 / 2,476 字符）；所有生成内容 `data-qa-panel hidden`，页面上方显示“2 个切分块 · 1 条整节逻辑链 · 5 道问题 · 默认收起”。旧 Local Stage 的“来源优先 + 右下角展开”约定已恢复。
- **每个切分块都有展开键**：
  - 块标题最右侧新增快捷 `展开生成内容 ▾`（点击后展开并自动定位到该块的生成信息，避免被 14k 长原文挡住）；
  - 原文右下方保留原风格的 `展开生成内容 · 逻辑链 1 · 问题 5 ▾`；两个按钮同一状态，展开后都变为 `收起生成内容 ▴`，再次点击收起。
  - 顶部有 `展开全部生成内容` / `收起全部`。
- **展开后显示在所属切分块内部**（不是页面顶部）：
  1. `Reused section task`（旧 run / 旧 chunk c108 / 重叠率 1.0 / 角色 / 主线程 / 所属小节 15.4）
  2. 小节逻辑链（整节 1 条；标题、problem、6 步 reasoning chain、result、conditions、importance、quick check；MathML）
  3. 五类问题（整节 5 题；QA / 反例 / 判断 / 单选 / 多选；只显示题干+选项，不显示答案键/rationale/反例标注）
  4. 说明：本阶段只生成问题，不生成模型回答 / 参考答案 / Thinking；答案键等只存内部元数据。
- **关于“整节共用”的说明**：本阶段生成粒度是“每个小节 1 条逻辑链 + 1 个五题族”（155 条链 / 775 题；不是每个切分块各生成一套）。15.4 的 2 个切分块属于同一小节，因此两块展开后都展示 `15.4 Coastal upwelling` 的同一套整节逻辑链与 5 题；系统按问题证据所在位置标注 **本块证据**（15.4 中块 01 关联 4 题，块 02 关联 multiChoice 1 题），其余标 **整节共用**。这样既恢复旧版逐块折叠体验，也不伪造“每块独立链/题”。若后续需要每个切分块各生成自己的逻辑链与问题，需另行按块生成（数量会随 622 个切分块放大），本轮未改生成粒度。
- **已验证**：默认页 2 块全部收起、0 个生成面板可见、顶部无独立逻辑链卡片；点块 01 顶部快捷 → 仅块 01 展开、自动滚动至生成面板、链/5 题可见、按钮变 `收起生成内容`；块 02 独立展开；收起全部/展开全部正常；0 page errors。Chunk Review 默认 c106 iframe 同样折叠显示。

### 截图

- ![Local Stage Preview — 15.4 source-first collapsed blocks](local-stage-logic-15-4.png)
- ![15.4 block 01 expanded — chain and five questions inside the block](local-stage-logic-15-4-expanded.png)
- ![15.4 question cards inside expanded block (no answers / Thinking)](section-questions-15-4.png)
- ![Chunk Review with generated logic/questions](chunk-review-gfd.png)
- ![Preview-only bucket after formula merge](chunk-review-gfd-skip.png)

## 6. 下一步（等待人工审阅）

请人工检查：

1. 15.4 的 2 块切分（15.4.1–15.4.3 合并、15.4.4 独立）及两处 cited 切口是否满意；
2. 其它 154 个小节的智能内切块（尤其内部小小节整块与无小标题的句级修复）；
3. 逐块展开后，所属小节、整节逻辑链与五类问题是否正确、是否覆盖核心推理、是否有题面泄漏/歧义；
4. 如认为“每个切分块应各有一套独立逻辑链与问题”，请提出，可改为按 622 个切分块分别生成（工作量约 4 倍）；当前仍按 155 个小节生成、切分块共用整节内容；
5. 确认后：不启动回答/Thinking 的前提下可先做去重/分类或继续按需求进入答案阶段。

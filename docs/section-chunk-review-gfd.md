# GFD 小节 Chunk、智能内切、逻辑链与五类问题（questions-only）

- 书籍：**Introduction to Geophysical Fluid Dynamics**
- Run：`section-chunks-review-v1`
- 当前状态：**`questions_generated` / `awaiting-question-review`**；`155` 条小节逻辑链、`775` 道问题
- **Answers：0；Thinking：0**（没有生成任何回答 / 思考，也没有 Answers / Thinking 文件或任务）
- **内切状态**：15.4 已按“中等粒度”试切为 **9 块**（1,352–2,476 字符/块；`smart-medium-window`）；其余 154 个小节暂保留上一版内切（见 §2，待确认后统一重切）。
- **API 确认**：本轮生成与探针均走 **OpenCode Go** 网关，不是 DeepSeek 官方 API：`deepseek-v4.1-flash` → provider `opencode-go`，endpoint `https://opencode.ai/inference/go/openai/v1`（模型配置与实际生成脚本都是这一条）；实测请求 URL 为 `https://opencode.ai/inference/go/openai/v1/chat/completions`。`config/models.json` 里另有一条 `deepseek-flash`（official `https://api.deepseek.com/v1`）仅作目录保留、默认/评审未使用且无 key；默认模型 `default=deepseek-v4.1-flash`。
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

## 2. 智能内切：15.4 中等粒度试切为 9 块

### 2.1 为什么再次重新切分

- 上一版用“小小节原子装箱”把 15.4 压成 **2 块**（B1 p1–63 / 14,055 字符、B2 p64–65 / 2,476 字符）：15.4.3 归前小节、回指句不再起块这两个问题修好了，但单块太长，不适合逐块阅读检查。
- 本轮把“智能边界”与“中等粒度”结合：**目标 ~1,800 字符/块，上限 3,600，下限 900**。先只对 **15.4** 试切（用户要求“先从新切分试试”），其它 154 个小节暂保留上一版内切，确认后再统一重切并重新生成对应问题。

### 2.2 算法：`inner-segmenter.js` → `smart-medium-window`

1. **语义窗口**：复用现成 `buildWindows`（`interval=1800`、`overlap=0`、`maxChars=3600`），保持完整段落、display 公式、行内公式原子（从旧 chunk 切分经验继承）。
2. **回指句/段落前移**（不切坏公式承接）：
   - `This set of equations contains two independent x-derivatives ... naturally, u vanishes ...`（p22）：去掉首句后余下小写 `naturally...` → **整个 p22 段落**前移到块 03（`15.4.2` 的方程 15.30–15.33 后）；块 04 从 `The solution to the problem...` 起。
   - `From the preceding solution, ... $R_\omega$. Far offshore ... the flow field reduces to the Ekman drift`（p29）：只把**首句**前移到块 04；`Far offshore ...` 与其后公式 **(15.38)** 同留块 05。
   - `During ... Equation (15.39) ... relation (15.42) ...`（p43）整段前移到块 06；`Formula (15.46) has a simple physical interpretation ...`（p59）只把首句前移到块 07，`The offshore Ekman velocity...` 与其后公式 (15.47) 留在块 08。
3. **小小节标题**：非最终 `15.4.3 Finite-amplitude upwelling` 的标题 + 开头段落 p33 **并入前一块**（块 05 末，紧接 `At superinertial frequencies...`），之后 `Because of the added complications...` 开始块 06 并继续 15.4.3；**最终** `15.4.4` 必须独立起块（块 09），`Adding to this variability...`（p65）整段并入。
4. **图注短标签**：`Initially / After adjustment, case I / After adjustment, case II`（p52–54）并入块 07，因此块 08 从 `In case I, the particle...` 起，不再以孤立标签开头。
5. **短块并回**：低于 900 字符的块优先并入前一块（如 p60–63 短尾并入块 08）。
- 方法名 `smart-medium-window`；只移动原文，不删改（合并所有块并还原空白后与原文逐字相同）；无 LLM 调用；交替 8 色高亮仅展示用途。

### 2.3 15.4 Coastal upwelling 试切结果：**9 块**（16,533 字符 / 65 段）

| 块 | 段落 | 字符 | 开头 → 结尾 | 智能边界说明 |
|---:|---|---:|---|---|
| 01 | p1–5 | 1,715 | 15.4 标题 / 15.4.1 开头 → `Thus, the flow pattern is rather complex.` | 小节起始 |
| 02 | p6–11 | 2,197 | `At the root of coastal upwelling...` → `...Richards (1981).` | 语义窗口 |
| 03 | p12–22 | 1,856 | **15.4.2 标题** → `...a vanishes far offshore` | 含 15.30–15.33 与整段 `This set of equations...`（p22） |
| 04 | p23–28 | 1,572 | `The solution to the problem...` → `...on the order of $R_\omega$.` | 结束于 p29 首句（回指句移入）；`Far offshore...` 在下一块 |
| 05 | p29–33 | 1,359 | `Far offshore ... the flow field reduces to the Ekman drift` → `...not applicable in such case.` | 含 (15.38) 及 `At superinertial...`；末尾含 **15.4.3 标题 + 开头 p33** |
| 06 | p34–43 | 1,537 | `Because of the added complications...` → `...when the wind ceased.` | 继续 15.4.3（15.39–15.42）；p43 `During...` 整段回移 |
| 07 | p44–54 | 1,352 | `If the wind is laterally uniform...` → `After adjustment, case II` | 15.4.3 结论、case I/II 讨论 + 图注短标签并入 |
| 08 | p55–63 | 2,453 | `In case I, the particle...` → `...formula (15.46).` | 15.4.3 尾段（15.46–15.48 等） |
| 09 | p64–65 | 2,476 | **15.4.4 标题** → `...numerical dissipation ... not excessive.` | 最终小小节独立起块；`Adding to this variability...`（p65）并入 |

- 统计：9 块；最小 1,352、最大 2,476、平均 ~1,835 字符；总计 16,517（合并空白差异来自段间换行）。旧“2 块”的 14,055 字符长块和 2,476 的 15.4.4 长块都被拆开；没有 1.3k–2.5k 以上的块。
- **关键检查**：
  - 没有任何块以 `This set of equations...`、`From the preceding solution...`、`During ... Equation (15.39)...` 或 `Batch...` 起头；
  - `15.4.3 Finite-amplitude upwelling` **不在任何块首**，标题 + 开头段并入块 05 末尾；块 06 以 `Because of...` 继续 15.4.3；
  - 块 09 以 `15.4.4 Variability of the upwelling front` 起；`Adding to this variability...` 不再作为块首；
  - 所有段落文本完整保留（移动句子/段落后按块顺序拼接 = 原文；已验证）。
- **其它 154 节**（本轮未重切）：仍为上一版内切产物；当前 `previews/inner-segments/section-chunks-review-v1/` 合计 **629 块** = 145 节 `buildWindows+smart-boundary` + 9 节 `subsubsection-atomic-pack` + 15.4 `smart-medium-window` 9 块。全量 155 节用新参数 dry-run 预计 **696 块**（每节中位数 4、范围 1–19；19 节落在 7–10 块；仅 12.6 有 1 个 5,048 字符单段块 >3600，因为那是一个不可拆的大段）——待用户确认 15.4 试切后再统一应用。
- `scripts/plan-inner-segments.js` 新默认：`--interval=1800 --max-chars=3600 --min-block-chars=900`；`--section=15.4` 只重切该节并把其它节的摘要合并回 manifest（`trialScope:["15.4"]`、`mixedStrategies:true`）；`--all` 再全量应用。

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

## 5. 预览与人工检查（原文优先 · 逐块展开 · 15.4 九块）

- **页面标题直接给出所属小节**：`Introduction to Geophysical Fluid Dynamics — 15.4 Coastal upwelling`；每个切分块顶部写 `切分块 01 / 09 · 所属小节 15.4 Coastal upwelling · p1–5 · 5 段 · 1,715 字符`。不再有脱离小节的孤立逻辑链卡片。
- **默认只显示原文**：15.4 的 9 个中等粒度切分块交替 8 色高亮；所有生成面板 `data-qa-panel hidden`，页头显示 `9 个切分块 · 1 条整节逻辑链 · 5 道问题 · 默认收起`。
- **每块都有展开键**：
  - 块标题右侧快捷 `展开生成内容 ▾`（点击后展开并自动滚动到该块生成面板，避免被长原文挡住）；
  - 原文右下方 `展开生成内容 · 逻辑链 1 · 问题 5 ▾`（原 Local Stage 习惯）；两个按钮同状态，变为 `收起生成内容 ▴`；
  - 顶部 `展开全部生成内容` / `收起全部`。
- **展开后在所属块内部显示**：`Reused section task`（旧 run / 旧 chunk c108 / 重叠率 1.0 / 角色 / 主线程 / 所属小节 15.4）→ 15.4 整节逻辑链（6 步）→ 5 类问题（QA / 反例 / 判断 / 单选 / 多选；仅题干+选项，不显示答案键/rationale/反例标注）→ 说明“0 回答 / 0 Thinking；答案键存内部元数据”。
- **“整节共用”**：当前仍是每小节 1 条逻辑链 + 1 个五题族（155 链 / 775 题；不是每个切分块各生成一套）。15.4 的 9 个切分块共用这一套整节链/题；按问题证据所在块标 `本块证据`，其余 `整节共用`（9 块下本块证据分布：块 01 `qa`、块 05 `trueFalse`、块 08 `counterexample` + `singleChoice`、块 09 `multiChoice`；其余块 0 个本块证据 → 5 题全标 `整节共用`）。这保留了旧的逐块折叠体验，也不伪造“每块独立链/题”；如需要每块独立生成，按 622/696 块量级另做。
- **已验证（Playwright）**：默认 9 块、0 个生成面板可见、顶部无独立逻辑链卡片；点块 05 顶部快捷 → 仅块 05 展开、滚动到位、链与 5 题可见、`trueFalse` 标本块证据、按钮变 `收起生成内容`；块 03 可独立展开（5 题均整节共用）；收起全部/展开全部正常；0 page errors。Chunk Review 默认 c106 iframe 同样折叠显示；`#106` 下拉显示 `内切9块 · 逻辑✓ · Q5`；Chunk Review 横幅 `smart inner split: 15.4 · 9 blocks`。

### 截图

- ![Local Stage Preview — 15.4 nine source-first collapsed blocks](local-stage-logic-15-4.png)
- ![15.4 block 05 expanded — chain and five questions inside the block](local-stage-logic-15-4-expanded.png)
- ![15.4 question cards inside expanded block (no answers / Thinking)](section-questions-15-4.png)
- ![Chunk Review with generated logic/questions](chunk-review-gfd.png)
- ![Preview-only bucket after formula merge](chunk-review-gfd-skip.png)

## 6. 下一步（等待人工审阅）

请人工检查：

1. **15.4 的 9 块中等粒度试切**（块 03 收整段 `This set of equations...`；块 05 末含 15.4.3 标题+开头；块 09 从 15.4.4 起）是否满意，块长度 1.35k–2.48k 是否合适；
2. 确认后把新 `smart-medium-window` 全量应用到其余 154 个小节（预计 696 块；其中 12.6 有一个 5,048 字符单段块需单独处理，可再切成 2 块或接受）；
3. 全量重切后，是否重新生成各小节的逻辑链 / 五题（当前 155 链 / 775 题是基于小节文本生成的，不依赖内切块，可继续复用；重生成只影响“本块证据”归属）；
4. 是否要把“每个切分块一套独立逻辑链与问题”作为下一步（工作量约 4 倍）；
5. 本轮只改切分与预览，未改答案/Thinking（仍为 0），也未重跑全书框架与旧测评。

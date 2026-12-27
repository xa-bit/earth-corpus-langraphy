# GFD 小节 Chunk、智能内切、逻辑链与五类问题（questions-only）

- 书籍：**Introduction to Geophysical Fluid Dynamics**
- Run：`section-chunks-review-v1`
- 当前状态：**`questions_generated` / `awaiting-question-review`**；`155` 条小节逻辑链、`775` 道问题
- **Answers：0；Thinking：0**（没有生成任何回答 / 思考，也没有 Answers / Thinking 文件或任务）
- **内切状态**：全部 155 节已按“**小小节边界优先的中等粒度**”重切：**693 块**（145 节 `smart-medium-window` + 10 节 `subsubsection-aware-medium-window`）；**块不跨 `N.M.K` 小小节**（仅总长 <900 字符的过短小小节可并回前块，共 2 处）；**15.4 = 9 块**（15.4.1→2、15.4.2→3、15.4.3→3、15.4.4→1）。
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

## 2. 智能内切：小小节边界优先的中等粒度重切（全部 155 节 → 693 块）

### 2.1 规则修正

- 上一版（v3）为了压缩块数，把 **15.4.3 标题 + 开头 p33 并入块 05 末尾**，块 06 再从 `Because of...` 继续 15.4.3——这仍然造成**跨小小节**（一个块里混了 15.4.2 尾 + 15.4.3 开头）。
- 新规则（用户：“在 chunk 内切分小节时，尽量避开这种跨小章节情况。除非小章节过短”）：
  1. **默认：块绝不跨 `N.M.K` 小小节**。小小节标题 + 其全部内容属于同一组，块只在组内切；
  2. **例外：小章节过短**（总长 < `minBlockChars=900` 字符）时才允许并入前一块（前提合并后 ≤ maxChars=3600）；首个组没有前块则保持独立；
  3. 组内仍用中等粒度语义窗口（~1,800 目标、3,600 上限）+ 回指句/段落前移、图注标签回移、尾随续段与短块并回——这些“智能边界”只在**同一小小节内**生效，不再跨小小节。
- 已对全部 **155 个可处理小节**执行 `scripts/plan-inner-segments.js --all --focus=15.4`：**693 块**；145 个无内部小标题的小节用 `smart-medium-window`，10 个含内部小小节的小节用 `subsubsection-aware-medium-window`（含 15.4）。无 LLM 调用。
- 全量结果：每节 1–19 块（中位数 4）；块字符 587–5,048，中位数 1,849、均值 1,864；7–10 块的小节 19 个；<900 字符的块 2 个（18.1 章节导语 613；12.6 尾块 587 无法并回 4,139 的块）；>3,600 字符的块 2 个（12.6 的 p1=5,048、p31=4,139，均为单个不可拆长段）。**15.4 本身 9 块、947–2,476 字符，全部在 900–3,600 内。**
- **短小小节并入前块**的 2 处：`2.7.2`（622 字符）→ 并入 `2.7.1` 所在块；`20.3.2`（560 字符）→ 并入 `20.3.1` 所在块。18.1 首组（613 字符，章导语）无前块，保持独立块。15.4 的四个小小节均 >900，**没有任何跨小小节合并**。
- 含小小节小节的组结构（组按 `N.M.K` 标题切；首个 `N.M.K` 之前的内容作为独立导语组）：`2.7 → 6 块`、`4.6 → 8`、`4.8 → 6`、`5.1 → 7`、`8.1 → 5`、`13.4 → 11`、`13.6 → 4`、`15.4 → 9`、`18.1 → 11`、`20.3 → 4`。

### 2.2 15.4 Coastal upwelling 重切结果：**9 块**

| 块 | 段落 | 字符 | 所属小小节 | 开头 → 结尾 / 边界说明 |
|---:|---|---:|---|---|
| 01 | p1–5 | 1,715 | 15.4.1 | `15.4 Coastal upwelling` / `15.4.1` 标题 → `Thus, the flow pattern is rather complex.` |
| 02 | p6–11 | 2,197 | 15.4.1 | `At the root of coastal upwelling...` → `...Richards (1981).` |
| 03 | p12–22 | 1,856 | 15.4.2 | **`#### 15.4.2` 标题** → `...a vanishes far offshore`（含 15.30–15.33、整段 p22 `This set of equations...`） |
| 04 | p23–28 | 1,572 | 15.4.2 | `The solution to the problem...` → `...on the order of $R_\omega$.`（p29 首句前移到此） |
| 05 | p29–32 | 947 | 15.4.2 | `Far offshore ... reduces to the Ekman drift` + (15.38) + `At superinertial...` → `...filling the entire basin.` **块止于 15.4.2 末尾** |
| 06 | p33–43 | 1,949 | 15.4.3 | **`#### 15.4.3 Finite-amplitude upwelling` 标题 + 开头**（p33）→ ... → `...when the wind ceased.`（p43 `During...` 回移至此） |
| 07 | p44–54 | 1,352 | 15.4.3 | `If the wind is laterally uniform...` → 末尾含 `Initially / After adjustment, case I / After adjustment, case II` 标签 |
| 08 | p55–63 | 2,453 | 15.4.3 | `In case I, the particle...` → `...formula (15.46).` |
| 09 | p64–65 | 2,476 | 15.4.4 | **`#### 15.4.4 Variability of the upwelling front` 标题** → `...numerical dissipation ... not excessive.`（`Adding to...` p65 并入） |

- 组 → 块数：**15.4.1 → 2 块（01–02）、15.4.2 → 3 块（03–05）、15.4.3 → 3 块（06–08）、15.4.4 → 1 块（09）**；每个块完整落在一个小小节内，**没有块跨 15.4.x 边界**。
- 关键检查：
  - 块 05 结尾是 `These radiate outward, filling the entire basin.`（15.4.2 结束），**不再包含 `15.4.3` 标题或 p33**；
  - 块 06 以 `#### 15.4.3 Finite-amplitude upwelling` 起头，15.4.3 全文在块 06–08；
  - 块 09 以 `#### 15.4.4` 起头；
  - `This set of equations...`（p22）在块 03 内且不在块首；`From the preceding solution...`（p29 首句）在块 04 末尾，块 05 以 `Far offshore...` 继续并带公式 (15.38)；`During...`（p43）并入块 06 末尾；`Adding to...`（p65）并入块 09；图注标签（p52–54）在块 07 末尾、块 08 以 `In case I...` 开头；
  - 所有块字符 947–2,476；9 块；原文只移动不删改，合并后逐字对应原文。
- 关于之前的两个要求：“15.4.3 归前小节”与“不要从 This set of equations 起块”在本版以**不跨小小节 + 组内回指修复**实现：15.4.3 现在有自己的组，但**不把它的标题/内容混进 15.4.2 的块**；`This set of equations` 仍在 15.4.2 内与公式同块。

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
- **默认只显示原文**：15.4 的 9 个中等粒度切分块交替 8 色高亮（每块完整属于一个 15.4.x 小小节）；所有生成面板 `data-qa-panel hidden`，页头显示 `9 个切分块 · 1 条整节逻辑链 · 5 道问题 · 默认收起`。
- **每块都有展开键**：
  - 块标题右侧快捷 `展开生成内容 ▾`（点击后展开并自动滚动到该块生成面板，避免被长原文挡住）；
  - 原文右下方 `展开生成内容 · 逻辑链 1 · 问题 5 ▾`（原 Local Stage 习惯）；两个按钮同状态，变为 `收起生成内容 ▴`；
  - 顶部 `展开全部生成内容` / `收起全部`。
- **展开后在所属块内部显示**：`Reused section task`（旧 run / 旧 chunk c108 / 重叠率 1.0 / 角色 / 主线程 / 所属小节 15.4）→ 15.4 整节逻辑链（6 步）→ 5 类问题（QA / 反例 / 判断 / 单选 / 多选；仅题干+选项，不显示答案键/rationale/反例标注）→ 说明“0 回答 / 0 Thinking；答案键存内部元数据”。
- **“整节共用”**：当前仍是每小节 1 条逻辑链 + 1 个五题族（155 链 / 775 题；不是每个切分块各生成一套）。15.4 的 9 个切分块共用这一套整节链/题；按问题证据所在块标 `本块证据`，其余 `整节共用`（9 块下本块证据分布：块 01 `qa`、块 05 `trueFalse`、块 08 `counterexample` + `singleChoice`、块 09 `multiChoice`；其余块 0 个本块证据 → 5 题全标 `整节共用`）。这保留了旧的逐块折叠体验，也不伪造“每块独立链/题”；如需要每块独立生成，按 622/696 块量级另做。
- **已验证（Playwright）**：默认 9 块、0 个生成面板可见、顶部无独立逻辑链卡片；点块 05 顶部快捷 → 仅块 05 展开、滚动到位、链与 5 题可见、`trueFalse` 标本块证据、按钮变 `收起生成内容`，且块 05 源文结尾为 `These radiate outward, filling the entire basin.`；点块 06 顶部快捷 → 块 06 以 `15.4.3 Finite-amplitude upwelling` 起头；块 03 可独立展开（5 题均整节共用）；收起全部/展开全部正常；0 page errors。Chunk Review 默认 c106 iframe 同样折叠显示；`#106` 下拉显示 `内切9块 · 逻辑✓ · Q5`；Chunk Review 横幅 `smart inner split: 15.4 · 9 blocks`。

### 截图

- ![Local Stage Preview — 15.4 nine source-first collapsed blocks](local-stage-logic-15-4.png)
- ![15.4 block 05 expanded — chain and five questions inside the block](local-stage-logic-15-4-expanded.png)
- ![15.4 question cards inside expanded block (no answers / Thinking)](section-questions-15-4.png)
- ![Chunk Review with generated logic/questions](chunk-review-gfd.png)
- ![Preview-only bucket after formula merge](chunk-review-gfd-skip.png)

## 6. 下一步（等待人工审阅）

请人工检查：

1. **15.4 的 9 块**是否满足：15.4.1→2 块、15.4.2→3 块、15.4.3→3 块、15.4.4→1 块；块不跨 15.4.x；块 05 止于 p32（15.4.2 末尾），块 06 从 15.4.3 标题起；块长 947–2,476；
2. 其它 9 个含小小节的小节的分组/块数（2.7=6、4.6=8、4.8=6、5.1=7、8.1=5、13.4=11、13.6=4、18.1=11、20.3=4）以及 2 处短小小节并入（2.7.2→2.7.1、20.3.2→20.3.1）是否可接受；
3. 12.6 仍未解决的长段：p1=5,048、p31=4,139 两个单段块，以及 587 字尾块（无法并入前块）；其余块均 ≤3,600。是否要单独按句切这些不可拆长段（会需要保护公式/句界）？
4. 全量应用后，各小节逻辑链 / 五题（155 链 / 775 题）仍有效且未重生成；只改变了问题与切分块的“本块证据”归属（15.4 同前）；答案 / Thinking 仍为 0；
5. “每个切分块各一套逻辑链与问题”仍是更大工作量选项（693 块量级，约 4 倍），如需要请指示；否则当前维持“整节 1 链 + 5 题，切分块共用”。

# GFD 小节 Chunk、智能内切、逻辑链与五类问题（questions-only）

- 书籍：**Introduction to Geophysical Fluid Dynamics**
- Run：`section-chunks-review-v1`
- 当前状态（2026-12-27 覆盖后）：**`chapter15_objective_evaluated` / `chapter15_objective_round_complete`**；`155` 条小节逻辑链、**`817` 道问题**（Chapter 15 六节已按目标题轮重做：每节 6 基础判断/选择 + 6 一对一陷阱题 = 72；其余 149 节保持 v1 5 题）。
- **Answers/Thinking**：仅 Chapter 15 的 **36 道陷阱题**生成参考 `Thinking` + `Answer`（`step 07-answer` / `step 08-thinking`，内部元数据，不在题面展示）；基础题按答案键，不生成参考答案；旧 149 节仍为 0。
- **Chapter 15 目标题轮（最新，覆盖旧 15.4 v2）**：每节 2 判断 + 2 单选 + 2 多选（**多选 4 选项 / 恰好 2 正确**），6 道陷阱题逐一 `trapOf` 对应基础题；每节 3 陈述句 + 3 问句（由 chunkId 种子洗牌）；陷阱题 false premise 必须显式写在题面，禁用 “If not / whether” 等提示词；通过 `chapter15-trap-audit`。36 道基础题过 source audit + blind review；36 道陷阱题过 trap audit 并生成参考 thinking/answer。**DeepSeek V4.1 Flash + Qwen4 closed-book 测评（144 份作答）：92 对 / 7 半 / 45 错，平均 66.3%（DS 72.2%，Qwen4 60.4%）；52 个非正确项全部归因为 model issue，question defect = 0**。详见 [chapter15-objective-round.md](chapter15-objective-round.md)。
- **历史记录（已被覆盖）**：下方 §4–§5 描述的是 2026-12-27 早些时候“15.4 v2：12 步链 + 9 题、779 题”的旧轮次；该轮 Chapter 15 的链/题与统计已被上述目标题轮替换，保留此段作为历史过程记录，当前数字以本页顶部与 `docs/chapter15-objective-round.md` 为准。
- **命名**：界面中文统一显示 **陷阱题**（英文 **Trap question**），不再用“反问题 / Counterexample”作为中文标签；内部 `kind` 仍为 `counterexample`、`counterexample` 注解字段保持不变（兼容已有 prompt / schema / 数据）。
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

## 4. 每小节逻辑链 + 问题集（questions-only，v2 质量门）

脚本：`scripts/generate-section-logic-questions.js`；提示词：`config/prompts/section-logic-chain.md`（v2）、`config/prompts/section-question-family.md`（v2）、`config/prompts/section-question-source-audit.md`、`config/prompts/section-question-blind-review.md`。

### 4.1 当前产物（155 节：154 节 v1 + 15.4 v2）

- `section-logic.jsonl`：**155 条**（154 条旧 v1 + 15.4 的 `schemaVersion: section-logic-chain-v2`）。
- `section-questions.jsonl`：**779 道** = 154 节 × 5（v1）+ 15.4 × 9（v2）。按题型：QA 157、counterexample 155、trueFalse 156、singleChoice 156、multiChoice 155。15.4 的 9 题全部 `questionSetVersion:"v2"`、`qualityStatus:"source+blind-passed"`。
- 只生成问题：`answersGenerated=0`、`thinkingGenerated=0`；没有 answers.jsonl、没有 thinking 产物、没有 engine tasks（tasks.json 仍空）；问题行没有 `answer` / `thinking` 字段。答案键、rationale、陷阱题标注、盲额定答与 source audit 结果都只是内部元数据，预览不展示。
- 15.4 的 9 题：Q01 QA（Ekman 辐散机制 + 为何非纯跨岸环流）、Q02 QA（ω>f 的空间结构 + 海盆后果）、Q03 Counterexample（I>√g'H 与“未出露”能否共存）、Q04 TF（远场 Ekman 漂移 + 低频惯性振荡）、Q05 单选（I>I_c 的 Case II 结果）、Q06 单选（ω≪f 的极限）、Q07 多选（综合：Ekman 机制 / 赤道上升流 / case I 的 v(0)=I / Kelvin 波 / 锋面不稳定与模拟要求）、Q08 QA（I 如何决定 A：两支 + 临界）、Q09 TF（d=I/f−R 的物理解释）。
- 15.4 的 12 步链：1 Ekman 机制 → 2 其他实例（赤道/冰缘）→ 3 模型方程 → 4 线性化/周期解 → 5 频率区间（含远场）→ 6 **设置切换** + 风脉冲 → 7 位涡守恒/定常解 → 8 临界冲量 + 两支 → 9 d=I/f−R 解释 → 10 **沿岸变化（Kelvin 波）** → 11 **锋面不稳定性（正压/斜压）** → 12 数值含义。新增字段：`setup_transition`、`dimensional_checks`（含 Rω、R、I、I_c、d 的公式与量纲）。
- 15.4 以外 154 节仍未重生成 v2：它们的逻辑链/五题是 v1（每类 1 道；存在 Q1 过长等问题）；对 15.4 的修复和 v2 生成器已就绪，确认后可 `--all` 重跑。

### 4.2 v2 逻辑链校验（防止事实/结构错误）

`section-logic-chain.md` v2 + `validateChain`：

1. **3–12 步**；**一步只讲一个机制簇**；明确禁止同一 step 同时讲 Kelvin 波与锋面不稳定（验证器检测到含 Kelvin + 不稳定/正压/斜压 会拒绝并要求拆步）。
2. **设置切换**：若同时涉及线性与有限振幅设置，`setup_transition` 必填；首个新设置步骤以“设置切换……”开头；验证器强制 `setup_transition` 非空（对混合设置文本）。
3. **量纲**：每链至少 2 条 `dimensional_checks`（quantity/formula/dimension）；`R_ω`、`R` 等必须带平方根；`I` 与 `I_c` 是速度量纲（m/s），不是“速度×时间”；验证器会拒绝“速度×时间 / velocity×time”的写法；变形半径无根号的典型错也由 dimensional guard 拒绝。
4. **分支/临界**：`I<I_c`、`I=I_c`（临界，A=H、d=0）、`I>I_c` 明确；case I（A=I√(H/g')）与 case II（A=H e^{d/R}、锋处 v=√(g'H)、d=I/f−R）分开；正压↔动能、斜压↔位能的配对必须正确（验证器检查）。
5. 其他原有硬验证（evidence 逐字子串、中文链、影视化 none 等）保留；生成链失败会带验证错误重试（最多 4 次）。

### 4.3 v2 问题集（多题 + source-blind + dual review）

`section-question-family.md` v2：**不再固定每类 1 题**；输出 5–14 个 item（实际目标 8；15.4 为 9 题），至少 1 个每类，可多个同类；每 item 只聚焦一个任务、避免 (a)(b)(c) 大类拼接；题面/选项必须对“没读过原文、也不是海洋学专家”的强 STEM 读者自足；选项错误须为不同概念错误、明确错误（不按本文约定才错，不能只在某种语境成立）；临界等式/分支需要明确；陷阱题题必须是自洽的“能否同时成立/识别冲突并给出正确状态”任务（不能要求从矛盾前提出发算数值）。

**两道评审闸**（每轮生成后都跑；全部通过才接受；否则带 failure 与审查 JSON 重生成，最多 3 轮）：

1. **Source audit**（看原文 + 链 + 题 + 选项 + key/rationale + 陷阱题标注）：逐 item 检查 key 是否与原文/题设一致、是否漏/多 key、所有公式/单位/括号定义/不等式/临界等式是否正确、干扰项是否仅“按本文约定才错”或过于显然、item 是否自洽。输出 `key_ok / missing_correct_options / extra_correct_options / factual_errors / issues / verdict`。
2. **Blind review**（只看公开题干 + 选项，不看原文/链/答案键）：假设作答者没读过原文、也不是海洋学专家；逐 item 作答并 check 所有符号/假设是否自足；对每个选项给 `correct | incorrect | depends_on_unstated_assumptions | context_dependent`；还要 flag `compound_task / undefined_symbol / not_self_contained / distractor_too_obvious` 等。

`evaluateSourceAudit` / `evaluateBlindReview` 程序比对：key 是否一致、every option verdict 是否 match key、有无 issues。15.4 最终 v2 题集两闸均 **attempt 1 通过**（`qualityGate.rounds = [{attempt:1, sourceOk:true, blindOk:true}] `；期间早期 draft 的 Q5 源-盲冲突已由 source+blind 双闸修复）。完整评审 JSON 存于 `section-questions/Introduction_to_Geophysical_Fluid_Dynamics_c106.json` 的 `qualityGate`，仅内部可见；预览不显示。

### 4.4 用户审稿意见核验（哪些属实）

| # | 审稿意见 | 核验结论 | 处理 |
|---|---|---|---|
| 1 | 逻辑链/结果缺平方根，R_ω=g'H/(f²−ω²)、R=g'H/f | **不属实（数据中不存在）**：原链与现链 JSON 都含 `\sqrt{g'H/(f^2-\omega^2)}` / `\sqrt{g'H}/f`；MathML 有 `msqrt`，截图也有根号。**但**复制页面纯文本时 MathML radical 不进入 innerText（annotation 仍有 TeX），可能因此被读成无根号 | 加 `dimensional_checks` 结构化字段 + 无根号 guard；预览不依赖纯文本复制；核对用原始 JSON/TeX annotation。 |
| 2 | 线性周期响应与有限振幅调整连接过紧，应明确转折 | **属实（清晰度问题）**：旧链没有显式“设置切换”，但两套设置已分别提及弱风/有限风事件 | v2 增加 `setup_transition`；第 6 步以“设置切换：前面的线性周期解不再适用”开头；第 5 步只谈线性周期解，第 6 步起进入有限振幅。 |
| 3 | 第三步远场描述需更准确，需区分 Ekman drift 与 inertial oscillations、ω≪f 与 ω>f | **基本属实（旧链 step3 只写“Ekman漂移叠加惯性振荡”；长周期惯性与超惯性辐射在 result/quickCheck 中已有但不完整）** | v2 第 5 步明确远场 Ekman 漂移 + 惯性振荡、ω≪f 时惯性远小于 Ekman、ω>f 转为辐射惯性重力波；第 4 步给出 R_ω 和周期解。 |
| 4 | 第五步有限振幅解需区分 case I/II，临界等号；R 修正后 d 才量纲正确 | **属实（旧链虽写 A=He^{d/R} 与临界冲量，但把两支写得较紧、未点明临界等号；R 本身旧链有根号）** | v2 第 8 步分 `I<I_c`、`I=I_c`（A=H,d=0）、`I>I_c` 三支；明确 case I/II 不同终态；`d=I/f−R` 与 `R=√(g'H)/f` 同步；quickCheck 专门检查 I/f、R、I_c 量纲。 |
| 5 | 第六步混合 Kelvin 波、锋面剪切、正压/斜压不稳定三个层次 | **属实（旧链 step6 用一个 step 连接三件事）** | v2 拆成第 10 步（沿岸变化/Kelvin 波）、第 11 步（锋面剪切、正压↔动能、斜压↔位能）、第 12 步（数值含义/耗散分辨率）；验证器强制拆开 Kelvin 与不稳定。 |
| Q2 | 陷阱题题“未出露 + I>√g'H”矛盾，却又要求算 A、v(0)，任务不自洽 | **属实（作为陷阱题标注正确，但题目任务 ill-posed）** | v2 Q03 改成“Can this steady state exist? If not, identify conflicting assumption and give correct regime/relation”；隐藏错误前提仍在内部 annotation；两闸通过。 |
| Q4 | 单选 stem 未定义 R；v(0)=I 只适用 case I；I=I_c 等号不清；干扰项有的是明显量纲错 | **部分属实**：旧单选 stem 确实未定义 R（仅 B/C 中出现），选项 I≤/I≥ 重叠；部分干扰项属量纲错误。 | v2 单选 Q05 定义 `I`、`I_c`、`R`；I>I_c 分支；干扰项分别为“误用 case I”“临界当一般”“符号/速度错”；Q06 低频极限另有 4 个选项。 |
| Q1 | 过长，6–7 个小问机械拼接；写线性化方程缺定义 | **属实** | 多题许可：15.4 拆成 9 题；QA Q01 只做机制解释；Q02 只做 ω>f；Q08 只做 A 的两支；写方程/推导不再要求未给定义。 |
| Q3 | TF 与 Q1 重复、偏复述、深度不足 | **属实（设计质量）** | Q04 TF 考远场+低频极限，Q09 TF 考 d 的物理解释；Q02 QA 要求解释超惯性振荡/辐射；不同题覆盖不同链环。 |
| Q5 D | D 可能是学科推断，原文未明确数值耗散/地形分辨率 | **不属实（原文 p65 明确）**：原文：“Irregularities in the topography and coastline may play influential roles and require adequate spatial resolution, while accurate simulation of the instabilities is only possible if the numerical dissipation of the model is not excessive.” | 不需删 D；原始 Q5 真正的问题是题干只强调锋面变率/不稳定而 A 考 Kelvin 波，已由多题拆分（Q07 题干明确涵盖 coastal upwelling and its variability；Q08/Q09 分别单考 front）。 |
| Q5 B | （本轮新发现）旧多选的 PV 选项被盲审判错、导致 key 被改成 A,C；但**原文 p44–46 明确** uniform wind 时 PV 在风事件期间与调整期间都守恒 | **源-盲冲突**（盲审不知原文，认为风应力不保 PV）；不是用户原列项，但是同一类风险 | 双闸修复策略：source audit 要求 key 服从原文；盲审若因未给假设判错，修复必须把假设写进 stem 或换选项，**不能反改 key**；v2 最终 Q07 不再包含该 PV 选项。 |

结论：用户列出的“事实错误”中，**平方根缺失与 Q5 D 原文支持不足不成立**；其余属于**真实的结构/自足性/表达清晰度问题**（转折、分支、机制混合、陷阱题任务、Q1 过长、选项定义与干扰项）。已按 v2 程序化处理。

## 5. 预览与人工检查（原文优先 · 逐块展开 · 15.4 九块 · v2 九题）

- **页面标题直接给出所属小节**：`Introduction to Geophysical Fluid Dynamics — 15.4 Coastal upwelling`；每个切分块顶部写 `切分块 01 / 09 · 所属小节 15.4 Coastal upwelling · p1–5 · 5 段 · 1,715 字符`。不再有脱离小节的孤立逻辑链卡片。
- **默认只显示原文**：15.4 的 9 个中等粒度切分块交替 8 色高亮（每块完整属于一个 15.4.x 小小节）；所有生成面板 `data-qa-panel hidden`，页头显示 `9 个切分块 · 1 条整节逻辑链 · 9 道问题 · 默认收起`。
- **每块都有展开键**：块标题右侧快捷 `展开生成内容 ▾`（自动滚动到生成面板） + 原文右下方 `展开生成内容 · 逻辑链 1 · 问题 9 ▾`；两个按钮同状态，变为 `收起生成内容 ▴`；顶部 `展开全部生成内容` / `收起全部`。
- **展开后在所属块内部显示**：`Reused section task`（旧 run / c108 / 重叠率 1.0 / 角色 / 主线程 / 所属小节）→ 小节逻辑链（12 步；Problem、**Setup transition 设置切换**、Reasoning chain、Result、Conditions、Importance、Quick check；MathML）→ 9 题（题干/选项；不显示答案键/rationale/陷阱题标注）→ 说明“0 回答 / 0 Thinking；答案键存内部元数据”。
- **“整节共用”**：每小节仍 1 条链 + 一个题集（15.4 为 9 题；其余 154 节 5 题）；15.4 的 9 个切分块共用同一套整节 9 题；按证据所在块标 `本块证据`，其余 `整节共用`。当前 15.4 本块证据分布：块 01 Q01(qa)；块 05 Q02(qa)、Q04(tf)、Q06(sc)；块 08 Q03(counterexample)、Q05(sc)、Q08(qa)、Q09(tf)；块 09 Q07(multiChoice)；其余块 0 个本块证据 → 9 题全标整节共用。这仍不是“每块独立链/题”；如要按块生成需另做。
- **已验证（Playwright）**：默认 9 块、0 个面板可见、页头 `逻辑链 + 9 题`、`9 道问题（正常问题 · Counterexample · True / False · Single choice · Multiple choice）`；点块 06 顶部快捷 → 展开只显示所属 15.4 链（12 步、Setup transition 可见）与 9 题；块 03 可独立展开；收起全部/展开全部正常；0 page errors。Chunk Review 默认 c106 iframe 同样折叠；`#106` 下拉 `内切9块 · 逻辑✓ · Q9`，Chunk Review 顶部 779 题 / 155 链。
- **注意克隆/复制**：浏览器复制 MathML 可能丢失根号（innerText 不含 radical），核对公式请用原始 JSON 的 LaTeX/annotation，或截图。

### 截图

- ![Local Stage Preview — 15.4 nine source-first collapsed blocks](local-stage-logic-15-4.png)
- ![15.4 block 06 expanded — 12-step chain with setup transition and nine questions](local-stage-logic-15-4-expanded.png)
- ![15.4 question cards inside expanded block (no answers / Thinking)](section-questions-15-4.png)
- ![Chunk Review with generated logic/questions](chunk-review-gfd.png)
- ![Preview-only bucket after formula merge](chunk-review-gfd-skip.png)

## 6. 下一步（等待人工审阅）

请人工检查：

1. **15.4 v2 逻辑链**（12 步；第 6 步设置切换；第 10 步 Kelvin、第 11 步不稳定拆分；`setup_transition` 与 `dimensional_checks`）和 **9 题**（3 QA / 2 TF / 2 SC / 1 陷阱题 / 1 多选）是否满意；
2. **15.4 的 9 块**（15.4.1→2、15.4.2→3、15.4.3→3、15.4.4→1；947–2,476 字符；不跨小小节）是否满意；
3. 确认后对**其余 154 节**执行 v2 全量重生成（多题、source audit + blind review、链 v2），预计调用量明显增加（每节约 3–5 次调用）；会覆盖现有 154 节的 v1 链/题；
4. 是否接受 15.4 当前 12 步链长度；是否要把“其他实例（赤道/冰缘）”“数值含义”进一步压缩（可调 prompt 到 10–11 步）；
5. 12.6 的两个单段大块（5,048 / 4,139）与 587 字尾块是否要按句拆；按块独立链/题仍是另议的 4 倍工作量选项。

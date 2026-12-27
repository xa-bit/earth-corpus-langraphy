# Chapter 15 — 目标题轮（base + trap）生成与 DeepSeek / Qwen4 测评

- 日期：2026-12-27
- Run：`section-chunks-review-v1`
- 适用范围：**Chapter 15 全部 6 个可处理小节** — 15.1 Thermal wind、15.2 Geostrophic adjustment、15.3 Energetics of geostrophic adjustment、15.4 Coastal upwelling、15.6 Numerical handling of large gradients、15.7 Nonlinear advection schemes。
  - 当前切分里没有独立的 15.5 chunk（`chunks.jsonl` 中 Chapter 15 只有以上 6 节 + preview-only 汇总块），因此“15 章全部处理”= 这 6 个 processable 小节。
- 生成模型：`deepseek-v4.1-flash`（OpenCode Go gateway）。
- 测评模型（仅这两个）：`deepseek-v4.1-flash`（OpenCode Go）+ `qwen4`（vLLM local，`Mohammed-nabulsi/Qwen4-35B-A3B-AWQ-W4A16`）。
- 测评输出：`earth corpus graphy/evaluations/section-ch15-objective-ds-qwen4-v1/`。
- 本轮结果**覆盖**了 Chapter 15 原来的逻辑链/问题集（包括 15.4 的旧 v2 9 题、其余 5 节的 v1 5 题），以及同名 eval 目录；旧的 149 节未重跑。

## 1. 本轮实现的设计

### 1.1 只生成“判断 / 选择”基础题

每节 **6 道基础题 = 2 判断 + 2 单选 + 2 多选**，没有 QA、没有单独的开放题：

| 题型 | 数量/节 | 规格 |
|---|---:|---|
| `trueFalse` | 2 | 1 真 + 1 假；陈述句形式，不写 “True or false?” |
| `singleChoice` | 2 | 4 选项 A–D，1 个正确 |
| `multiChoice` | 2 | **4 选项 A–D，恰好 2 个正确**（2–3 的约束；不是 4/5 个正确） |

基础题有答案键与 rationale，经 **source audit + blind review** 双闸；blind 对 TF 的措辞类提示作为 warning，选择题的 key / option audit 仍是硬闸。

### 1.2 陷阱题与基础题一一对应

- 每节 6 道陷阱题，**`trapOf` 逐一绑定到同节的 6 道基础题**（`B01→T01` … `B06→T06`），不是额外独立出题；36 条 `trapOf` 全部能解析到同 chunk 的 base 题。
- 陷阱题 `kind` 仍为 `counterexample`（中文 UI 显示 **陷阱题**）；每条只有一个 load-bearing **false premise**，`counterexample.{falsePremise,whyFalse,expectedCorrection}` 存内部标注。
- **false premise 必须显式写在题面 `text` 中**（公式、给定关系、条件或陈述里的断言），不能只藏在标注里；若题面只是正确的推导题而当不了陷阱，会被 `chapter15-trap-audit` 拒绝。
- 题面禁止提示词：`if not`、`if any`、`whether`、`is this correct?`、`do you agree?`、`check whether`、`identify the error`、`what is wrong`、`comment on`、`explain why or why not`、`spot the error`、`false premise`、`counterexample`、`trap`。
- 陷阱题没有 options（自由回答 / 科学判断）；so 陷阱题的评测由 judge 按 hidden annotation 判分（见 §2）。
- **只回指当前 chunk**：每条 trap 的 `trapOf`、`evidence_quotes` 和 source 文本都来自同一小节；没有跨 chunk 的 trap。

### 1.3 陷阱题的随机形态（一半陈述句 / 一半问句）

- 每节 6 道 trap 中 **3 条 `statement` + 3 条 `question`**（全章 18 + 18），由 `sha1(chunkId)` 种子对 `["statement","statement","statement","question","question","question"]` 做确定性洗牌。
- `form: "statement"`：**纯陈述句**，不含问号、不含请求/疑问句；读起来像一句科学断言，不是提问。对该类陷阱题，参考 **answer 必须指出问题**（如 “This statement is false because …”），并在 thinking 中定位错误前提。
- `form: "question"`：正常外观的问题/任务，但题面 setup 已显式包含错误关系/假设；不出现 “If not / whether” 等提示。

### 1.4 陷阱题的 Thinking + Answer

- 只对 **36 道陷阱题**生成参考 `thinking` 与 `answer`（base 题不生成，按 key 评分）：
  - `step 07-answer/section-chunks-review-v1/answers.jsonl`：36 条 `answer`，`answerOrigin: model-generated-trap-reference`。
  - `step 08-thinking/section-chunks-review-v1/thinking.jsonl`：36 条 `thinking`。
- 对 `statement` 陷阱，answer 明确写出该陈述不成立/错在哪并给正确结论；对 `question` 陷阱，answer 必须点破题面错误前提并给出正确关系，而不是顺着错误前提算下去。
- 参考 thinking/answer 由同一生成模型（DeepSeek）生成；judge 也用 DeepSeek（见 §2 的局限说明）。

### 1.5 文本与公式清理

- `section-logic-chain.md` 新增强制清理规则：所有数学表达式/符号/单位必须在 `$...$` / `$$...$$` LaTeX 内；禁止裸 `√/ω/²/≈/≤` 与未定界公式；中文不得漏字/重复字。
- 六个新链复检：**无** Unicode math、无 `沿风`/`沿传播`/`开阔水` 等漏字。
- 15.4 链手工修正两处遗留漏字（源文语义不变）：
  - “局地上升流沿传播内部Kelvin波信号” → “**沿岸**传播内部Kelvin波信号”
  - “冰与开阔水受风应力不同” → “冰与开阔**水面**受风应力不同”
- 修复已写回 `section-logic.jsonl`、`section-logic/…c106.json`、round cache 与 c106 预览。

### 1.6 多选的取舍

- 新生成的 12 道 Chapter 15 multiChoice 全部为 **4 选项 / 2 个正确**（`correct_options` 长度均为 2，选项数均为 4）。
- 没有采用“多选题必须避开跨 5 个互不相关话题”这一限制（按用户要求取消）；允许跨链综合，只要每题正确项 2–3。
- 注意：其余 149 节的旧 v1 题**未重生成**，其中仍有 22 道旧 multiChoice 是 4 个正确项。本轮的 2–3 规则应用于新 Chapter 15 round 与后续 prompt/validator；旧数据未追溯修改。

## 2. 测评设置

- 模式：**closed-book**（不提供原文；题目要求 source-blind，适合检验自足性）。
- 作答温度 0.2，`max_tokens=2048`；每题独立调用。
- 基础判断/选择：**deterministic-key** 精确比对（TF 严格 True/False；单选 1 个字母；多选 all-and-only 字母集合）。
- 陷阱题：`eval-judge.md`（`kind: counterexample`），judge = `deepseek-v4.1-flash`，温度 0；按 hidden annotation 判是否识别 false premise 并给出正确结论，score 1 / 0.5 / 0。
- 测评运行：72 题 × 2 模型 = **144** 个作答；0 个 API/judge error。
- 结果目录：`…/earth corpus graphy/evaluations/section-ch15-objective-ds-qwen4-v1/`
  - `results.jsonl`（144 行）、`summary.json`、`config.json`、`selection.json`
  - `error-analysis.jsonl` / `error-analysis-summary.json`（针对全部非正确项）
- 同名 evalId 重跑时直接覆盖；临时 smoke run 已删除。

## 3. 测评结果

### 3.1 总分

| 模型 | 作答 | 正确 | 部分 | 错误 | 平均分 | 加权得分 |
|---|---:|---:|---:|---:|---:|---:|
| deepseek-v4.1-flash | 72 | 50 | 4 | 18 | **72.2%** | 54.0 / 72 |
| qwen4 | 72 | 42 | 3 | 27 | **60.4%** | 41.5 / 72 |
| **合计** | **144** | **92** | **7** | **45** | **66.3%** | **95.5 / 144** |

### 3.2 按题型

| 模型 | trueFalse | singleChoice | multiChoice | counterexample |
|---|---|---|---|---|
| DeepSeek | 6/12（50.0%） | 12/12（100%） | 11/12（91.7%） | 21/36 对 + 4 半（63.9%） |
| Qwen4 | 8/12（66.7%） | 10/12（83.3%） | 10/12（83.3%） | 14/36 对 + 3 半（43.1%） |

### 3.3 基础题 vs 陷阱题形态（本轮最重要的区分）

| 模型 | 基础题 avg | 陷阱题·陈述句 avg | 陷阱题·问句 avg |
|---|---:|---:|---:|
| DeepSeek | 80.6% | **88.9%** | **38.9%** |
| Qwen4 | 77.8% | **58.3%** | **27.8%** |

- `statement` 陷阱：18+18；DeepSeek 15 对 2 半 1 错；Qwen4 10 对 1 半 7 错。
- `question` 陷阱：18+18；DeepSeek 6 对 2 半 10 错；Qwen4 4 对 2 半 12 错。
- **结论：模型能识别“像陈述一样的错误断言”的程度，明显好于识别“问题里的错误前提”（DeepSeek 88.9% vs 38.9%；Qwen4 58.3% vs 27.8%）。** 问句陷阱很容易被模型顺着前提算下去。
- 基础题 72 题中 57 题全对（79.2%）；TF 是主要失分点（两模型合计 10/24 错），单选/多选大多正确。

### 3.4 分小节（两模型合计，正确/12）

| 小节 | DeepSeek 正确 | Qwen4 正确 | 合计正确率 |
|---|---:|---:|---:|
| 15.1 Thermal wind | 9 | 9 | 18/24（75.0%） |
| 15.2 Geostrophic adjustment | 8 | 5 | 13/24（54.2%） |
| 15.3 Energetics | 6 | 5 | 11/24（45.8%） |
| 15.4 Coastal upwelling | 8 | 6 | 14/24（58.3%） |
| 15.6 Large gradients | 10 | 9 | 19/24（79.2%） |
| 15.7 Nonlinear advection | 9 | 8 | 17/24（70.8%） |

15.3（能量学）与 15.2（地转调整）最难；Sections 15.1/15.6 较易。

## 4. 错误归因：题的问题还是模型的问题？

**52 个非正确项（45 wrong + 7 partial）逐一进入 `chapter15-error-attribution`；结果：全部 52 个 = `model`，`question` = 0，`both` = 0，`uncertain` = 0，confidence 全部 high。**

按模型 × 形态：

| 模型 | 基础题非正确 | trap-statement 非正确 | trap-question 非正确 | 小计 |
|---|---:|---:|---:|---:|
| DeepSeek | 7 | 3 | 12 | 22 |
| Qwen4 | 8 | 8 | 14 | 30 |
| 合计 | 15 | 11 | 26 | **52** |

归因依据（每条 `error-analysis.jsonl` 有 source 引用 + 对模型回答的短评）：

- 基础题错误：模型直接选错 key；source audit 确认 key、选项与链一致。典型是 TF 的符号/“是否必然”判断、多选漏选/错选，以及读题/推导错误。手工复核全部 15 条基础错项（含 15.6 B1、15.7 B1/B2 这类两模型都错的题）：均能在 source 中直接找到支持 key 的原句；不是题面歧义或 key 错。
- 陷阱题错误：绝大多数是**接受了题面里的 false premise**（如把热成风关系的正号当成给定关系、把 $f<0$ 当成北半球、把 $v(d)=I$ 当正确前提、把 β≫1 的效果说反）；少数 partial 是指出了问题但结论/符号仍不对。
- 一个模型侧异常：Qwen4 在 15.7 B2 的作答开头夹带了 `data:image/png;base64,...` 片段，且正文先写 True 后写 False；按 first-key 取到 True 判错。归因为模型生成异常（非题面缺陷）。
- 全部 52 项归因均为 high confidence；自动归因后，基础错项逐条人工 spot-check 一致。

**因此本轮没有发现需要修改/下架的问题题；52 个失分均归为模型侧（知识/前提检查/符号运算/输出异常）。** 这是 1 次 closed-book、每模型每题 1 次采样的结果，不等于对题目长期难度的无偏估计。

## 5. 生成与验证产物

### 5.1 数量与覆盖（覆盖后的最终状态）

- `section-logic.jsonl`：155 条链；Chapter 15 六节全部改为 `section-logic-chain-v2`（8–12 步；15.1=10，15.2=9，15.3=8，15.4=12，15.6=12，15.7=8 步）。
- `section-questions.jsonl`：**817 题**（覆盖后）
  - `qa` 149（全部来自未重跑的旧 149 节；Chapter 15 已无 QA）
  - `counterexample` 185 = 149 旧 + **36 新陷阱题**
  - `trueFalse` 161 = 149 旧 + **12 新**
  - `singleChoice` 161 = 149 旧 + **12 新**
  - `multiChoice` 161 = 149 旧 + **12 新**
- Chapter 15：**6 节 × 12 题 = 72**（36 基础 + 36 陷阱）；`trapOf` 36/36 同节对应；3 statement + 3 question per section。
- `answers.jsonl` / `thinking.jsonl`：**36 / 36 条**，仅陷阱题；基题没有生成参考答案/Thinking。
- 旧的 Chapter 15 行已被替换（15.4 旧 v2 9 题 + 其余 5 节 ×5 v1 = 34 题 → 72 题）；149 节旧 v1 保持原样。
- 预览：156 个 chunk 预览已用新数据重建；Chunk Review、Local Stage Preview 说明与新计数一致。
- 生成缓存：`…/step 04-knowledge-questions/section-chunks-review-v1/chapter15-round-cache/`（6 个 section 各一份，可重放而不必重新调用生成）。

### 5.2 新增脚本 / prompt

- 脚本：`scripts/generate-chapter15-objective-questions.js`（链 + base + trap + trap answer/thinking + merge/覆盖 + 预览 + 缓存）；`scripts/evaluate-chapter15-objective.js`（两模型 closed-book 作答 + key/judge 评分 + error attribution）。
- prompts（`config/prompts/`）：
  - `chapter15-base-questions.md`
  - `chapter15-trap-questions.md`
  - `chapter15-trap-answers.md`
  - `chapter15-trap-audit.md`
  - `chapter15-error-attribution.md`
- 全局 prompt 更新：`section-question-family.md`（multiChoice 2–3 correct）；`section-logic-chain.md`（LaTeX/文本清理）。
- 旧脚本 `generate-section-logic-questions.js` 导出 `validateFamily` 等 helper；`validateFamily` 现在拒绝 multiChoice 正确项 >3。

### 5.3 主要文件位置

- Review workspace：`/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy-section-review/`
  - `step 04-knowledge-questions/section-chunks-review-v1/{section-logic.jsonl, section-questions.jsonl, section-questions/<chunk>.json, section-logic/<chunk>.json}`
  - `step 07-answer/section-chunks-review-v1/answers.jsonl`（36 条 trap 参考答）
  - `step 08-thinking/section-chunks-review-v1/thinking.jsonl`（36 条 trap 参考 thinking）
  - `previews/chunks/*.html`（156 个重建预览）
- 测评：`earth corpus graphy/evaluations/section-ch15-objective-ds-qwen4-v1/`
- Run 元数据：`earth corpus graphy/runs/section-chunks-review-v1/manifest.json`、`run-state.json`

## 6. 已知局限

1. **单次采样**：每模型每题只答 1 次（temperature 0.2）；没有重复采样/置信区间。
2. **Judge 同源**：陷阱题 judge 与生成模型都是 DeepSeek；可能共享盲点，且可能存在同模型偏好。36 道陷阱题由 judge 判；base 是确定键，无此问题。
3. **Error attribution 也是 LLM 单次判断**：虽 52/52 high confidence 且基础错项已人工复核，但“0 question defects”不是独立人类委员会结论。
4. **未覆盖旧 149 节**：本轮只按用户要求处理 Chapter 15；旧 149 节仍是 v1（含 22 道旧 multiChoice 有 4 个正确项），未过本轮审计。
5. **QA 被移除**：本轮 Chapter 15 无 QA；如果后续需要开放题，需要另开一轮，不能把这 72 题当成完整题型覆盖。
6. **陷阱题形态是确定性“随机”**：由 chunkId 种子洗牌保证 3/3；不是每次运行重新随机。如需要真正每次随机，可改 seed 来源。


## 7. Model Eval 错题板（2026-12-27 追加）

`#/workflow/eval` 的 Results board 已改为“只显示当前控制板筛选后的错题”：

- 在 Results board 标题右侧新增 **Refresh** 按钮（`#evalBoardRefresh`）；点击后重新拉取 `/api/eval/dashboard`，不刷新整页。
- **排序**：错题按“答错的测评模型数量”从多到少显示——**全部测评模型都错的题优先**，然后依次减少；错误模型数量相同则保持默认顺序（book / chunk / 题型 / questionId）。当前 Chapter 15 + DeepSeek + Qwen4：15 道 2/2 全错题在前、22 道 1/2 错题在后；37 条卡片实测顺序与期望逐项一致。15.1 筛选下顺序为：T01、T03（2/2 全错）→ B01、B03（1/2，保持默认顺序）。卡片右上角显示 `全部测评模型答错`（红底）或 `1/2 测评模型错误`。
- 控制板筛选（books / kinds / models / focus / search）先通过 `evalVisibleQuestions` 生效，再只保留**至少一个已选模型的最新 verdict ≠ correct** 的题（wrong + partial）。当前 Chapter 15 过滤（15 题搜索、DeepSeek + Qwen4）下为 **37 题 / 52 条错误回答**。
- 一题一张卡，按顺序显示：**题目** → **选项（绿=正确 / 红=错误，含 ✓/✗ 与图例）** → **正确答案** → 每个错误模型的**模型回答（错误）** + 模型名 / Wrong|Partial / score → **判断（judge rationale）**。不再显示 matrix、inspector。
- 公式服务端渲染：`getEvaluationDashboard` 对非 correct 的 latest row 增加 `questionHtml / referenceAnswerHtml / modelAnswerHtml`，复用 `src/web/server/markdown.js` 的 Markdown + KaTeX→MathML 管线；卡片用 MathML 直接展示（实测 15.1 卡片 1987 个 math 节点）。CSS 追加 `.eval-wrong-*` / `.eval-math-text`。
- 选中 checkbox 仍用于“Run settings”的 question selection（默认选中当前错题板全部题目：37）。控制板无匹配时显示 “No wrong answers match this view…”。
- 选项来自 `optionHtml` + `correctOptionLabels`（服务端由 reference answer 解析出正确项，兼容新 `Answer: B.` 与旧 `Correct option: B` 格式）；题干用 `stemHtml`（从 `question` 尾部剥离选项块），选项文本同样走 MathML。
- 截图：`docs/chapter15-wrong-board.png`（页面视角）、`docs/chapter15-wrong-board-detail.png`（15.1 错题板）、`docs/chapter15-wrong-options-card.png`（单卡：题目 + 红绿选项 + 正确答案 + 模型错误回答 + 判断）。
- 测试：`tests/workflow/evaluation.test.js` 增加 wrong row rendered-HTML 断言；`tests/browser/ui.test.js` 增加 `#evalBoardRefresh` / “wrong answers only” 断言。`npm test` 71/71；`npm run test:browser` 1/1。

# Lean 在 Ch3–4 题目生成与检查中的作用报告

> 以 `docs/ch3-4-ds-wrong-answer-report.md` 中 DeepSeek 错题前三道（3.1 / 3.2 / 3.3）为例
> 生成日期：2027-01-01（America/Rome） · 代码基线：`18d889c` · Lean gate：`ch3-4-lean-gate-v2`

## 0. 一句话结论

**Lean 在这条流水线里不是一个“逐题运行定理证明器”，而是两层机制：**

1. **生成前的参考约束（仅 Ch4 试点启用）**：把 textbook-lean 中 kernel-verified 的教材公式、必需假设、semantic-review 备注注入 block-logic / block-QA 的生成 prompt，让模型在出题时尽量使用已验证公式、并在公开题干中写出科学前提。
2. **生成后的审计 gate（覆盖 Ch3–4 全部 490 题）**：用 Lean 快照作为“数学事实底册”，让审题模型逐题判断“题目实际用了哪些已验证公式、表达式是否一致、公开题干是否遗漏必需前提、推导/key 是否成立”，再由确定性代码核验引用、假设覆盖和状态。

**前三道 DS 错题全部是 Ch3 题。** 按生成记录，Ch3 的 190 题生成于 2026-12-30，早于 Lean 快照（2026-12-31）和 Ch4 的 Lean-aware 生成运行；`c23` 的 block-logic 也没有任何 `leanRequirements`。因此这 3 题：

- **生成阶段：没有使用 Lean 参考**（0 个 Lean 注入的 block；Ch3 全部 190 题均如此）；
- **生成后：全部经过 gate**，结果是 3/3 `pass`、`coverage=full`、`defects=[]`、`evidence_complete=true`；
- **DS 的错答是模型侧错误**：Lean gate 证明的是“题目/公式/key 没问题”，并没有评价“DeepSeek 答得对不对”。三题的 DS 错答仍然被 DS clean audit 判为 model fault。

另一个必须说清的点：**Lean 的“已验证”是严格限定范围的**。快照中的 (3.2)–(3.4) 是形式化的定义性命题（`def ... : Prop` + `theorem ... : ... ↔ ... := by rfl`），把压力梯度、应力散度等项当作独立实数参数，而不是从牛顿定律出发证明流体方程。它们通过 Lean kernel 检查（无 placeholder、无自定义 axiom、fresh 编译成功）且经过 semantic review；但“Lean verified”准确含义是**形式化表达与教材公式的一致性 + 形式化本身的良构性**，不是对物理推导的完整证明。

---

## 1. Lean 资产：快照里到底有什么

### 1.1 来源与版本

- 源项目：`/Users/xsc/d/git project/textbook-lean`（Lean 4 + Mathlib，`leanVersion: 4.37.1`，`mathlibRevision: v4.37.1`）
- 导出脚本：`scripts/export-textbook-lean.js`（只读 SQLite workspace，不修改 textbook-lean）
- 快照：`data/lean/gfd-textbook-lean-snapshot.json`
- 本次快照 SHA-256：`296de181da3fa87a2ff920315fc43aa362f2fc40dd140ddb28ed4b8fccfc665e`
- 当前快照规模：1591 条 equation 记录；其中 **361 条 `leanVerified`**、121 条 semanticReviewed
- Ch3：48/48 条 `leanVerified`；其中 3.2 节 4/4 验证、3 条 semantic-reviewed
- 本报告涉及的 (3.2)、(3.3)、(3.4) 均在 snapshot 中：`leanVerified=true`、`semanticStatus=reviewed`、`kernelVerified=true`、`exitCode=0`、`fresh=true`、`placeholders=[]`、`customAxioms=[]`

### 1.2 “verified” 的判据

导出脚本中 `leanVerified` 的判定不是单一布尔字段，而是合取：

```
verification.kernel_verified == 1
&& verification.exit_code == 0
&& verification.fresh == 1
&& placeholders.length == 0
&& customAxioms.length == 0
```

此外，gate 另看 `semanticStatus` / `semanticReview`：`reviewed` 表示独立语义审阅已通过；`changes_requested` 或 `not_started` 会提示审计模型谨慎对待超出已验证陈述的推导。

### 1.3 以 (3.3) 为例：Lean 实际证明了什么

`textbook-lean/lean/Books/Gfd/Chapter03/Eq_3_3.lean`：

```lean
def gfd03_eq3 (rho dvdt f u dpdy dtxxdy dtyydy dtyzdz : ℝ) : Prop :=
  rho * (dvdt + f * u) = -dpdy + dtxxdy + dtyydy + dtyzdz

theorem y_momentum_definition_3_3 (rho dvdt f u dpdy dtxxdy dtyydy dtyzdz : ℝ) :
    gfd03_eq3 rho dvdt f u dpdy dtxxdy dtyydy dtyzdz ↔
      rho * (dvdt + f * u) = -dpdy + dtxxdy + dtyydy + dtyzdz := by
  rfl
```

快照 `limitations` 明确写：

- (3.2)：`∂p/∂x, ∂τ^{xx}/∂x, ...` 用实数参数表示，不是实际导数算子；
- (3.3)：`Derivatives are scalar parameters.`
- (3.4)：导数同样为 scalar；`ρg` 表示为 `rhog`。

这给报告一个关键边界：**对 (3.2)–(3.4)，Lean 验证的是“把方程按形式化定义写成命题并证明其定义性等价”，不是验证 Navier–Stokes 推导、应力张量物理含义或坐标变换。** 物理正确性依赖 semantic review 与教材/学科审阅，而不是 Lean kernel 单方面背书。

---

## 2. 生成阶段：Lean 如何进入出题 prompt

### 2.1 机制

入口：`scripts/generate-chapter14-15-block-questions.js`。只有显式传入 `--lean-refs=1` 才启用 Lean 参考：

```js
const useLeanRefs = arg("lean-refs", "") === "1";
const leanSnapshot = useLeanRefs ? leanKnowledge.loadLeanSnapshot(leanSnapshotPath) : null;
```

启用后：

1. 对每个 block 调用 `leanKnowledge.generationReference(snapshot, sectionKey, { blockText, smallChain })`：
   - 仅取 `leanVerified` 的方程；
   - 只把“方程号或公式片段确实出现在该 block/small-chain 中”的方程列为 in-block 依据；其他本节方程只作为 context；
   - 收录 top-level `required_hypotheses` / `source_unclear_hypotheses`（`source_unclear` = 源文未明说或 semantic review 要求补充的假设）；
   - 未验证方程列入 `unverified_equations_do_not_rely_on`；
   - 最多收录 14 条方程。
2. `lean_reference` 注入两个生成 prompt：
   - `config/prompts/block-logic.md`：要求把 Lean 必需假设化为普通科学条件写进 `small_chain`/`conditions`，不得写“Lean says”之类措辞，不得把必需假设丢在隐藏 metadata；
   - `config/prompts/block-qa-set.md`：要求使用 verified equation 时把 `required_hypotheses` / `source_unclear_hypotheses` 写进**公开题干/statement**，并同步 assumptions。
3. 生成完成后：
   - block-logic 行写 `leanRequirements`（`snapshotHash` / `equations` / `required_hypotheses` / `source_unclear_hypotheses`）；
   - 对 small chain 跑 `leanCoverageWarnings`（确定性警告，比如缺少不可压/光滑/非零条件）；
   - 全局 `chapter14-15-block-qa-summary.json` 写 `leanCalibration`。

### 2.2 本轮实际范围：Ch4 的 pilot，不是 Ch3

`chapter14-15-block-qa-summary.json` 的 `leanCalibration`：

| 字段 | 值 |
|---|---|
| enabled | true |
| snapshotHash | `296de181da...` |
| targetPrefixes | `["4."]` |
| blocksWithLeanReference | 33 |
| requiredHypotheses | 373 |
| sourceUnclearHypotheses | 284 |

按 block-logic 和题目关联统计：

| 章节 | 题数 | 生成时所在 block 是否有 `leanRequirements` | 说明 |
|---|---:|---:|---|
| Ch3 | 190 | **0** | 22 个 block 全部没有 Lean 参考；生成于 2026-12-30 |
| Ch4 | 300 | **300** | 33 个 block 全部带 Lean 参考；生成于 2026-12-31 |

**因此：前三道 DS 错题在生成阶段没有 Lean 参与。** 它们的生成依据是：
- 教材 block 文本与证据引用（`evidenceQuotes`）；
- section chain / block small-chain 的 `chainStepIds` / `focusPoint`；
- `block-qa-set` 的普通生成要求（不带 `lean_reference`）。

这部分归因不是推测：`c23` 的两条 block-logic 记录均无 `leanRequirements`；三题的 `createdAt` 为 `2026-12-30T21:07:07.734Z`，早于 snapshot 的 `generatedAt=2026-12-31T22:45:53.712Z`。

### 2.3 生成阶段 Lean 的效力边界

- 即使开启 `--lean-refs=1`，Lean 也只是**prompt-level 参考约束**：不保证 LLM 一定遵守、不能阻止模型生成不在快照里的公式、也不验证最终选项。
- Lean 参考不会在生成时执行 Lean kernel 编译；它提供的是“该教材 section 已通过 kernel 验证的公式 + 假设 + 局限”的结构化上下文。
- 真正的闭环依赖**生成后 gate**：即使生成时漏了条件，gate 也会按公开题干重新检查并可能判 fail。

---

## 3. 生成后检查：Lean gate 如何工作

### 3.1 入口与输入

脚本：`scripts/lean-verify-block-questions.js`（核心规则在 `src/workflow/services/lean-gate.js`、`lean-knowledge.js`）
Prompt：`config/prompts/lean-math-audit.md`，本轮 prompt hash **`1ddbf2d36a701c1d`**
Gate ID：`ch3-4-lean-gate-v2`
模型：`deepseek-v4.1-flash`（审题模型，不是答题模型）

对每条题：

1. 用 `itemForLeanAudit(question)` 抽取题面/选项/参考答案/key/rationale/assumptions/focusPoint；
2. 用 `gateContext(snapshot, question)` 构造“数学底册”：
   - 同 section 的全部 `leanVerified` 方程；
   - 题目文本中明确引用的 verified / unverified / unknown 方程号（`cited_equation_numbers`）；
   - 每条方程的 raw LaTeX、Lean declaration、假设、limitations、semantic review、derivation 信息；
   - `required_hypotheses` / `source_unclear_hypotheses`（带 stable hypothesis_key）。
3. 将 `item + context` 交给审题模型，按 prompt 输出结构化 JSON。

### 3.2 Prompt 审什么

`lean-math-audit.md` 的核心检查：

1. **used equations**：题目实际依赖哪些 verified/unverified 公式（特别是 key 与 rationale 用到的）；
2. **expression check**：表达式与 verified `raw_latex` 是否一致（符号、因子、导数、幂次、分支）；
3. **precondition check**：公开 stem/statement 是否真的写出科学前提（非零分母、正性、符号、光滑/Taylor 阶、对称节点、incompressibility、mean-field 等）；仅写在 metadata `assumptions` 不算；
4. **required hypothesis check**：逐条核验 Lean 必需假设是否公开、引用是否在公开文本中真实出现；
5. **derivation check**：区分 source-supported、kernel-verified expression、kernel-verified derivation、semantic review；不能仅因 `derivation.status=formalized` 就把推导说成 Lean 证明；
6. **options/key**：每个 keyed/true 选项是否在公开条件下成立；MC 是否把全部真选项选入；
7. **coverage**：纯定性题可 `math_related:false`；只用未验证公式则 `needs_lean_formalization`。

Prompt v2 还明确了两类豁免：
- Lean encoding/形式化 caveat（如 totalized division、导数当 scalar、`rfl` 定义性包装）可 `applicable:false`，不算 missing premise；
- trap/counterexample 的故意错误 statement 不应误报 `wrong_expression`。

### 3.3 确定性后处理

模型返回后，`combineStatus` 等确定性代码再次计算：

- 引用方程号若不在 snapshot → `cited_equation_unknown`（material defect）；
- `required_hypothesis_checks` 必须覆盖所有实测必需假设；有缺失 checks → `audit_gaps`；`public_evidence` 必须真实出现在公开题干中，否则 `public_evidence_invalid`；
- 缺失且 material 的假设 → `missing_premise` defect；
- `derivation_checks` 的 `kernel_verified_derivation` 若 semantic review 未通过会被强制纠偏；
- 状态归并：`pass` / `pass_with_gaps` / `needs_lean_formalization` / `fail`，并记录 coverage、defects、audit_gaps、semantic_gaps、evidence_complete；
- 结果写入 `lean-verification.jsonl` 与 `lean-verification-summary.json`，按题缓存（cache key 包含 item、context、prompt、snapshot；本轮 notation 字段不进入 cache key，因为 notation 是阅读辅助字段）。

### 3.4 本轮 gate 总结果

| 状态 | Ch3 | Ch4 | 合计 |
|---|---:|---:|---:|
| pass | 38 | 66 | **104** |
| pass_with_gaps | 152 | 233 | **385** |
| needs_lean_formalization | 0 | 1 | **1** |
| fail | 0 | 0 | **0** |
| error | 0 | 0 | **0** |

`gateOk=true`；`gateStatus=pass_with_coverage_gaps`；`coverageComplete=false`；required-hypothesis coverage expected 3493 / missing 8 / invalidEvidence 352；auditGapItems 141；semanticGapItems 368。唯一 `needs_lean_formalization` 是 c35 的 leapfrog 题（4.6 无 kernel-verified 方程覆盖）。

> 注意：`pass_with_gaps` 仍然是 gate 的“通过”类别，表示数学 key 无 material fail 但仍有语义/审计证据缺口，并不等于“每一条 Lean 假设都被形式化闭环”。

---

## 4. 前三道 DS 错题的完整对照

三题在 DS-only 报告里编号 3.1–3.3，全部属于 **Ch3 / Section 3.2 / Block 1**（c23，qb1 的 base1/base2 派生题），生成时 **无 Lean 参考**。以下按 DS 报告顺序。

### 4.1 3.1 `c23::qb1::base1::sc` — Single Choice

**题目（当前公开文本）**

> In the rotating momentum equations with $x$ eastward, $y$ northward and $z$ upward, which Coriolis combination appears inside the acceleration bracket of the $y$-component equation?
>
> A. $f_{*}\,w-f\,v$　B. $f\,u$　C. $-f_{*}u$　D. $f\,v-f_{*}\,w$

- key：**B**（`f u`）
- 生成依据：`chainStepIds=[1]`；`focusPoint="Coriolis term in the y-component momentum equation"`；evidenceQuote 直接引用 (3.3) 原式；createdAt 2026-12-30；无 `leanRequirements`。
- 生成时的 Lean 参考：**无**（Ch3 全部 190 题均如此）。

**Gate 记录**

| 字段 | 值 |
|---|---|
| status | **pass** |
| coverage | full |
| usedVerified | `["3.3"]` |
| cited_verified | `["3.3"]` |
| expression_checks | (3.3) matches，`ρ(dv/dt + f u)` 的括号内恰为 `f u`，对应选项 B |
| precondition_checks | 要求 `x eastward/y northward/z upward`、`f=2Ω sinφ`；公开题面均已给出，`missing=[]` |
| defects / audit_gaps / semantic_gaps | `[] / [] / []` |
| required_hypothesis_coverage | expected 0 / missing 0 / invalid 0 |
| confidence | high |

Gate 的 `reason` 原文要点：verified (3.3) 为 `ρ(dv/dt+fu)=−∂p/∂y+应力散度`，所以 y 括号中是 `f u`，key B；理由中 A 来自 (3.2)，C 来自 (3.4)，D 是 (3.2) 的负项。

**DS 答案与审计**

- DS 选择：**C**（`−f_* u`，z 方程的项）
- DS 归因：`model` / `model_reasoning_answer_mismatch`；`model_errors=["option_mapping_error: reasoning correctly identifies the y-component Coriolis term as -f*u ... but parsed answer is C, whose text is '-f_* u'"]`
- Lean gate 对此无改判；此错是 **模型从“f u”映射到选项字母时的 mapping/选择错误**，不是题目/公式/key 错误。
- Lean 在这里的作用：给 key B 提供 (3.3) 的 kernel-verified 依据，并用 (3.2)/(3.4) 验证 A/C/D 的归属；它不会替 DS 检查最终选项字母。

### 4.2 3.2 `c23::qb1::base2::tf` — True/False

**题目（当前公开 statement）**

> In the momentum equations, the pressure force is equal and opposite to the pressure gradient, and the viscous force involves derivatives of the stress tensor τ, whose components represent normal and shear stresses due to friction.

- key：**True**
- 生成依据：`chainStepIds=[2]`；`focusPoint="Physical meaning of the pressure-gradient and stress-divergence terms"`；evidenceQuotes 来自教材对压力/黏性力的定性说明与 τ 的文字定义；createdAt 2026-12-30；无 `leanRequirements`。
- 生成时的 Lean 参考：**无**。

**Gate 记录**

| 字段 | 值 |
|---|---|
| status | **pass** |
| coverage | full |
| usedVerified | `["3.2","3.3","3.4"]` |
| expression_checks | 三条均 matches：三条动量方程的 `−∂p/∂x_i` 与 `∂τ^{ij}/∂x_j` 与陈述一致 |
| precondition_checks | `[]` |
| defects / audit_gaps / semantic_gaps | `[] / [] / []` |
| required_hypothesis_coverage | expected 0 / missing 0 / invalid 0 |
| confidence | high |

Gate 理由：这是定性陈述，不是数值推导；verified (3.2)–(3.4) 都显示压力项为 `−∂p/∂x_i`、黏性项为应力张量导数；无 material precondition/overclaim。

**DS 答案与审计**

- DS 选择：**False**
- DS 归因：`model` / `model_only`；`answer_audit.model_errors=[]`，reason 记录为对 “pressure force is equal and opposite to the pressure gradient” 的语义误读（把它理解成两个独立相反的力，而不是 `−∇p`）。
- Lean gate 对此无改判：三方程逐项核验通过；该题没有数值推导，Lean 提供的是三条方程的形式化底册。
- 注意：该题的 `usedVerified` 全是定义性 (3.2)–(3.4)，semantic review 状态为 reviewed；Lean 并没有、也无法自动证明“压力力的英文表述”这一自然语言命题，仍需 gate LLM 的语义映射 + semantic review。

### 4.3 3.3 `c23::qb1::base2::sc` — Single Choice

**题目（当前公开文本）**

> In the rotating momentum equations with x eastward, y northward and z upward, which term appears on the right-hand side of the vertical (z-component) equation but not in the horizontal equations?
>
> A. The pressure gradient $-\partial p/\partial z$
> B. The stress-divergence terms
> C. The effective gravitational force $-\rho g$
> D. The Coriolis term $-f_{*}u$

- key：**C**
- 生成依据：`chainStepIds=[2]`；`focusPoint="Effective gravitational force as the term unique to the vertical equation's right-hand side"`；evidenceQuotes 直接引用 (3.4) 原式与教材“effective gravitational force … is ρg … vertically downward”说明；createdAt 2026-12-30；无 `leanRequirements`。
- 生成时的 Lean 参考：**无**。

**Gate 记录**

| 字段 | 值 |
|---|---|
| status | **pass** |
| coverage | full |
| usedVerified | `["3.2","3.3","3.4"]` |
| cited_verified | `["3.4"]` |
| expression_checks | 3.2/3.3/3.4 均 matches：压力梯度与应力散度在三方程右侧；`−ρg` 仅出现在 3.4 右侧；`−f_*u` 在 3.4 左侧括号内 |
| precondition_checks | (3.4) 要求轴向和符号定义；轴方向已在公开题干；`missing=[]` |
| defects / audit_gaps / semantic_gaps | `[] / [] / []` |
| required_hypothesis_coverage | expected 0 / missing 0 / invalid 0 |
| confidence | high |

**DS 答案与审计**

- DS 选择：**D**（`−f_*u`，实际是 z 方程**左端**项）
- DS 归因：`model` / `model_only`；`model_errors=["wrong_side_of_equation: selected Coriolis term -f_*u, which is LHS ...", "missing_true_option: C ..."]`
- Lean gate 的作用：verified (3.4) 明确 `−f_*u` 在左端加速度括号内、`−ρg` 在右端；因此支持 key C，排除 D；DS 的错是“把左端项当作右端项”的模型错误。

### 4.4 三题横向比较

| 项目 | 3.1 SC | 3.2 TF | 3.3 SC |
|---|---|---|---|
| 生成时 Lean 参考 | 无（Ch3 未启用） | 无 | 无 |
| 生成后 gate 状态 | pass / full | pass / full | pass / full |
| gate usedVerified | 3.3 | 3.2, 3.3, 3.4 | 3.2, 3.3, 3.4 |
| defects / gaps | 0 / 0 | 0 / 0 | 0 / 0 |
| DS 答案 / key | C / B | False / True | D / C |
| DS fault | model（reason→answer mismatch） | model_only | model_only |
| Lean 是否发现 DS 错 | **否（也不负责）** | **否** | **否** |

三题全部属于 **“Lean 证明的是题/公式/key 有效，而非模型答对”** 的典型：gate 的 pass 与 DS 的 wrong 同时成立，并不矛盾。

---

## 5. Lean gate 与 DS/Qwen 审计的关系

### 5.1 三条独立防线

1. **生成前 Lean 校准**：约束题面公式和假设（目前仅 Ch4 启用）；
2. **生成后 Lean gate**：检查题目数学内容/公式/key/前提是否符合 Lean 快照；
3. **Model Eval + DS clean audit / Qwen wrong review**：评模型答案，并单独审计“错题是否其实是题面/key 问题”。

这三者不能互相替代：

- 前三道题 Lean gate 全 pass，但 DS 仍错：说明 **gate 不评分模型**；model eval 发现 DS 错；DS clean audit 验证是 model fault。
- 反过来，early 版本中 gate 也有漏审（如 4.15 Richardson 的 `ratio=Ro·Ri` 歧义、4.23 的 stencil 歧义、4.8 的教材原句与公式冲突）；这些不是 Lean kernel 能自动解决的，需要人工/DS 审计与题目修复。经复核修复后，gate 当前为 0 fail；4.8/4.15/4.23 的修订记录见 `docs/ch3-4-wrong-answer-analysis.md` §11。
- DS clean audit 也会犯 LLM 仲裁错误（例如 c32::qb3::base2::mc 的 option B 仲裁曾被误读，已通过 `scripts/fix-c32-mc-adjudication.js` 人工修正）。因此报告把 `gate`、`DS audit`、`Qwen review` 同时保留为可追溯的独立证据。

### 5.2 Lean 能抓到 / 抓不到

**能抓到（或确定性标记）**

- 题目引用/使用了未在 Lean snapshot 中 verified 的公式；
- 公式与 verified raw_latex 不一致（符号、系数、导数、幂次等）；
- 公开题干缺失 Lean-required 科学前提（非零分母、正性、光滑性、Taylor 阶、对称节点、incompressible、mean-field、commutation 等）；
- key/rationale 与 verified 方程矛盾，或 MC 漏/多选 true option；
- 引用未知方程号、required hypothesis 覆盖缺失、public evidence 不在公开文本中。

**抓不到 / 不应依赖它抓**

- 模型在已正确识别公式后，选错选项字母（3.1）；
- 对自然语言陈述的语义误读（3.2 的 “equal and opposite”），尤其当公式本身只是定性表述；
- 模型概念混淆或把左端项当右端项（3.3）；
- 纯语言歧义/data-format 问题（4.15、4.23 这类需要额外界定的题面，必须靠 DS audit / 人工复核）；
- 教材原文自身与数学冲突（4.8 Smagorinsky），Lean 快照只能提供 formalized 版本的公式，不能自动裁定“教材意图”；
- 模型答案的最终正确性（这是 Model Eval 的职责，不是 gate 的）。

---

## 6. 建议的后续优化

1. **把 Lean 参考扩展到 Ch3 重生成**：当前 `leanCalibration.targetPrefixes=["4."]`，Ch3 的 190 题（包括本次前三道）未享受生成前 Lean 校准；虽然 Ch3 的 48/48 条方程已 kernel-verified，建议补一次 `--lean-refs=1 --target-prefixes=3.` 的重生成/对照实验，观察是否减少缺前提类 gate gaps。
2. **生成阶段做硬校验而不只 prompt 提示**：`leanCoverageWarnings` 目前是提示；可把“题目引用/使用未验证方程”和“public stem 缺 source_unclear hypothesis”前置为生成后的阻断/修复条件，再进 gate。
3. **将 gate 状态写入 Model Eval 页面与 DS/Qwen 报告**：让读者同时看到“题目 Lean 状态（pass/pass_with_gaps/needs）”与“模型结果（correct/wrong）”，避免把 gate pass 误解成 model pass。
4. **保留多条证据而非只信一条 LLM**：对 `needs_lean_formalization`、pass_with_gaps、source/math conflict 与 DS audit 疑问，引入人工/独立模型仲裁；本轮 4.8/4.15/4.23 已实践。
5. **包住“验证”措辞**：报告与 UI 中建议写 “Lean kernel-verified formula (with recorded limitations & semantic review)”，不要写成 “Lean proved the question/derivation”，以免把定义性形式化误读为完整物理证明。
6. **缓存策略**：本轮已把 notation 元数据排除出 gate cache key（不影响数学文本）；以后修改题干/选项/假设时，仍应让 cache key 变化并重跑 gate（或明确标 stale）。

---

## 7. 复现与证据索引

### 7.1 复现命令

```bash
# 生成后 Lean gate（当前 final）
cd "/Users/xsc/d/git project/earth-corpus-langraphy"
node scripts/lean-verify-block-questions.js \
  --target-prefixes=3.,4. \
  --gate-id=ch3-4-lean-gate-v2 \
  --report=/tmp/ch3-4-lean-gate-v2.md \
  --concurrency=3 \
  --model=deepseek-v4.1-flash
```

查看前三题 gate 记录：

```bash
python3 - <<'PY'
import json
p="/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy/lean-gate/ch3-4-lean-gate-v2/lean-verification.jsonl"
want = {"Introduction to Geophysical Fluid Dynamics::c23::qb1::base1::sc",
        "Introduction to Geophysical Fluid Dynamics::c23::qb1::base2::tf",
        "Introduction to Geophysical Fluid Dynamics::c23::qb1::base2::sc"}
for l in open(p):
    r = json.loads(l)
    if r["questionId"] in want:
        print(r["questionId"].split("::")[-4:], r["status"], r["usedVerified"], r["defects"])
PY
```

生成阶段 Lean 参考（Ch4 pilot）：

```bash
# 记录见 scripts/generate-chapter14-15-block-questions.js --lean-refs=1
node scripts/generate-chapter14-15-block-questions.js --lean-refs=1 --target-prefixes=4. ...
```

### 7.2 关键文件

| 文件 | 用途 |
|---|---|
| `data/lean/gfd-textbook-lean-snapshot.json` | Lean 教材公式快照（SHA-256 `296de181...`） |
| `/Users/xsc/d/git project/textbook-lean/lean/Books/Gfd/Chapter03/Eq_3_2.lean` ~ `Eq_3_4.lean` | (3.2)–(3.4) 的 Lean 声明 |
| `scripts/generate-chapter14-15-block-questions.js` | 生成脚本；`--lean-refs=1` 注入 Lean 参考；`summarizeLeanRequirements` |
| `src/workflow/services/lean-knowledge.js` | snapshot 加载、`generationReference`、`gateContext`、`itemForLeanAudit` |
| `config/prompts/block-logic.md`、`block-qa-set.md` | 生成时 Lean 参考/假设的 prompt 约定 |
| `config/prompts/lean-math-audit.md` | 生成后 gate 审题 prompt（hash `1ddbf2d36a701c1d`） |
| `scripts/lean-verify-block-questions.js`、`src/workflow/services/lean-gate.js` | gate 执行、确定性后处理、缓存 |
| `.../lean-gate/ch3-4-lean-gate-v2/lean-verification.jsonl` | 490 条逐题 gate 结果 |
| `docs/lean-verification-ch3-4.md` | gate 自然语言报告 |
| `.../section-chunks-review-v1/block-logic.jsonl` | 生成时 block 行；c23 无 `leanRequirements`、c34 有 |
| `.../chapter14-15-block-qa-summary.json` | `leanCalibration`：targetPrefixes `["4."]`、33 blocks、373/284 hypotheses |
| `/.../evaluations/section-ch3-4-block-qa-eval-v1/ds-post-analysis.jsonl` | DS 错题归因（前三题 model fault） |
| `docs/ch3-4-ds-wrong-answer-report.md` | DS 错题报告（3.1–3.3 来源） |

### 7.3 关键数字速查

- Snapshot: 1591 equations / 361 leanVerified / 121 semanticReviewed；Ch3 48/48 verified；3.2 节 4/4 verified、3 semantic-reviewed。
- 生成：Ch4 300 题在 33 个 Lean-referenced blocks；Ch3 190 题在 22 个无 Lean 参考的 blocks。
- Gate：Ch3–4 490 题：104 pass / 385 pass_with_gaps / 1 needs_lean_formalization / 0 fail / 0 error；gateOk=true。
- 前三道：3/3 pass、full coverage、0 defects；DS 3/3 model fault。
- Final eval：Ch3–4 DS 257/294=87.4%（37 wrong），Qwen 244/294=83.0%（50 wrong）；full current DS 1105/1341=82.4%，Qwen 959/1341=71.5%。

---

## 8. 最终定性

对这份 Ch3–4 textbook-grounded 语料，Lean 的真实角色是：

> **“已验证公式与必需假设的权威底册 + 生成时的 prompt 校准（目前仅 Ch4）+ 生成后的语义 gate（Ch3–4 全量）”**，而不是“生成每道题时在线证明”或“评分模型答案”。

前三道 DS 错题很好地说明了这条边界：**它们的题目都通过了 Lean gate（公式/key 有效），但 DS 仍答错；Lean 与 gate 没有失职，它们只是不负责模型答题。** 这也解释了为什么一条完整质量链必须同时包含 Lean gate、Model Eval、DS clean audit 与 Qwen review。

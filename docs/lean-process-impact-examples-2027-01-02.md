# Lean 工序具体起到作用的例子报告

> 数据日期：2027-01-02（Europe/Rome） · 仓库 `earth-corpus-langraphy`，统计基线 HEAD `239a71b`（本报告另行提交）
> 范围：Ch3–4 Lean gate / Ch4 Lean-aware pilot / Ch7–19 Lean-referenced generation / 当前 active benchmark v11（Ch2–14 + Ch17–19，2,491 objective）
> 判定口径：只有能追溯到 Lean 产物（kernel-verified 方程、`required_hypotheses`、`source_unclear_hypotheses`、Lean gate 判定），并观察到题面、assumptions、key/选项或处理决策发生变化的，才计为“实际起作用”。本文**不**把模型准确率变化归因于 Lean，也不把“题目经过 Lean gate”说成“Lean 自动证明了物理”。

## 0. 结论

Lean 在这条流水线里不是“逐题在线跑定理证明器”，但确实在四个位置产生了可核对的效果：

1. **生成前的公式/假设底册**：Ch4 pilot 的 33/33 个 block、Ch7–19 的 317/335 个 block 注入了 Lean 参考；核验过的方程及其必需假设进入了 block logic 与 QA prompt。
2. **把“原文没说清”的条件写进公开题面**：Ch7–19 中可直接指出至少 4 个 item 把 Lean 的 required/source-unclear hypothesis 写进了 stem/assumptions（Ch7.2、Ch12.7、Ch13.4、Ch18.1）。
3. **生成后的 Lean math gate 真正改了题**：Ch4 首轮 gate（300 items）报了 3 个 fail + 1 个 error，人工复核又找到 2 个同类问题；5 个 item 的符号、key、trap 被修复。Ch3–4 gate v1 的 36 个 fail 经“判定口径修正 + 10/11 项内容修复”后 v2 为 0 fail。
4. **章节准入与质量归因**：Lean 完成度决定哪些章节能进入生成队列（Ch15/16 旧结果被明确排除）；同时 gate 把 3 道 DeepSeek 错题确认成“题目有效、模型答错”，避免误删题。

一句话：**Lean 的具体作用有两类可检验证据——“写进了题面/条件”和“拦下并改了错题”；它没有、也不能替代模型评测或完整物理证明。**

## 1. 量化总览

### 1.1 Ch4 Lean-aware pilot

- 300 items / 33 inner blocks / 60 base QA；**33/33 blocks** 带 `leanRequirements`；**76/76** 个 Ch4 Lean 节点被 block reference 覆盖。
- block/QA 两侧 Lean 注入候选：**373 条 required hypotheses / 284 条 source-unclear hypotheses**。
- Gate：首轮 `277 pass / 17 pass_with_gaps / 2 needs_lean_formalization / 3 fail / 1 error` → 修复 5 个 item 后 `282 pass / 17 pass_with_gaps / 1 needs_lean_formalization / 0 fail / 0 error`。
- 证据：`docs/chapter4-lean-aware-block-qa-round.md`、`docs/lean-verification-ch4.md`。

### 1.2 Ch7–19 Lean-referenced generation（不含 legacy 15/16）

- 11 章、335 个 inner blocks、2,840 items（其中 objective 1,704）。
- **317/335 blocks** 有 `leanRequirements`；**272/335 blocks** 带至少 1 条 Lean 方程引用；这些 block 覆盖 **2,695 / 2,840 items**（方程引用 block 覆盖 2,300 items）。
- 方程引用合计 **1,188 条**（去重 **802 个**已验证方程号）；required hypotheses 331 条（唯一 statement 225 条）；source-unclear hypotheses 302 条（唯一 statement 205 条）；25 个 block / 36 条 `leanCoverageWarnings`。
- 分章 block 数（带 Lean reference）：Ch7 33、Ch8 30、Ch9 43、Ch10 25、Ch11 14、Ch12 22、Ch13 22、Ch14 41、Ch17 33、Ch18 34、Ch19 20。
- 证据：`step 04-knowledge-questions/section-chunks-review-v2/block-logic.jsonl`、`section-questions.jsonl`（工作数据，gitignored）。

> 注意：上表的 hypothesis 数是**注入候选**，不是要求每道题照抄；prompt 要求只把当前 block/题依赖的假设写进公开文本。真正是否写进去，看下面逐题例子。

## 2. 具体案例

### 案例 1｜Ch4 4.54：Lean 的 ε=ũ−u 约定抓出符号错误，并改掉 5 个 item

**Lean 侧**

- Ch4 的 4.48、4.49、4.50、4.54 给出了三解收敛阶估计的完整符号链：在 `ε_u(s)=ũ_s−u=a s^m` 约定下，`a=(ũ_{2Δt}−ũ_{Δt})/((2^m−1)Δt^m)` 为**正号**；`m` 由相邻差分之比取以 2 为底的对数给出。
- `textbook-lean/docs/TEST_REPORT.md` §80 记录：形式化/推导过程中发现原书 4.54 后的未编号公式 `eq076` 与 4.50 的误差符号约定相反（`a=−…`），并在关系说明里标出该 sign conflict。这不是证明器自动“发现物理错误”，而是把符号约定变成可检查对象后暴露了冲突。

**Gate 侧**

- `ch4-lean-gate-v1` 首轮报了 3 个 fail：`c37::qb5::base2`、`c37::qb5::base2::mc`、`c37::qb6::base1::mc`；人工复核 4.54 同组时又发现 2 个 gate 漏掉的同类问题：`c37::qb6::base1::trap`（其实是**真命题**的 pseudo-trap）与 `c37::qb6::base1::sc`（key 选成倒数比值 B，实际 A 才对）。
- `scripts/repair-ch4-lean-gate-defects.js` 记录的修复：

| item | Lean/数学上的问题 | 修复结果 |
|---|---|---|
| `c37::qb5::base2` (QA) | `a` 写成负号，与 4.50 正号相反 | `referenceAnswer`/`answer` 改为正号 |
| `c37::qb5::base2::mc` | option B 同样错写负号，而 key A,B,C 含 B | option B 改正；rationale 明示 `ε=ũ−u` 约定 |
| `c37::qb6::base1::trap` | 原陈述其实为真，是伪 trap | 换成倒数比值陈述（确实给出 −m），重写 falsePremise/whyFalse/expectedCorrection/thinking |
| `c37::qb6::base1::sc` | key B（倒数比值）错误，A 才正确 | key → A，重写 rationale |
| `c37::qb6::base1::mc` | key B,C 漏掉正确的 A | key → A,B,C，重写 rationale |

- 这 5 项修复后 Ch4 pilot 复跑 gate 为 `282 pass / 17 gaps / 1 needs / 0 fail / 0 error`；该轮 `c37::qb6::base1::trap/sc/mc` 等记录均转为 pass。
- **作用判断**：如果不做 Lean gate，至少这 5 个 item 会继续以错误的 key/符号存在——其中 3 个是 objective 题（`qb5::base2::mc`、`qb6::base1::sc`、`qb6::base1::mc`），会直接把正确作答判错。这是 Lean 工序“改变结果”的最硬例子。
- **边界**：gate 首轮只点了 3 个，另外 2 个是人工复核找出的；所以不能把这一轮归功为“gate 全自动抓全”。证据：`docs/chapter4-lean-aware-block-qa-round.md` §4.1、`scripts/repair-ch4-lean-gate-defects.js`。
- **重要现状核对（2027-01-02 整理本报告时）**：上述 5 项修复发生在 Ch4 pilot 数据（`section-chunks-review-v1`）。当前工作数据 `section-chunks-review-v2` 的 Ch4 是另行生成的版本；抽查发现 **`c37::qb5::base2` 的 referenceAnswer 仍写 `a=-…`，`c37::qb5::base2::mc` 的 option B 仍为负号且 key 仍含 B（当前 key A,B,C）**，即同类符号缺陷在 v2 重新出现；本轮没有对 v2 的 Ch4 重跑 `ch4` Lean gate。因此案例 1 应严格记为 **“v1 pilot 中 Lean gate 确实起作用的证据”**，不能把它当作 v2 当前 Ch4 已通过全部复核的证明。它反而给出一个操作教训：**修复必须跟着数据版本走，换一轮生成后 gate 不重跑就可能回归。**

### 案例 2｜Ch3–4 gate v1 报 36 fail → gate v2 0 fail：无依据引用与缺失前提被改掉

- 2027-01-01 的新版 Ch3–4 Lean gate v1 覆盖 490 items，报 **36 fail**（`105 pass / 349 pass_with_gaps / 36 fail`）。
- 处理不是简单“放水”：先修正 gate 口径——semantic reviewer 的 formalization caveats 可以 `applicable:false`；trap/counterexample 故意写错的公式不能判 `wrong_expression`；真实科学前提仍严格判。随后进入内容修复循环：v2 probe 10 fail → 修 10 项；全量 v2 又 11 fail → 补 11 项；最终 Ch3–4 gate v2：**102 pass / 387 pass_with_gaps / 1 needs_lean_formalization / 0 fail / 0 error**。
- 具体内容修复（`scripts/repair-ch3-4-gate-content.js` 文件头记录）：
  - `c23::qb1::base1`（Ch3.2 QA）：删掉答案/rationale 中引用的 **(2.20)**——该编号不在冻结 Lean 快照中；Coriolis 项仍由已验证的 3.2–3.4 支撑。
  - `c36::qb2::base1::trap`（Ch4.7）：公开题干补上充分光滑、`2κ_T+u_bΔx≠0`、`κ_b=κ_T` 等条件；故意写错分子符号仍是 trap，reference answer 仍给出纠正。
- **作用判断**：Lean gate 把“题目引用了不存在的/未验证的公式”和“公开题干缺少证明必需前提”变成了可执行检查，并驱动了 20 余项题面/引用修复。
- **边界**：36 个 fail 中包含 gate 口径误判；最终 0 fail 是“口径修正 + 内容修复”的共同结果，不是 36 个真实缺陷的单一战绩。

### 案例 3｜Ch7.2 `c51::qb1::base1`：Lean 4.28 的可微性进了公开题面

- Lean 4.28 的 `required_hypotheses` 原文：`b(x,y) and the velocity components are differentiable enough for the surface derivatives and boundary evaluation to be defined.`（block 7.2#1 还有对应的 `leanCoverageWarnings`：differentiability missing steps）。
- 生成后 public item：
  - stem：`... and $b(x,y)$ and the velocity components are differentiable enough for the bottom slopes and the boundary evaluation to be defined.`
  - assumptions 第 5 条：`$b(x,y)$ and the velocity components are differentiable enough for $\partial b/\partial x$, $\partial b/\partial y$ and the boundary evaluation to be defined.`
- **作用判断**：这不是把 Lean 术语原样塞进题面，而是把 Lean 的数学前提改写成物理/微积分语言（surface→bottom slopes）写进 stem 和 assumptions；没有这条，边界导数与底部运动学条件的推导在形式上不成立。这个 block 同时被标了 coverage warning，说明 Lean 的警告也把“该题面到底缺了什么”落到了记录里。

### 案例 4｜Ch12.7 `c90::qb2::base2`：Lean 1.17 的非零网格间距进入假设

- Lean 1.17 的 source-unclear hypotheses：`Δz != 0`、`Δx != 0`（block 12.7#2，无 coverage warning）。
- 生成后的假设：`The Eulerian comparison uses a regular Cartesian grid with horizontal spacing $\Delta x \neq 0$ and vertical spacing $\Delta z \neq 0$, with boundary corrections neglected.`
- 题目同时给出 `M = (H/Δz)(S/Δx²)`；如果 `Δx=0` 或 `Δz=0`，该比较无定义。
- **作用判断**：Lean 把非零分母条件标成 source-unclear；生成 QA 把它显式写进 assumptions，且与公式中实际出现的分母逐项对应。这个条件普通教材行文容易省略，属于“Lean 让隐含前提显式化”的直接证据。

### 案例 5｜Ch13.4 `c94::qb2::base`：P≠0、F≠0 与可微性

- Lean 13.14d 的 semantic-review/source-unclear hypotheses：`If quotients by P and F are to have their textbook meaning, one must assume P ≠ 0 and F ≠ 0.`；`If partial-derivative notation is intended literally rather than as scalar placeholders, one must model functions and their differentiability/derivatives.`
- 生成后的公开文本：
  - assumptions 第 3 条：`Non-zero solutions are assumed, so the common factors ... may be cancelled; in particular $\mathcal F\neq 0$ and $\mathcal P\neq 0$ where quotients are formed.`
  - assumptions 第 4 条：`The fields $\mathcal F,\mathcal U,\mathcal V,\mathcal W,\mathcal P$ are differentiable in their respective variables so that the partial derivatives in the amplitude equations exist.`
  - stem 同时写明 `ω≠0`。
- **作用判断**：把 Lean 对“商/偏导数在形式上什么时候有意义”的 reviewer 提醒变成了公开题面的可检查前提；这类条件不写时，代数恒等式看似成立，实际在 `F=0`、`P=0` 或不可微处没有意义。

### 案例 6｜Ch18.1 `c122::qb2::base`：ρ0>0 与速度/密度场可微

- Lean 18.1 的 source-unclear hypothesis：`Unstated physical domain conditions such as rho0 ≠ 0 (indeed rho0 > 0), along with differentiability of the underlying velocity and density fields, are not represented.`（block 18.1#2，带 differentiability 的 `leanCoverageWarnings`）。
- 生成后的 assumptions：`Boussinesq approximation with constant reference density \rho_0>0; ...`；`The velocity and density fields are differentiable, so ∂u/∂z and ∂ρ/∂y are pointwise scalar derivatives.`
- **作用判断**：这是 Lean 的 semantic review 直接指出“实现公式时漏掉的定义域/可微性条件”，随后在公开 assumptions 中得到保留；它使热成风关系 `f ∂u/∂z=(g/ρ0)∂ρ/∂y` 的符号定义与求导前提明确。

> 案例 3–6 的共同点：都能在 Lean 侧找到原句（equation + required/source-unclear），并在生成后的公开题面找到对应改写；且这些条件不是每条题都会自动出现（例如 Ch7.2 的 differentiability 只出现在该 block 的题面，而非全局模板）。因此它们能作为“Lean 参考进入了生成结果”的具体证据，而不是只统计 prompt 里挂了 Lean 字段。

### 案例 7｜Lean gate 把 3 道 DS 错题确认成“题目有效、模型答错”

- 在 Ch3–4 的 DeepSeek 错题报告中，前三道 DS 错题是：
  - `c23::qb1::base1::sc`（答 C，key B，`f u`）
  - `c23::qb1::base2::tf`（答 False，key True，压力/应力项定性陈述）
  - `c23::qb1::base2::sc`（答 D，key C，垂直方程独有的 `−ρg`）
- 这三题都经 `ch3-4-lean-gate-v2`：**3/3 pass、coverage=full、defects=[]、evidence_complete=true**；`usedVerified` 分别引用 3.3 或 3.2–3.4；precondition missing=0。随后 DS clean audit 归因为 **3/3 model fault**，没有被当成题目缺陷移除或改 key。
- **作用判断**：Lean gate 在这里起的是“可信的排除/归因”作用：它给出这些 key 的 kernel-verified 依据，避免把模型错误误判成题错，从而保住有效评测题。
- **边界**：这只说明题目/key 有效，并不代表 DS 应当答对；三题 DS 仍然答错。证据：`docs/ch3-4-lean-role-report.md` §4。

### 案例 8｜Lean 完成度作为章节生成门槛

- 2027-01-02 的章节生成只由 **Lean-complete 且非 legacy** 的章触发：Ch17 在 `108/108` 时进入生成；Ch18 `56/56`、Ch19 `37/37` 后进入生成；当前 v11 已包含 Ch7–14 + Ch17–19，共 2,491 objective。
- 与此同时，`lean-progress-watch.js` 把 **Ch15（96/96）、Ch16（95/95）旧结果**继续放在 `legacyExcluded`；即使数字看起来完整，也没有拿它们生成题目或加入 active benchmark。
- **作用判断**：这属于 Lean 工序的治理作用——不是“证明某道题”，而是用形式化完成度决定“哪些章有资格进入流水线”，避免旧结果污染新题与统计。证据：`data/lean/lean-progress.json`、`scripts/lean-progress-watch.js`、`docs/lean-progress-and-generation-2027-01-02.md`。

## 3. Lean 没起到/不能起到的作用（边界）

1. **“Lean verified”不等于物理正确性证明**：Ch3–4 的方程（如 3.2–3.4）是把压力梯度、应力散度等表示为标量参数的形式化命题；`§1.3` 的 limits 明确写“derivatives are scalar parameters”。它验证的是形式化陈述 + 与教材公式的一致性 + 良构性，不是 Navier–Stokes 推导或流变本构的物理证明；物理正确性仍需 semantic review、教材核对与领域判断。
2. **gate 不是全自动的**：Ch4 首轮 gate 只抓了 3 个，另 2 个（pseudo-trap、SC key）由人工复核发现；Ch3–4 gate v1 的 36 个 fail 也经过口径修正与多轮人工/脚本修复。
3. **Lean 不管自然语言约定**：Ch17 的 `c118::qb10::base2::mc/sc` 曾因未写清时间依赖约定，导致“lead/lag”在模型/审计间产生相反读法；Lean 公式 `φ1/φ2=e^{i45°}` 本身没解决这个约定问题，最终是 DS 质量审计发现后，补写 `ψ_i'=Re[φ_i e^{i(kx−ωt)}]` 约定并把选项改成明确的 west/east 空间关系才修复。说明公式 kernel-verified 仍可能留下自然语言/约定歧义。
4. **Lean gate 不评价模型答案**：案例 7 的三道 DS 错题都通过 gate，但 DS 仍答错；因此 Lean 也没有提高模型准确率的直接证据。模型分数是模型侧结果，不能算作 Lean 的“效果”。
5. **覆盖缺口真实存在**：Ch4 的 4.21a/4.21b 没有独立 Lean 节点，导致 17 个 `pass_with_gaps`；4.6 的 leapfrog 启动步没有对应的 Ch4 kernel-verified 方程，留下 1 个 `needs_lean_formalization`（`c35::qb3::base2::tf`）。这些未被当作“通过”，也不能算 Lean 的作用。
6. **`source_unclear` 是候选集**：Ch4 的 284 条、Ch7–19 的 302 条中包含 reviewer 的 formalization caveats（例如“把导数写成标量”），不是每条都适合、也不是每条都真的写进了公开题面。有效的证据应像案例 3–6 那样逐题对照。

## 4. 结论与可操作建议

- **可以负责地说的结论**：Lean 工序在这条流水线中具体起到了
  1. **注入前提与公式**（Ch4 300 题 / Ch7–19 2,840 题，案例 3–6）；
  2. **拦住并修正错误 key/符号/缺失前提**（Ch4 5 个 item、Ch3–4 gate v1→v2，案例 1–2）；
  3. **让章节准入与错题归因更可靠**（Ch15/16 legacy 排除、3 道 DS 错题确认 model fault，案例 7–8）。
- **不能负责地说的结论**：Lean 直接提高了模型准确率，或 Lean 自动证明了全部物理推导。
- 若要进一步强化“Lean 起作用”的可审计性，建议在生成数据中记录 `leanRequirementId → publicClause` 的逐条映射（目前已有候选与题面文本，但还需人工/词法对齐）；对 sign/key 类错误继续保留“Lean 公式 + 独立人工复核”的双轨，因为 Ch4 的 2 个漏检说明单次 gate 不足以保证全覆盖。

## 5. 证据索引

- `docs/chapter4-lean-aware-block-qa-round.md`：Ch4 pilot 生成范围、Lean 注入、5 个修复、gate 首轮→修复后。
- `docs/lean-verification-ch4.md`、`docs/lean-verification-ch3-4-v1.md`、`docs/lean-verification-ch3-4.md`：gate 报告。
- `docs/verification.md` §84–86：Ch3–4 gate v1→v2 修复循环与最终 0 fail。
- `docs/ch3-4-lean-role-report.md` §4：三道 DS 错题 gate 通过与归因。
- `textbook-lean/docs/TEST_REPORT.md` §80：eq076 与 4.50 符号约定冲突记录。
- `scripts/repair-ch4-lean-gate-defects.js`、`scripts/repair-ch3-4-gate-content.js`：具体修复内容。
- 工作数据：
  - `.../section-chunks-review-v2/block-logic.jsonl`（`leanRequirements` / `leanCoverageWarnings`）
  - `.../section-chunks-review-v2/section-questions.jsonl`（公开题干、assumptions、key）
  - `.../lean-gate/ch4-lean-gate-v1/`、`.../lean-gate/ch3-4-lean-gate-v2/`
  - `data/lean/lean-progress.json`、`data/lean/gfd-textbook-lean-snapshot.json`
- 复现本报告统计的命令（在 step 04 目录下用 Python 读取 jsonl）：
  - `block-logic.jsonl` 中 Ch7–19 的 `leanRequirements` / `leanCoverageWarnings` 计数；
  - `section-questions.jsonl` 中按 `sectionKey`、`blockIndex`、`variant=base_qa` 抽取 item 的 stem/assumptions。

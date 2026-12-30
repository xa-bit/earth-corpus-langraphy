# 选择题 / 判断题的多轮缺陷经验，是否被 base QA 与 trap QA 借鉴？

审计日期：2026-12-30 晚（Europe/Rome）。范围：`chapter14-15-block-qa-round`（`block-qa-v2`）的 **base QA（217）**、**trap QA（217）**，以及最新 86 项 both-wrong base/trap answer+thinking 与第 75 节 math audit 的发现。

**结论：借鉴了一部分，但没有完整移植。** 过去 T/F · SC · MC 轮次总结的“stem 先验条件、literal truth audit、universal/necessary、近似≠精确、approximation/exact、component/notation、可证伪的 trap、source+blind+adversarial critic 双审、repair 后同步”等经验，有些已写进共享的 `block-qa-set.md`，但 **base/trap 的答案/thinking 审计、pseudo-trap 判定、独立 critic、缓存失效、repair 同步**仍是缺口；实际后果就是第 75 节 math audit 查出的 **20 个 base/trap 错项（11 base + 9 trap）**、**1 个假 trap（c112::qb3::base2::trap）**，以及 **38 个 trap 的 reference/thinking 中 53 处 source-scaffolding**。本次已修补这些缺口（提示词 + 校验器 + 审计/修复流程），并清理了存量泄漏。

## 1. 过去选择题 / 判断题的缺陷原因（经验库）

| 轮次 / 证据 | 典型缺陷 | 抽象教训 |
|---|---|---|
| external five-item review（`chapter14-15-question-defect-audit-2026-12-28.md`） | `c106::qb6::mc`：D 实际为真但被当作 false，A true 被漏；`c99::qb9::mc`：$c_1$ 在 stem 保留却从选项消失；`c107::qb1::tf`：把 “on average/∼” 升级成 “equivalent”；`c107::qb6::mc`：$a,b$ 未定义、D 与 (15.69) 相同；`c108::qb4::tf`：CFL 含 $C=1$ 时系数不为负 | 必须按 public stem 的字面假设逐项判定；每符号定义；近似/端点/严格子区间；答案与 rationale 一致 |
| prior wrong-answer audit（`chapter15-prior-wrong-answer-audit.md`） | `c103 B01` 缺 Boussinesq/ρ0；`c103 B03` 缺 $f>0$；`c104 B01/B05` 缺 domain $h>0$、$\sqrt{g'H}$；`c105 B01` 缺 initial state | **Setup completeness triggers**：Boussinesq/ρ0、f-plane/hemisphere、domain、initial state、exact √、CFL/ω 分支 |
| DS v2.2 defect loop（`verification.md` §58 等） | `c102 qb5 base2 tf` 缺 $P',D'\ge0$；`c92 qb3 base1 mc` $\omega>0$ 与 $\pm$ 分支矛盾；`c111/c112 qb3 sc` 两选项代数同式；`c107 qb1 tf` approximate 升级 exact | **per-option truth audit**、option-equivalence 归约、notation/branch、necessary-vs-sufficient、source overgeneralization；audit + adversarial critic 双审 |
| T/F · trap 流程轮（§10） | “True or false? and justify” 导致答题格式混淆；trap 有 question/statement 混用 | T/F answer-only；trap **statement-only**、无 hint words、单一 false premise；MC exact-set 评分 |
| Lean pilot / external quality audit（§49–§68） | trap 参考 answer/thinking 可能被上游源文/旧 reference 带偏；math 推导需独立核 | 不能只信 reference；source 自身也可能有证明缺口/错误；最终值对但中段推导错也要抓 |

## 2. 这些教训在 base/trap 中原来被放在哪里？

`config/prompts/block-qa-set.md` 在 prior audit 后已经强化：
- 共享 setup triggers（Boussinesq/ρ0、f-plane、√、初始条件、CFL 范围等）：第 79–86 行；
- universal-consequence preconditions、justification fidelity、modal claims、scope/approx、dimensions/factors：第 88–92 行；
- trap statement-only/one false premise/no hint words：trap 规则；
- MC truth audit：仅 `multi_choice`；
- `known_source_errors` 覆盖规则。

`scripts/generate-chapter14-15-block-questions.js` 已有 `checkAssumptions`、`META_RE`、`HINT_RE`、`evidenceMatches`、`validateOneBaseSet` 等。

## 3. 逐项对照：借鉴了吗？缺口是什么？

| 选择题 / 判断题经验 | 原来对 base/trap 的覆盖 | 缺口 / 实际暴露 |
|---|---|---|
| **literal-stem truth audit**（每选项/每陈述按 stem 字面判定） | 只对 MC 明确强制；T/F/SC 较弱；base/trap 无强制 self-audit | base QA 题 1 写“$u=0$ everywhere”而 $h=0$ 处推不出；trap c112 是假 trap；20 项 math audit 错 |
| **setup / precondition**（ρ0、f-plane、domain、initial、√、CFL 端点、ω 分支） | prompt 共享 triggers 覆盖；`checkAssumptions` 只覆盖部分 15.1–15.3 | base/trap **answers/thinking** 不经过 `answer-format`/`thinking` 级审查；9–10 的 ΔPE/ΔKE 漏 ρ0；11/13 的 constrained-min 证明缺口 |
| **universal / necessary / sufficient / approximate ≠ exact** | prompt 第 88–91 行有规则（但文案是“option/statement/rationale”） | base answer/thinking 仍把 “positive definite ⇒ min” 当证明；终值对但推导无效（63/64、83/84）；critic 之前只用于 objective |
| **dimension / sign / factor / component / branch** | prompt 第 92 行 + 修复提示词有 Notation/branch、dimension 要求 | math audit 20 项：v_x 符号、r 代数错、ρ0 漏、QG 量纲、u_g/v_g 混淆、Jacobian 系数条件错；**单次 open audit 全放过** |
| **trap 必须真的假、只有一个 false premise** | prompt/validator 有 statement-only、one false premise、HINT_RE | 没有确定性拒绝 `falsePremise: "None"`/`no correction`；c112 假 trap 通过旧 audit；旧 audit 0 invalid |
| **answer/rationale/thinking 一致** | 旧 `open-question-audit` 只收 `reference_answer` + counterexample，**不看 `answer`/`thinking`**；audit 只判 valid/invalid | math audit 的错误在 generated answer/thinking；部分上游 reference 也错；repair 只改 section-questions，不同步 step07/08 |
| **source+blind audit + adversarial critic 双审** | objective: `ds-question-audit` + `ds-question-critic`；base/trap: **只有 `open-question-audit` 单审** | c112、20 项错均漏；本次新增 `open-question-critic` |
| **no source leakage / hints（不仅 public text）** | public question 有 META/HINT；**referenceAnswer/answer/thinking 没有统一检查** | 存量 **39 个 trap**、**54 处** "The source states/says/the block says…"（后面已清理）；objective rounds 的 answer-format/thinking-format 早已禁止 source scaffolding |
| **base ↔ trap alignment** | prompt 要求 same knowledge point；validator 无确定性检查 | trap chainStepIds 与 base 全部有交集（217/217），但 exact 只 148/217；本次新增“至少一个 shared chain step”校验 |
| **cache/version & stale** | block-qa 缓存只看 `VERSION=block-qa-v2`；prompt 改了仍命中旧 cache | prompt 新规则不会作用于重跑；本次改为把 prompt 文本 hash 放进 QA cache 身份 |
| **repair 后同步/复评** | objective 有 repair→reanalyze；base/trap repair 只写 section-questions + preview | step07/08 trap artifacts、both-wrong aggregate 会保留旧 defect；本次同步 |
| **CU 关系：题目/参考/答案独立推导** | 旧 open audit 容易只检查最终结果/结论 | c105 constrained-min 的“终值对、证明缺口”混过；critic 加入后曾出现一次**误报**（错误地把正确的二阶变分判错），已用明确的约束代入推导与反例 guard 修正，并加数值自检 |

## 4. 本次查出的同类隐患（证据）

1. **math audit（§75）**：10 组妄言中 6 组成立、4 组部分；**20 项**（11 base + 9 trap）需修，包含：
   - 9–10：$\Delta PE,\Delta KE$ 漏 $\rho_0$（源文 15.20–15.21 也漏；生成 answer/thinking 与 reference 照抄）；
   - 11–14：“正定能量密度 ⇒ constrained minimum”无效推理（需约束二阶变分；实际为严格局部极小）；
   - 41：$r=d/e\Rightarrow e=d/r$ 与 $a=C[1-\frac{1-C}{2}(\Phi_- -\Phi_+/r)]$；
   - 63–64：$Q/T\sim(UL/L)(Q/L)=UQ/L$，不是 $(U/L)(Q/L)$；
   - 83–84：$qJ$ 守恒要求 $\alpha+2\beta=1$（不是 $\alpha=\beta$）；$J^{++}$ 单独不守恒 $qJ$；
   - 77–78：$v_g\leftrightarrow\partial p/\partial x$、$u_g\leftrightarrow\partial p/\partial y$；
   - 1–2：$u=0$ 只在 $h>0$；front 单点需连续性/运动学条件；
   - 3：$v_x=+(g'/f)h_{xx}$（Thinking 第 5 步符号错）。
2. **假 trap**：`c112::qb3::base2::trap` 的 `falsePremise = "None: the statement's sign conditions are correct under the block."`、reference 说 statement is correct；它不是 trap。旧 audit 给 0 invalid。
3. **source-scaffolding**：39 个 trap 的 reference/answer/thinking 含 54 处 “The source states/says/the block says…”；已在存量中清理（引用如 “matches the source (Burchard …)” 属文献引用，未动）。`c103` 的 answer/thinking 与 `c106` 的 targeted generated 无此问题（其 prompt 本来就禁）。
4. **旧 open audit 的覆盖盲区**：`chapter15-16-question-quality-audit.md` 声称 545/545 valid、0 defect；其中包含上述 reference/answer 错误、假 trap、source leakage——说明该 0 不能作为“已审过”的证据。原因正是：没看 answer/thinking、无 critic、无 pseudo-trap 确定性检查。

## 5. 本次修改（提示词 + 流程 + 数据）

### 5.1 提示词
- **`config/prompts/block-qa-set.md`**
  - 新增 “Cross-type defect lessons from T/F · SC · MC rounds — mandatory for base QA and trap QA too”：literal-stem、derivation validity > source mimicry、missing factors/dimensions/endpoints/branches、approx≠exact、trap genuinely false（禁 None/no correction/“statement correct”）、no source-scaffolding anywhere（含 answer/thinking）、base↔trap alignment。
  - 新增 “Pre-output truth / derivation audits are mandatory for every kind”：base QA 逐式重算、trap 给反例/证明假、T/F 唯一真值、SC exactly-one + 选项等价归约、MC 全真集；answer/thinking/metadata consistency。
  - trap 规则加“provably false; never false_premise None/no correction; reference 不得说 statement correct; thinking 要推导”。
- **`config/prompts/open-question-audit.md`**（重写）
  - 输入包含 `answer`、`thinking`、`related_base`、`universal_claims`、`deterministic_flags`。
  - Base/Trap 全量检查：literal solve、assumption completeness、**每个 equation/sign/factor/dimension/limit/endpoint/branch**、proof validity、universal 反例、component、source leakage in answer/thinking、trap 真伪/唯一 false premise、base↔trap 对齐、answer/thinking/reference 一致；明确“final 对但 intermediate 错 / proof gap 也是 material”。
- **新增 `config/prompts/open-question-critic.md`**
  - base/trap 的 adversarial 第二审（对应 objective 的 `ds-question-critic`）：独立重算、proof-gap、source overgeneralization、necessary-vs-sufficient、component/notation、trap 真伪、answer/thinking 一致、source leakage；附 **false-positive guard**（约束二阶变分例子，必须先代入 δh=(H/f)δv_x 再分部积分）。
- **`config/prompts/item-quality-repair.md`**
  - `item_kind` 补 `qa`；加 cross-type repair rules（proof validity、trap 真伪、ρ0/factor/dimension/endpoints/components、source leakage、base↔trap alignment）；post-repair self-audit。
- **`config/prompts/ch15-qa-answer-thinking.md` / `ch15-qa-artifact-review.md`**
  - 加同源 lessons：重算每式、proof gap 不是证明、approx/necessary、component/endpoints、trap_defect 处理、禁止 answer/thinking source-scaffolding、base↔trap cross-check。

### 5.2 流程/脚本
- **`scripts/generate-chapter14-15-block-questions.js`**
  - 新确定性校验：`PSEUDO_TRAP_RE`（`None`/`not applicable`/`no false premise`/`no correction`）、`TRAP_CORRECT_REF_RE`（reference/thinking 说 statement correct）、base/trap 至少一个 shared `chain_step_ids`；`assertOpenMath` 对 base reference、trap reference/thinking 及 objective rationale 做 `META_RE` source-scaffolding 与 `$` 平衡检查；
  - **cache 身份加入 QA prompt hash**（`QA_PROMPT_REV`）：改了 `block-qa-set.md` 后旧 `block-qa-v2` cache 不再命中（不必等 `VERSION` 变更）；`questionSetVersion` 保持 `block-qa-v2` 以兼容现有数据/eval。
- **`scripts/audit-question-quality.js`**
  - open 审计从“question+reference 单审”升级为：`openSnapshot`（question+reference_answer+answer+thinking+related_base+universal_claims+deterministic_flags）→ 确定性 open 缺陷（pseudo-trap、source-scaffolding、unbalanced math、hint/pseudo-trap、base↔trap 无交集）→ `open-question-audit` → 若首审通过再跑 `open-question-critic`；任一 material 即 invalid；cache key 纳入 prompt hash 与 open det + v5；新增 `--only=`、`--out-suffix=` 支持抽样/沙盒审计。
  - 新增 `openAuditRev`/`objectiveAuditRev`，prompt 改动自动失效旧 cache。
- **`scripts/repair-quality-defects.js`**
  - trap repair 增加 pseudo-trap、statement-correct、source-scaffolding 拒绝；qa repair 加 source-scaffolding 检查；
  - repair 后同步 `step 07-answer/answers.jsonl`、`step 08-thinking/thinking.jsonl` 与 both-wrong aggregate（之前只改 section-questions + preview，artifact 会残留旧错）。
- **`scripts/select-both-wrong-ch15-16.js`、`scripts/generate-ch15-qa-artifacts.js`、`scripts/render-ch15-16-both-wrong-report.js`**：保持与 targeted answer/thinking 流程一致；后者 prompt 已加 cross-type lessons（见上）。

### 5.3 存量数据
- **20 项 math-audit 修正**（见 `ch15-16-math-audit-verdicts.md`）已同步 aggregate / canonical / answers / thinking / cache / previews；其中 11 base + 9 trap。另修 c105::qb3::base1 的积分上限 $a\to 0$ 与“边界扰动消失”措辞。
- **39 个 trap 的 54 处 source-scaffolding** 已清理（referenceAnswer/answer/thinking；保留 “matches the source (Burchard and Deleersnijder, 2001)” 这类文献引用）；同步 step07/08、cache、aggregate（4 rows）与 17 个 chunk previews。最终 base/trap 的 source-scaffolding 扫描为 0。
- **`c112::qb3::base2::trap`** 仍作为已知 **假 trap** 存在（`trapDefect: statement_is_correct`；aggregate 标记），新 audit 的确定性检查已能在不调用 LLM 的情况下判 invalid；建议上游重写为真 trap 或移除。
- 旧 `chapter15-16-question-quality-audit.md` 的 0 invalid **仅代表旧单审结果**，本报告指出其盲区；没有用新critic重跑全 545 项（成本高），已用抽样沙盒验证（见 §6）。

## 6. 验证

- `node --check` 全部改动脚本通过；`npm test` 见提交后的最终结果（新增 `tests/workflow/base-trap-lessons.test.js` 守卫 prompt/process 规则）。
- 抽样审计（`--only=... --eval-id=question-quality-audit-smoke --out-suffix=-smoke`）：
  - `c112::qb3::base2::trap` → 确定性 `pseudo_trap` invalid（无需 LLM）；
  - `c111::qb3::base1::trap`（修正后的 QG 量纲）→ open audit + critic 均 pass；
  - `c106::qb1::base1`（用户示例，targeted answer/thinking）→ audit+critic pass；
  - 首批 22 项 smoke 中：仅 c112（真 pseudo-trap）与 c105::qb3::base1（critic 误把正确的二阶变分判错）被标 invalid；修正 critic false-positive guard + c105 题域后，`c105::qb3::base1` 及其 derived 5/5 全部 pass。
- 抽取证明：约束二阶变分独立数值验证（周期网格、$h_0=H(1+0.2\sin x)$、$f=1.3,H=0.8,g'=2.1$，随机 admissible 扰动）直接积分与简化式 $g'(H/f)^2(\delta v_x)^2+h_0\delta u^2+H\delta v^2$ 误差 $4.3\times10^{-14}$；确认 critic 当时的 false positive，并据此加 guard。
- 旧的 `chapter15-16-question-quality-audit.md` 不再作为 base/trap 质量充分的证据；以后运行 `node scripts/audit-question-quality.js --eval-id=<id> --out-suffix=-v2` 会走新 open+critic 流程。

## 7. 仍建议/未做

- 未重跑全 545 项的 LLM open audit+critic（成本和 429 风险）；建议在下一轮生成或专门的 QA 轮中，用 `--out-suffix=-v2` 跑全量，并按新 audit 结果调用 `repair-quality-defects.js`。
- `c112::qb3::base2::trap` 的假 trap 需内容重写（不能靠 answer/thinking 修补解决）。
- 源文缺陷（(15.20)–(15.21) 漏 ρ0、c105 “正定⇒min”证明缺口、c114 ψJ/qJ 混用、上游 reference 63/64/83/81/82 等）仍记在 `ch15-16-math-audit-verdicts.md`；生成 prompt/validator 已能拒绝其中可确定判定的伪 trap/泄漏，但“证明缺口/量纲”仍依赖审计模型与独立 critic，不能保证 100% 自动拦截。

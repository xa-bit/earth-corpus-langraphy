# Chapter 4 Lean-aware block QA pilot（2026-12-31 / 2027-01-01）

**目标**：以第四章为试点，把 `textbook-lean` 对 Ch4 带编号公式的 hypothesis→proof 结果——尤其是 **Lean 要求、但原文可能没有说清的假设**（数据范围、非零分母、尺度正性、可微/Taylor 阶数、线性化/闭合/等扩散等）——从**逻辑生成（block small chain）**一直带入**问题生成（base/trap/TF/SC/MC）**，并做 Lean gate 与质量审计。

**结果摘要**

- 生成范围：Ch4 全部 **8 sections / 33 inner blocks**；**60 base QA / 300 items**（base+trap+TF+SC+MC 各 60），全部 `generationType=chapter14-15-block-qa-round`、`questionSetVersion=block-qa-v2`。旧 Ch4 legacy 40 items 被替换。
- Lean 注入：**33/33 blocks** 带 `leanRequirements`；block/QA 两侧共命中 **373 条 required hypotheses / 284 条 source-unclear hypotheses**；**76/76** 个 Ch4 Lean 节点被 block 级 reference 覆盖。
- Lean gate（`ch4-lean-gate-v1`，300 items）：**282 pass · 17 pass_with_gaps · 1 needs_lean_formalization · 0 fail · 0 error**；`gateOk=true`，`gateStatus=pass_with_coverage_gaps`，`coverageComplete=false`。**0 条 material missing precondition**（gate 记录 939 条 required-hypothesis checks / 248 items：711 stated，0 material missing，228 minor；来源分布 195 explicit / 635 not-explicit / 109 semantic-review-additional）。剩余 17 个 coverage gap 全部来自 **4.21a/4.21b**（原文有、Lean 无独立节点）；1 个 needs 来自 4.6 的 **leapfrog 第二步启动值**（Ch4 Lean 只覆盖 4.28–4.37 边界条件，未形式化时间推进）。
- 首轮 gate 报 **3 fail + 1 error**；修复 5 个 item（其中 2 个是 gate 之前没点出的 4.54 组内同类问题）后复跑为 **0 fail/0 error**。1 个初始 error 重试成功。
- 4.8 质量审计：完成 49/55 项，**49/49 valid**；其余 6 项因工作区 HTTP 429（不是问题缺陷）未完成。
- 旧 Ch4 数据备份在 `/tmp/ch4-pre-block-backup-20261231-235015`；本轮未改 Ch1–3/13–16 的数据。

## 1. Lean 输入快照（生成时固定）

- `textbook-lean` commit **`1aa06e1`**（`Derivation base: show all required hypotheses (data-range restrictions); split 4.54 assumptions into hm/hdt/ha with correct leanRepresentation`）。
- 使用的冻结快照：`data/lean/gfd-textbook-lean-snapshot.json`（**gitignored**；本轮生成固定副本 `/tmp/ch4-lean-snapshot-pinned-20261231.json`）
  - `sha256` = `296de181da3fa87a2ff920315fc43aa362f2fc40dd140ddb28ed4b8fccfc665e`
  - `contentHash` = `1b26024c61428717fbeb47f30aeea81baee7eb034c311761db86a4ca2908f1a7`
  - generatedAt = `2026-12-31T22:45:53.712Z`
  - 全局 1591 equations / 361 verified / 121 semantic-reviewed；**Ch4 76/76 verified**（60 numbered + 16 unnumbered）。
- Ch4 的“Lean 要求、原文可能没说清”的量化（冻结快照）：
  - **187** 条 linked assumptions：**113** 条 `explicitInSource=false, introducedDuringFormalization=true, necessaryForTheorem=true`；73 条 explicit necessary；1 条 explicit optional；**46 个公式**至少有一条 non-explicit necessary assumption。
  - **48 个公式**有至少一条 semantic-review `additional_assumption`（共 145 条字符串）；这些是 reviewer 明确判定“原文/形式化未说清”的条件，也是本试点 integrator 的主要输入之一。
  - 语义判定（latest model reviews，56 条）：**17 blocked / 32 changes_requested / 7 passed**；20 行无 model review（不等于通过）。Snapshot 的 `semantic_status` 汇总为 7 reviewed / 69 changes_requested。
- **快照稳定性说明**：生成开始后（23:47 左右），`textbook-lean` 有另一个 `run --book gfd-combined-selection.json --workspace workspace --stop-after compile` 在重建数据库；它一度把 live DB 重置为 `formalization_pending`/`not_started`。本试点**不**使用 live DB 的中间状态，而是固定上述 23:45:53Z 快照；快照中的 Ch4 语义判定来自该次重建前已落盘的评审。重建后来已完成 kernel compile（Ch4 76/76），semantic re-audit 仍在进行。复现本试点时必须固定快照 hash；要使用新结果，应等重建完成并重新导出、重新生成。

## 2. 工作流改动（逻辑生成 → 问题生成）

核心原则：**“原文没说清”不等于“可以不说”**。只有原文/block 自己使用的公式或推导步骤所对应的 `source_unclear_hypotheses` 才强制进入公开文本；不相关公式的假设不硬塞进题面；不引入 Lean 术语。

### 2.1 Lean reference

`src/workflow/services/lean-knowledge.js`：

- 每条 equation 的 assumptions 增加 `leanRepresentation`；新增 `requiredHypothesesForEquation()` / `collectRequiredHypotheses()`：
  - `required_hypotheses`：Lean theorem 实际需要的假设（`necessaryForTheorem`）；
  - `source_unclear_hypotheses`：其中 `source_clarity != explicit-in-source` 的条目（`not-explicit-in-source` 或 `semantic-review-additional`）；
  - semantic-review `additional_assumptions` 进入 `required_hypotheses`（标 `source=semantic-review`），与已有 assumption 文本去重（token-overlap）；
  - 每条带 `id / equation / statement / kind / lean_representation / explicit_in_source / introduced_during_formalization / source_clarity / explanation`。
- `generationReference()` 增加 top-level `required_hypotheses`、`source_unclear_hypotheses`；现在也解析**block 中显式引用的跨 section 公式**（如 4.5/4.6 引用 4.21），并把 4.21a/b 标成 source-only unverified；block scope rule 更新为“本块出现（含显式跨节引用）的 verified equations 才可用”。
- 4.21 作为复合组引用展开为 4.21a–e；4.7 展开为 4.7a–c；4.21a/b 是 source-only（原文有、Lean 无独立节点），在 gate 中记 `pass_with_gaps` 而不是 `cited_unknown`。
- 修复 `extractEquationNumbers()` 的科学计数法误报（`7.3\times 10^{-5}`、`7.3e-5` 不再被当成公式 7.3）。

### 2.2 Block logic prompt（逻辑生成）

`config/prompts/block-logic.md` 在原有 `section_chain + block.text → small_chain(steps/result/conditions)` 上加入 `lean_reference`：

- `small_chain.conditions` 必须包含被本块 small chain 实际依赖的 `source_unclear_hypotheses`，并在对应 step/result 中写出该条件；
- 例：`m>0`、`Δt≠0`、`a≠0`；`Ω,L,U,H>0`；`Δx≠0`；`κT≠0`；`2κT+ubΔx≠0`；Taylor 展开所需可微阶数；等扩散/线性化/closure；
- 不能把近似（如 `≪`/截断）写成精确；不能用 Block 之外的 section context 公式；不在 `small_chain` 里写 “Lean says/Lean theorem”。

生成器 `scripts/generate-chapter14-15-block-questions.js` 现在也给 **block-logic** 注入了 `lean_reference`（以前只有 question prompt 有），并把确定性的 `leanRequirements` 写到每条 block-logic row（`block-logic.jsonl`）：`snapshotHash / equations / required_hypotheses / source_unclear_hypotheses`。block-logic 缓存 key 包含 prompt revision + snapshot hash，避免复用旧的非 Lean 逻辑。

### 2.3 Block QA prompt（问题生成）

`config/prompts/block-qa-set.md`：

- 增加“**Lean required hypotheses supersede source omissions**”：只要 stem/statement/option/key/rationale 使用某个 in-block 公式或依赖其推导，`lean_reference.source_unclear_hypotheses` 中相关条目必须出现在**公开题面/陈述**和 `assumptions` 中（不只是 metadata）；
- 明示普通科学语言写法（"Assume $m>0$, $\Delta t\ne0$, $a\ne0$"），**禁止**在公开文本中提 “Lean”、定理名或审计；
- 如果补上条件会让原题失效，就收窄问题/换一个满足条件的参数，不要为保留 preferred key 而省略条件；
- 结合原有规则：block scope、verified expression 不得矛盾、definitional record 不得宣称是推导、`limitations/semantic_status` bound。

### 2.4 Lean math gate

`config/prompts/lean-math-audit.md` + `scripts/lean-verify-block-questions.js`：

- Gate 输入新增 `required_hypotheses` / `source_unclear_hypotheses`，要求输出逐条 `required_hypothesis_checks`，检查 **public stem/statement 是否真的写了**（不是只在 assumptions metadata）；
- material missing a required hypothesis → `missing_premise` 缺陷；只对 item 实际使用的公式/步骤检查（避免“全节假设都要求写”）；
- Gate 现在解析**跨节引用**（4.21c–e、4.7c 等）和复合组（4.21、4.7）；4.21a/b 作为 source-only unverified（coverage gap）；
- trap 的 `thinking` 与 `counterexample` 也纳入 gate 文本；
- 4.54 等 data-range 特例、线性化/闭合/等扩散、边界条件/离散范围等写入 gate prompt 的 checklist；
- 科学计数法误报修复；gate 单条拒绝/错误随后可重试（`--question-ids=...`）。

## 3. 生成与 Lean 注入统计

| 指标 | 值 |
|---|---:|
| sections / blocks | 8 / 33 |
| base QA / items | 60 / 300 |
| block-logic rows with `leanRequirements` | 33/33 |
| distinct Ch4 Lean nodes referenced by block references | 76/76（60 numbered + 16 unnumbered） |
| block-level required hypotheses（Σ per block） | 373 |
| block-level source-unclear hypotheses（Σ per block） | 284 |
| multi-base blocks | 22（11 个单 base，22 个 2+；最多 4） |
| 4.1 coverage fallback | section step 3 只被 block 2 覆盖；由 lexical fallback 补到 block 2（非 Lean 缺陷） |

**注入示例**（来自生成结果）：

- **4.54 / 4.51–4.53**：block 4.8#5 的条件明确写 `m>0`（从而 `2^m−1≠0`）、`Δt≠0`、`a≠0`、相同物理时刻、相同 `a,m`；`c37::qb5::base2` 与 `c37::qb6::base1` 的 public stems 也写全。
- **4.43（边界节点）**：block 4.7#2 条件写 `Δx≠0`、`κT≠0`、`2κT+ubΔx≠0`、`κb=κT`；base stem/assumptions 同步。 
- **4.23–4.27（无量纲数）**：`Ω≠0`、`L≠0`、`H≠0`、`νE≠0`，`U,L,H,Ω>0` 等进入对应 block 条件与题面。
- **4.4 / 4.21**：Boussinesq 的 `ρ0>0`/`ρ0≠0`、场充分可微、`f` 可常数/随纬度、平滑/闭包等条件被写入条件与 assumptions；`c33::qb1` 的 public stem 明确 `ρ0>0` 与可微性。

**说明**：`source_unclear_hypotheses` 里除条件形状的条目外，也包含 semantic reviewer 的“formalization caveat”（例如“derivatives represented as scalars”）。Prompt 要求按“本块 claim 是否依赖”筛选，不要求逐条照抄；因此 373/284 是**注入的候选集合**，不是要求每道题都写 284 条。

## 4. Gate 结果（首轮 → 修复后）

| 指标 | 首轮 | 修复后 |
|---|---:|---:|
| total | 300 | 300 |
| pass | 277 | 282 |
| pass_with_gaps | 17 | 17 |
| needs_lean_formalization | 2 | 1 |
| fail | 3 | **0** |
| error | 1 | **0** |
| gateOk | false | **true** |

- 修复后 `gateStatus=pass_with_coverage_gaps`；`coverageComplete=false`。17 个 `pass_with_gaps` 都因为依赖 **4.21a/4.21b**（source-only；`cited_verified` 同时含 4.21c–e）；1 个 `needs_lean_formalization` 是 `c35::qb3::base2::tf`（leapfrog 启动步，Ch4 没有对应 Lean 公式）。这两个都是**覆盖缺口**，不是已发现错误。
- Gate 汇总的 required-hypothesis 检查：939 checks / 248 items；711 stated；**0 material missing**；228 minor（多为 smoothness/表示 caveat）。分布：explicit-in-source 195，not-explicit-in-source 635，semantic-review-additional 109。缺陷统计只有 `unverified_math: 2`（对应 coverage gaps）。
- Gate 的 17 gaps / 1 needs 明细在 `docs/lean-verification-ch4.md`；机器结果在 `earth corpus graphy/lean-gate/ch4-lean-gate-v1/`（ignored data）。

### 4.1 Gate 首轮发现并修复的 5 个物品

Gate 首轮 3 fail（`c37::qb5::base2`、`c37::qb5::base2::mc`、`c37::qb6::base1::mc`），1 error（`c37::qb2::base1`，重试成功）。人工复核 4.54 同组时又发现 gate 漏掉的 2 个：
- `c37::qb6::base1::trap` 原陈述其实是**真命题**（伪 trap）；
- `c37::qb6::base1::sc` 的 key 选了倒数比值 B（实际 A 才是 (4.54)）。

修复（`scripts/repair-ch4-lean-gate-defects.js`；只改该 5 项，并同步 `section-questions/<chunk>.json`、step07 answers、step08 thinking）：

| item | 缺陷 | 修复 |
|---|---|---|
| `c37::qb5::base2` (qa) | 系数 `a` 写成负号，与 `εu=ũ−u` 下 (4.50) 的 `a=(ũ2−ũ1)/((2^m−1)Δt^m)` 相反 | 改为正号，同步 referenceAnswer/answer |
| `c37::qb5::base2::mc` | option B 同样错写负号（key A,B,C 含 B） | option B 改成正号，rationale 明示 `ε=ũ−u` 约定 |
| `c37::qb6::base1::trap` | 原陈述为正确公式，属伪 trap | 改成倒数比值陈述（确实给出 −m），重写 falsePremise/whyFalse/expectedCorrection/thinking/answer |
| `c37::qb6::base1::sc` | key B（倒数比值）错误；A 才正确 | key→A；rationale 重写 |
| `c37::qb6::base1::mc` | key B,C 漏掉正确的 A | key→A,B,C；rationale 重写 |

补充：原书未编号公式 (4.50 上游) 写的是 `a=−(ũ2−ũ1)/((2^m−1)Δt^m)`，而编号 (4.50) 与 Lean 的 4.50/4.48 用 `ε=ũ−u` 得正号；在本题的 public stem 已固定 `ε=ũ−u`，故必须用正号。**不要把两个符号约定混用**。

### 4.2 4.8 质量审计

`scripts/audit-question-quality.js --target-prefixes=4.8 --eval-id=ch4-lean-pilot-quality`：

- 55 items 中 **49 valid / 6 audit_error**（HTTP 429 workspace limit；**0 real invalid**）；完成审计的 49 项全部通过（`49/49 valid`）。
- 前一轮 28 个 429 缓存已删除后重跑；剩余 6 个为 4.8 qb6 后段，受工作区 429 限制未完成。无“问题本身”缺陷记录。
- 审计输出在 `evaluations/ch4-lean-pilot-quality/`（ignored data）；共用的 `docs/chapter15-16-question-quality-audit.md` 被该脚本默认覆盖，已在完成后恢复，未纳入本轮变更。

## 5. 关键设计判断与局限

- **“原文可能没说清”不是自动通过**：本试点把 Lean required/source-unclear hypotheses 作为公开题面的合同；但 `source_unclear_hypotheses` 也含形式化 caveat。生产化前建议在 textbook-lean 或 integrator 增加 `public_contract` 字段（条件形状 vs formalization caveat），减少 prompt 噪声；本轮按“uses → state”规则由模型筛选，gate 检查 material missing 为 0。
- **4.21a/4.21b**：原文有、`textbook-lean` 没有独立节点；本试点在生成/gate 中作为 source-only unverified 处理，所以 17 个 item 是 coverage gap（不是通过）。如果要把 Ch4 完整覆盖，需要 textbook-lean 补两个节点/别名。
- **4.6 的 leapfrog 启动步**：当前 Ch4 Lean 只覆盖边界条件 (4.28–4.37)，不覆盖数值时间推进；1 个 TF 是 needs_lean_formalization。可以补 Lean，或把该 item 移出 Lean-gated 范围。
- **Gate 不是万能的**：4.54 方向/符号错误中，gate 只点了 3 个，漏了同组的伪 trap 与 SC；人工复核才发现。质量审计/独立 critic 仍然必要；本轮 4.8 质量审计 49/49 完成项 valid，但 6 项未完成。
- **快照稳定性**：见 §1；本次在重建窗口内固定快照，结果可复现但依赖 hash `296de…`；live DB 语义审查在新一轮 `run` 后仍在进行。正式验收前应等 `textbook-lean` 稳定后重导出并复跑（可用 `scripts/export-textbook-lean.js`；Ch4 期望 76/76 kernel + semantic result stable）。
- **未做**：未做 Ch4 全 300 项质量审计（只做 4.8）、未做 DS/Qwen Model Eval、未做全章第二轮生成；本轮是 "一遍问题生成过程" 的试点。
- **生成器小问题**：首次 4.8#4 因 2 个 base 的 chain_step_ids 相同被 validator 拒绝；以 `--sections=4.8 --max-base=1` 重跑该 block（从 1 base 起，得到 4.8 11 bases/55 items）。4.1 的 section step 3 未在 block small chain 中被 model 覆盖，由 lexical fallback 补到 block 2；不是 Lean 问题。

## 6. 复现 / 产物

```bash
# 固定 Ch4 Lean 快照（本次 pinned: 296de181…）
node scripts/export-textbook-lean.js --workspaces=workspace,workspace-prog

# Lean-aware Ch4 block logic + questions（本轮执行）
node scripts/generate-chapter14-15-block-questions.js \
  --target-prefixes=4. --lean-refs=1 --concurrency=4 \
  --model=deepseek-v4.1-flash --no-previews=1

# 首次 4.8#4 失败后单独补跑（--max-base=1）
node scripts/generate-chapter14-15-block-questions.js \
  --target-prefixes=4. --sections=4.8 --lean-refs=1 --max-base=1 \
  --concurrency=4 --model=deepseek-v4.1-flash --no-previews=1

# 4.54 组的 5 项修复
node scripts/repair-ch4-lean-gate-defects.js

# Lean gate + 4.8 质量审计
node scripts/lean-verify-block-questions.js --target-prefixes=4. \
  --gate-id=ch4-lean-gate-v1 --report=docs/lean-verification-ch4.md \
  --lean-snapshot=data/lean/gfd-textbook-lean-snapshot.json --concurrency=6
node scripts/audit-question-quality.js --target-prefixes=4.8 \
  --eval-id=ch4-lean-pilot-quality --concurrency=2
```

- 机器摘要：`docs/ch4-lean-pilot-summary.json`。
- Gate 报告：`docs/lean-verification-ch4.md`。
- 数据位置（ignored data）：`.../step 04-knowledge-questions/section-chunks-review-v1/{block-logic,section-questions}.jsonl`；block logic 每行带 `leanRequirements`。
- 生成/门禁日志：`/tmp/ch4-full-generation.log`、`/tmp/ch4-lean-gate*.log`、`/tmp/ch4-quality-48*.log`。
- 旧的 Ch4 legacy 数据备份：`/tmp/ch4-pre-block-backup-20261231-235015/`。

## 7. 下一步建议

1. 等 `textbook-lean` 重建完成并 semantic review 重新稳定后，重新导出固定快照，复跑 Ch4 gate（确认 76/76 + semantic 结果）。
2. 若要“全章 Lean-gated 零覆盖缺口”：为 **4.21a/4.21b** 增加节点/别名（或明确分析中把它们标为 source-only），为 4.6 的 leapfrog 启动步补 Lean 或移出范围。
3. 对全部 300 items 补跑 `audit-question-quality`（本轮只做了 4.8；49/55 完成项全部 valid，6 项遇 429）；如接入 DS/Qwen，再做 Model Eval/错题分析。
4. 生产化 prompt 前，把 `source_unclear_hypotheses` 拆出 `public_contract`（必须公开）与 `formalization_caveat`（只做审查说明），降低题面噪声和误拒；当前 gate 0 material missing 是正面信号，但 228 个 minor caveat 仍可外溢到题面。
5. 可把 `leanRequirements` 显示到 block preview / audit dashboard；本轮只写数据，未改 UI。

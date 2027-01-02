# 全量模型评测追加轮报告（Ch2–19，v13 最终版）

> 日期：2027-01-02 · 基线：`section-ch2-19-benchmark-eval-v11`（Ch4 v2 符号修复 + DS 标出的 4 题修复后）
> 最终 active：**`section-ch2-19-benchmark-eval-v13`**；范围：Ch2–14 + Ch17–19，**2,491 objective × 2 models = 4,982 cells**；Ch15/16 legacy 继续排除。
> 规则：**每一格**（不只是原先答错的题）追加第二轮；两轮都对判对、两轮都错判错、**一对一错则取第三轮，第三轮为最终裁决**。

## 0. 结论

- **原先第一轮正确题目也完成了追加评测**：pass2 共 4,982 cells = **1,317 reused**（既有 wrong-answer double-check）+ **3,665 new**（原先两模型都正确、被修复作废的题）。
- pass2 后 **387 cells**「一对一错」→ 第三轮（**151 新跑 + 236 复用**）；第三轮最终 230 correct / 157 wrong / 0 error。
- 最终 v13：
  - DeepSeek V4.1 Flash：**2,176 / 2,491（87.4%）**，315 wrong（第一轮 2,171 / 87.2%，320 wrong）
  - Qwen4：**1,995 / 2,491（80.1%）**，496 wrong（第一轮 1,976 / 79.3%，515 wrong）
- **DS 最终错题审计 clean**：315/315 = model fault，question 0、both 0、unclassified 0、stale 0；**Qwen 496/496 全部确认 LLM error**；0 error。
- 中间版本 v12 的 DS 审计曾发现 3 道题缺陷（并额外暴露 c123 的 stem 问题），本轮已逐题修复并重评，详见 §5–6。

## 1. 规则与判定

| 情况 | 最终判定 |
|---|---|
| 第一轮 correct，第二轮 correct | **correct**（双对判对） |
| 第一轮 wrong，第二轮 wrong | **wrong**（双错判错） |
| 第一轮 correct，第二轮 wrong | **第三轮**，第三轮 verdict 为最终 |
| 第一轮 wrong，第二轮 correct | **第三轮**，第三轮 verdict 为最终 |
| 任一错误 / third error | 单列 error 桶，不计作 wrong 或 LLM error |

- 第二轮使用与第一轮相同的冻结 `results` 行快照、temperature 0、同一 prompt/模型。
- 复用说明：v11 的 `double-check-wrong-answers` 已对「至少一个模型答错」的整题两个模型都做过 pass2（663 题 × 2 = 1,326 cells）。本轮保留有效结果；对原先两模型都正确的题补跑 pass2；对所有被修复/作废的题（Ch4 sign + 下述 4 题）重跑 pass2/第三轮。
- 第三轮复用 236 个已有 disagreement cell 结果；其余 151 个新 disagreement 新跑。

## 2. 总体计数（cells）

| 指标 | 数量 |
|---|---:|
| cells 总数 | 4,982 |
| 第一轮 correct / wrong / error | 4,147 / 835 / 0 |
| 第二轮 correct / wrong / error | 4,122 / 860 / 0 |
| 第三轮 cell 数（disagreement） | 387（correct 230 / wrong 157 / error 0） |
| **最终 correct / wrong / error** | **4,171 / 811 / 0** |
| 双对（两轮都 correct） | 3,941 |
| 双错（两轮都 wrong） | 654 |
| 第一轮对→第二轮错（进第三轮） | 206 |
| 第一轮错→第二轮对（进第三轮） | 181 |
| 最终 overturned（第一轮错→最终对） | 114 |
| 最终 newly wrong（第一轮对→最终错） | 90 |
| 复用 pass2 / 新跑 pass2 | 1,317 / 3,665 |
| 复用第三轮 / 新跑第三轮 | 236 / 151 |

### 第三轮转移表

| 第一轮 → 第二轮 → 第三轮 | cells | 最终含义 |
|---|---:|---|
| correct → wrong → correct | 116 | 第一轮对，第二轮错，第三轮恢复 correct |
| correct → wrong → wrong | 90 | 第一轮对，最终 wrong（newly wrong） |
| wrong → correct → correct | 114 | 第一轮错，最终 correct（overturned） |
| wrong → correct → wrong | 67 | 第一轮错，第二轮对，第三轮回到 wrong |

## 3. 分模型

| 模型 | 第一轮 correct / wrong | 第一轮准确率 | 最终 correct / wrong | 最终准确率 | 双对 | 双错 | 一轮对→二轮错 | 一轮错→二轮对 | 第三轮 cells | overturned | newly wrong |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| DeepSeek V4.1 Flash | 2,171 / 320 | 87.2% | **2,176 / 315** | **87.4%** | 2,103 | 259 | 68 | 61 | 129 | 39 | 34 |
| Qwen4 | 1,976 / 515 | 79.3% | **1,995 / 496** | **80.1%** | 1,838 | 395 | 138 | 120 | 258 | 75 | 56 |
| 合计 | 4,147 / 835 | — | **4,171 / 811** | — | 3,941 | 654 | 206 | 181 | 387 | 114 | 90 |

## 4. 题目级分类（2,491 题）

| 最终分类 | 题数 | 含义 |
|---|---:|---|
| `all_models_final_correct` | 1,689 | 两模型两轮都 correct（双对） |
| `all_models_final_correct_after_retest_check` | 87 | 最终全对，但有第二轮翻转/第三轮 |
| `all_models_final_correct_after_process_review` | 81 | 最终全对，但第一轮曾有 wrong（overturned） |
| `both_models_final_wrong_confirmed` | 177 | 两模型最终都 wrong |
| `single_model_final_wrong_cross_model_mixed` | 457 | 一模型最终 wrong、另一最终 correct |
| `error_unresolved` | 0 | 无错误 |

- 两模型两轮都 correct：**1,689** 题
- 两模型最终都 correct：**1,857** 题（1,689 + 87 + 81）
- 两模型最终都 wrong：**177** 题；单模型最终 wrong：**457** 题
- 校验：1,689 + 87 + 81 + 177 + 457 = 2,491。

## 5. 三道 DS 缺陷题的处置结果

> 说明：v12（第一轮 all-cell 的初始版本）DS 审计曾把 3 题标为 question defect 并阻塞 Qwen。逐题独立复核后分别处理：

### 5.1 `c89::qb1::base1::tf`（Ch12）——独立复核：题目**不是**缺陷，补定义消除误读

- DS 的 answer audit 把 $P_k$ 当成物理压力，认为递归应为 $P_{k+1}=P_k+\Delta\rho_k g(z_k-z_{k+1})$。
- 但教材 (12.14) 的 $P_k$ 是 **Montgomery potential**（table 12.1：$P_1=\rho_0 g z_0$）；在界面 $z_k$ 处由压力连续可得
  $P_{k+1}-P_k=(\rho_{k+1}-\rho_k)gz_k=\Delta\rho_k g z_k$，变量 $\Delta\rho_k$ 的直接推广正是题中公式；当 $\Delta\rho_k\equiv\Delta\rho$ 时退化为 (12.14)。
- 因此 **key True 不变**；为消除审计/模型的误读，在公开 assumptions 与 notation 明确：
  $P_k$ 是第 k 层 Montgomery potential（不是物理压力）；$z_k$ 为同一基准下的界面高度；$\Delta\rho_k=\rho_{k+1}-\rho_k$。rationale 同步给出推导。
- 重评：DS/Qwen 均 **correct**（all-cell 最终也 both correct）。

### 5.2 `c94::qb5::base1::mc`（Ch13）——真实缺陷：option D 的闭区间与 stem 的 $\omega^2\ne f^2$ 冲突

- stem 明确要求 $\omega^2\ne f^2$，且 $\mathcal W$ 非恒零；但 D 写“permitted range $f^2\le\omega^2\le N_{\max}^2$”。按字面 $f^2$ 被 stem 排除；$\omega^2=N_{\max}^2$ 会使右端 $\le0$ 并迫使 $\mathcal W\equiv0$，也排除。故 D 的闭区间是错的（DS 因此 key A,C 正确）。
- 修复：D 改为“only in the range $f^2<\omega^2<N_{\max}^2$; both endpoints are excluded.”；rationale / optionTruth / assessmentMeta 同步。**key 保持 A,C,D**（A identity、C 高 ω 排除、D 严格区间；B false）。
- 重评：DS/Qwen 均 **correct**（all-cell 最终 both correct）。

### 5.3 `c128::qb7::base2::tf`（Ch19）——真实缺陷：题干缺少 midlatitude eddy 条件与符号定义

- 原题干仅给 Boussinesq/ρ0/f/N²；DS 指出不足以推出 eddy-flux 项为正、超过 heating、ω>0、Ferrel cell 到 60°；且 (19.16)/ω 未说明。
- 修复：题干改为显式条件化，并写入源文所依据的 midlatitude 导数符号：
  $\partial^2\overline{v'T'}/\partial y^2<0$、$\partial^2\overline{u'v'}/\partial y\partial z<0$，以及 eddy activity 在约 60° 之外减弱；在 (19.16) 的负号下两项 eddy-flux 贡献为正且超过 heating，给出间接 Ferrel cell 到约 60°，其外为 direct cells。assumptions/notation/rationale 同步。**key True 不变**。
  为避免 ω 的正负约定歧义，最终题干不再以 “ω>0” 作为独立断言，而是直接陈述“indirect Ferrel cell”。
- 重评：DS/Qwen 均 **correct**（all-cell 最终 both correct）。

### 5.4 追加发现 `c123::qb9::base2::tf`（Ch18）——题干 “single-layer” 与多层机制矛盾

- 在 v13 的 DS 重审中又暴露 1 题：题干写 “In a single-layer shallow-water model”，但陈述依赖 “other layers flow at different speeds” 与 Margules relation；单层模型没有 other layers，字面为 false。
- 修复：单层→**layered** shallow-water model；assumptions 同步 “Layered shallow-water model…”。key **True 不变**。
- 重评：DS 第一轮 correct，Qwen 第一轮 wrong；all-cell pass2 发生 flip，第三轮后 **both final wrong**（DS 第三轮 wrong、Qwen 第三轮 wrong）——这是模型稳定性结果，不是题面缺陷；v13 DS 审计将该题记为 model fault（question 0）。

## 6. v13 最终 DS / Qwen 结果

- DS 非正确 315 条：`model 315 / question 0 / both 0 / unclassified 0`；`stale 0`；`questionIds []`；`conflictCount 33`；`reasonAnswerInconsistencyCount 7`。
  - byCategory：derivation/knowledge 137，option mapping 89，option set 61，posthoc missing 21，reason-answer mismatch 7。
- Qwen 确认：**496 / 496** wrong confirmed LLM errors；`allLlmErrors=true`；unresolved 0。
- 报告：`docs/ch2-19-v13-ds-error-analysis.md`、`docs/ch2-19-v13-qwen-wrong-answer-review.md`。
- v12 的 3-defect 报告保留为中间审计记录：`docs/ch2-19-final-ds-error-analysis.md`。

## 7. 与 v11 的关系 / 可追溯性

- v11 仍保留为 **第一轮**（Ch4 + 4 题修复后）的 baseline；v13 的 `results.jsonl` 每行 `verdict` 为最终裁决，`adjudication` 记录 original/retest/third 与 finalSource。原始第一轮与 v12 均保留。
- v13 相对第一轮共改变 **204** 个 cell 的 verdict：114 overturned + 90 newly wrong。
- 修复/重评脚本与数据：
  - `scripts/repair-ch4-v2-sign-defects.js`（Ch4 两题）
  - `scripts/repair-v12-ds-flagged-items.js`（c89/c94/c128）
  - `scripts/repair-c123-single-layer-stem.js`（c123）
  - `scripts/all-cell-model-check.js`（all-cell pass2/3，带 resume + invalidate）
  - `scripts/materialize-all-cell-final-eval.js`（将最终裁决落入 v13）
  - 4 组修复重评 supplement eval：`section-v12-dsfix-eval-v1..v4`，已合并入 v11 作为新第一轮。

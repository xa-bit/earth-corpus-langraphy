# 全量模型评测追加轮报告（Ch2–19，v12）

> 日期：2027-01-02 · 基线：`section-ch2-19-benchmark-eval-v11`（Ch4 v2 符号修复后）→ 最终 `section-ch2-19-benchmark-eval-v12`
> 范围：Ch2–14 + Ch17–19，**2,491** 道 objective × 2 models = **4,982 cells**；Ch15/16 legacy 继续排除。
> 规则：**每一格**（不只是原先答错的题）追加第二轮；两轮都对判对、两轮都错判错、**一对一错则取第三轮，第三轮为最终裁决**。

## 0. 结论

- **原先第一轮正确题目也完成了追加评测**：新增 pass2 3,658 cells；复用既有 wrong-answer double-check 的 1,324 cells；共 4,982 cells 均有 pass2。
- pass2 后共 **387** 个 cell「一对一错」→ 全部进入第三轮（149 个新跑 + 238 个复用），第三轮最终 230 correct / 157 wrong / 0 error。
- **最终（adjudicated）**：
  - DeepSeek V4.1 Flash：**2,173 / 2,491（87.2%）**，318 wrong（第一轮 2,168 / 87.0%，323 wrong）
  - Qwen4：**1,992 / 2,491（80.0%）**，499 wrong（第一轮 1,974 / 79.2%，517 wrong）
- 最终 active benchmark：**`section-ch2-19-benchmark-eval-v12`**（2,491 objective，4,982 rows，0 error）。

## 1. 规则与判定

| 情况 | 最终判定 |
|---|---|
| 第一轮 correct，第二轮 correct | **correct**（双对判对） |
| 第一轮 wrong，第二轮 wrong | **wrong**（双错判错） |
| 第一轮 correct，第二轮 wrong | **第三轮**，第三轮 verdict 为最终 |
| 第一轮 wrong，第二轮 correct | **第三轮**，第三轮 verdict 为最终 |
| 任一错误 / third error | 单列 error 桶，不计作 wrong 或 LLM error |

- 第二轮使用与第一轮相同的冻结 `results` 行快照、temperature 0、同一 prompt/模型。
- 复用说明：上一轮 `double-check-wrong-answers` 已对「至少一个模型答错」的题的两个模型都做了 pass2（整题 663 题 × 2 = 1,326 cells）。本轮保留这些有效结果（Wik）、并对原先两模型都正确的题补跑 pass2；Ch4 符号修复改变的 `c37::qb5::base2::mc` 主动作废并重跑。
- 第三轮复用 238 个已有 disagreement cell 的第三轮结果；其余新 disagreement 新跑 149 cells。

## 2. 总体计数（cells）

| 指标 | 数量 |
|---|---:|
| cells 总数 | 4,982 |
| 第一轮 correct / wrong / error | 4,142 / 840 / 0 |
| 第二轮 correct / wrong / error | 4,115 / 867 / 0 |
| 第三轮 cell 数（disagreement） | 387（correct 230 / wrong 157 / error 0） |
| **最终 correct / wrong / error** | **4,165 / 817 / 0** |
| 双对（两轮都 correct） | 3,935 |
| 双错（两轮都 wrong） | 660 |
| 第一轮对→第二轮错（进第三轮） | 207 |
| 第一轮错→第二轮对（进第三轮） | 180 |
| 最终 overturned（第一轮错→最终对） | 114 |
| 最终 newly wrong（第一轮对→最终错） | 91 |
| 复用 pass2 / 新跑 pass2 | 1,324 / 3,658 |
| 复用第三轮 / 新跑第三轮 | 238 / 149 |

### 第三轮转移表

| 第一轮 → 第二轮 → 第三轮 | cells | 最终含义 |
|---|---:|---|
| correct → wrong → correct | 116 | 第一轮对，第二轮错，第三轮恢复 correct |
| correct → wrong → wrong | 91 | 第一轮对，最终 wrong（newly wrong） |
| wrong → correct → correct | 114 | 第一轮错，最终 correct（overturned） |
| wrong → correct → wrong | 66 | 第一轮错，第二轮对，第三轮回到 wrong |

## 3. 分模型

| 模型 | 第一轮 correct / wrong | 第一轮准确率 | 最终 correct / wrong | 最终准确率 | 双对 | 双错 | 一轮对→二轮错 | 一轮错→二轮对 | 第三轮 cells | overturned | newly wrong |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| DeepSeek V4.1 Flash | 2,168 / 323 | 87.0% | **2,173 / 318** | **87.2%** | 2,100 | 262 | 68 | 61 | 129 | 39 | 34 |
| Qwen4 | 1,974 / 517 | 79.2% | **1,992 / 499** | **80.0%** | 1,835 | 398 | 139 | 119 | 258 | 75 | 57 |
| 合计 | 4,142 / 840 | — | **4,165 / 817** | — | 3,935 | 660 | 207 | 180 | 387 | 114 | 91 |

> 注：第一轮列已含 Ch4 v2 符号修复（`c37::qb5::base2::mc` 修复后两个模型均答对；修复后 Qwen 第一轮 1,974/2,491）。上表「一轮错→二轮对」包含进第三轮后最终仍 wrong 的 66 cells；「一轮对→二轮错」包含最终恢复 correct 的 116 cells。

## 4. 题目级分类（2,491 题）

| 最终分类 | 题数 | 含义 |
|---|---:|---|
| `all_models_final_correct` | 1,686 | 两模型两轮都 correct（双对） |
| `all_models_final_correct_after_retest_check` | 87 | 最终全对，但有第二轮翻转/第三轮 |
| `all_models_final_correct_after_process_review` | 81 | 最终全对，但第一轮曾有 wrong（overturned） |
| `both_models_final_wrong_confirmed` | 180 | 两模型最终都 wrong |
| `single_model_final_wrong_cross_model_mixed` | 457 | 一模型最终 wrong、另一最终 correct |
| `error_unresolved` | 0 | 无错误 |

- 两模型两轮都 correct 的题：**1,686**
- 两模型最终都 correct：**1,854**（1,686 + 87 + 81）
- 两模型最终都 wrong：**180**；单模型最终 wrong：**457**
- 总题数校验：1,686 + 87 + 81 + 180 + 457 = 2,491。

## 5. 与 v11 / 先前 wrong-only double-check 的关系

- v11 是第一轮原始结果（Ch4 修复后）：DS 2,168/2,491（87.0%）、Qwen 1,974/2,491（79.2%）。
- v11 的 `double-check-wrong-answers` 只覆盖第一轮错题（663 题 × 2 = 1,326 轮）；本轮把「原先两模型都正确的题」也补上 pass2，形成真正的 all-cell 双轮 + 第三轮裁决。
- **v12** 的 `results.jsonl` 每行 `verdict` 为最终裁决；`adjudication` 字段记录 original/retest/third 与 finalSource；原始第一轮行仍保留在 v11，可追溯。
- v12 的 4,982 行均带 `adjudication`；其中 **205** 个 cell 的 verdict 相对第一轮发生变化（114 overturned + 91 newly wrong）。

## 6. Ch4 v2 Lean gate 与本轮的关系

本轮开始前对 v2 Ch4 重跑了 `ch4-v2-lean-gate-v1`（295 items），确认 `c37::qb5::base2`（QA）与 `c37::qb5::base2::mc` 的负号是 `wrong_expression`；已改为正号后重评（两模型均答对），并合并进 v11 作为本轮第一轮基线。修复后 gate：66 pass / 207 pass_with_gaps / 21 fail / 1 needs；两个修复项均转为 `pass_with_gaps`（`defects=[]`）。剩余 21 fail / 1 needs 的明细见 [lean-verification-ch4-v2.md](lean-verification-ch4-v2.md)。

## 7. 产物与复现

- 全量检查原始结果（v11 目录）：`all-cell-check-cells.jsonl`、`all-cell-check-questions.jsonl`、`all-cell-check-summary.json`、`all-cell-check.md`。
- 最终评测：`evaluations/section-ch2-19-benchmark-eval-v12/`（`results.jsonl` 4,982 行、`summary.json`、`config.json`、`all-cell-check-*` 副本）。
- 脚本：
  - `scripts/all-cell-model-check.js`（all-cell pass2 + pass3 检查；支持复用既有 wrong-check 与 resume）
  - `scripts/materialize-all-cell-final-eval.js`（把第三轮最终裁决落入 v12 results/summary）
  - `scripts/repair-ch4-v2-sign-defects.js`（Ch4 v2 两题符号/key 修复）
- 复现命令：
  - `node scripts/all-cell-model-check.js --output-root=/Users/xsc/d/try/book --eval-id=section-ch2-19-benchmark-eval-v11 --tag=all-cell-check --concurrency=6 --invalidate-question-ids='Introduction to Geophysical Fluid Dynamics::c37::qb5::base2::mc'`
  - `node scripts/materialize-all-cell-final-eval.js --output-root=/Users/xsc/d/try/book --base-eval=section-ch2-19-benchmark-eval-v11 --eval-id=section-ch2-19-benchmark-eval-v12 --check-tag=all-cell-check`

## 8. v12 DS/Qwen 重审结果（重要未决项）

把 v12 最终 wrong 集合送入原有 DS 审计（`analyze-ds-errors.js --eval-id=...v12 --with-qwen`）后：

- DS 非正确 318 条：`model` 315、**`question` 3**、`both` 0、`unclassified` 0；`stale` 0。
- 3 道被 DS 标为 question defect 的题（都属于最终 both-wrong，且第一轮原本也是 both-wrong；v11 当时被判 model fault）：
  1. `c89::qb1::base1::tf` — question audit 认为 `P_{k+1}=P_k+Δρ_k g z_k` 对变 Δρ_k 不一定成立；answer audit 认为递归应为 `Δρ_k g (z_k−z_{k+1})`，DS 的 False 正确，key True 需要修正。
  2. `c94::qb5::base1::mc` — question audit 支持 key A,C,D；answer audit 认为 **D（`f²≤ω²≤N_max²`）因 stem 已要求 `ω²≠f²` 且端点退化而 false**，key 应为 A,C；DS 的 A,C 正确。
  3. `c128::qb7::base2::tf` — 公开题干只给了 Boussinesq/ρ0/f/N²，缺少“eddy heat/momentum flux signs、midlatitude maximum、jet absent at surface、beyond 60°”等前提，且未定义 (19.16)/ω；key True 不能仅由公开假设推出。
- DS clean gate 因此把 Qwen 确认阶段锁住（`blockers: question 3; 2 DS rows need manual review`），**v12 暂无 Qwen final-wrong confirmation 报告**；`needsManualReview` 35 项。
- 这与 v11 的 DS 结果冲突：同样这三题在 v11 的 DS 审计被判 model fault、question 0；说明断言级审计存在不稳定/上下文依赖，需人工复核这 3 题（本次没有改它们，也没有跳过 gate 强跑 Qwen）。
- v12 最终分数仍按既定规则计算（2,491 题、4,982 cells、0 error）；但 **v12 的「最终错题 DS 审计未 clean」，在修掉这 3 题前不应视作已完成的干净 active 资质**。v11 仍保留为上一版 clean baseline（第一轮，Ch4 修复后）。

# 前三章（Chapters 1–3）新 block 生产线生成 + Model Eval 合并

日期：2026-12-30 晚（Europe/Rome）。范围：Chapters 1–3（1.1–1.12, 2.1–2.9, 3.1–3.5, 3.7–3.9；3.6 无 chunk，共 29 个 section）。旧结果备份在 `/tmp/ch1-3-pre-block-backup-20261230-213854/`。

## 1. 先回答：第三章“每小节只有 1 个 base question”是旧生产线，不是浏览错误

检查改动前的数据（备份）：

- Ch1–3 **全部** `generationType=section_logic_questions_only`、`questionSetVersion=legacy-section-v1`；每 chunk 5 题 = 1 base QA + 1 trap + 1 TF + 1 SC + 1 MC。
- Ch1：12 chunks / 12 sections / 12 base QA；Ch2：9 / 9 / 9；Ch3：8 / 8 / 8。**恰好每小节 1 个 base**，是旧 `section_logic_questions_only` 生产线的结果。
- 新 block 生产线（`chapter14-15-block-qa-round` / `block-qa-v2`，`generate-chapter14-15-block-questions.js`）的规则是：**每个 inner block ≥1 个 base QA**（`base_qa_min=1`，`N` 由模型在 `N <= small_chain.steps.length` 内选择，必须覆盖该 block 的整条 small chain），**从未强制“每小节/每 chunk 1 个 base”**；既有 13–16 章就常出现一个 block 2–3 个 base。

所以是 **旧生产线导致**，不是浏览/渲染误读。旧 chunk preview 也确实没有 block-scoped 结构（`blockIndex` 缺失），只按 legacy 5 项渲染；新的 block 行自带 `blockIndex`，preview 自动切换为“每 inner block 分别展示本块问题”。

## 2. 新生产线生成结果（Ch1–3）

生成命令：
```bash
node scripts/generate-chapter14-15-block-questions.js \
  --target-prefixes=1.,2.,3. --concurrency=4
```
生成时修复的管线 bug/validator 过严（均已被新生成数据验证）：

- `knownSourceErrors is not defined`（block-logic payload 的 chunk 局部已知错误来源未在作用域内）与 question 循环里的 TDZ；
- `isQuestionForm` 不识别 "Name …", "Define …", "Based on … , list …", "A particle …, determine …" 等合法问句/祈使句；
- `--max-base=1` fallback（短 block 的最后一步只能在下一个 block 文本中取证时，重试为 1 个 base 覆盖整条 small chain；用于 3.8#1）；
- evidence 校验失败信息更可操作（必须引用 **本 inner block** 的逐字证据，不能用下一个 block 的文本）；MC 校验失败信息明确要求重写一个假选项而不是把 4 个都设真；
- 3.1 首跑 smoke 时修复 `knownSourceErrors`/TDZ 后验证 block 级多 base 输出；3.8 链审计发现源文 (3.30) 的 `dt/dV` 误写并自动修复链（6 steps）。

生成结果（`section-questions.jsonl`，`generationType=chapter14-15-block-qa-round`, `questionSetVersion=block-qa-v2`）：

| 章节 | sections | chunks | inner blocks | base QA | trap TF SC MC 各 | 总题数 |
|---|---:|---:|---:|---:|---:|---:|
| Ch1 | 12 | 12 | 35 | 73 | 73 | 365 |
| Ch2 | 9 | 9 | 32 | 59 | 59 | 295 |
| Ch3 | 8 | 8 | 22 | 38 | 38 | 190 |
| **Ch1–3** | **29** | **29** | **89** | **170** | **170** | **850** |

- **全部 89/89 个 inner block 都有 base QA**（每块 1–4 个）；**89 个 block 中 62 个有多个 base**（Ch1 26/35、Ch2 22/32、Ch3 14/22）。例如 Ch3.1 在一个 inner block 内产出 2 个 base（旧版是 1 个）；Ch3.8 为 3 个；Ch3.7 为 10 个。Ch3 共 38 个 base / 8 sections，旧版 8 个 base / 8 sections。
- 新 block round 当前覆盖 Ch1–3 + Ch13–16：**220 inner blocks / 387 base QA / 1,935 题**（`chapter14-15-block-qa-summary.json`；旧 round 131 blocks / 217 base / 1,085 题）。
- 新增 `base/trap/TF/SC/MC` 数量各 387；所有 base QA 均覆盖各自 small chain，trap 为 statement-only，暂无 source-scaffolding/pseudo-trap 的 deterministic 命中（850 项扫描 0 缺陷）。
- 旧 Ch1–3 `legacy-section-v1` 行被完全替换；其他章节（4–12）legacy 数据未动。

## 3. 加入 Model Eval

Ch1–3 新生成 170 base × 3 类 objective = **510 道选择/判断题**，先单独评测：

```bash
node scripts/evaluate-block-round.js --target-prefixes=1.,2.,3. \
  --eval-id=section-ch1-3-block-qa-eval-v1 --models=deepseek-v4.1-flash,qwen4 \
  --supplement=1 --no-ds-analysis=1 --concurrency=3
```
（注：`--no-ds-analysis` 必须写成 `=1`，否则该脚本会按默认跑 DS；本次首跑因此额外做了一轮 DS 分析，之后已完成修正。）

| 模型 | 正确 | 错误 | 错误率 | 准确率 |
|---|---:|---:|---:|---:|
| DeepSeek V4.1 Flash | 441/510 | 69 | 13.5% | **86.5%** |
| Qwen4 35B-A3B | 375/510 | 135 | 26.5% | **73.5%** |

首轮 DS 有 16 个 429 rate-limit error 行；以 `--question-ids=` 仅重跑这 16 题（`section-ch1-3-ds-error-rerun-v1`，16/16 正确），再用 `scripts/merge-supplement-rows.js` 替换进 ch1-3 评测；最终 **DS/Qwen 均 0 errors**。

随后把 ch1-3 评测与既有 v5（Ch13–16，651 objective）合并为新 current-question-set：

```bash
node scripts/merge-evals.js \
  --base-eval=section-ch13-16-block-qa-final-v5 \
  --add-eval=section-ch1-3-block-qa-eval-v1 \
  --eval-id=section-ch1-3-13-16-block-qa-final-v1 \
  --target-prefixes=1.,2.,3.,13.,14.,15.,16.
```

新 Model Eval（`section-ch1-3-13-16-block-qa-final-v1`，dashboard current）：

- **1,161 objective questions**（387 TF / 387 SC / 387 MC）× 2 models；questions 来自 Ch1–3 + Ch13–16 的当前 block round。
- **DeepSeek V4.1 Flash：947/1161 = 81.6%**（wrong 214，0 errors；TF 318/387，SC 355/387，MC 274/387）。
- **Qwen4 35B-A3B：798/1161 = 68.7%**（wrong 363，0 errors；TF 270/387，SC 330/387，MC 198/387）。
- 旧 `section-ch13-16-block-qa-final-v5` 仍保留为历史评测；dashboard 采用最新 current-scope 的合并评测。

## 4. DS → Qwen 错题分析（新顺序）

见 [wrong-answer-analysis-flow.md](wrong-answer-analysis-flow.md)。对合并评测运行：

```bash
node scripts/analyze-ds-errors.js --eval-id=section-ch1-3-13-16-block-qa-final-v1
node scripts/analyze-qwen-wrong-answers.js --eval-id=section-ch1-3-13-16-block-qa-final-v1
```

- **Stage 1 DS：214 个 DS 错题 → 全部 `model`**；`question=0, both=0, unclassified=0, stale=0`；14 个模型侧 `audit_conflicts` 已被 arbitration 裁决（单列，不阻塞）。DS clean gate 通过。
- 修正了 DS 分析自带的 **false conflict bug**：旧逻辑把“arbitration 的正确答案本来就应该不同于错误模型答案”也记为 conflict；修复后 v5 的 28 个 flagged 降至 11（合并后 14，全部为模型侧）。
- **Stage 2 Qwen**：在 DS clean 后启动；对 **363 个 Qwen 错题**，DS 已审计且 item valid/key correct 的 **152 个直接复用**，其余 **211 个由 DeepSeek 独立裁判**（不 Qwen 自审）用 `qwen-wrong-answer-confirm` 复核。**363/363 全部确认 LLM error（allLlmErrors=true）**，`unconfirmed=0`、`unresolvedIds=[]`；详见 [qwen-wrong-answer-review.md](qwen-wrong-answer-review.md)。

## 5. 关键修正与发现

1. **Ch1–3 DS 首轮 flagged 2 题**（均已处理，最终 0 question defect）：
   - `c16::qb3::base3::tf`：题干 “For arbitrary initial conditions … orbit is a circle not centered at / not through origin” 对 special initial conditions 为假（源文的退化情形：点在原点/过原点圆）；**key True → False**，rationale 改写，DS/Qwen 原答案均 false，因此按 statement 未变 **直接 rescore**（无需重新询问模型）。修复脚本：`scripts/repair-ch1-3-ds-adjudications.js`。
   - `c5::qb1::base1::mc`：DS arbitration 误判 B 为 false，声称轨道项应相减；数值检查：$2\pi/24h + 2\pi/365.24d = 7.2921\times10^{-5}\,s^{-1} = 2\pi/(23h56m4.1s)$，B 为真，key A,B,D 正确。该题是 DS/Qwen 都漏选 B 的模型错误，**不改题**；把 cached DS arbitration 按人工数值裁决修正为 `model`（cache 与后续 rerun 一致）。
2. `c16` 修复与 `c5` 裁决后重新跑 DS：**69 DS wrong（ch1-3）→ 全部 model**；合并后 214 DS wrong 全部 model。
3. 合并前修复 `merge-evals.js` 的 `x.key === m.key` bug（`modelOrder` 是 string）；补齐 merge 时同时复制 base/add 两侧的 `ds-post-analysis-cache`；新增 `merge-supplement-rows.js`（16 个 429 rerun rows 回填）。
4. 新 Ch1–3 共 850 题中的 340 个 base/trap（170 base + 170 trap）未进入 objective eval（Model Eval 只看选择/判断）；对全部 850 题的 deterministic 扫描结果为 0 source-leakage / pseudo-trap / math-balance / trap-base chain 对齐异常。

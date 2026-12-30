# 错题分析流程：先 DS → 优化到无题面问题 → 再 Qwen 确认

更新：2026-12-30 晚（Europe/Rome）。适用于 Model Eval 的 objective（True/False · single choice · multiple choice）错题分析。

## 为什么要改成这个顺序

以前 `evaluate-block-round.js` 只跑 **DeepSeek wrong-answer post-analysis**（v2.3）；Qwen 的错题只在结果板/表格中显示，没有独立的“是否都是 LLM 的错”确认环节。用户要求：

> 先分析 DS 错题。当优化至认为 DS 错题没有问题时，再对 Qwen 错题过一遍，确认一遍是否都是 LLM 的错。

现在的流程严格按此分两阶段，并用 **DS clean gate** 强制顺序：DS 还有题面/答案键缺陷（或 stale）时，Qwen 阶段会被锁住，必须先回到“改题/修 key → 重新评估 → 再跑 DS”。

## Stage 1 — DS wrong-answer post-analysis（原 v2.3）

- 入口：`scripts/evaluate-block-round.js` 结束默认自动跑；或单独：
  ```bash
  node scripts/analyze-ds-errors.js --eval-id=<eval-id> [--force]
  ```
- 每条非 correct 的 DS 答案：
  1. evaluated-snapshot ↔ current-item 的 deterministic staleness check；
  2. **blind question/key audit**（不看 DS 答案）；
  3. 若首审通过，跑 **adversarial question critic**；
  4. **independent DS answer audit**（不看项目 key）；
  5. 冲突/key 不一致/疑似缺陷时跑 **arbitration**；
  6. deterministic reconciliation → `fault = model | question | both | unclassified`。
- 输出：`<eval>/ds-post-analysis.jsonl`、`ds-post-analysis-summary.json`、`ds-error-analysis.md`，及 `docs/chapter14-15-ds-error-analysis.md`。
- **优化循环**：若 `question` 或 `both` > 0，按 `suggested_fix`/question audit 修题、修 key，重新评估这些题（或按需重跑），然后重新跑 Stage 1，直到这些计数为 0。

### DS clean gate 的定义

`src/workflow/services/qwen-wrong-answer-review.js` 的 `dsGate()` 要求：

| 条件 | 是否允许 |
|---|---|
| `byFault.question > 0` | **阻止** |
| `byFault.both > 0` | **阻止** |
| `byFault.unclassified > 0` | **阻止** |
| `staleCount > 0` | **阻止** |
| `auditIncompleteCount > 0` | **阻止** |
| DS 评估中还有 `verdict=error` 的行（未真正作答/判分） | **阻止** |
| 非 `model` 的 `needs_manual_review` 行 | **阻止** |
| `fault=model` 且争议已被 arbitration 裁决的行 | **允许**（在 summary 里单列为 `dsFlaggedArbitrated`，不是隐藏） |

即：**DS 错题里不能剩下任何题面/答案键问题**；剩下的必须全部最终归因为 model（含被仲裁维持为 model 的审计争议）。合并评测（Ch1–3 + Ch13–16）的实际 DS pass：`model 214 / question 0 / both 0 / unclassified 0`，stale=0，DS error=0；14 行模型侧审计争议经 arbitration 维持 model，gate 通过。v5 旧的 DS pass 原先因 conflict 计算 bug 标了 28 行；修复后为 11 行，更新到合并评测后为 14 行。

如果 gate 不通过，Stage 2 不调用任何 LLM，直接抛 `DS_GATE_BLOCKED` 并列出 blockers；先做 Stage 1 的优化循环。

## Stage 2 — Qwen wrong-answer confirmation

- 入口（也可由 `evaluate-block-round.js` 在 Stage 1 后自动调用，除非 `--qwen-review=0`）：
  ```bash
  node scripts/analyze-qwen-wrong-answers.js --eval-id=<eval-id> [--concurrency=4] [--force]
  # 或 DS + Qwen 一起：
  node scripts/analyze-ds-errors.js --eval-id=<eval-id> --with-qwen
  ```
- 对每个 Qwen wrong（`verdict in {wrong, partial}`；`error` 单独计数）：
  1. **Reuse from clean DS audit**：若同一题已在干净 DS pass 中被审计为 `item_valid=true & answer_key_correct=true & fault=model`，且 deterministic 比较显示 Qwen parsed answer ≠ key → 直接确认 Qwen 为 LLM error（`basis: "ds_clean_audit"`），不再花一次 LLM 调用；
  2. **Independent confirmation**：其余 Qwen 错题（通常是 DS 做对、因此不在 DS 错题审计里的题）用 `config/prompts/qwen-wrong-answer-confirm.md`（由 **DeepSeek 独立裁判**执行，不是 Qwen 自审；Qwen tunnel 只用于答题评估）独立重解：
     - 逐项检查 literal stem、假设、Boussinesq/f-plane/domain/端点/分支/分量/量纲；
     - 核对项目 key 是否真的正确、题面是否真的无歧义；
     - 只有 **item valid + key correct + Qwen parsed answer 确实错** 才输出 `llm_error_confirmed=true`；
     - 若题面/答案键有问题 → `llm_error_confirmed=false`、`issue_type=question_defect|key_defect`，返回 DS 优化循环。
- 输出：
  - `<eval>/qwen-wrong-answer-review.jsonl`
  - `<eval>/qwen-wrong-answer-review-summary.json`（含 `gate`、`totalQwenWrong`、`confirmedLlmErrors`、`reusedFromDsCleanAudit`、`independentlyReviewed`、`unconfirmed`、`allLlmErrors`、`unresolvedIds`）
  - `<eval>/qwen-wrong-answer-review.md` 与 `docs/qwen-wrong-answer-review.md`
- 如果 summary `allLlmErrors=true`：确认“Qwen 错题都是 LLM 的错”。若 `false`：按 `unresolved` 列表回到 Stage 1（修题/修 key → 重新评估 → 重跑 DS clean gate → 再 Qwen）。

## Model Eval 页面

`GET /api/eval/ds-analysis` 现在同时返回 `analysis` 与 `qwenReview`；Model Eval 的卡片标题改为：

**Wrong-answer analysis · DS first → Qwen confirmation**

- 显示 Stage 1 的 model/question/both/unclassified 与 arbitration 争议；
- 显示 `DS clean · Qwen stage pending` / `Qwen: X/Y LLM errors · all confirmed` / `Qwen stage locked`；
- 若 Qwen 有未确认项，列出 unresolved 及其 issue_type/reason。

`POST /api/eval/ds-analysis` 默认仍启动 Stage 1；body 加 `{stage:"qwen"}` 时启动 Stage 2（服务端仍强制 DS clean gate）。

## 文件

| 文件 | 作用 |
|---|---|
| `src/workflow/services/ds-error-analysis.js` | Stage 1（保持原 DS v2.3 行为） |
| `src/workflow/services/qwen-wrong-answer-review.js` | DS clean gate + Stage 2 confirmation + reports |
| `scripts/analyze-ds-errors.js` | Stage 1 CLI，`--with-qwen` 追加 Stage 2 |
| `scripts/analyze-qwen-wrong-answers.js` | Stage 2 CLI（gate 不过 exit 2） |
| `scripts/evaluate-block-round.js` | 评估默认 Stage 1，DS clean 后自动 Stage 2 |
| `config/prompts/qwen-wrong-answer-confirm.md` | Qwen 独立确认提示词 |
| `src/web/server/api.js` / `src/web/public/app.js` | API + Model Eval 卡片 |

## 当前实测（2026-12-30 合并评测 `section-ch1-3-13-16-block-qa-final-v1`）

- **DS Stage 1**：214 wrong → `model 214 / question 0 / both 0 / unclassified 0`，`stale=0`，DS error=0；14 行模型侧审计争议经 arbitration 裁决，gate 通过。
- **Qwen Stage 2**：363 wrong → **363/363 确认 LLM error**（reuse 152 + 独立复核 211）；`unconfirmed=0`、`unresolvedIds=[]`、`allLlmErrors=true`。
- 过程发现并修复：DS 旧 conflict 逻辑把“正确答案本应不同于错误答案”误报为冲突（28→11）；Qwen4 tunnel 曾 503，重启 `tethys-llm-tunnel` 后恢复，恢复前失败会记为 `unconfirmed` 而非 LLM error。
- Ch1–3 DS 首轮曾 flagged 2 题：`c16::qb3::base3::tf` 真缺陷（key True→False，rescore），`c5::qb1::base1::mc` 是 arbitration 数值符号误判（key A,B,D 正确，缓存裁决改为 model；详见 `docs/ch1-3-block-qa-round.md`）。

# Chapter 4 block 02：public-contract 修复与 Lean gate 加固（2027-01-01）

针对评审指出的 5 类问题（Base1/Base2 公开条件、block-logic 漏不可压缩、`supported_by_lean` 证据混淆、required-hypothesis 非确定性对账、prompt 与 gate 口径不一致），本轮做了 **数据修复 + gate 加固 + 防复发 prompt + 测试**。没有调用 LLM 重新生成（额度/请求不可用）；修复是对当前生成物的确定性 patch，下一次生成将使用新 prompt。

## 计划

1. **P0 数据修复**：Base1/Base2 及 8 个派生题的 public stem/statement 与 assumptions；block 4.1#2 的 small_chain 加不可压缩并写入 step；同步 mirror、answers/thinking。
2. **P0 Gate 加固**：
   - required-hypothesis 用 used equations 的完整 expected set 对账，LLM 不得静默省略；
   - `stated_in_public:true` 必须有 public stem 中逐字 `public_evidence`，harness 校验；
   - `derivation_checks` 拆成 `supported_by_source / kernel_verified_expression / kernel_verified_derivation / semantic_review_status`；semantic blocked 的推导不能标记为 kernel-verified derivation，只能成为 semantic gap（`pass_with_gaps`）。
3. **P1 防复发**：
   - block-logic 增加确定性 `leanCoverageWarnings`（不可压缩、平均场可提出、零均值、线性、幂等、导数可交换、常系数、可微性）；generator 写入 block row 与 summary；
   - 更新 block-logic / block-qa-set / lean-math-audit prompt，明确“幂等 ≠ 可提出”“通量形式 → 不可压缩”“一般乘积平均规则”“ρ0≠0 必须公开”“严格 public-contract（不把 smoothness/Taylor 降为 minor）”；
   - 测试覆盖：expected-set 漏检查、错误 public evidence、semantic blocked 强制降级、coverage warnings、现有 inner segmenter。
4. **P2 文档**：本文件 + 主报告勘误 + README/verification 更新；旧的 gate 报告明确标记为修复前版本。

## 1. 数据修复（block 02，10 items）

完整 before/after 的 public 文本在 [`docs/ch4-block02-repaired-data.json`](ch4-block02-repaired-data.json)（`blockLogic` + 当前 10 条 `questions`）。要点：

- **Base1**：公开题面现在明确写出
  - linear averaging；
  - idempotent on mean fields `⟨⟨u⟩⟩=⟨u⟩`；
  - **mean fields fixed and can be pulled out of averages**：`⟨⟨u⟩v′⟩=⟨u⟩⟨v′⟩`、`⟨⟨v⟩u′⟩=⟨v⟩⟨u′⟩`、`⟨⟨u⟩⟨v⟩⟩=⟨u⟩⟨v⟩`；
  - `⟨u′⟩=⟨v′⟩=0`。
  这样参考答案消去交叉项所需的每一步都有公开依据（idempotence 与 mean-field extraction 不再混为一谈）。
- **Base1 的 4 个派生题**（trap/TF/SC/MC）：公开 stem/statement 同样补上 “mean fields invariant under averaging **and pullable out of averages**（…）”；assumptions 统一为 4 条（含提取性质）。
- **Base2**：公开 stem 现在明确写出：
  - `f` Coriolis parameter、`f_*` reciprocal Coriolis parameter、`ρ0≠0` constant reference density、`ν` kinematic viscosity；
  - incompressible（且 flux form 所需）；
  - velocity/pressure fields sufficiently differentiable；
  - averaging **linear, idempotent, commutes with time/space derivatives, leaves mean fields fixed and lets them be pulled out**（例：`⟨⟨u⟩v′⟩=⋯`）；
  - product-average rule `⟨ab⟩=⟨a⟩⟨b⟩+⟨a′b′⟩` **for every pair of velocity components**；
  - `⟨u′⟩=⟨v′⟩=⟨w′⟩=0`；`f,f_*,ρ0≠0,ν` 常数且与平均变量无关。
  原“只给 `⟨uv⟩` 一个特殊形式”“只在 assumptions 里写 ρ0≠0/可微分”缺口已补。
- **Base2 的 4 个派生题**：公开 stem/statement 以统一前缀补齐上述 idempotence/extraction、一般 product-average rule、可微分、`ρ0≠0` 与物理符号名；assumptions 统一为 6 条。
- **不改变**任何 key/expectedAnswer/选项真值；只补齐前提、定义与推导所需的公开条件。`answers.jsonl` / `thinking.jsonl` 的两个 trap `question` 字段已同步；`section-questions/<c30>.json` mirror 已更新。
- **Block logic 4.1#2**：
  - `small_chain.conditions` 从 5 条增为 6 条；新增第 4 条：
    `流场不可压缩：∂⟨u⟩/∂x+∂⟨v⟩/∂y+∂⟨w⟩/∂z=0（等价于 ∂u/∂x+∂v/∂y+∂w/∂z=0，且平均与空间导数可交换），使 x 动量方程的对流项可写成通量散度形式。`
  - step 0 补上 mean-field extraction 的说明；step 1 以“在流场不可压缩、相关场足够光滑且平均与时间/空间导数可交换的前提下”开头并继续使用 flux form。
  - 修复后 `leanCoverageWarnings` = `[]`（见下方确定性检查）。

## 2. Gate 加固

### 2.1 新增 `src/workflow/services/lean-gate.js`

- `expectedHypotheses(ctx, usedEquations)`：从 `ctx.required_hypotheses` 取 **used verified equations** 的完整集合；`hypothesis_key` 由 equation + id/lean_representation + statement hash 稳定生成（重复的 `4.2:L` 也因 statement 不同而区分）。
- `reconcileRequiredHypothesisChecks({checks, ctx, usedEquations, publicText})`：
  - 每个 expected hypothesis 必须有 check 行；缺失 → `audit_gap: required_hypothesis_unchecked`；
  - `stated_in_public:true` 必须有 `public_evidence`，且 harness 用规范化空白后的 **public stem/statement 逐字子串** 校验；失败 → 强制 `stated_in_public:false` + `public_evidence_invalid`；
  - `applicable:false` 允许，但必须显式返回该行；不能通过省略绕过；
  - 若 `material:true` 且 applicable 且 missing → `missing_premise` material defect → fail。
- `applySemanticEvidenceRules`：
  - 输出字段：`claim, equations, supported_by_source, kernel_verified_expression, kernel_verified_derivation, semantic_review_status, note`；
  - `kernel_verified_derivation` 只有在所列公式**全部** `semantic_status=reviewed` 且 `semanticReview.status=passed` 时才允许为 true；否则强制 false 并生成 `semantic_gap`；
  - 4.3 (`blocked`) / 4.4 (`changes_requested`) / 4.2 (仅 rule-audit passed) 都不能提供 `kernel_verified_derivation=true`；`supported_by_source=true` 的推导仍标为 source-supported，状态降为 `pass_with_gaps` 而非 fail。
- Gate `combineStatus` 接入上述两套规则；结果增加 `audit_gaps`、`semantic_gaps`、`evidence_complete`、`required_hypothesis_coverage`。summary 增加 `auditGapItems`、`semanticGapItems`、`evidenceComplete`、`requiredHypothesisCoverage`。
- `supported_by_lean` 不再由模型输出；旧记录/旧 prompt 的 `supported_by_lean` 不会被沿用。

### 2.2 `config/prompts/lean-math-audit.md` 新口径

- 新增 **Strict public-contract policy (Chapter 4 pilot)**：与 block-qa-set 对齐；physical/data-range/denominator/positivity/smoothness-Taylor/closure/equal-diffusivity/mean-field-factorization 条件，只要 item 的公式/推导/key 依赖，缺 public 即 material；`1/ρ0` 不足以代替显式 `ρ0≠0`；
- 只有未使用公式的假设、或纯 Lean proof-structure caveat 可以跳过（后者仍须返回 `applicable:false + reason`）；
- 要求每个 expected hypothesis 输出 `hypothesis_key`、`applicable`、`public_evidence`；
- 推导证据按 §2.1 拆分，不得用旧 `supported_by_lean`；semantic blocked/changes_requested 时 `kernel_verified_derivation:false`，source-supported 不自动 fail，由 harness 降为 `pass_with_gaps`。

### 2.3 防复发 prompt 与确定性检查

- `config/prompts/block-logic.md`：新增 Hidden-condition guardrails（flux form → incompressibility；idempotence ≠ mean-field extraction；nonzero/Taylor 条件进 conditions + step）；generator 的 `leanCoverageWarnings` 会记录漏项。
- `config/prompts/block-qa-set.md`：新增 “State every clause — related properties are not interchangeable” 段，逐条覆盖 idempotence vs extraction、一般 product-average rule、incompressibility、ρ0≠0、命名符号、smoothness。
- `src/workflow/services/lean-knowledge.js`：新增 `leanCoverageWarnings()`（保守关键词分类；未分类的 hypothesis 不警告）；`gateContext` 的 `required_hypotheses` 带 `hypothesis_key`。
- `scripts/generate-chapter14-15-block-questions.js`：block row 写 `leanCoverageWarnings`；summary 记 `blocksWithCoverageWarnings` / `leanCoverageWarnings`。

## 3. 验证与当前状态

- 单元测试：`npm test` **119/119 pass**（新增 `tests/workflow/lean-gate.test.js` 6 项 + 原 inner-segmenter 新测试等）；`node --check` 通过；`git diff --check` clean。
- 数据确定性检查（本轮实际执行）：
  - 10/10 block 02 items 的 public 文本包含其 family 所需标记（extraction / product rule / incompressibility / ρ0≠0 / differentiability / symbol definitions）；0 missing；
  - block 4.1#2 `small_chain.conditions` 含不可压缩；`leanCoverageWarnings=[]`；
  - trap answers/thinking 的 question 镜像已同步（2 行）。
- **Gate 重跑（2027-01-01 下午，修正大小写后的新默认 key `go-2`）**：用新 prompt/gate 代码对 block 02 全部 10 items 运行 **`ch4-block02-regate-v4`**，结果 **10/10 `pass_with_gaps`、0 error、0 fail**；`gateOk=true`、`coverageComplete=false`；required-hypothesis coverage `expected=98, returned=98, missing=0, invalidEvidence=0`；`auditGapItems=0`；`semanticGapItems=10`（4.3/4.4 semantic review 仍 blocked/changes_requested，source-supported 推导只能 pass_with_gaps，不是 full Lean pass）。报告 [lean-verification-ch4-block02-regate-v4.md](lean-verification-ch4-block02-regate-v4.md)。历史：`ch4-block02-regate-v3` 使用大小写错误的首次 key（大写 `R`）→ 10/10 401，保留为历史；更早 `regate-v2` Base1 探测因旧 key 不可用为 error。因此：
  - `docs/lean-verification-ch4.md` 与 `lean-verification.jsonl` 的 `ch4-lean-gate-v1` 是**修复前**记录，不能再作为修复后“通过”的证明；
  - 预期未来重跑后，Base2 的 4.3/4.4 推导会产生 `semantic_gaps`，状态至少 `pass_with_gaps`；Base1/Base2 的 required-hypothesis 检查将按新 expected set 对账（可能新增检查行要求）；
  - 旧 caches 会因 block-logic / block-qa-set / lean-math-audit prompt hash 改变而失效，下一次生成/ gate 会重新调用 LLM。
- **无 LLM 重新生成**：本次只 patch 现有数据；下一次完整生成可能得到不同题面。旧 `block-logic` / `QA` cache 已因 prompt 变化失效（不会命中旧结果），当前修复后的数据保存在 section-questions/block-logic/answers/thinking + `docs/ch4-block02-repaired-data.json`。
- **Key 切换（同日）**：两个 key 均已注册到 OpenCode CLI auth + 本地 registry；默认 key 为 `go-2`（正确小写 `r`，fingerprint `7317a7156acb`；模型仍 `deepseek-v4.1-flash`），直接 chat 实测 200。详见 [opencode-key-switching.md](opencode-key-switching.md)。

## 4. 剩余限制

1. **public evidence 校验是“逐字存在”，不是语义证明**：它能阻止空口 `stated_in_public:true` 和引用不存在的句子，但一个足够长的相关句子仍可能被 LLM 误判为覆盖全部 clause（Base1 的旧 case 已被人工修好）。更严格的 clause-level 语义检查需要人工或第二个独立 reviewer；本轮新增的 prompt 明确禁止 partial clause 推断。
2. **expected set 以 LLM 的 `used_verified_equations` 为基础**：如果 LLM 根本没列出某条实际使用的公式，该公式的 hypotheses 不会进入 expected set；这是上一层识别问题，本轮没有用确定性公式解析替代 “used” 判定。可进一步用 cited equations + expression checks/公式字符串匹配构建第二套 used 集合并取并集。
3. **leanCoverageWarnings 是关键词启发式**：覆盖常见物理/数学条件，不是定理证明器；未分类的 hypothesis 不警告；prompt guardrails 仍重要。
4. **Base2 的 Lean semantic gaps 仍在**：4.3 证明假设 h44（已平均的式 4.4），4.4 亦非 semantic-reviewed；本轮只修正标签/状态逻辑，不重形式化 4.3。若需要 Lean semantic-verified derivation，需在 textbook-lean 补证明。
5. **未完成**：全 300 项的新 gate 重跑、全 Ch4 质量审计、重生成；工作区 LLM 额度/请求不可用。旧 gate 报告已标记为 historical，不应继续作为最终 pass 依据。

## 5. 产物

- [`docs/ch4-block02-repaired-data.json`](ch4-block02-repaired-data.json)：修复后的 block-logic + 10 条问题快照。
- 修改：`scripts/repair-ch4-block02-hypotheses.js`、`src/workflow/services/lean-gate.js`、`src/workflow/services/lean-knowledge.js`、`scripts/lean-verify-block-questions.js`、`scripts/generate-chapter14-15-block-questions.js`、`config/prompts/{block-logic,block-qa-set,lean-math-audit}.md`、`tests/workflow/{lean-gate,inner-segmenter}.test.js`、本报告、README、`docs/verification.md`。
- 运行数据（ignored）：`step 04.../section-questions.jsonl`、`block-logic.jsonl`、`section-questions/…c30.json`、`step 07-answer/.../answers.jsonl`、`step 08-thinking/.../thinking.jsonl`。

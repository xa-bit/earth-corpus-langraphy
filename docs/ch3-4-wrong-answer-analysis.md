# 第 3–4 章 Model Eval 错题分析报告

- Eval：`section-ch3-4-block-qa-eval-v1`（completed）
- 范围：Ch3–4 当前 block round objective 题（True/False · Single Choice · Multi Choice）
- 数据：`/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy/evaluations/section-ch3-4-block-qa-eval-v1`
- 题量：**294** 道 objective / 共 **588** 条 model rows；模型：`deepseek-v4.1-flash`、`qwen4`
- 报告生成：2027-01-01T19:53:52.523Z
- 前置 Lean gate：`ch3-4-lean-gate-v2`（见 §0）

## 0. 新 Lean gate 重跑概况（Ch3–4）

- 题目数：**490**（Ch3 190 + Ch4 300，包含 base/trap/TF/SC/MC 全部题型；gate 覆盖全部题，不只 objective）
- 状态：**pass_with_gaps 385** · **pass 104** · **needs_lean_formalization 1**
- gateOk=true；gateStatus=`pass_with_coverage_gaps`；coverageComplete=false
- required-hypothesis coverage：expected 3493 / missing 8 / invalidEvidence 352
- auditGapItems=141；semanticGapItems=368；failedItems=0；errorItems=0

无 gate fail 项。

## 1. 总览（Model Eval）

| 模型 | 题数 | 正确 | 错误 | 准确率 |
|---|---:|---:|---:|---:|
| deepseek-v4.1-flash | 294 | 257 | 37 | 87.4% |
| qwen4 | 294 | 244 | 50 | 83% |

## 2. 分章节准确率

| 章节 | 题数 | DS 正确 | DS 错误 | DS 准确率 | Qwen 正确 | Qwen 错误 | Qwen 准确率 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ch3 | 114 | 102 | 12 | 89.5% | 93 | 21 | 81.6% |
| Ch4 | 180 | 155 | 25 | 86.1% | 151 | 29 | 83.9% |

## 3. 按题型准确率

| 题型 | 题数 | DS 正确 | DS 错误 | DS 准确率 | Qwen 正确 | Qwen 错误 | Qwen 准确率 |
|---|---:|---:|---:|---:|---:|---:|---:|
| True/False | 98 | 84 | 14 | 85.7% | 78 | 20 | 79.6% |
| Single Choice | 98 | 91 | 7 | 92.9% | 85 | 13 | 86.7% |
| Multi Choice | 98 | 82 | 16 | 83.7% | 81 | 17 | 82.7% |

## 4. DS 与 Qwen 错题重叠

- DS 错题：**37**；Qwen 错题：**50**
- 两者都错：**20**；仅 DS 错：**17**；仅 Qwen 错：**30**
- 两者都对的题：**227**

## 4b. MC 逐项 truth 与最终答案的一致性（确定性检查）

确定性规则：`optionTruth` 中 truth=true 的字母集合必须严格等于最终 `answer`；不相等 → `reason_key_inconsistency`；模型没有给出完整 option_truth → `missing_option_truth`。

| 模型 | MC 题数 | 有完整 option_truth | reason_key_inconsistency | missing_option_truth |
|---|---:|---:|---:|---:|
| deepseek-v4.1-flash | 98 | 98 | 0 | 0 |
| qwen4 | 98 | 96 | 1 | 2 |

**一致性检查命中的条目**：

- `c23::qb1::base1::mc` — qwen4 · reason_key_inconsistency · answer=`A, C, D` · option_truth={A:true, B:true, C:true, D:true} · verdict=correct
- `c36::qb2::base1::mc` — qwen4 · missing_option_truth · answer=`A` · option_truth={（无）} · verdict=wrong
- `c37::qb6::base1::mc` — qwen4 · missing_option_truth · answer=`D` · option_truth={（无）} · verdict=wrong

## 5. 分小节准确率（Ch3–4）

| Section | 题数 | DS 正确/错误 | DS 准确率 | Qwen 正确/错误 | Qwen 准确率 |
|---|---:|---:|---:|---:|---:|
| 3.1 | 6 | 6/0 | 100% | 6/0 | 100% |
| 3.2 | 12 | 8/4 | 66.7% | 9/3 | 75% |
| 3.3 | 15 | 15/0 | 100% | 15/0 | 100% |
| 3.4 | 9 | 8/1 | 88.9% | 2/7 | 22.2% |
| 3.5 | 15 | 12/3 | 80% | 12/3 | 80% |
| 3.7 | 30 | 26/4 | 86.7% | 24/6 | 80% |
| 3.8 | 9 | 9/0 | 100% | 8/1 | 88.9% |
| 3.9 | 18 | 18/0 | 100% | 17/1 | 94.4% |
| 4.1 | 21 | 19/2 | 90.5% | 19/2 | 90.5% |
| 4.2 | 15 | 14/1 | 93.3% | 13/2 | 86.7% |
| 4.3 | 18 | 15/3 | 83.3% | 15/3 | 83.3% |
| 4.4 | 12 | 10/2 | 83.3% | 9/3 | 75% |
| 4.5 | 12 | 9/3 | 75% | 11/1 | 91.7% |
| 4.6 | 54 | 52/2 | 96.3% | 49/5 | 90.7% |
| 4.7 | 15 | 11/4 | 73.3% | 10/5 | 66.7% |
| 4.8 | 33 | 25/8 | 75.8% | 25/8 | 75.8% |

## 6. Stage 1 — DeepSeek 错题审计（blind question/key audit + DS answer audit）

- DS 非正确回答：**37**；已分析：**37**
- 归因：model **37** · question **0** · both **0** · unclassified **0**
- stale=0；auditIncomplete=0；needsManualReview=3；audit conflicts（已仲裁/待看）=3
- DS clean gate：**通过**（所有 DS 错题最终归因 model）
- 分章归因：Ch3: model 12；Ch4: model 25
- DS 错误类型（`answer_audit.model_errors` 前缀计数，可多标签）：`conceptual_error`×17、`missing_true_option`×14、`wrong_coefficient`×3、`wrong_option`×2、`wrong_claim`×2、`option_mapping_error`×1、`wrong_side_of_equation`×1、`wrong_equation_reference`×1、`wrong_equation_count`×1、`wrong_factor`×1、`wrong_value_claim`×1、`wrong_inequality_direction`×1、`extra_option`×1、`answer_mapping_error`×1、`extra_false_options`×1、`misreading`×1、`wrong_order`×1、`wrong_sign`×1、`wrong_final_answer`×1、`wrong_derivation`×1
- DS 错题按建议的故障类别（由审计 `model_errors` 确定性归类）：`option_set_incomplete_or_overcomplete`×13、`other`×11、`derivation_or_knowledge_error`×10、`option_label_or_component_mapping_error`×2、`posthoc_reason_final_contradiction`×1

## 7. Stage 2 — Qwen4 错题确认（DS independent confirmation）

- Qwen 错题：**50**；Qwen error：**0**
- 确认 LLM error：**50**；复用 DS clean audit：**20**；独立复核：**30**
- 未确认（返回 DS 循环）：**0**；allLlmErrors=**true**
- 分章确认：Ch3 21/21；Ch4 29/29；basis：ds_clean_audit 20 / independent_review 30

## 8. 错题明细（DS）

### Ch3 — DS 错题 12 道

| 题目 | 题型 | DS 答案 | 正确 key | 归因/审计 | 错误摘要 |
|---|---|---|---|---|---|
| `c23::qb1::base1::sc` | singleChoice | C | B | model/model_reasoning_answer_mismatch | option_mapping_error: reasoning correctly identifies the y-component Coriolis term as -f*u (i.e., the content of option B, 'f u'), but the parsed answer is C, whose text is '-f_* u' |
| `c23::qb1::base2::tf` | trueFalse | False | True | model/model_only | The item is valid and its key is correct; the DS answer is independently incorrect. |
| `c23::qb1::base2::sc` | singleChoice | D | C | model/model_only | wrong_side_of_equation: selected the Coriolis term -f_*u, which is on the left-hand side of the z equation, not the right-hand side; missing_true_option: C (the effective gravitational force -ρg is the unique right-hand-side term in the vertical equation) |
| `c23::qb2::base1::tf` | trueFalse | False | True | model/model_only | conceptual_error: claims the centrifugal component is horizontal and that effective gravity is not purely vertical; the source explicitly defines effective gravity as ρg directed vertically downward, so it appears only in the vertical momentum equation. |
| `c25::qb2::base1::sc` | singleChoice | A | B | model/model_only | The item is valid and its key is correct; the DS answer is independently incorrect. |
| `c26::qb2::base1::sc` | singleChoice | C | B | model/model_only | wrong_option: selected C (seawater equation of state 3.6) instead of B (humidity equation 3.17); conceptual_error: claimed the humidity equation applies to other fluids, contradicting the source which lists humidity equation (3.17) as the air closure equation… |
| `c26::qb2::base2::sc` | singleChoice | C | B | model/model_only | wrong_option: selected C (equation of state 3.7, the air-case relation) instead of B (salt equation 3.16), which the source explicitly names as governing the seventh seawater variable S; conceptual_error: claimed seawater has only six independent equations cl… |
| `c26::qb2::base3::sc` | singleChoice | A | B | model/model_only | wrong_equation_count: selected A, claiming seawater has only 6 equations, whereas the source lists continuity, three momentum, energy, equation of state, and salt equation = 7 |
| `c27::qb3::base1::sc` | singleChoice | C | B | model/model_only | wrong_factor: selected ρ0ν∇²u, ρ0ν∇²v (= μ∇²u, μ∇²v) instead of ν∇²u, ν∇²v after division by ρ0 |
| `c27::qb3::base1::mc` | multiChoice | A, B, C, D | A, B, C | model/model_only | The item is valid and its key is correct; the DS answer is independently incorrect. |
| `c27::qb5::base2::mc` | multiChoice | A, B | A, B, C | model/model_only | missing_true_option: C; wrong_value_claim: model asserts typical eddy diffusivity is 10^-5 to 10^-4 m^2/s, contradicting the source's explicit 10^-2 m^2/s |
| `c27::qb6::base2::mc` | multiChoice | A, B | A, B, D | model/model_only | missing_true_option: D — the source explicitly says total pressure enters only through the equation of state, so D is literally true; the model rejected it by asserting total pressure enters momentum via its gradient, contradicting the stated perturbation-pre… |

### Ch4 — DS 错题 25 道

| 题目 | 题型 | DS 答案 | 正确 key | 归因/审计 | 错误摘要 |
|---|---|---|---|---|---|
| `c30::qb3::base2::tf` | trueFalse | False | True | model/model_only | conceptual_error: the source explicitly states that the Reynolds stresses add to the viscous stresses and, because their form differs from Newtonian viscous stress, the averaged turbulent flow behaves as a non-Newtonian fluid; the model instead invokes an eff… |
| `c30::qb4::base2::tf` | trueFalse | False | True | model/model_only | conceptual_error: the model claims the Reynolds-stress terms are not grouped with the viscous fluxes, but equation (4.6) explicitly writes them inside the same divergence terms as ν∂⟨w⟩/∂x_i, e.g. ∂/∂x(ν∂⟨w⟩/∂x − ⟨u'w'⟩). |
| `c31::qb4::tf` | trueFalse | False | True | model/model_only | The item is valid and its key is correct; the DS answer is independently incorrect. |
| `c32::qb2::mc` | multiChoice | A, B, C, D | A, B, C | model/model_only | wrong_inequality_direction: model asserts admissible cases require W ≳ (H/L)U, but the accepted cases W/H ≪ U/L and W/H ~ U/L yield the upper bound W ≲ (H/L)U; extra_option: D selected though it states the reversed bound; conceptual_error: model's reason clai… |
| `c32::qb3::base2::mc` | multiChoice | A, C | A, B, C | model/model_only | missing_true_option: B — option B correctly states ΩU is much smaller than P/(ρ0H) with ratio H/L≪1 |
| `c32::qb4::base2::tf` | trueFalse | False | True | model/model_reasoning_answer_mismatch | answer_mapping_error: the model's reasoning explicitly concludes the statement is true, but the parsed final answer is false |
| `c33::qb2::base1::mc` | multiChoice | A, C, D | A, C | model/model_only | wrong_coefficient: option D claims vertical diffusion ∂z(𝒜∂z u), but (4.22a) uses ν_E for the vertical eddy viscosity; 𝒜 is the horizontal coefficient. The model's reason ('∂z(A∂z u)') repeats this error and it selected D. |
| `c33::qb2::base2::mc` | multiChoice | A, B, D | A, C | model/model_only | wrong_coefficient: B claims ∂z(κ_E ∂z v), but (4.22b) has ∂z(ν_E ∂z v); wrong_coefficient: D claims ∂z(𝒜 ∂z ρ), but (4.22c) has ∂z(κ_E ∂z ρ); missing_true_option: C (the flux-form advective terms are explicitly present in (4.22c)); extra_false_options: B and… |
| `c34::qb1::mc` | multiChoice | A, B, D | A, B | model/model_only | The item is valid and its key is correct; the DS answer is independently incorrect. |
| `c34::qb2::base1::mc` | multiChoice | D | A, B, D | model/model_only | missing_true_option: A; missing_true_option: B; wrong_claim: rejected A by treating WL/(UH) as requiring W~UH/L, contrary to the source's stated scaling result; wrong_claim: rejected B by treating P/(rho0 Omega L U) as requiring P~rho0 Omega L U, contrary to … |
| `c34::qb2::base2::tf` | trueFalse | False | True | model/model_reasoning_answer_mismatch | conceptual_error: the model claims the product (Ro/Ek)(L/H)^2 is 'not obviously extremely large', but with Ro ~ O(1) or less, Ek << 1 and H/L << 1, the factor 1/Ek is large and (L/H)^2 is large, so their product is indeed extremely large; the source explicitl… |
| `c35::qb2::base2::mc` | multiChoice | B, D | A, B, D | model/model_only | missing_true_option: A; conceptual_error: rejected A by claiming conditions are guided by mathematical well-posedness rather than purely physical arguments, contradicting the source's explicit statement |
| `c35::qb6::base2::mc` | multiChoice | A, C | A, B, C | model/model_only | The item is valid and its key is correct; the DS answer is independently incorrect. |
| `c36::qb2::base2::tf` | trueFalse | False | True | model/model_only | conceptual_error: the statement's comparison is exactly the source's conclusion — the two-point one-sided difference at a node on the boundary is only first-order, whereas the straddling-node centered difference (with the midpoint average reconstructing T(x_b… |
| `c36::qb2::base2::mc` | multiChoice | A, B | A, B, C | model/model_only | missing_true_option: C; conceptual_error: rejected C by claiming half-step placement does not inherently improve accuracy, contradicting the source's explicit statement that it gives greater accuracy than node-on-boundary placement |
| `c36::qb3::base1::tf` | trueFalse | False | True | model/model_only | conceptual_error: the model asserts that a lower-order boundary treatment can dominate global error unless it is at least as high order as the interior scheme, contradicting the source's statement that a lower-order boundary approximation may sometimes be tol… |
| `c36::qb3::base1::mc` | multiChoice | A, C | A, B, C | model/model_only | missing_true_option: B |
| `c37::qb2::base1::tf` | trueFalse | False | True | model/model_only | conceptual_error: the source explicitly states that a well-constructed model should ensure discretization error < modeling error, and that if discretization error were larger than modeling error one could not tell whether the mathematical model adequately app… |
| `c37::qb2::base2::mc` | multiChoice | B, D | A, B, D | model/model_only | missing_true_option: A — the model rejected A as an overstatement, but the source literally says consistency, convergence, and stability only provide information on discretization error behavior as Δt tends to zero. |
| `c37::qb3::base1::tf` | trueFalse | False | True | model/model_only | conceptual_error: claims the explicit inertial-oscillation scheme has O(Δt²) leading error, contradicting the source's error equations whose source terms are O(Δt) and the stated first-order truncation error ε_u = O(Δt) ~ (fΔt/2)‖ũ‖; wrong_order: asserts cons… |
| `c37::qb3::base2::tf` | trueFalse | False | True | model/model_only | conceptual_error: claims the error equations are used beyond reading off source-term order, contrary to the source's explicit statement that they are not solved to calculate the error; conceptual_error: claims the order-equivalence theorem is not restricted t… |
| `c37::qb5::base1::tf` | trueFalse | False | True | model/model_only | wrong_sign: with ε_u = aΔt, ũ_{2Δt} − ũ_{Δt} = a(2Δt) − aΔt = aΔt = ε_u(Δt), so the difference equals the error exactly (no sign issue); the model's claim that it matches only up to sign/definition conventions is a derivation error; conceptual_error: the mode… |
| `c37::qb5::base1::mc` | multiChoice | A, C | A, B, C | model/model_only | missing_true_option: B — the model rejected B on a spurious sign/scaling concern, but for m=1 the denominator is 1 and the estimate is exactly ũ_2Δt−ũ_Δt, as the source states. |
| `c37::qb5::base2::tf` | trueFalse | False | True | model/model_only | wrong_final_answer: the model's own derivation correctly yields the ratio 2^m and concludes the statement is true, but the parsed final answer is false; the statement is indeed true, so the final boolean is wrong despite consistent reasoning. |
| `c37::qb6::base1::mc` | multiChoice | C | A, B, C | model/model_only | missing_true_option: A; missing_true_option: B; wrong_derivation: claimed the difference ratio is not simply 2^m because of step-count factors, but the stated assumption ε(s)=a s^m at every step gives exactly 2^m |

## 9. 错题明细（Qwen4）

### Ch3 — Qwen4 错题 21 道

| 题目 | 题型 | Qwen 答案 | 正确 key | 确认/依据 | 原因摘要 |
|---|---|---|---|---|---|
| `c23::qb1::base1::sc` | singleChoice | A | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c23::qb1::base2::mc` | multiChoice | B, C | A, B, C | LLM error/independent_review (llm_wrong_answer) | The source explicitly states that the pressure force is equal and opposite to the pressure gradient, so A is correct; B and C are also correct, while D is false because the gravitational term appears only in the z-equation. Qwen's parsed answer omits the true… |
| `c23::qb2::base1::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c25::qb1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that internal energy is proportional to absolute temperature, e = C_v T, with C_v the heat capacity at constant volume, and the item's stated assumptions include treating the parcel as a fluid with this relation and constant… |
| `c25::qb1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | Fourier's law gives the conductive heat flux per unit area as -k_T∇T, so the heat-gain rate per unit mass is Q = -(1/ρ)∇·(-k_T∇T) = (k_T/ρ)∇²T for constant k_T, matching option B. The key is correct and the item is unambiguous. Qwen's parsed answer A is wrong… |
| `c25::qb2::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The statement is true: with 𝔳=1/ρ, d𝔳/dt=−(1/ρ²)dρ/dt, so W=p d𝔳/dt=−(p/ρ²)dρ/dt and Q−W=(k_T/ρ)∇²T+(p/ρ²)dρ/dt, exactly as stated. Qwen's own reasoning derives this matching equation but then outputs false, so the parsed answer is wrong despite correct in… |
| `c25::qb2::base1::sc` | singleChoice | A | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c25::qb2::base1::mc` | multiChoice | A, D | A, C | LLM error/independent_review (llm_wrong_answer) | Solving from the stem: W = p d𝔳/dt = −(p/ρ²)dρ/dt, so B is false; substituting into C_v dT/dt = Q − W gives C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²)dρ/dt, so C is true; and p d𝔳/dt has dimensions (Pa)(m³/kg)/s = m²/s³ = J/(kg·s), not K/s, so D is false. The key {A, … |
| `c25::qb2::base2::sc` | singleChoice | D | B | LLM error/independent_review (llm_wrong_answer) | Taking the material derivative of θ = T(ρ₀/ρ)^{R/C_v} and using the given temperature equation yields ρC_v dθ/dt = k_T(θ/T)∇²T, exactly option B; the pressure/divergence term cancels identically, as the source block's Eq. (3.14) shows. The key B is correct an… |
| `c25::qb2::base2::mc` | multiChoice | B, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | Solving from the block: substituting θ = T(ρ₀/ρ)^{R/C_v} and using the given temperature equation yields ρC_v dθ/dt = k_T(θ/T)∇²T, so A is true; with k_T negligible this gives dθ/dt = 0 (B true), while T still obeys ρC_v dT/dt + p∇·u = 0 and is not conserved … |
| `c26::qb2::base1::sc` | singleChoice | C | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c26::qb2::base2::sc` | singleChoice | C | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c26::qb2::base3::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that the governing set is complete, with seven variables and seven equations for air (u,v,w,p,rho,T,q) and for seawater (u,v,w,p,rho,T,S). The statement is therefore literally true, and the key (true) is correct. Qwen's pars… |
| `c27::qb3::base1::sc` | singleChoice | C | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c27::qb3::base1::mc` | multiChoice | A, B, C, D | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c27::qb4::base1::sc` | singleChoice | C | B | LLM error/independent_review (llm_wrong_answer) | Starting from the vertical momentum equation with ρ=ρ0+ρ' and p=p0+p', substituting dp0/dz=-ρ0g cancels the reference hydrostatic term and leaves -ρ'g/ρ0 after division by ρ0, i.e. option B. The key is correct and the item is unambiguous. Qwen's option C has … |
| `c27::qb5::base2::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The statement is true: with κ_S = κ_T = κ, the salt and temperature equations share the same advection–diffusion operator, so the equation of state combines them into dρ'/dt = κ∇²ρ' for ρ' = ρ − ρ0, which is distinct from mass conservation (∇·u = 0 under Bous… |
| `c27::qb5::base2::mc` | multiChoice | A, B | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c27::qb6::base2::mc` | multiChoice | A, B | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c28::qb2::base2::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that the temperature flux q is composed of the advective flux (uT,vT,wT) and the diffusive flux -κ_T(∂T/∂x,∂T/∂y,∂T/∂z), so the statement is true and the key is correct. Qwen's concern about 'conservative temperature' versus… |
| `c29::qb4::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | Adding the cell i−1 equation (which contains −Δt_n q̂_{i−1/2}) and the cell i equation (which contains +Δt_n q̂_{i−1/2}) with the same flux value and same Δt_n cancels the shared interface flux exactly, leaving only the outer-interface fluxes; the statement i… |

### Ch4 — Qwen4 错题 29 道

| 题目 | 题型 | Qwen 答案 | 正确 key | 确认/依据 | 原因摘要 |
|---|---|---|---|---|---|
| `c30::qb3::base1::sc` | singleChoice | C | B | LLM error/independent_review (llm_wrong_answer) | Reynolds averaging of the x-momentum equation gives ν∂_z²⟨u⟩ − ∂_z⟨u'w'⟩; with constant ν this equals ∂_z(ν∂_z⟨u⟩ − ⟨u'w'⟩), i.e. option B, matching the source block's combined divergence form. Option C omits the outer z-derivative on the Reynolds-stress term… |
| `c30::qb4::base2::mc` | multiChoice | B, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | Equation (4.6) as printed places -f_*<u> and -(1/rho_0)∂<p>/∂z on the left and -g<rho> on the right, so A is true; B and D reproduce the printed Reynolds-stress and combined viscous/Reynolds flux terms exactly, so the key {A,B,D} is correct. Qwen rejected A b… |
| `c31::qb4::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c31::qb4::mc` | multiChoice | A, C, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | Recomputing: A is true (ΔxΔy appear explicitly); B is true because ΔxΔy ~ L² and the square-root of squared velocity gradients ~ T⁻¹, giving L²/T, the dimensions of kinematic viscosity; C is false because the expression uses individual Cartesian gradient comp… |
| `c32::qb2::mc` | multiChoice | B, C, D | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c32::qb3::base2::mc` | multiChoice | A, C, D | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c32::qb4::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The statement is true: with W ≲ (H/L)U and H ≪ L, W ≪ U, so ΩW ≪ ΩU (Ω>0), and the source's (4.18) gives A W/L² and ν_E W/H² ≲ ΩW. The statement's wording 'negligible compared with the vertical Coriolis scale' is consistent with the source, which drops these … |
| `c33::qb1::base2::mc` | multiChoice | A, B | A, B, C | LLM error/independent_review (llm_wrong_answer) | Equation (4.21e) explicitly shows the material derivative on the left and diffusion terms with A horizontally and κ_E vertically, so A, B, and C are all true; the text states five equations for five unknowns u, v, w, p, ρ, so D is false. The key {A, B, C} is … |
| `c33::qb2::base1::mc` | multiChoice | C, D | A, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c33::qb2::base2::mc` | multiChoice | A, B, D | A, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c34::qb2::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source explicitly defines Ek = ν_E/(ΩH²) with eddy viscosity ν_E and states that with ν_E = 10⁻² m²/s, Ω = 7.3×10⁻⁵ s⁻¹, H = 100 m, Ek ≈ 1.4×10⁻², which is small; the statement is therefore true. Qwen's claim that the standard Ekman number uses molecular … |
| `c35::qb2::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that the GFD system's classification cannot be established once and for all, that the equation type can change with the solution, and that advection and wave propagation may enter or leave through the same boundary segment a… |
| `c35::qb4::base1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | The bottom z-b(x,y)=0 has normal proportional to (-b_x,-b_y,1); zero normal velocity gives -u b_x - v b_y + w = 0, hence w = u b_x + v b_y, i.e. option B, matching the key. Qwen's parsed answer A has the wrong sign on both terms, and its own reasoning text ev… |
| `c35::qb6::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | With z positive upward and hydrostatic balance dp/dz = -rho0 g, integrating from z = eta down to z = 0 gives p_sea(0) = p_sea(eta) + rho0 g eta; with p_sea(eta) = p_atm,sea level this is exactly the stated relation, so the statement is true. The key (true) is… |
| `c35::qb7::base3::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The statement is true: the source says the exterior state is unknown in practice, lists wave-exit-only, inflow-only specification, and periodic tidal sea-surface forcing as realizable approximations, and describes nesting a limited-area model inside a lower-r… |
| `c35::qb8::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source explicitly states that a mixed Cauchy/Robin condition prescribes a total advective-plus-diffusive flux, e.g. uT - kappa_T dT/dx, and that for an insulating boundary this flux is simply zero. The statement matches this exactly, so the key 'True' is … |
| `c36::qb1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | The centered difference gives (T̃₂ − T̃₁)/Δx ≈ ∂T/∂x, and −κ_T ∂T/∂x = q_b implies T̃₂ − T̃₁ ≈ −Δx q_b/κ_T, hence T̃₁ = T̃₂ + Δx q_b/κ_T, which is option B. The key is correct and the item is unambiguous. Qwen's parsed answer A has the wrong sign, so the erro… |
| `c36::qb2::base1::mc` | multiChoice | A | A, B, C | LLM error/independent_review (llm_wrong_answer) | Solving B for T1 gives (2κT+ubΔx)T1 = 2qbΔx + (2κT−ubΔx)T2, so C is correct; A and B are direct Taylor/substitution statements, and D is false (it gives T1=T2). The key A,B,C is therefore correct. Qwen's parsed answer is only A, missing the true option C beca… |
| `c36::qb2::base2::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c36::qb3::base1::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c36::qb3::base2::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block states verbatim that the fourth-order centered operator (4.45) can be applied up to i = m-2, that at i = m-1 a virtual point T~_{m+1} outside the domain is required, and that this value is obtained by requiring a skewed fourth-order discretiz… |
| `c37::qb1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source explicitly defines iteration error as the difference between the exact solution of the discrete equations and the numerical solution actually obtained, and gives interruption of a Jacobi iteration before full convergence as the example. The stateme… |
| `c37::qb1::mc` | multiChoice | B, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | The source explicitly defines modeling error as the difference between the evolution of the real system and the exact solution of its mathematical representation, so A is correct; B and D are also correct, and C is false because the described difference is it… |
| `c37::qb3::base1::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb3::base2::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb5::base1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | With ε(Δt)=aΔt^m and ε(2Δt)=2^m aΔt^m, the difference ũ_2Δt−ũ_Δt=(2^m−1)aΔt^m, so the leading error is removed by ũ_Δt − (ũ_2Δt−ũ_Δt)/(2^m−1), which is option B; this equals (2^m ũ_Δt − ũ_2Δt)/(2^m−1). Qwen's own reasoning derives the correct combination but … |
| `c37::qb5::base1::mc` | multiChoice | A, B | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb5::base2::sc` | singleChoice | B | A | LLM error/independent_review (llm_wrong_answer) | With ε = aΔt^m, the successive differences are aΔt^m(2^m−1) and aΔt^m(4^m−2^m) = 2^m·aΔt^m(2^m−1), so the ratio (ũ_4Δt−ũ_2Δt)/(ũ_2Δt−ũ_Δt) equals 2^m and m = log(ratio)/log 2, i.e. option A. Option B inverts the ratio and yields −m, so Qwen's parsed answe… |
| `c37::qb6::base1::mc` | multiChoice | D | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |

## 10. 说明

- DS 错题的 `fault` 由 `ds-error-analysis` 的 blind question/key audit、独立 answer audit、arbitration 决定；`model` 表示题面与 key 经审计成立、错在模型。
- Qwen 错题由 DeepSeek 独立复核；`reusedFromDsCleanAudit` 表示该题已在 DS clean audit 中被判 item valid + key correct。
- 该报告是 Ch3–4 的独立分析，不修改题目/key；若 gate fail 项在 §0 列出，应在后续修复轮处理并复评。

## 11. 2027-01-01 notation 规范化、变量说明栏与最终回归

针对“f_* 表达异常、题目符号无解释”的复核，本轮对 **Ch3–4 全部 490 条生成结果**（98 QA + 98 counterexample + 98 TF + 98 SC + 98 MC）做了统一优化：

1. **f_* 渲染修正**：所有 `f_*` 统一为数学模式 `$f_{*}$`（数学内为 `f_{*}`），共改动 27 题；`c23::qb1::base1` 的 TF/SC/MC 及 `c23::qb1::base2::sc` 的选项重写为规范 LaTeX：例如 SC 选项 A–D 为 `$f_{*}\,w-f\,v$`、`$f\,u$`、`$-f_{*}u$`、`$f\,v-f_{*}\,w$`。当前数据中 raw `f_*` 计数为 0。
2. **变量说明栏（Notation）**：全部 490 题新增 `notation` 字段（Markdown 面板），并附结构化 `notationSymbols` / `notationAssumptions` 与 `assessmentMeta.notation`；490/490 有 notation，438 题有自动匹配的符号定义（平均 5.34 条，最多 14 条），52 道纯概念题以本题 assumptions 作为说明。所有 490 题的原有 `assumptions` 均进入公开说明栏。
3. **UI/API/评测集成**：
   - 评测结果行同步 `notation`；`getEvaluationDashboard` 返回 `notation` 与 KaTeX 渲染后的 `notationHtml`；
   - 前端 wrong card、inspector、matrix 题目下均显示 “Notation / 符号说明” 面板（`src/web/public/app.js`、`styles.css`）；
   - 评测 prompt（`evaluate-block-round.js`）后续会携带 `Notation / 符号说明`；
   - 本地 dashboard 服务已重启加载新代码（`http://127.0.0.1:3000`）。
4. **回归**：f_* 改动涉及的 14 道 objective 题 + 2 道 gate 补前提题重评（`section-ch3-4-notation-eval-v1`、`section-ch3-4-notation-gate-fix-eval-v1`），并回写所有 eval；DS clean/Qwen review 重跑。
   - Ch3–4：DS **257/294 = 87.4%**（37 wrong），Qwen **244/294 = 83.0%**（50 wrong）；DS 错题按题型 TF 14 / SC 7 / MC 16（各 98 题：14.3% / 7.1% / 16.3%）。
   - 全量 current 1341：DS **1105/1341 = 82.4%**（236 wrong），Qwen **959/1341 = 71.5%**（382 wrong）。
   - DS clean：Ch3–4 37/37 model、全量 236/236 model；Qwen：50/50、382/382 confirmed，`allLlmErrors=true`。
   - MC 逐项 truth 一致性不变：DS 98/98 完整且一致；Qwen 96/98 完整，1 条 `reason_key_inconsistency`（c23 base1 mc）、2 条 `missing_option_truth`。
5. **Gate v2**：notation 不参与 gate 数学文本；f_* 文本规范化后重跑（27 项），并补上 c30 qb4 base2 tf、c32 qb4 base2 tf 的公开前提。最终 **104 pass / 385 pass_with_gaps / 1 needs_lean_formalization / 0 fail / 0 error**，`gateOk=true`；expected 3493 / missing 8 / invalid 352；auditGap 141、semanticGap 368。
6. **报告**：DS-only 报告现为 **37 题**（含原题、Notation、Assumptions、选项、DS 选择、正确 key、post-hoc reason、审计归因）；本报告 §4b 保留 MC 一致性表；§11 记录本轮修改。
7. **范围说明**：本轮仅对因 f_* 文本/前提变更的 16 道 objective 重跑模型；其余 objective 的既有结果照旧（notation 为附加阅读栏，未改变题意与 key）。Ch1–2/13–16 不在本轮 notation 适用范围。

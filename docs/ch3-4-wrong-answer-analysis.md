# 第 3–4 章 Model Eval 错题分析报告

- Eval：`section-ch3-4-block-qa-eval-v1`（completed）
- 范围：Ch3–4 当前 block round objective 题（True/False · Single Choice · Multi Choice）
- 数据：`/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy/evaluations/section-ch3-4-block-qa-eval-v1`
- 题量：**294** 道 objective / 共 **588** 条 model rows；模型：`deepseek-v4.1-flash`、`qwen4`
- 报告生成：2027-01-01T19:08:12.665Z
- 前置 Lean gate：`ch3-4-lean-gate-v2`（见 §0）

## 0. 新 Lean gate 重跑概况（Ch3–4）

- 题目数：**490**（Ch3 190 + Ch4 300，包含 base/trap/TF/SC/MC 全部题型；gate 覆盖全部题，不只 objective）
- 状态：**pass_with_gaps 387** · **pass 102** · **needs_lean_formalization 1**
- gateOk=true；gateStatus=`pass_with_coverage_gaps`；coverageComplete=false
- required-hypothesis coverage：expected 3502 / missing 8 / invalidEvidence 358
- auditGapItems=144；semanticGapItems=370；failedItems=0；errorItems=0

无 gate fail 项。

## 1. 总览（Model Eval）

| 模型 | 题数 | 正确 | 错误 | 准确率 |
|---|---:|---:|---:|---:|
| deepseek-v4.1-flash | 294 | 258 | 36 | 87.8% |
| qwen4 | 294 | 244 | 50 | 83% |

## 2. 分章节准确率

| 章节 | 题数 | DS 正确 | DS 错误 | DS 准确率 | Qwen 正确 | Qwen 错误 | Qwen 准确率 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ch3 | 114 | 103 | 11 | 90.4% | 93 | 21 | 81.6% |
| Ch4 | 180 | 155 | 25 | 86.1% | 151 | 29 | 83.9% |

## 3. 按题型准确率

| 题型 | 题数 | DS 正确 | DS 错误 | DS 准确率 | Qwen 正确 | Qwen 错误 | Qwen 准确率 |
|---|---:|---:|---:|---:|---:|---:|---:|
| True/False | 98 | 85 | 13 | 86.7% | 77 | 21 | 78.6% |
| Single Choice | 98 | 92 | 6 | 93.9% | 86 | 12 | 87.8% |
| Multi Choice | 98 | 81 | 17 | 82.7% | 81 | 17 | 82.7% |

## 4. DS 与 Qwen 错题重叠

- DS 错题：**36**；Qwen 错题：**50**
- 两者都错：**20**；仅 DS 错：**16**；仅 Qwen 错：**30**
- 两者都对的题：**228**

## 4b. MC 逐项 truth 与最终答案的一致性（确定性检查）

确定性规则：`optionTruth` 中 truth=true 的字母集合必须严格等于最终 `answer`；不相等 → `reason_key_inconsistency`；模型没有给出完整 option_truth → `missing_option_truth`。

| 模型 | MC 题数 | 有完整 option_truth | reason_key_inconsistency | missing_option_truth |
|---|---:|---:|---:|---:|
| deepseek-v4.1-flash | 98 | 98 | 0 | 0 |
| qwen4 | 98 | 96 | 1 | 2 |

**一致性检查命中的条目**：

- `c23::qb1::base1::mc` — qwen4 · reason_key_inconsistency · answer=`A, C, D` · option_truth={A:true, B:false, C:true, D:false} · verdict=correct
- `c36::qb2::base1::mc` — qwen4 · missing_option_truth · answer=`A` · option_truth={（无）} · verdict=wrong
- `c37::qb6::base1::mc` — qwen4 · missing_option_truth · answer=`D` · option_truth={（无）} · verdict=wrong

## 5. 分小节准确率（Ch3–4）

| Section | 题数 | DS 正确/错误 | DS 准确率 | Qwen 正确/错误 | Qwen 准确率 |
|---|---:|---:|---:|---:|---:|
| 3.1 | 6 | 6/0 | 100% | 6/0 | 100% |
| 3.2 | 12 | 9/3 | 75% | 9/3 | 75% |
| 3.3 | 15 | 15/0 | 100% | 15/0 | 100% |
| 3.4 | 9 | 8/1 | 88.9% | 2/7 | 22.2% |
| 3.5 | 15 | 12/3 | 80% | 12/3 | 80% |
| 3.7 | 30 | 26/4 | 86.7% | 24/6 | 80% |
| 3.8 | 9 | 9/0 | 100% | 8/1 | 88.9% |
| 3.9 | 18 | 18/0 | 100% | 17/1 | 94.4% |
| 4.1 | 21 | 18/3 | 85.7% | 19/2 | 90.5% |
| 4.2 | 15 | 14/1 | 93.3% | 13/2 | 86.7% |
| 4.3 | 18 | 16/2 | 88.9% | 15/3 | 83.3% |
| 4.4 | 12 | 10/2 | 83.3% | 9/3 | 75% |
| 4.5 | 12 | 9/3 | 75% | 11/1 | 91.7% |
| 4.6 | 54 | 52/2 | 96.3% | 49/5 | 90.7% |
| 4.7 | 15 | 11/4 | 73.3% | 10/5 | 66.7% |
| 4.8 | 33 | 25/8 | 75.8% | 25/8 | 75.8% |

## 6. Stage 1 — DeepSeek 错题审计（blind question/key audit + DS answer audit）

- DS 非正确回答：**36**；已分析：**36**
- 归因：model **36** · question **0** · both **0** · unclassified **0**
- stale=0；auditIncomplete=0；needsManualReview=0；audit conflicts（已仲裁/待看）=0
- DS clean gate：**通过**（所有 DS 错题最终归因 model）
- 分章归因：Ch3: model 11；Ch4: model 25
- DS 错误类型（`answer_audit.model_errors` 前缀计数，可多标签）：`conceptual_error`×18、`missing_true_option`×13、`wrong_derivation`×6、`wrong_coefficient`×3、`wrong_formula`×2、`wrong_sign`×2、`wrong_option`×2、`wrong_component`×1、`selected_false_option`×1、`wrong_equation_count`×1、`wrong_factor`×1、`wrong_value`×1、`wrong_inequality_direction`×1、`false_rejection`×1、`wrong_claim_for_D`×1、`misreading`×1、`wrong_final_answer`×1
- DS 错题按建议的故障类别（由审计 `model_errors` 确定性归类）：`derivation_or_knowledge_error`×13、`option_set_incomplete_or_overcomplete`×11、`other`×8、`option_label_or_component_mapping_error`×3、`posthoc_reason_final_contradiction`×1

## 7. Stage 2 — Qwen4 错题确认（DS independent confirmation）

- Qwen 错题：**50**；Qwen error：**0**
- 确认 LLM error：**50**；复用 DS clean audit：**20**；独立复核：**30**
- 未确认（返回 DS 循环）：**0**；allLlmErrors=**true**
- 分章确认：Ch3 21/21；Ch4 29/29；basis：independent_review 30 / ds_clean_audit 20

## 8. 错题明细（DS）

### Ch3 — DS 错题 11 道

| 题目 | 题型 | DS 答案 | 正确 key | 归因/审计 | 错误摘要 |
|---|---|---|---|---|---|
| `c23::qb1::base1::sc` | singleChoice | C | B | model/model_only | wrong_component: the model assigns the vertical-rotation term −f_* u (which belongs to the z-equation 3.4) to the y-equation; wrong_formula: the y-equation (3.3) contains f u, not −f_* u; the model also mislabels f_* as the vertical-rotation parameter; select… |
| `c23::qb1::base2::tf` | trueFalse | False | True | model/model_only | conceptual_error: misreads 'equal and opposite to the pressure gradient' as requiring a separate force; the source explicitly states the pressure force is equal and opposite to the pressure gradient, i.e. the force is -∇p, which is exactly what the statement … |
| `c23::qb2::base1::tf` | trueFalse | False | True | model/model_only | conceptual_error: claims the centrifugal component is horizontal/radially outward, whereas the centrifugal force is directed away from the rotation axis and, on the rotating Earth, is predominantly vertical (equatorially outward, poleward/upward at mid-latitu… |
| `c25::qb2::base1::sc` | singleChoice | A | B | model/model_only | wrong_sign: model wrote W = −(p/ρ²)dρ/dt and then claimed subtracting W yields a plus term, but −W = +(p/ρ²)dρ/dt, so the resulting equation has + (p/ρ²)dρ/dt, i.e. option B, not A; wrong_derivation: model's own algebra contradicts its stated conclusion; it s… |
| `c26::qb2::base1::sc` | singleChoice | C | B | model/model_only | wrong_option: selected C (equation of state 3.7) instead of B (humidity equation 3.17); conceptual_error: misidentified the equation closing the seventh variable q; the equation of state closes the p–ρ–T relation, while q is governed by the humidity equation |
| `c26::qb2::base2::sc` | singleChoice | C | B | model/model_only | wrong_option: selected C (equation of state 3.7, the air relation) instead of B (salt equation 3.16); conceptual_error: misidentified the equation closing the seventh variable S; the salt equation governs S, while the equation of state is a constitutive relat… |
| `c26::qb2::base3::sc` | singleChoice | A | B | model/model_only | wrong_equation_count: seawater has 7 equations (continuity, 3 momentum, energy, state, salt), not 6; selected A instead of B |
| `c27::qb3::base1::sc` | singleChoice | C | B | model/model_only | wrong_factor: selected ρ0ν∇²u, ρ0ν∇²v (= μ∇²u, μ∇²v) instead of the post-division ν∇²u, ν∇²v |
| `c27::qb3::base1::mc` | multiChoice | A, B, C, D | A, B, C | model/model_only | The item is valid and its key is correct; the DS answer is independently incorrect. |
| `c27::qb5::base2::mc` | multiChoice | A, B | A, B, C | model/model_only | missing_true_option: C; wrong_value: model rejected the source-stated eddy diffusivity 10^-2 m^2/s as implausibly large, substituting an unsupported 10^-5 to 10^-4 m^2/s |
| `c27::qb6::base2::mc` | multiChoice | A, B | A, B, D | model/model_only | missing_true_option: D — the source explicitly says total pressure enters only through the equation of state, so D is literally true; the model instead claimed total pressure enters momentum via its gradient. |

### Ch4 — DS 错题 25 道

| 题目 | 题型 | DS 答案 | 正确 key | 归因/审计 | 错误摘要 |
|---|---|---|---|---|---|
| `c30::qb2::base2::mc` | multiChoice | A, B | A, B, C | model/model_only | missing_true_option: C; conceptual_error: rejected C on the ground that the averaged equation differs by replacing instantaneous fields with means, but the source's statement 'same form apart from the three additional fluctuation-correlation terms' is literal… |
| `c30::qb3::base2::tf` | trueFalse | False | True | model/model_only | conceptual_error: the source explicitly states that the Reynolds stresses add to the viscous stresses and, because their form differs from the Newtonian viscous stress, the averaged turbulent flow behaves as a non-Newtonian fluid; the model instead invokes an… |
| `c30::qb4::base2::tf` | trueFalse | False | True | model/model_only | wrong_formula: the source equation (4.6) has the buoyancy term as -g⟨ρ⟩, not -g⟨ρ⟩/ρ0; the model incorrectly required a ρ0 normalization.; wrong_derivation: the model treated the absence of ρ0 normalization as making the statement false, although the statemen… |
| `c31::qb4::tf` | trueFalse | False | True | model/model_only | The item is valid and its key is correct; the DS answer is independently incorrect. |
| `c32::qb2::mc` | multiChoice | A, B, C, D | A, B, C | model/model_only | wrong_inequality_direction: option D asserts W ≳ (H/L)U, but the admissible orderings yield W ≲ (H/L)U; the model reversed the bound and selected D as true. |
| `c32::qb3::base2::mc` | multiChoice | A, C | A, B, C | model/model_only | missing_true_option: B — option B correctly states ΩU is much smaller than P/(ρ0H) with ratio H/L≪1 |
| `c33::qb2::base1::mc` | multiChoice | A, C, D | A, C | model/model_only | wrong_coefficient: selected D, claiming vertical diffusion is ∂z(𝒜∂z u), but (4.22a) has ∂z(ν_E∂z u); 𝒜 is the horizontal eddy viscosity |
| `c33::qb2::base2::mc` | multiChoice | A, B, D | A, C | model/model_only | wrong_coefficient: B claims vertical diffusion of v uses κ_E, but (4.22b) uses ν_E; wrong_coefficient: D claims vertical diffusion of ρ uses 𝒜, but (4.22c) uses κ_E; false_rejection: C is explicitly present in (4.22c); the model's claim that continuity reduc… |
| `c34::qb1::mc` | multiChoice | A, B, D | A, B | model/model_only | wrong_claim_for_D: the model asserts the normalized Coriolis term is ΩU, whereas (ΩU)/(ΩU)=1; D's literal wording is false |
| `c34::qb2::base1::mc` | multiChoice | D | A, B, D | model/model_only | missing_true_option: A; missing_true_option: B; conceptual_error: rejected A and B by treating the source's stated order-of-magnitude scaling results as exact identities requiring W~UH/L and P~rho0 Omega L U |
| `c34::qb2::base2::tf` | trueFalse | False | True | model/model_only | conceptual_error: the model treats the product (Ro/Ek)(L/H)^2 as 'not obviously extremely large', but with Ro ~ O(1) or less, Ek << 1 and H/L << 1, the factor 1/Ek is very large and (L/H)^2 is very large, so their product is indeed extremely large; the source… |
| `c35::qb2::base2::mc` | multiChoice | B, D | A, B, D | model/model_only | missing_true_option: A; conceptual_error: model rejected A as 'too purely physical', contradicting the source's explicit statement that boundary conditions are guided by purely physical arguments |
| `c35::qb6::base2::mc` | multiChoice | A, C | A, B, C | model/model_only | The item is valid and its key is correct; the DS answer is independently incorrect. |
| `c36::qb2::base2::tf` | trueFalse | False | True | model/model_only | conceptual_error: the statement's comparison is correct under the stated smoothness and node-placement assumptions; the centered straddling-node approximation is second-order, whereas the two-point one-sided difference is first-order.; conceptual_error: the f… |
| `c36::qb2::base2::mc` | multiChoice | A, B | A, B, C | model/model_only | missing_true_option: C; conceptual_error: rejected C by claiming half-step placement does not inherently improve accuracy, contradicting the source's explicit statement that it gives greater accuracy than node-on-boundary placement |
| `c36::qb3::base1::tf` | trueFalse | False | True | model/model_only | conceptual_error: the model asserts that a lower-order boundary truncation error can dominate the global error unless it is at least as high order as the interior scheme, contradicting the source's point that boundary points are far fewer and their contributi… |
| `c36::qb3::base1::mc` | multiChoice | A, C | A, B, C | model/model_only | missing_true_option: B — the model rejected B on the ground that matching formal order does not guarantee uniform error magnitude, but the option's literal claim (same truncation order gives a uniform level of approximation) is exactly what the source block a… |
| `c37::qb2::base1::tf` | trueFalse | False | True | model/model_only | conceptual_error: the source explicitly states that a well-constructed model should ensure rounding errors < iteration errors < discretization errors < modeling errors, and that if discretization error exceeded modeling error one could not tell whether the ma… |
| `c37::qb2::base2::mc` | multiChoice | B, D | A, B, D | model/model_only | missing_true_option: A — the model rejected A on the ground that 'stability and consistency also constrain fixed-step behavior', but the source explicitly says these concepts only provide information on discretization-error behavior as Δt→0; the option is a l… |
| `c37::qb3::base1::tf` | trueFalse | False | True | model/model_only | conceptual_error: claims the explicit inertial-oscillation scheme has leading error O(Δt²), contradicting the source's derived error equations whose source terms are O(Δt) and the stated first-order truncation error ε_u = O(Δt) ~ (fΔt/2)‖ũ‖; wrong_derivation:… |
| `c37::qb3::base2::tf` | trueFalse | False | True | model/model_only | conceptual_error: claims the error equations are used beyond reading off source-term order, contradicting the source's explicit statement that they are not solved to calculate the error; conceptual_error: claims the order-equivalence theorem is not restricted… |
| `c37::qb5::base1::tf` | trueFalse | False | True | model/model_only | wrong_sign: with ε_u = aΔt, ũ_{2Δt} − ũ_{Δt} = a(2Δt) − aΔt = aΔt = ε_u(Δt), so the difference equals the error exactly; the model's claim that it matches only up to sign is false; conceptual_error: the model treated the stated reduction as not generally vali… |
| `c37::qb5::base1::mc` | multiChoice | A, C | A, B, C | model/model_only | missing_true_option: B — the model rejected B on a spurious 'sign/scaling nuance'; with m=1, 2^m−1=1, so (ũ_2Δt−ũ_Δt)/(2^m−1) = ũ_2Δt−ũ_Δt exactly, which is precisely the source's first-order statement. |
| `c37::qb5::base2::tf` | trueFalse | False | True | model/model_only | wrong_final_answer: the model's own derivation correctly yields ratio = 2^m (so the statement is true), but the parsed final answer is false; the recorded reason explicitly concludes the statement is true, contradicting the parsed boolean. |
| `c37::qb6::base1::mc` | multiChoice | C | A, B, C | model/model_only | missing_true_option: A; missing_true_option: B; wrong_derivation: claimed step-count dependence prevents the exact 2^m and 2^{-m} ratios, but the stated error law ε(s)=a s^m at the same physical time gives exactly those ratios |

## 9. 错题明细（Qwen4）

### Ch3 — Qwen4 错题 21 道

| 题目 | 题型 | Qwen 答案 | 正确 key | 确认/依据 | 原因摘要 |
|---|---|---|---|---|---|
| `c23::qb1::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | Equation (3.2) in the source block explicitly reads ρ(du/dt + f_* w − f v) = −∂p/∂x + stress terms, with f = 2Ω sin φ and f_* = 2Ω cos φ, so the statement is literally true. The item's assumptions (eastward x-axis, standard f and f_* definitions) match the so… |
| `c23::qb1::base2::mc` | multiChoice | B, C | A, B, C | LLM error/independent_review (llm_wrong_answer) | The source explicitly states that the pressure force is equal and opposite to the pressure gradient, so A is true; B and C are also supported by the stress-tensor and effective-gravity descriptions, while D is false because gravity appears only in the z-equat… |
| `c23::qb2::base1::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c25::qb1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states e = C_v T with C_v the heat capacity at constant volume, and the item's stated assumptions include that the parcel is treated as a fluid with internal energy proportional to absolute temperature and C_v constant over the ran… |
| `c25::qb1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | Fourier's law gives the conductive heat flux F = -k_T ∇T (W/m²); its divergence is the volumetric heating rate -∇·F = k_T ∇²T (W/m³), and dividing by density ρ gives the rate per unit mass Q = (k_T/ρ)∇²T, i.e. option B, exactly as the source block states. The… |
| `c25::qb2::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | With 𝔳=1/ρ, d𝔳/dt=−(1/ρ²)dρ/dt, so W=p d𝔳/dt=−(p/ρ²)dρ/dt and Q−W=(k_T/ρ)∇²T+(p/ρ²)dρ/dt, exactly the stated equation; the statement is true. Qwen's own reasoning derives this matching equation but then outputs false, so the parsed answer is genuinely wron… |
| `c25::qb2::base1::sc` | singleChoice | A | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c25::qb2::base1::mc` | multiChoice | A, D | A, C | LLM error/independent_review (llm_wrong_answer) | Recomputing: W = p d𝔳/dt = −(p/ρ²)dρ/dt, so B is false; substituting into C_v dT/dt = Q − W gives C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²)dρ/dt, so C is true; and p d𝔳/dt has units (Pa)(m³/kg)/s = m²/s³, not K/s, so D is false. The key {A, C} is therefore correct. Q… |
| `c25::qb2::base2::sc` | singleChoice | D | B | LLM error/independent_review (llm_wrong_answer) | Taking the material derivative of θ = T(ρ₀/ρ)^{R/C_v} and using the given temperature equation yields ρC_v dθ/dt = k_T(θ/T)∇²T, exactly option B; the p∇·u term cancels identically because p/ρ² dρ/dt is precisely the compressibility term removed by the θ trans… |
| `c25::qb2::base2::mc` | multiChoice | B, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | The source explicitly derives ρC_v dθ/dt = k_T(θ/T)∇²T, so A is true; with k_T negligible, dθ/dt = 0 (B true), while T still changes through p∇·u (C false), and for nearly incompressible water the divergence term is negligible (D true). The key {A,B,D} is the… |
| `c26::qb2::base1::sc` | singleChoice | C | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c26::qb2::base2::sc` | singleChoice | C | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c26::qb2::base3::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that the governing set is complete: air has seven variables (u,v,w,p,rho,T,q) with continuity, three momentum, state (3.7), energy, and humidity (3.17) equations, and seawater has seven variables (u,v,w,p,rho,T,S) with conti… |
| `c27::qb3::base1::sc` | singleChoice | C | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c27::qb3::base1::mc` | multiChoice | A, B, C, D | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c27::qb4::base1::sc` | singleChoice | C | B | LLM error/independent_review (llm_wrong_answer) | Starting from the vertical momentum equation with ρ=ρ0+ρ', substituting p=p0(z)+p' with dp0/dz=-ρ0g, and dividing by ρ0 gives dw/dt - f*u = -(1/ρ0)∂p'/∂z - (ρ'g/ρ0) + ν∇²w, i.e. option B. The key is correct and the item is unambiguous. Qwen's parsed answer C … |
| `c27::qb5::base2::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The statement is true: with κ_S = κ_T = κ, the salt and temperature equations share the same advection–diffusion operator, and the equation of state combines them into dρ'/dt = κ∇²ρ' for ρ' = ρ − ρ0, which is distinct from Boussinesq mass conservation (∇·u = … |
| `c27::qb5::base2::mc` | multiChoice | A, B | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c27::qb6::base2::mc` | multiChoice | A, B | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c28::qb2::base2::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that the temperature flux q is the sum of the advective flux (uT,vT,wT) and the diffusive flux -kappa_T(grad T), so the statement is literally true and the key is correct. Qwen's parsed answer false is therefore wrong; its r… |
| `c29::qb4::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | Summing the cell i−1 equation (which contains −Δt_n q̂_{i−1/2}) and the cell i equation (which contains +Δt_n q̂_{i−1/2}) with the same flux value and same Δt_n cancels the shared interface flux exactly, leaving only the outer-interface fluxes; the statement … |

### Ch4 — Qwen4 错题 29 道

| 题目 | 题型 | Qwen 答案 | 正确 key | 确认/依据 | 原因摘要 |
|---|---|---|---|---|---|
| `c30::qb2::base2::mc` | multiChoice | B, C | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c30::qb3::base1::sc` | singleChoice | C | B | LLM error/independent_review (llm_wrong_answer) | Reynolds averaging of the x-momentum equation gives ν∂_z²⟨u⟩ − ∂_z⟨u'w'⟩; with constant ν this is ∂_z(ν∂_z⟨u⟩ − ⟨u'w'⟩), i.e. option B. Option C omits the outer z-derivative on the Reynolds-stress term, so it is not the correct divergence form. The key is sou… |
| `c31::qb4::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c31::qb4::mc` | multiChoice | A, C, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | Solving from scratch: A is true (ΔxΔy appear explicitly); B is true since ΔxΔy ~ L² and the square-root of squared velocity gradients ~ T⁻¹, giving L²/T, the kinematic-viscosity dimension; C is false because the expression uses individual Cartesian gradient c… |
| `c32::qb2::mc` | multiChoice | B, C, D | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c32::qb3::base2::mc` | multiChoice | A, C, D | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c32::qb4::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The statement is true: with W ≲ (H/L)U and H ≪ L, W ≪ U, and Ω > 0 gives ΩW ≪ ΩU; the source's (4.18) directly states A W/L² and ν_E W/H² ≲ ΩW ≪ ΩU, so the dissipation terms are negligible compared with the vertical Coriolis scale ΩU. Qwen's objection misread… |
| `c33::qb1::base2::mc` | multiChoice | A, B | A, B, C | LLM error/independent_review (llm_wrong_answer) | Equation (4.21e) explicitly shows the material derivative on the left and diffusion terms with A horizontally and κ_E vertically, so A, B, and C are all true; D is false because the five equations close for u, v, w, p, ρ. The key A,B,C is correct. Qwen's pars… |
| `c33::qb2::base1::mc` | multiChoice | C, D | A, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c33::qb2::base2::mc` | multiChoice | A, B, D | A, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c34::qb2::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source explicitly defines Ek = ν_E/(ΩH²) with ν_E the eddy viscosity and states that with ν_E = 10⁻² m²/s, Ω = 7.3×10⁻⁵ s⁻¹, H = 100 m, Ek ≈ 1.4×10⁻², which is small; the statement is therefore true. Qwen's claim that the standard Ekman number uses molecu… |
| `c35::qb2::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that the GFD system's classification cannot be established once and for all, that the equation type can change with the solution, and that advection and wave propagation may enter or leave through the same boundary segment a… |
| `c35::qb4::base1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | The bottom z-b(x,y)=0 has normal proportional to (-b_x,-b_y,1); zero normal velocity gives -u b_x - v b_y + w = 0, hence w = u b_x + v b_y, i.e. option B, matching the source eq. (4.28) and the key. Qwen's parsed answer A has the wrong sign on both terms, and… |
| `c35::qb6::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | With z positive upward and hydrostatic balance dp/dz = -rho0 g, integrating from z = eta down to z = 0 gives p_sea(0) = p_sea(eta) + rho0 g eta = p_atm,sea level + rho0 g eta, exactly as the statement asserts. The key (true) is therefore correct and the item … |
| `c35::qb7::base3::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The statement is a faithful paraphrase of the source block: the exterior state at an open boundary is unknown, the listed approximations (wave-exit only, inflow-only specification, periodic tidal sea surface) are exactly those given, and nesting embeds the li… |
| `c35::qb8::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source explicitly states that a mixed Cauchy/Robin condition prescribes the total advective-plus-diffusive flux, e.g. uT - kappa_T dT/dx, and that for an insulating boundary this flux is simply zero. The statement matches the source literally, so the key … |
| `c36::qb1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | The centered difference gives (T̃2 − T̃1)/Δx ≈ ∂T/∂x, and −κ_T ∂T/∂x = q_b yields T̃2 − T̃1 = −Δx q_b/κ_T, hence T̃1 = T̃2 + Δx q_b/κ_T, which is option B. The key is correct and the item is unambiguous. Qwen's parsed answer A has the sign reversed, so the er… |
| `c36::qb2::base1::mc` | multiChoice | A | A, B, C | LLM error/independent_review (llm_wrong_answer) | Solving B for T1 gives (2κT+ubΔx)T1 = 2qbΔx + (2κT−ubΔx)T2, so C is correct; A and B are direct Taylor/substitution statements, and D is false since qb=ub=0 yields T1=T2. The key A,B,C is therefore correct. Qwen's parsed answer is only A, missing the true opt… |
| `c36::qb2::base2::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c36::qb3::base1::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c36::qb3::base2::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that the fourth-order centered stencil (4.45) can be applied up to i = m-2, that at i = m-1 a virtual point T_{m+1} outside the domain is required, and that this virtual value is determined by requiring a skewed fourth-order… |
| `c37::qb1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source explicitly defines iteration error as the difference between the exact solution of the discrete equations and the numerical solution actually obtained, and gives the Jacobi-method interruption before full convergence as its example. The statement r… |
| `c37::qb1::mc` | multiChoice | B, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | The source explicitly defines modeling error as the difference between the evolution of the real system and the exact solution of its mathematical representation, so A is correct; B and D are also correct, and C mislabels iteration error as rounding error. Th… |
| `c37::qb3::base1::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb3::base2::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb5::base1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | With ε_u = aΔt^m and ε_{2Δt} = a(2Δt)^m = 2^m aΔt^m, the difference ũ_{2Δt} − ũ_{Δt} = (2^m − 1)aΔt^m, so the leading error is removed by subtracting (ũ_{2Δt} − ũ_{Δt})/(2^m − 1) from ũ_{Δt}, giving option B. Option A adds the correction and doubles the leadi… |
| `c37::qb5::base1::mc` | multiChoice | A, B | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb5::base2::sc` | singleChoice | B | A | LLM error/independent_review (llm_wrong_answer) | With ε = aΔt^m, the successive differences are aΔt^m(2^m−1) and aΔt^m(4^m−2^m) = 2^m·aΔt^m(2^m−1), so the ratio (ũ_4Δt−ũ_2Δt)/(ũ_2Δt−ũ_Δt) = 2^m and m = log(ratio)/log 2, i.e. option A. Option B inverts the ratio and yields −m, so Qwen's parsed answer B i… |
| `c37::qb6::base1::mc` | multiChoice | D | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |

## 10. 说明

- DS 错题的 `fault` 由 `ds-error-analysis` 的 blind question/key audit、独立 answer audit、arbitration 决定；`model` 表示题面与 key 经审计成立、错在模型。
- Qwen 错题由 DeepSeek 独立复核；`reusedFromDsCleanAudit` 表示该题已在 DS clean audit 中被判 item valid + key correct。
- 该报告是 Ch3–4 的独立分析，不修改题目/key；若 gate fail 项在 §0 列出，应在后续修复轮处理并复评。

## 11. 2027-01-01 follow-up：复核意见修订与 MC 结构化检查

针对“4.8 / 4.15 / 4.23 题目有疑点、4.1 重复文本、MC 选项集合不完整”的复核，本轮做了：

1. **4.1 重复清理**：Base1 的 trap/tf/sc/mc 中重复的 “pullable out of averages” 子句已删除（`scripts/repair-ch3-4-followup.js`）。
2. **4.8 (`c31::qb4::tf`) Smagorinsky 重写**：旧题面“教材说该公式不满足旋转不变性”与显示公式矛盾；根号内是 `S:S` 的 Frobenius 范数，旋转不变。题面改为“根号内等于 S:S、因此旋转不变”，key 仍为 True；教材原句与公式的冲突在 rationale/文档中注明。DeepSeek/Qwen 在新题面下仍答 False，现为真实 model fault。
3. **4.15 (`c34::qb2::base3::sc`) Richardson 澄清**：题干现在明确“hydrostatic ratio = Ro·Ri，其中 Ro=U/(ΩL)”，再问 Ri；消除了“A 是 ratio、B 是 Ri，缺 Ro~1”的歧义，key 仍为 B。DS/Qwen 重答后均选 B（正确）。
4. **4.23 (`c36::qb2::base2::tf`) 精度比较限定**：题干明确比较 (i) 边界节点在边界上的**两点单边差分**与 (ii) 半格偏移后的对称两点中心差分；不再把它当成与任意更宽 stencil 的无条件比较，key 仍为 True。
5. **MC 结构化逐项 truth（确定性检查）**：`scripts/evaluate-block-round.js` 对 multiChoice 改为要求
   `{"option_truth":{"A":{"truth":true,"reason":"..."},...},"answer":[...]}`
   并对 Ch3–4 全部 98 道 MC 用该 schema 重评（另重评 5 道非 MC 受修订题）。确定性规则：`answer == {letters | truth=true}`；否则 `reason_key_inconsistency`；缺完整 truth → `missing_option_truth`。
6. **结果**（`section-ch3-4-followup-eval-v1` + `followup-retry-v1`，回写所有相关 eval）：
   - Ch3–4：DS **258/294 = 87.8%**（36 wrong），Qwen **244/294 = 83.0%**（50 wrong）；MC 从 32→17 错（DS）、17/98（Qwen）。
   - DS MC option_truth 覆盖 98/98，`reason_key_inconsistency` 0，`missing_option_truth` 0；
   - Qwen MC：96/98 有完整 option_truth，`reason_key_inconsistency` 1（`c23::qb1::base1::mc`：答案 A,C,D 与 truth 集合 A,C 不一致，verdict 仍为 correct），`missing_option_truth` 2（`c36::qb2::base1::mc`、`c37::qb6::base1::mc`）。
   - 重跑 DS clean audit：Ch3–4 36/36 model fault；Qwen 50/50 confirmed LLM errors；全量 current 1341：DS 1106/1341=82.5%（235 wrong）、Qwen 959/1341=71.5%（382 wrong），DS 235/235 model、Qwen 382/382 confirmed。
   - gate v2 仍为 gateOk=true：102 pass / 387 pass_with_gaps / 1 needs_lean_formalization / 0 fail / 0 error（follow-up 题面变更后重跑）。
7. **报告口径修正**：DS-only report 增加题型总题数/错误率；将 `wrongReason` 明确标为 **post-hoc decision-process 摘要，不是原始 CoT**；增加由 `model_errors` 确定性归类的 fault category 统计（`posthoc_reason_final_contradiction` 1、`option_set_incomplete_or_overcomplete` 11、`option_label_or_component_mapping_error` 3、`derivation_or_knowledge_error` 13、other 8）。
8. **仍未解决/限制**：Qwen 2 个 missing_option_truth 未拿到结构化逐项 truth；原始 CoT 未保存（只能验证 post-hoc 摘要与 final answer 的关系）；本次 MC 结构化重评只覆盖 Ch3–4 MC，Ch1–2/13–16 old MC rows 未重评；4.8 的教材原句与显示公式冲突已记录但无法靠本题消解。

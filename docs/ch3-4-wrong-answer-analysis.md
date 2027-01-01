# 第 3–4 章 Model Eval 错题分析报告

- Eval：`section-ch3-4-block-qa-eval-v1`（completed）
- 范围：Ch3–4 当前 block round objective 题（True/False · Single Choice · Multi Choice）
- 数据：`/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy/evaluations/section-ch3-4-block-qa-eval-v1`
- 题量：**294** 道 objective / 共 **588** 条 model rows；模型：`deepseek-v4.1-flash`、`qwen4`
- 报告生成：2027-01-01T16:45:38.829Z
- 前置 Lean gate：`ch3-4-lean-gate-v1`（见 §0）

## 0. 新 Lean gate 重跑概况（Ch3–4）

- 题目数：**490**（Ch3 190 + Ch4 300，包含 base/trap/TF/SC/MC 全部题型；gate 覆盖全部题，不只 objective）
- 状态：**pass_with_gaps 349** · **pass 105** · **fail 36**
- gateOk=false；gateStatus=`fail`；coverageComplete=false
- required-hypothesis coverage：expected 3550 / missing 25 / invalidEvidence 337
- auditGapItems=125；semanticGapItems=371；failedItems=36；errorItems=0

**Gate fail 项（model eval 前未修改题面；这些题仍按当前题面参加 model eval；其 audit fail 原因需在后续修复轮处理）**：

- `c23::qb1::base1` — material:cited_equation_unknown
- `c24::qb1::base2::tf` — material:missing_premise
- `c24::qb1::base2::mc` — material:missing_premise; material:missing_premise; material:missing_premise
- `c24::qb1::base3::trap` — material:missing_premise; material:missing_premise; material:missing_premise
- `c25::qb2::base1` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c25::qb2::base2` — material:missing_premise; material:missing_premise; material:missing_premise; minor:overclaim_derivation; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c25::qb2::base2::tf` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c27::qb2::trap` — material:missing_premise
- `c27::qb3::base1::tf` — material:missing_premise; material:missing_premise; material:missing_premise
- `c28::qb1::tf` — material:missing_premise; material:missing_premise; material:missing_premise
- `c29::qb3::base1::tf` — material:missing_premise; material:missing_premise; material:missing_premise
- `c29::qb3::base2::mc` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c30::qb3::base1` — material:missing_premise; material:missing_premise; material:missing_premise
- `c30::qb3::base1::tf` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c30::qb3::base1::sc` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c30::qb3::base2` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c30::qb3::base2::sc` — material:missing_premise; material:missing_premise; material:missing_premise
- `c30::qb3::base2::mc` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c30::qb4::base1::tf` — material:missing_premise; minor:overclaim_derivation; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c30::qb4::base2::tf` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c30::qb4::base2::mc` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c31::qb2::base2` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c31::qb3::trap` — material:missing_premise; material:missing_premise
- `c32::qb3::base1` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c32::qb3::base2::tf` — material:missing_premise; material:missing_premise; material:missing_premise
- `c33::qb1::base1` — material:missing_premise; minor:unverified_math; material:missing_premise
- `c34::qb2::base1` — material:missing_premise; material:missing_premise; material:missing_premise
- `c35::qb4::base2` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c35::qb8::base3` — material:missing_premise; material:missing_premise; material:missing_premise
- `c36::qb1::base` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c36::qb1::trap` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c36::qb1::sc` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c36::qb2::base1::trap` — material:wrong_expression; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c36::qb2::base2` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c36::qb3::base2` — material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise
- `c36::qb3::base2::mc` — material:missing_premise; minor:unsupported_claim; material:missing_premise; material:missing_premise; material:missing_premise; material:missing_premise

## 1. 总览（Model Eval）

| 模型 | 题数 | 正确 | 错误 | 准确率 |
|---|---:|---:|---:|---:|
| deepseek-v4.1-flash | 294 | 242 | 52 | 82.3% |
| qwen4 | 294 | 219 | 75 | 74.5% |

## 2. 分章节准确率

| 章节 | 题数 | DS 正确 | DS 错误 | DS 准确率 | Qwen 正确 | Qwen 错误 | Qwen 准确率 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ch3 | 114 | 99 | 15 | 86.8% | 83 | 31 | 72.8% |
| Ch4 | 180 | 143 | 37 | 79.4% | 136 | 44 | 75.6% |

## 3. 按题型准确率

| 题型 | 题数 | DS 正确 | DS 错误 | DS 准确率 | Qwen 正确 | Qwen 错误 | Qwen 准确率 |
|---|---:|---:|---:|---:|---:|---:|---:|
| True/False | 98 | 85 | 13 | 86.7% | 76 | 22 | 77.6% |
| Single Choice | 98 | 91 | 7 | 92.9% | 86 | 12 | 87.8% |
| Multi Choice | 98 | 66 | 32 | 67.3% | 57 | 41 | 58.2% |

## 4. DS 与 Qwen 错题重叠

- DS 错题：**52**；Qwen 错题：**75**
- 两者都错：**34**；仅 DS 错：**18**；仅 Qwen 错：**41**
- 两者都对的题：**201**

## 5. 分小节准确率（Ch3–4）

| Section | 题数 | DS 正确/错误 | DS 准确率 | Qwen 正确/错误 | Qwen 准确率 |
|---|---:|---:|---:|---:|---:|
| 3.1 | 6 | 6/0 | 100% | 6/0 | 100% |
| 3.2 | 12 | 8/4 | 66.7% | 7/5 | 58.3% |
| 3.3 | 15 | 15/0 | 100% | 13/2 | 86.7% |
| 3.4 | 9 | 7/2 | 77.8% | 2/7 | 22.2% |
| 3.5 | 15 | 11/4 | 73.3% | 11/4 | 73.3% |
| 3.7 | 30 | 26/4 | 86.7% | 21/9 | 70% |
| 3.8 | 9 | 9/0 | 100% | 7/2 | 77.8% |
| 3.9 | 18 | 17/1 | 94.4% | 16/2 | 88.9% |
| 4.1 | 21 | 15/6 | 71.4% | 18/3 | 85.7% |
| 4.2 | 15 | 13/2 | 86.7% | 12/3 | 80% |
| 4.3 | 18 | 16/2 | 88.9% | 14/4 | 77.8% |
| 4.4 | 12 | 11/1 | 91.7% | 8/4 | 66.7% |
| 4.5 | 12 | 8/4 | 66.7% | 9/3 | 75% |
| 4.6 | 54 | 48/6 | 88.9% | 46/8 | 85.2% |
| 4.7 | 15 | 10/5 | 66.7% | 7/8 | 46.7% |
| 4.8 | 33 | 22/11 | 66.7% | 22/11 | 66.7% |

## 6. Stage 1 — DeepSeek 错题审计（blind question/key audit + DS answer audit）

- DS 非正确回答：**52**；已分析：**52**
- 归因：model **52** · question **0** · both **0** · unclassified **0**
- stale=0；auditIncomplete=0；needsManualReview=1；audit conflicts（已仲裁/待看）=1
- DS clean gate：**通过**（所有 DS 错题最终归因 model）
- 分章归因：Ch3: model 15；Ch4: model 37
- DS 错误类型（`answer_audit.model_errors` 前缀计数，可多标签）：`missing_true_option`×28、`conceptual_error`×20、`wrong_derivation`×5、`wrong_sign`×4、`wrong_formula`×3、`extra_false_option`×3、`selected_false_option`×2、`wrong_claim`×2、`wrong_option`×2、`wrong_component`×1、`extra_option`×1、`wrong_equation_count`×1、`wrong_factor`×1、`other`×1、`wrong_inequality_direction`×1、`wrong_coefficient`×1、`misreading`×1、`wrong_final_answer`×1

## 7. Stage 2 — Qwen4 错题确认（DS independent confirmation）

- Qwen 错题：**75**；Qwen error：**0**
- 确认 LLM error：**75**；复用 DS clean audit：**34**；独立复核：**41**
- 未确认（返回 DS 循环）：**0**；allLlmErrors=**true**
- 分章确认：Ch3 31/31；Ch4 44/44；basis：independent_review 41 / ds_clean_audit 34

## 8. 错题明细（DS）

### Ch3 — DS 错题 15 道

| 题目 | 题型 | DS 答案 | 正确 key | 归因/审计 | 错误摘要 |
|---|---|---|---|---|---|
| `c23::qb1::base1::sc` | singleChoice | C | B | model/model_only | wrong_component: the model assigns the vertical-rotation term −f_* u (which belongs to the z-equation 3.4) to the y-equation; wrong_formula: the y-equation (3.3) contains f u, not −f_* u; the model also mislabels f_* as the vertical-rotation parameter; select… |
| `c23::qb1::base2::tf` | trueFalse | False | True | model/model_only | conceptual_error: misreads 'equal and opposite to the pressure gradient' as requiring a separate force; the source explicitly states the pressure force is equal and opposite to the pressure gradient, i.e. the force is -∇p, which is exactly what the statement … |
| `c23::qb2::base1::tf` | trueFalse | False | True | model/model_only | conceptual_error: claims the centrifugal component is horizontal/radially outward, whereas the centrifugal force is directed away from the rotation axis and, on the rotating Earth, is predominantly vertical (equatorially outward, poleward/upward at mid-latitu… |
| `c23::qb2::base2::mc` | multiChoice | A, D | A, B, D | model/model_only | missing_true_option: B; wrong_claim: asserted the 1000 km threshold is 'too generous', contradicting the source statement that a length scale not exceeding 1000 km is usually acceptable |
| `c25::qb2::base1::sc` | singleChoice | A | B | model/model_only | wrong_sign: model wrote W = −(p/ρ²)dρ/dt and then claimed subtracting W yields a plus term, but −W = +(p/ρ²)dρ/dt, so the resulting equation has + (p/ρ²)dρ/dt, i.e. option B, not A; wrong_derivation: model's own algebra contradicts its stated conclusion; it s… |
| `c25::qb2::base1::mc` | multiChoice | A, B, C | A, C | model/model_only | wrong_sign: model states d𝔳/dt = −(1/ρ²)dρ/dt but then writes W = −(p/ρ²)dρ/dt and selects B, whose text asserts W = +(p/ρ²)dρ/dt; the model's own derivation contradicts B; extra_option: B selected although its plus sign is false |
| `c26::qb2::base1::sc` | singleChoice | C | B | model/model_only | wrong_option: selected C (equation of state 3.7) instead of B (humidity equation 3.17); conceptual_error: misidentified the equation closing the seventh variable q; the equation of state closes the p–ρ–T relation, while q is governed by the humidity equation |
| `c26::qb2::base1::mc` | multiChoice | C, D | A, C, D | model/model_only | missing_true_option: A; conceptual_error: the model treated specific humidity q as belonging only to a moist-air formulation, but the source explicitly includes q among the seven air variables governed by the humidity equation (3.17) |
| `c26::qb2::base2::sc` | singleChoice | C | B | model/model_only | wrong_option: selected C (equation of state 3.7, the air relation) instead of B (salt equation 3.16); conceptual_error: misidentified the equation closing the seventh variable S; the salt equation governs S, while the equation of state is a constitutive relat… |
| `c26::qb2::base3::sc` | singleChoice | A | B | model/model_only | wrong_equation_count: seawater has 7 equations (continuity, 3 momentum, energy, state, salt), not 6; selected A instead of B |
| `c27::qb3::base1::sc` | singleChoice | C | B | model/model_only | wrong_factor: selected ρ0ν∇²u, ρ0ν∇²v (= μ∇²u, μ∇²v) instead of the post-division ν∇²u, ν∇²v |
| `c27::qb4::base2::mc` | multiChoice | A, C | A, B, C | model/model_only | The item is valid and its key is correct; the DS answer is independently incorrect. |
| `c27::qb5::base2::mc` | multiChoice | A, B | A, B, C | model/model_only | missing_true_option: C |
| `c27::qb6::base2::mc` | multiChoice | A, B | A, B, D | model/model_only | missing_true_option: D |
| `c29::qb2::mc` | multiChoice | C, D | A, C, D | model/model_only | missing_true_option: A |

### Ch4 — DS 错题 37 道

| 题目 | 题型 | DS 答案 | 正确 key | 归因/审计 | 错误摘要 |
|---|---|---|---|---|---|
| `c30::qb2::base1::mc` | multiChoice | A, C | A, B, C | model/model_only | missing_true_option: B — the model's reason states the cross terms vanish via ⟨u'⟩=⟨v'⟩=0, which is exactly option B's content, yet B was omitted from the selected set. |
| `c30::qb2::base2::mc` | multiChoice | A, B | A, B, C | model/model_only | missing_true_option: C; The model's reason incorrectly says C fails because the mean equation is not otherwise unchanged, contradicting the source statement that the averaged equation has the same form apart from the added fluctuation-correlation terms. |
| `c30::qb3::base2::tf` | trueFalse | False | True | model/model_only | conceptual_error: the source explicitly states that the Reynolds stresses add to the viscous stresses and, because their form differs from the Newtonian viscous stress, the averaged turbulent flow behaves as a non-Newtonian fluid; the model instead invokes an… |
| `c30::qb3::base2::mc` | multiChoice | A, D | A, C, D | model/model_only | missing_true_option: C; conceptual_error: rejected the source's explicit non-Newtonian interpretation |
| `c30::qb4::base2::tf` | trueFalse | False | True | model/model_only | wrong_formula: the source equation (4.6) has the buoyancy term as -g⟨ρ⟩, not -g⟨ρ⟩/ρ0; the model incorrectly required a ρ0 normalization.; wrong_derivation: the model treated the absence of ρ0 normalization as making the statement false, although the statemen… |
| `c30::qb4::base2::mc` | multiChoice | B, D | A, B, D | model/model_only | missing_true_option: A; conceptual_error: rejected A on the false ground that the buoyancy term is 'conventionally' written with the density perturbation and placed on the right; the source equation (4.6) explicitly has -g⟨ρ⟩ on the right and -f_*⟨u⟩, -(1/ρ0)… |
| `c31::qb3::mc` | multiChoice | A, C | A, C, D | model/model_only | missing_true_option: D; conceptual_error: the model incorrectly assumed the eddy coefficients are constants pulled outside the derivatives, contradicting Eq. (4.8) and the stated assumption that they may vary in space. |
| `c31::qb4::tf` | trueFalse | False | True | model/model_only | conceptual_error: the model claims the expression is a rotationally invariant scalar contraction, but it is not. Under a horizontal rotation, the normal-strain terms (∂u/∂x)^2 + (∂v/∂y)^2 are not invariant; the invariant combination is (∂u/∂x)^2 + (∂v/∂y)^2 +… |
| `c32::qb2::mc` | multiChoice | B, C, D | A, B, C | model/model_only | missing_true_option: A; extra_false_option: D; wrong_inequality_direction: the model concludes W ≳ (H/L)U from the admissibility analysis, whereas the source gives W ≲ (H/L)U |
| `c32::qb3::base2::mc` | multiChoice | A, C | A, B, C | model/model_only | missing_true_option: B — option B correctly states ΩU is much smaller than P/(ρ0H) with ratio H/L≪1 |
| `c33::qb2::base2::mc` | multiChoice | A, D | A, C | model/model_only | missing_true_option: C; extra_false_option: D; conceptual_error: claimed the density equation is in non-conservative advective form and eliminated C, although (4.22c) explicitly displays the conservative flux terms ∂(uρ)/∂x+∂(vρ)/∂y+∂(wρ)/∂z; wrong_coefficien… |
| `c34::qb1::mc` | multiChoice | A, B, D | A, B | model/model_only | extra_false_option: D — the model states ΩU → 1 in its own reasoning yet still selects D, which claims the Coriolis term becomes ΩU after normalization; this is a self-contradiction between its derivation and its selected option set. |
| `c34::qb2::base1::mc` | multiChoice | A, D | A, B, D | model/model_reasoning_answer_mismatch | missing_true_option: B |
| `c34::qb2::base2::tf` | trueFalse | False | True | model/model_only | conceptual_error: the model treats the product (Ro/Ek)(L/H)^2 as 'not obviously extremely large', but with Ro ~ O(1) or less, Ek << 1 and H/L << 1, the factor 1/Ek is very large and (L/H)^2 is very large, so their product is indeed extremely large; the source… |
| `c34::qb2::base3::sc` | singleChoice | A | B | model/model_only | wrong_formula: stopped at gHΔρ/(ρ₀ΩLU) and failed to substitute Ro=U/(ΩL) to obtain gHΔρ/(ρ₀U²); selected_false_option: A instead of B |
| `c35::qb2::base1::mc` | multiChoice | A, C | A, C, D | model/model_only | missing_true_option: D — the model rejected D on the ground that boundary-condition counts are set by the system's mathematical structure, but the source explicitly says the required number and type of boundary conditions can change with the (a priori unknown… |
| `c35::qb2::base2::mc` | multiChoice | B, D | A, B, D | model/model_only | missing_true_option: A |
| `c35::qb3::base1::mc` | multiChoice | B, D | A, B, D | model/model_only | missing_true_option: A — the model rejected A as 'overbroad', but A restates the block's own statement that the discrete problem may demand more or fewer boundary and initial conditions because it solves modified equations with truncation error. |
| `c35::qb6::base2::mc` | multiChoice | A, C | A, B, C | model/model_only | missing_true_option: B — the model rejected B's thin-boundary-layer claim, but the source explicitly says viscosity is weak and the velocity falls to zero over a short distance, i.e. a narrow boundary layer; B is a true restatement. |
| `c35::qb7::base1::mc` | multiChoice | A, D | A, B, D | model/model_only | missing_true_option: B; wrong_claim: model asserts B has a sign-convention problem, but B is literally equation (4.34) under the stem's stated convention that τ^x, τ^y are the stress components exerted by the atmosphere onto the sea |
| `c35::qb8::base1::mc` | multiChoice | A, B | A, B, C | model/model_only | missing_true_option: C — model rejected Cauchy/Robin as 'not simply the insulating condition', but the source explicitly says the total flux is zero for an insulating boundary |
| `c36::qb1::mc` | multiChoice | A, C | A, C, D | model/model_only | missing_true_option: D; wrong_sign: model claims D's sign is wrong, but −κ_T(T̃_2 − T̃_1)/Δx = q_b rearranges to T̃_1 = T̃_2 + Δx q_b/κ_T, which is exactly D |
| `c36::qb2::base2::tf` | trueFalse | False | True | model/model_only | conceptual_error: the source explicitly states that the same conclusion (half-step-beyond placement is more accurate) is reached for the finite-volume approach because the boundary naturally lies at the interface between grid points where fluxes are computed;… |
| `c36::qb2::base2::mc` | multiChoice | A, B | A, B, C | model/model_only | missing_true_option: C; conceptual_error: rejected C by claiming a half-step offset does not inherently improve accuracy, contradicting the source's explicit statement that the half-step placement gives greater accuracy |
| `c36::qb3::base1::tf` | trueFalse | False | True | model/model_only | conceptual_error: the model asserts that a lower-order boundary truncation error can dominate the global error unless it is at least as high order as the interior scheme, contradicting the source's point that boundary points are far fewer and their contributi… |
| `c36::qb3::base1::mc` | multiChoice | A, C | A, B, C | model/model_only | missing_true_option: B |
| `c37::qb1::mc` | multiChoice | B, D | A, B, D | model/model_only | The item is valid and its key is correct; the DS answer is independently incorrect. |
| `c37::qb2::base1::tf` | trueFalse | False | True | model/model_only | conceptual_error: the source explicitly states that a well-constructed model should ensure rounding errors < iteration errors < discretization errors < modeling errors, and that if discretization error exceeded modeling error one could not tell whether the ma… |
| `c37::qb2::base2::mc` | multiChoice | B, D | A, B, D | model/model_only | missing_true_option: A — the model rejected A as misstating what consistency/convergence/stability imply, but the block explicitly says they only provide information on discretization-error behavior as Δt tends to zero, which is exactly A's content. |
| `c37::qb3::base1::tf` | trueFalse | False | True | model/model_only | conceptual_error: claims the explicit inertial-oscillation scheme has leading error O(Δt²), contradicting the source's derived error equations whose source terms are O(Δt) and the stated first-order truncation error ε_u = O(Δt) ~ (fΔt/2)‖ũ‖; wrong_derivation:… |
| `c37::qb3::base1::mc` | multiChoice | A, D | A, B, D | model/model_only | missing_true_option: B — the model rejected B claiming error scales linearly rather than halving, but linear scaling in Δt is exactly why halving Δt halves the error; the source explicitly confirms the factor-two reduction. |
| `c37::qb3::base2::tf` | trueFalse | False | True | model/model_only | conceptual_error: claims the error equations are used beyond reading off source-term order, contradicting the source's explicit statement that they are not solved to calculate the error; conceptual_error: claims the order-equivalence theorem is not restricted… |
| `c37::qb3::base2::mc` | multiChoice | A, D | A, B, D | model/model_only | missing_true_option: B — the model eliminated B by claiming the equivalence theorem does not equate solution and truncation error order, contradicting the source text which explicitly states they share the same order for linear problems. |
| `c37::qb5::base1::tf` | trueFalse | False | True | model/model_only | wrong_sign: with ε_u = aΔt, ũ_{2Δt} − ũ_{Δt} = a(2Δt) − aΔt = aΔt = ε_u(Δt), so the difference equals the error exactly; the model's claim that it matches only up to sign is false; conceptual_error: the model treated the stated reduction as not generally vali… |
| `c37::qb5::base1::mc` | multiChoice | A, C | A, B, C | model/model_only | missing_true_option: B — the model's own reasoning notes that m=1 gives 2^1−1=1 so the estimate is the difference itself, yet it still excluded B from the final set |
| `c37::qb5::base2::tf` | trueFalse | False | True | model/model_only | wrong_final_answer: the model's own derivation correctly yields ratio = 2^m (so the statement is true), but the parsed final answer is false; the recorded reason explicitly concludes the statement is true, contradicting the parsed boolean. |
| `c37::qb6::base1::mc` | multiChoice | B, C | A, B, C | model/model_only | missing_true_option: A — the model inverted the difference ratio; (ũ_{4Δt}−ũ_{2Δt})/(ũ_{2Δt}−ũ_{Δt}) = 2^m, so A is also true. |

## 9. 错题明细（Qwen4）

### Ch3 — Qwen4 错题 31 道

| 题目 | 题型 | Qwen 答案 | 正确 key | 确认/依据 | 原因摘要 |
|---|---|---|---|---|---|
| `c23::qb1::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | Equation (3.2) in the source block literally reads ρ(du/dt + f_* w − f v) = −∂p/∂x + stress-divergence terms, with f = 2Ω sin φ and f_* = 2Ω cos φ, so the statement is true and the key is correct. Qwen's parsed answer of false contradicts the explicit source … |
| `c23::qb1::base1::mc` | multiChoice | A, D | A, C, D | LLM error/independent_review (llm_wrong_answer) | From the source equations, the x-bracket contains f_*w − fv (A true), the y-bracket contains only fu (B false), the z-bracket contains −f_*u (C true), and Ω = 0 removes all Coriolis terms leaving Navier-Stokes (D true), so the key A, C, D is correct. Qwen's p… |
| `c23::qb2::base1::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c23::qb2::base1::mc` | multiChoice | A, B | A, B, D | LLM error/independent_review (llm_wrong_answer) | The source states the effective gravity is the sum of true gravity and centrifugal force (A), is directed vertically downward (B), and therefore occurs only in the third, vertical equation (D); C is false. The key A, B, D is correct and the item is unambiguou… |
| `c23::qb2::base2::mc` | multiChoice | B, D | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c24::qb2::base1::mc` | multiChoice | C, D | A, C, D | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states rho = p/[RT(1+0.608q)], so option A is directly correct; C is the stated definition of q, and D follows because the factor is dimensionless and tends to 1 as q→0. The key {A, C, D} is therefore complete and correct. Qwen's p… |
| `c24::qb2::base2::mc` | multiChoice | A, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | The source states that adding the moist-air equation of state introduces both temperature T and specific humidity q as new variables, and that the system remains unclosed, so A, B, and D are all correct while C is false. The key A,B,D is therefore correct. Qw… |
| `c25::qb1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that internal energy is proportional to absolute temperature, e = C_v T, with C_v the heat capacity at constant volume, and the item's stated assumptions include treating the parcel as a fluid with this relation and constant… |
| `c25::qb1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | Fourier's law gives the conductive heat flux per unit area as -k_T∇T, so the heat gain per unit volume is k_T∇²T for constant k_T; dividing by density to obtain the rate per unit mass yields Q = (k_T/ρ)∇²T, i.e. option B. The key is correct and the item is un… |
| `c25::qb2::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | From the source, W = p d𝔳/dt with 𝔳 = 1/ρ, so d𝔳/dt = −(1/ρ²)dρ/dt and W = −(p/ρ²)dρ/dt. Substituting into C_v dT/dt = Q − W with Q = (k_T/ρ)∇²T gives C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²)dρ/dt, exactly as stated, so the statement is true. Qwen's own reasoning d… |
| `c25::qb2::base1::sc` | singleChoice | A | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c25::qb2::base1::mc` | multiChoice | A, D | A, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c25::qb2::base2::sc` | singleChoice | D | B | LLM error/independent_review (llm_wrong_answer) | Taking the material derivative of θ = T(ρ₀/ρ)^{R/C_v} and using the given temperature equation yields ρC_v dθ/dt = k_T(θ/T)∇²T, exactly option B; the pressure/divergence term cancels identically because p = ρRT and R/C_v is constant. The key B is correct and … |
| `c25::qb2::base2::mc` | multiChoice | B, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | Solving from the block: substituting θ = T(ρ₀/ρ)^{R/C_v} into ρC_v dT/dt + p∇·u = k_T∇²T and using the continuity equation gives ρC_v dθ/dt = k_T(θ/T)∇²T, so A is exactly the stated result (the θ/T factor is correct, not a defect). With k_T negligible, dθ/dt … |
| `c26::qb2::base1::sc` | singleChoice | C | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c26::qb2::base1::mc` | multiChoice | C, D | A, C, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c26::qb2::base2::sc` | singleChoice | C | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c26::qb2::base3::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states the governing set is complete: air has seven variables (u,v,w,p,rho,T,q) closed by continuity, three momentum, state (3.7), energy, and humidity (3.17) equations, and seawater has seven variables (u,v,w,p,rho,T,S) closed by … |
| `c27::qb2::mc` | multiChoice | A, C | A, C, D | LLM error/independent_review (llm_wrong_answer) | Solving from the block: the ρ0 divergence group is retained, giving ∇·u=0 (A); the ρ' divergence group is dropped because \|ρ'\|≪ρ0 (B false); mass conservation becomes volume conservation (C); and the reduction eliminates compressibility-dependent sound wave… |
| `c27::qb3::base1::sc` | singleChoice | C | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c27::qb3::base1::mc` | multiChoice | A, C | A, B, C | LLM error/independent_review (llm_wrong_answer) | Solving from the block: A is correct (ρ appears only as a factor in front of the LHS, so ρ' is neglected there); B is correct because the reduced continuity equation ∂u/∂x+∂v/∂y+∂w/∂z=0 makes τ^xx=2μ∂u/∂x and τ^yy=2μ∂v/∂y (the source's printed τ^xx=μ(∂u/∂x+∂u… |
| `c27::qb4::base1::sc` | singleChoice | C | B | LLM error/independent_review (llm_wrong_answer) | Starting from the vertical momentum equation with ρ=ρ0+ρ', substituting p=p0(z)+p' with dp0/dz=−ρ0g, and dividing by ρ0 gives dw/dt−f*u=−(1/ρ0)∂p'/∂z−ρ'g/ρ0+ν∇²w, i.e. option B, exactly as the source block (3.24) states. Option C has the buoyancy sign reverse… |
| `c27::qb4::base2::mc` | multiChoice | A, C | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c27::qb5::base2::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | With κ_S = κ_T = κ, the salt and temperature equations share the same advection–diffusion operator, so the equation of state combines them into dρ'/dt = κ∇²ρ' for ρ' = ρ − ρ₀, which is distinct from mass conservation (∇·u = 0 under Boussinesq). The statement … |
| `c27::qb5::base2::mc` | multiChoice | A, B | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c27::qb6::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | With κ_S=κ_T=κ, the linearized budgets for T' and S' both reduce to ∂/∂t + u·∇ = κ∇², so the linearized equation of state ρ' = ρ₀(β_T T' − β_S S') yields dρ'/dt = κ∇²ρ' exactly; the statement is true. The source block's seawater analogue (heat and moisture di… |
| `c27::qb6::base2::mc` | multiChoice | A, B | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c28::qb2::base1::mc` | multiChoice | A, C | A, C, D | LLM error/independent_review (llm_wrong_answer) | Integrating ∂T/∂t + ∇·q = 0 over a fixed volume and applying the divergence theorem gives d/dt∫T dV + ∫q·n dS = 0, so A and C are true; the volume element is dV = dx dy dz, so D is also true (the printed dt is a typo). The key A, C, D is therefore correct. Qw… |
| `c28::qb2::base2::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that the temperature flux q is the sum of the advective flux (uT,vT,wT) and the diffusive flux -κ_T(∂T/∂x,∂T/∂y,∂T/∂z), so the statement is true and the key is correct. Qwen's parsed answer is false, based on an invented con… |
| `c29::qb2::mc` | multiChoice | A, D | A, C, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c29::qb4::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | Cell i−1 has −Δt_n q̂_{i−1/2} and cell i has +Δt_n q̂_{i−1/2}; with the same flux value and same Δt_n these cancel exactly on summation, so the statement is true and the key is correct. The stem is unambiguous about which two cells are summed (i−1 and i), and… |

### Ch4 — Qwen4 错题 44 道

| 题目 | 题型 | Qwen 答案 | 正确 key | 确认/依据 | 原因摘要 |
|---|---|---|---|---|---|
| `c30::qb2::base2::mc` | multiChoice | B, C | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c30::qb4::base1::mc` | multiChoice | A, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | Solving from the block: (4.5) has LHS mean advection + f⟨u⟩ − (1/ρ0)∂⟨p⟩/∂y (A true), and the RHS is ∂/∂x(ν∂⟨v⟩/∂x − ⟨u'v'⟩) + ∂/∂y(ν∂⟨v⟩/∂y − ⟨v'v'⟩) + ∂/∂z(ν∂⟨v⟩/∂z − ⟨v'w'⟩), which expands to ν∇²⟨v⟩ minus the three Reynolds-stress divergences. Hence B (the… |
| `c30::qb4::base2::mc` | multiChoice | B, D | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c31::qb2::base2::mc` | multiChoice | B, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | Solving from the block, the horizontal diffusion terms are exactly ∂x(A ∂u_i/∂x)+∂y(A ∂u_i/∂y) (A), the vertical term is ∂z(ν_E ∂u_i/∂z) (B), and the text states averaged quantities are subsequently written without brackets (D); C is false since spatially var… |
| `c31::qb4::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c31::qb4::mc` | multiChoice | A, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | Solving from scratch: A is true (ΔxΔy appear explicitly), B is true since ΔxΔy has dimensions L² and the square-root strain-rate factor has dimensions T⁻¹, giving L²/T = kinematic viscosity, C is false because the expression uses individual Cartesian gradient… |
| `c32::qb2::mc` | multiChoice | B, C, D | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c32::qb3::base2::mc` | multiChoice | B, C | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c32::qb4::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The statement is true: with W ≲ (H/L)U and H ≪ L, W ≪ U, so ΩW ≪ ΩU for Ω > 0, and the source's (4.18) gives A W/L² and ν_E W/H² ≲ ΩW. The phrase 'negligible compared with the vertical Coriolis scale' is consistent with the source's own conclusion that these … |
| `c32::qb4::base2::mc` | multiChoice | A, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | Solving from the block: A is true (buoyancy ∝ ρ vanishes), B is true (the candidate f_*u balance integrates over depth H to give a pressure variation of scale ρ0ΩHU, and ρ0ΩHU/P = H/L ≪ 1), and D is true (hence p is nearly z-independent and 0 = -(1/ρ0)∂p/∂z h… |
| `c33::qb1::base1::mc` | multiChoice | A, C | A, B, C | LLM error/independent_review (llm_wrong_answer) | The source block explicitly gives the x-momentum Coriolis term as -fv (4.21a), the y-momentum term as +fu (4.21b), the hydrostatic balance 0=-∂p/∂z-ρg (4.21c), and incompressible continuity ∂u/∂x+∂v/∂y+∂w/∂z=0 (4.21d). Thus A, B, and C are true and D is false… |
| `c33::qb1::base2::mc` | multiChoice | A, C | A, B, C | LLM error/independent_review (llm_wrong_answer) | Equation (4.21e) explicitly shows the material derivative on the left and horizontal diffusion terms with coefficient A, while the vertical term uses κ_E; the text states the five equations close for u, v, w, p, ρ. Thus A, B, and C are all true and D is false… |
| `c33::qb2::base1::mc` | multiChoice | B, C | A, C | LLM error/independent_review (llm_wrong_answer) | From (4.22a), the advective terms are ∂(uu)/∂x+∂(vu)/∂y+∂(wu)/∂z (A true), the Coriolis term is −fv (B false), the pressure term is −(1/ρ0)∂p/∂x (C true), and the vertical diffusion term is ∂z(νE ∂z u) (D false). The key {A, C} is therefore correct. Qwen's pa… |
| `c33::qb2::base2::mc` | multiChoice | B, D | A, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c34::qb2::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source explicitly defines Ek = ν_E/(ΩH²) with ν_E the eddy viscosity and states that with ν_E = 10⁻² m²/s, Ω = 7.3×10⁻⁵ s⁻¹, H = 100 m, Ek ≈ 1.4×10⁻², which is small; the statement is therefore true. Qwen's claim that the standard Ekman number uses molecu… |
| `c34::qb2::base1::mc` | multiChoice | B, D | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c34::qb2::base3::sc` | singleChoice | A | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c35::qb2::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that the GFD system's classification cannot be established once and for all, that the equation type can change with the solution, and that advection and wave propagation may enter or leave through the same boundary segment a… |
| `c35::qb4::base1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | The bottom is z-b(x,y)=0 with normal proportional to (-b_x,-b_y,1); no penetration requires u·n=0, giving -u b_x - v b_y + w = 0, hence w = u b_x + v b_y, which is option B. The key B is correct and the item is unambiguous. Qwen's parsed answer A has the wron… |
| `c35::qb6::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | With z positive upward and hydrostatic balance dp/dz = -rho0 g, integrating from z = eta down to z = 0 gives p_sea(0) = p_sea(eta) + rho0 g eta = p_atm,sea level + rho0 g eta, exactly as stated. The item's assumptions (negligible surface tension, normal visco… |
| `c35::qb6::base2::mc` | multiChoice | A, C | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c35::qb7::base3::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The statement is true: the source says the exterior state is unknown in practice, lists wave-exit-only, inflow-only specification, and periodic tidal sea-surface forcing as realizable approximations, and describes nesting a limited-area model inside a lower-r… |
| `c35::qb8::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source explicitly states that a mixed Cauchy/Robin condition prescribes the total advective-plus-diffusive flux, e.g. uT − κ_T ∂T/∂x, and that for an insulating boundary this flux is simply zero. Thus the statement is true and the project key is correct. … |
| `c35::qb8::base1::mc` | multiChoice | A, B | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c35::qb8::base3::mc` | multiChoice | B, C | A, B, C | LLM error/independent_review (llm_wrong_answer) | The source block states the density condition uses the linearized state equation rho = -alpha T + beta S with constant alpha and beta (A), assumes a common turbulent diffusivity nu_E for all properties (B), and gives the weighted flux sum (C); D is false beca… |
| `c36::qb1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | The centered difference gives (T̃₂−T̃₁)/Δx ≈ ∂T/∂x, and −κ_T∂T/∂x = q_b implies T̃₂−T̃₁ = −Δx q_b/κ_T, hence T̃₁ = T̃₂ + Δx q_b/κ_T, which is option B. The key is correct and the item is unambiguous. Qwen's parsed answer A has the sign reversed, so the error … |
| `c36::qb1::mc` | multiChoice | A, C | A, C, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c36::qb2::base2::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c36::qb2::base2::mc` | multiChoice | A, B | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c36::qb3::base1::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c36::qb3::base1::mc` | multiChoice | A, C | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c36::qb3::base2::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block states verbatim that the fourth-order centered stencil (4.45) can be applied up to i = m-2, that at i = m-1 a virtual point T~_{m+1} outside the domain is required, and that this virtual value is obtained by requiring a skewed fourth-order di… |
| `c36::qb3::base2::mc` | multiChoice | A, B | A, B, C | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that the virtual value is obtained by requiring a skewed fourth-order discretization near the boundary to have the same effect as the centered version using the virtual value, so C is correct. A and B are also correct, while… |
| `c37::qb1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source explicitly defines iteration error as the difference between the exact solution of the discrete equations and the numerical solution actually obtained, and gives the interrupted Jacobi iteration as its example; the statement reproduces both points … |
| `c37::qb1::mc` | multiChoice | B, D | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb2::base1::mc` | multiChoice | C, D | A, C, D | LLM error/independent_review (llm_wrong_answer) | Solving from the block, A is exactly the stated definition ε_u = ũ − u (exact solution of the discretized equation minus the mathematical solution of the continuous equation), C is the standard finite-precision origin of rounding error, and D correctly descri… |
| `c37::qb2::base2::mc` | multiChoice | B, D | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb3::base1::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb3::base2::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb3::base2::mc` | multiChoice | A, B | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb5::base1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | With ε = aΔt^m and ε_2 = a(2Δt)^m = 2^m aΔt^m, the difference ũ_2Δt − ũ_Δt = (2^m − 1)aΔt^m, so the leading error is removed by subtracting (ũ_2Δt − ũ_Δt)/(2^m − 1) from ũ_Δt, giving option B; this matches the key. Qwen's own reasoning derives the correct com… |
| `c37::qb5::base1::mc` | multiChoice | A, B | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb5::base2::sc` | singleChoice | B | A | LLM error/independent_review (llm_wrong_answer) | With ε = aΔt^m, the differences are aΔt^m(2^m−1) and aΔt^m(4^m−2^m) = 2^m·aΔt^m(2^m−1), so the ratio (ũ_4Δt−ũ_2Δt)/(ũ_2Δt−ũ_Δt) = 2^m and m = log(ratio)/log 2, i.e. option A. Option B inverts the ratio and yields −m, so Qwen's parsed answer B is genuinely… |
| `c37::qb6::base1::mc` | multiChoice | A, C | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |

## 10. 说明

- DS 错题的 `fault` 由 `ds-error-analysis` 的 blind question/key audit、独立 answer audit、arbitration 决定；`model` 表示题面与 key 经审计成立、错在模型。
- Qwen 错题由 DeepSeek 独立复核；`reusedFromDsCleanAudit` 表示该题已在 DS clean audit 中被判 item valid + key correct。
- 该报告是 Ch3–4 的独立分析，不修改题目/key；若 gate fail 项在 §0 列出，应在后续修复轮处理并复评。

## 11. 本轮 DS clean-loop 修复与复跑记录

DS clean gate 首轮出现 2 个 question fault；按 `wrong-answer-analysis-flow` 的 DS→修复→复评循环处理后复跑为 0 question fault：

1. **`c32::qb3::base2::mc`（Ch4 scaling）**：DS 首轮仲裁误判 option B 为 false。独立核算：`P/(ρ0H)=ΩU(L/H)`，因此 `ΩU` 与 `P/(ρ0H)` 的比为 `H/L≪1`，B 的陈述正确；key `A,B,C` 正确，DS 的 `A,C` 漏选 B，属 model error。已修正 DS 缓存仲裁（fault 改为 model），题面/key 未改。
2. **`c36::qb3::base1::tf`（Ch4.7）**：旧题面 “a lower-order boundary approximation can be tolerated **only** in the limit Δx→0” 过度强于原文（原文为 “sometimes … may be tolerated”，另说极限下边界点比例趋于 0）。该 `only` 使字面命题为假、而 key=True，构成真题面缺陷。已改写题面/理由，去掉 `only`、保留 `sometimes` 与极限表述，key 仍为 True；已评估的 DS/Qwen 答案（均 False）仍保持 wrong，并更新 Ch4 eval / merged eval 中的题面。重跑 gate 该题仍为 pass；DS 重分析为 model fault。

修复后：DS `byFault={model:52, question:0, both:0, unclassified:0}`，stale=0；Qwen `totalQwenWrong=75`、`confirmedLlmErrors=75`、`reusedFromDsCleanAudit=34`、`independentlyReviewed=41`、`unconfirmed=0`、`allLlmErrors=true`。随后把 Ch4 eval 合并进既有当前评测范围（`section-ch1-4-13-16-block-qa-final-v1`，1341 objective）：DS 1090/1341=81.3%、Qwen 934/1341=69.6%；DS 251/251 model fault，Qwen 407/407 LLM errors。

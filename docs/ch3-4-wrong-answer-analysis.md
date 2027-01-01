# 第 3–4 章 Model Eval 错题分析报告

- Eval：`section-ch3-4-block-qa-eval-v1`（completed）
- 范围：Ch3–4 当前 block round objective 题（True/False · Single Choice · Multi Choice）
- 数据：`/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy/evaluations/section-ch3-4-block-qa-eval-v1`
- 题量：**294** 道 objective / 共 **588** 条 model rows；模型：`deepseek-v4.1-flash`、`qwen4`
- 报告生成：2027-01-01T17:59:45.066Z
- 前置 Lean gate：`ch3-4-lean-gate-v2`（见 §0）

## 0. 新 Lean gate 重跑概况（Ch3–4）

- 题目数：**490**（Ch3 190 + Ch4 300，包含 base/trap/TF/SC/MC 全部题型；gate 覆盖全部题，不只 objective）
- 状态：**pass_with_gaps 387** · **pass 102** · **needs_lean_formalization 1**
- gateOk=true；gateStatus=`pass_with_coverage_gaps`；coverageComplete=false
- required-hypothesis coverage：expected 3504 / missing 8 / invalidEvidence 361
- auditGapItems=146；semanticGapItems=370；failedItems=0；errorItems=0

无 gate fail 项。

## 1. 总览（Model Eval）

| 模型 | 题数 | 正确 | 错误 | 准确率 |
|---|---:|---:|---:|---:|
| deepseek-v4.1-flash | 294 | 242 | 52 | 82.3% |
| qwen4 | 294 | 219 | 75 | 74.5% |

## 2. 分章节准确率

| 章节 | 题数 | DS 正确 | DS 错误 | DS 准确率 | Qwen 正确 | Qwen 错误 | Qwen 准确率 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ch3 | 114 | 99 | 15 | 86.8% | 84 | 30 | 73.7% |
| Ch4 | 180 | 143 | 37 | 79.4% | 135 | 45 | 75% |

## 3. 按题型准确率

| 题型 | 题数 | DS 正确 | DS 错误 | DS 准确率 | Qwen 正确 | Qwen 错误 | Qwen 准确率 |
|---|---:|---:|---:|---:|---:|---:|---:|
| True/False | 98 | 85 | 13 | 86.7% | 77 | 21 | 78.6% |
| Single Choice | 98 | 91 | 7 | 92.9% | 85 | 13 | 86.7% |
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
| 3.7 | 30 | 26/4 | 86.7% | 22/8 | 73.3% |
| 3.8 | 9 | 9/0 | 100% | 7/2 | 77.8% |
| 3.9 | 18 | 17/1 | 94.4% | 16/2 | 88.9% |
| 4.1 | 21 | 15/6 | 71.4% | 17/4 | 81% |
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
- DS 错误类型（`answer_audit.model_errors` 前缀计数，可多标签）：`missing_true_option`×28、`conceptual_error`×20、`wrong_derivation`×5、`wrong_sign`×4、`wrong_formula`×3、`extra_false_option`×3、`selected_false_option`×2、`wrong_claim`×2、`wrong_option`×2、`wrong_component`×1、`extra_option`×1、`wrong_equation_count`×1、`wrong_factor`×1、`other`×1、`wrong_inequality_direction`×1、`wrong_coefficient`×1、`wrong_comparison`×1、`misreading`×1、`wrong_final_answer`×1

## 7. Stage 2 — Qwen4 错题确认（DS independent confirmation）

- Qwen 错题：**75**；Qwen error：**0**
- 确认 LLM error：**75**；复用 DS clean audit：**34**；独立复核：**41**
- 未确认（返回 DS 循环）：**0**；allLlmErrors=**true**
- 分章确认：Ch3 30/30；Ch4 45/45；basis：independent_review 41 / ds_clean_audit 34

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
| `c36::qb2::base2::tf` | trueFalse | False | True | model/model_only | conceptual_error: claims a one-sided difference at a node placed exactly on the boundary is second-order accurate, contradicting the source's explicit statement that (T_m - T_{m-1})/Δx is only first-order there and that a wider inward stencil is needed for se… |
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

### Ch3 — Qwen4 错题 30 道

| 题目 | 题型 | Qwen 答案 | 正确 key | 确认/依据 | 原因摘要 |
|---|---|---|---|---|---|
| `c23::qb1::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | Equation (3.2) in the source block literally reads ρ(du/dt + f_* w − f v) = −∂p/∂x + stress terms, with f = 2Ω sin φ and f_* = 2Ω cos φ, so the statement is true and the key is correct. Qwen's parsed answer of false contradicts the explicit source equation; i… |
| `c23::qb1::base1::mc` | multiChoice | A, D | A, C, D | LLM error/independent_review (llm_wrong_answer) | From the source equations, the x-bracket contains f_*w − fv (A true), the y-bracket contains only fu (B false), the z-bracket contains −f_*u (C true), and Ω=0 removes all Coriolis terms leaving Navier-Stokes (D true). The key A,C,D is correct. Qwen's parsed a… |
| `c23::qb2::base1::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c23::qb2::base1::mc` | multiChoice | A, B | A, B, D | LLM error/independent_review (llm_wrong_answer) | The source states the effective gravity is the sum of true gravity and centrifugal force (A), is directed vertically downward (B), and therefore enters only the third/vertical equation (D); C is false. The key A,B,D is correct and the item is unambiguous. Qwe… |
| `c23::qb2::base2::mc` | multiChoice | B, D | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c24::qb2::base1::mc` | multiChoice | C, D | A, C, D | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states rho = p/[RT(1+0.608q)] (Eq. 3.8), so option A is literally correct; C is the stated definition of q (Eq. 3.9); D is correct since 1+0.608q is dimensionless and tends to 1 as q→0. B is false (that is the mixing ratio, not spe… |
| `c24::qb2::base2::mc` | multiChoice | A, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | The source states that adding the moist-air equation of state introduces both T and q as new variables (A and B) and that the system remains unclosed, requiring additional equations (D); C is false. The key A, B, D is therefore correct. Qwen's parsed answer o… |
| `c25::qb1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that internal energy is proportional to absolute temperature, e = C_v T, with C_v the heat capacity at constant volume, and the item's stated assumptions include constant C_v. Thus the statement is true as posed, and the key… |
| `c25::qb1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | Fourier's law gives the conductive heat flux per unit area as -k_T∇T; its divergence is the heat gain per unit volume, k_T∇²T for constant k_T. Dividing by density ρ converts this to a rate per unit mass, so Q = (k_T/ρ)∇²T, i.e. option B, exactly as the sourc… |
| `c25::qb2::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | With 𝔳=1/ρ, d𝔳/dt=−(1/ρ²)dρ/dt, so W=p d𝔳/dt=−(p/ρ²)dρ/dt and Q−W=(k_T/ρ)∇²T+(p/ρ²)dρ/dt, exactly the stated equation; the statement is true. Qwen's own reasoning derives this matching equation but then outputs false, so the parsed answer is wrong. |
| `c25::qb2::base1::sc` | singleChoice | A | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c25::qb2::base1::mc` | multiChoice | A, D | A, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c25::qb2::base2::sc` | singleChoice | D | B | LLM error/independent_review (llm_wrong_answer) | Taking the material derivative of θ = T(ρ₀/ρ)^{R/C_v} and using the given temperature equation yields ρC_v dθ/dt = k_T(θ/T)∇²T, exactly option B; the p∇·u term is eliminated via the continuity equation, as the source block states. The key B is correct and uni… |
| `c25::qb2::base2::mc` | multiChoice | B, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | Solving from the block: the θ-transformation gives ρC_v dθ/dt = k_T(θ/T)∇²T (A true), k_T→0 gives dθ/dt=0 (B true), T is not conserved because of the p∇·u term (C false), and the divergence term is negligible for nearly incompressible water (D true). The key … |
| `c26::qb2::base1::sc` | singleChoice | C | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c26::qb2::base1::mc` | multiChoice | C, D | A, C, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c26::qb2::base2::sc` | singleChoice | C | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c26::qb2::base3::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source explicitly states the governing set is complete: air has seven variables (u,v,w,p,rho,T,q) with continuity, three momentum, state, energy, and humidity equations, and seawater has seven variables (u,v,w,p,rho,T,S) with continuity, three momentum, e… |
| `c27::qb2::mc` | multiChoice | A, C | A, C, D | LLM error/independent_review (llm_wrong_answer) | Solving from the block: with \|ρ'\|≪ρ0 the ρ'(∇·u) group is dropped, leaving ∇·u=0 (A true, B false); the text explicitly states mass conservation becomes volume conservation (C true) and that the simplification eliminates sound waves (D true). The key A,C,D … |
| `c27::qb3::base1::sc` | singleChoice | C | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c27::qb3::base1::mc` | multiChoice | A, C | A, B, C | LLM error/independent_review (llm_wrong_answer) | Solving from the block: A is true (ρ appears only in front of the LHS, so ρ' is dropped there); B is true because the reduced continuity equation ∂u/∂x+∂v/∂y+∂w/∂z=0 makes the Newtonian diagonal stresses τ^xx=2μ∂u/∂x and τ^yy=2μ∂v/∂y (the source's printed τ^x… |
| `c27::qb4::base1::sc` | singleChoice | C | B | LLM error/independent_review (llm_wrong_answer) | Starting from the vertical momentum equation with ρ=ρ0+ρ', substituting p=p0(z)+p' with dp0/dz=-ρ0g, and dividing by ρ0 gives dw/dt - f*u = -(1/ρ0)∂p'/∂z - (ρ'g)/ρ0 + ν∇²w, i.e. option B, exactly as the source block (3.24) states. The buoyancy term carries a … |
| `c27::qb4::base2::mc` | multiChoice | A, C | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c27::qb5::base2::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The statement is true: with κ_S = κ_T = κ, the salt and temperature equations share the same advection–diffusion operator, so the equation of state combines them into dρ'/dt = κ∇²ρ' with ρ' = ρ − ρ₀, which is distinct from mass conservation (∇·u = 0 under Bou… |
| `c27::qb5::base2::mc` | multiChoice | A, B | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c27::qb6::base2::mc` | multiChoice | A, B | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c28::qb2::base1::mc` | multiChoice | A, C | A, C, D | LLM error/independent_review (llm_wrong_answer) | Integrating ∂T/∂t + ∇·q = 0 over a fixed volume and applying the divergence theorem gives d/dt∫T dV + ∫q·n dS = 0, so A and C are true and B (wrong sign) is false. The volume element is dV = dx dy dz, so D is also true; the source's printed 'dt' is a typo. Qw… |
| `c28::qb2::base2::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that the temperature flux q is the advective flux (uT,vT,wT) plus the diffusive flux -kappa_T(grad T), so the statement is literally true and the key is correct. Qwen's objection about 'conservative temperature' versus T is … |
| `c29::qb2::mc` | multiChoice | A, D | A, C, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c29::qb4::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | Summing the cell i−1 equation (which contains −Δt_n q̂_{i−1/2}) and the cell i equation (which contains +Δt_n q̂_{i−1/2}) with the same flux value and same Δt_n gives exact cancellation of the shared interface flux, so the statement is true. The key (true) ma… |

### Ch4 — Qwen4 错题 45 道

| 题目 | 题型 | Qwen 答案 | 正确 key | 确认/依据 | 原因摘要 |
|---|---|---|---|---|---|
| `c30::qb2::base2::mc` | multiChoice | B, C | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c30::qb3::base1::sc` | singleChoice | C | B | LLM error/independent_review (llm_wrong_answer) | Reynolds averaging of the x-momentum equation gives ν∂_z²⟨u⟩ − ∂_z⟨u'w'⟩; with constant ν this is exactly ∂_z(ν∂_z⟨u⟩ − ⟨u'w'⟩), i.e. option B, matching the source block's combined divergence form. Option C, ν∂_z²⟨u⟩ − ⟨u'w'⟩, is dimensionally inconsistent (t… |
| `c30::qb4::base1::mc` | multiChoice | A, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | Solving from (4.5): the LHS is exactly A; the RHS is the sum of viscous and Reynolds-flux divergences, which expands to ν∇²⟨v⟩ − ∂⟨u'v'⟩/∂x − ∂⟨v'v'⟩/∂y − ∂⟨v'w'⟩/∂z, so B (the three negative Reynolds-stress divergences) and D (the grouped flux form) are both… |
| `c30::qb4::base2::mc` | multiChoice | B, D | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c31::qb2::base2::mc` | multiChoice | B, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | Solving from the block, the horizontal diffusion terms are exactly ∂x(A ∂u_i/∂x)+∂y(A ∂u_i/∂y) with A inside the derivatives (A true), the vertical term is ∂z(ν_E ∂u_i/∂z) (B true), pulling spatially varying coefficients outside the derivatives is invalid (C … |
| `c31::qb4::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c31::qb4::mc` | multiChoice | A, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | Recomputed true set is A, B, D: A is explicit in the formula; B follows because ΔxΔy has dimensions L² and the square-root strain term has dimensions T⁻¹, giving L²/T (kinematic viscosity); C is false since the expression uses individual Cartesian gradient co… |
| `c32::qb2::mc` | multiChoice | B, C, D | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c32::qb3::base2::mc` | multiChoice | B, C | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c32::qb4::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The statement is true: with W ≲ (H/L)U and H ≪ L, W ≪ U, and Ω > 0 gives ΩW ≪ ΩU; the source's (4.18) directly states A W/L² and ν_E W/H² ≲ ΩW ≪ ΩU, so the dissipation terms are negligible relative to the vertical Coriolis scale ΩU. Qwen's objection misreads … |
| `c32::qb4::base2::mc` | multiChoice | A, D | A, B, D | LLM error/independent_review (llm_wrong_answer) | Solving from the block: A is true (buoyancy ∝ ρ vanishes), B is true (the candidate f_*u balance integrates over depth H to give a pressure variation of scale ρ0ΩHU, and ρ0ΩHU/P = H/L ≪ 1), D is true (hence p is nearly z-independent and 0 = −(1/ρ0)∂p/∂z holds… |
| `c33::qb1::base1::mc` | multiChoice | A, C | A, B, C | LLM error/independent_review (llm_wrong_answer) | Solving from the source block: (4.21a) has -fv, (4.21b) has +fu, (4.21c) is 0 = -∂p/∂z - ρg, and (4.21d) is ∂u/∂x+∂v/∂y+∂w/∂z = 0, so the true set is exactly {A, B, C}. The key matches this and D is plainly false (continuity equals 0, not ρ). Qwen's parsed an… |
| `c33::qb1::base2::mc` | multiChoice | A, C | A, B, C | LLM error/independent_review (llm_wrong_answer) | Equation (4.21e) has the material derivative on the left (A true), horizontal diffusion with coefficient A (B true), and vertical diffusion with κ_E (C true); the five equations close for u, v, w, p, ρ, so D is false. The key A, B, C is correct. Qwen's parsed… |
| `c33::qb2::base1::mc` | multiChoice | B, C | A, C | LLM error/independent_review (llm_wrong_answer) | Equation (4.22a) in the source block literally shows advective terms ∂(uu)/∂x+∂(vu)/∂y+∂(wu)/∂z (A true), Coriolis term −fv (so B, +fv, is false), pressure gradient −(1/ρ0)∂p/∂x (C true), and vertical diffusion ∂z(νE ∂z u) with νE, not 𝒜 (D false). The key {… |
| `c33::qb2::base2::mc` | multiChoice | B, D | A, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c34::qb2::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source explicitly defines Ek = ν_E/(ΩH²) with ν_E the eddy viscosity, and states that with ν_E = 10⁻² m²/s, Ω = 7.3×10⁻⁵ s⁻¹, H = 100 m one gets Ek ≈ 1.4×10⁻², i.e. small; the statement is therefore true. Qwen's claim that the standard Ekman number uses m… |
| `c34::qb2::base1::mc` | multiChoice | B, D | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c34::qb2::base3::sc` | singleChoice | A | B | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c35::qb2::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that the GFD system's classification cannot be established once and for all, that the equation type can change with the solution, and that advection and wave propagation may enter or leave through the same boundary segment a… |
| `c35::qb4::base1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | The bottom is z-b(x,y)=0 with normal proportional to (-b_x,-b_y,1); no penetration requires -u b_x - v b_y + w = 0, hence w = u b_x + v b_y, which is option B. The key B is correct and the item is unambiguous. Qwen's parsed answer A has the wrong sign on both… |
| `c35::qb6::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | With z positive upward and hydrostatic balance dp/dz = -ρ0 g, integrating from z = η (where p = p_atm,sea level) down to z = 0 gives p_sea(0) = p_atm,sea level + ρ0 g η, exactly as the statement asserts. The key (true) is correct and the item is unambiguous. … |
| `c35::qb6::base2::mc` | multiChoice | A, C | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c35::qb7::base3::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The statement is true: the source says the exterior state is unknown in practice, lists wave-exit, inflow-only specification, and periodic tidal sea-surface forcing as approximations, and describes nesting a limited-area model in a lower-resolution, larger mo… |
| `c35::qb8::base1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source explicitly states that a mixed Cauchy/Robin condition prescribes the total advective-plus-diffusive flux, e.g. uT - κ_T ∂T/∂x, and that for an insulating boundary this flux is simply zero. The statement matches this exactly, so the key True is corr… |
| `c35::qb8::base1::mc` | multiChoice | A, B | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c35::qb8::base3::mc` | multiChoice | B, C | A, B, C | LLM error/independent_review (llm_wrong_answer) | The source block states the density condition uses the linearized state equation rho = -alpha T + beta S with constant coefficients (A), assumes a common turbulent diffusivity nu_E for all properties (B), and gives the weighted flux sum (C); D is false becaus… |
| `c36::qb1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | The centered difference gives (T̃₂ − T̃₁)/Δx ≈ ∂T/∂x, and substituting into −κ_T ∂T/∂x = q_b yields T̃₂ − T̃₁ = −Δx q_b/κ_T, hence T̃₁ = T̃₂ + Δx q_b/κ_T, which is option B. The key is correct and the item is unambiguous. Qwen's parsed answer A has the sign r… |
| `c36::qb1::mc` | multiChoice | A, C | A, C, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c36::qb2::base2::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c36::qb2::base2::mc` | multiChoice | A, B | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c36::qb3::base1::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c36::qb3::base1::mc` | multiChoice | A, C | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c36::qb3::base2::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that the centered fourth-order stencil (4.45) can be applied up to i = m-2, that at i = m-1 a virtual point T_{m+1} outside the domain is required, and that this virtual value is determined by requiring a skewed fourth-order… |
| `c36::qb3::base2::mc` | multiChoice | A, B | A, B, C | LLM error/independent_review (llm_wrong_answer) | The source block explicitly states that the virtual value is obtained by requiring a skewed fourth-order discretization near the boundary to have the same effect as the centered version using the virtual value, so C is directly supported. A and B follow from … |
| `c37::qb1::tf` | trueFalse | False | True | LLM error/independent_review (llm_wrong_answer) | The source explicitly defines iteration error as the difference between the exact solution of the discrete equations and the numerical solution actually obtained, and gives interruption of a Jacobi iteration before full convergence as the example. The stateme… |
| `c37::qb1::mc` | multiChoice | B, D | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb2::base1::mc` | multiChoice | C, D | A, C, D | LLM error/independent_review (llm_wrong_answer) | Solving from the block, A is exactly the definition in Eq. (4.46) (discretization error = exact solution of the discretized equation minus the mathematical solution of the continuous equation), C and D are standard correct descriptions of rounding and modelin… |
| `c37::qb2::base2::mc` | multiChoice | B, D | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb3::base1::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb3::base2::tf` | trueFalse | False | True | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb3::base2::mc` | multiChoice | A, B | A, B, D | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb5::base1::sc` | singleChoice | A | B | LLM error/independent_review (llm_wrong_answer) | With ε(Δt)=aΔt^m and ε(2Δt)=a(2Δt)^m=2^m aΔt^m, the difference is (2^m−1)aΔt^m, so the leading error is removed by subtracting (ũ_2Δt−ũ_Δt)/(2^m−1) from ũ_Δt, giving B. Qwen's own algebra actually yields (2^m ũ_Δt − ũ_2Δt)/(2^m−1), which equals ũ_Δt − (ũ_2Δt−… |
| `c37::qb5::base1::mc` | multiChoice | A, B | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |
| `c37::qb5::base2::sc` | singleChoice | B | A | LLM error/independent_review (llm_wrong_answer) | With ε = aΔt^m, the differences are aΔt^m(2^m−1) and aΔt^m(4^m−2^m) = 2^m·aΔt^m(2^m−1), so the ratio (ũ_4Δt−ũ_2Δt)/(ũ_2Δt−ũ_Δt) = 2^m and m = log(ratio)/log 2, i.e. option A, matching (4.54) and the stated assumptions (m>0, a≠0, same t). Option B inverts … |
| `c37::qb6::base1::mc` | multiChoice | A, C | A, B, C | LLM error/ds_clean_audit (llm_wrong_answer) | DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error. |

## 10. 说明

- DS 错题的 `fault` 由 `ds-error-analysis` 的 blind question/key audit、独立 answer audit、arbitration 决定；`model` 表示题面与 key 经审计成立、错在模型。
- Qwen 错题由 DeepSeek 独立复核；`reusedFromDsCleanAudit` 表示该题已在 DS clean audit 中被判 item valid + key correct。
- 该报告是 Ch3–4 的独立分析，不修改题目/key；若 gate fail 项在 §0 列出，应在后续修复轮处理并复评。

## 12. 新 gate 修复循环与最终回归（gate v2）

`ch3-4-lean-gate-v1` 的 36 个 fail 按“修复 → 重跑 → 再修复 → 再重跑”处理：

1. **gate prompt 口径修正（v2，hash `1ddbf2d36a701c1d`）**：
   - 明确纯 Lean formalization/encoding caveat（totalized division、未展示定义、把导数/场值当作任意实数、精确 Taylor 截断等）可以 `applicable:false`，不得当作 missing scientific premise；
   - 明确 `kind=counterexample`（trap）的题面/公式本来就可以故意是错的：不得仅因 trap 公式与已验证公式不同就报 `wrong_expression`，而应校验参考答案给出的更正式确表达式；
   - 真实的科学前提仍严格：非零分母、正性、符号、可微/Taylor 阶数、对称节点、closure、commutation、mean-field extraction 等。
2. 第一轮 v2 probe（36 个 v1 fail）从 36 fail 降为 10 fail；对其余 10 个补公开条件/去不支持引用后，**490 题全量 v2 重跑**又暴露 11 个新 fail（包含此前因 prompt 口径未报的真实缺失前提），继续补齐 11 项（含 c25 TF/trap、c26 QA、c27 两题、c30 MC/SC、c31 SC、c32 MC、c36 TF/SC），再次复跑。
3. **最终 gate v2（`ch3-4-lean-gate-v2`，490 题）**：**pass 102 / pass_with_gaps 387 / needs_lean_formalization 1 / fail 0 / error 0**；`gateOk=true`，`gateStatus=pass_with_coverage_gaps`，`coverageComplete=false`；`auditGapItems=146`、`semanticGapItems=370`；required-hypothesis coverage expected 3504 / missing 8 / invalidEvidence 361。唯一 `needs_lean_formalization` 是 `c35::qb3::base2::tf`（leapfrog 启动/一致性，4.6 无 kernel-verified Lean 方程；属 coverage gap，不是已发现的题面 defect）。完整清单/报告：[lean-verification-ch3-4.md](lean-verification-ch3-4.md)、[ch3-4-lean-gate-summary.json](ch3-4-lean-gate-summary.json)；v1 历史见 [lean-verification-ch3-4-v1.md](lean-verification-ch3-4-v1.md)。
4. **因题面变化的回归**：`section-ch3-4-fix-eval-v1` 重评 4 题（c24 MC、c29 TF、c30 SC、c32 TF），`section-ch3-4-fix-eval-v2` 重评 8 题（c25 TF、c27 TF、c30 MC、c30 SC、c31 SC、c32 MC、c36 TF、c36 SC）；通过 `scripts/apply-ch3-4-fix-eval.js` 回写 `section-ch1-3-block-qa-eval-v1`、`section-ch4-block-qa-eval-v1`、`section-ch3-4-block-qa-eval-v1`、`section-ch1-4-13-16-block-qa-final-v1` 的结果与 summary。最终 Ch3–4：DS 242/294=82.3%（52 wrong），Qwen 219/294=74.5%（75 wrong）；全量 current：DS 1090/1341=81.3%（251 wrong），Qwen 934/1341=69.6%（407 wrong）。DS clean audit 再次通过：Ch3–4 52/52 model fault，full 251/251 model fault；Qwen 75/75 与 407/407 均确认 LLM error（unconfirmed=0）。
5. **最终单 DS 错题报告**：[ch3-4-ds-wrong-answer-report.md](ch3-4-ds-wrong-answer-report.md)（52 道 DS 错题；每题含原题/选项、DS 选择、DS reason 与审计归因）。

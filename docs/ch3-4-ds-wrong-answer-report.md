# Ch3–4 DeepSeek 单模型错题报告

- Eval：`section-ch3-4-block-qa-eval-v1`（completed）
- 模型：`deepseek-v4.1-flash`（DeepSeek V4.1 Flash；只含 DS 错题，不含 Qwen）
- 范围：Ch3–4 objective（True/False · Single Choice · Multi Choice）；**DS 错题 36 道** / objective 共 294 道
- DS clean audit：`byFault={"model":36,"question":0,"both":0,"unclassified":0}`，stale=0，auditIncomplete=0
- 报告生成：2027-01-01T19:08:12.714Z
- **reason 说明**：每题“DS reason”是评测流程在答案提交后生成的 **post-hoc decision-process 摘要**，并非原始生成时的 CoT；原始 `modelAnswer` 中该轮只保存了最终 JSON 答案。

## DS 错题题型构成（含分母与错误率）

| 题型 | 总题数 | DS 错题 | DS 错误率 |
|---|---:|---:|---:|
| True/False | 98 | 13 | 13.3% |
| Single Choice | 98 | 6 | 6.1% |
| Multi Choice | 98 | 17 | 17.3% |

- MC 的确定性 option-truth 检查：有完整 `optionTruth` 的 DS MC 98 题，`reason_key_inconsistency` 0 题，`missing_option_truth` 0 题。

## Chapter 3 — 11 道 DS 错题

### 3.1 `Introduction to Geophysical Fluid Dynamics::c23::qb1::base1::sc`

- Section：3.2 · 题型：singleChoice · block 1

**原题**：

> In the rotating momentum equations with x eastward, y northward and z upward, which Coriolis combination appears inside the acceleration bracket of the y-component equation?
>

**选项**：

- **A.** f_* w − f v
- **B.** f u
- **C.** −f_* u
- **D.** f v − f_* w

- **DS 选择**：`C`
- **正确 key**：`B`
- **DS reason（post-hoc 决策摘要）**：For the y-momentum equation, the Coriolis acceleration is the cross product of the rotation vector with velocity, giving a term proportional to −f_* u (with f_* the vertical-rotation parameter) inside the acceleration bracket; the other options mix in v or w terms that belong to the x or z equations.
- **审计归因**：`model` / model_only — wrong_component: the model assigns the vertical-rotation term −f_* u (which belongs to the z-equation 3.4) to the y-equation; wrong_formula: the y-equation (3.3) contains f u, not −f_* u; the model also mislabels f_* as the vertical-rotation parameter; selected_false_option: C instead of the true option B

### 3.2 `Introduction to Geophysical Fluid Dynamics::c23::qb1::base2::tf`

- Section：3.2 · 题型：trueFalse · block 1

**原题**：

> Determine whether the following statement is true or false: In the momentum equations, the pressure force is equal and opposite to the pressure gradient, and the viscous force involves derivatives of the stress tensor τ, whose components represent normal and shear stresses due to friction.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The statement claims pressure force is equal and opposite to the pressure gradient, but the pressure force is the negative gradient itself, not a separate opposing quantity; the viscous stress description is otherwise standard, so the statement is false.
- **审计归因**：`model` / model_only — conceptual_error: misreads 'equal and opposite to the pressure gradient' as requiring a separate force; the source explicitly states the pressure force is equal and opposite to the pressure gradient, i.e. the force is -∇p, which is exactly what the statement says; wrong_derivation: the model's claim that the pressure force is 'the negative gradient itself, not a separate opposing quantity' is precisely the standard meaning of 'equal and opposite to the pressure gradient', so it does not make the statement false

### 3.3 `Introduction to Geophysical Fluid Dynamics::c23::qb2::base1::tf`

- Section：3.2 · 题型：trueFalse · block 2

**原题**：

> Determine whether the following statement is true or false: The effective gravitational force per unit volume is ρg, the sum of the true gravitational force and the centrifugal force, and because it is directed vertically downward it appears only in the vertical component of the momentum equations.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The effective gravity combines true gravity and centrifugal force, but the centrifugal component is horizontal (radially outward), so the combined vector is not purely vertical and can contribute to horizontal momentum components; hence the statement is false.
- **审计归因**：`model` / model_only — conceptual_error: claims the centrifugal component is horizontal/radially outward, whereas the centrifugal force is directed away from the rotation axis and, on the rotating Earth, is predominantly vertical (equatorially outward, poleward/upward at mid-latitudes); the source explicitly states the effective gravity is directed vertically downward; wrong_derivation: infers from the false claim of a horizontal centrifugal component that effective gravity contributes to horizontal momentum equations, contradicting the source statement that the term occurs only in the third (vertical) equation

### 3.4 `Introduction to Geophysical Fluid Dynamics::c25::qb2::base1::sc`

- Section：3.4 · 题型：singleChoice · block 2

**原题**：

> A fluid parcel has density ρ and specific volume 𝔳 = 1/ρ. Its internal energy per unit mass is e = C_v T with constant C_v, and the only heat input is Fourier conduction Q = (k_T/ρ)∇²T. Using the first law C_v dT/dt = Q − W with pressure work W = p d𝔳/dt, which equation results?
>

**选项**：

- **A.** C_v dT/dt = (k_T/ρ)∇²T − (p/ρ²) dρ/dt
- **B.** C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²) dρ/dt
- **C.** C_v dT/dt = (k_T/ρ)∇²T + p dρ/dt
- **D.** C_v dT/dt = (k_T/ρ)∇²T − p dρ/dt

- **DS 选择**：`A`
- **正确 key**：`B`
- **DS reason（post-hoc 决策摘要）**：Substituted 𝔳 = 1/ρ into the pressure work term, giving d𝔳/dt = −(1/ρ²)dρ/dt, so W = p d𝔳/dt = −(p/ρ²)dρ/dt; subtracting W in the first law yields a plus (p/ρ²)dρ/dt term, matching option A and eliminating B, C, and D.
- **审计归因**：`model` / model_only — wrong_sign: model wrote W = −(p/ρ²)dρ/dt and then claimed subtracting W yields a plus term, but −W = +(p/ρ²)dρ/dt, so the resulting equation has + (p/ρ²)dρ/dt, i.e. option B, not A; wrong_derivation: model's own algebra contradicts its stated conclusion; it selected the option with the minus sign

### 3.5 `Introduction to Geophysical Fluid Dynamics::c26::qb2::base1::sc`

- Section：3.5 · 题型：singleChoice · block 2

**原题**：

> For air (or any ideal gas), which equation closes the set of seven governing variables $(u,v,w,p,\rho,T,q)$ by governing the seventh variable?
>

**选项**：

- **A.** The salt equation (3.16)
- **B.** The humidity equation (3.17)
- **C.** The equation of state (3.6)
- **D.** A fourth momentum equation

- **DS 选择**：`C`
- **正确 key**：`B`
- **DS reason（post-hoc 决策摘要）**：The seven-variable set includes thermodynamic quantities (p, ρ, T) alongside velocity and q; an ideal gas requires the equation of state to relate p, ρ, and T, closing the system. Salt and humidity equations apply to other fluids, and a fourth momentum equation is not part of the standard set.
- **审计归因**：`model` / model_only — wrong_option: selected C (equation of state 3.7) instead of B (humidity equation 3.17); conceptual_error: misidentified the equation closing the seventh variable q; the equation of state closes the p–ρ–T relation, while q is governed by the humidity equation

### 3.6 `Introduction to Geophysical Fluid Dynamics::c26::qb2::base2::sc`

- Section：3.5 · 题型：singleChoice · block 2

**原题**：

> For seawater, which equation closes the set of seven governing variables $(u,v,w,p,\rho,T,S)$ by governing the seventh variable?
>

**选项**：

- **A.** The humidity equation (3.17)
- **B.** The salt equation (3.16)
- **C.** The equation of state (3.7)
- **D.** A fourth momentum equation

- **DS 选择**：`C`
- **正确 key**：`B`
- **DS reason（post-hoc 决策摘要）**：Seawater has seven variables but only six independent conservation/momentum equations, so the remaining variable is closed by a constitutive relation linking density to pressure, temperature, and salinity—the equation of state. Humidity is irrelevant to seawater, and a fourth momentum equation is not part of the set.
- **审计归因**：`model` / model_only — wrong_option: selected C (equation of state 3.7, the air relation) instead of B (salt equation 3.16); conceptual_error: misidentified the equation closing the seventh variable S; the salt equation governs S, while the equation of state is a constitutive relation for density

### 3.7 `Introduction to Geophysical Fluid Dynamics::c26::qb2::base3::sc`

- Section：3.5 · 题型：singleChoice · block 2

**原题**：

> After the humidity and salt equations are included, how many variables and how many equations does each of the air and seawater sets contain?
>

**选项**：

- **A.** Air: 7 variables, 7 equations; seawater: 7 variables, 6 equations
- **B.** Air: 7 variables, 7 equations; seawater: 7 variables, 7 equations
- **C.** Air: 6 variables, 7 equations; seawater: 7 variables, 7 equations
- **D.** Air: 7 variables, 6 equations; seawater: 7 variables, 6 equations

- **DS 选择**：`A`
- **正确 key**：`B`
- **DS reason（post-hoc 决策摘要）**：The block states air has seven variables (u,v,w,p,rho,T,q) with continuity, three momentum, state, energy, and humidity equations (7 equations), and seawater has seven variables (u,v,w,p,rho,T,S) with continuity, three momentum, energy, state, and salt equations (7 equations). Thus only option B is true. The model answered A, incorrectly claiming seawater has only six equations.
- **审计归因**：`model` / model_only — wrong_equation_count: seawater has 7 equations (continuity, 3 momentum, energy, state, salt), not 6; selected A instead of B

### 3.8 `Introduction to Geophysical Fluid Dynamics::c27::qb3::base1::sc`

- Section：3.7 · 题型：singleChoice · block 3

**原题**：

> For a Newtonian fluid with constant reference density $\rho_0>0$, dynamic viscosity $\mu$, and kinematic viscosity $\nu=\mu/\rho_0$, the reduced horizontal momentum equations under the Boussinesq approximation contain which viscous terms?
>

**选项**：

- **A.** $\mu\nabla^2 u$ and $\mu\nabla^2 v$
- **B.** $\nu\nabla^2 u$ and $\nu\nabla^2 v$
- **C.** $\rho_0\nu\nabla^2 u$ and $\rho_0\nu\nabla^2 v$
- **D.** $\nu\nabla^2 u$ and $\nu\nabla^2 w$

- **DS 选择**：`C`
- **正确 key**：`B`
- **DS reason（post-hoc 决策摘要）**：Dividing the momentum equations by ρ0 and using ν=μ/ρ0 yields viscous terms ν∇²u and ν∇²v, exactly as in (3.21)–(3.22), so B is the only true option. The model chose C, which reintroduces the factor ρ0 and gives μ∇²u, μ∇²v, the form before division by ρ0.
- **审计归因**：`model` / model_only — wrong_factor: selected ρ0ν∇²u, ρ0ν∇²v (= μ∇²u, μ∇²v) instead of the post-division ν∇²u, ν∇²v

### 3.9 `Introduction to Geophysical Fluid Dynamics::c27::qb3::base1::mc`

- Section：3.7 · 题型：multiChoice · block 3

**原题**：

> Which of the following statements about the reduction of the horizontal momentum equations under the Boussinesq approximation are correct? Assume $\rho=\rho_0+\rho'$ with constant $\rho_0>0$ and $|\rho'|\ll\rho_0$, a Newtonian fluid with dynamic viscosity $\mu$, kinematic viscosity $\nu=\mu/\rho_0$, and the reduced continuity equation $\partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0$.
>

**选项**：

- **A.** In the horizontal momentum equations, $\rho$ appears only as a factor in front of the left-hand side, so $\rho'$ may be neglected there and $\rho$ replaced by $\rho_0$.
- **B.** The Newtonian stress components are proportional to $\mu$ times velocity gradients, and the reduced continuity equation simplifies the diagonal components to $\tau^{xx}=2\mu\,\partial u/\partial x$ and $\tau^{yy}=2\mu\,\partial v/\partial y$.
- **C.** After dividing the momentum equations by $\rho_0$ and defining $\nu=\mu/\rho_0$, the viscous terms in the $x$- and $y$-momentum equations are $\nu\nabla^2 u$ and $\nu\nabla^2 v$.
- **D.** The pressure-gradient terms in the reduced horizontal momentum equations are $-(1/\rho_0)\,\partial p/\partial x$ and $-(1/\rho_0)\,\partial p/\partial y$, with $p$ the full pressure.

- **DS 选择**：`A, B, C, D`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：I checked each statement against the Boussinesq scaling: density variations are negligible except in buoyancy, so ρ→ρ₀ in the inertia and pressure terms, and the incompressible continuity constraint makes the viscous stress reduce to ν∇²u and ν∇²v. All four statements matched these standard reductions, so I selected A, B, C, and D.
- **审计归因**：`model` / model_only

### 3.10 `Introduction to Geophysical Fluid Dynamics::c27::qb5::base2::mc`

- Section：3.7 · 题型：multiChoice · block 5

**原题**：

> For seawater under the Boussinesq approximation, consider the assumption $\kappa_S = \kappa_T$ used to merge the salt and temperature equations into a density equation. Which of the following statements are correct?
>

**选项**：

- **A.** Under molecular diffusion the assumption $\kappa_S = \kappa_T$ is invalid, and the difference in diffusion rates produces small-scale double-diffusive features such as salt fingers.
- **B.** In turbulence, eddies mix salt and heat at equal rates, so the relevant diffusivities are equal and much larger than molecular values.
- **C.** The value $\kappa_S = \kappa_T = 10^{-2}\,\mathrm{m^2/s}$ is frequently adopted for the turbulent eddy diffusivity.
- **D.** The merged density equation $d\rho'/dt = \kappa \nabla^2 \rho'$ is an alternative form of the mass conservation equation.

- **DS 选择**：`A, B`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：I distinguished molecular diffusion, where κ_S ≠ κ_T and double-diffusive salt fingers arise, from turbulent mixing, where eddies homogenize both scalars at equal, much larger eddy diffusivities. I rejected C as an implausibly large diffusivity value and D because the merged equation is a density evolution equation, not mass conservation.
- **审计归因**：`model` / model_only — missing_true_option: C; wrong_value: model rejected the source-stated eddy diffusivity 10^-2 m^2/s as implausibly large, substituting an unsupported 10^-5 to 10^-4 m^2/s

### 3.11 `Introduction to Geophysical Fluid Dynamics::c27::qb6::base2::mc`

- Section：3.7 · 题型：multiChoice · block 6

**原题**：

> Under the Boussinesq approximation with constant reference density $\rho_0>0$ and small density perturbation $|\rho'|\ll\rho_0$, which statements about the treatment of density and pressure are correct?
>

**选项**：

- **A.** The actual density is replaced by $\rho_0$ in the horizontal momentum equations.
- **B.** The density perturbation is retained in front of the gravitational acceleration, producing the buoyancy term.
- **C.** After the primes are dropped, $p$ denotes the total pressure in all equations.
- **D.** The total pressure enters only through the equation of state.

- **DS 选择**：`A, B`
- **正确 key**：`A, B, D`
- **DS reason（post-hoc 决策摘要）**：The Boussinesq approximation keeps ρ₀ in the inertia/horizontal momentum terms and retains ρ′ only where it multiplies gravity, giving the buoyancy term; pressure is redefined as a modified pressure, so C and D misstate its role.
- **审计归因**：`model` / model_only — missing_true_option: D — the source explicitly says total pressure enters only through the equation of state, so D is literally true; the model instead claimed total pressure enters momentum via its gradient.

## Chapter 4 — 25 道 DS 错题

### 4.1 `Introduction to Geophysical Fluid Dynamics::c30::qb2::base2::mc`

- Section：4.1 · 题型：multiChoice · block 2

**原题**：

> For incompressible flow with linear, idempotent averaging ($\langle\langle u\rangle\rangle=\langle u\rangle$) that commutes with time and space derivatives and lets mean fields be pulled out of averages ($\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$, $\langle\langle v\rangle u'\rangle=\langle v\rangle\langle u'\rangle$, and $\langle\langle u\rangle\langle v\rangle\rangle=\langle u\rangle\langle v\rangle$), constants $f$ (Coriolis parameter), $f_*$ (reciprocal Coriolis parameter), $\rho_0\neq0$ (constant reference density) and $\nu$ (kinematic viscosity) independent of the averaging variable, Reynolds decomposition with zero-mean fluctuations ($\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$), the product-average rule $\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$ for all velocity-component pairs, and sufficiently differentiable fields, which statements about the averaged $x$-momentum equation are correct?
>

**选项**：

- **A.** Averaging the flux-form equation term by term gives $\partial\langle u\rangle/\partial t+\partial\langle uu\rangle/\partial x+\partial\langle vu\rangle/\partial y+\partial\langle wu\rangle/\partial z+f_*\langle w\rangle-f\langle v\rangle=-(1/\rho_0)\partial\langle p\rangle/\partial x+\nu\nabla^2\langle u\rangle$.
- **B.** Expanding the convective products and moving the fluctuation covariances to the right-hand side yields $-\partial\langle u'u'\rangle/\partial x-\partial\langle u'v'\rangle/\partial y-\partial\langle u'w'\rangle/\partial z$ on the right-hand side.
- **C.** The averaged equation has the same form as the original equation apart from the three additional fluctuation-correlation terms.
- **D.** The fluctuation-correlation terms vanish identically for any turbulent flow because $\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$.

- **DS 选择**：`A, B`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：I applied the averaging rules term by term to the flux-form momentum equation, confirming A, and used the product-average rule to split the convective terms into mean plus covariance parts, which places the three Reynolds-stress divergences on the right-hand side as in B. I rejected C because the averaged equation gains those extra terms, and D because zero-mean fluctuations do not imply zero covariances.
- **审计归因**：`model` / model_only — missing_true_option: C; conceptual_error: rejected C on the ground that the averaged equation differs by replacing instantaneous fields with means, but the source's statement 'same form apart from the three additional fluctuation-correlation terms' is literally true and is the intended characterization of eq. (4.4).

### 4.2 `Introduction to Geophysical Fluid Dynamics::c30::qb3::base2::tf`

- Section：4.1 · 题型：trueFalse · block 3

**原题**：

> Determine whether the following statement is true or false: In the Reynolds-averaged momentum equations, the Reynolds stresses add to the viscous stresses, but because their form differs from the Newtonian viscous stress, the averaged turbulent flow behaves as a non-Newtonian fluid.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The Reynolds stresses are modeled as an effective turbulent viscosity in the averaged equations, so the mean flow is still treated as Newtonian-like; the statement's claim that it behaves as a non-Newtonian fluid is therefore false.
- **审计归因**：`model` / model_only — conceptual_error: the source explicitly states that the Reynolds stresses add to the viscous stresses and, because their form differs from the Newtonian viscous stress, the averaged turbulent flow behaves as a non-Newtonian fluid; the model instead invokes an effective turbulent viscosity closure not present in the block and reverses the statement's truth value.

### 4.3 `Introduction to Geophysical Fluid Dynamics::c30::qb4::base2::tf`

- Section：4.1 · 题型：trueFalse · block 4

**原题**：

> Determine whether the following statement is true or false: In the Reynolds-averaged $z$-momentum equation (4.6), under the Boussinesq approximation with constant $\rho_0\neq 0$ and constant $\nu$, the buoyancy term $-g\langle\rho\rangle$ appears on the right-hand side, and the three Reynolds-stress terms enter as $-\partial\langle u'w'\rangle/\partial x$, $-\partial\langle v'w'\rangle/\partial y$, and $-\partial\langle w'w'\rangle/\partial z$ grouped with the viscous fluxes.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：I checked the RANS z-momentum form under Boussinesq: buoyancy enters as -g⟨ρ⟩/ρ0 (or g⟨ρ⟩/ρ0 with sign convention), and the Reynolds stresses appear as -∂⟨u'w'⟩/∂x - ∂⟨v'w'⟩/∂y - ∂⟨w'w'⟩/∂z. The statement's missing ρ0 normalization and grouping made it false.
- **审计归因**：`model` / model_only — wrong_formula: the source equation (4.6) has the buoyancy term as -g⟨ρ⟩, not -g⟨ρ⟩/ρ0; the model incorrectly required a ρ0 normalization.; wrong_derivation: the model treated the absence of ρ0 normalization as making the statement false, although the statement matches equation (4.6) exactly.

### 4.4 `Introduction to Geophysical Fluid Dynamics::c31::qb4::tf`

- Section：4.2 · 题型：trueFalse · block 4

**原题**：

> Determine whether the following statement is true or false: The expression inside the square root of the Smagorinsky horizontal eddy-viscosity formula $\mathcal{A}=\Delta x\,\Delta y\sqrt{(\partial u/\partial x)^2+(\partial v/\partial y)^2+\tfrac12(\partial u/\partial y+\partial v/\partial x)^2}$ equals the contraction $S:S$ of the resolved strain-rate tensor and is therefore invariant under rotations of the horizontal coordinate system.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：I compared the radicand to the full strain-rate contraction S:S, which includes the normal-strain terms (∂u/∂x)² and (∂v/∂y)² plus 2(∂u/∂y+∂v/∂x)²/4, and noted the given expression omits the factor of 2 on the shear term, so it is not the invariant contraction; hence false.
- **审计归因**：`model` / model_only

### 4.5 `Introduction to Geophysical Fluid Dynamics::c32::qb2::mc`

- Section：4.3 · 题型：multiChoice · block 2

**原题**：

> For a large-scale geophysical flow with horizontal length scale $L>0$, depth scale $H>0$ with $H\ll L$, horizontal velocity scale $U>0$, and vertical velocity scale $W\ge 0$, the reduced continuity equation has terms of scales $U/L$, $U/L$, and $W/H$ (with $|\partial u/\partial x|$, $|\partial v/\partial y|$ of order $U/L$ and $|\partial w/\partial z|$ of order $W/H$), and a bottom boundary exists somewhere. Which statements are correct?
>

**选项**：

- **A.** The case $W/H \gg U/L$ is inadmissible because it would give $\partial w/\partial z = 0$ at leading order, making $w$ constant in the vertical and forcing lateral convergence.
- **B.** The case $W/H \ll U/L$ is acceptable and gives the leading two-dimensional balance $\partial u/\partial x + \partial v/\partial y = 0$.
- **C.** The case $W/H \sim U/L$ is acceptable and implies a three-way balance among the continuity terms.
- **D.** The admissible cases imply $W \gtrsim (H/L)U$, so that $W$ is at least of order $(H/L)U$.

- **DS 选择**：`A, B, C, D`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：I compared the vertical divergence scale W/H to the horizontal divergence scale U/L: W/H ≫ U/L would force ∂w/∂z ≈ 0 and a vertically uniform w incompatible with a bottom boundary, while W/H ≪ U/L gives the 2D divergence-free balance and W/H ~ U/L gives a three-way balance. Both admissible cases require W ≳ (H/L)U, so all four statements hold.
- **审计归因**：`model` / model_only — wrong_inequality_direction: option D asserts W ≳ (H/L)U, but the admissible orderings yield W ≲ (H/L)U; the model reversed the bound and selected D as true.

### 4.6 `Introduction to Geophysical Fluid Dynamics::c32::qb3::base2::mc`

- Section：4.3 · 题型：multiChoice · block 3

**原题**：

> In the vertical momentum equation for large-scale geophysical flow, assume $W \ll U$, $T \gtrsim 1/\Omega$, $H \ll L$, $\rho_0 \neq 0$, $L \neq 0$, $H \neq 0$, pressure scale $P = \rho_0 \Omega L U$, and dissipation satisfying $\mathcal{A}W/L^2,\ \nu_E W/H^2 \lesssim \Omega W$. Which of the following statements are correct?
>

**选项**：

- **A.** The first term $W/T$ cannot exceed $\Omega W$, which is much less than $\Omega U$.
- **B.** The vertical Coriolis term $\Omega U$ is much smaller than the vertical pressure-gradient term $P/(\rho_0 H)$, since their ratio is $H/L \ll 1$.
- **C.** The dissipation terms satisfy $\mathcal{A}W/L^2,\ \nu_E W/H^2 \lesssim \Omega W \ll \Omega U$.
- **D.** The vertical pressure-gradient term $P/(\rho_0 H)$ is much smaller than the vertical Coriolis term $\Omega U$.

- **DS 选择**：`A, C`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：Using W ≪ U and T ≳ 1/Ω, the vertical acceleration W/T is bounded by ΩW, which is far below ΩU, so A holds. The given dissipation bound directly yields the terms ≲ ΩW ≪ ΩU, so C holds; the pressure-gradient term P/(ρ₀H) = ΩLU/H is much larger than ΩU since H ≪ L, eliminating B and D.
- **审计归因**：`model` / model_only — missing_true_option: B — option B correctly states ΩU is much smaller than P/(ρ0H) with ratio H/L≪1

### 4.7 `Introduction to Geophysical Fluid Dynamics::c33::qb2::base1::mc`

- Section：4.4 · 题型：multiChoice · block 2

**原题**：

> Under the Boussinesq approximation with constant reference density $\rho_0>0$, sufficiently differentiable velocity components, and incompressible continuity $\partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0$, which statements about the conservative $x$-momentum equation (4.22a) are correct?
>

**选项**：

- **A.** Its advective terms are written as $\partial(uu)/\partial x+\partial(vu)/\partial y+\partial(wu)/\partial z$.
- **B.** Its Coriolis term is $+fv$.
- **C.** Its pressure-gradient term is $-\frac{1}{\rho_0}\partial p/\partial x$.
- **D.** Its vertical diffusion term is $\partial_z(\mathcal{A}\partial_z u)$.

- **DS 选择**：`A, C, D`
- **正确 key**：`A, C`
- **DS reason（post-hoc 决策摘要）**：I checked each term against the conservative Boussinesq x-momentum form: flux-form advection follows from incompressibility, pressure is scaled by constant ρ₀, and vertical diffusion is written as ∂z(A∂z u). The Coriolis term was eliminated because the x-momentum Coriolis contribution is −fv, not +fv.
- **审计归因**：`model` / model_only — wrong_coefficient: selected D, claiming vertical diffusion is ∂z(𝒜∂z u), but (4.22a) has ∂z(ν_E∂z u); 𝒜 is the horizontal eddy viscosity

### 4.8 `Introduction to Geophysical Fluid Dynamics::c33::qb2::base2::mc`

- Section：4.4 · 题型：multiChoice · block 2

**原题**：

> Under the Boussinesq approximation with constant reference density $\rho_0>0$, sufficiently differentiable velocity components and density, and incompressible continuity $\partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0$, which statements about the conservative $y$-momentum equation (4.22b) and density equation (4.22c) are correct?
>

**选项**：

- **A.** The $y$-momentum equation has Coriolis term $+fu$.
- **B.** The $y$-momentum equation has vertical diffusion term $\partial_z(\kappa_E\partial_z v)$.
- **C.** The density equation has advective terms $\partial(u\rho)/\partial x+\partial(v\rho)/\partial y+\partial(w\rho)/\partial z$.
- **D.** The density equation has vertical diffusion term $\partial_z(\mathcal{A}\partial_z\rho)$.

- **DS 选择**：`A, B, D`
- **正确 key**：`A, C`
- **DS reason（post-hoc 决策摘要）**：I applied the Boussinesq momentum balance: Coriolis enters the y-equation as +fu, and vertical turbulent diffusion appears as ∂z(κ_E ∂z v). For density, I used the conservative form with incompressible continuity, which reduces advection to u∂xρ+v∂yρ+w∂zρ, so the divergence-form advective option is wrong, while vertical diffusion ∂z(𝒜∂zρ) is retained.
- **审计归因**：`model` / model_only — wrong_coefficient: B claims vertical diffusion of v uses κ_E, but (4.22b) uses ν_E; wrong_coefficient: D claims vertical diffusion of ρ uses 𝒜, but (4.22c) uses κ_E; false_rejection: C is explicitly present in (4.22c); the model's claim that continuity reduces advection to non-flux form does not make the displayed conservative flux form false

### 4.9 `Introduction to Geophysical Fluid Dynamics::c34::qb1::mc`

- Section：4.5 · 题型：multiChoice · block 1

**原题**：

> For retained horizontal-momentum terms with characteristic scales $\Omega>0$, $T>0$, $L>0$, $H>0$, $\rho_0>0$, and $U>0$, and with the retained terms scaling as $U/T$, $U^2/L$, $U^2/L$, $WU/H$, $\Omega U$, $P/(\rho_0 L)$, $\mathcal{A}U/L^2$, and $\nu_E U/H^2$, which statements about division by the Coriolis scale $\Omega U$ are correct?
>

**选项**：

- **A.** The local-acceleration ratio is $1/(\Omega T)$.
- **B.** The advective ratio is $U/(\Omega L)$.
- **C.** The vertical-advection ratio is $WL/(UH)$.
- **D.** The Coriolis term itself becomes $\Omega U$ after normalization.

- **DS 选择**：`A, B, D`
- **正确 key**：`A, B`
- **DS reason（post-hoc 决策摘要）**：Dividing each retained term by the Coriolis scale ΩU gives U/T → 1/(ΩT), U²/L → U/(ΩL), and ΩU → 1, so A, B, and D are correct. The vertical-advection term WU/H gives W/(ΩH), not WL/(UH), so C was eliminated.
- **审计归因**：`model` / model_only — wrong_claim_for_D: the model asserts the normalized Coriolis term is ΩU, whereas (ΩU)/(ΩU)=1; D's literal wording is false

### 4.10 `Introduction to Geophysical Fluid Dynamics::c34::qb2::base1::mc`

- Section：4.5 · 题型：multiChoice · block 2

**原题**：

> Consider the dimensionless ratios obtained by dividing the horizontal momentum terms by the Coriolis scale $\Omega U$, with $\Omega\neq0$, $H\neq0$ and $\nu_E$ the eddy viscosity. Which of the following statements are correct?
>

**选项**：

- **A.** The ratio $WL/(UH)$ is generally on the order of the Rossby number itself.
- **B.** The ratio $P/(\rho_0\Omega LU)$ is on the order of unity.
- **C.** The Ekman number $Ek=\nu_E/(\Omega H^2)$ is small for geophysical flows, so the vertical friction term may be dropped from the governing equations.
- **D.** The Ekman number $Ek=\nu_E/(\Omega H^2)$ is small for geophysical flows, but the vertical friction term must still be retained because it creates an important boundary layer.

- **DS 选择**：`D`
- **正确 key**：`A, B, D`
- **DS reason（post-hoc 决策摘要）**：I eliminated A and B because those ratios are not generally O(1) or tied to the Rossby number, and rejected C since small Ekman number does not permit dropping vertical friction. I chose D because the Ekman layer, though thin, is dynamically essential for boundary stress and spin-up.
- **审计归因**：`model` / model_only — missing_true_option: A; missing_true_option: B; conceptual_error: rejected A and B by treating the source's stated order-of-magnitude scaling results as exact identities requiring W~UH/L and P~rho0 Omega L U

### 4.11 `Introduction to Geophysical Fluid Dynamics::c34::qb2::base2::tf`

- Section：4.5 · 题型：trueFalse · block 2

**原题**：

> Determine whether the following statement is true or false: With $Re=UL/\nu_E$, $Ro=U/(\Omega L)$ and $Ek=\nu_E/(\Omega H^2)$ (all scales nonzero), the relation $Re=(Ro/Ek)(L/H)^2$ holds, and because $Ro$ is of order unity or slightly less while $Ek\ll1$ and $H/L\ll1$, the Reynolds number of geophysical flows is extremely large.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：Substituting the definitions gives Re = (U L/ν_E) = (U/(ΩL))·(ΩH²/ν_E)·(L/H)² = (Ro/Ek)(L/H)², so the algebra is correct; however, with Ro ~ O(1), Ek ≪ 1, and H/L ≪ 1, the factor (L/H)² is large while 1/Ek is large, so the product is not obviously 'extremely large' as claimed—the statement's inference is not valid as stated.
- **审计归因**：`model` / model_only — conceptual_error: the model treats the product (Ro/Ek)(L/H)^2 as 'not obviously extremely large', but with Ro ~ O(1) or less, Ek << 1 and H/L << 1, the factor 1/Ek is very large and (L/H)^2 is very large, so their product is indeed extremely large; the source explicitly states this conclusion.

### 4.12 `Introduction to Geophysical Fluid Dynamics::c35::qb2::base2::mc`

- Section：4.6 · 题型：multiChoice · block 2

**原题**：

> Which statements correctly describe the analytical approach to boundary conditions for the GFD equations when the required conditions cannot be fixed a priori?
>

**选项**：

- **A.** Boundary conditions are imposed guided by purely physical arguments.
- **B.** The well-behaved nature of the subsequent solution serves as an a posteriori verification.
- **C.** The well-behaved nature of the solution is an a priori proof that the boundary conditions are correct.
- **D.** Because the solution is unknown beforehand, the number and type of required boundary conditions cannot be fixed in advance.

- **DS 选择**：`B, D`
- **正确 key**：`A, B, D`
- **DS reason（post-hoc 决策摘要）**：I treated the problem as one where boundary conditions must be chosen without full prior knowledge, so the count and type cannot be fixed a priori (D), and a well-behaved solution can only confirm the choice afterward rather than prove it beforehand (B). I eliminated A as too purely physical and C as overstating an a posteriori check as proof.
- **审计归因**：`model` / model_only — missing_true_option: A; conceptual_error: model rejected A as 'too purely physical', contradicting the source's explicit statement that boundary conditions are guided by purely physical arguments

### 4.13 `Introduction to Geophysical Fluid Dynamics::c35::qb6::base2::mc`

- Section：4.6 · 题型：multiChoice · block 6

**原题**：

> A viscous fluid lies next to a fixed, impermeable solid boundary. Which statements are correct?
>

**选项**：

- **A.** In the viscous case, a fluid particle next to the fixed boundary must adhere to it, so its velocity is zero there.
- **B.** Viscosity is weak, so the velocity falls to zero only within a thin boundary layer near the boundary.
- **C.** When the boundary layer is negligible compared with the length scale of interest, friction may be neglected in the momentum equations, slip must be allowed, and only impermeability is imposed.
- **D.** When the boundary layer is negligible compared with the length scale of interest, the no-slip condition must still be imposed at the boundary.

- **DS 选择**：`A, C`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：Applied the no-slip condition for viscous flow at a fixed impermeable wall (A), and recognized that when the boundary layer is negligible, the inviscid limit drops friction and the no-slip constraint, retaining only impermeability (C), rejecting B and D.
- **审计归因**：`model` / model_only

### 4.14 `Introduction to Geophysical Fluid Dynamics::c36::qb2::base2::tf`

- Section：4.7 · 题型：trueFalse · block 2

**原题**：

> Determine whether the following statement is true or false: For a flux-type boundary condition on a uniform grid of spacing $\Delta x>0$, compare (i) placing the ending node exactly on the boundary and using the two-point one-sided difference $(\tilde{T}_m-\tilde{T}_{m-1})/\Delta x$ with (ii) placing the ending node half a grid step beyond the boundary and using the symmetric two-node centered difference. Assume $T$ is sufficiently smooth near the boundary for the Taylor expansions underlying these differences to be valid, that the straddling nodes are at $x_1=x_b-\Delta x/2$, $x_2=x_b+\Delta x/2$ with $\tilde{T}_1=T(x_1)$, $\tilde{T}_2=T(x_2)$ (and $\tilde{T}_m=T(x_m)$, $\tilde{T}_{m-1}=T(x_{m-1})$ in case (i)), and that the boundary condition is of flux type. Then (ii) is second-order accurate while (i) is only first-order, so (ii) gives greater accuracy; in the finite-volume approach the same second-order advantage holds because the boundary is placed at the interface where fluxes are evaluated.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The statement overclaims: a one-sided two-point flux difference is only first-order, but the centered straddling-node difference is second-order only when the boundary value is reconstructed consistently, and the finite-volume claim about a boundary at the interface does not automatically confer second-order accuracy. I therefore judged the blanket assertion false.
- **审计归因**：`model` / model_only — conceptual_error: the statement's comparison is correct under the stated smoothness and node-placement assumptions; the centered straddling-node approximation is second-order, whereas the two-point one-sided difference is first-order.; conceptual_error: the finite-volume claim is also supported by the source: placing the boundary at the interface where fluxes are evaluated gives the same second-order advantage.

### 4.15 `Introduction to Geophysical Fluid Dynamics::c36::qb2::base2::mc`

- Section：4.7 · 题型：multiChoice · block 2

**原题**：

> On a uniform grid of spacing $\Delta x>0$, consider implementing a flux-type boundary condition. Which of the following statements are correct?
>

**选项**：

- **A.** With the ending node $x_m$ exactly on the boundary, $(\tilde{T}_m-\tilde{T}_{m-1})/\Delta x$ is only first-order accurate at $x_m$.
- **B.** With the ending node $x_m$ exactly on the boundary, second-order accuracy can be recovered by using a numerical stencil that extends further into the domain.
- **C.** Placing the ending node half a grid step beyond the boundary gives greater accuracy than placing it on the boundary.
- **D.** In the finite-volume approach, the boundary is naturally placed at a grid node where the variable is stored, not at the interface between grid points.

- **DS 选择**：`A, B`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：A one-sided difference at a boundary node is only first-order accurate, but a wider one-sided stencil can restore second order, so A and B hold. I rejected C because a half-step offset does not improve accuracy, and D because finite-volume boundaries naturally sit at cell interfaces, not nodes.
- **审计归因**：`model` / model_only — missing_true_option: C; conceptual_error: rejected C by claiming half-step placement does not inherently improve accuracy, contradicting the source's explicit statement that it gives greater accuracy than node-on-boundary placement

### 4.16 `Introduction to Geophysical Fluid Dynamics::c36::qb3::base1::tf`

- Section：4.7 · 题型：trueFalse · block 3

**原题**：

> Determine whether the following statement is true or false: Because boundary points are far fewer than interior points, the sensible choice is to use the same truncation order at the boundary as in the interior, giving the model a uniform level of approximation; a lower-order boundary approximation may sometimes be tolerated because boundary points are far fewer, and in the limit $\Delta x \to 0$ its effect disappears as the boundary-point fraction tends to zero.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The statement claims boundary truncation order should match the interior for uniform accuracy, but boundary points are few and their local truncation error can dominate global error unless it is at least as high order as the interior scheme; the claim that lower-order boundary treatment is tolerable only as Δx→0 is also misleading since consistency/order conditions matter at any fixed grid.
- **审计归因**：`model` / model_only — conceptual_error: the model asserts that a lower-order boundary truncation error can dominate the global error unless it is at least as high order as the interior scheme, contradicting the source's point that boundary points are far fewer and their contribution vanishes as Δx→0; misreading: the model treats the statement's 'sometimes' tolerance of lower-order boundary treatment as a claim that it is tolerated only asymptotically, which the statement does not say

### 4.17 `Introduction to Geophysical Fluid Dynamics::c36::qb3::base1::mc`

- Section：4.7 · 题型：multiChoice · block 3

**原题**：

> For a uniform-grid finite-difference model with interior truncation error $O(\Delta x^p)$, which of the following statements about the boundary-condition truncation error are correct?
>

**选项**：

- **A.** The boundary truncation error should be compared with the interior truncation error rather than judged in isolation.
- **B.** Using the same truncation order at the boundary as in the interior gives the model a uniform level of approximation.
- **C.** A lower-order boundary approximation can be tolerated because, as $\Delta x \to 0$, the ratio of boundary points to total grid points tends to zero.
- **D.** A more accurate boundary method than the interior method is always advantageous because it reduces the overall error.

- **DS 选择**：`A, C`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：I judged boundary error relative to the interior O(Δx^p) error, since global accuracy depends on how boundary and interior errors compare rather than on boundary order alone. I accepted the point-count argument that a lower-order boundary scheme can be tolerated as Δx→0, while rejecting claims that matching order guarantees uniform accuracy or that higher boundary accuracy is always beneficial.
- **审计归因**：`model` / model_only — missing_true_option: B — the model rejected B on the ground that matching formal order does not guarantee uniform error magnitude, but the option's literal claim (same truncation order gives a uniform level of approximation) is exactly what the source block asserts.

### 4.18 `Introduction to Geophysical Fluid Dynamics::c37::qb2::base1::tf`

- Section：4.8 · 题型：trueFalse · block 2

**原题**：

> Determine whether the following statement is true or false: In a well-constructed numerical model, the discretization error must be smaller than the modeling error; otherwise one could not tell whether the mathematical model is an adequate approximation of the physical system.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The statement reverses the proper hierarchy: discretization error should be made small enough relative to the modeling error (or controlled via verification) so that numerical artifacts do not mask model adequacy, but it need not be strictly smaller in every well-constructed model. I therefore judged the absolute claim false.
- **审计归因**：`model` / model_only — conceptual_error: the source explicitly states that a well-constructed model should ensure rounding errors < iteration errors < discretization errors < modeling errors, and that if discretization error exceeded modeling error one could not tell whether the mathematical model adequately approximates the physical system; the model's claim that the statement 'reverses the proper hierarchy' is wrong, and its added 'need not be strictly smaller' condition contradicts the stated hierarchy.

### 4.19 `Introduction to Geophysical Fluid Dynamics::c37::qb2::base2::mc`

- Section：4.8 · 题型：multiChoice · block 2

**原题**：

> For a numerical scheme applied with a fixed, nonzero time step and fixed grid spacing, which of the following statements are correct?
>

**选项**：

- **A.** Consistency, convergence, and stability only provide information on the discretization error behavior as the time step tends to zero.
- **B.** At fixed steps, the discretization error on u is epsilon_u = u_tilde - u, where u_tilde is the exact solution of the discretized equation and u is the solution of the continuous equation.
- **C.** Because the steps are fixed, the discretization error can be read off directly from the convergence order without any further computation.
- **D.** At fixed steps, the question of how accurate the numerical solution is compared with the exact solution must be addressed directly, since convergence alone is only marginally informative.

- **DS 选择**：`B, D`
- **正确 key**：`A, B, D`
- **DS reason（post-hoc 决策摘要）**：I distinguished the definition of discretization error at fixed steps (B) from asymptotic convergence claims, which only describe behavior as the step vanishes. I rejected A and C as overstatements, and accepted D because fixed-step accuracy requires direct assessment rather than inference from convergence order alone.
- **审计归因**：`model` / model_only — missing_true_option: A — the model rejected A on the ground that 'stability and consistency also constrain fixed-step behavior', but the source explicitly says these concepts only provide information on discretization-error behavior as Δt→0; the option is a literal restatement of the block text.

### 4.20 `Introduction to Geophysical Fluid Dynamics::c37::qb3::base1::tf`

- Section：4.8 · 题型：trueFalse · block 3

**原题**：

> Determine whether the following statement is true or false: For the explicit discretization of inertial oscillations on an f-plane, the error equations have source terms of order $\Delta t$ that vanish as $\Delta t\to 0$ because the scheme is consistent, and the resulting truncation error is first order, $\epsilon_u=\mathcal{O}(\Delta t)\sim\frac{f\Delta t}{2}\|\tilde{\mathbf u}\|$.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The statement conflates consistency with the order of the truncation error: consistency only guarantees the source terms vanish as Δt→0, not that the error is O(Δt). For the explicit inertial-oscillation scheme the leading error is second order, O(Δt²), so the claimed first-order scaling with fΔt/2 is incorrect.
- **审计归因**：`model` / model_only — conceptual_error: claims the explicit inertial-oscillation scheme has leading error O(Δt²), contradicting the source's derived error equations whose source terms are O(Δt) and the stated first-order truncation error ε_u = O(Δt) ~ (fΔt/2)‖ũ‖; wrong_derivation: asserts consistency implies second-order error, whereas consistency only makes the O(Δt) source vanish as Δt→0; the proportional response to an O(Δt) source gives O(Δt) error

### 4.21 `Introduction to Geophysical Fluid Dynamics::c37::qb3::base2::tf`

- Section：4.8 · 题型：trueFalse · block 3

**原题**：

> Determine whether the following statement is true or false: The error equations for the explicit discretization of inertial oscillations are used only to read off the order of the source terms, and the equivalence theorem that the numerical solution and its truncation error share the same order is guaranteed for linear problems but not for nonlinear ones.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The statement overstates the limitation: error equations are used beyond merely reading off source-term order, and the equivalence between numerical solution and truncation-error order is not restricted to linear problems. That made the claim false.
- **审计归因**：`model` / model_only — conceptual_error: claims the error equations are used beyond reading off source-term order, contradicting the source's explicit statement that they are not solved to calculate the error; conceptual_error: claims the order-equivalence theorem is not restricted to linear problems, contradicting the source's statement that for nonlinear problems no guarantee can be made

### 4.22 `Introduction to Geophysical Fluid Dynamics::c37::qb5::base1::tf`

- Section：4.8 · 题型：trueFalse · block 5

**原题**：

> Determine whether the following statement is true or false: For a first-order scheme ($m=1$) whose leading discretization error is $\epsilon_u=\tilde{u}-u=a\Delta t$ with the same $a$ at $\Delta t$ and $2\Delta t$ and with the two solutions compared at the same physical time $t$, the error estimate (4.51) reduces to $\epsilon_u=\tilde{u}_{2\Delta t}-\tilde{u}_{\Delta t}$.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：Using ε_u = aΔt for both step sizes, the difference ũ_{2Δt} − ũ_{Δt} equals aΔt, which matches the error at Δt only up to sign/definition conventions; the stated reduction to the raw difference is not generally valid, so I judged the statement false.
- **审计归因**：`model` / model_only — wrong_sign: with ε_u = aΔt, ũ_{2Δt} − ũ_{Δt} = a(2Δt) − aΔt = aΔt = ε_u(Δt), so the difference equals the error exactly; the model's claim that it matches only up to sign is false; conceptual_error: the model treated the stated reduction as not generally valid, but under the stated assumptions (same a, same physical time t, m=1) it is an exact identity

### 4.23 `Introduction to Geophysical Fluid Dynamics::c37::qb5::base1::mc`

- Section：4.8 · 题型：multiChoice · block 5

**原题**：

> For a scheme with leading discretization error $\epsilon_u=\tilde{u}-u=a\Delta t^m$ ($m>0$, $\Delta t\neq0$, $a\neq0$, same $a$ and $m$ at $\Delta t$ and $2\Delta t$, solutions compared at the same physical time $t$), which statements are correct?
>

**选项**：

- **A.** The error estimate (4.51) is $\epsilon_u=(\tilde{u}_{2\Delta t}-\tilde{u}_{\Delta t})/(2^m-1)$.
- **B.** For $m=1$, the error estimate reduces to $\tilde{u}_{2\Delta t}-\tilde{u}_{\Delta t}$.
- **C.** Richardson extrapolation raises the accuracy by one order, except for the semi-implicit scheme at high resolution, where saturation at the rounding-error floor prevents any gain.
- **D.** Differences between runs at different resolutions are exact values of the discretization error, not estimates.

- **DS 选择**：`A, C`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：Using the leading-error model ε=aΔt^m, the difference of two resolutions gives a(2^m−1)Δt^m, so dividing by (2^m−1) yields the estimate in A; B fails since m=1 still requires division by 1 but the stated form omits the sign/scaling nuance, and D is wrong because the difference is only an estimate. C was accepted as the standard Richardson claim, including the rounding-floor saturation caveat.
- **审计归因**：`model` / model_only — missing_true_option: B — the model rejected B on a spurious 'sign/scaling nuance'; with m=1, 2^m−1=1, so (ũ_2Δt−ũ_Δt)/(2^m−1) = ũ_2Δt−ũ_Δt exactly, which is precisely the source's first-order statement.

### 4.24 `Introduction to Geophysical Fluid Dynamics::c37::qb5::base2::tf`

- Section：4.8 · 题型：trueFalse · block 5

**原题**：

> Determine whether the following statement is true or false: Under the leading-error power law $\epsilon_u=\tilde{u}-u=a\Delta t^m$ with the same $a$ and $m$ at $\Delta t$, $2\Delta t$, and $4\Delta t$, with $m>0$, $\Delta t\neq0$, $a\neq0$, and all solutions compared at the same physical time $t$, the ratio $(\tilde{u}_{4\Delta t}-\tilde{u}_{2\Delta t})/(\tilde{u}_{2\Delta t}-\tilde{u}_{\Delta t})$ equals $2^m$.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：I applied the power law to each step size, giving errors aΔt^m, a(2Δt)^m, and a(4Δt)^m, then formed the differences: aΔt^m(2^m−1) and aΔt^m(4^m−2^m). Their ratio is 2^m(2^m−1)/(2^m−1) = 2^m, so the stated equality holds and the statement is true.
- **审计归因**：`model` / model_only — wrong_final_answer: the model's own derivation correctly yields ratio = 2^m (so the statement is true), but the parsed final answer is false; the recorded reason explicitly concludes the statement is true, contradicting the parsed boolean.

### 4.25 `Introduction to Geophysical Fluid Dynamics::c37::qb6::base1::mc`

- Section：4.8 · 题型：multiChoice · block 6

**原题**：

> A discretization has leading error $\epsilon_u(s)=\tilde u_s-u=a s^m$ at every step $s$, with $m>0$ a positive integer, $\Delta t\ne 0$ and $a\ne 0$. The solutions $\tilde u_{\Delta t}$, $\tilde u_{2\Delta t}$ and $\tilde u_{4\Delta t}$ are computed at the same physical time $t$. Which of the following statements are correct?
>

**选项**：

- **A.** The ratio $(\tilde u_{4\Delta t}-\tilde u_{2\Delta t})/(\tilde u_{2\Delta t}-\tilde u_{\Delta t})$ equals $2^m$, so its base-2 logarithm gives $m$.
- **B.** The ratio $(\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(\tilde u_{4\Delta t}-\tilde u_{2\Delta t})$ equals $2^{-m}$, so its base-2 logarithm gives $-m$.
- **C.** The numerically estimated order can be used to assess convergence rates of nonlinear discretized systems.
- **D.** If a method should be of second order but the numerical estimate reveals only first-order convergence on well-behaved problems, the discretization is necessarily exact and the discrepancy is due to the physical model.

- **DS 选择**：`C`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：I checked the error scaling: with error a s^m and step sizes halving, the differences scale as (2^m−1) factors, so the ratio of successive differences is 2^m, not 2^m for the stated ordering—making A and B's specific ratio claims suspect. I accepted C as a general valid statement about using estimated order to assess convergence, and rejected D as an unjustified leap to 'necessarily exact'.
- **审计归因**：`model` / model_only — missing_true_option: A; missing_true_option: B; wrong_derivation: claimed step-count dependence prevents the exact 2^m and 2^{-m} ratios, but the stated error law ε(s)=a s^m at the same physical time gives exactly those ratios

## 汇总

- DS 错题（Ch3–4）：**36**；Ch3 11，Ch4 25。
- 全部 DS 错题在 DS clean audit 中为 model fault（question=0、both=0、unclassified=0）；每题上方“审计归因”为逐题记录。
- 生成脚本：`scripts/render-ch3-4-ds-wrong-answer-report.js`。

## 错题类型（由审计 model_errors 归类）

| 故障类别 | DS 错题数 |
|---|---:|
| derivation_or_knowledge_error | 13 |
| option_set_incomplete_or_overcomplete | 11 |
| other | 8 |
| option_label_or_component_mapping_error | 3 |
| posthoc_reason_final_contradiction | 1 |

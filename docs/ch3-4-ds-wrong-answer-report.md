# Ch3–4 DeepSeek 单模型错题报告

- Eval：`section-ch3-4-block-qa-eval-v1`（completed）
- 模型：`deepseek-v4.1-flash`（DeepSeek V4.1 Flash；只含 DS 错题，不含 Qwen）
- 范围：Ch3–4 objective（True/False · Single Choice · Multi Choice）；**DS 错题 37 道** / objective 共 294 道
- DS clean audit：`byFault={"model":37,"question":0,"both":0,"unclassified":0}`，stale=0，auditIncomplete=0
- 报告生成：2027-01-01T19:53:52.562Z
- **reason 说明**：每题“DS reason”是评测流程在答案提交后生成的 **post-hoc decision-process 摘要**，并非原始生成时的 CoT；原始 `modelAnswer` 中该轮只保存了最终 JSON 答案。

## DS 错题题型构成（含分母与错误率）

| 题型 | 总题数 | DS 错题 | DS 错误率 |
|---|---:|---:|---:|
| True/False | 98 | 14 | 14.3% |
| Single Choice | 98 | 7 | 7.1% |
| Multi Choice | 98 | 16 | 16.3% |

- MC 的确定性 option-truth 检查：有完整 `optionTruth` 的 DS MC 98 题，`reason_key_inconsistency` 0 题，`missing_option_truth` 0 题。

## Chapter 3 — 12 道 DS 错题

### 3.1 `Introduction to Geophysical Fluid Dynamics::c23::qb1::base1::sc`

- Section：3.2 · 题型：singleChoice · block 1

**原题**：

> In the rotating momentum equations with $x$ eastward, $y$ northward and $z$ upward, which Coriolis combination appears inside the acceleration bracket of the $y$-component equation?
>

**符号说明（Notation）**：

- $x,y,z$ — Cartesian coordinates (by default $x$ eastward, $y$ northward, $z$ upward)
- $u,v,w$ — velocity components in the $x,y,z$ directions
- $\Omega$ — rotation rate
- $\varphi$ — latitude
- $f$ — $f=2\Omega\sin\varphi$ — Coriolis parameter
- $f_{*}$ — $f_{*}=2\Omega\cos\varphi$ — reciprocal Coriolis parameter

**假设与约定（Assumptions）**：

- The $x$-, $y$- and $z$-axes are directed eastward, northward and upward, respectively.
- $f=2\Omega\sin\varphi$ and $f_{*}=2\Omega\cos\varphi$.


**选项**：

- **A.** $f_{*}\,w-f\,v$
- **B.** $f\,u$
- **C.** $-f_{*}u$
- **D.** $f\,v-f_{*}\,w$

- **DS 选择**：`C`
- **正确 key**：`B`
- **DS reason（post-hoc 决策摘要）**：For the northward (y) momentum equation, the Coriolis term arises from the cross product of the rotation vector with velocity, giving a contribution proportional to -f*u (with f the Coriolis parameter) and no vertical-velocity term in that component. I therefore selected the option containing only -f*u.
- **审计归因**：`model` / model_reasoning_answer_mismatch — option_mapping_error: reasoning correctly identifies the y-component Coriolis term as -f*u (i.e., the content of option B, 'f u'), but the parsed answer is C, whose text is '-f_* u'

### 3.2 `Introduction to Geophysical Fluid Dynamics::c23::qb1::base2::tf`

- Section：3.2 · 题型：trueFalse · block 1

**原题**：

> Determine whether the following statement is true or false: In the momentum equations, the pressure force is equal and opposite to the pressure gradient, and the viscous force involves derivatives of the stress tensor τ, whose components represent normal and shear stresses due to friction.
>

**符号说明（Notation）**：

- $\rho$ — density
- $p$ — pressure
- $\tau$ — stress

**假设与约定（Assumptions）**：

- ρ is density, p is pressure, and τ denotes the normal and shear stresses due to friction.


- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The statement claims pressure force is equal and opposite to the pressure gradient, but the pressure force is the negative gradient itself, not a separate opposing quantity; the viscous stress description is otherwise standard, so the statement is false.
- **审计归因**：`model` / model_only

### 3.3 `Introduction to Geophysical Fluid Dynamics::c23::qb1::base2::sc`

- Section：3.2 · 题型：singleChoice · block 1

**原题**：

> In the rotating momentum equations with x eastward, y northward and z upward, which term appears on the right-hand side of the vertical (z-component) equation but not in the horizontal equations?
>

**符号说明（Notation）**：

- $x,y,z$ — Cartesian coordinates (by default $x$ eastward, $y$ northward, $z$ upward)
- $u,v,w$ — velocity components in the $x,y,z$ directions
- $\rho$ — density
- $p$ — pressure
- $g$ — gravitational acceleration
- $f$ — $f=2\Omega\sin\varphi$ — Coriolis parameter
- $f_{*}$ — $f_{*}=2\Omega\cos\varphi$ — reciprocal Coriolis parameter
- $\tau$ — stress

**假设与约定（Assumptions）**：

- The x-, y- and z-axes are directed eastward, northward and upward, respectively.
- ρ is density, p is pressure, g is gravitational acceleration, and τ denotes the normal and shear stresses due to friction.


**选项**：

- **A.** The pressure gradient $-\partial p/\partial z$
- **B.** The stress-divergence terms
- **C.** The effective gravitational force $-\rho g$
- **D.** The Coriolis term $-f_{*}u$

- **DS 选择**：`D`
- **正确 key**：`C`
- **DS reason（post-hoc 决策摘要）**：I focused on the vertical momentum balance, where the Coriolis term couples to the horizontal velocity u via -f*u, a term absent from the horizontal equations; the pressure gradient, stress divergence, and gravity all appear in horizontal or vertical forms, so I eliminated them.
- **审计归因**：`model` / model_only — wrong_side_of_equation: selected the Coriolis term -f_*u, which is on the left-hand side of the z equation, not the right-hand side; missing_true_option: C (the effective gravitational force -ρg is the unique right-hand-side term in the vertical equation)

### 3.4 `Introduction to Geophysical Fluid Dynamics::c23::qb2::base1::tf`

- Section：3.2 · 题型：trueFalse · block 2

**原题**：

> Determine whether the following statement is true or false: The effective gravitational force per unit volume is ρg, the sum of the true gravitational force and the centrifugal force, and because it is directed vertically downward it appears only in the vertical component of the momentum equations.
>

**符号说明（Notation）**：

- $x,y,z$ — Cartesian coordinates (by default $x$ eastward, $y$ northward, $z$ upward)
- $\rho$ — density
- $g$ — gravitational acceleration

**假设与约定（Assumptions）**：

- The momentum equations are written in Cartesian components with z vertical.
- The effective gravity is the sum of true gravity and the centrifugal force.


- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The effective gravity combines true gravity and centrifugal force, but the centrifugal component is horizontal (radially outward), so the combined vector is not purely vertical and can contribute to horizontal momentum components; hence the statement is false.
- **审计归因**：`model` / model_only — conceptual_error: claims the centrifugal component is horizontal and that effective gravity is not purely vertical; the source explicitly defines effective gravity as ρg directed vertically downward, so it appears only in the vertical momentum equation.

### 3.5 `Introduction to Geophysical Fluid Dynamics::c25::qb2::base1::sc`

- Section：3.4 · 题型：singleChoice · block 2

**原题**：

> A fluid parcel has density ρ and specific volume 𝔳 = 1/ρ. Its internal energy per unit mass is e = C_v T with constant C_v, and the only heat input is Fourier conduction Q = (k_T/ρ)∇²T. Using the first law C_v dT/dt = Q − W with pressure work W = p d𝔳/dt, which equation results?
>

**符号说明（Notation）**：

- $u,v,w$ — velocity components in the $x,y,z$ directions
- $\rho$ — density
- $p$ — pressure
- $T$ — temperature
- $k_T$ — thermal conductivity
- $C_v$ — specific heat at constant volume
- $Q$ — heat input or source term
- $e$ — internal energy per unit mass
- $W$ — work per unit mass

**假设与约定（Assumptions）**：

- e = C_v T with constant C_v.
- Q = (k_T/ρ)∇²T is the only heat input.
- 𝔳 = 1/ρ.


**选项**：

- **A.** C_v dT/dt = (k_T/ρ)∇²T − (p/ρ²) dρ/dt
- **B.** C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²) dρ/dt
- **C.** C_v dT/dt = (k_T/ρ)∇²T + p dρ/dt
- **D.** C_v dT/dt = (k_T/ρ)∇²T − p dρ/dt

- **DS 选择**：`A`
- **正确 key**：`B`
- **DS reason（post-hoc 决策摘要）**：Substituted 𝔳 = 1/ρ into the pressure work term, giving d𝔳/dt = −(1/ρ²)dρ/dt, so W = p d𝔳/dt = −(p/ρ²)dρ/dt; subtracting W in the first law yields a plus (p/ρ²)dρ/dt term, matching option A and eliminating B, C, and D.
- **审计归因**：`model` / model_only

### 3.6 `Introduction to Geophysical Fluid Dynamics::c26::qb2::base1::sc`

- Section：3.5 · 题型：singleChoice · block 2

**原题**：

> For air (or any ideal gas), which equation closes the set of seven governing variables $(u,v,w,p,\rho,T,q)$ by governing the seventh variable?
>

**符号说明（Notation）**：

- $u,v,w$ — velocity components in the $x,y,z$ directions
- $\rho$ — density
- $p$ — pressure
- $T$ — temperature (or characteristic time scale where used as a scale)
- $q$ — specific humidity

**假设与约定（Assumptions）**：

- The fluid is air or any ideal gas.
- The listed equations are independent and applicable.


**选项**：

- **A.** The salt equation (3.16)
- **B.** The humidity equation (3.17)
- **C.** The equation of state (3.6)
- **D.** A fourth momentum equation

- **DS 选择**：`C`
- **正确 key**：`B`
- **DS reason（post-hoc 决策摘要）**：The seven-variable set includes thermodynamic quantities (p, ρ, T) alongside velocity and q; an ideal gas requires the equation of state to relate p, ρ, and T, closing the system. Salt and humidity equations apply to other fluids, and a fourth momentum equation is not part of the standard set.
- **审计归因**：`model` / model_only — wrong_option: selected C (seawater equation of state 3.6) instead of B (humidity equation 3.17); conceptual_error: claimed the humidity equation applies to other fluids, contradicting the source which lists humidity equation (3.17) as the air closure equation for q; wrong_equation_reference: attributed equation of state (3.6) to the ideal-gas/air case, whereas the source assigns (3.7) to air and (3.6) to seawater

### 3.7 `Introduction to Geophysical Fluid Dynamics::c26::qb2::base2::sc`

- Section：3.5 · 题型：singleChoice · block 2

**原题**：

> For seawater, which equation closes the set of seven governing variables $(u,v,w,p,\rho,T,S)$ by governing the seventh variable?
>

**符号说明（Notation）**：

- $u,v,w$ — velocity components in the $x,y,z$ directions
- $\rho$ — density
- $p$ — pressure
- $T$ — temperature (or characteristic time scale where used as a scale)
- $S$ — salinity

**假设与约定（Assumptions）**：

- The fluid is seawater.
- The listed equations are independent and applicable.


**选项**：

- **A.** The humidity equation (3.17)
- **B.** The salt equation (3.16)
- **C.** The equation of state (3.7)
- **D.** A fourth momentum equation

- **DS 选择**：`C`
- **正确 key**：`B`
- **DS reason（post-hoc 决策摘要）**：Seawater has seven variables but only six independent conservation/momentum equations, so the remaining variable is closed by a constitutive relation linking density to pressure, temperature, and salinity—the equation of state. Humidity is irrelevant to seawater, and a fourth momentum equation is not part of the set.
- **审计归因**：`model` / model_only — wrong_option: selected C (equation of state 3.7, the air-case relation) instead of B (salt equation 3.16), which the source explicitly names as governing the seventh seawater variable S; conceptual_error: claimed seawater has only six independent equations closed by a constitutive relation, contradicting the source's seven-equation set including the salt equation

### 3.8 `Introduction to Geophysical Fluid Dynamics::c26::qb2::base3::sc`

- Section：3.5 · 题型：singleChoice · block 2

**原题**：

> After the humidity and salt equations are included, how many variables and how many equations does each of the air and seawater sets contain?
>

**假设与约定（Assumptions）**：

- The air case applies to air or any ideal gas and uses the equation of state (3.7).
- The seawater case uses the equation of state (3.6) and the salt equation (3.16).
- The listed equations are independent and applicable.


**选项**：

- **A.** Air: 7 variables, 7 equations; seawater: 7 variables, 6 equations
- **B.** Air: 7 variables, 7 equations; seawater: 7 variables, 7 equations
- **C.** Air: 6 variables, 7 equations; seawater: 7 variables, 7 equations
- **D.** Air: 7 variables, 6 equations; seawater: 7 variables, 6 equations

- **DS 选择**：`A`
- **正确 key**：`B`
- **DS reason（post-hoc 决策摘要）**：The source states that air has seven variables (u,v,w,p,rho,T,q) governed by continuity, three momentum, energy, state, and humidity equations (7 total), and seawater has seven variables (u,v,w,p,rho,T,S) governed by continuity, three momentum, energy, state, and salt equations (7 total). Thus only option B is true. The model selected A, incorrectly giving seawater only six equations.
- **审计归因**：`model` / model_only — wrong_equation_count: selected A, claiming seawater has only 6 equations, whereas the source lists continuity, three momentum, energy, equation of state, and salt equation = 7

### 3.9 `Introduction to Geophysical Fluid Dynamics::c27::qb3::base1::sc`

- Section：3.7 · 题型：singleChoice · block 3

**原题**：

> For a Newtonian fluid with constant reference density $\rho_0>0$, dynamic viscosity $\mu$, and kinematic viscosity $\nu=\mu/\rho_0$, the reduced horizontal momentum equations under the Boussinesq approximation contain which viscous terms?
>

**符号说明（Notation）**：

- $u,v,w$ — velocity components in the $x,y,z$ directions
- $\rho$ — density
- $\rho_0$ — constant reference density
- $\rho'$ — density perturbation
- $\nu$ — kinematic viscosity

**假设与约定（Assumptions）**：

- Boussinesq approximation with constant $\rho_0>0$ and $|\rho'|\ll\rho_0$.
- Newtonian fluid with dynamic viscosity $\mu$ and $\nu=\mu/\rho_0$.
- Reduced continuity equation holds.


**选项**：

- **A.** $\mu\nabla^2 u$ and $\mu\nabla^2 v$
- **B.** $\nu\nabla^2 u$ and $\nu\nabla^2 v$
- **C.** $\rho_0\nu\nabla^2 u$ and $\rho_0\nu\nabla^2 v$
- **D.** $\nu\nabla^2 u$ and $\nu\nabla^2 w$

- **DS 选择**：`C`
- **正确 key**：`B`
- **DS reason（post-hoc 决策摘要）**：Dividing the momentum equations by ρ0 and using ν=μ/ρ0 yields viscous terms ν∇²u and ν∇²v, as in (3.21)–(3.22), so B is the only true option. The model answered C, which corresponds to the un-divided μ∇² terms and is therefore incorrect.
- **审计归因**：`model` / model_only — wrong_factor: selected ρ0ν∇²u, ρ0ν∇²v (= μ∇²u, μ∇²v) instead of ν∇²u, ν∇²v after division by ρ0

### 3.10 `Introduction to Geophysical Fluid Dynamics::c27::qb3::base1::mc`

- Section：3.7 · 题型：multiChoice · block 3

**原题**：

> Which of the following statements about the reduction of the horizontal momentum equations under the Boussinesq approximation are correct? Assume $\rho=\rho_0+\rho'$ with constant $\rho_0>0$ and $|\rho'|\ll\rho_0$, a Newtonian fluid with dynamic viscosity $\mu$, kinematic viscosity $\nu=\mu/\rho_0$, and the reduced continuity equation $\partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0$.
>

**符号说明（Notation）**：

- $x,y,z$ — Cartesian coordinates (by default $x$ eastward, $y$ northward, $z$ upward)
- $u,v,w$ — velocity components in the $x,y,z$ directions
- $\rho$ — density
- $\rho_0$ — constant reference density
- $\rho'$ — density perturbation
- $p$ — pressure
- $p_0$ — hydrostatic/reference pressure
- $\nu$ — kinematic viscosity
- $\tau$ — stress

**假设与约定（Assumptions）**：

- Boussinesq approximation with constant $\rho_0>0$ and $|\rho'|\ll\rho_0$.
- Newtonian fluid with dynamic viscosity $\mu$ and $\nu=\mu/\rho_0$.
- Reduced continuity equation holds.
- The hydrostatic reference pressure $p_0(z)$ depends only on $z$.


**选项**：

- **A.** In the horizontal momentum equations, $\rho$ appears only as a factor in front of the left-hand side, so $\rho'$ may be neglected there and $\rho$ replaced by $\rho_0$.
- **B.** The Newtonian stress components are proportional to $\mu$ times velocity gradients, and the reduced continuity equation simplifies the diagonal components to $\tau^{xx}=2\mu\,\partial u/\partial x$ and $\tau^{yy}=2\mu\,\partial v/\partial y$.
- **C.** After dividing the momentum equations by $\rho_0$ and defining $\nu=\mu/\rho_0$, the viscous terms in the $x$- and $y$-momentum equations are $\nu\nabla^2 u$ and $\nu\nabla^2 v$.
- **D.** The pressure-gradient terms in the reduced horizontal momentum equations are $-(1/\rho_0)\,\partial p/\partial x$ and $-(1/\rho_0)\,\partial p/\partial y$, with $p$ the full pressure.

- **DS 选择**：`A, B, C, D`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：I checked each statement against the Boussinesq scaling: density variations are negligible except in buoyancy, so ρ→ρ₀ in the inertia and pressure terms, and the incompressible continuity constraint makes the viscous stress reduce to ν∇²u and ν∇²v. All four statements matched these standard reductions, so I selected A, B, C, and D.
- **审计归因**：`model` / model_only

### 3.11 `Introduction to Geophysical Fluid Dynamics::c27::qb5::base2::mc`

- Section：3.7 · 题型：multiChoice · block 5

**原题**：

> For seawater under the Boussinesq approximation, consider the assumption $\kappa_S = \kappa_T$ used to merge the salt and temperature equations into a density equation. Which of the following statements are correct?
>

**符号说明（Notation）**：

- $\rho$ — density
- $\rho_0$ — constant reference density
- $\rho'$ — density perturbation
- $T$ — temperature
- $S$ — salinity
- $\kappa_T$ — thermal diffusivity
- $\kappa_S$ — salt diffusivity
- $m$ — error order or exponent, as specified

**假设与约定（Assumptions）**：

- Boussinesq approximation with constant reference density $\rho_0 > 0$.
- Seawater density is determined by salinity and temperature through the equation of state.


**选项**：

- **A.** Under molecular diffusion the assumption $\kappa_S = \kappa_T$ is invalid, and the difference in diffusion rates produces small-scale double-diffusive features such as salt fingers.
- **B.** In turbulence, eddies mix salt and heat at equal rates, so the relevant diffusivities are equal and much larger than molecular values.
- **C.** The value $\kappa_S = \kappa_T = 10^{-2}\,\mathrm{m^2/s}$ is frequently adopted for the turbulent eddy diffusivity.
- **D.** The merged density equation $d\rho'/dt = \kappa \nabla^2 \rho'$ is an alternative form of the mass conservation equation.

- **DS 选择**：`A, B`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：I distinguished molecular diffusion, where κ_S ≠ κ_T and double-diffusive salt fingers arise, from turbulent mixing, where eddies homogenize both scalars at equal, much larger eddy diffusivities. I rejected C as an implausibly large diffusivity value and D because the merged equation is a density evolution equation, not mass conservation.
- **审计归因**：`model` / model_only — missing_true_option: C; wrong_value_claim: model asserts typical eddy diffusivity is 10^-5 to 10^-4 m^2/s, contradicting the source's explicit 10^-2 m^2/s

### 3.12 `Introduction to Geophysical Fluid Dynamics::c27::qb6::base2::mc`

- Section：3.7 · 题型：multiChoice · block 6

**原题**：

> Under the Boussinesq approximation with constant reference density $\rho_0>0$ and small density perturbation $|\rho'|\ll\rho_0$, which statements about the treatment of density and pressure are correct?
>

**符号说明（Notation）**：

- $\rho$ — density
- $\rho_0$ — constant reference density
- $\rho'$ — density perturbation
- $p$ — pressure

**假设与约定（Assumptions）**：

- Boussinesq approximation with constant reference density $\rho_0>0$ and $|\rho'|\ll\rho_0$.
- The reduced equations contain only perturbation density and perturbation pressure.


**选项**：

- **A.** The actual density is replaced by $\rho_0$ in the horizontal momentum equations.
- **B.** The density perturbation is retained in front of the gravitational acceleration, producing the buoyancy term.
- **C.** After the primes are dropped, $p$ denotes the total pressure in all equations.
- **D.** The total pressure enters only through the equation of state.

- **DS 选择**：`A, B`
- **正确 key**：`A, B, D`
- **DS reason（post-hoc 决策摘要）**：The Boussinesq approximation keeps ρ₀ in the inertia/horizontal momentum terms and retains ρ′ only where it multiplies gravity, giving the buoyancy term; pressure is redefined as a modified pressure, so C and D misstate its role.
- **审计归因**：`model` / model_only — missing_true_option: D — the source explicitly says total pressure enters only through the equation of state, so D is literally true; the model rejected it by asserting total pressure enters momentum via its gradient, contradicting the stated perturbation-pressure formulation.

## Chapter 4 — 25 道 DS 错题

### 4.1 `Introduction to Geophysical Fluid Dynamics::c30::qb3::base2::tf`

- Section：4.1 · 题型：trueFalse · block 3

**原题**：

> Determine whether the following statement is true or false: In the Reynolds-averaged momentum equations, the Reynolds stresses add to the viscous stresses, but because their form differs from the Newtonian viscous stress, the averaged turbulent flow behaves as a non-Newtonian fluid.
>

**符号说明（Notation）**：

- $\rho$ — density
- $\rho_0$ — constant reference density
- $\nu$ — kinematic viscosity

**假设与约定（Assumptions）**：

- The flow is incompressible and the Boussinesq approximation holds with constant reference density $\rho_0\neq 0$.
- The kinematic viscosity $\nu$ is constant.
- The averaging operator is linear and commutes with time and spatial derivatives.
- The mean and fluctuating velocity fields are sufficiently smooth for the displayed derivatives to exist.


- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The Reynolds stresses are modeled as an effective turbulent viscosity in the averaged equations, so the mean flow is still treated as Newtonian-like; the statement's claim that it behaves as a non-Newtonian fluid is therefore false.
- **审计归因**：`model` / model_only — conceptual_error: the source explicitly states that the Reynolds stresses add to the viscous stresses and, because their form differs from Newtonian viscous stress, the averaged turbulent flow behaves as a non-Newtonian fluid; the model instead invokes an effective turbulent viscosity closure not present in the block and reverses the statement's truth value.

### 4.2 `Introduction to Geophysical Fluid Dynamics::c30::qb4::base2::tf`

- Section：4.1 · 题型：trueFalse · block 4

**原题**：

> Determine whether the following statement is true or false: Under the Boussinesq approximation with constant $\rho_0\neq0$ and constant $\nu$, linear Reynolds averaging that commutes with time and spatial derivatives and lets mean fields be pulled out of averages (e.g., $\langle\langle a\rangle b'\rangle=\langle a\rangle\langle b'\rangle$), Reynolds decomposition with zero-mean fluctuations $\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$, the product-average rule $\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$ for all velocity pairs, sufficiently smooth fields, and constant $f_{*}$ and $g$, in the Reynolds-averaged $z$-momentum equation (4.6) the buoyancy term $-g\langle\rho\rangle$ appears on the right-hand side, and the three Reynolds-stress terms enter as $-\partial\langle u'w'\rangle/\partial x$, $-\partial\langle v'w'\rangle/\partial y$, and $-\partial\langle w'w'\rangle/\partial z$ grouped with the viscous fluxes.
>

**符号说明（Notation）**：

- $x,y,z$ — Cartesian coordinates (by default $x$ eastward, $y$ northward, $z$ upward)
- $u,v,w$ — velocity components in the $x,y,z$ directions
- $\rho$ — density
- $\rho_0$ — constant reference density
- $\langle\rho\rangle$ — ensemble/Reynolds mean density
- $g$ — gravitational acceleration
- $f$ — $f=2\Omega\sin\varphi$ — Coriolis parameter
- $f_{*}$ — $f_{*}=2\Omega\cos\varphi$ — reciprocal Coriolis parameter
- $\nu$ — kinematic viscosity

**假设与约定（Assumptions）**：

- Boussinesq approximation with constant reference density $\rho_0\neq 0$.
- Constant kinematic viscosity $\nu$.
- Reynolds decomposition with zero-mean fluctuations and $\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$.
- Averaging commutes with time and spatial derivatives; fields are sufficiently smooth.
- The Coriolis parameter $f_{*}$ and gravitational acceleration $g$ are constants.


- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：I checked the Reynolds-averaged z-momentum equation: the buoyancy term is -g⟨ρ⟩ on the RHS, but the Reynolds-stress terms are -∂⟨u'w'⟩/∂x, -∂⟨v'w'⟩/∂y, -∂⟨w'w'⟩/∂z, which are not grouped with the viscous fluxes as the statement claims, so the statement is false.
- **审计归因**：`model` / model_only — conceptual_error: the model claims the Reynolds-stress terms are not grouped with the viscous fluxes, but equation (4.6) explicitly writes them inside the same divergence terms as ν∂⟨w⟩/∂x_i, e.g. ∂/∂x(ν∂⟨w⟩/∂x − ⟨u'w'⟩).

### 4.3 `Introduction to Geophysical Fluid Dynamics::c31::qb4::tf`

- Section：4.2 · 题型：trueFalse · block 4

**原题**：

> Determine whether the following statement is true or false: The expression inside the square root of the Smagorinsky horizontal eddy-viscosity formula $\mathcal{A}=\Delta x\,\Delta y\sqrt{(\partial u/\partial x)^2+(\partial v/\partial y)^2+\tfrac12(\partial u/\partial y+\partial v/\partial x)^2}$ equals the contraction $S:S$ of the resolved strain-rate tensor and is therefore invariant under rotations of the horizontal coordinate system.
>

**符号说明（Notation）**：

- $x,y,z$ — Cartesian coordinates (by default $x$ eastward, $y$ northward, $z$ upward)
- $u,v,w$ — velocity components in the $x,y,z$ directions
- $S$ — salinity
- $\mathcal{A}$ — horizontal eddy viscosity/diffusivity
- $Q$ — heat input or source term
- $\Delta x$ — grid spacing

**假设与约定（Assumptions）**：

- $\Delta x$ and $\Delta y$ are the local horizontal grid dimensions.
- The partial derivatives are those of the resolved horizontal velocity field $(u,v)$.
- The formula is treated as a sub-grid-scale parameterization of horizontal eddy viscosity.
- The root is the full strain-rate contraction S:S; rotation acts by S ↦ Q S Qᵀ on a Cartesian horizontal frame.


- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：I compared the radicand to the full strain-rate contraction S:S, which includes the normal-strain terms (∂u/∂x)² and (∂v/∂y)² plus 2(∂u/∂y+∂v/∂x)²/4, and noted the given expression omits the factor of 2 on the shear term, so it is not the invariant contraction; hence false.
- **审计归因**：`model` / model_only

### 4.4 `Introduction to Geophysical Fluid Dynamics::c32::qb2::mc`

- Section：4.3 · 题型：multiChoice · block 2

**原题**：

> For a large-scale geophysical flow with horizontal length scale $L>0$, depth scale $H>0$ with $H\ll L$, horizontal velocity scale $U>0$, and vertical velocity scale $W\ge 0$, the reduced continuity equation has terms of scales $U/L$, $U/L$, and $W/H$ (with $|\partial u/\partial x|$, $|\partial v/\partial y|$ of order $U/L$ and $|\partial w/\partial z|$ of order $W/H$), and a bottom boundary exists somewhere. Which statements are correct?
>

**符号说明（Notation）**：

- $x,y,z$ — Cartesian coordinates (by default $x$ eastward, $y$ northward, $z$ upward)
- $u,v,w$ — velocity components in the $x,y,z$ directions
- $W$ — vertical velocity scale
- $L$ — horizontal length scale
- $H$ — vertical length scale
- $U$ — horizontal velocity scale

**假设与约定（Assumptions）**：

- Horizontal velocity varies on scale $U$ over horizontal length $L$, so $|\partial u/\partial x|$ and $|\partial v/\partial y|$ are $O(U/L)$.
- Vertical velocity varies on scale $W$ over depth $H$, so $|\partial w/\partial z|$ is $O(W/H)$.
- A bottom boundary exists somewhere.
- The horizontal terms may balance in leading order, so only an upper bound $W/H \lesssim U/L$ follows.
- The characteristic scales are positive: $H>0$, $L>0$, $U>0$, with $W\ge 0$; and $H/L \ll 1$.


**选项**：

- **A.** The case $W/H \gg U/L$ is inadmissible because it would give $\partial w/\partial z = 0$ at leading order, making $w$ constant in the vertical and forcing lateral convergence.
- **B.** The case $W/H \ll U/L$ is acceptable and gives the leading two-dimensional balance $\partial u/\partial x + \partial v/\partial y = 0$.
- **C.** The case $W/H \sim U/L$ is acceptable and implies a three-way balance among the continuity terms.
- **D.** The admissible cases imply $W \gtrsim (H/L)U$, so that $W$ is at least of order $(H/L)U$.

- **DS 选择**：`A, B, C, D`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：I compared the vertical divergence scale W/H to the horizontal divergence scale U/L: W/H ≫ U/L would force ∂w/∂z ≈ 0 and a vertically uniform w incompatible with a bottom boundary, while W/H ≪ U/L gives the 2D divergence-free balance and W/H ~ U/L gives a three-way balance. Both admissible cases require W ≳ (H/L)U, so all four statements hold.
- **审计归因**：`model` / model_only — wrong_inequality_direction: model asserts admissible cases require W ≳ (H/L)U, but the accepted cases W/H ≪ U/L and W/H ~ U/L yield the upper bound W ≲ (H/L)U; extra_option: D selected though it states the reversed bound; conceptual_error: model's reason claims 'both admissible cases require W ≳ (H/L)U', contradicting its own acceptance of the W/H ≪ U/L two-dimensional case

### 4.5 `Introduction to Geophysical Fluid Dynamics::c32::qb3::base2::mc`

- Section：4.3 · 题型：multiChoice · block 3

**原题**：

> In the vertical momentum equation for large-scale geophysical flow, assume $W \ll U$, $T \gtrsim 1/\Omega$, $H \ll L$, $\rho_0 \neq 0$, $L \neq 0$, $H \neq 0$, pressure scale $P = \rho_0 \Omega L U$, and dissipation satisfying $\mathcal{A}W/L^2,\ \nu_E W/H^2 \lesssim \Omega W$. Which of the following statements are correct?
>

**符号说明（Notation）**：

- $\rho$ — density
- $\rho_0$ — constant reference density
- $T$ — temperature (or characteristic time scale where used as a scale)
- $\Omega$ — rotation rate
- $\nu$ — kinematic viscosity
- $\nu_E$ — vertical eddy viscosity
- $\mathcal{A}$ — horizontal eddy viscosity/diffusivity
- $W$ — vertical velocity scale
- $L$ — horizontal length scale
- $H$ — vertical length scale
- $U$ — horizontal velocity scale
- $P$ — pressure scale

**假设与约定（Assumptions）**：

- $W \ll U$ and $H \ll L$ for large-scale geophysical flow.
- $T \gtrsim 1/\Omega$.
- $\rho_0 \neq 0$, $L \neq 0$, and $H \neq 0$ so that the scale ratios are defined.
- The pressure scale is $P = \rho_0 \Omega L U$.
- The dissipation terms satisfy $\mathcal{A}W/L^2,\ \nu_E W/H^2 \lesssim \Omega W$.


**选项**：

- **A.** The first term $W/T$ cannot exceed $\Omega W$, which is much less than $\Omega U$.
- **B.** The vertical Coriolis term $\Omega U$ is much smaller than the vertical pressure-gradient term $P/(\rho_0 H)$, since their ratio is $H/L \ll 1$.
- **C.** The dissipation terms satisfy $\mathcal{A}W/L^2,\ \nu_E W/H^2 \lesssim \Omega W \ll \Omega U$.
- **D.** The vertical pressure-gradient term $P/(\rho_0 H)$ is much smaller than the vertical Coriolis term $\Omega U$.

- **DS 选择**：`A, C`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：Using W ≪ U and T ≳ 1/Ω, the vertical acceleration W/T is bounded by ΩW, which is far below ΩU, so A holds. The given dissipation bound directly yields the terms ≲ ΩW ≪ ΩU, so C holds; the pressure-gradient term P/(ρ₀H) = ΩLU/H is much larger than ΩU since H ≪ L, eliminating B and D.
- **审计归因**：`model` / model_only — missing_true_option: B — option B correctly states ΩU is much smaller than P/(ρ0H) with ratio H/L≪1

### 4.6 `Introduction to Geophysical Fluid Dynamics::c32::qb4::base2::tf`

- Section：4.3 · 题型：trueFalse · block 4

**原题**：

> Determine whether the following statement is true or false: Assume characteristic scales $T,L,H,U,W,P$ such that time derivatives scale as $1/T$, horizontal derivatives as $1/L$ and vertical derivatives as $1/H$, with $|f_{*}|\sim\Omega$ so that $|f_{*}u|\sim\Omega U$, and that terms much smaller than the retained leading-order vertical balance may be dropped in the asymptotic limit. In the unstratified limit $\rho\to 0$, with constant reference density $\rho_0\neq 0$, $H\ll L$, and established pressure scale $P=\rho_0\Omega L U$, the hydrostatic balance persists in the form $0=-(1/\rho_0)\,\partial p/\partial z$, because the candidate vertical Coriolis balance would produce a pressure variation of scale $\rho_0\Omega H U\ll P$.
>

**符号说明（Notation）**：

- $x,y,z$ — Cartesian coordinates (by default $x$ eastward, $y$ northward, $z$ upward)
- $u,v,w$ — velocity components in the $x,y,z$ directions
- $\rho$ — density
- $\rho_0$ — constant reference density
- $p$ — pressure
- $\Omega$ — rotation rate
- $f$ — $f=2\Omega\sin\varphi$ — Coriolis parameter
- $f_{*}$ — $f_{*}=2\Omega\cos\varphi$ — reciprocal Coriolis parameter
- $L$ — horizontal length scale
- $H$ — vertical length scale
- $U$ — horizontal velocity scale
- $P$ — pressure scale

**假设与约定（Assumptions）**：

- Constant reference density $\rho_0\neq 0$ and $L\neq 0$.
- Unstratified limit $\rho\to 0$.
- $H\ll L$ and $P=\rho_0\Omega L U$.
- The vertical Coriolis term $f_{*} u$ has scale $\Omega U$.


- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：I compared the candidate vertical Coriolis term's pressure scale, ρ0ΩHU, against the established pressure scale P=ρ0ΩLU; since H≪L makes it asymptotically negligible, the vertical momentum balance reduces to hydrostatic balance, so the statement is true.
- **审计归因**：`model` / model_reasoning_answer_mismatch — answer_mapping_error: the model's reasoning explicitly concludes the statement is true, but the parsed final answer is false

### 4.7 `Introduction to Geophysical Fluid Dynamics::c33::qb2::base1::mc`

- Section：4.4 · 题型：multiChoice · block 2

**原题**：

> Under the Boussinesq approximation with constant reference density $\rho_0>0$, sufficiently differentiable velocity components, and incompressible continuity $\partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0$, which statements about the conservative $x$-momentum equation (4.22a) are correct?
>

**符号说明（Notation）**：

- $x,y,z$ — Cartesian coordinates (by default $x$ eastward, $y$ northward, $z$ upward)
- $u,v,w$ — velocity components in the $x,y,z$ directions
- $\rho$ — density
- $\rho_0$ — constant reference density
- $p$ — pressure
- $\nu$ — kinematic viscosity
- $\nu_E$ — vertical eddy viscosity
- $\mathcal{A}$ — horizontal eddy viscosity/diffusivity

**假设与约定（Assumptions）**：

- Boussinesq approximation with constant reference density $\rho_0>0$.
- Velocity components and pressure are sufficiently differentiable.
- Incompressible continuity holds.
- $\mathcal{A}$ is the horizontal eddy viscosity and $\nu_E$ is the vertical eddy viscosity.


**选项**：

- **A.** Its advective terms are written as $\partial(uu)/\partial x+\partial(vu)/\partial y+\partial(wu)/\partial z$.
- **B.** Its Coriolis term is $+fv$.
- **C.** Its pressure-gradient term is $-\frac{1}{\rho_0}\partial p/\partial x$.
- **D.** Its vertical diffusion term is $\partial_z(\mathcal{A}\partial_z u)$.

- **DS 选择**：`A, C, D`
- **正确 key**：`A, C`
- **DS reason（post-hoc 决策摘要）**：I checked each term against the conservative Boussinesq x-momentum form: flux-form advection follows from incompressibility, pressure is scaled by constant ρ₀, and vertical diffusion is written as ∂z(A∂z u). The Coriolis term was eliminated because the x-momentum Coriolis contribution is −fv, not +fv.
- **审计归因**：`model` / model_only — wrong_coefficient: option D claims vertical diffusion ∂z(𝒜∂z u), but (4.22a) uses ν_E for the vertical eddy viscosity; 𝒜 is the horizontal coefficient. The model's reason ('∂z(A∂z u)') repeats this error and it selected D.

### 4.8 `Introduction to Geophysical Fluid Dynamics::c33::qb2::base2::mc`

- Section：4.4 · 题型：multiChoice · block 2

**原题**：

> Under the Boussinesq approximation with constant reference density $\rho_0>0$, sufficiently differentiable velocity components and density, and incompressible continuity $\partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0$, which statements about the conservative $y$-momentum equation (4.22b) and density equation (4.22c) are correct?
>

**符号说明（Notation）**：

- $x,y,z$ — Cartesian coordinates (by default $x$ eastward, $y$ northward, $z$ upward)
- $u,v,w$ — velocity components in the $x,y,z$ directions
- $\rho$ — density
- $\rho_0$ — constant reference density
- $\nu$ — kinematic viscosity
- $\nu_E$ — vertical eddy viscosity
- $\mathcal{A}$ — horizontal eddy viscosity/diffusivity
- $\kappa_E$ — vertical eddy diffusivity

**假设与约定（Assumptions）**：

- Boussinesq approximation with constant reference density $\rho_0>0$.
- Velocity components and density are sufficiently differentiable.
- Incompressible continuity holds.
- $\mathcal{A}$ is the horizontal eddy viscosity/diffusivity, $\nu_E$ is the vertical eddy viscosity, and $\kappa_E$ is the vertical eddy diffusivity.


**选项**：

- **A.** The $y$-momentum equation has Coriolis term $+fu$.
- **B.** The $y$-momentum equation has vertical diffusion term $\partial_z(\kappa_E\partial_z v)$.
- **C.** The density equation has advective terms $\partial(u\rho)/\partial x+\partial(v\rho)/\partial y+\partial(w\rho)/\partial z$.
- **D.** The density equation has vertical diffusion term $\partial_z(\mathcal{A}\partial_z\rho)$.

- **DS 选择**：`A, B, D`
- **正确 key**：`A, C`
- **DS reason（post-hoc 决策摘要）**：I applied the Boussinesq momentum balance: Coriolis enters the y-equation as +fu, and vertical turbulent diffusion appears as ∂z(κ_E ∂z v). For density, I used the conservative form with incompressible continuity, which reduces advection to u∂xρ+v∂yρ+w∂zρ, so the divergence-form advective option is wrong, while vertical diffusion ∂z(𝒜∂zρ) is retained.
- **审计归因**：`model` / model_only — wrong_coefficient: B claims ∂z(κ_E ∂z v), but (4.22b) has ∂z(ν_E ∂z v); wrong_coefficient: D claims ∂z(𝒜 ∂z ρ), but (4.22c) has ∂z(κ_E ∂z ρ); missing_true_option: C (the flux-form advective terms are explicitly present in (4.22c)); extra_false_options: B and D

### 4.9 `Introduction to Geophysical Fluid Dynamics::c34::qb1::mc`

- Section：4.5 · 题型：multiChoice · block 1

**原题**：

> For retained horizontal-momentum terms with characteristic scales $\Omega>0$, $T>0$, $L>0$, $H>0$, $\rho_0>0$, and $U>0$, and with the retained terms scaling as $U/T$, $U^2/L$, $U^2/L$, $WU/H$, $\Omega U$, $P/(\rho_0 L)$, $\mathcal{A}U/L^2$, and $\nu_E U/H^2$, which statements about division by the Coriolis scale $\Omega U$ are correct?
>

**符号说明（Notation）**：

- $\rho$ — density
- $\rho_0$ — constant reference density
- $T$ — characteristic time scale
- $\Omega$ — rotation rate
- $\nu$ — kinematic viscosity
- $\nu_E$ — vertical eddy viscosity
- $\mathcal{A}$ — horizontal eddy viscosity/diffusivity
- $L$ — horizontal length scale
- $H$ — vertical length scale
- $U$ — horizontal velocity scale
- $P$ — pressure scale

**假设与约定（Assumptions）**：

- The characteristic scales satisfy $\Omega>0$, $T>0$, $L>0$, $H>0$, $\rho_0>0$, and $U>0$.
- The retained terms scale as $U/T$, $U^2/L$, $U^2/L$, $WU/H$, $\Omega U$, $P/(\rho_0 L)$, $\mathcal{A}U/L^2$, and $\nu_E U/H^2$.
- The Coriolis term is the reference term.


**选项**：

- **A.** The local-acceleration ratio is $1/(\Omega T)$.
- **B.** The advective ratio is $U/(\Omega L)$.
- **C.** The vertical-advection ratio is $WL/(UH)$.
- **D.** The Coriolis term itself becomes $\Omega U$ after normalization.

- **DS 选择**：`A, B, D`
- **正确 key**：`A, B`
- **DS reason（post-hoc 决策摘要）**：Dividing each retained term by the Coriolis scale ΩU gives U/T → 1/(ΩT), U²/L → U/(ΩL), and ΩU → 1, so A, B, and D are correct. The vertical-advection term WU/H gives W/(ΩH), not WL/(UH), so C was eliminated.
- **审计归因**：`model` / model_only

### 4.10 `Introduction to Geophysical Fluid Dynamics::c34::qb2::base1::mc`

- Section：4.5 · 题型：multiChoice · block 2

**原题**：

> Consider the dimensionless ratios obtained by dividing the horizontal momentum terms by the Coriolis scale $\Omega U$, with $\Omega\neq0$, $H\neq0$ and $\nu_E$ the eddy viscosity. Which of the following statements are correct?
>

**符号说明（Notation）**：

- $\rho$ — density
- $\rho_0$ — constant reference density
- $\Omega$ — rotation rate
- $\nu$ — kinematic viscosity
- $\nu_E$ — vertical eddy viscosity
- $W$ — vertical velocity scale
- $L$ — horizontal length scale
- $H$ — vertical length scale
- $U$ — horizontal velocity scale
- $P$ — pressure scale
- $Ek$ — $Ek=\nu_E/(\Omega H^2)$ — Ekman number

**假设与约定（Assumptions）**：

- $\Omega\neq0$ and $H\neq0$.
- $\nu_E$ is the eddy viscosity, $H$ the vertical length scale, $L$ the horizontal length scale, $W$ the vertical velocity scale, $U$ the horizontal velocity scale, $P$ the pressure scale and $\rho_0$ the reference density.
- The order-of-magnitude statements for $WL/(UH)$ and $P/(\rho_0\Omega LU)$ are scaling results, not exact identities.


**选项**：

- **A.** The ratio $WL/(UH)$ is generally on the order of the Rossby number itself.
- **B.** The ratio $P/(\rho_0\Omega LU)$ is on the order of unity.
- **C.** The Ekman number $Ek=\nu_E/(\Omega H^2)$ is small for geophysical flows, so the vertical friction term may be dropped from the governing equations.
- **D.** The Ekman number $Ek=\nu_E/(\Omega H^2)$ is small for geophysical flows, but the vertical friction term must still be retained because it creates an important boundary layer.

- **DS 选择**：`D`
- **正确 key**：`A, B, D`
- **DS reason（post-hoc 决策摘要）**：I eliminated A and B because those ratios are not generally O(1) or tied to the Rossby number, and rejected C since small Ekman number does not permit dropping vertical friction. I chose D because the Ekman layer, though thin, is dynamically essential for boundary stress and spin-up.
- **审计归因**：`model` / model_only — missing_true_option: A; missing_true_option: B; wrong_claim: rejected A by treating WL/(UH) as requiring W~UH/L, contrary to the source's stated scaling result; wrong_claim: rejected B by treating P/(rho0 Omega L U) as requiring P~rho0 Omega L U, contrary to the source's stated order-unity result

### 4.11 `Introduction to Geophysical Fluid Dynamics::c34::qb2::base2::tf`

- Section：4.5 · 题型：trueFalse · block 2

**原题**：

> Determine whether the following statement is true or false: With $Re=UL/\nu_E$, $Ro=U/(\Omega L)$ and $Ek=\nu_E/(\Omega H^2)$ (all scales nonzero), the relation $Re=(Ro/Ek)(L/H)^2$ holds, and because $Ro$ is of order unity or slightly less while $Ek\ll1$ and $H/L\ll1$, the Reynolds number of geophysical flows is extremely large.
>

**符号说明（Notation）**：

- $\Omega$ — rotation rate
- $\nu$ — kinematic viscosity
- $\nu_E$ — vertical eddy viscosity
- $L$ — horizontal length scale
- $H$ — vertical length scale
- $U$ — horizontal velocity scale
- $Ro$ — $Ro=U/(\Omega L)$ — Rossby number
- $Ek$ — $Ek=\nu_E/(\Omega H^2)$ — Ekman number
- $Re$ — $Re=UL/\nu_E$ — Reynolds number

**假设与约定（Assumptions）**：

- $\Omega\neq0$, $L\neq0$, $H\neq0$ and $\nu_E\neq0$.
- $Re=UL/\nu_E$, $Ro=U/(\Omega L)$ and $Ek=\nu_E/(\Omega H^2)$.
- For geophysical flows $Ro$ is of order unity or slightly less, $Ek\ll1$ and $H/L\ll1$.


- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：Substituting the definitions gives Re = (U L/ν_E) = (U/(ΩL))·(ΩH²/ν_E)·(L/H)² = (Ro/Ek)(L/H)², so the algebra is correct; however, with Ro ~ O(1), Ek ≪ 1, and H/L ≪ 1, the factor (L/H)² is large while 1/Ek is large, so the product is not obviously 'extremely large' as claimed—the statement's inference is not valid as stated.
- **审计归因**：`model` / model_reasoning_answer_mismatch — conceptual_error: the model claims the product (Ro/Ek)(L/H)^2 is 'not obviously extremely large', but with Ro ~ O(1) or less, Ek << 1 and H/L << 1, the factor 1/Ek is large and (L/H)^2 is large, so their product is indeed extremely large; the source explicitly states this conclusion.

### 4.12 `Introduction to Geophysical Fluid Dynamics::c35::qb2::base2::mc`

- Section：4.6 · 题型：multiChoice · block 2

**原题**：

> Which statements correctly describe the analytical approach to boundary conditions for the GFD equations when the required conditions cannot be fixed a priori?
>

**假设与约定（Assumptions）**：

- The required boundary conditions cannot be determined a priori.
- Boundary conditions are imposed by physical arguments.


**选项**：

- **A.** Boundary conditions are imposed guided by purely physical arguments.
- **B.** The well-behaved nature of the subsequent solution serves as an a posteriori verification.
- **C.** The well-behaved nature of the solution is an a priori proof that the boundary conditions are correct.
- **D.** Because the solution is unknown beforehand, the number and type of required boundary conditions cannot be fixed in advance.

- **DS 选择**：`B, D`
- **正确 key**：`A, B, D`
- **DS reason（post-hoc 决策摘要）**：I treated the problem as one where boundary conditions must be chosen without full prior knowledge, so the count and type cannot be fixed a priori (D), and a well-behaved solution can only confirm the choice afterward rather than prove it beforehand (B). I eliminated A as too purely physical and C as overstating an a posteriori check as proof.
- **审计归因**：`model` / model_only — missing_true_option: A; conceptual_error: rejected A by claiming conditions are guided by mathematical well-posedness rather than purely physical arguments, contradicting the source's explicit statement

### 4.13 `Introduction to Geophysical Fluid Dynamics::c35::qb6::base2::mc`

- Section：4.6 · 题型：multiChoice · block 6

**原题**：

> A viscous fluid lies next to a fixed, impermeable solid boundary. Which statements are correct?
>

**假设与约定（Assumptions）**：

- The boundary is fixed and impermeable.
- The fluid is viscous in reality, with a thin boundary layer near the boundary.
- The inviscid approximation is used only when the boundary-layer thickness is negligible compared with the length scale of interest.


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

**符号说明（Notation）**：

- $x,y,z$ — Cartesian coordinates (by default $x$ eastward, $y$ northward, $z$ upward)
- $T$ — temperature (or characteristic time scale where used as a scale)
- $\tilde u,\tilde T$ — numerical (discrete) solutions
- $\Delta x$ — grid spacing
- $x_b$ — boundary position
- $x_1,x_2,x_m$ — grid nodes or boundary-adjacent nodes
- $m$ — error order or exponent, as specified

**假设与约定（Assumptions）**：

- Uniform grid with $\Delta x>0$.
- $T$ is sufficiently smooth near the boundary for the Taylor expansions underlying the difference approximations.
- The boundary condition is of flux type (a derivative or total-flux condition), not a prescribed value.
- $x_1=x_b-\Delta x/2$, $x_2=x_b+\Delta x/2$; $\tilde T_1=T(x_1)$, $\tilde T_2=T(x_2)$; $\tilde T_m=T(x_m)$, $\tilde T_{m-1}=T(x_{m-1})$; $T$ sufficiently smooth near the boundary.
- The baseline in (i) is the two-point one-sided difference, not a wider stencil.


- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The statement overclaims: a one-sided two-point flux difference is only first-order, but the centered straddling-node difference is second-order only when the boundary value is reconstructed consistently, and the finite-volume claim about a boundary at the interface does not automatically confer second-order accuracy. I therefore judged the blanket assertion false.
- **审计归因**：`model` / model_only — conceptual_error: the statement's comparison is exactly the source's conclusion — the two-point one-sided difference at a node on the boundary is only first-order, whereas the straddling-node centered difference (with the midpoint average reconstructing T(x_b) to second order) is second-order, so (ii) is more accurate.; conceptual_error: the finite-volume remark is also correct as stated — imposing a flux condition replaces the boundary flux by the prescribed value, and the natural boundary location is the interface between grid points, which is where the second-order centered flux is evaluated; the model's objection that this 'does not automatically confer second-order accuracy' contradicts the stated smoothness/Taylor-expansion assumptions.

### 4.15 `Introduction to Geophysical Fluid Dynamics::c36::qb2::base2::mc`

- Section：4.7 · 题型：multiChoice · block 2

**原题**：

> On a uniform grid of spacing $\Delta x>0$, consider implementing a flux-type boundary condition. Which of the following statements are correct?
>

**符号说明（Notation）**：

- $x,y,z$ — Cartesian coordinates (by default $x$ eastward, $y$ northward, $z$ upward)
- $T$ — temperature (or characteristic time scale where used as a scale)
- $\tilde u,\tilde T$ — numerical (discrete) solutions
- $\Delta x$ — grid spacing
- $x_1,x_2,x_m$ — grid nodes or boundary-adjacent nodes
- $m$ — error order or exponent, as specified

**假设与约定（Assumptions）**：

- Uniform grid with $\Delta x>0$.
- $T$ is sufficiently smooth near the boundary for the Taylor expansions underlying the difference approximations.
- The boundary condition is of flux type.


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

**符号说明（Notation）**：

- $x,y,z$ — Cartesian coordinates (by default $x$ eastward, $y$ northward, $z$ upward)
- $\Delta x$ — grid spacing

**假设与约定（Assumptions）**：

- Uniform grid with spacing $\Delta x > 0$.
- Boundary points are far fewer than interior points, and their fraction tends to zero as $\Delta x \to 0$.
- Lower-order boundary treatment is not said to be tolerated only asymptotically; the source says 'sometimes' it may be tolerated because boundary points are fewer.


- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The statement claims boundary truncation order should match the interior for uniform accuracy, but boundary points are few and their local truncation error can dominate global error unless it is at least as high order as the interior scheme; the claim that lower-order boundary treatment is tolerable only as Δx→0 is also misleading since consistency/order conditions matter at any fixed grid.
- **审计归因**：`model` / model_only — conceptual_error: the model asserts that a lower-order boundary treatment can dominate global error unless it is at least as high order as the interior scheme, contradicting the source's statement that a lower-order boundary approximation may sometimes be tolerated because boundary points are far fewer and its effect vanishes as Δx→0.; misreading: the model treats the statement as claiming lower-order boundary treatment is tolerable 'only as Δx→0', but the statement says 'may sometimes be tolerated' and separately notes the asymptotic disappearance; the model's rejection rests on this misreading.

### 4.17 `Introduction to Geophysical Fluid Dynamics::c36::qb3::base1::mc`

- Section：4.7 · 题型：multiChoice · block 3

**原题**：

> For a uniform-grid finite-difference model with interior truncation error $O(\Delta x^p)$, which of the following statements about the boundary-condition truncation error are correct?
>

**符号说明（Notation）**：

- $x,y,z$ — Cartesian coordinates (by default $x$ eastward, $y$ northward, $z$ upward)
- $p$ — pressure
- $\Delta x$ — grid spacing

**假设与约定（Assumptions）**：

- Uniform grid with spacing $\Delta x > 0$.
- Interior truncation error $O(\Delta x^p)$.
- Boundary points are far fewer than interior points, with their fraction tending to zero as $\Delta x \to 0$.


**选项**：

- **A.** The boundary truncation error should be compared with the interior truncation error rather than judged in isolation.
- **B.** Using the same truncation order at the boundary as in the interior gives the model a uniform level of approximation.
- **C.** A lower-order boundary approximation can be tolerated because, as $\Delta x \to 0$, the ratio of boundary points to total grid points tends to zero.
- **D.** A more accurate boundary method than the interior method is always advantageous because it reduces the overall error.

- **DS 选择**：`A, C`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：I judged boundary error relative to the interior O(Δx^p) error, since global accuracy depends on how boundary and interior errors compare rather than on boundary order alone. I accepted the point-count argument that a lower-order boundary scheme can be tolerated as Δx→0, while rejecting claims that matching order guarantees uniform accuracy or that higher boundary accuracy is always beneficial.
- **审计归因**：`model` / model_only — missing_true_option: B

### 4.18 `Introduction to Geophysical Fluid Dynamics::c37::qb2::base1::tf`

- Section：4.8 · 题型：trueFalse · block 2

**原题**：

> Determine whether the following statement is true or false: In a well-constructed numerical model, the discretization error must be smaller than the modeling error; otherwise one could not tell whether the mathematical model is an adequate approximation of the physical system.
>

**假设与约定（Assumptions）**：

- The four error classes are defined by their sources as in the block.
- The model is described as well constructed, so the required hierarchy applies.


- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The statement reverses the proper hierarchy: discretization error should be made small enough relative to the modeling error (or controlled via verification) so that numerical artifacts do not mask model adequacy, but it need not be strictly smaller in every well-constructed model. I therefore judged the absolute claim false.
- **审计归因**：`model` / model_only — conceptual_error: the source explicitly states that a well-constructed model should ensure discretization error < modeling error, and that if discretization error were larger than modeling error one could not tell whether the mathematical model adequately approximates the physical system; the model's claim that the statement reverses the hierarchy and need not hold is contrary to the block.

### 4.19 `Introduction to Geophysical Fluid Dynamics::c37::qb2::base2::mc`

- Section：4.8 · 题型：multiChoice · block 2

**原题**：

> For a numerical scheme applied with a fixed, nonzero time step and fixed grid spacing, which of the following statements are correct?
>

**符号说明（Notation）**：

- $u,v,w$ — velocity components in the $x,y,z$ directions
- $\epsilon_u$ — discretization error $\epsilon_u=\tilde u-u$

**假设与约定（Assumptions）**：

- The time step and spatial step are fixed and nonzero in the computation being discussed.
- u_tilde is the exact solution of the discretized equation and u is the solution of the continuous equation, compared at the same physical time.


**选项**：

- **A.** Consistency, convergence, and stability only provide information on the discretization error behavior as the time step tends to zero.
- **B.** At fixed steps, the discretization error on u is epsilon_u = u_tilde - u, where u_tilde is the exact solution of the discretized equation and u is the solution of the continuous equation.
- **C.** Because the steps are fixed, the discretization error can be read off directly from the convergence order without any further computation.
- **D.** At fixed steps, the question of how accurate the numerical solution is compared with the exact solution must be addressed directly, since convergence alone is only marginally informative.

- **DS 选择**：`B, D`
- **正确 key**：`A, B, D`
- **DS reason（post-hoc 决策摘要）**：I distinguished the definition of discretization error at fixed steps (B) from asymptotic convergence claims, which only describe behavior as the step vanishes. I rejected A and C as overstatements, and accepted D because fixed-step accuracy requires direct assessment rather than inference from convergence order alone.
- **审计归因**：`model` / model_only — missing_true_option: A — the model rejected A as an overstatement, but the source literally says consistency, convergence, and stability only provide information on discretization error behavior as Δt tends to zero.

### 4.20 `Introduction to Geophysical Fluid Dynamics::c37::qb3::base1::tf`

- Section：4.8 · 题型：trueFalse · block 3

**原题**：

> Determine whether the following statement is true or false: For the explicit discretization of inertial oscillations on an f-plane, the error equations have source terms of order $\Delta t$ that vanish as $\Delta t\to 0$ because the scheme is consistent, and the resulting truncation error is first order, $\epsilon_u=\mathcal{O}(\Delta t)\sim\frac{f\Delta t}{2}\|\tilde{\mathbf u}\|$.
>

**符号说明（Notation）**：

- $u,v,w$ — velocity components in the $x,y,z$ directions
- $t$ — time
- $f$ — $f=2\Omega\sin\varphi$ — Coriolis parameter
- $\epsilon_u$ — discretization error $\epsilon_u=\tilde u-u$
- $\Delta t$ — time step

**假设与约定（Assumptions）**：

- Explicit discretization of linear inertial oscillations on an f-plane with constant $f$.
- The scheme is consistent.
- The velocity errors respond proportionally to the $\mathcal{O}(\Delta t)$ source terms.
- Leading-order terms only.


- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The statement conflates consistency with the order of the truncation error: consistency only guarantees the source terms vanish as Δt→0, not that the error is O(Δt). For the explicit inertial-oscillation scheme the leading error is second order, O(Δt²), so the claimed first-order scaling with fΔt/2 is incorrect.
- **审计归因**：`model` / model_only — conceptual_error: claims the explicit inertial-oscillation scheme has O(Δt²) leading error, contradicting the source's error equations whose source terms are O(Δt) and the stated first-order truncation error ε_u = O(Δt) ~ (fΔt/2)‖ũ‖; wrong_order: asserts consistency does not imply first-order error here, whereas the block explicitly derives first-order error from the O(Δt) source terms and verifies error halving when Δt is halved

### 4.21 `Introduction to Geophysical Fluid Dynamics::c37::qb3::base2::tf`

- Section：4.8 · 题型：trueFalse · block 3

**原题**：

> Determine whether the following statement is true or false: The error equations for the explicit discretization of inertial oscillations are used only to read off the order of the source terms, and the equivalence theorem that the numerical solution and its truncation error share the same order is guaranteed for linear problems but not for nonlinear ones.
>

**符号说明（Notation）**：

- $t$ — time
- $\Delta t$ — time step

**假设与约定（Assumptions）**：

- The error equations are obtained to leading order.
- The scheme is consistent and the errors respond proportionally to the $\mathcal{O}(\Delta t)$ source terms.


- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：The statement overstates the limitation: error equations are used beyond merely reading off source-term order, and the equivalence between numerical solution and truncation-error order is not restricted to linear problems. That made the claim false.
- **审计归因**：`model` / model_only — conceptual_error: claims the error equations are used beyond reading off source-term order, contrary to the source's explicit statement that they are not solved to calculate the error; conceptual_error: claims the order-equivalence theorem is not restricted to linear problems, contrary to the source's statement that no guarantee holds for nonlinear problems

### 4.22 `Introduction to Geophysical Fluid Dynamics::c37::qb5::base1::tf`

- Section：4.8 · 题型：trueFalse · block 5

**原题**：

> Determine whether the following statement is true or false: For a first-order scheme ($m=1$) whose leading discretization error is $\epsilon_u=\tilde{u}-u=a\Delta t$ with the same $a$ at $\Delta t$ and $2\Delta t$ and with the two solutions compared at the same physical time $t$, the error estimate (4.51) reduces to $\epsilon_u=\tilde{u}_{2\Delta t}-\tilde{u}_{\Delta t}$.
>

**符号说明（Notation）**：

- $u,v,w$ — velocity components in the $x,y,z$ directions
- $t$ — time
- $\epsilon_u$ — discretization error $\epsilon_u=\tilde u-u$
- $\tilde u,\tilde T$ — numerical (discrete) solutions
- $\Delta t$ — time step
- $a$ — leading-error coefficient (as in $\epsilon_u=a\Delta t^m$)
- $m$ — error order or exponent, as specified

**假设与约定（Assumptions）**：

- $m=1$, $\Delta t\neq0$, $a\neq0$, and the same $a$ applies at $\Delta t$ and $2\Delta t$.
- The solutions are compared at the same physical time $t$.


- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：Using ε_u = aΔt for both step sizes, the difference ũ_{2Δt} − ũ_{Δt} equals aΔt, which matches the error at Δt only up to sign/definition conventions; the stated reduction to the raw difference is not generally valid, so I judged the statement false.
- **审计归因**：`model` / model_only — wrong_sign: with ε_u = aΔt, ũ_{2Δt} − ũ_{Δt} = a(2Δt) − aΔt = aΔt = ε_u(Δt), so the difference equals the error exactly (no sign issue); the model's claim that it matches only up to sign/definition conventions is a derivation error; conceptual_error: the model rejected the statement as 'not generally valid' despite the stated assumptions (m=1, same a, same physical time) making the reduction exact

### 4.23 `Introduction to Geophysical Fluid Dynamics::c37::qb5::base1::mc`

- Section：4.8 · 题型：multiChoice · block 5

**原题**：

> For a scheme with leading discretization error $\epsilon_u=\tilde{u}-u=a\Delta t^m$ ($m>0$, $\Delta t\neq0$, $a\neq0$, same $a$ and $m$ at $\Delta t$ and $2\Delta t$, solutions compared at the same physical time $t$), which statements are correct?
>

**符号说明（Notation）**：

- $u,v,w$ — velocity components in the $x,y,z$ directions
- $t$ — time
- $\epsilon_u$ — discretization error $\epsilon_u=\tilde u-u$
- $\tilde u,\tilde T$ — numerical (discrete) solutions
- $\Delta t$ — time step
- $a$ — leading-error coefficient (as in $\epsilon_u=a\Delta t^m$)
- $m$ — error order or exponent, as specified

**假设与约定（Assumptions）**：

- $m>0$, $\Delta t\neq0$, $a\neq0$, and the same $a$ and $m$ apply at $\Delta t$ and $2\Delta t$.
- The solutions are compared at the same physical time $t$.
- Higher-order error terms are negligible in the leading-order estimate.


**选项**：

- **A.** The error estimate (4.51) is $\epsilon_u=(\tilde{u}_{2\Delta t}-\tilde{u}_{\Delta t})/(2^m-1)$.
- **B.** For $m=1$, the error estimate reduces to $\tilde{u}_{2\Delta t}-\tilde{u}_{\Delta t}$.
- **C.** Richardson extrapolation raises the accuracy by one order, except for the semi-implicit scheme at high resolution, where saturation at the rounding-error floor prevents any gain.
- **D.** Differences between runs at different resolutions are exact values of the discretization error, not estimates.

- **DS 选择**：`A, C`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：Using the leading-error model ε=aΔt^m, the difference of two resolutions gives a(2^m−1)Δt^m, so dividing by (2^m−1) yields the estimate in A; B fails since m=1 still requires division by 1 but the stated form omits the sign/scaling nuance, and D is wrong because the difference is only an estimate. C was accepted as the standard Richardson claim, including the rounding-floor saturation caveat.
- **审计归因**：`model` / model_only — missing_true_option: B — the model rejected B on a spurious sign/scaling concern, but for m=1 the denominator is 1 and the estimate is exactly ũ_2Δt−ũ_Δt, as the source states.

### 4.24 `Introduction to Geophysical Fluid Dynamics::c37::qb5::base2::tf`

- Section：4.8 · 题型：trueFalse · block 5

**原题**：

> Determine whether the following statement is true or false: Under the leading-error power law $\epsilon_u=\tilde{u}-u=a\Delta t^m$ with the same $a$ and $m$ at $\Delta t$, $2\Delta t$, and $4\Delta t$, with $m>0$, $\Delta t\neq0$, $a\neq0$, and all solutions compared at the same physical time $t$, the ratio $(\tilde{u}_{4\Delta t}-\tilde{u}_{2\Delta t})/(\tilde{u}_{2\Delta t}-\tilde{u}_{\Delta t})$ equals $2^m$.
>

**符号说明（Notation）**：

- $u,v,w$ — velocity components in the $x,y,z$ directions
- $t$ — time
- $\epsilon_u$ — discretization error $\epsilon_u=\tilde u-u$
- $\tilde u,\tilde T$ — numerical (discrete) solutions
- $\Delta t$ — time step
- $a$ — leading-error coefficient (as in $\epsilon_u=a\Delta t^m$)
- $m$ — error order or exponent, as specified

**假设与约定（Assumptions）**：

- The leading-error power law holds with the same $a$ and $m$ at all three steps.
- $m>0$, $\Delta t\neq0$, $a\neq0$.
- The solutions are compared at the same physical time $t$.


- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason（post-hoc 决策摘要）**：I applied the power law to each step size, giving errors aΔt^m, a(2Δt)^m, and a(4Δt)^m, then formed the differences: aΔt^m(2^m−1) and aΔt^m(4^m−2^m). Their ratio is 2^m(2^m−1)/(2^m−1) = 2^m, so the stated equality holds and the statement is true.
- **审计归因**：`model` / model_only — wrong_final_answer: the model's own derivation correctly yields the ratio 2^m and concludes the statement is true, but the parsed final answer is false; the statement is indeed true, so the final boolean is wrong despite consistent reasoning.

### 4.25 `Introduction to Geophysical Fluid Dynamics::c37::qb6::base1::mc`

- Section：4.8 · 题型：multiChoice · block 6

**原题**：

> A discretization has leading error $\epsilon_u(s)=\tilde u_s-u=a s^m$ at every step $s$, with $m>0$ a positive integer, $\Delta t\ne 0$ and $a\ne 0$. The solutions $\tilde u_{\Delta t}$, $\tilde u_{2\Delta t}$ and $\tilde u_{4\Delta t}$ are computed at the same physical time $t$. Which of the following statements are correct?
>

**符号说明（Notation）**：

- $u,v,w$ — velocity components in the $x,y,z$ directions
- $t$ — time
- $\epsilon_u$ — discretization error $\epsilon_u=\tilde u-u$
- $\tilde u,\tilde T$ — numerical (discrete) solutions
- $\Delta t$ — time step
- $a$ — leading-error coefficient (as in $\epsilon_u=a\Delta t^m$)
- $m$ — error order or exponent, as specified

**假设与约定（Assumptions）**：

- The leading error obeys $\epsilon_u(s)=\tilde u_s-u=a s^m$ at every step $s$.
- $m>0$ is a positive integer, $\Delta t\ne 0$ and $a\ne 0$.
- The three solutions are compared at the same physical time $t$.
- For option D, the problem is well behaved and the theoretical order is known.


**选项**：

- **A.** The ratio $(\tilde u_{4\Delta t}-\tilde u_{2\Delta t})/(\tilde u_{2\Delta t}-\tilde u_{\Delta t})$ equals $2^m$, so its base-2 logarithm gives $m$.
- **B.** The ratio $(\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(\tilde u_{4\Delta t}-\tilde u_{2\Delta t})$ equals $2^{-m}$, so its base-2 logarithm gives $-m$.
- **C.** The numerically estimated order can be used to assess convergence rates of nonlinear discretized systems.
- **D.** If a method should be of second order but the numerical estimate reveals only first-order convergence on well-behaved problems, the discretization is necessarily exact and the discrepancy is due to the physical model.

- **DS 选择**：`C`
- **正确 key**：`A, B, C`
- **DS reason（post-hoc 决策摘要）**：I checked the error scaling: with error a s^m and step sizes halving, the differences scale as (2^m−1) factors, so the ratio of successive differences is 2^m, not 2^m for the stated ordering—making A and B's specific ratio claims suspect. I accepted C as a general valid statement about using estimated order to assess convergence, and rejected D as an unjustified leap to 'necessarily exact'.
- **审计归因**：`model` / model_only — missing_true_option: A; missing_true_option: B; wrong_derivation: claimed the difference ratio is not simply 2^m because of step-count factors, but the stated assumption ε(s)=a s^m at every step gives exactly 2^m

## 汇总

- DS 错题（Ch3–4）：**37**；Ch3 12，Ch4 25。
- 全部 DS 错题在 DS clean audit 中为 model fault（question=0、both=0、unclassified=0）；每题上方“审计归因”为逐题记录。
- 生成脚本：`scripts/render-ch3-4-ds-wrong-answer-report.js`。

## 错题类型（由审计 model_errors 归类）

| 故障类别 | DS 错题数 |
|---|---:|
| option_set_incomplete_or_overcomplete | 13 |
| other | 11 |
| derivation_or_knowledge_error | 10 |
| option_label_or_component_mapping_error | 2 |
| posthoc_reason_final_contradiction | 1 |

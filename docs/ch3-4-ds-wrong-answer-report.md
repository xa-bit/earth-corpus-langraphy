# Ch3–4 DeepSeek 单模型错题报告

- Eval：`section-ch3-4-block-qa-eval-v1`（completed）
- 模型：`deepseek-v4.1-flash`（DeepSeek V4.1 Flash；只含 DS 错题，不含 Qwen）
- 范围：Ch3–4 objective（True/False · Single Choice · Multi Choice）；**DS 错题 52 道** / objective 共 294 道
- DS clean audit：`byFault={"model":52,"question":0,"both":0,"unclassified":0}`，stale=0，auditIncomplete=0
- 报告生成：2027-01-01T18:00:09.487Z

## Chapter 3 — 15 道 DS 错题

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
- **DS reason**：For the y-momentum equation, the Coriolis acceleration is the cross product of the rotation vector with velocity, giving a term proportional to −f_* u (with f_* the vertical-rotation parameter) inside the acceleration bracket; the other options mix in v or w terms that belong to the x or z equations.
- **审计归因**：`model` / model_only — wrong_component: the model assigns the vertical-rotation term −f_* u (which belongs to the z-equation 3.4) to the y-equation; wrong_formula: the y-equation (3.3) contains f u, not −f_* u; the model also mislabels f_* as the vertical-rotation parameter; selected_false_option: C instead of the true option B

### 3.2 `Introduction to Geophysical Fluid Dynamics::c23::qb1::base2::tf`

- Section：3.2 · 题型：trueFalse · block 1

**原题**：

> Determine whether the following statement is true or false: In the momentum equations, the pressure force is equal and opposite to the pressure gradient, and the viscous force involves derivatives of the stress tensor τ, whose components represent normal and shear stresses due to friction.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason**：The statement claims pressure force is equal and opposite to the pressure gradient, but the pressure force is the negative gradient itself, not a separate opposing quantity; the viscous stress description is otherwise standard, so the statement is false.
- **审计归因**：`model` / model_only — conceptual_error: misreads 'equal and opposite to the pressure gradient' as requiring a separate force; the source explicitly states the pressure force is equal and opposite to the pressure gradient, i.e. the force is -∇p, which is exactly what the statement says; wrong_derivation: the model's claim that the pressure force is 'the negative gradient itself, not a separate opposing quantity' is precisely the standard meaning of 'equal and opposite to the pressure gradient', so it does not make the statement false

### 3.3 `Introduction to Geophysical Fluid Dynamics::c23::qb2::base1::tf`

- Section：3.2 · 题型：trueFalse · block 2

**原题**：

> Determine whether the following statement is true or false: The effective gravitational force per unit volume is ρg, the sum of the true gravitational force and the centrifugal force, and because it is directed vertically downward it appears only in the vertical component of the momentum equations.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason**：The effective gravity combines true gravity and centrifugal force, but the centrifugal component is horizontal (radially outward), so the combined vector is not purely vertical and can contribute to horizontal momentum components; hence the statement is false.
- **审计归因**：`model` / model_only — conceptual_error: claims the centrifugal component is horizontal/radially outward, whereas the centrifugal force is directed away from the rotation axis and, on the rotating Earth, is predominantly vertical (equatorially outward, poleward/upward at mid-latitudes); the source explicitly states the effective gravity is directed vertically downward; wrong_derivation: infers from the false claim of a horizontal centrifugal component that effective gravity contributes to horizontal momentum equations, contradicting the source statement that the term occurs only in the third (vertical) equation

### 3.4 `Introduction to Geophysical Fluid Dynamics::c23::qb2::base2::mc`

- Section：3.2 · 题型：multiChoice · block 2

**原题**：

> Which of the following statements about the coordinate validity and closure of the momentum equations are correct?
>

**选项**：

- **A.** The Cartesian momentum equations hold only if the domain dimension is much shorter than the Earth's radius.
- **B.** On Earth, a length scale not exceeding 1000 km is usually acceptable for the Cartesian equations.
- **C.** The three momentum equations (3.2)–(3.4) involve only the velocity components u, v and w, so together with mass conservation they form a closed system.
- **D.** The three momentum equations involve the pressure p and the density ρ in addition to u, v and w; mass conservation provides an equation for ρ, but one additional equation is still required.

- **DS 选择**：`A, D`
- **正确 key**：`A, B, D`
- **DS reason**：I applied the standard scale analysis: Cartesian momentum equations are valid only when the horizontal domain is small compared with Earth's radius, so A holds and B's 1000 km threshold is too generous. For closure, I noted the momentum equations contain p and ρ alongside u, v, w, and mass conservation gives only one equation for ρ, leaving an equation of state still needed, so D holds and C is wrong.
- **审计归因**：`model` / model_only — missing_true_option: B; wrong_claim: asserted the 1000 km threshold is 'too generous', contradicting the source statement that a length scale not exceeding 1000 km is usually acceptable

### 3.5 `Introduction to Geophysical Fluid Dynamics::c25::qb2::base1::sc`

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
- **DS reason**：Substituted 𝔳 = 1/ρ into the pressure work term, giving d𝔳/dt = −(1/ρ²)dρ/dt, so W = p d𝔳/dt = −(p/ρ²)dρ/dt; subtracting W in the first law yields a plus (p/ρ²)dρ/dt term, matching option A and eliminating B, C, and D.
- **审计归因**：`model` / model_only — wrong_sign: model wrote W = −(p/ρ²)dρ/dt and then claimed subtracting W yields a plus term, but −W = +(p/ρ²)dρ/dt, so the resulting equation has + (p/ρ²)dρ/dt, i.e. option B, not A; wrong_derivation: model's own algebra contradicts its stated conclusion; it selected the option with the minus sign

### 3.6 `Introduction to Geophysical Fluid Dynamics::c25::qb2::base1::mc`

- Section：3.4 · 题型：multiChoice · block 2

**原题**：

> For a fluid parcel with density ρ and specific volume 𝔳 = 1/ρ, internal energy e = C_v T (constant C_v), and heat input only by Fourier conduction Q = (k_T/ρ)∇²T, which of the following statements about the pressure-work term are correct?
>

**选项**：

- **A.** The pressure work per unit mass and per unit time is W = p d𝔳/dt.
- **B.** Because 𝔳 = 1/ρ, the pressure work can be written W = +(p/ρ²) dρ/dt.
- **C.** Substituting W into C_v dT/dt = Q − W gives C_v dT/dt = (k_T/ρ)∇²T + (p/ρ²) dρ/dt.
- **D.** The pressure-work term has the dimensions of temperature per unit time.

- **DS 选择**：`A, B, C`
- **正确 key**：`A, C`
- **DS reason**：Pressure work per unit mass is p d𝔳/dt, and since 𝔳 = 1/ρ, d𝔳/dt = −(1/ρ²)dρ/dt, so W = −(p/ρ²)dρ/dt; substituting into C_v dT/dt = Q − W yields the plus sign in C. D was rejected because pressure work has dimensions of energy per mass per time, not temperature per time.
- **审计归因**：`model` / model_only — wrong_sign: model states d𝔳/dt = −(1/ρ²)dρ/dt but then writes W = −(p/ρ²)dρ/dt and selects B, whose text asserts W = +(p/ρ²)dρ/dt; the model's own derivation contradicts B; extra_option: B selected although its plus sign is false

### 3.7 `Introduction to Geophysical Fluid Dynamics::c26::qb2::base1::sc`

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
- **DS reason**：The seven-variable set includes thermodynamic quantities (p, ρ, T) alongside velocity and q; an ideal gas requires the equation of state to relate p, ρ, and T, closing the system. Salt and humidity equations apply to other fluids, and a fourth momentum equation is not part of the standard set.
- **审计归因**：`model` / model_only — wrong_option: selected C (equation of state 3.7) instead of B (humidity equation 3.17); conceptual_error: misidentified the equation closing the seventh variable q; the equation of state closes the p–ρ–T relation, while q is governed by the humidity equation

### 3.8 `Introduction to Geophysical Fluid Dynamics::c26::qb2::base1::mc`

- Section：3.5 · 题型：multiChoice · block 2

**原题**：

> For air (or any ideal gas), which of the following are among the seven governing variables and their matching equations?
>

**选项**：

- **A.** Specific humidity $q$, governed by the humidity equation (3.17)
- **B.** Salinity $S$, governed by the salt equation (3.16)
- **C.** Temperature $T$, governed by the energy equation (3.12)
- **D.** Density $\rho$, governed by the equation of state (3.7)

- **DS 选择**：`C, D`
- **正确 key**：`A, C, D`
- **DS reason**：For an ideal gas like air, the governing set includes temperature via the energy equation and density via the equation of state. I eliminated specific humidity and salinity because those belong to moist-air and seawater formulations, not the dry ideal-gas set.
- **审计归因**：`model` / model_only — missing_true_option: A; conceptual_error: the model treated specific humidity q as belonging only to a moist-air formulation, but the source explicitly includes q among the seven air variables governed by the humidity equation (3.17)

### 3.9 `Introduction to Geophysical Fluid Dynamics::c26::qb2::base2::sc`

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
- **DS reason**：Seawater has seven variables but only six independent conservation/momentum equations, so the remaining variable is closed by a constitutive relation linking density to pressure, temperature, and salinity—the equation of state. Humidity is irrelevant to seawater, and a fourth momentum equation is not part of the set.
- **审计归因**：`model` / model_only — wrong_option: selected C (equation of state 3.7, the air relation) instead of B (salt equation 3.16); conceptual_error: misidentified the equation closing the seventh variable S; the salt equation governs S, while the equation of state is a constitutive relation for density

### 3.10 `Introduction to Geophysical Fluid Dynamics::c26::qb2::base3::sc`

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
- **DS reason**：The block states air has seven variables (u,v,w,p,rho,T,q) with continuity, three momentum, state, energy, and humidity equations (7 equations), and seawater has seven variables (u,v,w,p,rho,T,S) with continuity, three momentum, energy, state, and salt equations (7 equations). Thus only option B is true. The model answered A, incorrectly claiming seawater has only six equations.
- **审计归因**：`model` / model_only — wrong_equation_count: seawater has 7 equations (continuity, 3 momentum, energy, state, salt), not 6; selected A instead of B

### 3.11 `Introduction to Geophysical Fluid Dynamics::c27::qb3::base1::sc`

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
- **DS reason**：Dividing the momentum equations by ρ0 and using ν=μ/ρ0 yields viscous terms ν∇²u and ν∇²v, exactly as in (3.21)–(3.22), so B is the only true option. The model chose C, which reintroduces the factor ρ0 and gives μ∇²u, μ∇²v, the form before division by ρ0.
- **审计归因**：`model` / model_only — wrong_factor: selected ρ0ν∇²u, ρ0ν∇²v (= μ∇²u, μ∇²v) instead of the post-division ν∇²u, ν∇²v

### 3.12 `Introduction to Geophysical Fluid Dynamics::c27::qb4::base2::mc`

- Section：3.7 · 题型：multiChoice · block 4

**原题**：

> Under the Boussinesq approximation for water with constant reference density $\rho_0>0$, volume continuity $\partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0$, constant specific heat $C_v$, and thermal conductivity $k_T$, which statements are correct?
>

**选项**：

- **A.** The hydrostatic pressure $p_0(z)=P_0-\rho_0 g z$ has zero derivatives with respect to $x$ and $y$.
- **B.** Volume continuity eliminates the middle term in the energy equation, leaving $\rho C_v\,dT/dt=k_T\nabla^2T$.
- **C.** The thermal diffusivity is $\kappa_T=k_T/(\rho_0 C_v)$.
- **D.** The hydrostatic pressure $p_0(z)$ has a nonzero horizontal gradient that must be retained in the horizontal momentum equations.

- **DS 选择**：`A, C`
- **正确 key**：`A, B, C`
- **DS reason**：The Boussinesq reference pressure depends only on z, so its horizontal gradients vanish (A, not D). Volume continuity removes the dilatation term in the energy equation, but the material derivative still contains advection, so B is wrong; thermal diffusivity is k_T/(ρ₀C_v), confirming C.
- **审计归因**：`model` / model_only

### 3.13 `Introduction to Geophysical Fluid Dynamics::c27::qb5::base2::mc`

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
- **DS reason**：The source directly supports A (molecular diffusion invalidates equality, producing salt fingers), B (turbulent eddies mix salt and heat equally with much larger diffusivities), and C (the value 10^-2 m^2/s is frequently adopted). D is explicitly denied by the text, which says the density equation is not mass conservation. The model selected only A and B, omitting the true option C.
- **审计归因**：`model` / model_only — missing_true_option: C

### 3.14 `Introduction to Geophysical Fluid Dynamics::c27::qb6::base2::mc`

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
- **DS reason**：Under the stated Boussinesq assumptions, rho0 replaces actual density in horizontal momentum (A), rho' is retained in the gravity/buoyancy term (B), and total pressure enters only through the equation of state (D). Option C is false because p after dropping primes is perturbation/dynamic pressure. The model selected only A and B, omitting the true option D.
- **审计归因**：`model` / model_only — missing_true_option: D

### 3.15 `Introduction to Geophysical Fluid Dynamics::c29::qb2::mc`

- Section：3.9 · 题型：multiChoice · block 2

**原题**：

> The conservative temperature equation $\partial T/\partial t + \partial q/\partial x = 0$, with $q = uT - \kappa_T \partial T/\partial x$, is integrated exactly over the cell $x_{i-1/2} < x < x_{i+1/2}$ of width $\Delta x_i$, giving $\frac{d\bar{T}_i}{dt} + \frac{q_{i+1/2} - q_{i-1/2}}{\Delta x_i} = 0$ with $\bar{T}_i = \frac{1}{\Delta x_i}\int_{x_{i-1/2}}^{x_{i+1/2}} T\,dx$. Which of the following statements are correct?
>

**选项**：

- **A.** The equation is exact, because it was obtained by integrating the continuous conservation law over the cell without approximation.
- **B.** The equation is closed, because the interface fluxes $q_{i\pm 1/2}$ are fully determined by the cell average $\bar{T}_i$.
- **C.** The equation is unclosed, because it contains both the cell average $\bar{T}_i$ and interface fluxes that depend on the local continuous temperature field.
- **D.** Spatial averaging over $\Delta x_i$ retains only information at scales longer than $\Delta x_i$, so an approximate way of assessing the local interface fluxes from average temperature values must be introduced.

- **DS 选择**：`C, D`
- **正确 key**：`A, C, D`
- **DS reason**：Exact integration of ∂T/∂t + ∂q/∂x = 0 over the cell yields the stated equation with no approximation, so A is literally true; the equation is nevertheless unclosed because q_{i±1/2} depends on local continuous T, so C is true; and the source explicitly says averaging retains only scales longer than Δx_i and requires an approximate flux assessment, so D is true. B is false. The model selected only C and D, omitting the true option A, so its answer set is not exactly the complete true set.
- **审计归因**：`model` / model_only — missing_true_option: A

## Chapter 4 — 37 道 DS 错题

### 4.1 `Introduction to Geophysical Fluid Dynamics::c30::qb2::base1::mc`

- Section：4.1 · 题型：multiChoice · block 2

**原题**：

> For a turbulent velocity field with Reynolds decomposition $u=\langle u\rangle+u'$, $v=\langle v\rangle+v'$, linear averaging, mean fields invariant under averaging and pullable out of averages ($\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$, $\langle\langle v\rangle u'\rangle=\langle v\rangle\langle u'\rangle$, and $\langle\langle u\rangle\langle v\rangle\rangle=\langle u\rangle\langle v\rangle$) and pullable out of averages ($\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$, $\langle\langle v\rangle u'\rangle=\langle v\rangle\langle u'\rangle$), and $\langle u'\rangle=\langle v'\rangle=0$, which of the following statements are correct?
>

**选项**：

- **A.** $\langle uv\rangle=\langle u\rangle\langle v\rangle+\langle u'v'\rangle$.
- **B.** The cross terms $\langle\langle u\rangle v'\rangle$ and $\langle\langle v\rangle u'\rangle$ vanish because $\langle u'\rangle=\langle v'\rangle=0$.
- **C.** In general $\langle uv\rangle\neq\langle u\rangle\langle v\rangle$.
- **D.** The identity $\langle uv\rangle=\langle u\rangle\langle v\rangle+\langle u'v'\rangle$ requires the fluctuations to be uncorrelated.

- **DS 选择**：`A, C`
- **正确 key**：`A, B, C`
- **DS reason**：Expanding ⟨uv⟩ = ⟨(⟨u⟩+u')(⟨v⟩+v')⟩ and using linearity, mean invariance, and zero-mean fluctuations gives ⟨u⟩⟨v⟩ + ⟨u'v'⟩, so A holds; the cross terms vanish via ⟨u'⟩=⟨v'⟩=0, not by any correlation assumption, so B and D are wrong, and C follows since ⟨u'v'⟩ need not vanish.
- **审计归因**：`model` / model_only — missing_true_option: B — the model's reason states the cross terms vanish via ⟨u'⟩=⟨v'⟩=0, which is exactly option B's content, yet B was omitted from the selected set.

### 4.2 `Introduction to Geophysical Fluid Dynamics::c30::qb2::base2::mc`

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
- **DS reason**：Averaging the flux-form equation term by term is valid under the stated linearity and derivative-commutation rules, giving A. Expanding the convective products via the product-average rule isolates the Reynolds-stress divergences with a minus sign on the right-hand side, giving B; C and D fail because the mean equation is not otherwise unchanged and zero-mean fluctuations do not make covariances vanish.
- **审计归因**：`model` / model_only — missing_true_option: C; The model's reason incorrectly says C fails because the mean equation is not otherwise unchanged, contradicting the source statement that the averaged equation has the same form apart from the added fluctuation-correlation terms.

### 4.3 `Introduction to Geophysical Fluid Dynamics::c30::qb3::base2::tf`

- Section：4.1 · 题型：trueFalse · block 3

**原题**：

> Determine whether the following statement is true or false: In the Reynolds-averaged momentum equations, the Reynolds stresses add to the viscous stresses, but because their form differs from the Newtonian viscous stress, the averaged turbulent flow behaves as a non-Newtonian fluid.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason**：The Reynolds stresses are modeled as an effective turbulent viscosity in the averaged equations, so the mean flow is still treated as Newtonian-like; the statement's claim that it behaves as a non-Newtonian fluid is therefore false.
- **审计归因**：`model` / model_only — conceptual_error: the source explicitly states that the Reynolds stresses add to the viscous stresses and, because their form differs from the Newtonian viscous stress, the averaged turbulent flow behaves as a non-Newtonian fluid; the model instead invokes an effective turbulent viscosity closure not present in the block and reverses the statement's truth value.

### 4.4 `Introduction to Geophysical Fluid Dynamics::c30::qb3::base2::mc`

- Section：4.1 · 题型：multiChoice · block 3

**原题**：

> Which statements correctly describe the Reynolds stresses and the averaged momentum equations?
>

**选项**：

- **A.** The Reynolds stresses act as additional frictional stresses in the mean momentum balance.
- **B.** The Reynolds stresses have the same form as the Newtonian viscous stresses and are therefore proportional to the mean strain rate with the same constant viscosity $\nu$.
- **C.** Because the Reynolds stresses differ in form from the viscous stresses, the averaged turbulent flow behaves as a non-Newtonian fluid.
- **D.** Applying the same averaging procedure to the $y$- and $z$-momentum equations yields corresponding averaged equations containing the appropriate Reynolds-stress terms.

- **DS 选择**：`A, D`
- **正确 key**：`A, C, D`
- **DS reason**：Reynolds stresses enter the averaged momentum equation as extra stress terms, so A holds, and the same averaging applied to the y- and z-momentum equations gives analogous terms, so D holds. I rejected B because the turbulent stresses are not proportional to mean strain rate with constant ν, and C because non-Newtonian behavior is not implied.
- **审计归因**：`model` / model_only — missing_true_option: C; conceptual_error: rejected the source's explicit non-Newtonian interpretation

### 4.5 `Introduction to Geophysical Fluid Dynamics::c30::qb4::base2::tf`

- Section：4.1 · 题型：trueFalse · block 4

**原题**：

> Determine whether the following statement is true or false: In the Reynolds-averaged $z$-momentum equation (4.6), under the Boussinesq approximation with constant $\rho_0\neq 0$ and constant $\nu$, the buoyancy term $-g\langle\rho\rangle$ appears on the right-hand side, and the three Reynolds-stress terms enter as $-\partial\langle u'w'\rangle/\partial x$, $-\partial\langle v'w'\rangle/\partial y$, and $-\partial\langle w'w'\rangle/\partial z$ grouped with the viscous fluxes.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason**：I checked the RANS z-momentum form under Boussinesq: buoyancy enters as -g⟨ρ⟩/ρ0 (or g⟨ρ⟩/ρ0 with sign convention), and the Reynolds stresses appear as -∂⟨u'w'⟩/∂x - ∂⟨v'w'⟩/∂y - ∂⟨w'w'⟩/∂z. The statement's missing ρ0 normalization and grouping made it false.
- **审计归因**：`model` / model_only — wrong_formula: the source equation (4.6) has the buoyancy term as -g⟨ρ⟩, not -g⟨ρ⟩/ρ0; the model incorrectly required a ρ0 normalization.; wrong_derivation: the model treated the absence of ρ0 normalization as making the statement false, although the statement matches equation (4.6) exactly.

### 4.6 `Introduction to Geophysical Fluid Dynamics::c30::qb4::base2::mc`

- Section：4.1 · 题型：multiChoice · block 4

**原题**：

> Under the Boussinesq approximation with constant reference density $\rho_0\neq 0$, constant kinematic viscosity $\nu$, and Reynolds averaging that commutes with derivatives and satisfies $\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$ and $\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$, which statements about the averaged $z$-momentum equation (4.6) are correct?
>

**选项**：

- **A.** The left-hand side contains $-f_*\langle u\rangle$ and $-\frac{1}{\rho_0}\partial\langle p\rangle/\partial z$, and the right-hand side contains the buoyancy term $-g\langle\rho\rangle$.
- **B.** The Reynolds-stress terms are $-\partial\langle u'w'\rangle/\partial x$, $-\partial\langle v'w'\rangle/\partial y$, and $-\partial\langle w'w'\rangle/\partial z$.
- **C.** The buoyancy term appears on the left-hand side as $-g\langle\rho\rangle$.
- **D.** The viscous and Reynolds-stress contributions are grouped as $\partial/\partial x(\nu\partial\langle w\rangle/\partial x-\langle u'w'\rangle)+\partial/\partial y(\nu\partial\langle w\rangle/\partial y-\langle v'w'\rangle)+\partial/\partial z(\nu\partial\langle w\rangle/\partial z-\langle w'w'\rangle)$.

- **DS 选择**：`B, D`
- **正确 key**：`A, B, D`
- **DS reason**：Reynolds averaging of the z-momentum equation yields the divergence of the combined viscous-plus-Reynolds stress, matching D, and the fluctuating w'w' and u'w', v'w' correlations give the stress terms in B. I rejected A and C because the buoyancy term is conventionally written with the density perturbation and placed on the right-hand side, not as -g⟨ρ⟩ on the left.
- **审计归因**：`model` / model_only — missing_true_option: A; conceptual_error: rejected A on the false ground that the buoyancy term is 'conventionally' written with the density perturbation and placed on the right; the source equation (4.6) explicitly has -g⟨ρ⟩ on the right and -f_*⟨u⟩, -(1/ρ0)∂⟨p⟩/∂z on the left, so A is literally true

### 4.7 `Introduction to Geophysical Fluid Dynamics::c31::qb3::mc`

- Section：4.2 · 题型：multiChoice · block 3

**原题**：

> Consider the eddy-diffusive closure of the density (energy) equation in which molecular diffusion of heat and salt is replaced by the dispersing effect of unresolved turbulent and sub-grid motions, with horizontal eddy diffusivity $\mathcal{A}$ (equal to the horizontal eddy viscosity used for momentum) and vertical eddy diffusivity $\kappa_E$ (distinct from the vertical eddy viscosity $\nu_E$). Which of the following statements are correct?
>

**选项**：

- **A.** The horizontal eddy diffusivity for density is taken equal to the horizontal eddy viscosity $\mathcal{A}$ used in the momentum equations.
- **B.** The vertical eddy diffusivity for density is taken equal to the vertical eddy viscosity $\nu_E$.
- **C.** The linear continuity equation $\partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0$ is not modified by this eddy-diffusion closure.
- **D.** The eddy coefficients are kept inside the spatial derivatives, giving terms such as $\partial_x(\mathcal{A}\,\partial\rho/\partial x)$ and $\partial_z(\kappa_E\,\partial\rho/\partial z)$.

- **DS 选择**：`A, C`
- **正确 key**：`A, C, D`
- **DS reason**：The stem explicitly sets horizontal eddy diffusivity equal to the horizontal eddy viscosity A, so A is correct, while vertical diffusivity κ_E is stated to differ from ν_E, eliminating B. Eddy diffusion acts only on the density equation and does not alter the continuity equation, so C holds; D was rejected because the closure treats the eddy coefficients as constants pulled outside the derivatives.
- **审计归因**：`model` / model_only — missing_true_option: D; conceptual_error: the model incorrectly assumed the eddy coefficients are constants pulled outside the derivatives, contradicting Eq. (4.8) and the stated assumption that they may vary in space.

### 4.8 `Introduction to Geophysical Fluid Dynamics::c31::qb4::tf`

- Section：4.2 · 题型：trueFalse · block 4

**原题**：

> Determine whether the following statement is true or false: The Smagorinsky horizontal eddy-viscosity formula $\mathcal{A} = \Delta x\,\Delta y\sqrt{(\partial u/\partial x)^2 + (\partial v/\partial y)^2 + \tfrac{1}{2}(\partial u/\partial y + \partial v/\partial x)^2}$, with $\Delta x,\Delta y$ the local grid dimensions and $(u,v)$ the resolved horizontal velocity, does not satisfy invariance under rotation of the horizontal coordinate system, yet it is often used in numerical models.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason**：I checked the formula's tensor structure: the squared terms combine the normal-strain components and the symmetric shear strain, forming a rotationally invariant scalar contraction, so the eddy viscosity is invariant under horizontal coordinate rotation. Therefore the claim of non-invariance is false.
- **审计归因**：`model` / model_only — conceptual_error: the model claims the expression is a rotationally invariant scalar contraction, but it is not. Under a horizontal rotation, the normal-strain terms (∂u/∂x)^2 + (∂v/∂y)^2 are not invariant; the invariant combination is (∂u/∂x)^2 + (∂v/∂y)^2 + (∂u/∂y + ∂v/∂x)^2 (or equivalently the full strain-rate contraction), whereas the given formula uses only half of the shear term and omits the antisymmetric part, so it fails rotational invariance.

### 4.9 `Introduction to Geophysical Fluid Dynamics::c32::qb2::mc`

- Section：4.3 · 题型：multiChoice · block 2

**原题**：

> For a large-scale geophysical flow with horizontal length scale $L>0$, depth scale $H>0$ with $H\ll L$, horizontal velocity scale $U>0$, and vertical velocity scale $W\ge 0$, the reduced continuity equation has terms of scales $U/L$, $U/L$, and $W/H$ (with $|\partial u/\partial x|$, $|\partial v/\partial y|$ of order $U/L$ and $|\partial w/\partial z|$ of order $W/H$), and a bottom boundary exists somewhere. Which statements are correct?
>

**选项**：

- **A.** The case $W/H \gg U/L$ is inadmissible because it would give $\partial w/\partial z = 0$ at leading order, making $w$ constant in the vertical and forcing lateral convergence.
- **B.** The case $W/H \ll U/L$ is acceptable and gives the leading two-dimensional balance $\partial u/\partial x + \partial v/\partial y = 0$.
- **C.** The case $W/H \sim U/L$ is acceptable and implies a three-way balance among the continuity terms.
- **D.** The admissible cases imply $W \gtrsim (H/L)U$, so that $W$ is at least of order $(H/L)U$.

- **DS 选择**：`B, C, D`
- **正确 key**：`A, B, C`
- **DS reason**：I compared the three continuity terms by scale: W/H ≪ U/L gives the 2D divergence-free balance, W/H ~ U/L gives a three-way balance, and W/H ≫ U/L is excluded since it would force w constant and conflict with the bottom boundary, implying W ≳ (H/L)U.
- **审计归因**：`model` / model_only — missing_true_option: A; extra_false_option: D; wrong_inequality_direction: the model concludes W ≳ (H/L)U from the admissibility analysis, whereas the source gives W ≲ (H/L)U

### 4.10 `Introduction to Geophysical Fluid Dynamics::c32::qb3::base2::mc`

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
- **DS reason**：Using W≪U and T≳1/Ω, the vertical acceleration W/T is bounded by ΩW, which is far below ΩU, so A holds. The given dissipation bound directly yields C; B and D misstate the pressure-gradient scaling P/(ρ₀H) = ΩLU/H, which exceeds ΩU since L/H≫1.
- **审计归因**：`model` / model_only — missing_true_option: B — option B correctly states ΩU is much smaller than P/(ρ0H) with ratio H/L≪1

### 4.11 `Introduction to Geophysical Fluid Dynamics::c33::qb2::base2::mc`

- Section：4.4 · 题型：multiChoice · block 2

**原题**：

> Under the Boussinesq approximation with constant reference density $\rho_0>0$, sufficiently differentiable velocity components and density, and incompressible continuity $\partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0$, which statements about the conservative $y$-momentum equation (4.22b) and density equation (4.22c) are correct?
>

**选项**：

- **A.** The $y$-momentum equation has Coriolis term $+fu$.
- **B.** The $y$-momentum equation has vertical diffusion term $\partial_z(\kappa_E\partial_z v)$.
- **C.** The density equation has advective terms $\partial(u\rho)/\partial x+\partial(v\rho)/\partial y+\partial(w\rho)/\partial z$.
- **D.** The density equation has vertical diffusion term $\partial_z(\mathcal{A}\partial_z\rho)$.

- **DS 选择**：`A, D`
- **正确 key**：`A, C`
- **DS reason**：I recalled the standard Boussinesq conservative momentum form, where the y-equation carries +fu and vertical mixing of momentum, while the density equation is written in advective (non-conservative) form using continuity, with vertical diffusion of density. I eliminated C because the conservative flux form reduces to advective form under incompressibility, and B because the vertical momentum diffusion term is not the stated form.
- **审计归因**：`model` / model_only — missing_true_option: C; extra_false_option: D; conceptual_error: claimed the density equation is in non-conservative advective form and eliminated C, although (4.22c) explicitly displays the conservative flux terms ∂(uρ)/∂x+∂(vρ)/∂y+∂(wρ)/∂z; wrong_coefficient: selected D, which uses horizontal coefficient A for vertical density diffusion instead of κ_E

### 4.12 `Introduction to Geophysical Fluid Dynamics::c34::qb1::mc`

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
- **DS reason**：Dividing each retained term by the Coriolis scale ΩU gives U/T → 1/(ΩT), U²/L → U/(ΩL), and ΩU → 1, so A, B, and D hold; the vertical-advection term gives W/(ΩH), not WL/(UH), eliminating C.
- **审计归因**：`model` / model_only — extra_false_option: D — the model states ΩU → 1 in its own reasoning yet still selects D, which claims the Coriolis term becomes ΩU after normalization; this is a self-contradiction between its derivation and its selected option set.

### 4.13 `Introduction to Geophysical Fluid Dynamics::c34::qb2::base1::mc`

- Section：4.5 · 题型：multiChoice · block 2

**原题**：

> Consider the dimensionless ratios obtained by dividing the horizontal momentum terms by the Coriolis scale $\Omega U$, with $\Omega\neq0$, $H\neq0$ and $\nu_E$ the eddy viscosity. Which of the following statements are correct?
>

**选项**：

- **A.** The ratio $WL/(UH)$ is generally on the order of the Rossby number itself.
- **B.** The ratio $P/(\rho_0\Omega LU)$ is on the order of unity.
- **C.** The Ekman number $Ek=\nu_E/(\Omega H^2)$ is small for geophysical flows, so the vertical friction term may be dropped from the governing equations.
- **D.** The Ekman number $Ek=\nu_E/(\Omega H^2)$ is small for geophysical flows, but the vertical friction term must still be retained because it creates an important boundary layer.

- **DS 选择**：`A, D`
- **正确 key**：`A, B, D`
- **DS reason**：I scaled the horizontal momentum terms by ΩU: the vertical advection ratio WL/(UH) reduces to the Rossby number, and the pressure term P/(ρ₀ΩLU) is O(1) by geostrophic balance, so A and B were candidates. I rejected C because small Ekman number still requires retaining vertical friction to capture Ekman boundary layers, selecting D.
- **审计归因**：`model` / model_reasoning_answer_mismatch — missing_true_option: B

### 4.14 `Introduction to Geophysical Fluid Dynamics::c34::qb2::base2::tf`

- Section：4.5 · 题型：trueFalse · block 2

**原题**：

> Determine whether the following statement is true or false: With $Re=UL/\nu_E$, $Ro=U/(\Omega L)$ and $Ek=\nu_E/(\Omega H^2)$ (all scales nonzero), the relation $Re=(Ro/Ek)(L/H)^2$ holds, and because $Ro$ is of order unity or slightly less while $Ek\ll1$ and $H/L\ll1$, the Reynolds number of geophysical flows is extremely large.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason**：Substituting the definitions gives Re = (U L/ν_E) = (U/(ΩL))·(ΩH²/ν_E)·(L/H)² = (Ro/Ek)(L/H)², so the algebra is correct; however, with Ro ~ O(1), Ek ≪ 1, and H/L ≪ 1, the factor (L/H)² is large while 1/Ek is large, so the product is not obviously 'extremely large' as claimed—the statement's inference is not valid as stated.
- **审计归因**：`model` / model_only — conceptual_error: the model treats the product (Ro/Ek)(L/H)^2 as 'not obviously extremely large', but with Ro ~ O(1) or less, Ek << 1 and H/L << 1, the factor 1/Ek is very large and (L/H)^2 is very large, so their product is indeed extremely large; the source explicitly states this conclusion.

### 4.15 `Introduction to Geophysical Fluid Dynamics::c34::qb2::base3::sc`

- Section：4.5 · 题型：singleChoice · block 2

**原题**：

> With $\rho_0\neq0$, $\Omega\neq0$, $L\neq0$, $U\neq0$ and $H\neq0$, which expression is the Richardson number defined from the ratio of the hydrostatic terms $g\Delta\rho$ and $P/H$ using $P\sim\rho_0\Omega LU$?
>

**选项**：

- **A.** $Ri=\frac{gH\Delta\rho}{\rho_0\Omega LU}$
- **B.** $Ri=\frac{gH\Delta\rho}{\rho_0U^2}$
- **C.** $Ri=\frac{\rho_0U^2}{gH\Delta\rho}$
- **D.** $Ri=\frac{gH\Delta\rho}{\rho_0\Omega^2L^2}$

- **DS 选择**：`A`
- **正确 key**：`B`
- **DS reason**：I formed the Richardson number as the ratio of the buoyancy term gΔρ to the pressure-gradient term P/H, substituting P ~ ρ₀ΩLU to get gHΔρ/(ρ₀ΩLU). Options B and D used incorrect velocity scalings, and C inverted the ratio.
- **审计归因**：`model` / model_only — wrong_formula: stopped at gHΔρ/(ρ₀ΩLU) and failed to substitute Ro=U/(ΩL) to obtain gHΔρ/(ρ₀U²); selected_false_option: A instead of B

### 4.16 `Introduction to Geophysical Fluid Dynamics::c35::qb2::base1::mc`

- Section：4.6 · 题型：multiChoice · block 2

**原题**：

> Which of the following statements about determining spatial boundary conditions for the coupled GFD equations (4.21) are correct?
>

**选项**：

- **A.** For a single second-order PDE, the hyperbolic/parabolic/elliptic classification is based on characteristics, the lines along which information propagates.
- **B.** The GFD system (4.21) is a single second-order equation, so the standard classification applies to it directly.
- **C.** The type of the GFD system can change with the solution itself, because information is carried by both advection and wave propagation.
- **D.** Because the solution is unknown before boundary conditions are imposed, the required number and type of boundary conditions cannot be fixed a priori.

- **DS 选择**：`A, C`
- **正确 key**：`A, C, D`
- **DS reason**：I treated the GFD system as a coupled system rather than a single second-order PDE, so the standard scalar classification does not apply directly (eliminating B). I accepted A as the standard characteristic-based classification principle and C because advective and wave information carriers can make the system type solution-dependent, while rejecting D since boundary-condition counts are set by the system's mathematical structure, not by the unknown solution.
- **审计归因**：`model` / model_only — missing_true_option: D — the model rejected D on the ground that boundary-condition counts are set by the system's mathematical structure, but the source explicitly says the required number and type of boundary conditions can change with the (a priori unknown) solution, so D is literally true.

### 4.17 `Introduction to Geophysical Fluid Dynamics::c35::qb2::base2::mc`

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
- **DS reason**：I treated the problem as one where boundary conditions must be chosen without full prior knowledge, so the number and type cannot be fixed in advance (D), and a well-behaved solution can only confirm the choice afterward rather than prove it beforehand, making B correct and C too strong; A was rejected as overly restrictive.
- **审计归因**：`model` / model_only — missing_true_option: A

### 4.18 `Introduction to Geophysical Fluid Dynamics::c35::qb3::base1::mc`

- Section：4.6 · 题型：multiChoice · block 3

**原题**：

> Which statements correctly describe conditions that a numerical scheme may require beyond those supplied by the continuous equations?
>

**选项**：

- **A.** The discrete problem may demand more or fewer boundary and initial conditions than the continuous problem because it solves modified equations with truncation error.
- **B.** An extra condition required by the discretization must be related to the truncation error so that its influence disappears as the grid size or time step tends to zero.
- **C.** Any extra condition may be chosen arbitrarily, since the truncation error vanishes in the continuum limit.
- **D.** All boundary and initial conditions, including those required by the discretization, must be consistent.

- **DS 选择**：`B, D`
- **正确 key**：`A, B, D`
- **DS reason**：I applied the principle that discretization can introduce extra boundary/initial conditions, but these must be tied to the truncation error so their effect vanishes under grid refinement, and all conditions must remain consistent. I rejected A as overbroad and C because arbitrary extra conditions need not vanish in the limit.
- **审计归因**：`model` / model_only — missing_true_option: A — the model rejected A as 'overbroad', but A restates the block's own statement that the discrete problem may demand more or fewer boundary and initial conditions because it solves modified equations with truncation error.

### 4.19 `Introduction to Geophysical Fluid Dynamics::c35::qb6::base2::mc`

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
- **DS reason**：Applied the no-slip condition for viscous flow at a fixed impermeable wall, making A correct and B's thin-layer claim wrong. For negligible boundary-layer thickness, the inviscid limit drops friction and permits slip while retaining impermeability, so C holds and D is excluded.
- **审计归因**：`model` / model_only — missing_true_option: B — the model rejected B's thin-boundary-layer claim, but the source explicitly says viscosity is weak and the velocity falls to zero over a short distance, i.e. a narrow boundary layer; B is a true restatement.

### 4.20 `Introduction to Geophysical Fluid Dynamics::c35::qb7::base1::mc`

- Section：4.6 · 题型：multiChoice · block 7

**原题**：

> Viscosity is retained in an ocean model with constant Boussinesq reference density $\rho_0>0$ and constant eddy viscosity $\nu_E$. Tangential stress is continuous across the air–sea interface, surface-slope contributions are neglected so that the tangential stress is represented by the vertical shear fluxes $\rho_0\nu_E\,\partial u/\partial z$ and $\rho_0\nu_E\,\partial v/\partial z$, and $\tau^x$, $\tau^y$ are the stress components exerted by the atmosphere onto the sea. Which statements are correct?
>

**选项**：

- **A.** At a fixed solid boundary the full velocity vector vanishes.
- **B.** At the moving air–sea interface the ocean-side condition is $\rho_0\nu_E(\partial u/\partial z)|_{\text{surface}}=\tau^x$ and $\rho_0\nu_E(\partial v/\partial z)|_{\text{surface}}=\tau^y$.
- **C.** At the moving air–sea interface the full velocity vector must vanish, just as at a fixed solid boundary.
- **D.** At the moving air–sea interface the tangential stress is continuous across the interface, so the ocean-side vertical eddy-viscous shear flux is matched to the atmospheric wind stress.

- **DS 选择**：`A, D`
- **正确 key**：`A, B, D`
- **DS reason**：I applied the no-slip condition at a fixed solid boundary, so the full velocity vector vanishes there (A). At the air–sea interface I used tangential stress continuity, matching the ocean-side viscous shear flux to the atmospheric wind stress, which supports D and rules out B's sign convention and C's no-slip claim.
- **审计归因**：`model` / model_only — missing_true_option: B; wrong_claim: model asserts B has a sign-convention problem, but B is literally equation (4.34) under the stem's stated convention that τ^x, τ^y are the stress components exerted by the atmosphere onto the sea

### 4.21 `Introduction to Geophysical Fluid Dynamics::c35::qb8::base1::mc`

- Section：4.6 · 题型：multiChoice · block 8

**原题**：

> For a scalar governed by an advection–diffusion equation, which of the following statements about boundary-condition types are correct?
>

**选项**：

- **A.** A Dirichlet condition prescribes the value of the variable and is natural when that value is known from observations such as satellite sea surface temperature.
- **B.** A Neumann condition prescribes the gradient and is used to impose the diffusive flux, such as a heat flux.
- **C.** A Cauchy/Robin condition prescribes the total advective-plus-diffusive flux, which for an insulating boundary is zero.
- **D.** A Dirichlet condition prescribes the diffusive flux of the variable at the boundary.

- **DS 选择**：`A, B`
- **正确 key**：`A, B, C`
- **DS reason**：I matched each option to standard boundary-condition definitions: Dirichlet fixes the variable value, Neumann fixes the normal gradient (diffusive flux), while Cauchy/Robin fixes a combined flux and is not simply the insulating condition. Option D was eliminated because it mislabels Dirichlet as prescribing flux.
- **审计归因**：`model` / model_only — missing_true_option: C — model rejected Cauchy/Robin as 'not simply the insulating condition', but the source explicitly says the total flux is zero for an insulating boundary

### 4.22 `Introduction to Geophysical Fluid Dynamics::c36::qb1::mc`

- Section：4.7 · 题型：multiChoice · block 1

**原题**：

> For a uniform one-dimensional grid of spacing $\Delta x \neq 0$ with auxiliary nodes allowed at or slightly beyond the boundary, which of the following statements about implementing boundary conditions on $\tilde{T}$ are correct? Assume $T$ is smooth enough near the boundary for the stated Taylor expansions, and $\kappa_T \neq 0$ where a flux condition is used.
>

**选项**：

- **A.** For a prescribed boundary value $T_b$, placing node $m$ exactly on the boundary and setting $\tilde{T}_m = T_b$ implements the condition exactly, without interpolation.
- **B.** For a prescribed diffusive flux, placing a single node exactly on the boundary and using a one-sided difference $(\tilde{T}_m - \tilde{T}_{m-1})/\Delta x$ gives a second-order approximation to $\partial T/\partial x$ at the boundary.
- **C.** For a prescribed diffusive flux, two nodes straddling the boundary at $x_b \pm \Delta x/2$ give $(\tilde{T}_2 - \tilde{T}_1)/\Delta x \simeq \partial T/\partial x|_{x_b} + (\Delta x^2/24)\,\partial^3 T/\partial x^3|_{x_b}$, a second-order approximation.
- **D.** For a prescribed diffusive flux $-\kappa_T \partial T/\partial x = q_b$, the straddling-node relation is $\tilde{T}_1 = \tilde{T}_2 + \Delta x\, q_b/\kappa_T$.

- **DS 选择**：`A, C`
- **正确 key**：`A, C, D`
- **DS reason**：A is exact since a node on the boundary directly enforces the Dirichlet value. For flux, the one-sided difference is only first-order, while the symmetric straddling pair cancels the odd error term leaving O(Δx²), and the sign convention gives T1 = T2 + Δx q_b/κ_T, so D's sign is wrong.
- **审计归因**：`model` / model_only — missing_true_option: D; wrong_sign: model claims D's sign is wrong, but −κ_T(T̃_2 − T̃_1)/Δx = q_b rearranges to T̃_1 = T̃_2 + Δx q_b/κ_T, which is exactly D

### 4.23 `Introduction to Geophysical Fluid Dynamics::c36::qb2::base2::tf`

- Section：4.7 · 题型：trueFalse · block 2

**原题**：

> Determine whether the following statement is true or false: For a flux-type boundary condition on a uniform grid of spacing $\Delta x>0$, assume $T$ is sufficiently smooth near the boundary for the Taylor expansions underlying the difference approximations, that two nodes straddle the boundary symmetrically at $x_1=x_b-\Delta x/2$, $x_2=x_b+\Delta x/2$ with $\tilde{T}_1=T(x_1)$ and $\tilde{T}_2=T(x_2)$ (and at the ending node $\tilde{T}_m=T(x_m)$, $\tilde{T}_{m-1}=T(x_{m-1})$), and that the boundary condition is of flux type. Placing the ending node half a grid step beyond the boundary gives greater accuracy than placing the ending node exactly on the boundary, and the same conclusion holds in the finite-volume approach because the boundary is naturally placed at the interface between grid points where fluxes are evaluated.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason**：The statement conflates two distinct discretizations: a half-step ghost-node placement can be second-order accurate for a flux condition, but placing the node on the boundary with a one-sided difference is also second-order, so the blanket claim of greater accuracy fails; the finite-volume interface argument does not rescue that comparison.
- **审计归因**：`model` / model_only — conceptual_error: claims a one-sided difference at a node placed exactly on the boundary is second-order accurate, contradicting the source's explicit statement that (T_m - T_{m-1})/Δx is only first-order there and that a wider inward stencil is needed for second order; wrong_comparison: the statement's claim that the half-step-beyond placement gives greater accuracy than the node-on-boundary placement is exactly what the source asserts, so the blanket rejection is unfounded

### 4.24 `Introduction to Geophysical Fluid Dynamics::c36::qb2::base2::mc`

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
- **DS reason**：A one-sided difference at a boundary node is only first-order, but a wider one-sided stencil can restore second-order accuracy, so A and B hold. I rejected C because a half-step offset does not inherently improve accuracy, and D because finite-volume boundaries naturally sit at cell faces, not stored nodes.
- **审计归因**：`model` / model_only — missing_true_option: C; conceptual_error: rejected C by claiming a half-step offset does not inherently improve accuracy, contradicting the source's explicit statement that the half-step placement gives greater accuracy

### 4.25 `Introduction to Geophysical Fluid Dynamics::c36::qb3::base1::tf`

- Section：4.7 · 题型：trueFalse · block 3

**原题**：

> Determine whether the following statement is true or false: Because boundary points are far fewer than interior points, the sensible choice is to use the same truncation order at the boundary as in the interior, giving the model a uniform level of approximation; a lower-order boundary approximation may sometimes be tolerated because boundary points are far fewer, and in the limit $\Delta x \to 0$ its effect disappears as the boundary-point fraction tends to zero.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason**：The statement claims boundary truncation order should match the interior for uniform accuracy, but boundary points are few and their local truncation error can dominate global error unless it is at least as high order as the interior scheme; the claim that lower-order boundary treatment is tolerable only as Δx→0 is also misleading since consistency/order conditions matter at any fixed grid.
- **审计归因**：`model` / model_only — conceptual_error: the model asserts that a lower-order boundary truncation error can dominate the global error unless it is at least as high order as the interior scheme, contradicting the source's point that boundary points are far fewer and their contribution vanishes as Δx→0; misreading: the model treats the statement's 'sometimes' tolerance of lower-order boundary treatment as a claim that it is tolerated only asymptotically, which the statement does not say

### 4.26 `Introduction to Geophysical Fluid Dynamics::c36::qb3::base1::mc`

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
- **DS reason**：I judged boundary error relative to the interior error, since the global error is dominated by the larger local truncation error, and recognized that a lower-order boundary scheme can be acceptable because boundary points are O(1) while interior points are O(1/Δx). I rejected B and D because matching or exceeding interior order at the boundary does not by itself improve the overall error.
- **审计归因**：`model` / model_only — missing_true_option: B

### 4.27 `Introduction to Geophysical Fluid Dynamics::c37::qb1::mc`

- Section：4.8 · 题型：multiChoice · block 1

**原题**：

> According to the origin-based classification of numerical-model errors, which of the following statements are correct?
>

**选项**：

- **A.** Modeling error is the difference between the evolution of the real physical system and the exact solution of its mathematical representation.
- **B.** Discretization error is the difference between the exact solution of the continuous problem and the exact numerical solution of the discretized equations.
- **C.** Rounding error is the difference between the exact solution of the discrete equations and the numerical solution actually obtained from an iterative solver.
- **D.** Modeling error includes errors introduced by simplifications of the equations, parameterizations of unresolved processes, imperfectly known coefficients, and uncertain boundary conditions.

- **DS 选择**：`B, D`
- **正确 key**：`A, B, D`
- **DS reason**：I applied the origin-based taxonomy: modeling error covers equation simplifications, parameterizations, coefficients, and boundary conditions (D), while discretization error is the gap between the continuous exact solution and the exact solution of the discretized equations (B). I rejected A because modeling error is defined against the real system versus the mathematical model, not the exact solution, and C because rounding error is tied to finite-precision arithmetic rather than iterative-solver convergence.
- **审计归因**：`model` / model_only

### 4.28 `Introduction to Geophysical Fluid Dynamics::c37::qb2::base1::tf`

- Section：4.8 · 题型：trueFalse · block 2

**原题**：

> Determine whether the following statement is true or false: In a well-constructed numerical model, the discretization error must be smaller than the modeling error; otherwise one could not tell whether the mathematical model is an adequate approximation of the physical system.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason**：The statement reverses the proper hierarchy: discretization error should be made small enough relative to the modeling error (or controlled via verification) so that numerical artifacts do not mask model adequacy, but it need not be strictly smaller in every well-constructed model. I therefore judged the absolute claim false.
- **审计归因**：`model` / model_only — conceptual_error: the source explicitly states that a well-constructed model should ensure rounding errors < iteration errors < discretization errors < modeling errors, and that if discretization error exceeded modeling error one could not tell whether the mathematical model adequately approximates the physical system; the model's claim that the statement 'reverses the proper hierarchy' is wrong, and its added 'need not be strictly smaller' condition contradicts the stated hierarchy.

### 4.29 `Introduction to Geophysical Fluid Dynamics::c37::qb2::base2::mc`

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
- **DS reason**：I distinguished the discretization error (difference between the discrete exact solution and the continuous solution) as a fixed-step quantity, making B correct, and recognized that asymptotic convergence/stability results say little at fixed steps, so accuracy must be assessed directly, making D correct. A and C were rejected because they misstate what consistency/convergence/stability imply at fixed steps.
- **审计归因**：`model` / model_only — missing_true_option: A — the model rejected A as misstating what consistency/convergence/stability imply, but the block explicitly says they only provide information on discretization-error behavior as Δt tends to zero, which is exactly A's content.

### 4.30 `Introduction to Geophysical Fluid Dynamics::c37::qb3::base1::tf`

- Section：4.8 · 题型：trueFalse · block 3

**原题**：

> Determine whether the following statement is true or false: For the explicit discretization of inertial oscillations on an f-plane, the error equations have source terms of order $\Delta t$ that vanish as $\Delta t\to 0$ because the scheme is consistent, and the resulting truncation error is first order, $\epsilon_u=\mathcal{O}(\Delta t)\sim\frac{f\Delta t}{2}\|\tilde{\mathbf u}\|$.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason**：The statement conflates consistency with the order of the truncation error: consistency only guarantees the source terms vanish as Δt→0, not that the error is O(Δt). For the explicit inertial-oscillation scheme the leading error is second order, O(Δt²), so the claimed first-order scaling with fΔt/2 is incorrect.
- **审计归因**：`model` / model_only — conceptual_error: claims the explicit inertial-oscillation scheme has leading error O(Δt²), contradicting the source's derived error equations whose source terms are O(Δt) and the stated first-order truncation error ε_u = O(Δt) ~ (fΔt/2)‖ũ‖; wrong_derivation: asserts consistency implies second-order error, whereas consistency only makes the O(Δt) source vanish as Δt→0; the proportional response to an O(Δt) source gives O(Δt) error

### 4.31 `Introduction to Geophysical Fluid Dynamics::c37::qb3::base1::mc`

- Section：4.8 · 题型：multiChoice · block 3

**原题**：

> For the explicit discretization of inertial oscillations on an f-plane with Coriolis parameter $f$, the error equations obtained by subtracting the modified equations from the exact continuous equations have source terms of order $\Delta t$ that vanish as $\Delta t\to 0$ because the scheme is consistent, and the velocity errors respond proportionally to these sources. Which of the following statements are correct?
>

**选项**：

- **A.** The truncation error is first order: $\epsilon_u=\mathcal{O}(\Delta t)\sim\frac{f\Delta t}{2}\|\tilde{\mathbf u}\|$.
- **B.** Halving the time step $\Delta t$ divides the actual error by a factor of two.
- **C.** The error equations have source terms of order $\Delta t^2$, so the truncation error is second order.
- **D.** Because the scheme is consistent, the source terms vanish as $\Delta t\to 0$.

- **DS 选择**：`A, D`
- **正确 key**：`A, B, D`
- **DS reason**：The error equations have O(Δt) source terms from the first-order truncation error of the explicit scheme, giving ε_u ~ (fΔt/2)‖ũ‖, so A holds; consistency means these sources vanish as Δt→0, so D holds. B fails because the error scales linearly, not by halving, and C contradicts the stated O(Δt) sources.
- **审计归因**：`model` / model_only — missing_true_option: B — the model rejected B claiming error scales linearly rather than halving, but linear scaling in Δt is exactly why halving Δt halves the error; the source explicitly confirms the factor-two reduction.

### 4.32 `Introduction to Geophysical Fluid Dynamics::c37::qb3::base2::tf`

- Section：4.8 · 题型：trueFalse · block 3

**原题**：

> Determine whether the following statement is true or false: The error equations for the explicit discretization of inertial oscillations are used only to read off the order of the source terms, and the equivalence theorem that the numerical solution and its truncation error share the same order is guaranteed for linear problems but not for nonlinear ones.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason**：The statement overstates the limitation: error equations are used beyond merely reading off source-term order, and the equivalence between numerical solution and truncation-error order is not restricted to linear problems. That made the claim false.
- **审计归因**：`model` / model_only — conceptual_error: claims the error equations are used beyond reading off source-term order, contradicting the source's explicit statement that they are not solved to calculate the error; conceptual_error: claims the order-equivalence theorem is not restricted to linear problems, contradicting the source's statement that for nonlinear problems no guarantee can be made

### 4.33 `Introduction to Geophysical Fluid Dynamics::c37::qb3::base2::mc`

- Section：4.8 · 题型：multiChoice · block 3

**原题**：

> For the explicit discretization of inertial oscillations, the error equations are obtained by subtracting the modified equations from the exact continuous equations. Which of the following statements are correct?
>

**选项**：

- **A.** The error equations are not solved directly, because doing so would be tantamount to solving the exact problem.
- **B.** For a linear problem, the equivalence theorem states that the numerical solution and its truncation error share the same order.
- **C.** For nonlinear problems, the actual error can always be estimated by inspection of the modified equation.
- **D.** The error equations are used to read off the order of the source terms, which are $\mathcal{O}(\Delta t)$.

- **DS 选择**：`A, D`
- **正确 key**：`A, B, D`
- **DS reason**：I reasoned that the error equations are a diagnostic construct rather than something solved directly, since solving them would recover the exact solution, and that their role is to expose the order of the source terms, which for this explicit scheme are O(Δt). I eliminated B and C because the equivalence theorem does not equate solution and truncation error order, and nonlinear error cannot be read off the modified equation by inspection alone.
- **审计归因**：`model` / model_only — missing_true_option: B — the model eliminated B by claiming the equivalence theorem does not equate solution and truncation error order, contradicting the source text which explicitly states they share the same order for linear problems.

### 4.34 `Introduction to Geophysical Fluid Dynamics::c37::qb5::base1::tf`

- Section：4.8 · 题型：trueFalse · block 5

**原题**：

> Determine whether the following statement is true or false: For a first-order scheme ($m=1$) whose leading discretization error is $\epsilon_u=\tilde{u}-u=a\Delta t$ with the same $a$ at $\Delta t$ and $2\Delta t$ and with the two solutions compared at the same physical time $t$, the error estimate (4.51) reduces to $\epsilon_u=\tilde{u}_{2\Delta t}-\tilde{u}_{\Delta t}$.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason**：Using ε_u = aΔt for both step sizes, the difference ũ_{2Δt} − ũ_{Δt} equals aΔt, which matches the error at Δt only up to sign/definition conventions; the stated reduction to the raw difference is not generally valid, so I judged the statement false.
- **审计归因**：`model` / model_only — wrong_sign: with ε_u = aΔt, ũ_{2Δt} − ũ_{Δt} = a(2Δt) − aΔt = aΔt = ε_u(Δt), so the difference equals the error exactly; the model's claim that it matches only up to sign is false; conceptual_error: the model treated the stated reduction as not generally valid, but under the stated assumptions (same a, same physical time t, m=1) it is an exact identity

### 4.35 `Introduction to Geophysical Fluid Dynamics::c37::qb5::base1::mc`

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
- **DS reason**：Using the leading-error model, the difference of two resolutions gives a·Δt^m(2^m−1), so dividing by (2^m−1) yields the error estimate (A), while B fails since m=1 gives the difference divided by 1 only if the factor is 2^1−1=1, which actually matches—so B was rejected because the estimate is the difference itself only when the denominator equals 1, i.e., m=1 gives (2−1)=1, making B seemingly true; I selected A and C, treating C as the standard Richardson extrapolation statement with rounding-floor saturation, and rejecting D since differences are estimates, not exact errors.
- **审计归因**：`model` / model_only — missing_true_option: B — the model's own reasoning notes that m=1 gives 2^1−1=1 so the estimate is the difference itself, yet it still excluded B from the final set

### 4.36 `Introduction to Geophysical Fluid Dynamics::c37::qb5::base2::tf`

- Section：4.8 · 题型：trueFalse · block 5

**原题**：

> Determine whether the following statement is true or false: Under the leading-error power law $\epsilon_u=\tilde{u}-u=a\Delta t^m$ with the same $a$ and $m$ at $\Delta t$, $2\Delta t$, and $4\Delta t$, with $m>0$, $\Delta t\neq0$, $a\neq0$, and all solutions compared at the same physical time $t$, the ratio $(\tilde{u}_{4\Delta t}-\tilde{u}_{2\Delta t})/(\tilde{u}_{2\Delta t}-\tilde{u}_{\Delta t})$ equals $2^m$.
>

- **DS 选择**：`False`
- **正确 key**：`True`
- **DS reason**：I applied the power law to each step size, giving errors aΔt^m, a(2Δt)^m, and a(4Δt)^m, then formed the differences: aΔt^m(2^m−1) and aΔt^m(4^m−2^m). Their ratio is 2^m(2^m−1)/(2^m−1) = 2^m, so the stated equality holds and the statement is true.
- **审计归因**：`model` / model_only — wrong_final_answer: the model's own derivation correctly yields ratio = 2^m (so the statement is true), but the parsed final answer is false; the recorded reason explicitly concludes the statement is true, contradicting the parsed boolean.

### 4.37 `Introduction to Geophysical Fluid Dynamics::c37::qb6::base1::mc`

- Section：4.8 · 题型：multiChoice · block 6

**原题**：

> A discretization has leading error $\epsilon_u(s)=\tilde u_s-u=a s^m$ at every step $s$, with $m>0$ a positive integer, $\Delta t\ne 0$ and $a\ne 0$. The solutions $\tilde u_{\Delta t}$, $\tilde u_{2\Delta t}$ and $\tilde u_{4\Delta t}$ are computed at the same physical time $t$. Which of the following statements are correct?
>

**选项**：

- **A.** The ratio $(\tilde u_{4\Delta t}-\tilde u_{2\Delta t})/(\tilde u_{2\Delta t}-\tilde u_{\Delta t})$ equals $2^m$, so its base-2 logarithm gives $m$.
- **B.** The ratio $(\tilde u_{2\Delta t}-\tilde u_{\Delta t})/(\tilde u_{4\Delta t}-\tilde u_{2\Delta t})$ equals $2^{-m}$, so its base-2 logarithm gives $-m$.
- **C.** The numerically estimated order can be used to assess convergence rates of nonlinear discretized systems.
- **D.** If a method should be of second order but the numerical estimate reveals only first-order convergence on well-behaved problems, the discretization is necessarily exact and the discrepancy is due to the physical model.

- **DS 选择**：`B, C`
- **正确 key**：`A, B, C`
- **DS reason**：With error scaling as a·s^m and step sizes halving, the differences scale by 2^m, so the ratio of the coarser-to-finer difference is 2^{-m}, making B correct and A inverted. C follows since estimated order is a general convergence diagnostic, while D is an unwarranted claim that a first-order result implies an exact discretization.
- **审计归因**：`model` / model_only — missing_true_option: A — the model inverted the difference ratio; (ũ_{4Δt}−ũ_{2Δt})/(ũ_{2Δt}−ũ_{Δt}) = 2^m, so A is also true.

## 汇总

- DS 错题（Ch3–4）：**52**；Ch3 15，Ch4 37。
- 全部 DS 错题在 DS clean audit 中为 model fault（question=0、both=0、unclassified=0）；每题上方“审计归因”为逐题记录。
- 生成脚本：`scripts/render-ch3-4-ds-wrong-answer-report.js`。

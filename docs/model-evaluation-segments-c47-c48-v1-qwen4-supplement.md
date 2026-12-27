# Chunk 47 / 48 Qwen4 补充测评

- 源 run：`segments-c47-c48-v1`
- 测评 run：`segments-c47-c48-v1-qwen4-supplement-v1`
- 作答温度：0.2
- 作答模式：source
- 评判模型：`deepseek-v4.1-flash`
- 每模型并发：3
- 状态：`completed`

## 连接预检

| 模型 | API modelId | 结果 | 说明 |
|---|---|---|---|
| qwen4 | Mohammed-nabulsi/Qwen4-35B-A3B-AWQ-W4A16 | 通过 | OK |
| deepseek-v4.1-flash | deepseek-v4.1-flash | 通过 | OK |

## 得分

| 模型 | 已答 | 正确 | 部分正确 | 错误 | 异常 | 平均得分 |
|---|---:|---:|---:|---:|---:|---:|
| qwen4 | 65 | 52 | 10 | 3 | 2 | 87.7% |

## 按题型得分

| 模型 | 题型 | 数量 | 正确 | 部分 | 错误 | 平均得分 |
|---|---|---:|---:|---:|---:|---:|
| qwen4 | multiChoice | 13 | 13 | 0 | 0 | 100% |
| qwen4 | singleChoice | 13 | 13 | 0 | 0 | 100% |
| qwen4 | trueFalse | 13 | 13 | 0 | 0 | 100% |
| qwen4 | qa | 13 | 5 | 8 | 0 | 69.2% |
| qwen4 | counterexample | 13 | 8 | 2 | 3 | 69.2% |

## 非满分作答

### qwen4 · counterexample · Introduction to Geophysical Fluid Dynamics::c47::S2::ce

- 分数：0.5（partial）
- 评判：The answer notes that the gradient closure requires scale separation and gives the standard diffusivity and scaling results. However, it never explicitly identifies that the question's assumed significant sub-Δx concentration structure contradicts that requirement, nor does it state that adjacent-cell mean concentrations cannot determine the face flux or that a subgrid-aware/nonlocal parameterization is needed in that case.

**题目**

Consider a one-dimensional turbulent scalar-transport model whose cells have size $\Delta x$ and whose neighboring cells exchange scalar $c$ through eddies of characteristic speed $\mathring{u}$ and size $\Delta x$. Suppose the concentration field contains significant variations on scales much shorter than $\Delta x$, so that $c$ can change appreciably within a single cell. Approximating the net exchange across a cell face as the continuous law $q=-D\,dc/dx$, explain why the net exchange is controlled by the cell-to-cell concentration difference and gradient, why diffusion is directed from high to low concentration and tends to homogenize the scalar, what happens to the net flux and the turbulent fluctuations when $dc/dx=0$, and what $D$ represents together with its dimensions. Then, for a numerical model that resolves only down to $\Delta x$ and parameterizes all shorter eddies, determine which unresolved scale dominates $D$, and give both $D=\mathring{u}(\Delta x)\Delta x$ and its scaling $D=A\,\varepsilon^{1/3}\Delta x^{4/3}$ in terms of the turbulent rate parameter $\varepsilon$ and a coefficient $A$.

**模型回答**

## 1. Discrete exchange between two cells → continuous flux law

Let two adjacent cells (width $\Delta x$, unit depth) have concentrations $c_1,c_2$. Eddies of size $\Delta x$ and characteristic speed $\mathring u$ sweep a volume flux $\mathring u\,\Delta x$ (per unit depth) across the face, each blob carrying its own concentration. The **net** scalar mass transferred per unit time from cell 2 to cell 1 is therefore proportional to the concentration *difference*:

$$
\text{net exchange}\;\propto\;\mathring u\,(c_2-c_1)\quad\Longrightarrow\quad q=\mathring u\,(c_2-c_1).
$$

If $c_1=c_2$, the forward and backward exchanges cancel exactly; only the difference matters. When $c$ varies on scales $\gg\Delta x$ (scale separation), we may Taylor-expand,

$$
c_2-c_1=\frac{dc}{dx}\,\Delta x+O(\Delta x^2),
$$

so that

$$
\boxed{\,q=-D\,\frac{dc}{dx}\,},\qquad D=\mathring u\,\Delta x .
$$

Inserting this flux in the conservation law $\partial c/\partial t=-\partial q/\partial x$ gives $\partial c/\partial t=D\,\partial^2c/\partial x^2$.

## 2. Direction, homogenization, and the case $dc/dx=0$

With $c_1<c_2$ one gets $q<0$: the net flux runs from cell 2 to cell 1, i.e. **down-gradient** (high → low), exactly as heat conduction runs warm → cold. Hence the low side gains and the high side loses, the two concentrations approach each other, and the scalar is homogenized (the process is a sink of scalar variance, with equilibrium $c=\text{const}$).

When $dc/dx=0$, $q=0$: **net diffusion stops**, even though turbulent fluctuations never stop ($\mathring u\neq0$). The eddies keep stirring, but with no gradient the random two-way exchange produces no net transport.

## 3. Meaning and dimensions of $D$

$D$ is the **turbulent diffusion coefficient (eddy diffusivity)**: the product of the magnitude of the fluctuating velocity $\mathring u$ and the range $\Delta x$ of the eddies doing the mixing,

$$
[D]=[\mathring u][\Delta x]=\mathrm{L\,T^{-1}\cdot L}=\mathrm{L^2T^{-1}}\quad(\text{e.g. }10\ \mathrm{m^2\,s^{-1}}\ \text{for}\ \mathring u=0.1\ \mathrm{m\,s^{-1}},\ \Delta x=100\ \mathrm m).
$$

It sets the *pace* of diffusion: both faster eddies and larger eddies mix more effectively.

## 4. Which unresolved scale dominates $D$

A numerical model resolves everything down to $\Delta x$; what must be parameterized is the spectrum of **shorter** eddies. Since $\mathring u(d)$ decreases with decreasing $d$, each factor of $D=\mathring u(d)\,d$ shrinks, so the sum $\sum_{d<\Delta x}\mathring u(d)d$ is dominated by the **largest unresolved scale** $d=\Delta x$:

$$
D=\mathring u(\Delta x)\,\Delta x .
$$

Using the inertial-range (Kolmogorov) scaling of the eddy velocity at scale $\Delta x$ in terms of the dissipation/cascade rate $\varepsilon$, $\mathring u(\Delta x)=A\,\varepsilon^{1/3}\Delta x^{1/3}$,

$$
\boxed{\,D=\mathring u(\Delta x)\Delta x=A\,\varepsilon^{1/3}\Delta x^{4/3}\,}
$$

with $A$ an $O(1)$ dimensionless coefficient.

## 5. Conditions and conclusion

**Conditions:** (i) scale separation — $c$ varies on scales $\gg\Delta x$, so the discrete exchange may be expanded into a gradient law; (ii) homogeneous, locally isotropic turbulence with a constant cascade rate $\varepsilon$ over the unresolved subrange; (iii) $\Delta x$ is the largest unresolved (smallest resolved) scale; (iv) a down-gradient (local, Fickian) closure — it fails where counter-gradient fluxes occur.

**Conclusion:** turbulent exchange closes as $q=-D\,dc/dx$ with $D=\mathring u\Delta x$ of dimension $\mathrm{L^2T^{-1}}$; transport is down-gradient and homogenizing, ceasing when $dc/dx=0$ although the turbulence persists; and for a model truncated at $\Delta x$ the diffusivity is controlled by the largest unresolved eddies, $D=A\varepsilon^{1/3}\Delta x^{4/3}$ — i.e. it grows with grid size ($\propto\Delta x^{4/3}$), so grid refinement systematically reduces the parameterized mixing.

**参考答案**

Because turbulent eddies exchange fluid in both directions across a cell face, equal concentrations in neighboring cells give equal and opposite gross exchanges that cancel in the net flux. A cell-to-cell concentration difference leaves a residual exchange proportional to the gradient, approximated by the down-gradient law \(q=-D\,dc/dx\) with \(D>0\). Thus scalar moves from high to low concentration, removing it from the high side and adding it to the low side, so diffusion smooths gradients and tends to homogenize the field. When \(dc/dx=0\), the net flux vanishes, although turbulent velocity and scalar fluctuations and equal-and-opposite exchanges continue. The coefficient \(D\) is the turbulent (eddy) diffusivity, not a molecular property; its estimate is \(D\sim\mathring{u}\Delta x\), with dimensions \([D]=\mathrm{L}^{2}\mathrm{T}^{-1}\).

This gradient closure presumes that the resolved concentration changes slowly over the eddy scale. If significant structure occurs inside a cell, \(q=-D\,dc/dx\) is only an effective closure and a subgrid distribution or face reconstruction may be needed. For a model resolving only to \(\Delta x\) and parameterizing all shorter eddies, the largest unresolved scales, of order \(\Delta x\), dominate because eddy velocities and diffusivities decrease toward smaller scales. Hence
\[
D=\mathring{u}(\Delta x)\Delta x,
\qquad
D=A\,\varepsilon^{1/3}\Delta x^{4/3},
\]
where \(\varepsilon\) is the turbulent energy-transfer or dissipation rate parameter, with dimensions \(\mathrm{L}^{2}\mathrm{T}^{-3}\), and \(A\) is a closure coefficient.

### qwen4 · qa · Introduction to Geophysical Fluid Dynamics::c47::S3::qa

- 分数：0.5（partial）
- 评判：Correctly derives the anisotropic fluxes, face-area factors, net import, and finite-volume budget, including keeping variable diffusivities inside derivatives. However, it asserts that horizontal diffusivity is typically much larger than vertical diffusivity from the grid disparity, whereas the reference stresses that the grid alone does not imply any ordering; its Smagorinsky-length example is also garbled/overspecified.

**题目**

In a geophysical fluid dynamics model with horizontal and vertical grid spacings satisfying $\Delta x\approx\Delta y\gg\Delta z$, let $c(x,y,z,t)$ be the concentration of a substance transported by turbulent diffusion, with horizontal eddy diffusivity $\mathcal{A}$ and vertical eddy diffusivity $\kappa$. Carry through the anisotropic-flux and finite-volume balance reasoning: explain how the grid-scale disparity requires distinct diffusivities formed from the appropriate horizontal hybrid and vertical length scales, derive the three components of the diffusive flux vector in terms of gradients of $c$, and, for an elementary fluid volume with sides $dx,dy,dz$, determine the per-time net import and resulting finite-volume budget for the amount of substance inside the volume, including the area multiplying each directional flux difference.

**模型回答**

## 1. Why two diffusivities are required

Turbulent (eddy) diffusion is a *heuristic* closure: unresolvable eddies exchange fluid parcels across a grid face, and the resulting tracer transport is parameterized as down‑gradient, Fickian,

$$q_i=-K_i\,\partial c/\partial x_i ,\qquad K_i\sim (\text{velocity scale})\times(\text{mixing length}).$$

The mixing length cannot exceed the grid scale, so it is set by the mesh spacing. In a GFD model the mesh is strongly anisotropic,

$$\Delta x\approx\Delta y\gg\Delta z ,$$

so a single coefficient would be wrong: the horizontal mixing length must be built from a **hybrid of $\Delta x$ and $\Delta y$** (e.g. $\Delta_{\rm H}=\sqrt{\Delta x\Delta y}$, or the Smagorinsky form $\ell^2=\Delta x\Delta y$ with $\ell=S|\partial \mathbf{u}/\partial x|$), giving $\mathcal{A}$, whereas the vertical mixing length is $\Delta z$, giving $\kappa$. Hence $\mathcal{A}\neq\kappa$ in general, with $\mathcal{A}\gg\kappa$ typically. (GFD practice: one horizontal $\mathcal{A}$ shared by momentum and density, several distinct vertical diffusivities.)

## 2. The three flux components

$$\boxed{q_x=-\mathcal{A}\frac{\partial c}{\partial x},\qquad q_y=-\mathcal{A}\frac{\partial c}{\partial y},\qquad q_z=-\kappa\frac{\partial c}{\partial z}}\tag{5.13}$$

i.e. $\mathbf q=-\mathcal{A}\nabla_{\!H}c-\kappa\,\hat{\mathbf z}\,\partial_z c$: one horizontal tensor $\mathcal{A}\,\mathbf{I}_H$, one vertical scalar $\kappa$.

## 3. Finite‑volume budget

Take the elementary box of sides $dx,dy,dz$. Each directional flux difference must be multiplied by the **area of the two opposing faces it crosses**:

* $x$‑faces have area $dy\,dz$;
* $y$‑faces have area $dx\,dz$;
* $z$‑faces have area $dx\,dy$.

Net import per unit time:

$$
\text{Net import}=\big[q_x(x,y,z)-q_x(x+dx,y,z)\big]dy\,dz
+\big[q_y(x,y,z)-q_y(x,y+dy,z)\big]dx\,dz
+\big[q_z(x,y,z)-q_z(x,y,z+dz)\big]dx\,dy .
$$

Since the box is material and the substance is conserved, all of this import accumulates inside:

$$\boxed{\ \frac{d}{dt}\big(c\,dx\,dy\,dz\big)=\text{Net import}\ }$$

**Continuum limit.** Taylor‑expanding, $q_i(x+\delta)-q_i(x)=\partial_i q_i\,\delta$, each bracket becomes $-\partial_i q_i\,dV$, so dividing by $dV=dx\,dy\,dz$:

$$\frac{\partial c}{\partial t}=-\nabla\!\cdot\!\mathbf q=\frac{\partial}{\partial x}\!\Big(\mathcal{A}\frac{\partial c}{\partial x}\Big)+\frac{\partial}{\partial y}\!\Big(\mathcal{A}\frac{\partial c}{\partial y}\Big)+\frac{\partial}{\partial z}\!\Big(\kappa\frac{\partial c}{\partial z}\Big),$$

and for constant coefficients $\partial_t c=\mathcal{A}\nabla_H^2c+\kappa\,\partial_z^2c$ — the anisotropic diffusion equation whose 1‑D reduction ($\mathcal{A}\to0$ or $\kappa\to0$) is the scheme discretized in §5.3.

## 4. Conditions of validity

1. Scale separation: turbulent mixing lengths $\lesssim$ grid scale; the eddies doing the mixing are unresolvable.
2. Down‑gradient (Fickian) closure with local gradients; no counter‑gradient or nonlocal transport.
3. Anisotropy resides only in the coefficients: $\mathcal{A}$ from the horizontal hybrid scale, $\kappa$ from $\Delta z$; $\Delta x\approx\Delta y$ justifies one $\mathcal{A}$ for both horizontal directions.
4. Conservative flux form, so the budget is exact for any control volume; coefficients may vary smoothly (then keep them inside the derivatives).
5. Purely diffusive transport (mean advection, sources/sinks and Coriolis terms must be added separately).

## 5. Conclusion / check

The grid disparity forces the split $\mathcal{A}$ (horizontal) vs. $\kappa$ (vertical); the fluxes are (5.13); and the budget is the sum of the three face‑area‑weighted flux differences, e.g. if only the $x$‑direction contributes $q_x(x)-q_x(x+dx)=Q>0$, then $\frac{d}{dt}(c\,dx\,dy\,dz)=Q\,dy\,dz$, while the vertical flux must use $\kappa$, not $\mathcal{A}$.

**参考答案**

Let \(c(x,y,z,t)\) denote the amount of a substance per unit volume. A diffusive flux component \(q_i\) is the amount crossing unit area normal to direction \(i\) per unit time, positive in the \(+i\) direction; thus each \(q_i\) has dimensions of concentration times length per time, and multiplication by a face area gives amount per time. Under the local down-gradient eddy-diffusion closure, turbulent subgrid transport is written with a diagonal anisotropic diffusivity tensor, \(\mathbf q=-\mathrm{diag}(\mathcal A,\mathcal A,\kappa)\nabla c\), giving

\[
q_x=-\mathcal A\,\frac{\partial c}{\partial x},
\qquad
q_y=-\mathcal A\,\frac{\partial c}{\partial y},
\qquad
q_z=-\kappa\,\frac{\partial c}{\partial z}.
\]

Here \(\mathcal A\) is the horizontal eddy diffusivity and \(\kappa\) is the vertical eddy diffusivity, both having dimensions of length squared per time. For dissipative down-gradient diffusion, \(\mathcal A\ge 0\) and \(\kappa\ge 0\).

In a grid-filtered geophysical fluid dynamics model with
\[
\Delta x\approx \Delta y\gg \Delta z,
\]
the unresolved scale separation is strongly anisotropic. Consequently, an anisotropic subgrid closure uses \(\kappa\) constructed with the vertical grid-related length scale \(\Delta z\), while \(\mathcal A\) is based on a horizontal hybrid length scale formed from \(\Delta x\) and \(\Delta y\). Smagorinsky-type closures illustrate this construction, combining an eddy length scale with resolved velocity gradients or deformation and a closure coefficient. The grid disparity motivates separate horizontal and vertical coefficients within such a parameterization, but it does not by itself determine their numerical values or imply an ordering such as \(\mathcal A>\kappa\); resolved strain, stratification, boundary-layer processes, and model constants also matter. The exact algebraic form of the horizontal hybrid scale and of the closure coefficients is not fixed by the grid spacings alone. Assigning the same \(\mathcal A\) to both horizontal components additionally assumes approximate horizontal isotropy, which is distinct from the geometric condition \(\Delta x\approx\Delta y\).

For a fixed Eulerian rectangular control volume of constant sides \(dx,dy,dz\), the amount of substance inside is \(c\,dx\,dy\,dz\), with \(c\) interpreted as the cell-average or representative concentration when the box is a discrete grid cell. Because \(q_i\) is positive in the \(+i\) direction, the inward transport through the lower-coordinate face is \(+q_i\), whereas that through the upper face is \(-q_i\). The per-time net diffusive import into the box is therefore

\[
\begin{aligned}
\text{Net import}
={}&\big[q_x(x,y,z)-q_x(x+dx,y,z)\big]\,dy\,dz\\
&+\big[q_y(x,y,z)-q_y(x,y+dy,z)\big]\,dx\,dz\\
&+\big[q_z(x,y,z)-q_z(x,y,z+dz)\big]\,dx\,dy .
\end{aligned}
\]

The factors \(dy\,dz\), \(dx\,dz\), and \(dx\,dy\) are the face areas perpendicular to the \(x\), \(y\), and \(z\) fluxes, respectively. The resulting diffusion-only finite-volume balance is

\[
\boxed{
\frac{d}{dt}\!\left(c\,dx\,dy\,dz\right)
=
[q_x(x,y,z)-q_x(x+dx,y,z)]\,dy\,dz
+
[q_y(x,y,z)-q_y(x,y+dy,z)]\,dx\,dz
+
[q_z(x,y,z)-q_z(x,y,z+dz)]\,dx\,dy .
}
\]

For constant cell dimensions this is equivalently

\[
(dx\,dy\,dz)\frac{dc}{dt}
=
[q_x(x,y,z)-q_x(x+dx,y,z)]\,dy\,dz
+
[q_y(x,y,z)-q_y(x,y+dy,z)]\,dx\,dz
+
[q_z(x,y,z)-q_z(x,y,z+dz)]\,dx\,dy ,
\]

where the left side denotes the rate of change of the cell-representative concentration. This equation isolates the contribution of the stated diffusive fluxes; a complete tracer budget for an advecting fluid would add advective transport and any interior sources or sinks.

For smooth fields and small \(dx,dy,dz\), Taylor expansion gives \(q_i(\text{lower})-q_i(\text{upper})\approx-(\partial q_i/\partial x_i)\,dx_i\). The continuous diffusion-only conservation equation is then

\[
\frac{\partial c}{\partial t}
=-\left(\frac{\partial q_x}{\partial x}
+\frac{\partial q_y}{\partial y}
+\frac{\partial q_z}{\partial z}\right)
=
\frac{\partial}{\partial x}\!\left(\mathcal A\frac{\partial c}{\partial x}\right)
+\frac{\partial}{\partial y}\!\left(\mathcal A\frac{\partial c}{\partial y}\right)
+\frac{\partial}{\partial z}\!\left(\kappa\frac{\partial c}{\partial z}\right).
\]

Spatially varying diffusivities must remain inside the derivatives. Only when \(\mathcal A\) and \(\kappa\) are spatially constant does this reduce to

\[
\frac{\partial c}{\partial t}
=\mathcal A\left(\frac{\partial^2 c}{\partial x^2}
+\frac{\partial^2 c}{\partial y^2}\right)
+\kappa\frac{\partial^2 c}{\partial z^2}.
\]

### qwen4 · qa · Introduction to Geophysical Fluid Dynamics::c47::S5::qa

- 分数：0.5（partial）
- 评判：The exact mode solution, Neumann compatibility, decay scaling, ghost-point closure, and semi-discrete equations are essentially correct. However, it wrongly claims that C1≤C0 guarantees nonnegativity (it does not, e.g. for negative C1 or j=0), and its attenuation discussion omits the separate j=0 steady case while dividing by j².

**题目**

On a slab $0\le z\le h$, suppose a field $c(z,t)$ obeys the one-dimensional diffusion equation $\partial c/\partial t=\kappa\,\partial^{2}c/\partial z^{2}$ with constant diffusivity $\kappa>0$ and zero-flux ends, $\partial c/\partial z=0$ at $z=0$ and $z=h$. Take the initial condition $c(z,0)=C_{0}+C_{1}\cos(j\pi z/h)$, where $C_{0}$ and $C_{1}$ are constants with $C_{1}\le C_{0}$, and $j$ is an integer. Determine the exact solution satisfying the equation, both boundary conditions, and the initial condition, and explain how the attenuation of its nonconstant portion depends on $\kappa$ and $j$. Then, to construct a numerical approximation, use $m$ grid points including two ghost points located $\Delta z/2$ outside the boundaries, with $z_k=(k-3/2)\Delta z$ for $k=1,\ldots,m$ and $\Delta z=h/(m-2)$. Apply a three-point centered finite difference to the second spatial derivative without discretizing time, and derive the resulting semi-discrete equations for the interior grid nodes, identifying which nodes are updated.

**模型回答**

## 1. The exact solution

**Problem.** ∂c/∂t = κ ∂²c/∂z², 0 ≤ z ≤ h, with ∂c/∂z = 0 at z = 0, h, and c(z,0) = C₀ + C₁cos(jπz/h), j ∈ ℤ, C₁ ≤ C₀.

**Derivation.** The Neumann eigenfunctions on [0,h] are {1, cos(nπz/h)}, n = 0,1,2,…, with ∂²/∂z² cos(nπz/h) = −(nπ/h)² cos(nπz/h). Hence for a single mode c = C₁cos(jπz/h)T(t),

  C₁cos(jπz/h) T′ = −κ (jπ/h)² C₁cos(jπz/h) T ⟹ dT/dt = −(κ j²π²/h²) T ⟹ T = exp(−j²π²κt/h²).

The constant C₀ has zero curvature and zero gradient, so it is a steady solution. Therefore

$$\boxed{c(z,t)=C_0+C_1\cos\!\Big(j\pi\frac{z}{h}\Big)\exp\!\Big(-j^2\pi^2\frac{\kappa t}{h^2}\Big)}$$

**Verification.** (i) Substitution gives ∂c/∂t = −(j²π²κ/h²)·(nonconstant part) = κ ∂²c/∂z². (ii) ∂c/∂z = −C₁(jπ/h)sin(jπz/h)e^{…}, which vanishes at z = 0 (sin 0 = 0) and at z = h (sin jπ = 0 **because j is an integer**). (iii) At t = 0 the exponential is 1, recovering (5.18). Since the diffusion problem with Neumann data has a unique solution (energy estimate: d/dt∫c²dz = −2κ∫(∂c/∂z)²dz ≤ 0), this *is* the solution. The condition C₁ ≤ C₀ merely guarantees c ≥ 0 (a physically meaningful concentration).

**Attenuation.** The non‑constant part decays exponentially with e‑folding time τ = h²/(j²π²κ): the rate grows linearly with κ and with the **square** of the wavenumber index j (doubling j quadruples the decay rate). Diffusion therefore erases small scales (large j) fastest and does so faster for stronger diffusivity; the mean C₀ is conserved (zero flux through both ends).

## 2. Grid with ghost points

Place the end nodes *outside* the slab so that the Neumann condition can be imposed by a centered difference:

$$z_k=(k-\tfrac32)\Delta z,\quad k=1,\dots,m,\qquad \Delta z=\frac{h}{m-2}.$$

Then z₁ = −Δz/2 and z_m = h + Δz/2 are **ghost points** a distance Δz/2 beyond the boundaries, while the m − 2 nodes k = 2,…,m−1 sit at the cell centres Δz/2, 3Δz/2, …, h − Δz/2 of the m − 2 cells covering [0,h].

## 3. Semi‑discrete equations

Three‑point centered second difference, ∂²c/∂z²|_k = (c_{k+1} − 2c_k + c_{k−1})/Δz² + O(Δz²), with **no time discretization yet**:

$$\boxed{\frac{\partial \tilde c_k}{\partial t}=\frac{\kappa}{\Delta z^{2}}\big(\tilde c_{k+1}-2\tilde c_k+\tilde c_{k-1}\big),\qquad k=2,\dots,m-1 }$$

This is a coupled system of **m − 2 ODEs**: only the interior nodes k = 2,…,m−1 are advanced in time; the ghost values are not evolved by these equations but are slaved to the neighbours by the zero‑flux condition,

  at z = 0: (c̃₂ − c̃₁)/Δz = 0 ⟹ c̃₁ = c̃₂;  at z = h: (c̃_m − c̃_{m−1})/Δz = 0 ⟹ c̃_m = c̃_{m−1},

which closes the stencil for k = 2 and k = m − 1 and is second‑order accurate.

**Consistency checks.** Summing the right‑hand sides over k = 2,…,m−1 with the ghost closure gives zero, so the discrete mean is conserved, mirroring the exact solution; inserting the discrete cosine mode gives decay rate (4κ/Δz²)sin²(jπΔz/2h) → j²π²κ/h² as Δz → 0, confirming second‑order spatial accuracy. Time integration (e.g. explicit Euler) is deferred; it will impose the stability restriction κΔt/Δz² ≤ 1/2.

**参考答案**

For \(0\le z\le h\), the initial cosine field is compatible with homogeneous Neumann boundaries because \(j\) is an integer, so
\[
\left.\frac{\partial}{\partial z}\left(C_0+C_1\cos\frac{j\pi z}{h}\right)\right|_{z=0,h}=0.
\]
Each spatial mode of the diffusion equation decays at its own rate. Since
\[
\frac{\partial^2}{\partial z^2}\cos\frac{j\pi z}{h}
=-\left(\frac{j\pi}{h}\right)^2\cos\frac{j\pi z}{h},
\]
the exact solution is
\[
\boxed{\,c(z,t)=C_0+C_1\cos\!\left(\frac{j\pi z}{h}\right)
\exp\!\left(-\frac{j^2\pi^2\kappa\,t}{h^2}\right)\, } .
\]
It reduces to the prescribed initial condition at \(t=0\), satisfies the diffusion equation, and has zero spatial derivative at both ends because
\[
\frac{\partial c}{\partial z}
=-C_1\frac{j\pi}{h}
\sin\!\left(\frac{j\pi z}{h}\right)
\exp\!\left(-\frac{j^2\pi^2\kappa t}{h^2}\right)
\]
vanishes at \(z=0\) and \(z=h\) for every integer \(j\). The spatially constant component \(C_0\) remains unchanged. Zero-flux diffusion preserves the spatial mean: it is \(C_0\) for \(j\ne0\) and \(C_0+C_1\) for \(j=0\).

The nonconstant amplitude is \(C_1e^{-\lambda_j t}\), with decay rate and \(e\)-folding time
\[
\lambda_j=\frac{\kappa\pi^2j^2}{h^2},
\qquad
\tau_j=\frac{1}{\lambda_j}
=\frac{h^2}{\kappa\pi^2j^2}
\quad (j\ne0).
\]
Thus the nonconstant portion is attenuated more rapidly as \(\kappa\) increases or as the mode order \(|j|\) increases. The rate depends on \(j^2\), so the sign of \(j\) is immaterial; doubling \(|j|\) quadruples the decay rate and reduces the \(e\)-folding time by a factor of four. For \(j=0\), the cosine term is spatially uniform and the entire field \(C_0+C_1\) is time-independent. The inequality \(C_1\le C_0\) is not required for the mathematical existence of the linear diffusion solution. If \(c\) is intended to represent a nonnegative concentration, then for nonzero integer \(j\), where the cosine ranges from \(-1\) to \(1\), nonnegativity requires \(C_0\ge |C_1|\); for \(j=0\) it requires \(C_0+C_1\ge0\). The condition \(C_1\le C_0\) alone ensures this only when \(C_1\ge0\).

For the spatial semi-discretization, define
\[
z_k=\left(k-\frac32\right)\Delta z,\qquad
k=1,\ldots,m,\qquad
\Delta z=\frac{h}{m-2}.
\]
The endpoints are exterior ghost nodes at
\[
z_1=-\frac{\Delta z}{2},\qquad
z_m=h+\frac{\Delta z}{2},
\]
while \(k=2,\ldots,m-1\) are the \(m-2\) physical grid nodes. Applying the centered three-point approximation to the second derivative without discretizing time gives, for the updated physical nodes,
\[
\boxed{\;
\frac{d\widetilde c_k}{dt}
=\frac{\kappa}{\Delta z^2}
\left(\widetilde c_{k+1}-2\widetilde c_k+\widetilde c_{k-1}\right),
\qquad k=2,\ldots,m-1 .
\;}
\]
The equations at \(k=2\) and \(k=m-1\) contain the ghost values \(\widetilde c_1\) and \(\widetilde c_m\). A centered approximation to the zero-flux condition at the midpoint between each ghost node and adjacent physical node gives
\[
\frac{\widetilde c_2-\widetilde c_1}{\Delta z}=0
\quad\Longrightarrow\quad
\widetilde c_1=\widetilde c_2,
\]
\[
\frac{\widetilde c_m-\widetilde c_{m-1}}{\Delta z}=0
\quad\Longrightarrow\quad
\widetilde c_m=\widetilde c_{m-1}.
\]
With these closures, the ghosts are algebraically determined rather than independently updated. Letting \(N=m-2\) and \(y_i=\widetilde c_{i+1}\), \(i=1,\ldots,N\), the closed semi-discrete system for \(N\ge2\) is
\[
\frac{dy_1}{dt}
=\frac{\kappa}{\Delta z^2}(y_2-y_1),
\]
\[
\frac{dy_i}{dt}
=\frac{\kappa}{\Delta z^2}
\left(y_{i+1}-2y_i+y_{i-1}\right),
\qquad i=2,\ldots,N-1,
\]
\[
\frac{dy_N}{dt}
=\frac{\kappa}{\Delta z^2}(y_{N-1}-y_N).
\]
For \(m=3\), there is only one physical node, both ghost values equal it, and its semi-discrete time derivative is zero. The closed equations conserve the sum of the physical-node values because all interior flux terms cancel in pairs. This is only a spatial semi-discretization: it provides no time-stepping method, CFL restriction, or numerical stability conclusion by itself.

### qwen4 · qa · Introduction to Geophysical Fluid Dynamics::c47::S7::qa

- 分数：0.5（partial）
- 评判：Correctly derives the update, amplification factor, CFL condition, and trial value D≈18–20, supporting numerical instability. However, it does not diagnose the growth explicitly, explain that worsening at 100 points depends on the prescribed time-step refinement law, or state the limitations and required next determinations (actual D, boundary-specific stability domain, admissible Δt, and possible implicit alternative).

**题目**

Consider the one-dimensional diffusion equation $\partial c/\partial t=\kappa\,\partial^2 c/\partial z^2$ on a domain of length $h$, with interior grid points spaced by $\Delta z$ and with prescribed boundary values. Discretize the time derivative explicitly with Euler's method and the spatial second derivative with centered differences to obtain the update for an interior value $\tilde c_k^{n+1}$ from $\tilde c_{k-1}^{n},\tilde c_k^{n},\tilde c_{k+1}^{n}$, and introduce the dimensionless parameter $D=\kappa\Delta t/(\Delta z)^2$ to rewrite it as a single three-point update. A trial begins from a gentle half-wavelength cosine profile on 20 grid points and uses the physical time scale $T=h^2/\kappa$ with $\Delta t=T/20$; after 20 steps, instead of decaying, the values grow by roughly $10^{20}$, and when the resolution is increased to 100 points with a proportionally reduced time step, the behavior becomes still worse. Assuming the implementation is known to contain no programming error, what diagnosis of the failure does this pattern support, what limitations does it place on the present explicit scheme, and what must be determined next?

**模型回答**

## 1. The scheme

Explicit Euler in time, centred second difference in space, for $k=2,\dots ,m-1$:

$$\frac{\tilde c_k^{n+1}-\tilde c_k^{n}}{\Delta t}=\frac{\kappa}{\Delta z^{2}}\left(\tilde c_{k+1}^{n}-2\tilde c_k^{n}+\tilde c_{k-1}^{n}\right)
\;\Longrightarrow\;
\boxed{\tilde c_k^{n+1}=\tilde c_k^{n}+\mathsf D\left(\tilde c_{k+1}^{n}-2\tilde c_k^{n}+\tilde c_{k-1}^{n}\right)},\qquad 
\mathsf D\equiv\frac{\kappa\Delta t}{\Delta z^{2}} .$$

## 2. What $\mathsf D$ actually is in the trial

With $N=20$ points, $\Delta z=h/(N-1)\simeq h/19$, and $\Delta t=T/N=h^{2}/(20\kappa)$:

$$\mathsf D=\frac{\kappa\,(h^{2}/20\kappa)}{(h/19)^{2}}=\frac{(N-1)^{2}}{N}\approx 18\quad(\;=20\ \text{if }\Delta z=h/20).$$

## 3. Decisive derivation: the amplification factor

Insert $\tilde c_k^n=G^n e^{i\alpha k}$ ($\alpha$ = phase shift per grid interval):

$$G(\alpha)=1+\mathsf D(e^{i\alpha}-2+e^{-i\alpha})=1-4\mathsf D\sin^{2}(\alpha/2).$$

$|G|\le 1$ for all $\alpha\in[0,\pi]$ requires $4\mathsf D\sin^2(\alpha/2)\le 2$, i.e.

$$\boxed{\mathsf D\le \tfrac12\quad\Longleftrightarrow\quad \Delta t\le\frac{\Delta z^{2}}{2\kappa}}$$

(the parabolic CFL condition; necessary **and** sufficient for this linear, constant‑$\kappa$, uniform‑grid problem).

*Resolved mode* ($j=1$, $\alpha_1=\pi\Delta z/h\approx0.165$): $G\approx1-4(18)(0.0068)\approx0.51$ — harmless.

**参考答案**

The explicit Euler–centered-difference discretization gives, at interior points,
\[
\tilde c_k^{\,n+1}=\tilde c_k^{\,n}
+D\!\left(\tilde c_{k+1}^{\,n}-2\tilde c_k^{\,n}
+\tilde c_{k-1}^{\,n}\right),
\qquad
D=\frac{\kappa\,\Delta t}{(\Delta z)^2}.
\]
For passive diffusion with \(\kappa>0\) and non-growing boundary values, the physical solution should decay or remain bounded by the initial and boundary maxima. Growth of many orders of magnitude is therefore not physical amplification; with programming error excluded, it diagnoses numerical instability of the explicit update.

For a Fourier mode of the form \(e^{ik\theta}g^n\),
\[
g(\theta)=1-4D\sin^2(\theta/2).
\]
The standard interior stability requirement \(|g|\le 1\) for every represented mode is \(0\le D\le \tfrac12\). At \(D>\tfrac12\), the grid-scale alternating mode \(\theta=\pi\) has amplification factor \(g=1-4D\), whose magnitude exceeds one and grows at every step. Even a smooth half-wavelength initial cosine can therefore be overwhelmed by small high-frequency perturbations from rounding or boundary mismatch. With about 20 grid points across the domain and \(\Delta t=h^2/(20\kappa)\), the trial value is
\[
D\sim 18\text{–}20,
\]
depending on the precise grid-counting convention, far above the stability limit. This accounts for the explosive growth. The condition \(D\le \tfrac12\) also keeps all three update weights nonnegative, helping preserve nonnegative concentration data and avoid oscillatory, nonphysical values.

Refining to 100 points does not by itself guarantee worse behavior. Since
\[
D\propto \frac{\Delta t}{(\Delta z)^2},
\]
fivefold finer spacing with only a fivefold reduction in \(\Delta t\) increases \(D\) by about five; a 25-fold reduction leaves \(D\) unchanged and still unstable; a sufficiently larger reduction can bring \(D\) below the stability threshold. Thus worsening under refinement is conditional on the unspecified time-step reduction law. Exact finite-grid stability depends on how the prescribed boundary values are implemented, but boundary treatment cannot make \(D\sim 19\) compatible with the conventional bound.

The explicit centered scheme is conditionally stable, not intrinsically unusable, but the tested time step lies outside its domain of validity. The next determinations are the actual value of \(D\), the stability domain for the specific boundary implementation, and the maximum admissible \(\Delta t\) on the chosen grid. Reducing \(\Delta t\) enough can stabilize the method; replacing it with an implicit or otherwise stable scheme is warranted if the required explicit step is impractically small.

### qwen4 · qa · Introduction to Geophysical Fluid Dynamics::c47::S6::qa

- 分数：0.5（partial）
- 评判：The modal evolution, damping rate, ratio τ=sin²φ/φ², and resolution condition are correct. However, the final boundary/initial-value consistency discussion is truncated and does not complete the required reconciliation of m−2 interior initial conditions with values at all nodes; it also assumes a no-flux mirror closure not stated in the question and omits the j=0 zero-mode and Dirichlet-compatibility caveats.

**题目**

Consider one-dimensional diffusion of a tracer with diffusivity $\kappa$ on $0<z<h$, discretized spatially with grid spacing $\Delta z$ and interior values $\tilde c_k$ for $k=2,\dots,m-1$. One boundary condition is imposed at each end, and the semi-discrete interior system consists of $m-2$ coupled ordinary differential equations. Introduce a discrete modal solution of the form $\tilde c_k=C_0+C_1\cos(j\pi z_k/h)\,a(t)$, where $j$ is an integer mode number and $C_0,C_1$ are constants. Derive the evolution equation and decay of the amplitude $a(t)$, obtain the numerical damping rate and its ratio $\tau$ to the true rate $j^2\pi^2\kappa/h^2$, and determine the spatial-resolution condition under which the numerical damping nearly matches the true damping. Also explain why imposing one boundary condition at each boundary and requiring an initial value at every node is consistent with the number and evolution of the discrete unknowns.

**模型回答**

## 1. Set‑up

Domain $0<z<h$, $\partial_t c=\kappa\,\partial_z^2c$, nodes $z_k=(k-1)\Delta z$, $k=1,\dots ,m$, $\Delta z=h/(m-1)$. The second‑order centred operator gives, for the interior nodes,

$$\frac{d\tilde c_k}{dt}=\frac{\kappa}{\Delta z^{2}}\big(\tilde c_{k+1}-2\tilde c_k+\tilde c_{k-1}\big),\qquad k=2,\dots ,m-1 ,$$

which is $m-2$ coupled ODEs for the $m-2$ unknown functions $\tilde c_k(t)$. The stencils at $k=2$ and $k=m-1$ require the two end values $\tilde c_1,\tilde c_m$, supplied by **one boundary condition at each end** (here the no‑flux condition, imposed by the mirror/ghost relation that makes $\cos(j\pi z/h)$ an exact eigenvector of the operator).

## 2. Modal substitution

Insert $\tilde c_k=C_0+C_1\cos\!\big(j\pi z_k/h\big)a(t)$. The constant $C_0$ is annihilated by the second difference (mass conservation), so only the mode matters. With $\theta_j\equiv j\pi\Delta z/h=2\phi$, $\phi\equiv j\pi\Delta z/(2h)$,

$$\cos\!\big(j\pi z_{k\pm1}/h\big)=\cos\!\big(j\pi z_k/h\pm\theta_j\big)\;\Rightarrow\;
x_{k+1}+x_{k-1}=2\cos\theta_j\,x_k ,$$

hence

$$x_{k+1}-2x_k+x_{k-1}=2(\cos2\phi-1)x_k=-4\sin^{2}\!\phi\;x_k .$$

Therefore

$$\boxed{\frac{da}{dt}=-4\,\frac{\kappa}{\Delta z^{2}}\sin^{2}\!\phi\;a},\qquad
\boxed{a(t)=a(0)\,e^{-4\sin^{2}\!\phi\,\kappa t/\Delta z^{2}}}$$

i.e. the semi‑discrete system decays exponentially, exactly as the exact solution $a=e^{-j^2\pi^2\kappa t/h^2}$, but with the **numerical damping rate**

$$\sigma_{\rm num}=\frac{4\kappa}{\Delta z^{2}}\sin^{2}\!\phi .$$

## 3. Ratio to the true rate

$$\tau=\frac{\sigma_{\rm num}}{\sigma_{\rm true}}
=\frac{4\kappa\sin^{2}\!\phi/\Delta z^{2}}{j^{2}\pi^{2}\kappa/h^{2}}
=\frac{4h^{2}\sin^{2}\!\phi}{j^{2}\pi^{2}\Delta z^{2}}
=\boxed{\frac{\sin^{2}\phi}{\phi^{2}}},\qquad \phi=\frac{j\pi\Delta z}{2h}.$$

Properties: $\tau\le 1$ always (the scheme damps too **slowly**, never amplifies — all eigenvalues $-4\kappa\sin^2\phi/\Delta z^2$ are real and $\le0$, so the semi‑discrete system is stable; any explosion must come from the time stepping). Expansion:

$$\tau=1-\tfrac13\phi^{2}+\tfrac{2}{45}\phi^{4}+\dots$$

Worst case: the shortest representable mode $j=m-1$ gives $\phi=\pi/2$, $\tau=4/\pi^{2}\approx0.41$ — still decaying, merely under‑damped.

## 4. Resolution condition

$\tau\to1$ requires $\phi\ll1$:

$$\Delta z\ll \frac{2h}{j\pi}\sim\frac{h}{j}\quad\Longleftrightarrow\quad \text{many grid points per tracer wavelength }\lambda=2h/j .$$

Quantitatively, the relative damping error is $\simeq\pi^{2}j^{2}\Delta z^{2}/12h^{2}$; e.g. $1\%$ accuracy needs $\Delta z\lesssim0.1\,h/j$. Under this condition the spatial discretisation and the boundary treatment are essentially exact, and nothing anomalous is expected at the semi‑discrete level.

## 5. Consistency of the counting

* Second‑order centring at an interior node needs its two neighbours; the two nodes adjacent to the ends ($k=2$ and $k=m-1$) are the only ones that reach outside the interior set, so exactly **two** extra values, $\tilde c_1$ and $\tilde c_m$, are needed — precisely the **one boundary condition per side** demanded by a

**参考答案**

Consider a uniform grid with spacing \(\Delta z\) and constant diffusivity \(\kappa>0\), with standard second-order centered spatial differencing at the interior nodes:
\[
\frac{d\tilde c_k}{dt}
 =\frac{\kappa}{\Delta z^2}
 \left(\tilde c_{k+1}-2\tilde c_k+\tilde c_{k-1}\right),
 \qquad k=2,\ldots,m-1 .
\]
For the modal form
\[
\tilde c_k=C_0+C_1\cos\!\left(j\pi \frac{z_k}{h}\right)a(t),
\]
the constant \(C_0\) is annihilated by the second difference. Using
\[
\cos(\theta+\delta)+\cos(\theta-\delta)-2\cos\theta
 =-4\sin^2(\delta/2)\cos\theta ,
\]
with \(\theta=j\pi z_k/h\) and \(\delta=j\pi\Delta z/h\), gives
\[
\frac{da}{dt}
 =-4a\,\frac{\kappa}{\Delta z^2}\sin^2\phi,
 \qquad
 \phi=\frac{j\pi\Delta z}{2h}.
\]
Thus
\[
a(t)=a(0)\exp\!\left[
-4\sin^2\phi\,\frac{\kappa t}{\Delta z^2}
\right].
\]
The commonly written form without a prefactor corresponds to \(a(0)=1\), or to absorbing the initial amplitude into \(C_1\); this normalization does not affect the damping rate.

The numerical damping rate is therefore
\[
\gamma_{\rm num}
 =\frac{4\kappa}{\Delta z^2}\sin^2\phi ,
\]
whereas the true continuous cosine-mode damping rate is
\[
\gamma_{\rm true}
 =\frac{j^2\pi^2\kappa}{h^2}
 =\frac{4\kappa}{\Delta z^2}\phi^2 .
\]
For any nonzero decaying mode, their ratio is
\[
\tau=\frac{\gamma_{\rm num}}{\gamma_{\rm true}}
 =\frac{\sin^2\phi}{\phi^2}.
\]
For \(\phi\neq0\), \(0\le\tau<1\); at sufficiently small \(\phi\),
\[
\tau
 =\frac{\sin^2\phi}{\phi^2}
 =1-\frac{\phi^2}{3}+O(\phi^4),
\]
so centered spatial discretization slightly underestimates the damping of a well-resolved mode.

Near agreement with the true damping requires
\[
\phi=\frac{j\pi\Delta z}{2h}\ll1,
\]
equivalently
\[
\Delta z\ll \frac{2h}{\pi j},
\]
which is of the same order as the condition \(\Delta z\ll h/j\): the grid must be much finer than the spatial variation scale \(h/j\). Thus reducing \(\Delta z\) sends \(\phi\to0\) and \(\tau\to1\) from below. If “nearly equal” is assigned a small relative tolerance \(\varepsilon\), the direct condition is \(\tau\ge 1-\varepsilon\); for small \(\phi\), the leading-order estimate gives
\[
1-\tau\simeq\frac{\phi^2}{3}\le\varepsilon
\quad\Longrightarrow\quad
|\phi|\lesssim\sqrt{3\varepsilon},
\]
or
\[
\Delta z\lesssim
\frac{2h}{\pi j}\sqrt{3\varepsilon}.
\]
When several modes are present, the largest effective \(j\) controls the grid-spacing requirement.

The uniform \(j=0\) mode is distinct: it is spatially constant and is not damped by diffusion, so both numerical and true damping are zero. The expression for \(\tau\) is then \(0/0\) and has no direct physical ratio; assigning \(\tau(0)=1\) is at most a continuous-limit convention. Nonzero modal damping is normally analyzed for \(j\ge1\).

The boundary and initial-value counting is self-consistent. A second-order spatial operator needs two boundary conditions, one at each end. After spatial semi-discretization, only the \(m-2\) interior values \(\tilde c_k\), \(k=2,\ldots,m-1\), are independent time-dependent unknowns, so the system consists of \(m-2\) coupled first-order ordinary differential equations and requires \(m-2\) independent interior initial values. Boundary-node values or ghost-point values determined by the boundary conditions are not additional independent evolutionary degrees of freedom. If an initial value is assigned at every grid node, the boundary values must also be compatible with the imposed boundary conditions, but they do not increase the ODE count. The cosine mode \(\cos(j\pi z/h)\) has zero \(z\)-derivative at \(z=0\) and \(z=h\), so it is compatible with homogeneous Neumann (no-flux) conditions or an equivalent symmetric discrete closure; it is generally not compatible with Dirichlet conditions. Merely having one boundary condition at each end guarantees the required count, not compatibility with this particular mode. Moreover, without the specific finite-difference boundary closure, discrete boundary truncation accuracy and exact satisfaction at the near-boundary interior nodes cannot be verified. Finally, these conclusions concern the spatially semi-discrete system with continuous time: they assess spatial damping error only and do not establish the stability or accuracy of any explicit or other time-integration scheme.

### qwen4 · counterexample · Introduction to Geophysical Fluid Dynamics::c47::S7::ce

- 分数：0.5（partial）
- 评判：The answer correctly derives the update, amplification factor, D≤1/2 bound, and notes the baseline D≈20 makes the scheme unstable. However, it never addresses the refinement or identifies the false premise that dividing Δt by five while increasing grid points fivefold leaves D unchanged; in fact D increases about fivefold. It also omits the required next step of determining the finite-grid/boundary-specific stability limit and admissible Δt.

**题目**

Consider the one-dimensional diffusion equation $\partial c/\partial t=\kappa\,\partial^2 c/\partial z^2$ on a domain of length $h$, with interior grid points spaced by $\Delta z$ and prescribed boundary values. Discretize time explicitly with Euler's method and space with centered differences, and introduce $D=\kappa\Delta t/(\Delta z)^2$ to write the interior update in three-point form. A trial begins from a gentle half-wavelength cosine profile on 20 grid points, uses the physical time scale $T=h^2/\kappa$, and takes $\Delta t=T/20$. Instead of decaying, the values grow by about $10^{20}$ after 20 steps. The calculation is then repeated with 100 grid points and with $\Delta t$ divided by five as well, so that the dimensionless parameter $D$ is held unchanged; the growth nevertheless becomes more severe. Assuming the implementation has no programming error, what diagnosis does this pattern support, what restriction does it place on the present explicit scheme, and what must be determined next?

**模型回答**

## 1. The scheme

Explicit Euler in time, centred second difference in space, with the dimensionless step number

$$\mathrm D=\frac{\kappa\Delta t}{(\Delta z)^2},\qquad 
\tilde c_k^{n+1}=\tilde c_k^{n}+\mathrm D\bigl(\tilde c_{k+1}^{n}-2\tilde c_k^{n}+\tilde c_{k-1}^{n}\bigr),\quad k=2,\dots ,m-1 .$$

## 2. Decisive derivation (von Neumann)

The scheme is linear with constant coefficients and homogeneous (Dirichlet) boundaries, so Fourier modes $\tilde c_k^n=g^n e^{\mathrm i k\beta\Delta z}$ are exact solutions. With $\theta=\beta\Delta z$,

$$g(\theta)=1+\mathrm D\,(e^{\mathrm i\theta}-2+e^{-\mathrm i\theta})=1-2\mathrm D(1-\cos\theta)=1-4\mathrm D\sin^2(\theta/2).$$

Boundedness requires $|g|\le 1$ for **all** resolvable $\theta\in[0,\pi]$:

$$-1\le 1-4\mathrm D\sin^2(\theta/2)\ \Longrightarrow\ \boxed{\mathrm D\le \tfrac12}\quad\text{i.e.}\quad \Delta t\le\frac{(\Delta z)^2}{2\kappa}.$$

(The same bound makes all three update coefficients non‑negative, i.e. preserves the maximum principle.)

## 3. The trial was outside that domain from the start

With $m=20$, $\Delta z\simeq h/20$ and $\Delta t=T/20=h^2/20\kappa$:

$$\mathrm D=\frac{\kappa\,(h^2/20\kappa)}{(h/20)^2}=20\ \gg\ \tfrac12 .$$

The shortest wave ($\theta=\pi$) is amplified by $|g|=|1-4\mathrm D|=79$ **per step**, i.e.

**参考答案**

The explicit Euler–centered-difference update is
\[
\tilde c_k^{\,n+1}
=\tilde c_k^{\,n}+D\bigl(\tilde c_{k+1}^{\,n}-2\tilde c_k^{\,n}+\tilde c_{k-1}^{\,n}\bigr)
=(1-2D)\tilde c_k^{\,n}+D\bigl(\tilde c_{k+1}^{\,n}+\tilde c_{k-1}^{\,n}\bigr),
\qquad
D=\frac{\kappa\Delta t}{(\Delta z)^2}.
\]
A Fourier mode with spatial phase angle \(\theta\) has amplification factor
\[
G(\theta)=1-2D+2D\cos\theta
=1-4D\sin^2(\theta/2).
\]
Requiring \(|G(\theta)|\le 1\) for all relevant resolved modes gives the standard restriction \(D\le \tfrac12\) for this scheme; the exact finite-grid threshold can differ slightly with the boundary treatment, but not enough to affect diagnosis of the trial. The condition also ensures nonnegative neighbor weights and positivity/maximum-principle behavior for nonnegative data. At the 20-point baseline, with \(\Delta t=h^2/(20\kappa)\), \(\Delta z\approx h/20\), so \(D\) is approximately 18–20, far above \(1/2\). Higher-wavenumber modes then have amplification-factor magnitudes much greater than one; although the initial half-cosine profile is smooth, roundoff or boundary-generated components seed those modes and rapidly dominate, producing growth compatible with the roughly \(10^{20}\) factor and possibly alternating-sign, nonphysical concentrations.

Thus, assuming no implementation error, the pattern supports a diagnosis of numerical instability rather than physical diffusion. It places the trial outside the explicit scheme’s stability domain, so the computed values are not a valid approximation to the diffusion solution. The scheme itself is conditionally stable rather than intrinsically unusable: it can work if \(\Delta t\) is reduced enough to satisfy the actual \(D\) restriction. Replacement by a stable implicit or other suitable method is required only if that stable time step is impractical for the desired calculation.

There is an important inconsistency in the refinement: uniformly increasing the grid from 20 to 100 points reduces \(\Delta z\) by about a factor of five. Dividing \(\Delta t\) by five therefore multiplies \(D\) by about five, increasing it to roughly 90–100; it does not hold \(D\) constant. That increase directly favors more severe instability. Holding \(D\) constant would require reducing \(\Delta t\) by roughly \(5^2=25\), but \(D\) would then remain approximately 18–20 and the calculation would still be unstable. If \(D\) had truly remained constant above the stability limit, the scheme would still be unstable, though whether growth became more severe would also depend on the number of time steps, boundary effects, and which unstable modes are excited; the available details do not determine that exact worsening.

The next step is a stability analysis of the actual finite-grid operator and its boundary implementation: determine the admissible maximum \(\Delta t\) or \(D\), examine the largest discrete eigenvalues and positivity behavior, and then either choose a sufficiently small stable time step or adopt an appropriate stable alternative. Consistency and temporal/spatial accuracy must be assessed separately, because satisfying stability alone does not guarantee an accurate solution.

### qwen4 · counterexample · Introduction to Geophysical Fluid Dynamics::c48::S1::ce

- 分数：0（wrong）
- 评判：The answer explicitly accepts and reinforces the false premise that the Nyquist mode always has the largest amplification modulus and alone governs stability. It gives a Nyquist-only criterion and never notes that intermediate modes can be unstable while Nyquist is neutral.

**题目**

Consider a linear, constant-coefficient, homogeneous one-step finite-difference scheme on a uniform vertical grid at $z_k=k\Delta z$ and $t_n=n\Delta t$, whose discrete solutions can be decomposed into Fourier modes. Use the periodic trial solution $$\tilde c_k^{\,n}=A\exp\!\left[i\left(k_z k\Delta z-\omega n\Delta t\right)\right],$$ with nonnegative grid-resolvable real wavenumber $0\le k_z\le\pi/\Delta z$. It is standard that the $2\Delta z$ saw-tooth (Nyquist) mode at $k_z=\pi/\Delta z$ always has the largest amplification-factor modulus among all resolvable modes, and therefore governs the stability of the scheme. Explain how the real and imaginary parts of $\omega$ distinguish growth from decay, identify what the two endpoints of the wavenumber interval represent, and state the resulting stability criterion obtained by monitoring this single most dangerous mode.

**模型回答**

## 1. Set‑up: from the trial solution to the amplification factor

For a **linear, constant‑coefficient, homogeneous one‑step** scheme the discrete operator acts mode‑by‑mode: inserting the periodic trial solution

$$\tilde c_k^{\,n}=A\,e^{\mathrm i(k_z k\Delta z-\omega n\Delta t)}$$

into the scheme, the factor $A e^{\mathrm i k_z k\Delta z}$ cancels and one obtains

$$\tilde c_k^{\,n+1}=G(k_z)\,\tilde c_k^{\,n},\qquad 
G(k_z)=e^{-\mathrm i\omega\Delta t},$$

i.e. the scheme's amplification factor is $G=\exp(-\mathrm i\omega\Delta t)$. Because the coefficients are constant, different $k_z$ do not couple, so each mode can be tested independently.

## 2. Real vs. imaginary part of $\omega$: growth or decay

Write $\omega=\omega_r+\mathrm i\omega_i$. Then

$$|G|=\bigl|e^{-\mathrm i\omega_r\Delta t}\,e^{\omega_i\Delta t}\bigr|=e^{\omega_i\Delta t}.$$

* $\omega_r$ only sets the **phase/oscillation** (dispersion, wave frequency); it never changes the amplitude.
* $\omega_i>0\Rightarrow|G|>1$: the mode grows like $e^{\omega_i t}$ without bound → **instability**.
* $\omega_i<0\Rightarrow|G|<1$: exponential damping, harmless for stability.
* $\omega_i=0\Rightarrow|G|=1$: neutral.

Hence the von Neumann criterion is $\sup_{k_z}|G|\le 1$, equivalently $\max_{k_z}\omega_i\le 0$.

## 3. The two endpoints of the resolvable wavenumber range

On the grid $z_k=k\Delta z$, $\cos(k_z k\Delta z)$ and $\sin(k_z k\Delta z)$ are only defined modulo $2\pi$ per grid interval, so all *distinct* modes lie in $0\le k_z\le\pi/\Delta z$:

* **$k_z=0$** — the constant (grid‑uniform) component; no spatial structure, only the mean value (conservation of the domain mean).
* **$k_z=\pi/\Delta z$** — the shortest representable wave, wavelength $2\Delta z$: the **saw‑tooth / Nyquist mode** $(+1,-1,+1,-1,\dots)$. Any $k_z>\pi/\Delta z$ is aliased onto a mode inside this interval, so nothing is lost by truncating there.

Trouble occurs first at the upper endpoint: for diffusive schemes $|G|$ increases monotonically with $\sin^2(k_z\Delta z/2)$, which is maximal ($=1$) exactly at $k_z=\pi/\Delta z$. Thus the Nyquist mode is the single most dangerous mode and governs stability.

## 4. Stability criterion from the most dangerous mode

$$\boxed{\;\bigl|G(k_z=\pi/\Delta z)\bigr|\le 1\iff \omega_i(\pi/\Delta z)\le 0\;}$$

For the explicit diffusion discretisation $\tilde c_k^{n+1}=\tilde c_k^n+\dfrac{K\Delta t}{\Delta z^2}\bigl(\tilde c_{k+1}^n-2\tilde c_k^n+\tilde c_{k-1}^n\bigr)$ one gets $G=1-\frac{4K\Delta t}{\Delta z^2}\sin^2\!\frac{k_z\Delta z}{2}$; at Nyquist $G=1-\frac{4K\Delta t}{\Delta z^2}$ is real, so $|G|\le1$ gives $-1\le G\le1$, i.e. the conditionally stable limit

$$\frac{K\Delta t}{\Delta z^{2}}\le\frac12 .$$

(For accuracy one needs more: $G<0$ means the solution oscillates with reversed time direction, so practical rules such as $K\Delta t/\Delta z^2\lesssim 1/4$ or smaller are used.)

## 5. Conditions and conclusion

Validity requires: linearity, constant coefficients, homogeneity, a one‑step scheme, and periodic (or infinite) domain so that Fourier modes are exact eigenmodes; $\Delta z,\Delta t$ fixed and $k_z$ real. Under these conditions the scheme is **stable iff no elementary mode grows**, which — since the $2\Delta z$ saw‑tooth has the largest $|G|$ — reduces to monitoring that one mode. With non‑uniform grids, variable coefficients, or physical boundaries this necessary condition is no longer sufficient and must be supplemented (e.g. by energy or matrix‑norm analysis).

**参考答案**

For the trial mode
\[
\tilde c_k^{\,n}=A\exp\!\left[i\left(k_z k\Delta z-\omega n\Delta t\right)\right],
\qquad \omega=\omega_r+i\omega_i,
\]
one time step gives
\[
\tilde c_k^{\,n+1}=G(k_z)\tilde c_k^{\,n},\qquad
G(k_z)=e^{-i\omega\Delta t}
=e^{-i\omega_r\Delta t}e^{\omega_i\Delta t},
\]
so
\[
|G(k_z)|=e^{\omega_i\Delta t}.
\]
Thus the real part \(\omega_r\) determines the step-to-step temporal phase rotation (frequency), whereas the imaginary part \(\omega_i\) controls amplitude: \(\omega_i>0\) or \(|G|>1\) gives exponential growth, \(\omega_i=0\) or \(|G|=1\) gives neutral, bounded oscillation, and \(\omega_i<0\) or \(|G|<1\) gives exponential decay.

The reduced resolvable interval is \(0\le k_z\le \pi/\Delta z\), equivalently \(0\le \theta=k_z\Delta z\le\pi\). Its lower endpoint, \(k_z=0\), is the spatially uniform component of unbounded wavelength. Its upper endpoint, \(k_z=\pi/\Delta z\), is the Nyquist or \(2\Delta z\) saw-tooth mode \((+1,-1,+1,-1,\ldots)\), which has the shortest wavelength representable on the grid. Larger wavenumbers alias to this reduced interval; for real fields, negative wavenumbers are conjugate counterparts. The correct admissible description is therefore nonnegative, not strictly positive, \(k_z\).

The general von Neumann criterion is that every relevant Fourier mode must satisfy
\[
|G(k_z)|\le1,
\qquad\text{equivalently}\qquad
\omega_i(k_z)\le0,
\]
over \(0\le k_z\le\pi/\Delta z\), or over the corresponding set of distinct wavenumbers sampled by a finite periodic grid. Neutral modes are permitted; any mode with \(|G|>1\) makes the scheme unstable.

The Nyquist mode is commonly a critical short-wave mode, but it does **not** always have the largest amplification-factor modulus, and checking it alone is not generally sufficient. A Nyquist value \(|G(\pi/\Delta z)|>1\) does prove instability, while \(|G(\pi/\Delta z)|\le1\) can miss an unstable interior mode unless a scheme-specific proof shows that the maximum modulus occurs at Nyquist. For example, centered-space forward-Euler advection with Courant number \(C\ne0\) has
\[
G(\theta)=1-iC\sin\theta,\qquad
|G(\theta)|^2=1+C^2\sin^2\theta.
\]
At the Nyquist mode, \(\theta=\pi\), \(|G|=1\), but at \(\theta=\pi/2\), \(|G|=\sqrt{1+C^2}>1\). Thus universal Nyquist dominance and a Nyquist-only stability certificate are invalid for the unrestricted class of one-step schemes. This modal criterion applies under the linear, constant-coefficient, uniform-grid, Fourier-decomposable conditions; boundary or variable-coefficient effects require separate analysis.

### qwen4 · qa · Introduction to Geophysical Fluid Dynamics::c48::S1::qa

- 分数：0.5（partial）
- 评判：The answer correctly gives the Fourier trial mode, complex-frequency/amplification criterion, and the zero and Nyquist endpoints, but does not give the complete primitive wavenumber interval $[-\pi/\Delta z,\pi/\Delta z]$ modulo $2\pi/\Delta z$ and the conjugate-symmetry condition that permits restriction to nonnegative wavenumbers. It also overstates the Nyquist mode as almost always the binding constraint, whereas stability must be checked over the entire resolved interval because that mode is not automatically most unstable for every scheme or coupled system.

**题目**

Consider a numerical scheme evaluated on a uniform grid at $z=k\Delta z$ and $t=n\Delta t$, assuming that discrete functions can be decomposed into Fourier-type elementary modes. Explain how von Neumann stability analysis determines whether the scheme is stable from the temporal evolution of these modes. In doing so, give the discrete periodic trial solution involving a real vertical wavenumber $k_z$ and a complex frequency $\omega$, state the criterion for unbounded growth versus exponential decay, and identify the complete range of grid-resolvable wavenumbers, including what its two endpoints represent and why the shortest-wave endpoint is particularly important.

**模型回答**

## 1. The principle of von Neumann analysis

For a **linear** scheme on a uniform grid the elementary solutions are again Fourier-type functions: any discrete field $\tilde c_k^n$ can be written as a superposition of discrete periodic modes, and because the scheme is linear each mode evolves **independently**. Hence the stability question reduces to a mode-by-mode question about temporal evolution:

* If **one or several** elementary modes grow without bound ("explode"), the reconstructed solution $\tilde c_k^n=\sum_{k_z}\hat c(k_z)\,(\text{mode})$ also grows without bound → **unstable**.
* If **no** elementary mode grows without bound, the reconstruction stays bounded → **stable**.

## 2. The discrete trial solution

Replacing $z\to k\Delta z$ and $t\to n\Delta t$ in the continuous mode $c(z,t)=Ae^{\mathrm i(k_zz-\omega t)}$ gives

$$\boxed{\;\tilde c_k^{\,n}=A\,e^{\mathrm i\left(k_z\,k\Delta z-\omega\,n\Delta t\right)}\;}$$

with $k_z$ a **real** vertical wavenumber (spatial periodicity) and $\omega=\omega_r+\mathrm i\omega_i$ possibly **complex** (allowing temporal growth). The origins of $z$ and $t$ are irrelevant: they are absorbed into the complex amplitude $A$.

## 3. Growth versus decay criterion

The spatial factor has unit modulus, so all behaviour resides in the temporal factor:

$$\left|\tilde c_k^{\,n}\right| = |A|\,e^{\omega_i\,n\Delta t}.$$

Substituting the mode into the scheme yields $\tilde c_k^{\,n+1}=G\,\tilde c_k^{\,n}$ with amplification factor $G=e^{-\mathrm i\omega\Delta t}$, so $|G|=e^{\omega_i\Delta t}$. Therefore

* $\omega_i>0 \iff |G|>1$: **unbounded growth → instability**;
* $\omega_i<0 \iff |G|<1$: exponential decay, no concern;
* $\omega_i=0$: neutral oscillation.

**Stability criterion:** $\omega_i\le 0$ (equivalently $|G|\le1$) for *every* admissible mode.

## 4. Range of grid-resolvable wavenumbers

$$0\le k_z\le \frac{\pi}{\Delta z}.$$

* **Lower endpoint $k_z=0$:** the constant (uniform) component — no spatial variation.
* **Upper endpoint $k_z=\pi/\Delta z$:** the shortest wave the grid can represent, wavelength $\lambda=2\pi/k_z=2\Delta z$, i.e. the **"2$\Delta z$ mode" or saw-tooth** $(+1,-1,+1,-1,\dots)$ alternating between adjacent points. This is the Nyquist limit: any $k_z>\pi/\Delta z$ is aliased onto a smaller wavenumber and cannot be distinguished on the grid.

**Why the short-wave endpoint matters:** instability is most often exposed at $k_z=\pi/\Delta z$, because the amplification factor of diffusive/advective discretisations depends on $k_z\Delta z$ through terms such as $1-\cos(k_z\Delta z)$, which are maximal there. The saw-tooth mode is thus the first to be over-damped ($G<0$, sign-flipping in time) or amplified — exactly the rapidly oscillating explosion of the ill-fated Euler scheme (Fig. 5-9) and the same mode responsible for aliasing. Checking $k_z=\pi/\Delta z$ therefore typically yields the decisive stability restriction (e.g. the explicit-diffusion condition $\nu\Delta t/\Delta z^2\le \tfrac12$).

## 5. Conditions and conclusion

Validity requires a linear scheme with (locally) constant coefficients on a uniform grid, with periodic/infinite domain so that Fourier modes are admissible and evolve independently. Under these conditions, von Neumann analysis decides stability purely from the temporal evolution of discrete periodic modes: the scheme is stable iff $\omega_i\le0$ ($|G|\le1$) for all $0\le k_z\le\pi/\Delta z$, and the binding constraint is almost always the $2\Delta z$ saw-tooth mode at $k_z=\pi/\Delta z$.

**参考答案**

The von Neumann stability test considers linear, constant-coefficient, homogeneous finite-difference schemes on a uniform grid. Discrete functions can be decomposed into Fourier modes, so the evolution of the complete numerical solution can be assessed by examining how each elementary mode evolves in time. On a finite periodic domain the admissible modes form a discrete set; on an unbounded uniform grid they span the resolved wavenumber interval. In the standard modal sense, if any admissible mode grows without bound then a general initial condition can excite that mode and the scheme is unstable, whereas if no admissible mode grows without bound then the scheme is stable in the von Neumann sense. Boundary effects, variable coefficients, nonlinearity, and forcing are not represented directly by this basic test and may require additional or local analysis.

For a spatial grid point \(z_k=k\Delta z\) and time level \(t_n=n\Delta t\), where \(k\) and \(n\) are integer grid and time-step indices, the discrete periodic trial solution is

\[
\tilde c_k^{\,n}
=A\exp\!\left[i\left(k_z k\Delta z-\omega n\Delta t\right)\right],
\]

the discrete counterpart of \(c(z,t)=A\exp[i(k_z z-\omega t)]\). Here \(k_z\) is a real vertical wavenumber for spatially periodic modes, \(\omega\) is a generally complex frequency, and \(A\) is a complex amplitude. Write

\[
\omega=\omega_r+i\omega_i .
\]

Since \(|e^{-i\omega_r n\Delta t}|=1\),

\[
\left|\tilde c_k^{\,n}\right|
=|A|\,e^{\omega_i n\Delta t}.
\]

Thus \(\omega_i>0\) produces exponential growth without bound as \(n\) increases, \(\omega_i<0\) produces exponential decay, and \(\omega_i=0\) gives neutral, constant-amplitude behavior. Equivalently, the one-step amplification factor for a simple mode is \(G(k_z)=e^{-i\omega\Delta t}\), with \(|G|=e^{\omega_i\Delta t}\). Stability requires

\[
\omega_i\le 0
\qquad\text{or equivalently}\qquad
|G(k_z)|\le 1
\]

for every relevant resolvable wavenumber. For multi-level schemes or coupled systems, substitution of the mode gives a characteristic equation that may have several temporal amplification roots for each \(k_z\); every relevant root must satisfy the criterion. An isolated mode with \(|G|>1\) defines instability, but a particular realization grows without bound only if that mode is actually excited with nonzero amplitude.

Because the discrete spatial factor \(\exp(i k_z k\Delta z)\) is unchanged under

\[
k_z\longrightarrow k_z+\frac{2\pi}{\Delta z},
\]

the primitive discrete-wavenumber interval may be represented by

\[
-\frac{\pi}{\Delta z}\le k_z\le \frac{\pi}{\Delta z}
\quad\text{modulo}\quad \frac{2\pi}{\Delta z}.
\]

The endpoints \(+\pi/\Delta z\) and \(-\pi/\Delta z\) are Nyquist endpoints representing the same grid mode. For real numerical coefficients, opposite-signed wavenumbers are complex conjugates and have equal amplification-factor magnitude, so it is sufficient to check the nonnegative representative half-range

\[
0\le k_z\le \frac{\pi}{\Delta z}.
\]

Zero must be included, even though it is not strictly positive. The lower endpoint \(k_z=0\) corresponds to infinite spatial wavelength and the spatially constant component. The upper endpoint \(k_z=\pi/\Delta z\) is the Nyquist wavenumber, with wavelength

\[
\lambda=\frac{2\pi}{k_z}=2\Delta z.
\]

Its grid factor is \(\exp(i\pi k)=(-1)^k\), giving alternating values \((+1,-1,+1,-1,\ldots)\), the so-called saw-tooth or \(2\Delta z\) grid-scale mode. In a vertical-grid problem the appropriate notation is \(2\Delta z\).

The Nyquist mode is especially revealing because its grid-scale alternation directly exposes rapidly oscillating numerical error, and frequencies unresolved by the grid can alias into this alternating pattern. Many finite-difference schemes are most restrictive at or near this endpoint, so it is an important diagnostic mode. It is not automatically the most unstable mode for every scheme or coupled system, however; the maximum amplification must be determined from the scheme-specific amplification factors over the entire resolved interval. When coefficients are complex, conjugate symmetry cannot be invoked and the full primitive interval must be examined. No specific time-step threshold follows from the general trial alone; it requires the particular discrete update and its amplification relation.

### qwen4 · qa · Introduction to Geophysical Fluid Dynamics::c48::S3::qa

- 分数：0.5（partial）
- 评判：The answer correctly derives the real amplification factor and identifies the saw-tooth mode maximizing the sine-squared factor, but it stops before stating D≤1/2 and Δt≤Δz²/(2κ). It also omits the necessity/sufficiency discussion for boundary effects and the required exact and numerical damping rates.

**题目**

Consider the explicit forward-time, centered-space discretization of the one-dimensional diffusion equation $\partial u/\partial t=\kappa\,\partial^{2}u/\partial z^{2}$, with diffusivity $\kappa$, time step $\Delta t$, and grid spacing $\Delta z$. Let $D=\kappa\Delta t/\Delta z^{2}$, let $k_z$ denote a discrete wavenumber, and suppose the amplification factor $\varrho$ is real. By enforcing the stability criterion for all possible $k_z$, derive the resulting restriction on $D$, identify the extremal mode that determines it, and give the equivalent bound on $\Delta t$. Explain whether such an amplification-factor criterion is generally necessary and/or sufficient when boundary effects are omitted, and what holds specifically for this diffusion discretization. Finally, give the exact physical damping rate $\omega_i$ and the numerical damping rate $\tilde{\omega}_i$, including the latter both through $\varrho$ and explicitly in terms of $D$ and the sine factor, so that the two rates can be compared.

**模型回答**

## 1. Discretization and amplification factor

The FTCS (explicit Euler, centred second difference) scheme for $\partial_t u=\kappa\,\partial_z^2u$ on a uniform grid is

$$
\frac{u_j^{n+1}-u_j^{n}}{\Delta t}=\kappa\,\frac{u_{j+1}^{n}-2u_j^{n}+u_{j-1}^{n}}{\Delta z^{2}}
\;\Longrightarrow\;
u_j^{n+1}=u_j^{n}+D\big(u_{j+1}^{n}-2u_j^{n}+u_{j-1}^{n}\big),\qquad D\equiv\frac{\kappa\Delta t}{\Delta z^{2}} .
$$

Insert the von Neumann trial solution $u_j^n=\varrho^{\,n}e^{ik_zj\Delta z}$ (constant $\kappa$, uniform grid, no boundaries):

$$
\varrho=1-2D+D\left(e^{ik_z\Delta z}+e^{-ik_z\Delta z}\right)=1-2D(1-\cos k_z\Delta z)
=\boxed{1-4D\sin^{2}\!\Big(\frac{k_z\Delta z}{2}\Big)} .
$$

Because the grid supports only $-\pi/\Delta z\le k_z\le\pi/\Delta z$, $\varrho$ is **real** and bounded.

## 2. Stability condition and the extremal mode

Stability requires $|\varrho|\le1$ for **all** admissible $k_z$; since $\varrho\in\mathbb{R}$ this is $-1\le\varrho\le1$:

$$
-1\le 1-4D\sin^{2}\!\Big(\frac{k_z\Delta z}{2}\Big)\le 1
\;\Longleftrightarrow\;
4D\sin^{2}\!\Big(\frac{k_z\Delta z}{2}\Big)\le 2 .
$$

The upper inequality is automatic ($D\ge0$). The binding one is the lower bound, and it is most restrictive for the mode maximising $\sin^{2}(k_z\Delta z/2)$, i.e.

$$
\sin^{2}\!\Big(\frac{k_z\Delta z}{2}\Big)=1,\qquad k_z=\frac{\pi}{\Delta z}\quad(\text{saw-tooth, }2\Delta z\text{ wave}),
$$

**参考答案**

For the forward-time, centered-space discretization with \(D=\kappa\Delta t/\Delta z^{2}\ge 0\), the update is
\[
u_j^{\,n+1}=u_j^{\,n}+D\left(u_{j+1}^{\,n}-2u_j^{\,n}+u_{j-1}^{\,n}\right).
\]
Substituting a Fourier mode \(u_j^{\,n}=\varrho^{\,n}e^{ik_zj\Delta z}\) gives the real amplification factor
\[
\varrho(k_z)=1-4D\sin^{2}\!\left(\frac{k_z\Delta z}{2}\right).
\]
For real \(\varrho\), boundedness requires \(-1\le \varrho\le 1\) for every admitted wavenumber. Because \(D\ge 0\), the upper inequality is automatic. The lower inequality becomes
\[
4D\sin^{2}\!\left(\frac{k_z\Delta z}{2}\right)\le 2 .
\]
The maximum of the sine-squared factor is \(1\), attained by the Nyquist saw-tooth mode \(k_z=\pi/\Delta z\) modulo the grid Brillouin zone. Hence
\[
\boxed{\;D\le \frac12\;}
\]
or, equivalently,
\[
\boxed{\;\Delta t\le \frac{\Delta z^{2}}{2\kappa}\; } .
\]
The bound includes equality: at \(D=\tfrac12\) the saw-tooth mode has \(\varrho=-1\), so its magnitude remains one and it alternates sign without growing. Describing the condition as requiring a time step strictly “shorter than” \(\Delta z^{2}/(2\kappa)\) would therefore incorrectly exclude this neutral boundary case.

The Nyquist mode is the controlling extremal mode when it belongs to the discrete spectrum, as on an unbounded/periodic grid supporting that mode. More generally, \(\sin^{2}(k_z\Delta z/2)=1\) represents the Fourier-spectrum supremum. On a finite grid that does not admit the Nyquist mode, the largest available value can be slightly less than one, shifting the exact finite-grid threshold slightly above \(1/2\); \(D\le 1/2\) remains the uniform and asymptotic bound as the grid is refined.

With boundary effects omitted, the amplification-factor test is necessary and sufficient for an idealized constant-coefficient scalar problem on a uniform unbounded or periodic grid. For general boundary-value problems it is neither automatically necessary nor sufficient, because boundary discretizations can stabilize an otherwise unstable interior mode or destabilize an otherwise stable one. An unstable short-wave interior mode is nevertheless often not removed by boundaries, so the modal criterion is commonly a useful necessary-style diagnostic. For this diffusion discretization under standard diffusive boundary stencils, \(D\le 1/2\) is the conditional-stability bound and is sufficient; in the idealized or uniform-refinement von Neumann sense it is also necessary. A literal exact threshold for every finite bounded grid cannot be fixed without specifying the grid cardinality and boundary implementation, because finite boundary spectra can slightly alter necessity, but the standard uniform requirement remains \(D\le 1/2\).

For the exact diffusion equation, a Fourier mode \(\exp(ik_z z)\) satisfies
\[
\frac{d}{dt}\widehat u=-{\kappa k_z^{2}}\widehat u,
\]
so its exact negative real growth—or damping—rate is
\[
\boxed{\;\omega_i=-\kappa k_z^{2}\; } .
\]
The numerical solution advances its amplitude by the factor \(|\varrho|\) per time step. For \(\varrho\ne 0\), the numerical amplitude damping rate is therefore
\[
\boxed{\;
\tilde{\omega}_i=\frac{1}{\Delta t}\ln|\varrho|
=\frac{1}{\Delta t}
\ln\left|1-4D\sin^{2}\!\left(\frac{k_z\Delta z}{2}\right)\right|
\; } .
\]
This logarithmic expression is not defined at \(\varrho=0\): such a mode is eliminated in one update, and its logarithmic damping rate is undefined or tends to \(-\infty\), not to a finite real value. If \(\varrho<0\), the magnitude \(|\varrho|\) still characterizes amplitude decay, but the negative sign produces a spurious \(\pi\) phase change, or sign reversal, each time step that the real damping rate does not represent.

For small dimensionless wavenumber \(\theta=k_z\Delta z\),
\[
\tilde{\omega}_i=-\frac{D\theta^{2}}{\Delta t}+O\!\left(\frac{\theta^{4}}{\Delta t}\right)
=-\kappa k_z^{2}+O(\theta^{4}/\Delta t),
\]
so the numerical and exact damping rates agree to leading order only in the long-wave limit; they are not generally equal. Stability also does not imply accuracy: at \(D=\tfrac12\) and \(k_z=\pi/\Delta z\), \(\varrho=-1\) gives \(\tilde{\omega}_i=0\), whereas the exact rate is the strongly negative \(-\kappa(\pi/\Delta z)^{2}\). Finally, formal stability permits modes with negative amplification up to \(D=\tfrac12\), but nonnegative (non-oscillatory) amplification for all modes requires \(D\le\tfrac14\), with strict positivity for \(D<\tfrac14\) and \(\varrho=0\) at the Nyquist mode when \(D=\tfrac14\).

### qwen4 · qa · Introduction to Geophysical Fluid Dynamics::c48::S4::qa

- 分数：0.5（partial）
- 评判：The answer correctly derives the amplification factor, formal stability range, small-wavenumber expansion, and the D≈1/6 crossover. However, it truncates before the decisive high-wavenumber analysis: negative amplification for D>1/4, Nyquist-mode oscillation at D=1/2, why formal stability alone is insufficient, and the practical bound D≤1/4 (strictly D<1/4 for strictly positive amplification).

**题目**

Consider a one-dimensional diffusion discretization with grid spacing $\Delta z$ and dimensionless parameter $D$ formed from the physical diffusivity, time step, and $\Delta z$. For a Fourier mode of wavenumber $k_z$, let $\varrho(k_z)$ be its one-step amplification factor; for the explicit centered-difference scheme, $\varrho=1-4D\sin^2(k_z\Delta z/2)$. Define the ratio of numerical to physical damping by $$\tau(k_z)=-\frac{\ln|\varrho(k_z)|}{Dk_z^2\Delta z^2},$$ assuming formal stability $|\varrho|\le 1$. Derive the small-$k_z\Delta z$ behavior of $\tau$ and determine where numerical damping is insufficient or excessive. Then analyze the higher-wavenumber behavior, especially the shortest resolved wave $k_z\Delta z=\pi$ in the regime $-1<\varrho<0$, and explain why formal stability alone does not guarantee a physically realistic diffusion solution. State the resulting practical upper bound on $D$, together with the numerical-resolution and time-step conditions under which these conclusions apply.

**模型回答**

## 1. Set‑up

For the explicit (forward‑time, centred‑space) discretization of $\partial_t T=K\partial_z^2T$ on a uniform grid, the von Neumann factor for a mode $\propto e^{ik_zz}$, $z=j\Delta z$, is

$$\varrho(k_z)=1-4D\sin^2\!\Big(\frac{k_z\Delta z}{2}\Big),\qquad D\equiv\frac{K\Delta t}{\Delta z^{2}} .$$

The exact solution decays as $e^{-Kk_z^2t}$, i.e. with rate $\omega_i=Kk_z^2$; the scheme decays as $\varrho^{\,n}$, i.e. with rate $\tilde\omega_i=-\ln|\varrho|/\Delta t$. Hence

$$\tau=\frac{\tilde\omega_i}{\omega_i}=-\frac{\ln\big|1-4D\sin^2(k_z\Delta z/2)\big|}{Dk_z^2\Delta z^2}.$$

Formal stability ($|\varrho|\le1$ for all resolvable $k_z$, worst case $\sin^2=1$ at $k_z\Delta z=\pi$) gives $0\le D\le \tfrac12$.

## 2. Small‑$k_z\Delta z$ expansion (decisive derivation)

Put $\theta=k_z\Delta z/2$, $x=4D\sin^2\theta$. With $\sin^2\theta=\theta^2-\tfrac13\theta^4+O(\theta^6)$,

$$x=4D\theta^{2}-\tfrac{4D}{3}\theta^{4}+O(\theta^{6}),\qquad
-\ln(1-x)=x+\tfrac{x^{2}}{2}+O(x^{3})=4D\theta^{2}+\Big(8D^{2}-\tfrac{4D}{3}\Big)\theta^{4}+O(\theta^{6}).$$

Dividing by $4D\theta^{2}$:

$$\boxed{\;\tau=1+\Big(2D-\tfrac13\Big)\Big(\frac{k_z\Delta z}{2}\Big)^{2}+O\big(k_z^4\Delta z^4\big)\;}$$

(the $O(\theta^4)$ coefficient is $\tfrac{2}{45}-\tfrac{4D}{3}+\tfrac{16D^2}{3}$, which vanishes only near $D\approx0.14$; at $D=1/6$ the leading error cancels and $\tau-1\approx-0.03\,(k_z\Delta z/2)^4$).

**Consequences.** The correction is $O\big((k_z\Delta z)^2\big)$ and its sign is fixed by $2D-\tfrac13$:

* $D<\tfrac16$: $\tau<1$ — **under‑damping**, the scheme decays too slowly;
* $D>\tfrac16$: $\tau>1$ — **over‑damping**, decay too fast, with error growing as $k_z^2$ (largest for the least‑resolved waves);
* $D=\tfrac16$: leading‑order accurate damping.

## 3. High wavenumbers and the sign of $\varrho$

$\varrho<0$ whenever $4D\sin^2(k_z\Delta z/2)>1$, i.e. $k_z

**参考答案**

Let
\[
D=\frac{\kappa\Delta t}{\Delta z^2},
\]
where \(\kappa\) is the physical diffusivity and \(\Delta t\) is the time step, so \(D\ge 0\) for nonnegative diffusivity. For the one-dimensional explicit centered-difference scheme, a Fourier mode with wavenumber \(k_z\) has amplification factor
\[
\varrho(x)=1-4D\sin^2\!\left(\frac{x}{2}\right),
\qquad x=k_z\Delta z.
\]
Formal von Neumann stability requires \(|\varrho(x)|\le 1\) for every discrete wavenumber \(0\le x\le\pi\). Writing \(s=\sin^2(x/2)\in[0,1]\), this is
\[
-1\le 1-4Ds\le 1,
\]
which for \(D\ge0\) is equivalent to \(0\le D\le \tfrac12\), or \(\Delta t\le \Delta z^2/(2\kappa)\) for constant diffusivity on a uniform grid.

The damping ratio is
\[
\tau(x)=-\frac{\ln|\varrho(x)|}{D x^2},
\qquad D>0,\quad k_z\ne0,\quad \varrho(x)\ne0.
\]
For well-resolved modes, \(x\ll1\), \(\varrho\) is positive near unity. Expanding \(\sin^2(x/2)\) and then \(-\ln\varrho\) gives
\[
\tau(x)
=1+\left(2D-\frac13\right)\left(\frac{x}{2}\right)^2
+O(x^4),
\]
or, equivalently, \(\tau=1+\left(D/2-1/12\right)x^2+O(x^4)\). Thus, for sufficiently small nonzero \(x\),

- \(D<1/6\) gives \(\tau<1\): numerical damping is weaker than physical diffusion;
- \(D>1/6\) gives \(\tau>1\) for small modes within the formally stable range: numerical damping is excessive;
- \(D=1/6\) is only a leading-order crossover. The next term gives
\[
\tau=1+\left(2D-\frac13\right)\left(\frac{x}{2}\right)^2
+\left(\frac{2}{45}-\frac{4D}{3}+\frac{16D^2}{3}\right)
 \left(\frac{x}{2}\right)^4+O(x^6),
\]
whose coefficient of \((x/2)^4\) at \(D=1/6\) is \(-4/135\); hence \(\tau\) is slightly below one for asymptotically small nonzero \(x\).

The small-wavenumber classification does not apply unchanged to finite or Nyquist wavenumbers. The amplification factor is negative wherever
\[
\sin^2\!\left(\frac{x}{2}\right)>\frac{1}{4D},
\]
which can occur for high discrete wavenumbers when \(D>1/4\). At the shortest resolved wave, \(x=\pi\), \(\sin^2(x/2)=1\), so
\[
\varrho(\pi)=1-4D.
\]
Within formal stability, \(1/4<D<1/2\) gives \(-1<\varrho(\pi)<0\). A pure Nyquist Fourier mode then has the form
\[
u_j^n=\varrho(\pi)^n(-1)^j=(-1)^n|1-4D|^n(-1)^j.
\]
The spatial factor \((-1)^j\) is the expected saw-tooth pattern, while \((-1)^n\) reverses the modal sign every time step. Its envelope decays because \(|\varrho|<1\), but it oscillates about zero instead of decaying monotonically. At \(D=1/2\), \(\varrho(\pi)=-1\), so the mode alternates forever without decay. This behavior is formally bounded but unlike physical diffusion, for which a Fourier eigenmode retains its sign and decays with positive factor \(\exp(-\kappa k_z^2\Delta t)=\exp[-D(k_z\Delta z)^2]\); exact-in-time decay of the centered spatial operator likewise gives the positive factor \(\exp[-4D\sin^2(x/2)]\). The logarithmic definition of \(\tau\) uses \(|\varrho|\), so it measures the envelope decay when \(\varrho<0\) but does not record the temporal sign reversals.

Consequently, formal stability constrains only modal magnitude and does not guarantee a physically realistic diffusion solution. Avoiding negative amplification requires
\[
D\le \frac14,
\]
which is the practical upper bound, corresponding to \(\Delta t\le\Delta z^2/(4\kappa)\). It ensures \(1-4D\sin^2(x/2)\ge0\) for all discrete Fourier modes and therefore prevents temporal sign reversal. Equality requires qualification: at \(D=1/4\), \(\varrho(\pi)=0\), so the Nyquist mode is annihilated in one step, while \(\tau\) is undefined there because \(\ln 0\) is singular. Strictly positive amplification factors and finite \(\tau\) at every nonzero mode therefore require
\[
D<\frac14,
\qquad
\Delta t<\frac{\Delta z^2}{4\kappa}.
\]
Moreover, \(D\le1/4\) does not guarantee accurate damping at all wavenumbers: well-resolved modes can still have \(\tau<1\) or \(\tau>1\), and high-wavenumber modes can be very strongly damped near \(D=1/4\).

These conclusions require \(k_z\Delta z\ll1\) when applying the small-wavenumber expansion; the negative-amplification and flip-flop analysis concerns high discrete wavenumbers, especially \(k_z\Delta z=\pi\). The Fourier von Neumann results assume a linear, constant-coefficient, one-dimensional explicit scheme on a uniform grid with translationally invariant or periodic modes. Physical boundaries, variable diffusivity, and nonuniform grids require separate stability and accuracy analysis and are not covered by a single universal bound on \(D\).

### qwen4 · counterexample · Introduction to Geophysical Fluid Dynamics::c48::S5::ce

- 分数：0（wrong）
- 评判：作答连接／生成失败：LLM 调用失败 (Mohammed-nabulsi/Qwen4-35B-A3B-AWQ-W4A16): 空响应: {"id":"chatcmpl-a59f95c3fd9eae04","object":"chat.completion","created":1798354689,"model":"Mohammed-nabulsi/Qwen4-35B-A3B-AWQ-W4A16","choices":[{"inde…(12201 chars)

**题目**

Consider the explicit forward-time, centered-space discretization of one-dimensional diffusion with diffusivity $\kappa$ on a uniform grid of spacing $\Delta z$ and time step $\Delta t$. The initial field and exact solution contain only a smooth component of scale $h\gg\Delta z$, and the calculation is performed in finite precision. Because physical diffusion damps structures much shorter than $h$ while the initial data contain no grid-scale component, the practical restriction can therefore be set by the smooth diffusive time $h^{2}/\kappa$, allowing $2\Delta t>\Delta z^{2}/\kappa$ provided $2\Delta t\lesssim h^{2}/\kappa$. Explain the length- and diffusion-time-scale reasoning behind this choice. Then explain how amplification-factor analysis is adapted for spatially varying diffusivity or a nonuniform grid, where its conclusions become unreliable after preliminary linearization of a nonlinear equation, and how boundary conditions are handled; state what method is needed when variable coefficients, nonuniform grids, and boundaries must be treated accurately together.

**模型回答**

（空调用失败）

**参考答案**

For one-dimensional diffusion with constant diffusivity, the forward-time centered-space update on a uniform grid is
\[
u_j^{n+1}=u_j^n+\mu\left(u_{j+1}^n-2u_j^n+u_{j-1}^n\right)
=\mu u_{j+1}^n+(1-2\mu)u_j^n+\mu u_{j-1}^n,
\qquad
\mu=\frac{\kappa\Delta t}{\Delta z^2}.
\]
Substituting \(u_j^n=g^n e^{i\theta j}\), where \(\theta=k\Delta z\), gives
\[
g(\theta)=1-4\mu\sin^2(\theta/2).
\]
The largest resolved discrete wavenumber has \(|\theta|=\pi\), or \(k=\pm\pi/\Delta z\), and corresponds to adjacent grid values alternating in sign. Its full wavelength is \(2\Delta z\), while \(\Delta z\) is the characteristic shortest resolved grid scale or half-wavelength. At this Nyquist mode,
\[
g(\pi)=1-4\mu .
\]
Requiring \(|g|\le 1\) for all resolved modes gives \(\mu\le 1/2\), or
\[
2\Delta t\le \frac{\Delta z^2}{\kappa}.
\]
Here \(\Delta z^2/\kappa\) is the characteristic diffusion time across distance \(\Delta z\). The factor \(1/2\) is not obtained from dimensional time-scale reasoning alone; it follows from the discrete amplification bound. At equality the Nyquist mode is neutral rather than damped. For positive \(\mu<1/2\), the neighbor weights are nonnegative and the interior stencil also has the scalar discrete maximum-principle property; above \(1/2\), positivity can be lost along with stability.

The proposed replacement of the grid-scale limit by \(2\Delta t\lesssim h^2/\kappa\), permitting \(2\Delta t>\Delta z^2/\kappa\), is not valid for standard explicit finite-precision FTCS evolution. The scale \(h^2/\kappa\) describes the physical diffusion time of the smooth feature \(h\), which can be much longer than the grid-scale limit when \(h\gg\Delta z\). If \(2\Delta t>\Delta z^2/\kappa\), then \(\mu>1/2\) and \(g(\pi)<-1\): the grid-scale mode grows in magnitude while alternating sign at each step. Although the exact solution and initial field may be smooth, finite-precision round-off and numerical operations can excite a nonzero grid-scale component. Physical damping of short continuum structures does not cancel this amplification by the discrete FTCS operator. Consequently, comparison with \(h^2/\kappa\) does not ensure stability. A calculation with a deliberately small violation might remain below a prescribed error for a limited time under suitable error, duration, round-off, and growth-rate bounds, or if filtering, projection, or a different discretization is introduced; none of those finite-time guarantees follows from \(h^2/\kappa\) alone.

For spatially variable diffusivity or a nonuniform grid, direct Fourier analysis is not generally applicable because the discrete operator no longer has translation-invariant constant coefficients. A nonuniform grid can be viewed through a stretched coordinate transformation as introducing variable coefficients into the equation, together with metric or interpolation terms that depend on the discretization. A common approximate procedure is to freeze the coefficient at selected representative values, apply the amplification-factor criterion as though it were locally constant, and repeat over the coefficient and local-grid-spacing ranges. This can identify the restrictive combinations of diffusivity and spacing and generally provide useful local time-step estimates, but it is not an exact global Fourier proof for the variable-coefficient operator; no universal quantitative error bound or unique choice of frozen values follows from freezing alone.

For a nonlinear equation, preliminary linearization about a base state yields locally defined, generally space- and time-dependent coefficients or Jacobians. A frozen local linearized amplification analysis can be informative, but the base state may evolve, coefficients can have strong spatial variation, and finite-amplitude perturbations can interact across modes. Such an analysis therefore does not automatically give a reliable global nonlinear stability condition.

Amplification-factor analysis describes translation-invariant interior modes on an unbounded or periodic domain and does not incorporate boundary rows or boundary-localized and boundary-forced modes. When variable coefficients, a nonuniform grid, and boundary conditions must be represented accurately together, the appropriate framework is the matrix method: assemble the full discrete update over all grid points into a discrete evolution operator and analyze its stability and growth properties, with the boundary discretization included in that operator. For nonnormal evolution matrices, spectral radius or eigenvalues alone may not characterize transient growth, so the relevant matrix growth properties must be considered. The explicit construction depends on the chosen stencil and boundary implementation.

### qwen4 · counterexample · Introduction to Geophysical Fluid Dynamics::c48::S6::ce

- 分数：0（wrong）
- 评判：作答连接／生成失败：LLM 调用失败 (Mohammed-nabulsi/Qwen4-35B-A3B-AWQ-W4A16): 空响应: {"id":"chatcmpl-bcf5ecd1dfc4544b","object":"chat.completion","created":1798354741,"model":"Mohammed-nabulsi/Qwen4-35B-A3B-AWQ-W4A16","choices":[{"inde…(11264 chars)

**题目**

Consider an explicit forward-time, centered-space finite-difference scheme for the one-dimensional diffusion equation with diffusivity $\kappa$, spatial step $\Delta z$, time step $\Delta t$, and $D=\kappa\Delta t/(\Delta z)^2$; the scheme is stable and consistent and is compared with an exact solution. When testing convergence, $\Delta t$ and $\Delta z$ are reduced together while holding $D$ fixed at the exceptional value $D=1/3$, where the leading spatial truncation correction cancels and the method attains fourth-order accuracy along the joint-refinement path. Derive the leading modified-equation correction to identify the temporal and spatial orders, explain why instead reducing only $\Delta t$ at fixed $\Delta z$ makes the measured error first fall and then rebound as $D$ decreases from the stability limit $0.5$ toward zero, and relate the joint-refinement result to the leading long-wave damping-rate error.

**模型回答**

（空调用失败）

**参考答案**

For the explicit forward-time, centered-space scheme,
\[
c_k^{n+1}=c_k^n+D\left(c_{k+1}^n-2c_k^n+c_{k-1}^n\right),
\qquad
D=\frac{\kappa\Delta t}{(\Delta z)^2},
\]
with constant \(\kappa>0\), stability requires \(0<D\le \tfrac12\). For a well-posed problem with appropriate boundary stability, consistency together with stability supports convergence as both \(\Delta t\) and \(\Delta z\) tend to zero. Reducing \(\Delta t\) alone at fixed \(\Delta z\) cannot yield convergence to the exact partial-differential-equation solution; it can at most approach the semi-discrete spatial approximation.

Taylor expansion of the scheme gives
\[
c_t+\frac{\Delta t}{2}c_{tt}+\cdots
=\kappa\left(c_{zz}+\frac{(\Delta z)^2}{12}c_{zzzz}+\cdots\right).
\]
Using \(c_{tt}\simeq\kappa^2c_{zzzz}\) at leading order yields the modified equation
\[
\frac{\partial \tilde c}{\partial t}
=\kappa\frac{\partial^2\tilde c}{\partial z^2}
+\frac{\kappa(\Delta z)^2(1-6D)}{12}
 \frac{\partial^4\tilde c}{\partial z^4}
+O\!\left((\Delta t)^2,(\Delta z)^4,\Delta t(\Delta z)^2\right).
\]
Thus the scheme is formally first order in time and second order in space.

The claimed exceptional value \(D=1/3\) is incorrect. The coefficient \(1-6D\) vanishes at
\[
D=\frac16,
\]
not at \(D=1/3\). At \(D=1/3\), the coefficient is \(1-6(1/3)=-1\), so the leading fourth-derivative correction remains nonzero and the joint-refinement error is still of order \((\Delta z)^2\).

When only \(\Delta t\) is reduced at fixed \(\Delta z\), the spatial and temporal truncation contributions act together in the coefficient proportional to \(1-6D\). Its magnitude falls from \(|1-6(0.5)|=2\) at the stability limit to zero at \(D=1/6\), and then increases toward \(1\) as \(D\to0\). For a sufficiently smooth solution and a regime in which this leading term controls the error, this accounts for the observed error decrease down to about \(D=1/6\) followed by a rebound for smaller \(D\). The error does not grow without bound as \(D\to0\); it approaches the finite truncation error of the centered-space semi-discrete approximation. Higher-order terms, the solution spectrum, boundaries, and the chosen error norm can shift the finite-resolution minimum.

Under joint refinement with \(D\) held fixed, \(\Delta t=D(\Delta z)^2/\kappa=O((\Delta z)^2)\), so the leading error is normally \(O((\Delta z)^2)\). At \(D=1/6\), where \(1-6D=0\), this term disappears and the remainder becomes
\[
O\!\left((\Delta t)^2,(\Delta z)^4,\Delta t(\Delta z)^2\right)=O((\Delta z)^4).
\]
Hence fourth-order asymptotic accuracy is obtained only along the fixed-\(D\) refinement path with \(D=1/6\); it is not a general fourth-order property of the scheme or a consequence of \(D=1/3\).

The same cancellation appears in the leading long-wave damping error. With dimensionless wavenumber \(\theta=k\Delta z\), the amplification factor is
\[
G(\theta)=1-4D\sin^2(\theta/2),
\]
and for \(\theta\ll1\),
\[
\ln G=-D\theta^2+D\left(\frac{1}{12}-\frac{D}{2}\right)\theta^4+O(\theta^6).
\]
The leading long-wave damping-rate error is therefore
\[
-\frac{\kappa k^4(\Delta z)^2(1-6D)}{12},
\]
which vanishes at \(D=1/6\), equivalently \(2D=1/3\). This is a leading long-wave asymptotic result; it does not by itself prove a global minimum over all resolved wavenumbers or establish fourth-order behavior under arbitrary refinement paths.

### qwen4 · qa · Introduction to Geophysical Fluid Dynamics::c48::S6::qa

- 分数：0.5（partial）
- 评判：The answer correctly derives the FTCS stability limit, the modified-equation coefficient proportional to $1-6D$, and the fixed-$\Delta z$ fall-and-rebound behavior around $D=1/6$. However, it is truncated before completing simultaneous refinement and misses the decisive points that fixed-$D$ refinement is generally $O(\Delta z^2)$, that conditional $O(\Delta z^4)$ accuracy occurs at $D=1/6$, and that the small-wavenumber damping-rate error proportional to $D(1-6D)\theta^4/12$ vanishes there.

**题目**

Consider an explicit finite-difference scheme for the one-dimensional diffusion equation with diffusivity $\kappa$, spatial step $\Delta z$, time step $\Delta t$, and $D=\kappa\Delta t/(\Delta z)^2$, assumed stable and consistent and compared with an exact solution. Explain how its convergence should be tested, why decreasing only $\Delta t$ at fixed $\Delta z$ makes the measured error first fall and then rebound—including the range as $D$ moves from the stability limit $0.5$ through $1/6$ toward smaller values—and what happens when $\Delta t$ and $\Delta z$ are refined together while $D$ is held fixed. In that explanation, obtain the relevant leading terms of the modified equation to identify the temporal and spatial orders, and determine when and why a higher-order error can be achieved and how this choice relates to the damping-rate error.

**模型回答**

## 1. The scheme, its stability, and what "convergence" must mean

The explicit (FTCS) discretisation of $\partial_t c=\kappa\partial_z^2c$ is

$$\frac{\tilde c_k^{n+1}-\tilde c_k^{n}}{\Delta t}=\frac{\kappa}{\Delta z^{2}}\big(\tilde c_{k+1}^{n}-2\tilde c_k^{n}+\tilde c_{k-1}^{n}\big),\qquad D\equiv\frac{\kappa\Delta t}{\Delta z^{2}} .$$

Von Neumann analysis with $\tilde c^n_k=G^n e^{ikz_k}$ gives $G=1-4D\sin^2(k\Delta z/2)$, so $|G|\le1$ requires $D\le\tfrac12$ (the $2\Delta z$ sawtooth is the worst mode). The scheme is also consistent. Hence, by **Lax–Richtmyer**, convergence is guaranteed *provided the refinement is done so that stability is preserved*, i.e. **$\Delta t$ and $\Delta z$ must be reduced together with $D$ held fixed** ($\Delta t=D\Delta z^2/\kappa$). Testing convergence against the exact solution (5.19) means measuring an error norm versus $\Delta z$ at fixed $D$ and reading the log–log slope.

## 2. Modified equation (the decisive derivation)

Taylor‑expanding $\tilde c^{n+1}_k,\tilde c^n_{k\pm1}$ about $\tilde c^n_k$:

$$c_t+\tfrac{\Delta t}{2}c_{tt}+\dots=\kappa\Big[c_{zz}+\tfrac{\Delta z^{2}}{12}c_{zzzz}+\dots\Big]
\;\Rightarrow\;
c_t=\kappa c_{zz}-\tfrac{\Delta t}{2}c_{tt}+\tfrac{\kappa\Delta z^{2}}{12}c_{zzzz}+\dots$$

Eliminating $c_{tt}$ with the leading‑order relation $c_{tt}=\kappa^{2}c_{zzzz}$ and using $\kappa\Delta t/2=D\Delta z^{2}/2$:

$$\boxed{\;\frac{\partial\tilde c}{\partial t}=\kappa\frac{\partial^{2}\tilde c}{\partial z^{2}}
+\frac{\kappa\Delta z^{2}(1-6D)}{12}\frac{\partial^{4}\tilde c}{\partial z^{4}}
+\mathcal O(\Delta t^{2},\Delta z^{4},\Delta t\Delta z^{2})\;}$$

So the scheme is **first order in time (the $\mathcal O(\Delta t)$ term enters through $D$) and second order in space**, the two $\partial_z^4$ contributions ($-\tfrac{\Delta t}{2}c_{tt}$ and $+\tfrac{\kappa\Delta z^2}{12}c_{zzzz}$) combining into the single coefficient $(1-6D)$.

## 3. Why reducing only $\Delta t$ at fixed $\Delta z$ makes the error fall and then rebound

At fixed $\Delta z$, $D\propto\Delta t$, and the measured error is the **sum** of spatial and temporal truncation errors, not the temporal error alone. Its dominant part is

$$E\simeq\frac{\kappa\Delta z^{2}|1-6D|}{12}\,|c_{zzzz}| .$$

* $D:0.5\to 1/6$: $|1-6D|$ falls from $2$ to $0$ → the error **decreases** (the temporal term $\propto\Delta t$ and the spatial term $\propto\Delta z^2$ partially cancel).
* $D<1/6$: $|1-6D|$ grows again toward $1$ as $\Delta t\to0$ → the error **rebounds** to the pure second‑difference value $\kappa\Delta z^{2}c_{zzzz}/12$.

Hence the minimum at $D=1/6$ (Fig. 5‑10) is a cancellation minimum, not a convergence statement.

## 4. Simultaneous refinement at fixed $D$

With $D$ fixed, $\Delta t=D\Delta z^{2}/\kappa$, so $\Delta t^{2},\Delta t\Delta z^{

**参考答案**

For the forward-time, centered-space diffusion discretization
\[
c_k^{n+1}=c_k^n+D\left(c_{k+1}^n-2c_k^n+c_{k-1}^n\right),
\qquad
D=\frac{\kappa\Delta t}{(\Delta z)^2},
\]
Fourier analysis gives the amplification factor
\[
g(\theta)=1-2D(1-\cos\theta)
       =1-4D\sin^2(\theta/2),
\qquad \theta=q\Delta z .
\]
The von Neumann condition \(|g(\theta)|\le 1\), for constant positive diffusivity on a uniform grid, requires \(0\le D\le 1/2\); \(D=1/2\) is the limiting stable value. Consistency and stability for a suitable refinement family invoke the Lax–Richtmyer result and imply convergence as both \(\Delta t\) and \(\Delta z\) approach zero, provided that initial conditions and boundary treatments are also consistent and stable. They do not imply that reducing \(\Delta t\) alone at fixed \(\Delta z\) must reduce the total error monotonically.

A convergence test against an exact solution should therefore refine both increments, normally by holding \(D\) fixed and reducing \(\Delta z\), with
\[
\Delta t=\frac{D(\Delta z)^2}{\kappa}.
\]
For a common physical time and a specified error norm, halving \(\Delta z\) also divides \(\Delta t\) by four. Away from the exceptional value discussed below, the error should asymptotically decrease as \(O(\Delta z^2)\). Changing only \(\Delta t\) at fixed \(\Delta z\) leaves a finite spatial-discretization error and therefore cannot provide such a clean convergence test.

Taylor expansion of the interior scheme gives a local truncation residual of separate orders \(O(\Delta t)+O(\Delta z^2)\), so the method is formally first order in time and second order in space. To obtain the modified equation, expand the numerical equation to leading order:
\[
\frac{\partial \tilde c}{\partial t}
+\frac{\Delta t}{2}\frac{\partial^2\tilde c}{\partial t^2}
=\kappa\frac{\partial^2\tilde c}{\partial z^2}
+\frac{\kappa(\Delta z)^2}{12}
 \frac{\partial^4\tilde c}{\partial z^4}
+\cdots .
\]
Using the leading diffusion relation to replace the time derivative of second order by
\(\partial_{tt}\tilde c\approx\kappa^2\partial_{zzzz}\tilde c\), and noting that
\(\kappa^2\Delta t=D\kappa(\Delta z)^2\), yields
\[
\boxed{
\frac{\partial \tilde c}{\partial t}
=\kappa\frac{\partial^2\tilde c}{\partial z^2}
+\frac{\kappa(\Delta z)^2(1-6D)}{12}
 \frac{\partial^4\tilde c}{\partial z^4}
+O\!\left((\Delta t)^2,(\Delta z)^4,
                 \Delta t(\Delta z)^2\right).
}
\]
Thus the apparent leading spatial error is controlled by the factor \(1-6D\), in which the second-order spatial truncation and the first-order temporal truncation combine.

With \(\Delta z\) fixed and \(\Delta t\) reduced, \(D\) decreases proportionally to \(\Delta t\). In this one-parameter experiment, the coefficient \(1-6D\) goes from \(-2\) at \(D=1/2\), through zero at \(D=1/6\), and toward \(+1\) as \(D\to0\). The declining temporal truncation can therefore cancel part of the spatial error near \(D=1/6\), producing the fall of the measured error as \(D\) moves from \(0.5\) to \(1/6\). For \(D<1/6\), the combined residual has the opposite sign and the error rebounds toward the nonzero semidiscrete spatial-error limit reached as \(\Delta t\to0\). The precise curve, its norm, and its exact minimum depend on the particular exact solution, mode content, domain, and higher-order terms; they are not universal consequences of the sign of \(1-6D\) alone. Nevertheless, in the exact-solution comparison, the smallest error at fixed \(\Delta z\) occurs at the time step corresponding to \(D=1/6\).

Under simultaneous refinement with \(D\) fixed, \(\Delta t=O(\Delta z^2)\), so the temporal and leading spatial truncations are of the same order. If \(D\ne1/6\), the fourth-derivative coefficient is a nonzero multiple of \((\Delta z)^2\), and the global error is \(O(\Delta z^2)\). If \(D=1/6\), then \(1-6D=0\), the entire leading fourth-derivative term cancels, and the remaining terms in the modified equation are
\[
O\!\left((\Delta t)^2,(\Delta z)^4,
          \Delta t(\Delta z)^2\right)
=O(\Delta z^4).
\]
Hence fourth-order accuracy is achieved conditionally along the simultaneous refinement path with fixed \(D=1/6\) and \(\Delta t=(\Delta z)^2/(6\kappa)\). It is not an unconditional fourth-order property for independently chosen \(\Delta t\) and \(\Delta z\), nor a fourth-order spatial order at fixed \(\Delta z\).

The same special value follows from the damping behavior of Fourier modes. For small \(\theta\),
\[
\ln g(\theta)
=-D\theta^2+\frac{D(1-6D)}{12}\theta^4+O(\theta^6),
\]
whereas exact diffusion over one step gives
\(\ln g_{\mathrm{exact}}=-D\theta^2\). The leading small-wavenumber damping-rate error is therefore proportional to \(D(1-6D)\theta^4/12\) and vanishes at \(D=1/6\), consistent with the minimum damping-rate error condition \(2D=1/3\). This establishes cancellation of the leading long-wave damping error; global optimality over all resolved finite wavenumbers is not implied by that asymptotic term alone.


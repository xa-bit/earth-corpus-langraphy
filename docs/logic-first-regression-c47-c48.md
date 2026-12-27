# 逻辑链问题族产物

同一核心逻辑链派生四种题型；正常题、反例题、判断题和选择题均独立生成回答与思考。

## 5. Diffusive Processes — Sections 5.2 Turbulent diffusion–5.3 One-dimensional numerical scheme · From unresolved eddy exchanges to an anisotropic scalar diffusion equation

- 分块：Introduction to Geophysical Fluid Dynamics::c47
- 链条：The inability to solve turbulence exactly motivates a parameterization. Opposite eddy exchanges between adjacent cells yield q = −uΔc; for large-scale variations this becomes q = −D dc/dx with D = uΔx. The negative sign means down-gradient homogenization. Since unresolved eddies are bounded by the model grid and D scales with their length and velocity, the largest unresolved eddies dominate and D acquires the stated scale dependence. Grid anisotropy then requires horizontal A and vertical κ, giving direction-dependent flux components. Substituting those fluxes into a control-volume conservation argument yields the three-dimensional budget and finally ∂c/∂t = ∂x(A∂c/∂x) + ∂y(A∂c/∂y) + ∂z(κ∂c/∂z).
- 结论：A directionally anisotropic eddy-diffusion equation for scalar concentration, with horizontal diffusivity A and vertical diffusivity κ, grounded in downgradient turbulent flux closure.
- 条件：The adjacent-cell argument assumes no net mean flow between the cells.；The derivative flux law assumes c varies over scales much larger than the unresolved eddy scale.；D is a turbulent parameterization, not an exact turbulence solution.；Horizontal and vertical length scales differ because the numerical mesh is anisotropic.

### 1. 问题

Consider a scalar concentration \(c(x,y,z,t)\) whose unresolved turbulent motion is modeled by exchange between adjacent computational cells. Starting from two adjacent cells with concentrations \(c_1\) and \(c_2\), no net mean transport between them, and an unresolved eddy moving fluid at speed \(\tilde{u}\) in opposite directions, explain how the net flux and its large-scale downgradient closure follow. State the sign and physical meaning of the closure, explain why the diffusivity is controlled by the velocity and size of the largest unresolved eddies and therefore depends on the grid scale, and show why an anisotropic grid requires distinct horizontal and vertical eddy diffusivities \(A\) and \(\kappa\). Finally, use a control-volume conservation argument to derive the flux-divergence equation and the resulting PDE for \(c(x,y,z,t)\).

### 2. 思考

<think>
The unresolved turbulent flux is an averaged, parameterized transport of the grid-resolved concentration, not an exact solution for turbulent fluctuations; the two-cell picture illustrates the closure rather than a single instantaneous eddy. Take \(x\) increasing from cell 1 to cell 2, separated by \(\Delta x\), and let \(\tilde u>0\) be the exchange-speed magnitude. With no net mean flow, opposite exchange components move at \(\tilde u\) and \(-\tilde u\). Their left-to-right and right-to-left scalar flux densities are therefore \(c_1\tilde u\) and \(c_2\tilde u\), so the net flux in \(+x\) is
\[
q_x=c_1\tilde u-c_2\tilde u
=-\tilde u(c_2-c_1)
=-(\tilde u\Delta x)\frac{c_2-c_1}{\Delta x}.
\]
Here \(q_x\) has units of scalar amount per area per time. If \(c_2>c_1\), then \(q_x<0\), meaning transport toward \(-x\), from high to low concentration; the direction reverses if \(c_1>c_2\).

When the resolved concentration varies on scales much larger than \(\Delta x\), \((c_2-c_1)/\Delta x\approx \partial c/\partial x\). This gives the local downgradient closure
\[
q_x=-D\frac{\partial c}{\partial x},\qquad
D=\tilde u\,\Delta x\ge 0,\qquad [D]=\mathrm{L^2\,T^{-1}}.
\]
The negative sign makes the parameterized flux oppose the concentration gradient, smoothing and homogenizing the resolved field. A zero mean gradient therefore gives zero parameterized net flux even though turbulent motions and individual exchanges continue. Such a first-order gradient closure does not represent countergradient or strongly nonlocal transport.

An eddy diffusivity scales as an eddy velocity times a mixing length. For approximately homogeneous, isotropic inertial-range turbulence with nearly uniform dissipation rate \(\varepsilon\),
\[
u(\ell)\sim(\varepsilon\ell)^{1/3},
\qquad
D_\ell\sim u(\ell)\ell\sim C\varepsilon^{1/3}\ell^{4/3},
\]
where \(C\) is dimensionless. Thus this single-scale estimate increases with eddy size for \(\varepsilon>0\), so the largest unresolved eddies near the effective grid cutoff dominate. The cutoff is generally proportional, not necessarily equal, to grid spacing; the estimate is conditional on inertial-range behavior and can be modified by rotation, stratification, boundaries, intermittency, or a cutoff outside that range. The dimensionless \(C\) must not be confused with the dimensional horizontal diffusivity \(A\).

On an anisotropic mesh, such as \(\Delta x\approx\Delta y\gg\Delta z\), horizontal and vertical unresolved cutoff scales differ, so the parameterization needs distinct diffusivities \(A\) for the horizontal directions and \(\kappa\) for the vertical direction, both with dimensions \(\mathrm{L^2\,T^{-1}}\). Under the same inertial-range assumptions, their ratio would scale approximately as the ratio of effective cutoff lengths to the \(4/3\) power. Comparable horizontal spacings permit one horizontal \(A\) with a suitable hybrid horizontal length; if \(\Delta x\) and \(\Delta y\) differ substantially, one scalar \(A\) is only an isotropic-horizontal approximation, and the precise hybrid length is not fixed by the general scaling argument. The three-dimensional downgradient fluxes are
\[
q_x=-A\frac{\partial c}{\partial x},\qquad
q_y=-A\frac{\partial c}{\partial y},\qquad
q_z=-\kappa\frac{\partial c}{\partial z},
\]
with \(A,\kappa\ge0\) required for physical diffusion; negative values would create anti-diffusion.

For a fixed rectangular control volume, net scalar import is the sum of incoming flux through each lower face minus outgoing flux through the opposite face:
\[
\begin{aligned}
\text{Net import}={}&[q_x(x)-q_x(x+dx)]\,dy\,dz\\
&+[q_y(y)-q_y(y+dy)]\,dx\,dz\\
&+[q_z(z)-q_z(z+dz)]\,dx\,dy .
\end{aligned}
\]
This import increases the contained amount \(c\,dx\,dy\,dz\). Dividing by the fixed volume and taking the infinitesimal limit yields
\[
\frac{\partial c}{\partial t}
=-\frac{\partial q_x}{\partial x}
-\frac{\partial q_y}{\partial y}
-\frac{\partial q_z}{\partial z}
=-\nabla\!\cdot\mathbf q.
\]
Substituting the downgradient flux laws reverses the signs and gives
\[
\frac{\partial c}{\partial t}
=
\frac{\partial}{\partial x}\!\left(A\frac{\partial c}{\partial x}\right)
+\frac{\partial}{\partial y}\!\left(A\frac{\partial c}{\partial y}\right)
+\frac{\partial}{\partial z}\!\left(\kappa\frac{\partial c}{\partial z}\right).
\]
The coefficients must remain inside the outer derivatives when they vary spatially. This is the pure turbulent-diffusive component of the scalar balance; advection, sources, sinks, or reactions would add other terms, and the local conservation argument does not supply initial or boundary conditions.
</think>

### 3. 回答

The unresolved turbulent scalar flux is treated as an effective, parameterized transport of the mean or grid-resolved concentration field rather than as an exact turbulence solution. The adjacent-cell exchange picture illustrates the averaging closure; it is not a literal single instantaneous eddy.

Take the \(+x\)-direction from cell 1 on the left to cell 2 on the right, separated by \(\Delta x\). Let \(c_1\) and \(c_2\) be their concentrations and let \(\tilde u>0\) be the exchange-speed magnitude. With no net mean flow, opposite flanks move at \(\tilde u\) and \(-\tilde u\). The left-to-right and right-to-left flux densities are therefore \(c_1\tilde u\) and \(c_2\tilde u\), respectively, so the net flux density in the \(+x\)-direction is

\[
q_x=c_1\tilde u-c_2\tilde u
   =-\tilde u\,(c_2-c_1)
   =-(\tilde u\,\Delta x)\frac{c_2-c_1}{\Delta x}.
\]

Here flux density has units of scalar mass per unit area per unit time. If \(c_2>c_1\), then \(q_x<0\): the net transport is toward \(-x\), from the higher to the lower concentration. If \(c_1>c_2\), its direction reverses.

When the concentration varies over a length scale much larger than \(\Delta x\),

\[
\frac{c_2-c_1}{\Delta x}\approx \frac{\partial c}{\partial x},
\]

so the local first-order downgradient closure is

\[
q_x=-D\frac{\partial c}{\partial x},
\qquad D=\tilde u\,\Delta x\ge 0,
\qquad [D]=\mathrm{L^2\,T^{-1}}.
\]

The negative sign means that the parameterized flux points opposite the concentration gradient, from high to low concentration. It smooths and homogenizes the resolved concentration field: it raises concentration on the low-concentration side and lowers it on the high-concentration side. When \(\partial c/\partial x=0\), the net parameterized flux is zero even though turbulent fluid motions and individual exchanges continue. Because the closure retains only the gradient term, it does not represent countergradient or strongly nonlocal turbulent transport.

The diffusivity is controlled by the product of an eddy velocity and an eddy length. A numerical mesh resolves fluctuations only down to an effective cutoff proportional to its grid spacing, so smaller unresolved eddies have smaller velocities and mixing lengths. In an inertial subrange of approximately homogeneous, isotropic turbulence with nearly uniform dissipation rate \(\varepsilon\),

\[
u(\ell)\sim(\varepsilon\ell)^{1/3},
\qquad
D_\ell\sim u(\ell)\ell\sim C\varepsilon^{1/3}\ell^{4/3},
\]

where \(\ell\) is the eddy scale and \(C\) is a dimensionless coefficient. For \(\varepsilon>0\), this single-scale estimate grows with \(\ell\); hence the largest unresolved eddies near the grid cutoff dominate the estimate. The cutoff is generally proportional to, rather than necessarily equal to, the grid spacing, and the scaling is conditional on an inertial range; rotation, stratification, boundaries, intermittency, and non-inertial-range cutoffs can alter it. The dimensionless prefactor \(C\) must be distinguished from the dimensional horizontal diffusivity \(A\).

On an anisotropic mesh, typically \(\Delta x\approx\Delta y\gg\Delta z\), the effective unresolved horizontal and vertical cutoff lengths differ. A common scale-dependent closure therefore requires separate coefficients: a horizontal eddy diffusivity \(A\) and a vertical eddy diffusivity \(\kappa\), both with dimensions \(\mathrm{L^2\,T^{-1}}\). Under identical inertial-range scaling assumptions, their ratio would grow approximately as the ratio of effective cutoff lengths to the \(4/3\) power. Comparable horizontal spacings permit one horizontal \(A\) for both \(x\) and \(y\), using a suitable hybrid horizontal filter length when \(\Delta x\) and \(\Delta y\) differ. The exact hybrid length or Smagorinsky formulation is not fixed by the general scaling argument; if horizontal spacings differ substantially, one scalar horizontal \(A\) is only an isotropic-horizontal approximation. The three-dimensional downgradient flux components are

\[
q_x=-A\frac{\partial c}{\partial x},\qquad
q_y=-A\frac{\partial c}{\partial y},\qquad
q_z=-\kappa\frac{\partial c}{\partial z},
\]

with physical down-gradient diffusion requiring \(A\ge 0\) and \(\kappa\ge 0\); negative values would produce anti-diffusion.

For a fixed control volume of sides \(dx,dy,dz\), the net rate of scalar import is the sum of the incoming flux through each lower face minus the outgoing flux through the opposite face:

\[
\begin{aligned}
\text{Net import}
={}&\bigl[q_x(x,y,z)-q_x(x+dx,y,z)\bigr]\,dy\,dz\\
&+\bigl[q_y(x,y,z)-q_y(x,y+dy,z)\bigr]\,dx\,dz\\
&+\bigl[q_z(x,y,z)-q_z(x,y,z+dz)\bigr]\,dx\,dy .
\end{aligned}
\]

This import increases the contained scalar amount \(c\,dx\,dy\,dz\). Dividing by the fixed volume and taking the infinitesimal limit gives

\[
\frac{\partial c}{\partial t}
=-\frac{\partial q_x}{\partial x}
 -\frac{\partial q_y}{\partial y}
 -\frac{\partial q_z}{\partial z}
=-\nabla\!\cdot\mathbf q.
\]

Substituting the downgradient flux laws reverses the signs and yields the anisotropic three-dimensional eddy-diffusion equation

\[
\boxed{
\frac{\partial c}{\partial t}
=
\frac{\partial}{\partial x}
 \left(A\frac{\partial c}{\partial x}\right)
+
\frac{\partial}{\partial y}
 \left(A\frac{\partial c}{\partial y}\right)
+
\frac{\partial}{\partial z}
 \left(\kappa\frac{\partial c}{\partial z}\right).
}
\]

The diffusivities must remain inside the outer derivatives when they vary spatially. If \(A\) and \(\kappa\) are constant, the equation reduces to

\[
\frac{\partial c}{\partial t}
=A\left(c_{xx}+c_{yy}\right)+\kappa c_{zz}.
\]

Positive diffusivities give a smoothing diffusion operator that tends to reduce concentration gradients and preserve nonnegative concentrations under appropriate boundary and regularity conditions. This is the pure turbulent-diffusive part of the scalar budget: mean advection, sources, sinks, or reactions would add further terms. Solving a particular three-dimensional problem additionally requires initial and boundary conditions, which are not implied by this local conservation derivation.

### 4. 问题反例

Consider two adjacent cells centered at \(x\) and \(x+\Delta x\), with scalar concentrations \(c_1<c_2\), no net mean flow, and an unresolved eddy of speed \(\tilde{u}\) exchanging fluid equally in opposite directions. Let \(q>0\) denote net flux in the \(+x\) direction, and for variations on scales much larger than \(\Delta x\), suppose the large-scale closure is \(q=D\,\partial c/\partial x\) with \(D=\tilde{u}\,\Delta x>0\). Applying conservation to the cells, what evolution equation for \(c\) follows, and would this closure amplify or smooth a localized concentration maximum?

### 5. 反例的思考

<think>
With \(q\) defined positive in the \(+x\) direction and no sources, sinks, or mean advection, scalar conservation requires
\[
\frac{\partial c}{\partial t}=-\frac{\partial q}{\partial x}.
\]
Substituting the imposed closure \(q=+D\,\partial c/\partial x\), with \(D>0\), gives
\[
\frac{\partial c}{\partial t}
=-\frac{\partial}{\partial x}\!\left(D\frac{\partial c}{\partial x}\right)
=-D\frac{\partial^{2}c}{\partial x^{2}}
\]
where \(D\) is locally constant. This is the backward heat equation, corresponding to up-gradient, anti-diffusive transport. At a smooth localized maximum, \(\partial c/\partial x=0\) and \(\partial^{2}c/\partial x^{2}<0\), so \(\partial c/\partial t>0\): the maximum grows rather than being smoothed. Consistently, for equal adjacent cells with \(c_1<c_2\), the positive closure gives \(q\approx D(c_2-c_1)/\Delta x>0\), so conservation transfers scalar from the lower- to the higher-concentration cell and increases the contrast. Total scalar can still be conserved with insulated boundaries; it is redistributed rather than created.

This positive-sign closure is not the flux generated by the stipulated symmetric exchange of an unresolved eddy under no mean flow. Equal exchange in opposite directions with \(c_2>c_1\) yields
\[
q=\tilde u(c_1-c_2)<0,
\]
and therefore the down-gradient closure \(q=-D\,\partial c/\partial x\), with \(D=\tilde u\,\Delta x>0\). Conservation then gives
\[
\frac{\partial c}{\partial t}
=+\frac{\partial}{\partial x}\!\left(D\frac{\partial c}{\partial x}\right)
=D\frac{\partial^{2}c}{\partial x^{2}}
\]
for constant \(D\), which makes \(\partial c/\partial t<0\) at a localized maximum and thus smooths it. Moreover, a Fourier mode \(e^{ikx+\sigma t}\) under the imposed positive-sign equation has \(\sigma=+Dk^{2}\), so all nonzero wavenumbers grow and arbitrarily short wavelengths grow fastest, making the forward continuum problem ill-posed. Thus the imposed closure mathematically amplifies a maximum, but it conflicts with symmetric eddy exchange, which produces ordinary down-gradient diffusion and smoothing.
</think>

### 6. 反例的回答

For flux \(q\) defined positive in the \(+x\) direction and no source, sink, or mean advection, scalar conservation gives
\[
\frac{\partial c}{\partial t}+\frac{\partial q}{\partial x}=0,
\qquad\text{or}\qquad
\frac{\partial c}{\partial t}=-\frac{\partial q}{\partial x}.
\]
Imposing the closure \(q=+D\,\partial c/\partial x\) with \(D>0\) therefore gives
\[
\frac{\partial c}{\partial t}
=-\frac{\partial}{\partial x}\!\left(D\frac{\partial c}{\partial x}\right),
\]
which reduces to
\[
\frac{\partial c}{\partial t}=-D\frac{\partial^{2}c}{\partial x^{2}}
\]
where \(D\) is locally constant. This is the backward heat equation, an anti-diffusive, up-gradient closure. At a smooth localized maximum, \(\partial c/\partial x=0\) and \(\partial^{2}c/\partial x^{2}<0\), so \(\partial c/\partial t>0\): the peak grows rather than being smoothed. Consistently, for two equal-thickness cells with \(c_1<c_2\), the positive closure gives
\[
q\approx D\frac{c_2-c_1}{\Delta x}>0,\qquad
\frac{dc_1}{dt}=-\frac{q}{\Delta x},\qquad
\frac{dc_2}{dt}=+\frac{q}{\Delta x},
\]
so scalar moves from the lower-concentration cell into the higher-concentration cell and the contrast increases. Total scalar can still be conserved with insulated boundaries; it is redistributed toward larger contrasts. In a continuum Fourier mode \(e^{ikx+\sigma t}\), \(\sigma=+Dk^{2}\), so all nonzero wavenumbers grow and arbitrarily short wavelengths grow fastest, making the forward continuum problem ill-posed.

This positive-sign closure conflicts with symmetric exchange by an unresolved eddy at speed \(\tilde u\) under no net mean flow. Equal exchange in opposite directions produces
\[
q=\tilde u(c_1-c_2)=-\tilde u\,\Delta c<0
\quad(c_2>c_1),
\]
and hence the down-gradient closure
\[
q=-D\frac{\partial c}{\partial x},\qquad D=\tilde u\,\Delta x>0.
\]
With conservation this gives
\[
\frac{\partial c}{\partial t}
=+\frac{\partial}{\partial x}\!\left(D\frac{\partial c}{\partial x}\right),
\]
or \(\partial c/\partial t=D\,\partial^{2}c/\partial x^{2}\) for constant \(D\). At a localized maximum this produces \(\partial c/\partial t<0\) and therefore smooths the maximum. Thus the mathematically imposed positive-sign closure amplifies a localized maximum, but it is up-gradient anti-diffusion and is not the transport generated by symmetric unresolved-eddy exchange; that exchange produces the negative-sign diffusion closure and smooths concentration extrema.

### 7. 判断题

Determine whether the following statement is true or false, and justify your judgment: Because unresolved turbulent eddies continue to exchange fluid when the scalar concentration is spatially uniform, the parameterized eddy-diffusion flux remains nonzero at \(\partial c/\partial x=0\).

**判断回答：** False. Under the specified local, downgradient eddy-diffusion parameterization, the net unresolved scalar flux is

\[
q=-D\frac{\partial c}{\partial x},
\]

with eddy diffusivity \(D=\mathring{u}\Delta x\) (dimensions \(L^{2}T^{-1}\)), valid when the scalar concentration varies over scales much larger than the eddy scale. At \(\partial c/\partial x=0\), this gives \(q=0\), even when \(D\) and the turbulent exchange velocity remain nonzero.

The discrete exchange picture leads to the same result. For adjacent cells with concentrations \(c_1\) and \(c_2\) and no net mean flow,

\[
q=c_1\mathring{u}-c_2\mathring{u}
  =-\mathring{u}(c_2-c_1)
  =-\mathring{u}\Delta c.
\]

When concentrations are equal, \(\Delta c=0\) and the two opposing scalar transfers cancel exactly. Turbulence continues—and gross bidirectional fluid and scalar exchange may remain nonzero—but their net contribution to the parameterized flux vanishes. A spatially uniform resolved concentration has zero gradient in every direction, so this local eddy-diffusion closure predicts zero net diffusive flux and no diffusive divergence.

This conclusion applies to the specified local downgradient closure. More general turbulent transport formulations can include nonlocal or counter-gradient contributions associated with remote sources or flow history; a zero local mean gradient does not preclude such contributions in every possible closure. They are not part of the parameterized eddy-diffusion flux evaluated here.

**内部预期：** 错误。At zero gradient the equal and opposite exchanges transport equal amounts of scalar in opposite directions, so they cancel in the net flux. Turbulence continues, but the net parameterized diffusive flux vanishes and the concentration remains unchanged.

<details><summary>判断题思考</summary>

<think>
The statement is false under the specified local downgradient eddy-diffusion parameterization. For scalar variations over scales much larger than the eddy scale, the net unresolved scalar flux is
\[
q=-D\frac{\partial c}{\partial x},
\qquad D=\mathring{u}\Delta x,
\]
where \(D\) has dimensions \(L^{2}T^{-1}\). At \(\partial c/\partial x=0\), this gives \(q=0\) even when the eddy diffusivity or turbulent exchange velocity remains nonzero.

The adjacent-cell exchange picture gives the same cancellation. With no net mean flow,
\[
q=c_1\mathring{u}-c_2\mathring{u}
=-\mathring{u}(c_2-c_1)
=-\mathring{u}\Delta c.
\]
Equal concentrations imply \(\Delta c=0\), so opposing gross scalar transfers cancel. Turbulence and bidirectional fluid and scalar exchange can therefore continue while their net parameterized contribution vanishes. A spatially uniform resolved concentration has zero gradient in every direction, giving zero diffusive flux and no diffusive divergence under this closure.

This conclusion is specific to the specified local downgradient closure. More general turbulent-transport formulations can contain nonlocal or counter-gradient contributions associated with remote sources or flow history, but those are not part of the parameterized eddy-diffusion flux evaluated here.
</think>

</details>

### 8. 选择题

For a scalar concentration \(c(x,y,z,t)\) on a grid with \(\Delta x\simeq\Delta y\gg\Delta z\), let flux components be positive along the positive coordinate axes. Which statement correctly combines the adjacent-cell eddy-exchange closure, the unresolved-scale argument, and the control-volume budget?

A. \(q_x=-A\partial_x c,\ q_y=-A\partial_y c,\ q_z=-\kappa\partial_z c\), with the largest unresolved eddies dominating the diffusivity, and \(\partial_t c=\partial_x(A\partial_x c)+\partial_y(A\partial_y c)+\partial_z(\kappa\partial_z c)\).
B. \(q_x=+A\partial_x c,\ q_y=+A\partial_y c,\ q_z=+\kappa\partial_z c\), so concentration gradients produce up-gradient transport and sharpen rather than homogenize anomalies.
C. \(q_x=-D\partial_x c,\ q_y=-D\partial_y c,\ q_z=-D\partial_z c\) with one scalar \(D\), because the grid aspect ratio does not affect the parameterized diffusivity.
D. The smallest unresolved eddies dominate because shorter scales are more numerous, so the diffusivity should be set from the smallest rather than the grid-scale eddies.

**选择题回答：** **A is correct.** With fluxes positive along the positive coordinate axes and no net mean flow between adjacent cells, exchange between concentrations \(c_1\) and \(c_2\) gives
\[
q_x=c_1\check u-c_2\check u=-\check u(c_2-c_1).
\]
For concentration varying slowly relative to the exchange length \(\Delta x\), this becomes \(q_x=-D\,\partial c/\partial x\), with \(D=\check u\,\Delta x\) of dimensions \(\mathrm{L^2\,T^{-1}}\). Thus transport is down-gradient and tends to homogenize the scalar.

Under the assumed unresolved-scale scaling, diffusivity increases with eddy length, approximately as \(D\propto \varepsilon^{1/3}d^{4/3}\); consequently, the largest unresolved eddies near the grid cutoff dominate the parameterized diffusivity. The greater number of smaller eddies does not reverse this mixing-length result within this closure. The coefficient multiplying \(\varepsilon^{1/3}\Delta x^{4/3}\) must be dimensionless and is distinct from the dimensional horizontal diffusivity denoted by the same letter elsewhere.

Because \(\Delta x\approx\Delta y\gg\Delta z\), horizontal and vertical diffusivities must be distinct. The flux components are therefore
\[
q_x=-A\,\partial_x c,\qquad
q_y=-A\,\partial_y c,\qquad
q_z=-\kappa\,\partial_z c,
\]
with horizontal diffusivity \(A\) and vertical diffusivity \(\kappa\). Conservation in a control volume gives
\[
\frac{\partial c}{\partial t}
=-\partial_x q_x-\partial_y q_y-\partial_z q_z,
\]
and substitution yields
\[
\frac{\partial c}{\partial t}
=\partial_x\!\left(A\,\partial_x c\right)
+\partial_y\!\left(A\,\partial_y c\right)
+\partial_z\!\left(\kappa\,\partial_z c\right).
\]
The diffusivities remain inside the derivatives unless spatially constant. This is a heuristic down-gradient parameterization of unresolved turbulence, not an exact turbulence solution; physical dissipation requires \(A\ge 0\) and \(\kappa\ge 0\), and the displayed budget omits mean advection, sources, and sinks. Statements B, C, and D respectively reverse the flux sign, improperly collapse the anisotropic diffusivities, and incorrectly assign dominance to the smallest unresolved eddies.

**内部答案：** A。Opposite exchanges at unequal concentrations produce downgradient flux, while the largest unresolved eddies dominate the product of eddy velocity and length. Since the horizontal and vertical mesh spacings differ, the diffusivity must be split into horizontal \(A\) and vertical \(\kappa\), and the control-volume budget gives the stated divergence-form equation. Options B, C, and D respectively reverse the flux direction, ignore grid anisotropy, and reverse the scale-dominance argument.

<details><summary>选择题思考</summary>

<think>
With flux taken as positive along the positive coordinate axes and no net mean flow between adjacent cells, exchange of concentrations \(c_1\) and \(c_2\) gives
\[
q_x=c_1\check u-c_2\check u=-\check u(c_2-c_1).
\]
For slowly varying concentration over the exchange length \(\Delta x\), this becomes \(q_x\approx-D\partial_x c\), with \(D=\check u\Delta x\) and dimensions \(\mathrm{L^2\,T^{-1}}\). The flux is therefore down-gradient and homogenizing, so the positive, up-gradient closure in B is incorrect. Conservation in a control volume gives
\[
\partial_t c=-\partial_x q_x-\partial_y q_y-\partial_z q_z,
\]
so substituting a down-gradient flux produces the two sign reversals needed for the negative divergence to become a positive divergence of the diffusive flux.

Under the assumed unresolved-scale scaling, \(D\propto \varepsilon^{1/3}d^{4/3}\), so diffusivity increases with eddy length. Consequently, within this mixing-length closure, the largest unresolved eddies near the grid cutoff dominate; the greater abundance of smaller eddies does not overturn this. The coefficient multiplying \(\varepsilon^{1/3}\Delta x^{4/3}\) must be dimensionless and is distinct from the dimensional horizontal diffusivity denoted by \(A\).

Because \(\Delta x\approx\Delta y\gg\Delta z\), horizontal and vertical diffusivities cannot be equated. The components are therefore
\[
q_x=-A\partial_x c,\qquad q_y=-A\partial_y c,\qquad q_z=-\kappa\partial_z c,
\]
and control-volume conservation gives
\[
\partial_t c=\partial_x(A\partial_x c)+\partial_y(A\partial_y c)+\partial_z(\kappa\partial_z c),
\]
with \(A\) and \(\kappa\) remaining inside the derivatives unless spatially constant. This is a down-gradient parameterization of unresolved turbulence rather than an exact turbulence solution; dissipative behavior requires \(A\ge0\) and \(\kappa\ge0\), and this diffusion-only budget omits mean advection, sources, and sinks. Only A combines the correct sign, largest-unresolved-eddy dominance under the assumed closure, anisotropic diffusivities, and correctly signed budget.
</think>

</details>

## 5. Diffusive Processes — Section 5.4 Numerical stability analysis · Von Neumann derivation of the explicit-diffusion stability limit

- 分块：Introduction to Geophysical Fluid Dynamics::c48
- 链条：The von Neumann method reduces stability to the behavior of elementary Fourier modes (N1). Grid sampling defines the discrete trial and the resolved wavenumber range, whose extreme is the sawtooth mode kz = π/Δz (N2–N3). Rewriting the trial with an amplification factor turns boundedness into |ρ| ≤ 1 because diffusion has no physical exponential growth (N4–N5). Substitution into the diffusion update gives ρ = 1 − 4D sin²(kzΔz/2), a real quantity (N6). Requiring −1 ≤ ρ ≤ 1 for all admissible kz is most restrictive when sin² = 1, yielding D = κΔt/Δz² ≤ 1/2 and Δt ≤ Δz²/(2κ) (N7). Boundary effects generally limit what a boundary-free mode analysis can prove, although the source states that this particular diffusion condition remains necessary and sufficient (N8). Variable coefficients, nonuniform grids, nonlinearity, and boundaries further define when the modal method should be supplemented or replaced by a matrix method (N13).
- 结论：The explicit diffusion scheme is conditionally stable with D ≤ 1/2, controlled by the grid-scale sawtooth mode; equality is permitted and makes that mode's amplification factor equal to −1.
- 条件：The analyzed scheme is the one-dimensional diffusion discretization referenced as equation (5.27), with amplification factor derived as 1 + D(e^{+ikzΔz} − 2 + e^{−ikzΔz}).；The standard mode analysis assumes constant coefficients and an interior/periodic mode representation without boundary-condition effects.；There is no physical exponential growth in diffusion, so the criterion is |ρ| ≤ 1 rather than |ρ| ≤ 1 + O(Δt).；The derived criterion applies directly to this diffusion scheme; for other schemes boundary effects generally make a boundary-free criterion only necessary or heuristic.

### 1. 问题

Consider the explicit one-dimensional diffusion update $c_j^{n+1}=c_j^n+D(c_{j+1}^n-2c_j^n+c_{j-1}^n)$, with $D=\frac{\kappa\Delta t}{\Delta z^2}>0$. Using the von Neumann trial $c_j^n=A\rho^n e^{i k_z j\Delta z}$ for every resolved real wavenumber $0\le k_z\le \pi/\Delta z$, derive the amplification factor and the sharp condition for bounded evolution of all modes. Identify the controlling wavenumber and the amplification factor at marginal stability, and explain how the conclusion must be qualified in the presence of boundaries, variable diffusivity, nonuniform grids, or nonlinearity.

### 2. 思考

<think>
Substituting \(c_j^n=A\rho^n e^{ik_zj\Delta z}\) into the explicit update and canceling the common factor gives
\[
\rho(k_z)=1+D\left(e^{ik_z\Delta z}-2+e^{-ik_z\Delta z}\right)
=1-2D\left[1-\cos(k_z\Delta z)\right]
=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right).
\]
Thus the modal factor is real and even in \(k_z\), so bounded von Neumann evolution requires \(|\rho(k_z)|\le 1\) for all resolved modes, which can be checked over \(0\le k_z\le\pi/\Delta z\). Since \(D>0\) and \(\sin^2\ge0\), the inequality \(\rho\le1\) holds automatically; the binding requirement is \(\rho\ge-1\), or
\[
4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right)\le2.
\]
The left side is largest when \(\sin^2=1\), at \(k_z=\pi/\Delta z\), the grid-scale saw-tooth mode. Enforcing the bound there gives the sharp all-mode condition
\[
0<D\le\frac12,
\qquad\text{equivalently}\qquad
0<\Delta t\le\frac{\Delta z^2}{2\kappa}.
\]
Equality is admissible because this controlling mode then has
\[
\rho=1-4\left(\frac12\right)=-1,
\]
so its magnitude remains one and it reverses sign each step. For \(D>1/2\), \(\rho<-1\) and that mode grows without bound. This marginal \(\rho=-1\) belongs to the saw-tooth mode; the constant mode \(k_z=0\) always has \(\rho=1\).

Boundedness does not mean smooth decay or accuracy: for \(1/4<D\le1/2\), short modes decay while alternating sign, whereas \(0<D\le1/4\) makes all modal factors nonnegative. For \(0<D\le1/2\), the update also has nonnegative weights and preserves nonnegativity of nonnegative data, but accuracy and monotonicity of arbitrary solutions are separate issues.

The sharp plane-wave criterion applies directly to constant coefficients on a uniform grid with periodic or unbounded-mode representation. In a bounded domain, the admissible modes and boundary discretization modify the evolution operator, so the boundary-free bound is not automatically sufficient for arbitrary boundary implementations. For a finite-dimensional map \(c^{n+1}=Mc^n\), boundedness depends on the growth of \(M^n\), requiring a matrix, spectral, or equivalent energy analysis that includes the boundary treatment and marginal non-normal or Jordan behavior.

Likewise, variable diffusivity or a nonuniform grid removes any single globally valid \(D\). Ratios such as \(\kappa_i\Delta t/\Delta z_i^2\) obtained by freezing local coefficients and spacings can estimate the restrictive scale, but do not by themselves prove stability of the full discrete operator; coefficient variation, grid transformation, discretization, and boundaries must be included in the analysis. For nonlinear diffusion, linearization about a state gives only local, state-dependent growth information and cannot establish global nonlinear boundedness or a uniformly sufficient time step away from that state or over long times.
</think>

### 3. 回答

For the constant-coefficient, uniform-grid update
\[
c_j^{n+1}=c_j^n+D\left(c_{j+1}^n-2c_j^n+c_{j-1}^n\right),
\qquad D=\frac{\kappa\Delta t}{\Delta z^2}>0,
\]
substitute
\[
c_j^n=A\rho^n e^{ik_z j\Delta z}.
\]
After canceling the common factor \(A\rho^n e^{ik_z j\Delta z}\),
\[
\rho(k_z)=1+D\left(e^{ik_z\Delta z}-2+e^{-ik_z\Delta z}\right)
=1-2D\left[1-\cos(k_z\Delta z)\right]
=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right).
\]
The amplification factor is therefore real for this diffusion update. Since diffusion has no physical exponential growth, bounded von Neumann evolution requires
\[
|\rho(k_z)|\le 1
\]
for every resolved real wavenumber. It is sufficient to check \(0\le k_z\le \pi/\Delta z\) because \(\rho\) is even in \(k_z\). Because \(D>0\) and \(\sin^2\ge0\), the upper inequality \(\rho\le1\) is automatic; the binding requirement is
\[
\rho\ge-1
\quad\Longleftrightarrow\quad
4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right)\le2.
\]
The left-hand side attains its maximum at \(\sin^2=1\), namely at
\[
k_z=\frac{\pi}{\Delta z},
\]
the grid-scale saw-tooth mode. Requiring the inequality for this mode gives the sharp all-mode condition
\[
0<D\le\frac12,
\qquad\text{or equivalently}\qquad
0<\Delta t\le\frac{\Delta z^2}{2\kappa}.
\]
Equality is included: at \(D=\tfrac12\), the controlling mode has
\[
\rho=1-4\left(\frac12\right) = -1.
\]
Its magnitude remains unity, so it is neutrally bounded but reverses sign every time step. For \(D>\tfrac12\), this mode has \(\rho<-1\) and its amplitude grows without bound. The constant mode \(k_z=0\) always has \(\rho=1\), so the marginal value \(\rho=-1\) refers to the critical saw-tooth mode, not to the invariant constant component. A strictly shorter time step than \(\Delta z^2/(2\kappa)\) is therefore not required by boundedness; equality is admissible.

Boundedness is not equivalent to smooth temporal decay or accuracy. For \(\tfrac14<D\le\tfrac12\), short modes alternate sign while decaying; \(0<D\le\tfrac14\) keeps all modal amplification factors nonnegative. Also, \(0<D\le\tfrac12\) makes the three-point update a nonnegative weighted combination of old values and preserves nonnegativity of nonnegative data, although accuracy and monotonicity of arbitrary solutions require separate assessment.

The sharp plane-wave result applies directly to constant coefficients on a uniform grid with periodic or unbounded-mode representation. For the constant-coefficient diffusion scheme under this modal formulation, the condition is both necessary and sufficient. In a bounded domain, however, the admissible modes and boundary discretization alter the evolution operator, so boundary conditions can stabilize or destabilize modes and the boundary-free criterion is not automatically sufficient for arbitrary boundary implementations. For a finite-dimensional discretization \(c^{n+1}=Mc^n\), boundedness depends on the growth of \(M^n\); a matrix, spectral, or equivalent energy analysis incorporating the boundary treatment is required, with care for marginal non-normal or Jordan behavior.

With spatially variable diffusivity or a nonuniform grid, there is no single global diffusion number. Freezing local coefficients and spacings, using ratios such as \(\kappa_i\Delta t/\Delta z_i^2\), provides estimates commonly controlled by the largest local diffusivity and smallest spacing, but it does not by itself prove stability of the full discrete operator. The coefficient variation, grid transformation, discretization, and boundary treatment must be incorporated into a matrix or equivalent analysis. For nonlinear diffusion, linearizing about a state provides only local, state-dependent growth information; it does not establish global nonlinear boundedness or a uniformly sufficient time step away from that state or over long times.

### 4. 问题反例

Consider the explicit one-dimensional diffusion update $c_j^{n+1}=c_j^n+D(c_{j+1}^n-2c_j^n+c_{j-1}^n)$ on a finite domain with prescribed boundary data, where $D=\kappa\Delta t/\Delta z^2$ and $\kappa$ is constant and positive. Take $D=0.45$. Interior von Neumann analysis gives $|\rho|\le 1$ below $D=1/2$, but because boundaries can destabilize modes near a domain edge, the boundary-free criterion is only necessary for this diffusion discretization and is not sufficient even with constant diffusivity; hence an additional boundary-specific bound must accompany $D<1/2$. Does $D=0.45$ guarantee bounded evolution, and if not, what boundary-specific bound must be imposed?

### 5. 反例的思考

<think>
Interior Fourier analysis gives the amplification factor
\[
\rho=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right),
\]
so modal boundedness requires \(|\rho|\le 1\). The limiting sawtooth mode gives \(D\le \tfrac12\), with equality permitted because then \(\rho=-1\), a bounded alternating oscillation rather than growth. At \(D=0.45\), \(\rho\) ranges from \(1\) to \(1-4(0.45)=-0.8\), so every interior mode satisfies \(|\rho|\le1\).

The finite-domain Dirichlet problem can be checked directly. The update has stencil coefficients \((1-2D,D,D)\). At \(D=0.45\) these are \(0.1,0.45,0.45\), all nonnegative and summing to one. With prescribed bounded boundary data, each new interior value is therefore a convex combination of neighboring interior or boundary values. The discrete maximum principle keeps interior values bounded by the initial and boundary data, so no additional boundary-specific stability bound is needed for this standard constant-diffusivity Dirichlet discretization. Thus the interior criterion is also sufficient here, not merely necessary.

This guarantee assumes bounded prescribed data; unbounded boundary forcing can produce total growth that is not numerical instability. A non-Dirichlet or nonstandard boundary update changes the boundary matrix and would require separate analysis, with no single additional threshold determined by the interior stencil. Finally, while \(D\le\tfrac12\) is sufficient on finite Dirichlet grids, it need not be sharply necessary on a very coarse grid if the exact sawtooth mode is absent.
</think>

### 6. 反例的回答

For the explicit diffusion update
\[
c_j^{n+1}=c_j^n+D\bigl(c_{j+1}^n-2c_j^n+c_{j-1}^n\bigr),\qquad D=\frac{\kappa\Delta t}{\Delta z^2},
\]
interior Fourier analysis gives
\[
\rho=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right).
\]
Boundedness requires \(|\rho|\le 1\) for all resolved modes, which yields \(D\le \tfrac12\). The bound is inclusive: at \(D=\tfrac12\) the sawtooth mode has \(\rho=-1\), corresponding to a bounded, alternating oscillation. For \(D=0.45<0.5\), \(\rho\) ranges from \(1\) to \(1-4(0.45)=-0.8\), so \(|\rho|\le 1\).

With standard prescribed Dirichlet boundary values and bounded initial and boundary data, no additional boundary-specific stability bound is required for this constant-coefficient scheme. The update can be written
\[
c_j^{n+1}=(1-2D)c_j^n+Dc_{j+1}^n+Dc_{j-1}^n.
\]
At \(D=0.45\), the coefficients \(0.1,\,0.45,\,0.45\) are all nonnegative and sum to one. The update is therefore a convex combination of neighboring values, including the prescribed boundary values; the discrete maximum principle implies that interior values remain bounded in magnitude by the maximum magnitude of the initial and boundary data. The finite-domain Dirichlet spectrum is likewise bounded by one for \(D\le \tfrac12\).

Thus \(D=0.45\) guarantees bounded evolution provided the prescribed boundary data remain bounded, and \(D\le \tfrac12\) is the relevant sufficient stability condition. The interior condition is not merely necessary and does not require supplementing by a tighter boundary bound for this standard constant-diffusivity Dirichlet discretization. If unbounded boundary forcing is imposed, the total solution can grow because of that forcing even though the scheme is numerically stable. If a different boundary condition or boundary-node update is intended, its matrix must be analyzed separately; no unique additional boundary-specific threshold follows from the interior update alone. Also, \(D\le \tfrac12\) is not necessarily sharply restrictive as a necessity condition on a very coarse finite Dirichlet grid, because the exact sawtooth mode may be absent, but this does not affect the sufficiency or the conclusion for \(D=0.45\).

### 7. 判断题

Determine whether the following statement is true or false, and justify your judgment: For the explicit one-dimensional diffusion update, the von Neumann condition is $D<1/2$ rather than $D\le 1/2$, because at $D=1/2$ the sawtooth mode has amplification-factor magnitude greater than one.

**判断回答：** For the explicit one-dimensional diffusion update
\[
u_j^{n+1}=u_j^n+D\left(u_{j+1}^n-2u_j^n+u_{j-1}^n\right),
\qquad
D=\frac{\kappa\Delta t}{\Delta z^2},
\]
a Fourier mode \(u_j^n\propto \rho^n e^{ik_z j\Delta z}\) has the real amplification factor
\[
\rho=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right).
\]
Because diffusion has no physical exponential growth, the von Neumann criterion is \(|\rho|\le 1\), including the limiting case \(|\rho|=1\).

The grid-resolved mode with the largest \(\sin^2\) is the shortest resolved, or sawtooth, mode \(k_z=\pi/\Delta z\), for which \(\sin^2(k_z\Delta z/2)=1\). Hence
\[
\rho_{\text{saw}}=1-4D.
\]
At
\[
D=\frac12,\qquad \rho_{\text{saw}}=1-2=-1,\qquad |\rho_{\text{saw}}|=1.
\]
Thus the sawtooth mode is neutrally bounded at \(D=1/2\): its amplitude neither grows nor decays, although it alternates sign every time step. It becomes unbounded only for \(D>1/2\), where \(\rho_{\text{saw}}<-1\) and \(|\rho_{\text{saw}}|>1\).

Consequently, the von Neumann condition is the non-strict inequality
\[
D\le \frac12,
\qquad\text{equivalently}\qquad
\Delta t\le \frac{\Delta z^2}{2\kappa}.
\]
Equality lies on the stability boundary and yields an undamped, oscillatory sawtooth mode rather than instability. A smaller time step may be chosen for numerical accuracy, damping, or robustness against roundoff and additional processes, but that practical preference does not make \(D<1/2\) the mathematical von Neumann threshold. The conclusion applies to this constant-coefficient explicit diffusion update; boundary-value, variable-coefficient, or nonlinear extensions may require additional stability analysis.

**内部预期：** 错误。For the sawtooth mode $k_z=\pi/\Delta z$, the amplification factor is $\rho=1-4D$. At $D=1/2$, this equals $-1$, whose magnitude is exactly one, so the boundedness condition $|\rho|\le 1$ is satisfied. Equality is therefore permitted, and instability occurs only for $D>1/2$, where $|1-4D|>1$.

<details><summary>判断题思考</summary>

<think>
For the explicit one-dimensional diffusion update
\[
u_j^{n+1}=u_j^n+D\left(u_{j+1}^n-2u_j^n+u_{j-1}^n\right),
\qquad D=\frac{\kappa\Delta t}{\Delta z^2},
\]
a Fourier trial mode gives the real amplification factor
\[
\rho=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right).
\]
Von Neumann boundedness requires \(|\rho|\le 1\), with equality allowed because \(|\rho|=1\) corresponds to neither growth nor decay.

The most restrictive resolved mode is the shortest resolved sawtooth mode, \(k_z=\pi/\Delta z\), for which \(\sin^2(k_z\Delta z/2)=1\). Hence \(\rho_{\text{saw}}=1-4D\). Requiring \(|\rho_{\text{saw}}|\le 1\) yields the non-strict condition
\[
D\le \frac12,\qquad \Delta t\le \frac{\Delta z^2}{2\kappa}.
\]
At \(D=1/2\), \(\rho_{\text{saw}}=1-4(1/2)=-1\), so \(|\rho_{\text{saw}}|=1\); the mode alternates sign each step but does not grow. It becomes unbounded only for \(D>1/2\), where \(\rho_{\text{saw}}<-1\).

Thus the statement is false: equality lies on the stability boundary rather than causing instability, and the sawtooth mode does not have amplification-factor magnitude greater than one at \(D=1/2\). Choosing a smaller time step for accuracy, damping, or robustness against roundoff or additional processes may be practical but does not change this mathematical von Neumann threshold. The conclusion applies to this constant-coefficient explicit diffusion update; boundary-value, variable-coefficient, or nonlinear extensions may require additional analysis.
</think>

</details>

### 8. 选择题

For the explicit one-dimensional diffusion update $c_j^{n+1}=c_j^n+D(c_{j+1}^n-2c_j^n+c_{j-1}^n)$ with $D>0$, a von Neumann analysis considers all resolved modes $0\le k_z\le \pi/\Delta z$. Which option gives the sharp stability boundary, the controlling wavenumber, and the marginal amplification factor?

A. $D\le 1/2$; controlled by $k_z=\pi/\Delta z$; at $D=1/2$, $\rho=-1$.
B. $D\le 1/4$; controlled by $k_z=\pi/\Delta z$; at $D=1/4$, $\rho=0$.
C. $D\le 1/2$; controlled by $k_z=0$; at $D=1/2$, $\rho=1$.
D. $D<1/2$; controlled by $k_z=\pi/\Delta z$; the marginal limit has $\rho\to -1$, so equality is excluded.

**选择题回答：** **A.** For the Fourier mode \(c_j^n=A\rho^n e^{ik_zj\Delta z}\), the explicit diffusion update gives the real amplification factor

\[
\rho(k_z)=1+D\left(e^{ik_z\Delta z}-2+e^{-ik_z\Delta z}\right)
=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right),
\qquad D=\frac{\kappa\Delta t}{\Delta z^2}>0.
\]

Boundedness requires \(|\rho|\le 1\) for every resolved mode \(0\le k_z\le \pi/\Delta z\). Because \(D>0\), \(\rho\le1\) is automatic; the binding condition is \(\rho\ge-1\), or

\[
D\sin^2\!\left(\frac{k_z\Delta z}{2}\right)\le \frac{1}{2}.
\]

The maximum \(\sin^2=1\) occurs at the Nyquist/saw-tooth mode \(k_z=\pi/\Delta z\), so the sharp condition is

\[
D\le \frac{1}{2},
\qquad\text{equivalently}\qquad
\Delta t\le \frac{\Delta z^2}{2\kappa}
\]

for constant diffusivity and grid spacing. At the marginal value \(D=1/2\), this mode has

\[
\rho=1-4\left(\frac12\right)(1)=-1.
\]

It is therefore bounded and neutrally marginal, alternating in sign each step rather than growing, so equality is allowed. The \(k_z=0\) mode always has \(\rho=1\) and does not control the bound. The stricter condition \(D\le1/4\) is not the von Neumann stability limit; it avoids sign-alternating grid-scale oscillations but is a smoothness/realism guideline. The modal result applies to the constant-coefficient linear update on an unbounded or periodic representation; boundary, variable-coefficient, nonuniform-grid, or nonlinear problems require separate verification.

**内部答案：** A。Substitution gives $\rho=1-4D\sin^2(k_z\Delta z/2)$. The lower bound $\rho\ge -1$ is most restrictive where $\sin^2=1$, namely the sawtooth mode $k_z=\pi/\Delta z$, yielding $D\le 1/2$. At equality its amplification factor is $1-4(1/2)=-1$, which is neutrally bounded in magnitude; thus equality is allowed. $D\le 1/4$ merely makes this mode's amplification zero, and $k_z=0$ is the least dangerous mode.

<details><summary>选择题思考</summary>

<think>
Substituting a Fourier trial mode \(c_j^n=A\rho^n e^{ik_zj\Delta z}\) into the explicit update gives the real amplification factor
\[
\rho(k_z)=1+D\left(e^{ik_z\Delta z}-2+e^{-ik_z\Delta z}\right)
=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right).
\]
Von Neumann boundedness requires \(|\rho|\le1\) for every resolved mode \(0\le k_z\le\pi/\Delta z\). Since \(D>0\), \(\rho\le1\) is automatic, so the binding condition is \(\rho\ge-1\), or
\[
D\sin^2\!\left(\frac{k_z\Delta z}{2}\right)\le\frac{1}{2}
\]
for all resolved modes. The maximum \(\sin^2\) on this interval is \(1\), attained at the Nyquist mode \(k_z=\pi/\Delta z\), yielding the sharp condition \(D\le1/2\).

At equality \(D=1/2\), that mode has \(\rho=-1\), so it alternates sign each step while remaining bounded with \(|\rho|=1\); equality is therefore allowed. The \(k_z=0\) mode always has \(\rho=1\) and does not control the boundary, while \(D\le1/4\) is a stricter smoothness guideline rather than the von Neumann stability limit. This result applies to the constant-coefficient linear update on an unbounded or periodic representation; other settings require separate verification.
</think>

</details>

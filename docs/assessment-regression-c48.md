# Chunk 48 四类题与思考、回答回归结果

- Run ID：`narrative-c48-v1`
- 模型：`deepseek-flash`（真实模型）
- 运行状态：`completed`，exitCode=0，耗时 314s
- 输出根目录：`/Users/xsc/d/try/book`（run 专属文件，未覆盖其他 run）
- Local Stage Preview：默认打开 Output Root `/Users/xsc/d/try/book` → Book `Introduction to Geophysical Fluid Dynamics` → Run `narrative-c48-v1` → Chunk #48 即可在原版左右对照 iframe 中查看。

## 5. Diffusive Processes — Section 5.4 Numerical stability analysis

- **主旋律**：通过稳定性分析确定扩散离散格式的适用条件和稳定限制。
- **起分段数量**：6
- **题目数量**：4（QA、判断题、单选题、多选题）
- **原版预览 HTML**：`/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy/previews/chunks/Introduction_to_Geophysical_Fluid_Dynamics_c48.html`

### 1. 正常问题（QA）

- 归属起分段：`S2`，题号：`Introduction to Geophysical Fluid Dynamics::c48::assess1::qa`
- 状态：问题 `accepted`，回答 `accepted`，思考 `accepted`

#### 问题

For the explicit one-dimensional diffusion discretization $c_j^{n+1}=c_j^n+D(c_{j+1}^n-2c_j^n+c_{j-1}^n)$, where $D=\kappa\Delta t/(\Delta z)^2$, insert the von Neumann trial mode $c_j^n=A\rho^n e^{ik_z j\Delta z}$. Derive the amplification factor $\rho$ as a function of $k_z\Delta z$, and explain why a stable pure-diffusion computation requires $|\rho|\le 1$ across the resolved modes rather than the relaxed condition $|\rho|\le 1+\mathcal{O}(\Delta t)$ used when physical exponential growth is possible.

#### 思考

<think>
Writing \(\theta=k_z\Delta z\), substitution of \(c_j^n=A\rho^n e^{ij\theta}\) into the stated update gives \(c_{j\pm1}^n=A\rho^n e^{ij\theta}e^{\pm i\theta}\). Dividing by the common nonzero factor \(A\rho^n e^{ij\theta}\) yields
\[
\rho=1+D\left(e^{i\theta}-2+e^{-i\theta}\right).
\]
Using \(e^{i\theta}+e^{-i\theta}=2\cos\theta\) and \(1-\cos\theta=2\sin^2(\theta/2)\),
\[
\rho(\theta)=1-2D(1-\cos\theta)=1-4D\sin^2\!\left(\frac{\theta}{2}\right).
\]
The symmetric spatial stencil cancels the imaginary terms, so \(\rho\) is real.

On a uniform grid, the resolved phases can be reduced to \(\theta\in[-\pi,\pi]\); because \(\rho\) is even and \(2\pi\)-periodic, it suffices to consider \(0\leq\theta\leq\pi\). Here \(0\leq\sin^2(\theta/2)\leq1\), with its maximum at the alternating Nyquist mode \(\theta=\pi\) when that mode is represented. The requirement \(|\rho|\leq1\) means
\[
-1\leq 1-4D\sin^2\!\left(\frac{\theta}{2}\right)\leq1.
\]
For \(D>0\), the upper bound is automatic, while the lower bound must hold for every mode, giving \(D\leq 1/[2\sin^2(\theta/2)]\). The limiting mode therefore requires
\[
D\leq\frac12,\qquad \Delta t\leq\frac{(\Delta z)^2}{2\kappa}.
\]
At \(D=1/2\), the Nyquist mode has \(\rho=-1\), so it is marginal: non-growing but undamped and alternating in sign each time step.

Pure diffusion has exact modal solution \(\exp(-\kappa k_z^2t)\), with positive one-step amplification factor \(\exp(-\kappa k_z^2\Delta t)\in(0,1]\) for real \(k_z\). It therefore has no physically growing mode. Since the modal growth rate is \(\omega_i=\Delta t^{-1}\ln|\rho|\), requiring \(|\rho|\leq1\) means \(\omega_i\leq0\); any resolved mode with \(|\rho|>1\) would be spurious numerical growth, not physical diffusion. By contrast, when physical exponential growth is possible, the one-step physical factor is \(1+\mathcal{O}(\Delta t)\), so allowing \(|\rho|\leq1+\mathcal{O}(\Delta t)\) accommodates genuine growth with a controlled coefficient. Over fixed physical time \(T=N\Delta t\), a factor \(1+C\Delta t\) can accumulate to an \(\mathcal{O}(1)\) factor such as \(e^{CT}\); this does not permit uncontrolled \(\mathcal{O}(1)\) numerical amplification.

The resulting \(D\leq1/2\) condition is a linear von Neumann criterion for this constant-coefficient, uniform-grid problem, with boundaries, variable coefficients, or nonuniform grids requiring separate verification. Stability is also distinct from monotone damping: \(|\rho|\leq1\) allows negative high-mode amplification when \(1/4<D\leq1/2\), whereas requiring nonnegative modal amplification for every mode would impose the stronger condition \(D\leq1/4\).
</think>

#### 回答

Let the grid spacing be \(\Delta z\), the time step be \(\Delta t\), and define the dimensionless diffusion number
\[
D=\frac{\kappa\Delta t}{(\Delta z)^2},
\]
and the discrete phase
\[
\theta=k_z\Delta z .
\]
Insert the von Neumann mode
\[
c_j^n=A\rho^n e^{ij\theta}.
\]
Then
\[
c_j^{n+1}=A\rho^{n+1}e^{ij\theta},\qquad
c_{j\pm1}^{n}=A\rho^n e^{ij\theta}e^{\pm i\theta}.
\]
Substitution into
\[
c_j^{n+1}=c_j^n+D(c_{j+1}^n-2c_j^n+c_{j-1}^n)
\]
and division by the nonzero common factor \(A\rho^n e^{ij\theta}\) gives
\[
\rho=1+D\left(e^{i\theta}-2+e^{-i\theta}\right).
\]
Since \(e^{i\theta}+e^{-i\theta}=2\cos\theta\),
\[
\boxed{\rho(\theta)=1-2D(1-\cos\theta)
      =1-4D\sin^2\!\left(\frac{\theta}{2}\right).}
\]
Thus the amplification factor is real; the imaginary parts of the symmetric spatial stencil cancel.

For a uniform grid, the resolved phases can be represented modulo \(2\pi\) by \(\theta\in[-\pi,\pi]\). Because \(\rho\) is even and \(2\pi\)-periodic, it suffices to consider \(\theta\in[0,\pi]\), where \(0\leq\sin^2(\theta/2)\leq1\). Requiring every resolved mode to satisfy \(|\rho|\leq1\) gives
\[
-1\leq 1-4D\sin^2\!\left(\frac{\theta}{2}\right)\leq1.
\]
For \(D\geq0\), the upper inequality is satisfied. The lower inequality requires
\[
D\leq\frac{1}{2\sin^2(\theta/2)}
\]
for every resolved mode. Taking the largest resolved value, attained at the alternating Nyquist mode \(\theta=\pi\) when that mode is present, yields the standard von Neumann restriction
\[
0<D\leq\frac12
\quad\text{for ordinary physical diffusion},
\qquad
\Delta t\leq\frac{(\Delta z)^2}{2\kappa}.
\]
At \(D=1/2\), the Nyquist mode has \(\rho=-1\): it is non-growing but undamped and alternates sign at each step.

The strict criterion \(|\rho|\leq1\) is required for pure diffusion because homogeneous diffusion has modal solutions
\[
\exp(-\kappa k_z^2 t),
\]
whose exact one-step amplification is \(\exp(-\kappa k_z^2\Delta t)\), lying in \((0,1]\) for real \(k_z\). Hence diffusion has no physically growing mode: any resolved mode with \(|\rho|>1\) is spurious numerical growth. The modulus of \(\rho\) controls the numerical growth rate through
\[
\omega_i=\frac{1}{\Delta t}\ln|\rho|,
\]
so \(|\rho|\leq1\) corresponds to \(\omega_i\leq0\).

By contrast, when a physical process can grow exponentially with a finite positive rate, a numerical scheme must allow that physical growth during each finite step. A condition of the form
\[
|\rho|\leq 1+\mathcal{O}(\Delta t)
\]
is then appropriate because the physical one-step factor is \(1+\mathcal{O}(\Delta t)\); over a fixed physical time \(T=N\Delta t\), a controlled factor \(1+C\Delta t\) accumulates to an \(\mathcal{O}(1)\) factor such as \(e^{CT}\). This relaxation is a controlled allowance for genuine physical growth, not permission for \(\mathcal{O}(1)\) numerical amplification. Pure diffusion supplies no positive physical growth rate to justify such an allowance.

The condition \(D\leq1/2\) is a linear von Neumann stability criterion for the stated constant-coefficient, uniform-grid, periodic or unbounded-domain problem; boundary conditions, variable coefficients, or nonuniform grids require additional verification. Stability is also distinct from accuracy and monotone damping: for \(1/4<D\leq1/2\), the shortest modes can have negative \(\rho\) and therefore alternate sign in time, even though they do not grow. Requiring nonnegative modal amplification for all modes would impose the stronger condition \(D\leq1/4\), but that stronger condition is not required merely for \(|\rho|\leq1\).

---

### 2. 判断题

- 归属起分段：`S4`，题号：`Introduction to Geophysical Fluid Dynamics::c48::assess1::trueFalse`
- 状态：问题 `accepted`，回答 `accepted`，思考 `accepted`
- 内部预期判断：`false`

#### 问题

Determine whether the following statement is true or false, and justify your judgment: For the explicit one-dimensional diffusion scheme, the von Neumann stability limit $D=\kappa\Delta t/(\Delta z)^2\le 1/2$ is by itself sufficient to guarantee physically faithful, non-oscillatory decay of every resolved mode, so no tighter practical restriction such as $D\le 1/4$ is needed.

#### 思考

<think>
For the explicit forward-Euler, centered-difference diffusion scheme,
\[
u_j^{n+1}=u_j^n+D\left(u_{j+1}^n-2u_j^n+u_{j-1}^n\right),
\qquad D=\frac{\kappa\Delta t}{(\Delta z)^2}\ge 0,
\]
Fourier analysis gives the amplification factor
\[
\rho(k_z)=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right).
\]
Von Neumann magnitude stability requires \(|\rho|\le 1\) for all resolved modes, \(|k_z\Delta z|\le\pi\). The limiting mode is \(k_z\Delta z=\pi\), where \(\rho=1-4D\), so stability only establishes \(0\le D\le 1/2\). This condition controls amplification magnitude but does not constrain the sign of \(\rho\).

Requiring decay without temporal sign reversal means requiring \(\rho\ge 0\) for every resolved mode. Because the minimum amplification occurs at the Nyquist wavelength, this imposes \(1-4D\ge 0\), or \(D\le 1/4\). For \(1/4<D<1/2\), modes satisfying \(\sin^2(k_z\Delta z/2)>1/(4D)\) have \(-1<\rho<0\): their magnitudes decay, but their signs alternate each time step. At \(D=1/2\), the Nyquist mode has \(\rho=-1\), so it persists without decay while alternating sign. This temporal flip-flop is distinct from the expected spatial saw-tooth structure of the Nyquist mode.

Avoiding sign alternation does not, however, guarantee exact damping fidelity at every wavenumber. For small \(k_z\Delta z\),
\[
\tau\equiv\frac{-\ln|\rho|}{D(k_z\Delta z)^2}
=1+\left(2D-\frac13\right)
\left(\frac{k_z\Delta z}{2}\right)^2+O\!\left((k_z\Delta z)^4\right),
\]
so \(D=1/6\) cancels the leading small-wavenumber damping error. The resulting \(\tau>1\) or \(\tau<1\) behavior for \(D\) above or below \(1/6\) is local to well-resolved modes; it cannot be applied uniformly to finite wavenumbers, and \(\tau\) is singular where \(\rho=0\). Indeed, at \(D=1/4\), the Nyquist mode has \(\rho=0\) and is removed in one numerical step rather than decaying at its physical rate.

Therefore \(D\le 1/2\) is insufficient for non-oscillatory decay, while the stricter practical condition \(D\le 1/4\) prevents negative amplification and temporal sign alternation but still does not ensure uniformly exact physical damping. These Fourier conclusions apply to constant diffusivity, uniform spacing, and periodic or unbounded modal conditions; nonperiodic boundaries, variable coefficients, or nonuniform grids require separate analysis. The statement is false.
</think>

#### 回答

The statement is **false**. For the standard explicit forward-Euler, centered-difference discretization of one-dimensional diffusion,

\[
u_j^{n+1}=u_j^n+D\left(u_{j+1}^n-2u_j^n+u_{j-1}^n\right),
\qquad
D=\frac{\kappa\Delta t}{(\Delta z)^2}\ge 0,
\]

Fourier analysis gives the modal amplification factor

\[
\rho(k_z)=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right).
\]

Von Neumann magnitude stability requires \(|\rho|\le 1\) for every resolved mode, \(|k_z\Delta z|\le \pi\). The most restrictive mode is the Nyquist mode, \(k_z\Delta z=\pi\), for which \(\rho=1-4D\); hence stability gives \(0\le D\le 1/2\). This condition permits negative \(\rho\), however, and therefore does not require monotonic, non-oscillatory temporal decay.

Requiring \(\rho\ge 0\) for every resolved mode is stricter. Because the minimum amplification occurs at \(k_z\Delta z=\pi\), this requires \(1-4D\ge 0\), or

\[
D\le \frac14.
\]

For \(1/4<D<1/2\), modes satisfying

\[
\sin^2\!\left(\frac{k_z\Delta z}{2}\right)>\frac{1}{4D}
\]

have \(-1<\rho<0\). Their amplitudes decay in magnitude, but the sign reverses at each time step, so they alternate about zero instead of decaying monotonically. At \(D=1/2\), the Nyquist mode has \(\rho=-1\): it persists without decay and changes sign each step. The spatial saw-tooth form of the Nyquist mode is distinct from this temporal flip-flop behavior; the latter arises specifically from negative \(\rho\).

Damping fidelity is a separate issue. For small, well-resolved wavenumbers,

\[
\tau\equiv\frac{-\ln|\rho|}{D(k_z\Delta z)^2}
=1+\left(2D-\frac13\right)
\left(\frac{k_z\Delta z}{2}\right)^2+O\!\left((k_z\Delta z)^4\right).
\]

Thus \(D=1/6\) cancels the leading small-wavenumber damping-ratio error, whereas \(D>1/6\) gives \(\tau>1\) near small wavenumber, and \(D<1/6\) gives \(\tau<1\). This conclusion is local to well-resolved modes and cannot be generalized uniformly to all finite wavenumbers; the full expression can yield different behavior and is singular where \(\rho=0\). Moreover, \(D\le 1/4\) prevents temporal sign alternation but does not make the damping exact for every mode—for example, at \(D=1/4\) the Nyquist mode has \(\rho=0\) and is removed in one step rather than following its finite physical decay rate.

Accordingly, \(D\le 1/4\) is a meaningful practical restriction for preventing negative amplification and temporal oscillation in every Fourier mode of this scheme, but even it is not a guarantee of uniformly exact physical damping. These von Neumann stability and sign conclusions apply to constant diffusivity, uniform spacing, and periodic or unbounded modal conditions; nonperiodic boundaries, variable coefficients, or nonuniform grids require separate stability and accuracy analysis.

---

### 3. 单选题

- 归属起分段：`S1`，题号：`Introduction to Geophysical Fluid Dynamics::c48::assess1::singleChoice`
- 状态：问题 `accepted`，回答 `accepted`，思考 `accepted`
- 内部正确选项：`C`

#### 问题

In a von Neumann stability analysis on a uniform grid with spacing $\Delta z$, where elementary periodic trial solutions are characterized by a wavenumber $k_z$ and a frequency $\omega$, which characterization of their allowable forms and the instability test is correct?

Select the single correct option.

A. It is sufficient to examine the constant component $k_z=0$, because all nonzero Fourier components cancel by orthogonality when the solution is reconstructed.

B. Both $k_z$ and $\omega$ must be allowed to be complex so that spatial growth is governed by $\operatorname{Im} k_z$, and the scheme is unstable when $\omega_i\le 0$.

C. The grid can represent real positive wavenumbers from $k_z=0$ through the grid-scale value $k_z=\pi/\Delta z$; if any elementary mode grows without bound in time, the reconstructed solution also grows without bound, and the saw-tooth mode at $\pi/\Delta z$ is often the most dangerous.

D. Only smooth modes with $k_z\Delta z\ll \pi$ need to be tested, because the grid-scale component lies outside the Fourier representation and cannot be excited in a numerical calculation.

#### 思考

<think>
The elementary von Neumann trial solution on a uniform grid is
\[
\tilde c_j^{\,n}=A\exp\!\left[i\left(k_z j\Delta z-\omega n\Delta t\right)\right],
\]
with real spatial wavenumber \(k_z\) and complex frequency \(\omega=\omega_r+i\omega_i\). Grid sampling makes the spatial factor periodic in \(k_z\) with period \(2\pi/\Delta z\), and opposite-signed wavenumbers form conjugate pairs for real fields. Thus a nonredundant real representative band is
\[
0\le k_z\le \pi/\Delta z,
\]
including \(k_z=0\) and the Nyquist endpoint. On a finite periodic grid the admissible wavenumbers are discrete members of this band, whereas von Neumann analysis often treats \(k_z\Delta z\) continuously across it.

Temporal growth is determined by the imaginary part of \(\omega\), not by allowing complex \(k_z\):
\[
|\tilde c_j^{\,n}|=|A|e^{\omega_i n\Delta t},
\qquad |G|=|e^{-i\omega\Delta t}|=e^{\omega_i\Delta t}.
\]
Hence \(\omega_i>0\) or \(|G|>1\) gives unbounded growth, \(\omega_i=0\) or \(|G|=1\) is neutral and bounded, and \(\omega_i<0\) decays. Instability requires at least one admissible growing mode that is present with nonzero amplitude; such a Fourier component is not removed by orthogonality or cancellation when the solution is reconstructed. Stability testing therefore checks all admissible modes in the linear constant-coefficient periodic or frozen-coefficient setting covered by the analysis.

At \(k_z=\pi/\Delta z\), the spatial factor is \(e^{i\pi j}=(-1)^j\), the grid-scale saw-tooth mode with wavelength \(2\Delta z\). It lies inside the Fourier representation and can be excited, contrary to the claim that only smooth modes matter. It is often among the most restrictive modes, as for centered-difference diffusion, but is not universally controlling across discretizations, dimensions, time integrators, variable coefficients, boundaries, or nonlinearities. Thus C gives the correct characterization once \(k_z\) is understood as nonnegative and temporal instability is tested through \(\omega_i>0\) or \(|G|>1\).
</think>

#### 回答

**C is the correct option, with two precision qualifications.** On a uniform grid of spacing \(\Delta z\), the elementary von Neumann trial mode is
\[
\tilde c_j^{\,n}=A\exp\!\left[i\left(k_z j\Delta z-\omega n\Delta t\right)\right],
\]
where the spatial wavenumber \(k_z\) is real and the frequency may be complex, \(\omega=\omega_r+i\omega_i\). Writing the spatial factor as \(\exp(ik_zj\Delta z)\) shows that sampling is periodic in wavenumber with period \(2\pi/\Delta z\); for real fields, opposite signs are conjugate pairs. A nonredundant representative interval is therefore \(0\le k_z\le\pi/\Delta z\)—real **nonnegative**, not strictly positive—with the upper endpoint being the Nyquist limit. On a finite periodic grid the permitted wavenumbers are discrete members of this interval, whereas von Neumann analysis commonly treats \(k_z\Delta z\) as a continuous parameter over the alias-free band.

Temporal growth is controlled by \(\omega_i\), not by a complex spatial wavenumber. Specifically,
\[
|\tilde c_j^{\,n}|=|A|\exp(\omega_i n\Delta t),
\]
and the amplification factor \(G=e^{-i\omega\Delta t}\) satisfies \(|G|=e^{\omega_i\Delta t}\). Thus \(\omega_i>0\), or \(|G|>1\), gives unbounded temporal growth; \(\omega_i=0\), or \(|G|=1\), is neutral and bounded; \(\omega_i<0\) decays. A scheme is unstable if an admissible growing mode is present and excited with nonzero amplitude, since such a component is not removed by orthogonality or cancellation. Stability testing consequently requires checking every admissible mode under the linear constant-coefficient, periodic or frozen-coefficient conditions for which von Neumann analysis applies.

At \(k_z=\pi/\Delta z\), the grid values alternate as \((-1)^j\), giving the saw-tooth mode and a spatial wavelength of \(2\Delta z\), not a mode lying outside the Fourier representation. It is often the most restrictive or unstable mode—for example, it is the worst-resolved mode for the one-dimensional centered-difference diffusion operator—but that status is not universal: other discretizations, multidimensional operators, time integrators, variable coefficients, boundaries, or nonlinearities can make another mode controlling.

---

### 4. 多选题

- 归属起分段：`S6`，题号：`Introduction to Geophysical Fluid Dynamics::c48::assess1::multiChoice`
- 状态：问题 `accepted`，回答 `accepted`，思考 `accepted`
- 内部正确选项集合：`A, C, D`

#### 问题

Consider the explicit one-dimensional diffusion scheme $c_j^{n+1}=c_j^n+D(c_{j+1}^n-2c_j^n+c_{j-1}^n)$ with $D=\kappa\Delta t/(\Delta z)^2$ operated within its stable range. Which statements about its consistency, convergence, and truncation error are correct? Select all that apply.

Select all correct options.

A. Because the scheme is stable and consistent with the diffusion equation, the Lax–Richtmyer theorem anticipates convergence when the discretization is refined.

B. When $\Delta z$ is fixed and $\Delta t$ is progressively reduced from the stability boundary, the total numerical error must fall monotonically; a rebound at small $\Delta t$ would imply that the scheme is inconsistent.

C. A Taylor expansion gives a modified equation whose leading extra term is $(\kappa\Delta z^2(1-6D)/12)\,\partial^4\tilde c/\partial z^4$, corresponding to first-order accuracy in time through $D$ and second-order accuracy in space.

D. At $D=1/6$, that leading fourth-derivative term vanishes; if $\Delta t$ and $\Delta z$ are reduced together while maintaining $D=1/6$, the leading error scales as $(\Delta z)^4$, and the damping-rate error is also minimized.

#### 思考

<think>
The scheme is consistent and, on a uniform grid with constant diffusivity, von Neumann stable for \(0\le D\le 1/2\). Under joint refinement of \(\Delta t\) and \(\Delta z\), Lax–Richtmyer implies convergence provided the initial–boundary-value problem is well posed and the boundary discretization is consistent. This is an asymptotic joint-refinement result and does not guarantee monotonic error reduction when only \(\Delta t\) is reduced at fixed \(\Delta z\), so statement A is correct.

At fixed \(\Delta z\), spatial error remains while the \(D\)-dependent temporal contribution changes. The total error can therefore decline as \(D\) approaches \(1/6\) and then rebound below that value. Such non-monotonic behavior reflects two coexisting error sources and is not evidence of inconsistency, so B is incorrect.

Taylor expansion with elimination of the leading \(u_{tt}\) term gives
\[
\frac{\partial \tilde c}{\partial t}
=\kappa\frac{\partial^2\tilde c}{\partial z^2}
+\frac{\kappa(\Delta z)^2(1-6D)}{12}
\frac{\partial^4\tilde c}{\partial z^4}
+\mathcal{O}\!\left((\Delta t)^2,(\Delta z)^4,\Delta t(\Delta z)^2\right).
\]
This confirms the coefficient and accuracy interpretation in statement C: the scheme is first order in time through \(D\) and second order in space.

At \(D=1/6\), \(1-6D=0\), eliminating this leading fourth-derivative correction. If both step sizes are refined while holding \(D=1/6\), then \(\Delta t=D(\Delta z)^2/\kappa\), so all displayed remainder terms scale as \((\Delta z)^4\) for smooth solutions with consistent boundary treatment. The amplification factor
\[
G(\theta)=1-4D\sin^2(\theta/2)
\]
also has the low-wavenumber expansion
\[
\ln G(\theta)=-D\theta^2+\frac{D(1-6D)}{12}\theta^4+O(\theta^6),
\]
so the leading damping-rate error vanishes at \(D=1/6\). Thus D is correct, but with its stated scope: joint refinement at fixed \(D\), and cancellation of the leading low-wavenumber damping error rather than a claim that every error norm is minimized there.
</think>

#### 回答

The correct options are **A, C, and D**.

**A is correct.** For the forward-time, centered-in-space diffusion scheme, consistency together with stability implies, by the Lax–Richtmyer theorem, that a stable family of discretizations converges as both \(\Delta t\) and \(\Delta z\) are refined toward zero, provided the initial–boundary-value problem is well posed and the boundary discretization is consistent. For constant diffusivity on a uniform grid, von Neumann stability requires \(0\le D\le 1/2\), where \(D=\kappa\Delta t/(\Delta z)^2\). Convergence is an asymptotic joint-refinement result, not a guarantee that reducing only \(\Delta t\) at fixed \(\Delta z\) lowers total error monotonically.

**B is incorrect.** With \(\Delta z\) fixed and \(\Delta t\) reduced, spatial truncation error remains present while the temporal contribution changes through \(D\). The total error can therefore decrease from the stability boundary toward \(D\approx 1/6\) and then increase when \(D\) is reduced further below \(1/6\). This non-monotonic behavior is consistent with the simultaneous presence of spatial and temporal errors and does not indicate inconsistency.

**C is correct.** Taylor expansion and elimination of the leading \(u_{tt}\) term give the modified equation
\[
\frac{\partial \tilde c}{\partial t}
=\kappa\frac{\partial^2\tilde c}{\partial z^2}
+\frac{\kappa(\Delta z)^2(1-6D)}{12}
\frac{\partial^4\tilde c}{\partial z^4}
+\mathcal{O}\!\left((\Delta t)^2,(\Delta z)^4,
\Delta t(\Delta z)^2\right).
\]
Thus the scheme is first-order in time through the dependence on \(D\) and second-order in space, with the displayed leading fourth-derivative correction.

**D is correct under the stated refinement condition.** At \(D=1/6\), \(1-6D=0\), so the displayed fourth-derivative term vanishes. If \(D\) is held fixed while both step sizes are reduced, then
\[
\Delta t=\frac{D(\Delta z)^2}{\kappa},
\]
so the remaining truncation terms scale as \((\Delta z)^4\). For smooth solutions and a consistent boundary treatment, the leading asymptotic error therefore has order \((\Delta z)^4\), rather than the generic \((\Delta z)^2\) scaling. This requires simultaneous refinement with \(D\) maintained at \(1/6\); it does not mean that reducing \(\Delta t\) alone eliminates spatial error. The same special value also cancels the leading low-wavenumber damping-rate error: with
\[
G(\theta)=1-4D\sin^2(\theta/2),
\]
one finds
\[
\ln G(\theta)=-D\theta^2+\frac{D(1-6D)}{12}\theta^4+O(\theta^6),
\]
whose leading error vanishes at \(D=1/6\). This agrees with the minimum in damping-rate error at \(2D=1/3\), i.e. \(D=1/6\), without implying that every possible global error norm over all wavenumbers has the same extremum.

---

#### 起分段覆盖对照

| 起分段 | 叙事作用 | 已生成的题型 |
|---|---|---|
| S1（p1–p8） | 提出数值稳定性问题并建立冯·诺依曼方法的基本试解与可分辨波数范围。 | 3. 单选题 |
| S2（p9–p22） | 定义复放大因子，将时间增长与传播分离，并给出扩散格式放大因子的代数表达式。 | 1. 正常问题（QA） |
| S3（p23–p30） | 由实放大因子的取值范围推出条件稳定限制，并开始比较数值阻尼率与物理阻尼率。 | 占位符（未在此段生成题） |
| S4（p31–p35） | 分析数值阻尼相对物理阻尼的偏差、过阻尼现象及时间振荡，收紧实际可用的时间步范围。 | 2. 判断题 |
| S5（p36–p37） | 物理解释稳定条件的尺度含义，并界定冯·诺依曼法在变系数、非均匀网格、非线性和边界条件下的适用范围。 | 占位符（未在此段生成题） |
| S6（p38–p42） | 借助一致性、误差试验和修正方程揭示格式的收敛特性及D=1/6的特殊高精度情形。 | 4. 多选题 |


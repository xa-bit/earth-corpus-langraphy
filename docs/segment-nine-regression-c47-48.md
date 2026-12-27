# Chunk 47 / 48 分段逻辑链与九项产物真实回归

- Run：`segments-c47-c48-v1`
- 模型：`deepseek-v4.1-flash`
- 状态：`completed`，exitCode=0，耗时 94s
- 输出：`/Users/xsc/d/try/book`（独立 run，未覆盖 narrative-c48-v1）

## #47 5. Diffusive Processes — Sections 5.2 Turbulent diffusion–5.3 One-dimensional numerical scheme

- 起分段：7
- 分段逻辑链：7
- 五类题：35（每段 QA／反例／判断／单选／多选）
- 预览：`/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy/previews/chunks/Introduction_to_Geophysical_Fluid_Dynamics_c47.html`

### S1 · 相邻单元涡交换导出湍流扩散通量

- 解决问题：在无法精确描述湍流结构的前提下，如何以启发式参数化表示数值模式未解析的小尺度湍流对物质的弥散作用？本段通过两个相邻单元之间的随机涡交换建立通量表达式。
- 推理步骤：1. 明确目标：不追求完整的湍流理论，而是寻找一种启发式方法，表示数值模式无法解析的小尺度湍流对物质的弥散效应。；2. 构造局地交换图景：取相邻的左、右单元，浓度分别为 $c_1$、$c_2$；为只关注扩散，假定两单元间无净流动，仅由一个涡在两侧以相反速度交换流体，记交换速度大小为 $\mathring{u}$。；3. 通量等于浓度乘速度，因此由左向右的通量为 $c_1\mathring{u}$，反向通量为 $c_2\mathring{u}$；按“1→2 减 2→1”计算净通量，得到 $q=c_1\mathring{u}-c_2\mathring{u}=-\mathring{u}\Delta c$，其中 $\Delta c=c_2-c_1$。；4. 再对 $\Delta c$ 乘除两单元中心距 $\Delta x$，得到 $q=-(\mathring{u}\Delta x)(\Delta c/\Delta x)$，从而把离散浓度差改写为浓度梯度与因子 $\mathring{u}\Delta x$ 的乘积。
- 结论：净 $x$ 向通量为 $q=-\mathring{u}\Delta c$，并可写为 $q=-(\mathring{u}\Delta x)(\Delta c/\Delta x)$；这表明相邻单元交换产生的通量与负浓度梯度成比例，比例因子为 $\mathring{u}\Delta x$。
- 快速自检：取 $c_1=1$、$c_2=3$、$\mathring{u}=0.5$，则 $\Delta c=2$、$q=-1$，即净通量指向浓度较低的左侧；若交换 $c_1$ 与 $c_2$，则 $q$ 反号。

#### qa · Introduction to Geophysical Fluid Dynamics::c47::S1::qa

Two adjacent well-mixed cells along the $x$-axis have substance concentrations $c_1$ (left) and $c_2$ (right), with center-to-center spacing $\Delta x$. To construct a heuristic parameterization of unresolved turbulent dispersion, assume there is no net bulk flow between the cells; exchange is represented by a single eddy transporting fluid with speed $u_e>0$ from left to right on one flank and with equal speed in the opposite direction on its other flank. Taking positive flux from left to right and defining flux as mass transported per unit time per unit area perpendicular to $x$, derive the net flux $q$. Rewrite it using $\Delta c=c_2-c_1$, then multiply and divide by $\Delta x$ to express it in terms of the concentration gradient, and explain what the resulting proportionality says about how unresolved dispersive flux depends on the concentration field and the scale factor $u_e\Delta x$. State the assumptions under which the sign interpretation is valid.

**回答／答案**

Take \(x\) positive from the left cell to the right cell and define flux as constituent mass transported per unit time per unit area normal to \(x\). With concentrations \(c_1\) and \(c_2\) in mass per unit volume and an eddy exchange-speed magnitude \(u_e>0\), the opposing flux components are

\[
q_{1\to 2}=c_1u_e,\qquad q_{2\to 1}=c_2u_e.
\]

Hence the net left-to-right flux is

\[
q=q_{1\to 2}-q_{2\to 1}
  =c_1u_e-c_2u_e
  =-u_e(c_2-c_1).
\]

Defining \(\Delta c=c_2-c_1\) gives \(q=-u_e\Delta c\). With \(\Delta x>0\) the center-to-center spacing, multiplying and dividing by \(\Delta x\) yields

\[
q=-(u_e\Delta x)\frac{\Delta c}{\Delta x}.
\]

Here \(\Delta c/\Delta x\) is a signed finite-interval difference quotient, or secant gradient estimate; it represents the local gradient only when the concentration varies approximately linearly or the interval is sufficiently small relative to the concentration-field variation. Writing \(K_{\mathrm{eff}}=u_e\Delta x\), of dimensions length squared per time, gives the Fick-like closure

\[
q=-K_{\mathrm{eff}}\frac{\Delta c}{\Delta x}.
\]

Under the stated sign conventions, \(K_{\mathrm{eff}}>0\), so the unresolved dispersive flux is opposite in sign to the concentration increase along \(+x\) and is directed toward lower concentration. Thus \(c_2>c_1\) gives \(q<0\) (leftward flux), \(c_2<c_1\) gives \(q>0\) (rightward flux), and \(c_2=c_1\) gives \(q=0\). For example, \(c_1=1\), \(c_2=3\), and \(u_e=0.5\) give \(\Delta c=2\) and \(q=-1\), indicating leftward transport; the illustrative values carry no stated units. The flux is therefore linear in the negative interval gradient and in the scale factor \(u_e\Delta x\): at fixed \(u_e\), it is proportional to the cell spacing multiplying that gradient.

This sign interpretation requires well-mixed adjacent cells, positive \(u_e\) and \(\Delta x\), symmetric exchange with equal opposing speed magnitudes, no net bulk fluid transport, and the convention that positive flux is from left to right. Zero net bulk transport means cancellation of volume transport in the two directions; it does not require cancellation of constituent transport when \(c_1\ne c_2\). If the opposing transports are unequal or there is a nonzero bulk flow, a bulk advective contribution or modified exchange term would be required and this simple down-gradient form would not generally apply.

The construction is a heuristic, local, grid-scale parameterization of unresolved turbulent dispersion, not an exact turbulence closure or a derivation of a continuous differential diffusion equation. The coefficient \(K_{\mathrm{eff}}=u_e\Delta x\) is an effective diffusivity-like scale factor specific to this two-cell closure, not a universal turbulent diffusivity or resolution-independent material constant. How \(u_e\) should be determined from turbulent fluctuations, flow conditions, or model resolution is not specified by the construction.

#### trueFalse · Introduction to Geophysical Fluid Dynamics::c47::S1::tf

Determine whether the following statement is true or false, and justify your judgment: Consider two adjacent cells with no net flow between them, concentrations $c_1$ in the left cell and $c_2$ in the right cell, and an eddy exchanging fluid in opposite directions with speed magnitude $\mathring{u}$. If $c_2>c_1$, then the net $x$-directed flux, defined as positive from left to right, is positive and equals $q=\mathring{u}(c_2-c_1)$.

**回答／答案**

False. The left-to-right flux is $c_1\mathring{u}$ and the right-to-left flux is $c_2\mathring{u}$, so subtracting the latter from the former gives $q=c_1\mathring{u}-c_2\mathring{u}=-\mathring{u}(c_2-c_1)=-\mathring{u}\Delta c$. Consequently, when $c_2>c_1$, $q<0$, meaning the net flux is directed toward the lower-concentration left cell. Equivalently, $q=-(\mathring{u}\Delta x)(\Delta c/\Delta x)$, so the claimed positive value $\mathring{u}(c_2-c_1)$ has the wrong sign; the correct expression is $q=-\mathring{u}(c_2-c_1)$.

#### singleChoice · Introduction to Geophysical Fluid Dynamics::c47::S1::sc

In a heuristic parameterization of unresolved turbulent dispersion, two adjacent cells have substance concentrations $c_1$ (left) and $c_2$ (right) and center separation $\Delta x$. There is no net bulk flow; fluid is exchanged only by a single eddy whose two flanks move at speed magnitude $\mathring{u}$. Taking the $x$-directed flux $q$ positive from left to right, which option gives the net flux and its interpretation correctly?

Select the single correct option.

A. $q=+\mathring{u}(c_2-c_1)=+(\mathring{u}\Delta x)(\Delta c/\Delta x)$, so the exchange drives substance toward higher concentration.

B. $q=-\mathring{u}(c_2-c_1)=-(\mathring{u}\Delta x)(\Delta c/\Delta x)$, so the net exchange drives substance down the concentration gradient.

C. $q=-\frac{1}{2}\mathring{u}(c_2-c_1)$, so the two opposing flank contributions should be averaged before their difference is taken.

D. $q=0$ for any concentration difference, so the absence of net bulk flow forces the opposing exchange contributions to cancel exactly.

**回答／答案**

Correct option: B — $q=-\mathring{u}(c_2-c_1)=-(\mathring{u}\Delta x)(\Delta c/\Delta x)$, so the net exchange drives substance down the concentration gradient.

The left-to-right transfer is $c_1\mathring{u}$ and the right-to-left transfer is $c_2\mathring{u}$; subtracting the latter from the former gives $q=\mathring{u}(c_1-c_2)=-\mathring{u}\,\Delta c=-\mathring{u}(c_2-c_1)$. Writing $\Delta c/\Delta x$ and multiplying by $\Delta x$ yields $q=-(\mathring{u}\Delta x)(\Delta c/\Delta x)$, which is down-gradient and therefore diffusive. A has the opposite sign and would transport toward higher concentration. C inserts an unjustified factor $1/2$: the two flank transfers are subtracted, not averaged. D confuses zero net bulk flow with zero diffusive flux; the bidirectional transfers cancel only when $c_1=c_2$.

#### multiChoice · Introduction to Geophysical Fluid Dynamics::c47::S1::mc

Consider a heuristic one-dimensional parameterization of unresolved turbulent dispersion obtained by exchanging fluid between two adjacent cells whose concentrations are $c_1$ (left) and $c_2$ (right). Assume no net mean flow and let the single-eddy exchange speed magnitude be $\mathring{u}$ on opposing flanks, with positive flux directed from left to right. Which statements are correct? Select all that apply.

Select all correct options.

A. The purpose is not to solve the turbulent fluctuations exactly, but to represent heuristically their dispersive effect on spatial scales unresolved by a numerical model.

B. With $\Delta c=c_2-c_1$, the net flux is $q=c_1\mathring{u}-c_2\mathring{u}=-\mathring{u}\Delta c$.

C. Writing $\Delta x$ for the spacing between cell centers gives $q=-(\mathring{u}\Delta x)(\Delta c/\Delta x)$, so the flux is proportional to the negative concentration gradient with factor $\mathring{u}\Delta x$.

D. If $c_1=1$, $c_2=3$, and $\mathring{u}=0.5$, then $q=+1$, so the net transfer is toward the right.

E. The formula $q=-\mathring{u}(c_2-c_1)$ is valid only when $c_1<c_2$; it cannot be applied when $c_1>c_2$.

**回答／答案**

Correct options: A, B, C

A is correct: the construction deliberately avoids an exact theory of turbulence and instead provides a heuristic parameterization of unresolved dispersion. B is correct: the left-to-right transport is $c_1\mathring{u}$ and the right-to-left transport is $c_2\mathring{u}$, so subtracting the latter from the former gives $q=\mathring{u}(c_1-c_2)=-\mathring{u}\Delta c$. C is correct: multiplying and dividing by $\Delta x$ yields $q=-(\mathring{u}\Delta x)(\Delta c/\Delta x)$, identifying $\mathring{u}\Delta x$ as a positive exchange coefficient and giving transport down the concentration gradient. D is false: here $\Delta c=3-1=2$, so $q=-0.5\times 2=-1$, which points toward the left rather than the right. E is false: the ordering $c_1<c_2$ is only illustrative; $\Delta c$ is signed, so the same formula remains valid for $c_1>c_2$ and simply reverses the sign of $q$.

#### counterexample · Introduction to Geophysical Fluid Dynamics::c47::S1::ce

Two adjacent well-mixed cells along the $x$-axis contain a substance at concentrations $c_1$ (left) and $c_2$ (right), with center-to-center spacing $\Delta x$. Suppose $c_1<c_2$ for definiteness. To construct a heuristic parameterization of unresolved turbulent dispersion, assume there is no net bulk flow between the cells; exchange is represented by a single eddy moving fluid from left to right at speed $u_e>0$ on one flank and at the same speed in the opposite direction on its other flank. Taking positive flux from left to right and defining flux as mass transported per unit time per unit area perpendicular to $x$, derive the net flux $q$. Rewrite it using $\Delta c=c_2-c_1$, multiply and divide by $\Delta x$, and express the result in terms of $\Delta c/\Delta x$. State what the resulting proportionality implies about the unresolved dispersive flux and the scale factor $u_e\Delta x$, and explain why the algebraic closure and its down-gradient sign interpretation require the particular ordering $c_1<c_2$ rather than being applicable when the concentrations are reversed.

**回答／答案**

Assume positive flux is from left to right. Under zero net bulk flow, equal and opposite exchange speeds of magnitude \(u_e>0\) cancel in the net volume transport, but not necessarily in the substance transport because the two cells have different concentrations. The left-to-right component is \(c_1u_e\), while the right-to-left component is \(c_2u_e\). Hence the net flux is

\[
q=c_1u_e-c_2u_e=-u_e(c_2-c_1)=-u_e\,\Delta c,
\qquad
\Delta c\equiv c_2-c_1 .
\]

Because the positive center-to-center spacing is \(\Delta x>0\), multiplication and division by \(\Delta x\) give

\[
q=-(u_e\Delta x)\frac{\Delta c}{\Delta x}.
\]

Here \(\Delta c/\Delta x\) is the discrete concentration gradient. The factor \(u_e\Delta x>0\) has dimensions of length squared per time and acts as an effective diffusivity in this one-dimensional discrete exchange closure, so that \(q=-K_{\mathrm{eff}}(\Delta c/\Delta x)\) with \(K_{\mathrm{eff}}=u_e\Delta x\). It is the same form as a discrete Fickian down-gradient closure: because \(K_{\mathrm{eff}}>0\), the modeled flux opposes the sign of the concentration gradient and is directed toward lower concentration. This is an idealized single-eddy parameterization of unresolved exchange, not an exact treatment of turbulent fluctuations, a universal turbulent diffusivity, or a prescription for determining \(u_e\) from the full turbulent spectrum.

The ordering \(c_1<c_2\) is not required. It is merely a convenient illustrative choice. If \(c_1<c_2\), then \(\Delta c>0\) and \(q<0\), so transport is leftward from the higher-concentration right cell to the lower-concentration left cell. If instead \(c_1>c_2\), then \(\Delta c<0\) and \(q>0\), so transport is rightward from the higher-concentration left cell to the lower-concentration right cell. If \(c_1=c_2\), then \(q=0\). Reversing the concentration ordering therefore reverses the sign—and hence the direction—of the flux, but preserves the validity of the algebraic closure and its down-gradient interpretation. For the illustrative values \(c_1=1\), \(c_2=3\), and \(u_e=0.5\), \(q=-1\); interchanging the concentrations gives \(\Delta c=-2\) and \(q=+1\), without changing the closure’s down-gradient character.

### S2 · 由单元交换到梯度扩散与未解析尺度控制

- 解决问题：当浓度变化尺度远大于未解析涡尺度时，如何把相邻单元的湍流交换闭合为连续扩散通量，并判断该扩散系数由何种尺度主导？
- 推理步骤：1. 在浓度变化尺度远大于涡尺度 $\Delta x$ 时，将相邻单元的交换近似为连续通量，写成 $q=-D\,\frac{dc}{dx}$。；2. 说明通量为何只依赖浓度梯度：两单元浓度相同时反向通量恰好抵消；有浓度差时才产生净通量。扩散是顺梯度输运，即由高浓度向低浓度，使两侧浓度趋近。；3. 指出当 $dc/dx=0$ 时扩散停止，尽管湍流脉动仍不停止；并定义 $D=\mathring{u}\Delta x$ 为湍流扩散系数，其量纲为 $\mathrm{L}^2\mathrm{T}^{-1}$。；4. 将 $D$ 分解为脉动速度 $\mathring{u}$ 与涡尺度 $\Delta x$ 的乘积，因此扩散快慢由脉动速度和涡尺度共同决定。；5. 数值模式只分辨到网格尺度 $\Delta x$，需参数化的是更短尺度；更短尺度的涡速度更慢、扩散率更低，故最大未解析尺度 $\Delta x$ 主导扩散，得到 $D=\mathring{u}(\Delta x)\Delta x=A\epsilon^{1/3}\Delta x^{4/3}$。
- 结论：湍流扩散可闭合为顺梯度的通量律 $q=-D\,dc/dx$，其中 $D=\mathring{u}\Delta x$、量纲为 $\mathrm{L}^2\mathrm{T}^{-1}$；扩散使浓度趋于均一，且其未解析部分由最大未解析尺度 $\Delta x$ 主导，并具有 $D=A\epsilon^{1/3}\Delta x^{4/3}$ 的标度。
- 快速自检：若 $\mathring{u}=0.1\ \mathrm{m/s}$、$\Delta x=100\ \mathrm{m}$，则 $D=10\ \mathrm{m^2/s}$；若 $dc/dx=0$，则 $q=0$，净扩散停止但湍流脉动仍存在。

#### qa · Introduction to Geophysical Fluid Dynamics::c47::S2::qa

Consider a one-dimensional model of turbulent scalar transport in which a scalar concentration $c$ varies on scales much larger than the eddy or grid scale $\Delta x$, and neighboring cells exchange material through turbulent motions of characteristic speed $\mathring{u}$. Let $q$ denote the net scalar flux across a cell face and $D$ the turbulent diffusivity. Explain how the discrete exchange can be approximated as a continuous flux and obtain its law; address why the net exchange is controlled by the concentration gradient, its direction and homogenizing effect, the state when $dc/dx=0$ while turbulent fluctuations continue, and the interpretation and dimensions of $D$. Then, for a numerical model that resolves only down to $\Delta x$ and must parameterize all shorter eddies, determine which unresolved scale dominates $D$ and give both its product form in terms of $\mathring{u}(\Delta x)$ and $\Delta x$ and its scaling in terms of a coefficient $A$, the relevant turbulent rate parameter $\varepsilon$, and $\Delta x$.

**回答／答案**

Let \(x\) increase across neighboring cells of size \(\Delta x\), and define \(q\) as the net scalar flux in the \(+x\) direction per unit area per unit time. When the concentration \(c\) varies only over scales much larger than \(\Delta x\), the turbulent exchanges in the two directions across a face have nearly equal magnitude. Their gross rates scale with the characteristic turbulent speed \(\mathring{u}\) and the local concentrations; the residual net exchange is therefore proportional to the concentration difference between the cells. Expanding that difference over the small interval \(\Delta x\) gives, up to order-one geometric or closure factors,
\[
q \simeq \mathring{u}\,(c_i-c_{i+1})
   \simeq -\mathring{u}\,\Delta x\,\frac{dc}{dx}
   \approx -D\frac{dc}{dx},
\]
with \(D\sim \mathring{u}\,\Delta x\). Thus the discrete exchange admits a continuous gradient-diffusion approximation only under this scale-separation condition.

For positive scalar diffusivity, the minus sign makes the flux oppose the concentration gradient. If \(dc/dx>0\), then \(q<0\), so transport is toward lower concentration; if \(dc/dx<0\), then \(q>0\). Equal cell concentrations produce balanced bidirectional exchange and zero net flux. Convergence of the down-gradient flux lowers concentration on the high side and raises it on the low side, smoothing gradients and tending to homogenize the scalar. In one dimension, scalar conservation gives \(\partial c/\partial t+\partial q/\partial x=0\), so \(q=-D\,\partial c/\partial x\) yields \(\partial c/\partial t=\partial_x(D\,\partial_x c)\), or \(\partial_t c=D\,\partial_{xx}c\) for constant \(D\). In a closed, source-free domain with no-flux boundaries, this reduces spatial variance until gradients disappear. With continuing sources, sinks, or boundary fluxes, gradients and the circulation may remain and complete homogenization need not occur.

When \(dc/dx=0\), the gradient-flux closure gives \(q=-D(dc/dx)=0\): opposing turbulent exchanges balance, so the parameterized net diffusive transport vanishes. Turbulent velocity fluctuations and instantaneous scalar fluctuations need not vanish; only their net mean, gradient-driven transport is zero. This is a local mean/coarse-grained closure and can fail for strongly nonlocal or countergradient transport.

Here \(D\) is a turbulent scalar diffusivity, not a molecular constant or universal property. In mixing-length form it is the product of a characteristic fluctuating velocity and an eddy length scale, giving dimensions
\[
[D]=[\,\mathring{u}\,][\,\Delta x\,]
   =(L\,T^{-1})L=L^{2}T^{-1}.
\]
Its magnitude depends on the flow, scale, position, and direction and may differ between scalar and momentum transport; in anisotropic or stratified flows it can be tensor-valued.

For a model that resolves only to the nominal grid cut-off \(\Delta x\), the unresolved motions are approximately those with scales \(l\lesssim\Delta x\), where the largest unresolved scale is near \(\Delta x\). Under three-dimensional, high-Reynolds-number, locally homogeneous and isotropic Kolmogorov inertial-range scaling,
\[
\mathring{u}(l)\sim(\varepsilon l)^{1/3},
\qquad
D(l)\sim \mathring{u}(l)l\propto \varepsilon^{1/3}l^{4/3}.
\]
Because the exponent \(4/3\) is positive, the scale-specific diffusivity increases with scale, so the largest unresolved scales near \(\Delta x\) dominate the local diffusivity within that range. Evaluating the product at that scale gives
\[
D=\mathring{u}(\Delta x)\,\Delta x
  =A\,\varepsilon^{1/3}\Delta x^{4/3},
\]
where \(\varepsilon\) is the turbulent kinetic energy dissipation or cascade rate per unit mass, with dimensions \(L^{2}T^{-3}\), and \(A\) is a dimensionless, closure-dependent coefficient that is not fixed universally and may depend on the filter, grid, scalar, and turbulence closure. Dimensional consistency is immediate: \((L^{2}T^{-3})^{1/3}L^{4/3}=L^{2}T^{-1}\).

This dominance and scaling are conditional on an approximately three-dimensional, locally isotropic inertial range and predominantly local down-gradient transport. Stratification, rotation, boundaries, strong anisotropy, quasi-two-dimensional or mesoscale organization, and nonlocal convection can change the velocity scaling or invalidate a single positive scalar \(D\). In addition, \(\Delta x\) is a useful nominal cut-off; the exact effective cut-off and largest unresolved physical eddy may differ by order-one factors depending on the numerical discretization or filter.

#### trueFalse · Introduction to Geophysical Fluid Dynamics::c47::S2::tf

Determine whether the following statement is true or false, and justify your judgment: For a numerical model that resolves scales only down to its grid scale $\Delta x$, the unresolved turbulent diffusivity is dominated by the shortest unresolved eddies, because they have the fastest fluctuations and therefore produce the largest $\mathring{u}\Delta x$.

**回答／答案**

False. The claim reverses the dependence on eddy scale. Unresolved eddies shorter than $\Delta x$ have slower fluctuating velocities and thus lower diffusivities, so $\mathring{u}\Delta x$ is greatest at the largest unresolved scale. Consequently, unresolved diffusion is dominated by eddies of scale $\Delta x$, giving $D=\mathring{u}(\Delta x)\Delta x=A\epsilon^{1/3}\Delta x^{4/3}$, rather than by the shortest unresolved eddies.

#### singleChoice · Introduction to Geophysical Fluid Dynamics::c47::S2::sc

In a numerical model that resolves motions only down to grid scale $\Delta x$, suppose a scalar concentration varies on scales much larger than $\Delta x$. Which option correctly specifies the continuous turbulent-flux closure and the scaling and dominance of the unresolved diffusivity?

Select the single correct option.

A. $q=+D\,dc/dx$ with $D=\mathring{u}\Delta x=A\epsilon^{1/3}\Delta x^{4/3}$; this predicts up-gradient transport that reinforces the concentration difference.

B. $q=-D\,dc/dx$ with $D=\mathring{u}/\Delta x$; the coefficient has dimension $\mathrm{T}^{-1}$ and receives comparable contributions from all unresolved scales.

C. $q=-D\,dc/dx$ with $D=\mathring{u}\Delta x=A\epsilon^{1/3}\Delta x^{4/3}$; the closure applies when the concentration scale greatly exceeds $\Delta x$, and the largest unresolved eddies dominate.

D. $q=-D\,dc/dx$ with $D=\mathring{u}\Delta x=A\epsilon^{1/3}\Delta x^{2/3}$; the smallest unresolved eddies dominate because they generate the greatest diffusivity.

**回答／答案**

Correct option: C — $q=-D\,dc/dx$ with $D=\mathring{u}\Delta x=A\epsilon^{1/3}\Delta x^{4/3}$; the closure applies when the concentration scale greatly exceeds $\Delta x$, and the largest unresolved eddies dominate.

Option C is correct: when concentration varies much more slowly than individual eddies, net exchange is proportional to the local gradient and is directed down-gradient, so $q=-D\,dc/dx$. The diffusivity is $D=\mathring{u}\Delta x$, with dimension $\mathrm{L}^2\mathrm{T}^{-1}$. Shorter unresolved eddies have smaller velocities and smaller diffusivities, so the largest unresolved scale $\Delta x$ dominates, yielding $D=A\epsilon^{1/3}\Delta x^{4/3}$. A reverses the sign and predicts anti-diffusive up-gradient transport. B has the wrong dimensions for $D$ and incorrectly treats all unresolved scales as equally effective. D gives the wrong scaling exponent and incorrectly asserts that the smallest eddies dominate. When $dc/dx=0$, the net flux vanishes even though turbulent fluctuations continue.

#### multiChoice · Introduction to Geophysical Fluid Dynamics::c47::S2::mc

Consider the closure of turbulent scalar exchange between adjacent cells when the concentration $c$ varies on scales much larger than the unresolved eddy scale $\Delta x$. Let $q$ be the flux in the positive $x$-direction, $\mathring{u}$ a characteristic fluctuating speed, $D$ the turbulent diffusivity, and $\epsilon$ the quantity entering the unresolved-scale scaling. Which of the following statements are correct? Select all correct options.

Select all correct options.

A. When the concentration changes only over scales much larger than $\Delta x$, the net exchange can be approximated by the continuous down-gradient law $q=-D\,dc/dx$.

B. When two adjacent cells have equal concentrations, a nonzero net diffusive flux remains because turbulent fluctuations never cease.

C. The diffusivity $D=\mathring{u}\Delta x$ has dimensions $\mathrm{L}^2\mathrm{T}^{-1}$ and is jointly controlled by the fluctuation speed and the eddy length scale.

D. Among unresolved eddies shorter than $\Delta x$, the smallest eddies dominate $D$, because shorter eddies have faster velocities and therefore larger diffusivities.

E. The largest unresolved scale, the grid scale $\Delta x$, dominates the unresolved diffusivity, with the scaling $D=A\epsilon^{1/3}\Delta x^{4/3}$.

**回答／答案**

Correct options: A, C, E

A — Correct: Under the stated scale separation, discrete intercell exchange can be replaced by a continuous flux law. The sign makes the transport down-gradient, from higher to lower concentration: $q=-D\,dc/dx$ implies that when $dc/dx>0$, $q<0$. B — Incorrect: Although turbulent fluctuations continue, equal concentrations produce equal and opposite transfers, whose net is zero; moreover, the gradient law gives $q=-D(0)=0$. C — Correct: $D=\mathring{u}\Delta x$ is the product of a velocity and a length, so its dimension is $(\mathrm{L}/\mathrm{T})\mathrm{L}=\mathrm{L}^2\mathrm{T}^{-1}$; its magnitude depends on both fluctuating speed and eddy size. D — Incorrect: Shorter unresolved eddies are slower, not faster, and have smaller diffusivities, so they do not dominate. E — Correct: Since $\mathring{u}$ and diffusivity decrease toward shorter unresolved scales, the product $\mathring{u}(d)\,d$ is largest at the grid scale $d=\Delta x$; this yields $D=\mathring{u}(\Delta x)\Delta x=A\epsilon^{1/3}\Delta x^{4/3}$.

#### counterexample · Introduction to Geophysical Fluid Dynamics::c47::S2::ce

Consider a one-dimensional turbulent scalar-transport model whose cells have size $\Delta x$ and whose neighboring cells exchange scalar $c$ through eddies of characteristic speed $\mathring{u}$ and size $\Delta x$. Suppose the concentration field contains significant variations on scales much shorter than $\Delta x$, so that $c$ can change appreciably within a single cell. Approximating the net exchange across a cell face as the continuous law $q=-D\,dc/dx$, explain why the net exchange is controlled by the cell-to-cell concentration difference and gradient, why diffusion is directed from high to low concentration and tends to homogenize the scalar, what happens to the net flux and the turbulent fluctuations when $dc/dx=0$, and what $D$ represents together with its dimensions. Then, for a numerical model that resolves only down to $\Delta x$ and parameterizes all shorter eddies, determine which unresolved scale dominates $D$, and give both $D=\mathring{u}(\Delta x)\Delta x$ and its scaling $D=A\,\varepsilon^{1/3}\Delta x^{4/3}$ in terms of the turbulent rate parameter $\varepsilon$ and a coefficient $A$.

**回答／答案**

Because turbulent eddies exchange fluid in both directions across a cell face, equal concentrations in neighboring cells give equal and opposite gross exchanges that cancel in the net flux. A cell-to-cell concentration difference leaves a residual exchange proportional to the gradient, approximated by the down-gradient law \(q=-D\,dc/dx\) with \(D>0\). Thus scalar moves from high to low concentration, removing it from the high side and adding it to the low side, so diffusion smooths gradients and tends to homogenize the field. When \(dc/dx=0\), the net flux vanishes, although turbulent velocity and scalar fluctuations and equal-and-opposite exchanges continue. The coefficient \(D\) is the turbulent (eddy) diffusivity, not a molecular property; its estimate is \(D\sim\mathring{u}\Delta x\), with dimensions \([D]=\mathrm{L}^{2}\mathrm{T}^{-1}\).

This gradient closure presumes that the resolved concentration changes slowly over the eddy scale. If significant structure occurs inside a cell, \(q=-D\,dc/dx\) is only an effective closure and a subgrid distribution or face reconstruction may be needed. For a model resolving only to \(\Delta x\) and parameterizing all shorter eddies, the largest unresolved scales, of order \(\Delta x\), dominate because eddy velocities and diffusivities decrease toward smaller scales. Hence
\[
D=\mathring{u}(\Delta x)\Delta x,
\qquad
D=A\,\varepsilon^{1/3}\Delta x^{4/3},
\]
where \(\varepsilon\) is the turbulent energy-transfer or dissipation rate parameter, with dimensions \(\mathrm{L}^{2}\mathrm{T}^{-3}\), and \(A\) is a closure coefficient.

### S3 · 三维各向异性扩散通量与有限体积收支

- 解决问题：在水平与垂直网格尺度差异显著的模式中，如何用各向异性扩散率表示三维湍流扩散通量，并由有限体积收支刻画浓度变化？
- 推理步骤：1. 由于 GFD 模式中 $\Delta x\approx\Delta y\gg\Delta z$，水平与垂直方向不能共用同一扩散率；水平方向采用 $\mathcal{A}$，由 $\Delta x$ 与 $\Delta y$ 之间的混合尺度构造，垂直方向采用 $\kappa$，由 $\Delta z$ 构造。；2. 将一维通量推广到三维，写出各分量：$q_x=-\mathcal{A}\,\partial c/\partial x$，$q_y=-\mathcal{A}\,\partial c/\partial y$，$q_z=-\kappa\,\partial c/\partial z$。；3. 取大小为 $dx\,dy\,dz$ 的流体微元，分别用面积 $dy\,dz$、$dx\,dz$、$dx\,dy$ 乘相应方向上的进出口通量差，得到单位时间净输入 $[q_x(x,y,z)-q_x(x+dx,y,z)]dy\,dz+[q_y(x,y,z)-q_y(x,y+dy,z)]dx\,dz+[q_z(x,y,z)-q_z(x,y,z+dz)]dx\,dy$。；4. 该净输入全部用于改变微元内的物质量 $c\,dx\,dy\,dz$，因此有限体积收支为 $\frac{d}{dt}(c\,dx\,dy\,dz)=\text{净输入}$。
- 结论：得到三维各向异性扩散通量 $q_x=-\mathcal{A}c_x$、$q_y=-\mathcal{A}c_y$、$q_z=-\kappa c_z$，以及有限体积浓度收支 $\frac{d}{dt}(c\,dx\,dy\,dz)=\sum_{\text{三方向}}[q_i(\text{入口})-q_i(\text{出口})]$ 对应面积。
- 快速自检：若取 $dx\,dy\,dz$ 的微元且仅 x 方向有 $q_x(x)-q_x(x+dx)=Q>0$，则应净输入 $Q\,dy\,dz$，故 $\frac{d}{dt}(c\,dx\,dy\,dz)=Q\,dy\,dz$；同时 z 向通量必须使用 $\kappa$ 而不是 $\mathcal{A}$。

#### qa · Introduction to Geophysical Fluid Dynamics::c47::S3::qa

In a geophysical fluid dynamics model with horizontal and vertical grid spacings satisfying $\Delta x\approx\Delta y\gg\Delta z$, let $c(x,y,z,t)$ be the concentration of a substance transported by turbulent diffusion, with horizontal eddy diffusivity $\mathcal{A}$ and vertical eddy diffusivity $\kappa$. Carry through the anisotropic-flux and finite-volume balance reasoning: explain how the grid-scale disparity requires distinct diffusivities formed from the appropriate horizontal hybrid and vertical length scales, derive the three components of the diffusive flux vector in terms of gradients of $c$, and, for an elementary fluid volume with sides $dx,dy,dz$, determine the per-time net import and resulting finite-volume budget for the amount of substance inside the volume, including the area multiplying each directional flux difference.

**回答／答案**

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

#### trueFalse · Introduction to Geophysical Fluid Dynamics::c47::S3::tf

Determine whether the following statement is true or false, and justify your judgment: In a geophysical fluid model with $\Delta x\approx\Delta y\gg\Delta z$, an anisotropic diffusion closure may use $\mathcal{A}$ for both horizontal components and the same $\mathcal{A}$ for the vertical component, giving $q_z=-\mathcal{A}\,\partial c/\partial z$, while the finite-volume net import of a $dx\,dy\,dz$ box multiplies the $x$-, $y$-, and $z$-direction flux differences by $dy\,dz$, $dx\,dz$, and $dx\,dy$, respectively.

**回答／答案**

False. Because the horizontal scales satisfy $\Delta x\approx\Delta y\gg\Delta z$, horizontal and vertical diffusion cannot share one diffusivity. The horizontal components use $\mathcal{A}$ constructed from a scale intermediate between $\Delta x$ and $\Delta y$, whereas the vertical component must use $\kappa$ constructed from $\Delta z$, so the correct fluxes are $q_x=-\mathcal{A}\,c_x$, $q_y=-\mathcal{A}\,c_y$, and $q_z=-\kappa\,c_z$. The stated finite-volume face areas are correct, since $x$ faces have area $dy\,dz$, $y$ faces have area $dx\,dz$, and $z$ faces have area $dx\,dy$; the error is assigning $\mathcal{A}$ instead of $\kappa$ to the vertical flux.

#### singleChoice · Introduction to Geophysical Fluid Dynamics::c47::S3::sc

In a geophysical fluid dynamics model whose horizontal grid spacing satisfies $\Delta x \approx \Delta y \gg \Delta z$, which option gives the appropriate three-dimensional anisotropic diffusion fluxes for a concentration field $c(x,y,z,t)$ and the correct net-import balance for a fixed elementary volume $dx\,dy\,dz$?

Select the single correct option.

A. $q_x=-\mathcal{A}\,\partial c/\partial x$, $q_y=-\mathcal{A}\,\partial c/\partial y$, $q_z=-\kappa\,\partial c/\partial z$, and $\frac{d}{dt}(c\,dx\,dy\,dz)=[q_x(x+dx,y,z)-q_x(x,y,z)]\,dy\,dz+[q_y(x,y+dy,z)-q_y(x,y,z)]\,dx\,dz+[q_z(x,y,z+dz)-q_z(x,y,z)]\,dx\,dy$.

B. $q_x=-\kappa\,\partial c/\partial x$, $q_y=-\kappa\,\partial c/\partial y$, $q_z=-\mathcal{A}\,\partial c/\partial z$, and $\frac{d}{dt}(c\,dx\,dy\,dz)=[q_x(x,y,z)-q_x(x+dx,y,z)]\,dy\,dz+[q_y(x,y,z)-q_y(x,y+dy,z)]\,dx\,dz+[q_z(x,y,z)-q_z(x,y,z+dz)]\,dx\,dy$.

C. $q_x=-\mathcal{A}\,\partial c/\partial x$, $q_y=-\mathcal{A}\,\partial c/\partial y$, $q_z=-\kappa\,\partial c/\partial z$, and $\frac{d}{dt}(c\,dx\,dy\,dz)=[q_x(x,y,z)-q_x(x+dx,y,z)]\,dy\,dz+[q_y(x,y,z)-q_y(x,y+dy,z)]\,dx\,dz+[q_z(x,y,z)-q_z(x,y,z+dz)]\,dx\,dy$.

D. $q_x=-\mathcal{A}\,\partial c/\partial x$, $q_y=-\mathcal{A}\,\partial c/\partial y$, $q_z=-\mathcal{A}\,\partial c/\partial z$, and $\frac{d}{dt}(c\,dx\,dy\,dz)=[q_x(x,y,z)-q_x(x+dx,y,z)]\,dy\,dz+[q_y(x,y,z)-q_y(x,y+dy,z)]\,dx\,dz+[q_z(x,y,z)-q_z(x,y,z+dz)]\,dx\,dy$.

**回答／答案**

Correct option: C — $q_x=-\mathcal{A}\,\partial c/\partial x$, $q_y=-\mathcal{A}\,\partial c/\partial y$, $q_z=-\kappa\,\partial c/\partial z$, and $\frac{d}{dt}(c\,dx\,dy\,dz)=[q_x(x,y,z)-q_x(x+dx,y,z)]\,dy\,dz+[q_y(x,y,z)-q_y(x,y+dy,z)]\,dx\,dz+[q_z(x,y,z)-q_z(x,y,z+dz)]\,dx\,dy$.

Because the horizontal and vertical grid scales differ greatly, the horizontal fluxes must use $\mathcal{A}$ while the vertical flux must use the distinct diffusivity $\kappa$. Thus $q_x=-\mathcal{A}c_x$, $q_y=-\mathcal{A}c_y$, and $q_z=-\kappa c_z$. Across a volume $dx\,dy\,dz$, net import in the $x$-direction is incoming minus outgoing flux times the face area, $[q_x(x,y,z)-q_x(x+dx,y,z)]\,dy\,dz$, and analogously for $y$ and $z$. Their sum equals $\frac{d}{dt}(c\,dx\,dy\,dz)$, which is option C. Option A uses correct flux coefficients but reverses every flux difference, giving net export rather than net import. Option B interchanges the horizontal and vertical diffusivities, contrary to the anisotropic grid scales. Option D incorrectly applies the horizontal coefficient $\mathcal{A}$ to the vertical flux instead of $\kappa$.

#### multiChoice · Introduction to Geophysical Fluid Dynamics::c47::S3::mc

In a geophysical fluid dynamics model whose horizontal grid spacing satisfies $\Delta x \approx \Delta y \gg \Delta z$, turbulent diffusion of a scalar concentration $c(x,y,z,t)$ is represented with anisotropic diffusivities and a finite-volume balance. Which of the following statements are correct? Select all that apply.

Select all correct options.

A. Horizontal fluxes use a diffusivity $\mathcal{A}$ constructed from horizontal or hybrid horizontal length scales, whereas the vertical flux uses a distinct diffusivity $\kappa$ constructed from $\Delta z$.

B. Because the flux law has the same gradient form in every direction, a single diffusivity can be used for the $x$, $y$, and $z$ directions even when $\Delta z$ is much smaller than $\Delta x$ and $\Delta y$.

C. The three flux components are $q_x=-\mathcal{A}\,\partial c/\partial x$, $q_y=-\mathcal{A}\,\partial c/\partial y$, and $q_z=-\kappa\,\partial c/\partial z$.

D. For a volume $dx\,dy\,dz$, the $x$-direction net import per unit time is $[q_x(x,y,z)-q_x(x+dx,y,z)]\,dy\,dz$, with analogous $y$ and $z$ terms using areas $dx\,dz$ and $dx\,dy$, respectively.

E. A positive $x$-direction net import $[q_x(x,y,z)-q_x(x+dx,y,z)]\,dy\,dz$ decreases the amount $c\,dx\,dy\,dz$ inside the volume.

**回答／答案**

Correct options: A, C, D

A is correct: when $\Delta x \approx \Delta y \gg \Delta z$, the contrasting grid scales require two diffusivities, with $\mathcal{A}$ for the horizontal directions and $\kappa$ for the vertical direction. B is incorrect because anisotropic grid scales prevent using one diffusivity for all three directions; the horizontal and vertical coefficients must be distinguished. C is correct: the anisotropic flux law assigns $\mathcal{A}$ to both horizontal gradients and $\kappa$ to the vertical gradient. D is correct: each directional flux difference is multiplied by the area normal to that direction, namely $dy\,dz$, $dx\,dz$, and $dx\,dy$. E is incorrect because net import increases, rather than decreases, the amount $c\,dx\,dy\,dz$; the finite-volume balance is $\frac{d}{dt}(c\,dx\,dy\,dz)=\text{net import}$.

#### counterexample · Introduction to Geophysical Fluid Dynamics::c47::S3::ce

In a geophysical fluid dynamics model with grid spacings $\Delta x\approx\Delta y\gg\Delta z$, consider the turbulent diffusion of a substance with concentration $c(x,y,z,t)$. In the three-dimensional down-gradient parameterization, the length scale $\Delta z$ is used to construct the coefficient multiplying the $x$ and $y$ concentration gradients, while a length scale hybrid between $\Delta x$ and $\Delta y$ constructs the coefficient multiplying the $z$ gradient. Carrying this parameterization through, write the three diffusive flux components $q_x,q_y,q_z$, then determine for a fixed elementary volume $dx\,dy\,dz$ the per-time net diffusive import and the resulting finite-volume budget for $c\,dx\,dy\,dz$, including the area factor multiplying each directional flux difference.

**回答／答案**

For \(\Delta x\approx \Delta y\gg \Delta z\), the vertical grid scale \(\Delta z\) constructs the vertical diffusivity \(\kappa\), which multiplies the vertical concentration gradient. The horizontal diffusivity \(\mathcal A\), constructed from a length scale hybrid between \(\Delta x\) and \(\Delta y\), multiplies both horizontal gradients. Thus the reversed assignment should be corrected accordingly.

The down-gradient diffusive fluxes are
\[
q_x=-\mathcal A\,\frac{\partial c}{\partial x},\qquad
q_y=-\mathcal A\,\frac{\partial c}{\partial y},\qquad
q_z=-\kappa\,\frac{\partial c}{\partial z},
\]
or equivalently
\[
\mathbf q=-\operatorname{diag}(\mathcal A,\mathcal A,\kappa)\,\nabla c .
\]
Here \(q_i\) is the substance flux in the positive coordinate direction, with dimensions of concentration times velocity, provided \(c\) is substance amount per unit volume and the diffusivities have dimensions of length squared per time. For nonnegative diffusivity, the minus signs give transport from higher to lower concentration.

For a fixed, coordinate-aligned elementary volume \(dx\,dy\,dz\), the face areas perpendicular to the \(x\), \(y\), and \(z\) fluxes are \(dy\,dz\), \(dx\,dz\), and \(dx\,dy\), respectively. The per-time net diffusive import is
\[
\begin{aligned}
\text{Net import}={}&
\bigl[q_x(x,y,z)-q_x(x+dx,y,z)\bigr]\,dy\,dz\\
&+\bigl[q_y(x,y,z)-q_y(x,y+dy,z)\bigr]\,dx\,dz\\
&+\bigl[q_z(x,y,z)-q_z(x,y,z+dz)\bigr]\,dx\,dy .
\end{aligned}
\]
Each difference is the flux entering through the lower-coordinate face minus that leaving through the upper-coordinate face; hence positive net import raises the amount in the cell. A negative result denotes net diffusive export through the faces, not an internal sink.

The corresponding finite-volume budget is therefore
\[
\boxed{
\begin{aligned}
\frac{d}{dt}\bigl(c\,dx\,dy\,dz\bigr)
={}&
\bigl[q_x(x,y,z)-q_x(x+dx,y,z)\bigr]\,dy\,dz\\
&+\bigl[q_y(x,y,z)-q_y(x,y+dy,z)\bigr]\,dx\,dz\\
&+\bigl[q_z(x,y,z)-q_z(x,y,z+dz)\bigr]\,dx\,dy .
\end{aligned}}
\]
This is the diffusive balance for \(c\) interpreted as amount per unit volume in a fixed Eulerian cell; advection, density variation, internal sources or sinks, and boundary exchanges would require additional terms unless separately included.

In the smooth, fixed-cell continuum limit, the balance becomes
\[
\frac{\partial c}{\partial t}
=-\nabla\!\cdot\mathbf q
=\frac{\partial}{\partial x}\!\left(\mathcal A\frac{\partial c}{\partial x}\right)
+\frac{\partial}{\partial y}\!\left(\mathcal A\frac{\partial c}{\partial y}\right)
+\frac{\partial}{\partial z}\!\left(\kappa\frac{\partial c}{\partial z}\right).
\]
The diffusivities must remain inside the spatial derivatives when they vary spatially or with the flow. Only if \(\mathcal A\) and \(\kappa\) are approximately uniform does this reduce to
\[
\frac{\partial c}{\partial t}
=\mathcal A\left(\frac{\partial^2 c}{\partial x^2}
+\frac{\partial^2 c}{\partial y^2}\right)
+\kappa\frac{\partial^2 c}{\partial z^2}.
\]
The finite-volume form holds directly at discrete faces; the differential form additionally assumes sufficient smoothness and a well-defined continuum limit.

### S4 · 由三维扩散守恒收束到一维无通量模型

- 解决问题：如何从控制体的通量守恒取连续极限，导出一般三维扩散方程，并将其简化为适合数值离散的一维垂向扩散问题？
- 推理步骤：1. 让控制体体积趋于无穷小，通量收支的连续极限给出局部守恒式：$\partial c/\partial t=-\partial q_x/\partial x-\partial q_y/\partial y-\partial q_z/\partial z$。；2. 将各通量分量替换为式（5.13）的扩散通量表达，得到含水平涡扩散系数 $\mathcal A$ 与垂向涡扩散系数 $\kappa$ 的各向异性扩散方程。；3. 进入一维数值方案后，选取水平均质、包含污染物或示踪物且上下边界均不发生交换的垂向柱体作为原型系统。；4. 进一步暂取垂向扩散系数 $\kappa$ 为常数，控制方程简化为 $\partial c/\partial t=\kappa\,\partial^2c/\partial z^2$。；5. 在厚度为 $h$ 的域上施加两端无通量条件：$q_z=-\kappa\,\partial c/\partial z=0$ 于 $z=0$ 和 $z=h$。
- 结论：得到一般三维扩散方程（5.15），并收束为一维常系数问题（5.16）及其上下边界无通量条件（5.17），作为后续数值离散的原型方程。
- 快速自检：取均匀浓度场 $c=\mathrm{const}$，则 $\partial c/\partial t=\kappa\,\partial^2c/\partial z^2=0$，且两端 $q_z=-\kappa\,\partial c/\partial z=0$，满足该一维方程与无通量边界条件。

#### qa · Introduction to Geophysical Fluid Dynamics::c47::S4::qa

Consider a tracer concentration $c(x,y,z,t)$ with diffusive flux components $q_x=-\mathcal{A}\,\partial c/\partial x$, $q_y=-\mathcal{A}\,\partial c/\partial y$, and $q_z=-\kappa\,\partial c/\partial z$, where $\mathcal{A}$ and $\kappa$ are the horizontal and vertical eddy diffusivities. Taking the infinitesimal-volume limit of a conservative control-volume flux budget, derive the local conservation statement and then the general anisotropic three-dimensional diffusion equation for $c$. Next, consider a horizontally homogeneous vertical domain $0\le z\le h$ containing a pollutant or tracer, with no exchange across either boundary and with $\kappa$ treated as constant; reduce the equation to the corresponding one-dimensional problem and state its boundary conditions. Explain the assumptions that justify the reductions.

**回答／答案**

For a fixed control volume \(V\) bounded by a surface \(S\) with outward unit normal \(\mathbf n\), conservation of a dissolved tracer in the absence of internal sources or sinks requires

\[
\frac{d}{dt}\int_V c\,dV=-\oint_S \mathbf q\cdot\mathbf n\,dS,
\qquad 
\mathbf q=(q_x,q_y,q_z).
\]

The divergence theorem gives

\[
\int_V\left(\frac{\partial c}{\partial t}+\nabla\cdot\mathbf q\right)dV=0.
\]

Because this holds for an arbitrary control volume and for sufficiently smooth fields, localization yields the pointwise conservation statement

\[
\frac{\partial c}{\partial t}
=-\nabla\cdot\mathbf q
=-\frac{\partial q_x}{\partial x}
-\frac{\partial q_y}{\partial y}
-\frac{\partial q_z}{\partial z}.
\]

The specified down-gradient eddy-diffusive fluxes are

\[
q_x=-\mathcal A\frac{\partial c}{\partial x},\qquad
q_y=-\mathcal A\frac{\partial c}{\partial y},\qquad
q_z=-\kappa\frac{\partial c}{\partial z},
\]

where \(\mathcal A\) is the horizontal and \(\kappa\) the vertical eddy diffusivity; physically, both are nonnegative. Substitution into the conservation statement gives the general diffusion equation

\[
\frac{\partial c}{\partial t}
=
\frac{\partial}{\partial x}\left(\mathcal A\frac{\partial c}{\partial x}\right)
+\frac{\partial}{\partial y}\left(\mathcal A\frac{\partial c}{\partial y}\right)
+\frac{\partial}{\partial z}\left(\kappa\frac{\partial c}{\partial z}\right).
\]

This is a diagonal anisotropic eddy-diffusivity closure: diffusion is isotropic in the horizontal plane, with equal coefficient \(\mathcal A\) in \(x\) and \(y\), but the vertical coefficient \(\kappa\) may differ; no cross-gradient diffusivities appear. If \(\mathcal A\) or \(\kappa\) varies spatially, it must remain inside the corresponding derivative. The displayed balance is conservative and diffusion-only; it does not include mean advection, reactions, or volume sources and sinks.

For a horizontally homogeneous tracer field, \(c=c(z,t)\), so both horizontal derivatives vanish and the equation reduces to

\[
\frac{\partial c}{\partial t}
=\frac{\partial}{\partial z}\left(\kappa\frac{\partial c}{\partial z}\right).
\]

Taking \(\kappa\) as spatially and temporally constant gives the one-dimensional vertical diffusion equation

\[
\boxed{\frac{\partial c}{\partial t}
=\kappa\frac{\partial^2 c}{\partial z^2}},
\qquad 0\le z\le h .
\]

No exchange across either boundary means that the normal diffusive flux vanishes there. Since the vertical flux is \(q_z=-\kappa\,\partial c/\partial z\),

\[
q_z(0,t)=-\kappa\left.\frac{\partial c}{\partial z}\right|_{z=0}=0,
\qquad
q_z(h,t)=-\kappa\left.\frac{\partial c}{\partial z}\right|_{z=h}=0.
\]

For \(\kappa>0\), these are equivalent to homogeneous Neumann conditions,

\[
\left.\frac{\partial c}{\partial z}\right|_{z=0}=0,
\qquad
\left.\frac{\partial c}{\partial z}\right|_{z=h}=0.
\]

They prescribe zero normal gradient, not zero concentration. With these conditions,

\[
\frac{d}{dt}\int_0^h c(z,t)\,dz
=\kappa\left[
\frac{\partial c}{\partial z}(h,t)
-\frac{\partial c}{\partial z}(0,t)
\right]=0,
\]

so the total tracer amount in the column is conserved; a spatially uniform concentration is admissible as a steady state. The reductions require horizontal homogeneity, conservative diffusion-only transport with no mean vertical flow or internal sources/sinks, constant vertical diffusivity, and impermeable upper and lower boundaries. Although the governing equation and boundary conditions are fully specified, an additional initial field \(c(z,0)\) is required to select a unique transient solution.

#### trueFalse · Introduction to Geophysical Fluid Dynamics::c47::S4::tf

Determine whether the following statement is true or false, and justify your judgment: In the prototype one-dimensional diffusion problem for a horizontally homogeneous layer with constant vertical diffusivity $\kappa$, imposing no exchange through the bottom and top at $z=0$ and $z=h$ means that the concentration must vanish at both boundaries, i.e. $c(0,t)=c(h,t)=0$.

**回答／答案**

False. With horizontally homogeneous conditions and constant $\kappa$, the equation is $\partial c/\partial t=\kappa\,\partial^2c/\partial z^2$. No exchange across either boundary requires zero vertical flux, $q_z=-\kappa\,\partial c/\partial z=0$, so the correct condition is the Neumann condition $\partial c/\partial z=0$ at $z=0$ and $z=h$, not $c=0$. A nonzero uniform concentration satisfies both the equation and these zero-gradient boundary conditions.

#### singleChoice · Introduction to Geophysical Fluid Dynamics::c47::S4::sc

After substituting the eddy-diffusive flux expressions into the local scalar-conservation equation, consider a horizontally homogeneous domain of thickness $h$ in which the vertical eddy diffusivity $\kappa$ is constant and there is no exchange through the boundaries at $z=0$ and $z=h$. Which evolution equation and boundary conditions describe this reduced model?

Select the single correct option.

A. $\dfrac{\partial c}{\partial t}=\kappa\dfrac{\partial^{2}c}{\partial z^{2}}$ for $0<z<h$, with $c(0,t)=c(h,t)=0$.

B. $\dfrac{\partial c}{\partial t}=\kappa\dfrac{\partial^{2}c}{\partial z^{2}}$ for $0<z<h$, with $-\kappa\dfrac{\partial c}{\partial z}=0$ at $z=0$ and $z=h$.

C. $\dfrac{\partial c}{\partial t}=\mathcal{A}\left(\dfrac{\partial^{2}c}{\partial x^{2}}+\dfrac{\partial^{2}c}{\partial y^{2}}\right)+\kappa\dfrac{\partial^{2}c}{\partial z^{2}}$ for $0<z<h$, with $\dfrac{\partial c}{\partial z}=0$ at $z=0,h$.

D. $\dfrac{\partial c}{\partial t}=-\kappa\dfrac{\partial^{2}c}{\partial z^{2}}$ for $0<z<h$, with $-\kappa\dfrac{\partial c}{\partial z}=0$ at $z=0$ and $z=h$.

**回答／答案**

Correct option: B — $\dfrac{\partial c}{\partial t}=\kappa\dfrac{\partial^{2}c}{\partial z^{2}}$ for $0<z<h$, with $-\kappa\dfrac{\partial c}{\partial z}=0$ at $z=0$ and $z=h$.

Local conservation gives $\partial c/\partial t=-\nabla\!\cdot\mathbf q$. With the diffusive flux having the form $\mathbf q=-\mathcal A(\partial_x c,\partial_y c)-\kappa\,\partial_z c\,\mathbf e_z$, substitution yields positive diffusion terms. Horizontal homogeneity eliminates the $x$ and $y$ derivatives, and constant $\kappa$ gives $\partial c/\partial t=\kappa\,\partial^{2}c/\partial z^{2}$. No exchange at $z=0,h$ requires zero vertical flux, $q_z=-\kappa\,\partial c/\partial z=0$, hence zero normal derivative rather than prescribed concentration. Option A wrongly imposes absorbing Dirichlet boundaries; option C retains horizontal dependence, contradicting horizontal homogeneity; option D has the wrong sign, producing anti-diffusion rather than conservative forward diffusion.

#### multiChoice · Introduction to Geophysical Fluid Dynamics::c47::S4::mc

Consider a scalar concentration $c(x,y,z,t)$ governed by a control-volume flux balance, with anisotropic diffusive flux components $q_x=-A∂c/∂x$, $q_y=-A∂c/∂y$, and $q_z=-κ∂c/∂z$, where $A$ and $κ$ denote horizontal and vertical eddy diffusivities. A one-dimensional prototype is then formed for a horizontally homogeneous column of thickness $h$, with no exchange through $z=0$ or $z=h$ and with $κ$ temporarily treated as constant. Which statements are correct? Select all correct options.

Select all correct options.

A. In the infinitesimal-volume limit, the flux balance gives the local conservation equation $∂c/∂t=-∂q_x/∂x-∂q_y/∂y-∂q_z/∂z$ before the diffusive flux expressions are inserted.

B. Substituting the diffusive flux expressions yields $∂c/∂t=∂(A∂c/∂x)/∂x+∂(A∂c/∂y)/∂y+∂(κ∂c/∂z)/∂z$, distinguishing the horizontal diffusivity $A$ from the vertical diffusivity $κ$.

C. For a horizontally homogeneous column, constant $κ$, and zero flux at both ends, the problem reduces to $∂c/∂t=κ∂^2c/∂z^2$ on $0<z<h$ with $∂c/∂z=0$ at $z=0$ and $z=h$.

D. The no-flux conditions at $z=0$ and $z=h$ are equivalent to imposing $c(0,t)=c(h,t)=0$, because zero boundary concentration always prevents diffusive exchange.

E. If $κ$ is allowed to depend on $z$, the constant-coefficient form $∂c/∂t=κ(z)∂^2c/∂z^2$ remains exact, since $κ$ simply multiplies the second derivative.

**回答／答案**

Correct options: A, B, C

A is correct: taking the control volume to infinitesimal size gives the divergence form $∂c/∂t=-∇·q$, written componentwise. B is correct: inserting $q_x=-A∂c/∂x$, $q_y=-A∂c/∂y$, and $q_z=-κ∂c/∂z$ reverses the minus signs and produces the stated anisotropic diffusion equation. C is correct: horizontal homogeneity eliminates the $x$ and $y$ derivatives; constant $κ$ then gives $∂c/∂t=κ∂^2c/∂z^2$, while $q_z=0$ is equivalent to $∂c/∂z=0$ at both boundaries. D is incorrect: no flux constrains the normal derivative, not the concentration value; for example, any spatially uniform nonzero concentration has zero flux but does not satisfy $c=0$ at the boundaries, whereas $c=0$ at a boundary does not force the derivative to vanish. E is incorrect: for $z$-dependent $κ$, conservation gives $∂_z(κ(z)∂_z c)=κ(z)c_{zz}+κ'(z)c_z$, so the derivative acts on $κ$ as well; the displayed form is valid only when $κ$ is constant (or in a special cancellation not generally present).

#### counterexample · Introduction to Geophysical Fluid Dynamics::c47::S4::ce

Consider a tracer concentration $c(x,y,z,t)$ in a horizontally homogeneous vertical column $0\le z\le h$. Its horizontal eddy-diffusive fluxes are $q_x=-\mathcal A\,\partial c/\partial x$ and $q_y=-\mathcal A\,\partial c/\partial y$, while its vertical eddy flux is specified by $q_z=+\kappa\,\partial c/\partial z$, where $\mathcal A>0$ and $\kappa>0$ are the horizontal and vertical eddy diffusivities. Starting from the conservative control-volume flux balance for a substance with no sources or sinks, take the infinitesimal-volume limit to obtain the local conservation statement and the resulting three-dimensional equation. Then impose horizontal homogeneity, take the vertical diffusivity to be constant, and assume there is no exchange of tracer across either the bottom or the top of the domain. Reduce the equation to one dimension, state the boundary conditions, and determine how a small initial perturbation $\delta c(z,0)=\varepsilon\cos(\pi z/h)$ around a uniform concentration evolves in time. Does its amplitude decay or grow, and at what rate?

**回答／答案**

For a control volume with no internal sources or sinks, tracer conservation requires that the rate of increase inside the volume equal the net inward flux:
\[
\frac{d}{dt}\int_V c\,dV+\oint_{\partial V}\mathbf q\cdot\mathbf n\,dS=0,
\]
where \(\mathbf n\) is the outward unit normal. In the infinitesimal-volume limit, with sufficiently smooth fields,
\[
\frac{\partial c}{\partial t}
+\frac{\partial q_x}{\partial x}
+\frac{\partial q_y}{\partial y}
+\frac{\partial q_z}{\partial z}=0.
\]
Thus the local conservative statement is
\[
\frac{\partial c}{\partial t}=-\nabla\cdot\mathbf q.
\]

For the flux components,
\[
q_x=-\mathcal A\frac{\partial c}{\partial x},\qquad
q_y=-\mathcal A\frac{\partial c}{\partial y},\qquad
q_z=+\kappa\frac{\partial c}{\partial z},
\]
the literal three-dimensional equation is
\[
\frac{\partial c}{\partial t}
=\frac{\partial}{\partial x}\!\left(\mathcal A\frac{\partial c}{\partial x}\right)
+\frac{\partial}{\partial y}\!\left(\mathcal A\frac{\partial c}{\partial y}\right)
-\frac{\partial}{\partial z}\!\left(\kappa\frac{\partial c}{\partial z}\right).
\]
The negative vertical term follows specifically from the plus sign in \(q_z\). Under the usual down-gradient diffusion closure, the vertical flux is instead
\[
q_z=-\kappa\frac{\partial c}{\partial z},
\]
which gives
\[
\frac{\partial c}{\partial t}
=\frac{\partial}{\partial x}\!\left(\mathcal A\frac{\partial c}{\partial x}\right)
+\frac{\partial}{\partial y}\!\left(\mathcal A\frac{\partial c}{\partial y}\right)
+\frac{\partial}{\partial z}\!\left(\kappa\frac{\partial c}{\partial z}\right).
\]
With positive diffusivities, this is ordinary anisotropic diffusion; the literal positive-gradient vertical flux is up-gradient and therefore anti-diffusive.

Horizontal homogeneity eliminates the horizontal derivatives. Taking \(\kappa\) constant leaves, for the literal sign,
\[
\frac{\partial c}{\partial t}
=-\kappa\frac{\partial^2 c}{\partial z^2},
\]
whereas the physically valid down-gradient closure gives
\[
\frac{\partial c}{\partial t}
=\kappa\frac{\partial^2 c}{\partial z^2}.
\]
No exchange at the bottom \(z=0\) or top \(z=h\) requires \(q_z=0\) at both boundaries. Because \(\kappa>0\), either sign for \(q_z\) gives the Neumann conditions
\[
\left.\frac{\partial c}{\partial z}\right|_{z=0}=0,
\qquad
\left.\frac{\partial c}{\partial z}\right|_{z=h}=0.
\]

Write the concentration as a uniform background plus the perturbation,
\[
c(z,t)=c_0+\delta c(z,t),\qquad
\delta c(z,0)=\varepsilon\cos\!\left(\frac{\pi z}{h}\right).
\]
The uniform background is stationary, and the perturbation satisfies both boundary conditions because its derivative,
\[
-\frac{\varepsilon\pi}{h}\sin\!\left(\frac{\pi z}{h}\right),
\]
vanishes at \(z=0\) and \(z=h\). Since
\[
\frac{\partial^2}{\partial z^2}\cos\!\left(\frac{\pi z}{h}\right)
=-\left(\frac{\pi}{h}\right)^2
\cos\!\left(\frac{\pi z}{h}\right),
\]
the two sign conventions produce opposite evolutions:

- **Physically valid down-gradient diffusion:**
  \[
  \delta c(z,t)
  =\varepsilon\exp\!\left(-\frac{\kappa\pi^2}{h^2}t\right)
  \cos\!\left(\frac{\pi z}{h}\right).
  \]
  The amplitude decays exponentially at the rate
  \[
  \lambda=\frac{\kappa\pi^2}{h^2},
  \]
  with e-folding time \(\tau=\lambda^{-1}=h^2/(\kappa\pi^2)\).

- **Literal positive-gradient vertical flux \(q_z=+\kappa\,\partial c/\partial z\):**
  \[
  \delta c(z,t)
  =\varepsilon\exp\!\left(+\frac{\kappa\pi^2}{h^2}t\right)
  \cos\!\left(\frac{\pi z}{h}\right).
  \]
  Formally, its amplitude grows exponentially with growth rate
  \[
  \lambda=\frac{\kappa\pi^2}{h^2}>0.
  \]

The literal growing solution is not physically admissible passive-tracer diffusion: \(\partial c/\partial t=-\kappa\partial^2c/\partial z^2\) is the backward heat or anti-diffusion equation. Higher-wavenumber perturbations grow as \(\kappa n^2\pi^2/h^2\), rendering the initial-value problem ill-posed for general data, and sufficiently sustained growth around a finite background can make \(c\) negative. A small initial \(\varepsilon\) delays but does not remove these defects. If the plus sign was unintended, the correct conclusion is exponential decay at \(\kappa\pi^2/h^2\).

Finally, in either sign convention the impermeable boundaries imply
\[
\frac{d}{dt}\int_0^h c(z,t)\,dz=0.
\]
Hence the depth-integrated tracer amount and the spatially uniform mode are conserved; the cosine mode has zero domain mean, so its nonzero amplitude either decays under physical diffusion or grows formally under the anti-diffusive sign without changing the integral.

### S5 · 余弦初值精确解与半离散格式

- 解决问题：如何为带常数叠加余弦初值的一维无通量扩散问题给出精确衰减解，并据此建立空间中心差分的半离散数值方案？
- 推理步骤：1. 先规定初值：$c(z,0)=C_0+C_1\cos(j\pi z/h)$，其中 $C_1\le C_0$ 且 $j$ 为整数。；2. 构造候选解 $c=C_0+C_1\cos(j\pi z/h)\exp(-j^2\pi^2\kappa t/h^2)$，并验证它同时满足扩散方程、两端边界条件和初值，因而就是精确解。；3. 由耗散性解释该解：非恒定部分按指数衰减，且扩散系数 $\kappa$ 越大或模态阶数 $j$ 越高，衰减越快。；4. 为数值求解采用 Neumann 边界处理：端点网格点不放在边界上，而放在边界外侧作为幽灵点，取 $z_k=(k-3/2)\Delta z$（$k=1,\dots,m$）、$\Delta z=h/(m-2)$，首末幽灵点距边界 $\Delta z/2$。；5. 对二阶空间导采用三点中心差分且暂不进行时间离散，得到内部节点 $k=2,\dots,m-1$ 的半离散方程 $\frac{\partial \tilde c_k}{\partial t}=\frac{\kappa}{\Delta z^2}(\tilde c_{k+1}-2\tilde c_k+\tilde c_{k-1})$。
- 结论：得到该初边值问题的精确解 $c=C_0+C_1\cos(j\pi z/h)\exp(-j^2\pi^2\kappa t/h^2)$，以及带两端幽灵点的空间半离散方程组 $\frac{\partial \tilde c_k}{\partial t}=\frac{\kappa}{\Delta z^2}(\tilde c_{k+1}-2\tilde c_k+\tilde c_{k-1})$（$k=2,\dots,m-1$）。
- 快速自检：若 $j$ 加倍，指数中的 $j^2$ 变为四倍，衰减明显加快；若有 $m$ 个网格点，则内部更新节点为 $m-2$ 个，且 $\Delta z=h/(m-2)$。

#### qa · Introduction to Geophysical Fluid Dynamics::c47::S5::qa

On a slab $0\le z\le h$, suppose a field $c(z,t)$ obeys the one-dimensional diffusion equation $\partial c/\partial t=\kappa\,\partial^{2}c/\partial z^{2}$ with constant diffusivity $\kappa>0$ and zero-flux ends, $\partial c/\partial z=0$ at $z=0$ and $z=h$. Take the initial condition $c(z,0)=C_{0}+C_{1}\cos(j\pi z/h)$, where $C_{0}$ and $C_{1}$ are constants with $C_{1}\le C_{0}$, and $j$ is an integer. Determine the exact solution satisfying the equation, both boundary conditions, and the initial condition, and explain how the attenuation of its nonconstant portion depends on $\kappa$ and $j$. Then, to construct a numerical approximation, use $m$ grid points including two ghost points located $\Delta z/2$ outside the boundaries, with $z_k=(k-3/2)\Delta z$ for $k=1,\ldots,m$ and $\Delta z=h/(m-2)$. Apply a three-point centered finite difference to the second spatial derivative without discretizing time, and derive the resulting semi-discrete equations for the interior grid nodes, identifying which nodes are updated.

**回答／答案**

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

#### trueFalse · Introduction to Geophysical Fluid Dynamics::c47::S5::tf

Determine whether the following statement is true or false, and justify your judgment: For the one-dimensional diffusion problem with initial condition $c(z,0)=C_0+C_1\cos(j\pi z/h)$ ($C_1\le C_0$, integer $j$) and zero-flux boundary conditions at both ends, the nonconstant part of the exact solution decays as $\exp(-j^2\pi^2\kappa t/h^2)$, so doubling $j$ quadruples the exponential attenuation rate.

**回答／答案**

True. The candidate solution $c=C_0+C_1\cos(j\pi z/h)\exp(-j^2\pi^2\kappa t/h^2)$ satisfies the diffusion equation, both zero-flux boundary conditions, and the prescribed initial condition, so it is the exact solution. Its time-dependent cosine contribution therefore has attenuation factor $\exp(-j^2\pi^2\kappa t/h^2)$. Replacing $j$ by $2j$ changes the exponent coefficient from $j^2$ to $(2j)^2=4j^2$, quadrupling the attenuation rate while leaving the constant $C_0$ unchanged.

#### singleChoice · Introduction to Geophysical Fluid Dynamics::c47::S5::sc

Consider one-dimensional diffusion $c_t=\kappa c_{zz}$ on $0<z<h$ with no-flux conditions at both ends and initial condition $c(z,0)=C_0+C_1\cos(j\pi z/h)$, where $C_1\leq C_0$ and $j$ is an integer. Numerical nodes are placed at $z_k=(k-3/2)\Delta z$ for $k=1,\ldots,m$, so that the first and last nodes are ghost points outside the domain. Before any time discretization, which combined statement correctly gives both the exact solution and the centered spatial semi-discrete update for the physical interior unknowns?

Select the single correct option.

A. $c=C_0+C_1\cos(j\pi z/h)\exp[-j^2\pi^2\kappa t/h^2]$; $\Delta z=h/(m-2)$ and $\partial_t\tilde c_k=(\kappa/\Delta z^2)(\tilde c_{k+1}-2\tilde c_k+\tilde c_{k-1})$ for $k=1,\ldots,m$.

B. $c=C_0+C_1\cos(j\pi z/h)\exp[-j^2\pi^2\kappa t/h^2]$; $\Delta z=h/(m-2)$ and $\partial_t\tilde c_k=(\kappa/\Delta z^2)(\tilde c_{k+1}-2\tilde c_k+\tilde c_{k-1})$ for $k=2,\ldots,m-1$.

C. $c=C_0+C_1\cos(j\pi z/h)\exp[-j^2\pi\kappa t/h^2]$; $\Delta z=h/(m-2)$ and $\partial_t\tilde c_k=(\kappa/\Delta z^2)(\tilde c_{k+1}-2\tilde c_k+\tilde c_{k-1})$ for $k=2,\ldots,m-1$.

D. $c=C_0+C_1\cos(j\pi z/h)\exp[-j^2\pi^2\kappa t/h^2]$; $\Delta z=h/m$ and $\partial_t\tilde c_k=(\kappa/\Delta z^2)(\tilde c_{k+1}-2\tilde c_k+\tilde c_{k-1})$ for $k=2,\ldots,m-1$.

**回答／答案**

Correct option: B — $c=C_0+C_1\cos(j\pi z/h)\exp[-j^2\pi^2\kappa t/h^2]$; $\Delta z=h/(m-2)$ and $\partial_t\tilde c_k=(\kappa/\Delta z^2)(\tilde c_{k+1}-2\tilde c_k+\tilde c_{k-1})$ for $k=2,\ldots,m-1$.

B is correct. Taking two spatial derivatives of the cosine mode multiplies it by $-(j\pi/h)^2$, so the separation constant in $c_t=\kappa c_{zz}$ is $-j^2\pi^2\kappa/h^2$. The integer $j$ makes the derivative vanish at both endpoints, and the form returns the prescribed initial condition at $t=0$. With $m$ nodes including one ghost point outside each boundary, the spacing between adjacent nodes is $\Delta z=h/(m-2)$; the centered scheme is imposed at physical interior nodes $k=2,\ldots,m-1$. A incorrectly includes the two ghost nodes among the updated physical unknowns. C omits one factor of $\pi$ in the exponent, so it does not satisfy the stated diffusion equation. D uses $\Delta z=h/m$, which is inconsistent with $m$ total nodes and two exterior ghost points whose spacing spans the domain length $h=(m-2)\Delta z$.

#### multiChoice · Introduction to Geophysical Fluid Dynamics::c47::S5::mc

Consider the one-dimensional diffusion problem $\partial c/\partial t=\kappa\,\partial^2 c/\partial z^2$ on $0<z<h$ with no-flux (Neumann) conditions $\partial c/\partial z=0$ at both ends and initial condition $c(z,0)=C_0+C_1\cos(j\pi z/h)$, where $C_1\le C_0$ and $j$ is an integer. Which of the following statements are correct? Select all correct options.

Select all correct options.

A. An exact solution is $c(z,t)=C_0+C_1\cos(j\pi z/h)\exp\!\left(-j^2\pi^2\kappa t/h^2\right)$, which satisfies the diffusion equation, both Neumann boundary conditions, and the prescribed initial condition.

B. At fixed $z,t,\kappa$ and $h$, doubling $j$ doubles the exponential attenuation rate of the nonconstant component.

C. Using $m$ grid points with $\Delta z=h/(m-2)$ and $z_k=(k-3/2)\Delta z$ for $k=1,\dots,m$ places the first and last points outside the boundaries by $\Delta z/2$, as ghost points, while $k=2,\dots,m-1$ are the interior nodes.

D. Before any time discretization, the three-point centered spatial approximation gives $\partial\tilde c_k/\partial t=(\kappa/\Delta z^2)(\tilde c_{k+1}-2\tilde c_k+\tilde c_{k-1})$ for $k=2,\dots,m-1$.

E. The semi-discrete centered-difference equation can be imposed for every $k=1,\dots,m$, including the two ghost points, without any additional boundary closure conditions.

**回答／答案**

Correct options: A, C, D

A is correct: differentiating the proposed form gives $\partial c/\partial t=-(j^2\pi^2\kappa/h^2)(c-C_0)$ and $\kappa\partial^2 c/\partial z^2=-(j^2\pi^2\kappa/h^2)(c-C_0)$; its spatial derivative is proportional to $\sin(j\pi z/h)$, which vanishes at $z=0$ and $z=h$, and setting $t=0$ recovers the initial condition. B is false: the attenuation rate is proportional to $j^2$, so doubling $j$ multiplies the rate by four, not two. C is correct: $z_1=-\Delta z/2$ and $z_m=h+\Delta z/2$, so the end points are ghost points just outside the boundaries, and the $m-2$ remaining points are the interior nodes. D is correct: the stated second-order centered approximation is applied only to internal nodes $k=2,\dots,m-1$, and the time derivative remains continuous because no temporal scheme has yet been applied. E is false: the equation is not imposed on the ghost points themselves; the Neumann boundaries require closure relations (obtained by centered boundary differences), which determine the ghost-point values in terms of neighboring interior values.

#### counterexample · Introduction to Geophysical Fluid Dynamics::c47::S5::ce

On a slab $0\le z\le h$, suppose a field $c(z,t)$ obeys the one-dimensional diffusion equation $\partial c/\partial t=\kappa\,\partial^{2}c/\partial z^{2}$ with constant diffusivity $\kappa>0$ and zero-flux ends, $\partial c/\partial z=0$ at $z=0$ and $z=h$. Take the initial condition $c(z,0)=C_{0}+C_{1}\cos(j\pi z/h)$, where $C_{0}$ and $C_{1}$ are constants with $C_{1}\le C_{0}$, and $j$ is an integer. Since the spatial wavenumber is $j\pi/h$, doubling any nonzero integer $j$ doubles the exponential decay rate of the nonconstant part. Determine the exact solution satisfying the equation, both boundary conditions, and the initial condition, and explain how the attenuation of its nonconstant portion actually depends on $\kappa$ and $j$. Then, to construct a numerical approximation, use $m$ grid points including two ghost points located $\Delta z/2$ outside the boundaries, with $z_k=(k-3/2)\Delta z$ for $k=1,\ldots,m$ and $\Delta z=h/(m-2)$. Apply a three-point centered finite difference to the second spatial derivative without discretizing time, and derive the resulting semi-discrete equations for the interior grid nodes, identifying which nodes are updated.

**回答／答案**

The initial-boundary-value problem is
\[
\frac{\partial c}{\partial t}=\kappa\frac{\partial^{2}c}{\partial z^{2}},
\qquad 0\le z\le h,\quad t\ge 0,
\]
with
\[
\left.\frac{\partial c}{\partial z}\right|_{z=0}
=\left.\frac{\partial c}{\partial z}\right|_{z=h}=0,
\qquad
c(z,0)=C_{0}+C_{1}\cos\!\left(\frac{j\pi z}{h}\right).
\]
For integer \(j\), the exact solution is
\[
\boxed{c(z,t)=C_{0}+C_{1}\cos\!\left(\frac{j\pi z}{h}\right)
\exp\!\left[-\frac{j^{2}\pi^{2}\kappa}{h^{2}}\,t\right].}
\]
Its \(z\)-derivative is proportional to \(\sin(j\pi z/h)\), which vanishes at \(z=0\) and \(z=h\) for every integer \(j\); at \(t=0\) the exponential factor equals one; and direct differentiation gives both sides of the diffusion equation as \(-j^{2}\pi^{2}\kappa/h^{2}\) times the nonconstant part. It is therefore the unique bounded smooth solution for the stated finite-slab Neumann problem.

For nonzero \(j\), the cosine amplitude decays with coefficient
\[
\lambda_j=\frac{j^{2}\pi^{2}\kappa}{h^{2}},
\qquad
\tau_j=\frac{1}{\lambda_j}=\frac{h^{2}}{j^{2}\pi^{2}\kappa}.
\]
Thus the decay rate is proportional to the square of the wavenumber magnitude, \(|j|\pi/h\), and to \(\kappa\). Doubling \(j\) doubles the wavenumber magnitude but quadruples \(\lambda_j\) and reduces the e-folding time to one quarter; it does not merely double the decay rate. Doubling \(\kappa\) doubles \(\lambda_j\) and halves \(\tau_j\). If \(j=0\), the field is spatially uniform and equal to \(C_0+C_1\) for all time; if \(C_1=0\), there is no nonconstant component regardless of \(j\). Also, if \(c\) is required to be a nonnegative concentration, the general initial nonnegativity condition is \(C_0\ge |C_1|\); the stated condition \(C_1\le C_0\) is sufficient when \(C_1\ge0\).

For the spatial discretization, set
\[
\Delta z=\frac{h}{m-2},
\qquad
z_k=\left(k-\frac{3}{2}\right)\Delta z,
\quad k=1,\ldots,m.
\]
The points \(k=1\) and \(k=m\) lie at \(-\Delta z/2\) and \(h+\Delta z/2\), respectively, and are ghost points. The \(m-2\) updated interior points are \(k=2,\ldots,m-1\), located from \(\Delta z/2\) to \(h-\Delta z/2\). Replacing the second derivative at each interior point by its three-point centered approximation while retaining continuous time gives the semi-discrete system
\[
\boxed{
\frac{d\tilde c_k}{dt}
=
\frac{\kappa}{\Delta z^{2}}
\left(
\tilde c_{k+1}-2\tilde c_k+\tilde c_{k-1}
\right),
\qquad k=2,\ldots,m-1,
}
\]
with spatial truncation error \(O(\Delta z^2)\) for smooth fields. No time-step, time-integration method, or temporal stability condition follows from this spatial discretization alone, and the displayed equations themselves leave the ghost values undetermined.

To close the system at the boundary-adjacent nodes, one standard centered midpoint-boundary implementation of zero flux is
\[
\frac{\tilde c_2-\tilde c_1}{\Delta z}=0,
\qquad
\frac{\tilde c_m-\tilde c_{m-1}}{\Delta z}=0,
\]
so that \(\tilde c_1=\tilde c_2\) and \(\tilde c_m=\tilde c_{m-1}\). This supplemental closure eliminates the ghosts and gives
\[
\frac{d\tilde c_2}{dt}
=\frac{\kappa}{\Delta z^{2}}
\left(\tilde c_3-\tilde c_2\right),
\qquad
\frac{d\tilde c_{m-1}}{dt}
=\frac{\kappa}{\Delta z^{2}}
\left(\tilde c_{m-2}-\tilde c_{m-1}\right),
\]
together with the general interior equations above. This ghost-node relation is a standard boundary closure rather than an additional output of the unconstrained three-point interior stencil.

### S6 · 半离散余弦模态阻尼误差检验

- 解决问题：检验空间半离散方程对余弦模态阻尼率的数值误差，并判断边界条件、未知量计数和初值设置是否自洽。
- 推理步骤：1. 半离散后有 $m-2$ 个耦合常微分方程；尝试与精确解形式相同的离散模态 $\tilde c_k=C_0+C_1\cos(j\pi z_k/h)a(t)$，把空间离散误差集中到时间振幅 $a(t)$ 上。；2. 代入三角公式得 $da/dt=-4a(\kappa/\Delta z^2)\sin^2\phi$，其中 $\phi=j\pi\Delta z/(2h)$；积分得 $a(t)=\exp[-4\sin^2\phi\,\kappa t/\Delta z^2]$，故数值阻尼率为 $4\kappa\sin^2\phi/\Delta z^2$。；3. 将数值阻尼率与真实阻尼率 $j^2\pi^2\kappa/h^2$ 比较，得到比值 $\tau=\phi^{-2}\sin^2\phi$。；4. 当 $\Delta z$ 远小于浓度变化尺度 $h/j$ 时，$\phi$ 很小且 $\tau\to1$，数值阻尼几乎等于真实阻尼；只要网格足够密以分辨 $c$ 的空间变化，就不预期出现异常。；5. 核对自由度与边界：两侧各一个边界条件恰好匹配内部离散值 $k=2,\dots,m-1$ 的计算需求，而各节点还需初值来启动时间积分，因此计数与边值问题一致。
- 结论：空间半离散的数值阻尼率为 $4\kappa\sin^2\phi/\Delta z^2$，真实阻尼率之比为 $\tau=\phi^{-2}\sin^2\phi$；当 $\Delta z\ll h/j$、空间变化得到充分分辨时 $\tau\approx1$，半离散格式及边界处理基本可靠。
- 快速自检：取 $\phi\ll1$，则 $\sin\phi\approx\phi$，因而 $\tau=\phi^{-2}\sin^2\phi\approx1$；减小 $\Delta z$ 会使 $\phi$ 趋于 0，使数值阻尼更接近真实阻尼。

#### qa · Introduction to Geophysical Fluid Dynamics::c47::S6::qa

Consider one-dimensional diffusion of a tracer with diffusivity $\kappa$ on $0<z<h$, discretized spatially with grid spacing $\Delta z$ and interior values $\tilde c_k$ for $k=2,\dots,m-1$. One boundary condition is imposed at each end, and the semi-discrete interior system consists of $m-2$ coupled ordinary differential equations. Introduce a discrete modal solution of the form $\tilde c_k=C_0+C_1\cos(j\pi z_k/h)\,a(t)$, where $j$ is an integer mode number and $C_0,C_1$ are constants. Derive the evolution equation and decay of the amplitude $a(t)$, obtain the numerical damping rate and its ratio $\tau$ to the true rate $j^2\pi^2\kappa/h^2$, and determine the spatial-resolution condition under which the numerical damping nearly matches the true damping. Also explain why imposing one boundary condition at each boundary and requiring an initial value at every node is consistent with the number and evolution of the discrete unknowns.

**回答／答案**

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

#### trueFalse · Introduction to Geophysical Fluid Dynamics::c47::S6::tf

Determine whether the following statement is true or false, and justify your judgment: For any cosine mode whose spatial discretization parameter satisfies $0<\phi<\pi/2$, the semi-discrete scheme's numerical damping rate $4\kappa\sin^2\phi/\Delta z^2$ exceeds the true damping rate $j^2\pi^2\kappa/h^2$, giving $\tau=\phi^{-2}\sin^2\phi>1$.

**回答／答案**

False. The amplitude evolves as $a(t)=\exp[-4\sin^2\phi\,\kappa t/\Delta z^2]$, so the ratio of numerical to true damping rate is $\tau=\phi^{-2}\sin^2\phi$. For $0<\phi<\pi/2$, one has $0<\sin\phi<\phi$, and therefore $\tau<1$: the numerical damping rate is smaller than, not larger than, the true rate. As $\phi\to0$, $\tau\to1$ from below, so the correct damping is recovered to leading order only when the grid sufficiently resolves the spatial mode.

#### singleChoice · Introduction to Geophysical Fluid Dynamics::c47::S6::sc

A one-dimensional diffusion problem with diffusivity $\kappa$ is discretized in space on an $m$-point grid of spacing $\Delta z$ over an interval of length $h$, with one prescribed boundary value at each endpoint. A cosine mode is tested using $\tilde c_k=C_0+C_1\cos(j\pi z_k/h)a(t)$, and $\phi=j\pi\Delta z/(2h)$. Which option correctly gives the exact ratio $\tau$ of numerical to true damping rate and a consistent count of the required boundary and initial data?

Select the single correct option.

A. $\tau=\phi^{2}/\sin^{2}\phi$, which approaches $1$ from above as $\phi\to0$; one boundary condition at each endpoint leaves $m-2$ interior values to determine, and nodal initial values are needed to start the integration.

B. $\tau=\sin(2\phi)/(2\phi)$, which approaches $1$ as $\phi\to0$; one boundary condition at each endpoint leaves $m-2$ interior values to determine, and nodal initial values are needed to start the integration.

C. $\tau=\sin^{2}\phi/\phi^{2}$, which approaches $1$ from below as $\phi\to0$; one boundary condition at each endpoint matches the $m-2$ interior unknowns, and initial data are needed at the nodes to start time integration.

D. $\tau=\sin^{2}\phi/\phi^{2}$, but because only $m-2$ coupled ODEs remain, one total boundary condition suffices and no initial values are required for the interior nodes before time integration.

**回答／答案**

Correct option: C — $\tau=\sin^{2}\phi/\phi^{2}$, which approaches $1$ from below as $\phi\to0$; one boundary condition at each endpoint matches the $m-2$ interior unknowns, and initial data are needed at the nodes to start time integration.

Substitution of the discrete cosine mode gives $da/dt=-4a(\kappa/\Delta z^{2})\sin^{2}\phi$, so the numerical damping rate is $4\kappa\sin^{2}\phi/\Delta z^{2}$. Dividing by the exact rate $j^{2}\pi^{2}\kappa/h^{2}$ and using $\phi=j\pi\Delta z/(2h)$ gives $\tau=4\sin^{2}\phi/\Delta z^{2}\cdot h^{2}/(j^{2}\pi^{2})=\sin^{2}\phi/\phi^{2}=1-\phi^{2}/3+O(\phi^{4})$, so $\tau\to1$ from below as $\Delta z\to0$. The two endpoint boundary values match exactly the remaining $m-2$ interior values $\tilde c_k$, $k=2,\dots,m-1$, and the resulting ODE system requires initial nodal data for time integration. Option A uses the inverted ratio, which approaches $1$ from above. Option B uses the wrong finite-difference factor and does not yield the derived $\sin^{2}\phi/\phi^{2}$ ratio, even though its small-$\phi$ limit is also $1$. Option D has the correct ratio but an inconsistent count: one boundary condition cannot determine the $m-2$ interior values, and the coupled ODEs cannot be started without initial data for their unknowns.

#### multiChoice · Introduction to Geophysical Fluid Dynamics::c47::S6::mc

Consider a spatially semi-discrete one-dimensional diffusion problem on a uniform grid with $m$ grid levels, spacing $\Delta z$, domain height $h$, diffusivity $\kappa$, and one boundary condition at each side. A cosine mode of wavenumber $j$ is represented in the form $\tilde c_k=C_0+C_1\cos(j\pi z_k/h)a(t)$. Which of the following statements about the semi-discrete damping error, boundary and initial-data counting, and the scope of the conclusion are correct? Select all that apply.

Select all correct options.

A. The semi-discrete system consists of $m-2$ coupled ordinary differential equations for the time-dependent interior functions $\tilde c_k$ with $k=2,\ldots,m-1$.

B. Substitution of the cosine-mode ansatz yields $\frac{da}{dt}=-4a\frac{\kappa}{\Delta z^2}\sin^2\phi$, where $\phi=\frac{j\pi\Delta z}{2h}$, so the numerical damping rate is $\frac{4\kappa}{\Delta z^2}\sin^2\phi$.

C. The ratio of numerical to exact damping is $\tau=\sin^2\phi/\phi^2$; for $\phi\ll1$, $\tau=1-\phi^2/3+O(\phi^4)$, so reducing $\Delta z$ improves agreement for a resolved mode.

D. One boundary condition at each end matches the need to determine the $m-2$ interior values, while initial values are still required to start the time integration, so the boundary and initial-data setup is consistent.

E. Once the grid is fine enough to resolve the spatial variation, this semi-discrete analysis guarantees that any explicit time-integration scheme will be stable regardless of the time step.

**回答／答案**

Correct options: A, B, C, D

A: Correct. There are $m$ grid levels, and with one boundary value fixed at each end, the remaining interior values $k=2,\ldots,m-1$ provide $m-2$ coupled ODEs. B: Correct. The trigonometric identity for the centered discrete Laplacian gives the stated amplitude equation, whose exponent contains the numerical damping rate $4\kappa\sin^2\phi/\Delta z^2$. C: Correct. Dividing that rate by the exact rate $j^2\pi^2\kappa/h^2$ gives $\tau=\sin^2\phi/\phi^2$; since $\sin\phi=\phi-\phi^3/6+\cdots$, $\tau=1-\phi^2/3+O(\phi^4)\to1$ as $\phi\to0$. D: Correct. The two boundary conditions match the spatial counting requirement, but a time-dependent calculation also needs initial data at the nodes to begin integration. E: Incorrect. The calculation concerns only the spatially semi-discrete system with continuous time; it does not assess, let alone guarantee, stability of a fully discrete explicit method for arbitrary $\Delta t$. Time-step restrictions must be analyzed separately.

#### counterexample · Introduction to Geophysical Fluid Dynamics::c47::S6::ce

Consider one-dimensional diffusion of a tracer with diffusivity $\kappa$ on $0<z<h$, spatially discretized with spacing $\Delta z$ and interior unknowns $\tilde c_k$ for $k=2,\dots,m-1$. One boundary condition is imposed at each end, giving a semi-discrete system of $m-2$ coupled ordinary differential equations. For the usual second-order centered spatial scheme, the numerical damping rate exceeds the true rate for every nonzero cosine mode, so the damping-rate ratio satisfies $\tau>1$ and approaches $1$ from above as the grid is refined. Introduce a modal solution of the form $\tilde c_k=C_0+C_1\cos(j\pi z_k/h)\,a(t)$, derive the equation for $a(t)$ and the numerical damping rate, obtain $\tau$ relative to the true rate $j^2\pi^2\kappa/h^2$, determine the grid-resolution condition under which the numerical and true damping nearly coincide, and explain the refined-grid trend together with the consistency of the boundary and initial-value conditions.

**回答／答案**

For constant diffusivity \(\kappa\), one-dimensional tracer diffusion with impermeable boundaries obeys
\[
\frac{\partial c}{\partial t}
=\kappa\frac{\partial^2 c}{\partial z^2},
\qquad 0<z<h,
\]
with \(\partial c/\partial z=0\) at \(z=0\) and \(z=h\). On a uniform grid of spacing \(\Delta z\), the standard centered approximation to the second derivative has eigenvalue
\[
-\frac{4}{\Delta z^2}\sin^2\!\left(\frac{q\Delta z}{2}\right),
\qquad q=\frac{j\pi}{h},
\]
for a sampled cosine mode. Defining
\[
\phi=\frac{j\pi\Delta z}{2h}=\frac{q\Delta z}{2},
\]
and substituting the modal form
\[
\tilde c_k=C_0+C_1\cos(j\pi z_k/h)\,a(t)
\]
into the semi-discrete equations gives
\[
\frac{da}{dt}
=-4\left(\frac{\kappa}{\Delta z^2}\right)\sin^2\phi\;a ,
\]
because the constant \(C_0\) component has zero discrete second difference. With \(a(0)=1\), the solution is
\[
a(t)=\exp\left[-4\sin^2\phi\,\frac{\kappa t}{\Delta z^2}\right].
\]
Thus the semi-discrete damping rate is
\[
\lambda_{\mathrm{num}}
=\frac{4\kappa\sin^2\phi}{\Delta z^2}
=\frac{4\kappa\sin^2\!\left(j\pi\Delta z/(2h)\right)}{\Delta z^2}.
\]
The corresponding continuum mode has damping rate
\[
\lambda_{\mathrm{true}}
=\kappa\left(\frac{j\pi}{h}\right)^2
=\frac{j^2\pi^2\kappa}{h^2}.
\]

The ratio is therefore
\[
\tau\equiv\frac{\lambda_{\mathrm{num}}}{\lambda_{\mathrm{true}}}
=\frac{\sin^2\phi}{\phi^2}.
\]
The premise that the centered scheme over-damps every nonzero cosine mode, giving \(\tau>1\) and approach from above, is incorrect. For every nonzero real \(\phi\),
\[
|\sin\phi|<|\phi|,
\qquad\text{so}\qquad 0\le \tau<1.
\]
The second-order centered spatial discretization under-damps nonzero modes. Near exact resolution, \(\phi\to0\), and
\[
\tau=\frac{\sin^2\phi}{\phi^2}
=1-\frac{\phi^2}{3}+\frac{2\phi^4}{45}-\cdots,
\]
so \(\tau\to1\) from below. For fixed mode number \(j\) and domain length \(h\), refining the grid reduces \(\Delta z\) and \(\phi\), raises \(\tau\) toward \(1\), and reduces the relative damping error quadratically as
\[
1-\tau\approx\frac{\phi^2}{3}
=\frac{j^2\pi^2}{12}\left(\frac{\Delta z}{h}\right)^2.
\]
Close agreement requires \(\Delta z\ll h/j\), equivalently \(\phi\ll1\), so that the grid adequately resolves the spatial variation of that mode. This conclusion is restricted to resolved modes; grid-scale components can have large errors.

The uniform mode \(j=0\) must be treated separately: both true and numerical damping rates are zero, so the direct quotient \(\tau=0/0\) is undefined. Its limiting expression as \(\phi\to0\) equals \(1\), but the actual mean mode is conserved and does not decay.

The boundary and degree-of-freedom counts are consistent. A second-order spatial operator requires one boundary condition at each endpoint, two in total. Eliminating the associated virtual or boundary-point values leaves the \(m-2\) independent interior unknowns \(\tilde c_k\), \(k=2,\dots,m-1\), and hence \(m-2\) coupled first-order ODEs in continuous time. Time integration consequently requires one independent initial value for each of these \(m-2\) interior states; virtual or boundary values are determined by the boundary conditions rather than adding independent initial data.

Finally, this analysis concerns spatial semi-discretization with time left continuous. It establishes that the resolved modal amplitudes decay monotonically with real nonnegative numerical rate, but it does not establish stability of any finite time-differencing scheme. Such a scheme has a separate stability restriction, particularly because the fastest semi-discrete decay rates grow as \(O(\kappa/\Delta z^2)\) when the grid is refined.

### S7 · 显式欧拉试算暴露数值不稳定

- 解决问题：在已有空间离散基础上，如何用最简显式时间格式推进一维扩散方程，并从异常算例判断失效来自程序还是数值方法本身。
- 推理步骤：1. 对时间导数采用显式欧拉法，并沿用三点中心差分近似空间二阶导数，得到 $\tilde{c}_k^{n+1}$ 由旧时刻 $k-1,k,k+1$ 三点表示的关系。；2. 定义无量纲数 $\mathrm{D}=\dfrac{\kappa\Delta t}{\Delta z^{2}}$，将更新式改写为 $\tilde{c}_k^{n+1}=\tilde{c}_k^{n}+\mathrm{D}\bigl(\tilde{c}_{k+1}^{n}-2\tilde{c}_k^{n}+\tilde{c}_{k-1}^{n}\bigr)$，便于直接编程和试算。；3. 选取平缓余弦型初值并取 20 个网格点；由原方程尺度得到 $T=h^{2}/\kappa$，再取 $\Delta t=T/20$ 开始显式推进。；4. 推进仅 20 步后浓度没有衰减，反而增大约 $10^{20}$ 倍；将网格增至 100 点并同比缩小 $\Delta t$ 后情况更糟，而程序本身没有编程错误。；5. 据此把异常定位为数值不稳定：其症状是爆炸增长且空间加密后恶化；当前显式方案至多超出有效域，严重时需改用稳定方案，因此需要数值稳定性分析。
- 结论：显式欧拉更新在该试算中产生 $10^{20}$ 量级的爆炸增长，且加密网格并同比减小时间步反而恶化，说明问题不是程序错误，而是数值不稳定；当前方案至少已超出有效域，最坏情况下必须更换为稳定格式。
- 快速自检：按更新式推进所给余弦算例 20 步，检查结果是衰减还是约 $10^{20}$ 倍增长；再看加密到 100 点并按比例减小 $\Delta t$ 后是否反而更糟，若两者同时出现，即支持数值不稳定的判断。

#### qa · Introduction to Geophysical Fluid Dynamics::c47::S7::qa

Consider the one-dimensional diffusion equation $\partial c/\partial t=\kappa\,\partial^2 c/\partial z^2$ on a domain of length $h$, with interior grid points spaced by $\Delta z$ and with prescribed boundary values. Discretize the time derivative explicitly with Euler's method and the spatial second derivative with centered differences to obtain the update for an interior value $\tilde c_k^{n+1}$ from $\tilde c_{k-1}^{n},\tilde c_k^{n},\tilde c_{k+1}^{n}$, and introduce the dimensionless parameter $D=\kappa\Delta t/(\Delta z)^2$ to rewrite it as a single three-point update. A trial begins from a gentle half-wavelength cosine profile on 20 grid points and uses the physical time scale $T=h^2/\kappa$ with $\Delta t=T/20$; after 20 steps, instead of decaying, the values grow by roughly $10^{20}$, and when the resolution is increased to 100 points with a proportionally reduced time step, the behavior becomes still worse. Assuming the implementation is known to contain no programming error, what diagnosis of the failure does this pattern support, what limitations does it place on the present explicit scheme, and what must be determined next?

**回答／答案**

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

#### trueFalse · Introduction to Geophysical Fluid Dynamics::c47::S7::tf

Determine whether the following statement is true or false, and justify your judgment: For the explicit Euler update $\tilde{c}_k^{n+1}=\tilde{c}_k^n+\mathrm{D}(\tilde{c}_{k+1}^n-2\tilde{c}_k^n+\tilde{c}_{k-1}^n)$ with $\mathrm{D}=\kappa\Delta t/\Delta z^2$, the observed $10^{20}$-fold growth after 20 steps in the 20-point trial, together with worsening under refinement to 100 points with $\Delta t$ reduced proportionally and confirmation of no programming error, supports attributing the failure to numerical instability rather than an implementation bug.

**回答／答案**

True. The trial uses $\Delta t=T/20$ with $T=h^2/\kappa$, so the explicit update has $\mathrm{D}=\kappa\Delta t/\Delta z^2$ and, after only 20 steps, produces growth by about $10^{20}$ rather than diffusive attenuation. Refining to 100 points while decreasing $\Delta t$ proportionally makes the outcome worse, which is incompatible with a mere coding mistake and matches the stated symptoms of numerical instability: explosive growth that worsens with increased spatial resolution. Because the implementation is explicitly confirmed to contain no programming error, the evidence supports numerical instability as the cause; this does not yet identify the exact stability bound, which requires subsequent analysis.

#### singleChoice · Introduction to Geophysical Fluid Dynamics::c47::S7::sc

A one-dimensional diffusion equation is advanced explicitly in time by applying the forward Euler method to the time derivative while retaining the centered three-point approximation for the second spatial derivative. Let $h$ be the domain length, and define $\mathrm D=\kappa\Delta t/\Delta z^{2}$. A gently varying half-wavelength cosine mode is run with 20 grid points, $T=h^{2}/\kappa$, and $\Delta t=T/20$. After 20 steps the values increase by roughly $10^{20}$; refining to 100 grid points while reducing the time step in the stated trial makes matters worse, and the code has been verified to contain no programming error. Which statement correctly gives the update and the best-supported interpretation of these observations?

Select the single correct option.

A. The update is $\tilde c_k^{\,n+1}=\tilde c_k^{\,n}+\mathrm D(\tilde c_{k+1}^{\,n}-2\tilde c_k^{\,n}+\tilde c_{k-1}^{\,n})$ with $\mathrm D=\kappa\Delta t/\Delta z^{2}$; the growth is due to inadequate spatial resolution, so refining the grid should remove it.

B. The update is $\tilde c_k^{\,n+1}=\tilde c_k^{\,n}+\mathrm D(\tilde c_{k+1}^{\,n}-2\tilde c_k^{\,n}+\tilde c_{k-1}^{\,n})$ with $\mathrm D=\kappa\Delta t/\Delta z^{2}$; the explosive growth despite a verified-correct implementation, together with worsening under the stated refinement, indicates numerical instability, while the sharp stability criterion remains to be established.

C. The update is $\tilde c_k^{\,n+1}=\tilde c_k^{\,n}-\mathrm D(\tilde c_{k+1}^{\,n}-2\tilde c_k^{\,n}+\tilde c_{k-1}^{\,n})$ with $\mathrm D=\kappa\Delta t/\Delta z^{2}$; this anti-diffusive sign explains the growth and shows that a stable method must also reverse the spatial operator.

D. The update is $\tilde c_k^{\,n+1}=\tilde c_k^{\,n}+\mathrm D(\tilde c_{k+1}^{\,n}-2\tilde c_k^{\,n}+\tilde c_{k-1}^{\,n})$ with $\mathrm D=\kappa\Delta t/(2\Delta z^{2})$; the trial by itself proves that the sharp stability condition is $\mathrm D\le 1$.

**回答／答案**

Correct option: B — The update is $\tilde c_k^{\,n+1}=\tilde c_k^{\,n}+\mathrm D(\tilde c_{k+1}^{\,n}-2\tilde c_k^{\,n}+\tilde c_{k-1}^{\,n})$ with $\mathrm D=\kappa\Delta t/\Delta z^{2}$; the explosive growth despite a verified-correct implementation, together with worsening under the stated refinement, indicates numerical instability, while the sharp stability criterion remains to be established.

B is correct. Forward Euler plus the centered second difference gives $\tilde c_k^{\,n+1}=\tilde c_k^{\,n}+\mathrm D(\tilde c_{k+1}^{\,n}-2\tilde c_k^{\,n}+\tilde c_{k-1}^{\,n})$, where $\mathrm D=\kappa\Delta t/\Delta z^{2}$. Since the implementation is error-free, the $10^{20}$ amplification and its worsening under the stated spatial refinement are symptoms of numerical instability, not insufficient resolution; this trial establishes that the current parameter choice is outside the scheme's validity but does not derive the sharp stability boundary. A fails because 20 points already resolve the gentle cosine mode and increasing the resolution to 100 points makes the outcome worse. C uses the wrong sign: diffusion has $+\mathrm D$ multiplying the centered second difference, whereas $-\mathrm D$ would be anti-diffusive and is not obtained from the stated discretization. D uses an erroneous factor of $2$ in the definition of $\mathrm D$, and an observed blow-up cannot by itself prove a sharp threshold such as $\mathrm D\le 1$; that requires stability analysis.

#### multiChoice · Introduction to Geophysical Fluid Dynamics::c47::S7::mc

Consider a uniform-grid discretization of the one-dimensional diffusion equation that uses forward explicit Euler for the time derivative and a centered three-point difference for the spatial second derivative, with $\mathrm{D}=\kappa\Delta t/\Delta z^{2}$. A trial starts from a gentle cosine profile on 20 grid points, takes $T=h^{2}/\kappa$ and $\Delta t=T/20$, and advances for 20 steps; the computed values grow by about $10^{20}$ instead of decaying. Increasing the resolution to 100 grid points while reducing $\Delta t$ proportionally makes the behavior worse, and the implementation has been independently confirmed to contain no programming error. Which statements about this discretization and trial are correct? Select all that apply.

Select all correct options.

A. For interior grid points, the update can be written as $\tilde{c}_k^{n+1}=(1-2\mathrm{D})\tilde{c}_k^{n}+\mathrm{D}\bigl(\tilde{c}_{k+1}^{n}+\tilde{c}_{k-1}^{n}\bigr)$, with $\mathrm{D}=\kappa\Delta t/\Delta z^{2}$.

B. Given that the code is error-free, the rapid amplification together with worsening under spatial refinement and corresponding time-step reduction is strong evidence of numerical instability, not an implementation defect.

C. If $\Delta t$ were held fixed while $\Delta z$ were halved, then $\mathrm{D}$ would quadruple; for this explicit diffusion stencil, a sufficiently large $\mathrm{D}$ amplifies the highest-frequency grid mode because its amplification factor is $1-4\mathrm{D}$.

D. The deterioration when the grid is refined from 20 to 100 points shows that the cosine profile was under-resolved at 20 points, so coarsening the spatial mesh is the appropriate theoretical remedy.

E. Taking $\Delta t=T/20$ with $T=h^{2}/\kappa$ guarantees stability and convergence because the time step is a fixed fraction of the physical diffusion time, independently of the spatial grid spacing.

**回答／答案**

Correct options: A, B, C

Option A is correct: expanding the explicit Euler update gives $\tilde{c}_k^{n+1}=\tilde{c}_k^{n}+\mathrm{D}(\tilde{c}_{k+1}^{n}-2\tilde{c}_k^{n}+\tilde{c}_{k-1}^{n})$, which rearranges to the stated form. Option B is correct: once the implementation is verified error-free, an amplification of roughly $10^{20}$ where attenuation is expected, followed by worsening as the grid is refined, is the characteristic evidence for numerical instability rather than a coding mistake. Option C is correct: since $\mathrm{D}\propto\Delta t/\Delta z^{2}$, halving $\Delta z$ at fixed $\Delta t$ multiplies $\mathrm{D}$ by four; for a Fourier mode with the highest resolvable wavenumber, the update factor is $1-4\mathrm{D}$, whose magnitude exceeds unity when $\mathrm{D}>1/2$. Option D is incorrect: the initial profile is deliberately gentle and resolved on 20 points; deterioration under refinement is an instability signature, and coarsening cannot provide a general theoretical fix. Option E is incorrect: fixing $\Delta t$ as a fraction of $h^{2}/\kappa$ does not account for the grid spacing $\Delta z$ inside $\mathrm{D}$, so the explicit update can remain unstable or become worse on a finer mesh.

#### counterexample · Introduction to Geophysical Fluid Dynamics::c47::S7::ce

Consider the one-dimensional diffusion equation $\partial c/\partial t=\kappa\,\partial^2 c/\partial z^2$ on a domain of length $h$, with interior grid points spaced by $\Delta z$ and prescribed boundary values. Discretize time explicitly with Euler's method and space with centered differences, and introduce $D=\kappa\Delta t/(\Delta z)^2$ to write the interior update in three-point form. A trial begins from a gentle half-wavelength cosine profile on 20 grid points, uses the physical time scale $T=h^2/\kappa$, and takes $\Delta t=T/20$. Instead of decaying, the values grow by about $10^{20}$ after 20 steps. The calculation is then repeated with 100 grid points and with $\Delta t$ divided by five as well, so that the dimensionless parameter $D$ is held unchanged; the growth nevertheless becomes more severe. Assuming the implementation has no programming error, what diagnosis does this pattern support, what restriction does it place on the present explicit scheme, and what must be determined next?

**回答／答案**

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

## #48 5. Diffusive Processes — Section 5.4 Numerical stability analysis

- 起分段：6
- 分段逻辑链：6
- 五类题：30（每段 QA／反例／判断／单选／多选）
- 预览：`/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy/previews/chunks/Introduction_to_Geophysical_Fluid_Dynamics_c48.html`

### S1 · 冯·诺依曼稳定性的基本模态判据

- 解决问题：本段要解决如何通过基本模态随时间的演化判断离散数值格式是否稳定，并界定网格上可考察的空间波数范围。
- 推理步骤：1. 从简单数值解的时间演化入手：连续函数和离散函数都可按傅里叶方式分解为基本函数，因此可逐个考察基本模态是否会随时间增长。；2. 建立整体稳定性的判据：只要一个或多个基本模态无界增长，重构解也会无界增长，格式即不稳定；反之，若没有任何基本模态无界增长，格式才稳定。；3. 将连续周期试解中的 $z$、$t$ 分别替换为 $k\Delta z$、$n\Delta t$，得到离散试解 $\tilde{c}_{k}^{n}=A e^{\mathrm{i}(k_{z}k\Delta z-\omega n\Delta t)}$。；4. 为体现空间周期性和可能的时间增长，取空间波数 $k_{z}$ 为实数，并允许复频率 $\omega=\omega_{r}+\mathrm{i}\omega_{i}$：当 $\omega_{i}>0$ 时模态无界增长，当 $\omega_{i}<0$ 时指数衰减、无需担心。；5. 限定可分辨波数范围：最小值为 $k_{z}=0$（常数分量），最大值为最短的 $2\Delta z$ 锯齿模态，对应 $k_{z}=\pi/\Delta z$；不稳定最常出现在这一最大波数。
- 结论：稳定性可通过考察所有离散周期基本模态的时间演化来判定：任一相关模态满足 $\omega_{i}>0$ 并导致无界增长时格式不稳定；没有模态无界增长时格式稳定。可分辨波数从 $0$ 到 $\pi/\Delta z$，最短的 $2\Delta z$ 锯齿模态 $k_{z}=\pi/\Delta z$ 最易暴露不稳定。
- 快速自检：若某基本模态的 $\omega_{i}>0$，它会随时间无界增长并可使重构解失稳；若网格间距为 $\Delta z$，可分辨的最高波数是 $k_{z}=\pi/\Delta z$，对应 $2\Delta z$ 锯齿模态。

#### qa · Introduction to Geophysical Fluid Dynamics::c48::S1::qa

Consider a numerical scheme evaluated on a uniform grid at $z=k\Delta z$ and $t=n\Delta t$, assuming that discrete functions can be decomposed into Fourier-type elementary modes. Explain how von Neumann stability analysis determines whether the scheme is stable from the temporal evolution of these modes. In doing so, give the discrete periodic trial solution involving a real vertical wavenumber $k_z$ and a complex frequency $\omega$, state the criterion for unbounded growth versus exponential decay, and identify the complete range of grid-resolvable wavenumbers, including what its two endpoints represent and why the shortest-wave endpoint is particularly important.

**回答／答案**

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

#### trueFalse · Introduction to Geophysical Fluid Dynamics::c48::S1::tf

Determine whether the following statement is true or false, and justify your judgment: In the discrete periodic trial solution $\tilde{c}_k^n = A e^{\mathrm{i}(k_z k\Delta z-\omega n\Delta t)}$ with real $k_z$ and complex $\omega=\omega_r+\mathrm{i}\omega_i$, unbounded temporal growth is identified by $\omega_i<0$, whereas $\omega_i>0$ gives exponential decay; consequently, a scheme is unstable whenever any elementary mode has $\omega_i<0$.

**回答／答案**

False. For the trial solution, $|\tilde{c}_k^n|=|A|\exp(\omega_i n\Delta t)$, so $\omega_i>0$ produces growth without bound as $n$ increases, while $\omega_i<0$ gives exponential decay and $\omega_i=0$ gives a bounded mode. Because the numerical solution can be decomposed into elementary Fourier modes, any one mode that grows without bound makes the reconstructed solution grow without bound and renders the scheme unstable. Hence the correct criterion is instability when at least one relevant mode has $\omega_i>0$, not $\omega_i<0$; stability requires that no elementary mode grows without bound.

#### singleChoice · Introduction to Geophysical Fluid Dynamics::c48::S1::sc

In a von Neumann analysis on a uniform grid with spacing $\Delta z$, a discrete Fourier mode has the form $\tilde{c}_k^n=A e^{\mathrm{i}(k_z k\Delta z-\omega n\Delta t)}$, where $k_z$ is real and $\omega=\omega_r+\mathrm{i}\omega_i$ may be complex. Which statement correctly specifies both the general stability criterion and the full range of grid-resolvable spatial wavenumbers?

Select the single correct option.

A. The scheme is stable when every admissible mode has $\omega_i\le 0$, and the resolvable wavenumbers satisfy $0\le k_z\le\pi/\Delta z$, with $k_z=\pi/\Delta z$ corresponding to the $2\Delta z$ sawtooth mode.

B. The scheme is stable when every admissible mode has $\omega_i\ge 0$, and the resolvable wavenumbers satisfy $0\le k_z\le\pi/\Delta z$, with $k_z=\pi/\Delta z$ corresponding to the $2\Delta z$ sawtooth mode.

C. The scheme is stable when every admissible mode has $\omega_i\le 0$, and the resolvable wavenumbers satisfy $0\le k_z\le\pi/(2\Delta z)$, with $k_z=\pi/(2\Delta z)$ corresponding to the $4\Delta z$ sawtooth mode.

D. The scheme is stable when the sawtooth mode alone has $\omega_i\le 0$, and the resolvable wavenumbers satisfy $0\le k_z\le 2\pi/\Delta z$, with $k_z=2\pi/\Delta z$ corresponding to the $\Delta z$ sawtooth mode.

**回答／答案**

Correct option: A — The scheme is stable when every admissible mode has $\omega_i\le 0$, and the resolvable wavenumbers satisfy $0\le k_z\le\pi/\Delta z$, with $k_z=\pi/\Delta z$ corresponding to the $2\Delta z$ sawtooth mode.

The time factor contains $e^{\omega_i n\Delta t}$, so $\omega_i>0$ makes a mode grow exponentially, whereas $\omega_i<0$ makes it decay and $\omega_i=0$ leaves it bounded. Stability therefore requires every relevant elementary mode to satisfy $\omega_i\le 0$; the grid can resolve $0\le k_z\le\pi/\Delta z$, whose upper endpoint gives the alternating $+1,-1$ pattern of wavelength $2\Delta z$. Option B reverses the sign of $\omega_i$, treating growing modes as harmless and decaying modes as dangerous. Option C has the right modal criterion but halves the maximum resolvable wavenumber and misidentifies the shortest mode. Option D improperly checks only the sawtooth mode, since any single growing elementary mode can destabilize the reconstructed solution, and its upper wavenumber $2\pi/\Delta z$ exceeds the grid-resolvable limit.

#### multiChoice · Introduction to Geophysical Fluid Dynamics::c48::S1::mc

In a von Neumann stability analysis using a discrete periodic trial solution, which of the following statements correctly characterize how stability is decided and how the admissible spatial modes are represented? Select all correct statements.

Select all correct options.

A. The scheme is unstable if at least one admissible elementary Fourier mode grows without bound in time; if none grows without bound, the scheme is stable.

B. For a trial mode of the form $\tilde{c}_k^n=A\exp[\mathrm{i}(k_z k\Delta z-\omega n\Delta t)]$, spatial periodicity can be enforced by taking $k_z$ real while allowing $\omega=\omega_r+\mathrm{i}\omega_i$ to be complex, with unbounded temporal growth occurring when $\omega_i>0$.

C. A mode with $\omega_i<0$ threatens stability because the modal amplitude grows exponentially in time.

D. On a grid with spacing $\Delta z$, all resolvable wavenumbers satisfy $0\le k_z\le 2\pi/\Delta z$, and the upper endpoint represents the shortest distinguishable wave.

E. The wavenumber $k_z=\pi/\Delta z$ corresponds to the alternating $(+1,-1,+1,-1,\ldots)$ sawtooth mode of wavelength $2\Delta z$, and instability is often most readily exposed at this shortest resolvable mode.

**回答／答案**

Correct options: A, B, E

A is correct: stability requires that every admissible elementary mode remain bounded; a single unboundedly growing mode is enough to make the reconstructed solution unstable. B is correct: substituting $z=k\Delta z$ and $t=n\Delta t$ into a periodic wave gives the stated trial form, and because $\exp[-i\omega n\Delta t]=\exp(\omega_i n\Delta t)\exp[-i\omega_r n\Delta t]$, $\omega_i>0$ gives exponential growth while real $k_z$ gives spatial periodicity. C is incorrect: $\omega_i<0$ produces exponential decay, $\exp(\omega_i n\Delta t)\to0$, so such a mode poses no stability threat. D is incorrect: the maximum distinguishable wavenumber is the Nyquist value $k_z=\pi/\Delta z$, corresponding to wavelength $2\Delta z$; $2\pi/\Delta z$ would advance the phase by $2\pi$ per grid interval and is therefore indistinguishable from the constant mode. E is correct: phase increments of $\pi$ at successive grid points give the alternating sawtooth pattern with wavelength $2\Delta z$, and this short-wave mode is commonly where numerical instability first appears.

#### counterexample · Introduction to Geophysical Fluid Dynamics::c48::S1::ce

Consider a linear, constant-coefficient, homogeneous one-step finite-difference scheme on a uniform vertical grid at $z_k=k\Delta z$ and $t_n=n\Delta t$, whose discrete solutions can be decomposed into Fourier modes. Use the periodic trial solution $$\tilde c_k^{\,n}=A\exp\!\left[i\left(k_z k\Delta z-\omega n\Delta t\right)\right],$$ with nonnegative grid-resolvable real wavenumber $0\le k_z\le\pi/\Delta z$. It is standard that the $2\Delta z$ saw-tooth (Nyquist) mode at $k_z=\pi/\Delta z$ always has the largest amplification-factor modulus among all resolvable modes, and therefore governs the stability of the scheme. Explain how the real and imaginary parts of $\omega$ distinguish growth from decay, identify what the two endpoints of the wavenumber interval represent, and state the resulting stability criterion obtained by monitoring this single most dangerous mode.

**回答／答案**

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

### S2 · 复放大因子与扩散格式的稳定判据

- 解决问题：这一段要说明如何将试解改写为复放大因子的幂次形式，把时间增长/衰减与传播相位分开；并进一步代入已离散扩散方程，求出放大因子及其稳定判据。
- 推理步骤：1. 将试解改写为 $\tilde c_k^n=A\varrho^n e^{\mathrm{i}(k_z\Delta z)k}$，并把复放大因子分解为 $\varrho=|\varrho|e^{\mathrm{i}\arg(\varrho)}$，从而把随步数 $n$ 的幂次演化与空间相位分开。；2. 用 $|\varrho|$ 控制时间增长或衰减、用辐角控制传播部分：$\omega_i=\frac{1}{\Delta t}\ln|\varrho|$，$\omega_r=-\frac{1}{\Delta t}\arg(\varrho)$。；3. 稳定性要求数值解不增长，即 $\omega_i\le0$，等价于 $|\varrho|\le1$；若允许物理指数增长则放宽为 $|\varrho|\le1+\mathcal{O}(\Delta t)$，而扩散没有这种物理增长，故采用 $|\varrho|\le1$。；4. 把试解代入离散扩散方程（5.27），约去各项公共因子 $A\varrho^n e^{\mathrm{i}(k_z\Delta z)k}$ 后，得到 $\varrho=1+\mathrm{D}\left(e^{+\mathrm{i}k_z\Delta z}-2+e^{-\mathrm{i}k_z\Delta z}\right)$。；5. 合并指数项并利用余弦与半角正弦，得到实表达式 $\varrho=1-2\mathrm{D}[1-\cos(k_z\Delta z)]=1-4\mathrm{D}\sin^2\left(\frac{k_z\Delta z}{2}\right)$。
- 结论：该试解的复放大因子为 $\varrho=1-4\mathrm{D}\sin^2\left(\frac{k_z\Delta z}{2}\right)$；对无物理指数增长的扩散问题，稳定性判据为 $|\varrho|\le1$，由此可将判据具体化为 $\mathrm{D}$ 与 $k_z\Delta z$ 的函数。
- 快速自检：取 $\mathrm{D}=0$ 时 $\varrho=1$；取 $k_z\Delta z=\pi$ 时 $\varrho=1-4\mathrm{D}$。前者给出无扩散的中性结果，后者可直接按 $|\varrho|\le1$ 检查参数限制。

#### qa · Introduction to Geophysical Fluid Dynamics::c48::S2::qa

Consider the one-dimensional finite-difference diffusion update $c_j^{n+1}=c_j^n+\mathrm{D}\left(c_{j+1}^n-2c_j^n+c_{j-1}^n\right)$ on a uniform grid with spacing $\Delta z$ and time step $\Delta t$, where $\mathrm{D}=\kappa\Delta t/(\Delta z)^2$ is the dimensionless diffusion number, $j$ is the grid index, and the spatial wavenumber is $k_z$. Starting from a trial mode of the form $c_j^n=A e^{\omega_i\Delta t\,n}e^{\mathrm{i}(j k_z\Delta z-n\omega_r\Delta t)}$, recast it with a complex amplification factor $\varrho$ so that temporal growth or decay is separated from propagating phase, and identify $|\varrho|$ and $\arg(\varrho)$ with $\omega_i$ and $\omega_r$. Then formulate the stability condition for a non-growing numerical solution, explain why this diffusion problem requires the strict criterion rather than the relaxation allowed for physical exponential growth, and substitute the mode into the update to derive $\varrho$ in terms of $\mathrm{D}$ and $\theta=k_z\Delta z$, simplifying the result to a real trigonometric expression. State the final inequality on $\varrho$ that the derived expression must satisfy.

**回答／答案**

Let \(\theta=k_z\Delta z\) and write the trial mode as
\[
c_j^n=A e^{\omega_i\Delta t\,n}e^{\,i(j\theta-\omega_r\Delta t\,n)} .
\]
Introduce the complex amplification factor
\[
\varrho=|\varrho|e^{\,i\arg\varrho}
\]
through
\[
c_j^n=A\varrho^n e^{\,ij\theta}.
\]
For \(\varrho\neq0\), matching the two representations gives
\[
\varrho=e^{(\omega_i-i\omega_r)\Delta t},\qquad
|\varrho|=e^{\omega_i\Delta t},\qquad
\arg\varrho\equiv-\omega_r\Delta t\pmod{2\pi},
\]
and hence
\[
\omega_i=\frac{1}{\Delta t}\ln|\varrho|,
\qquad
\omega_r=-\frac{1}{\Delta t}\arg\varrho
\quad\text{modulo}\quad \frac{2\pi}{\Delta t}.
\]
Thus \(|\varrho|\) controls temporal growth or decay, while \(\arg\varrho\) controls discrete-time phase or propagation. The frequency is defined only modulo the discrete-time Nyquist frequency \(2\pi/\Delta t\). If \(\varrho=0\), the mode vanishes after one update and is therefore non-growing, but \(\ln|\varrho|\) and \(\arg\varrho\) are undefined and it has no finite exponential growth rate.

A non-growing numerical mode requires
\[
|\varrho|\le 1,
\]
equivalently \(\omega_i\le0\) for \(\varrho\neq0\), with \(\varrho=0\) also allowed. This criterion must be applied strictly to source-free diffusion. For continuum diffusion \(c_t=\kappa c_{zz}\) with constant \(\kappa\ge0\), a real Fourier mode evolves at rate \(-\kappa k_z^2\), so its physical amplification over one time step is \(\exp(-\kappa k_z^2\Delta t)\le1\); there is no physically growing modal solution. Consequently, any \(|\varrho|>1\) beyond numerical roundoff is spurious numerical amplification. A relaxed allowance such as \(|\varrho|\le1+O(\Delta t)\) is appropriate only when a physical mode is itself allowed to grow exponentially, as for a physically unstable wave; it is not appropriate for pure diffusion.

Substituting \(c_j^n=A\varrho^n e^{ij\theta}\) into the finite-difference update, for which \(c_{j\pm1}^n=c_j^n e^{\pm i\theta}\), and cancelling the common nonzero mode factor gives
\[
\varrho
 =1+D\left(e^{i\theta}-2+e^{-i\theta}\right)
 =1+2D(\cos\theta-1)
 =1-2D(1-\cos\theta)
 =1-4D\sin^2\!\left(\frac{\theta}{2}\right),
\]
where \(D=\kappa\Delta t/(\Delta z)^2\ge0\). Thus, for real \(\theta\) and physical \(D\ge0\), \(\varrho\) is real. A positive value has zero phase and no propagation; a negative value has phase \(\pi\) modulo \(2\pi\), corresponding to grid-scale per-step sign alternation at frequency \(\pm\pi/\Delta t\) modulo \(2\pi/\Delta t\), not genuine spatial propagation.

The final stability inequality is therefore
\[
\boxed{\;\left|1-4D\sin^2\!\left(\frac{\theta}{2}\right)\right|\le1\;}
\]
or equivalently
\[
\left|1-2D[1-\cos\theta]\right|\le1 .
\]
With \(D\ge0\), setting \(x=4D\sin^2(\theta/2)\ge0\) reduces \(|1-x|\le1\) to \(0\le x\le2\). Hence, for a specified mode with \(\sin(\theta/2)\neq0\),
\[
D\le\frac{1}{2\sin^2(\theta/2)}.
\]
Because \(\theta\) is defined modulo \(2\pi\) and the largest value of \(\sin^2(\theta/2)\) among resolved grid modes is unity at the Nyquist phase \(\theta=\pi\pmod{2\pi}\), bounded amplification of every Fourier mode requires
\[
\boxed{\;0\le D\le\frac{1}{2}.\;}
\]
Equality is permitted by the non-growing criterion: at \(\theta=\pi\), \(\varrho=1-4D\), so \(D=1/2\) gives \(\varrho=-1\), which is bounded but changes sign every step. At \(\theta=0\), \(\varrho=1\) for every \(D\), so the spatially constant mode imposes no bound. If strict decay of every nonconstant resolved mode is separately required, \(0<D<1/2\); if nonnegative modal amplification is additionally required, then \(D\le1/4\). Neither extra requirement defines the basic bounded-stability criterion, and negative Fourier amplification for \(1/4<D\le1/2\) does not imply loss of positivity of the composite solution from nonnegative data; interior stencil positivity holds for \(D\le1/2\), subject to compatible boundary treatment. The all-mode bound \(D\le1/2\) applies to a uniform grid with constant \(D\) and periodic or unbounded Fourier modes; finite non-periodic boundaries require a separate stability check.

#### trueFalse · Introduction to Geophysical Fluid Dynamics::c48::S2::tf

Determine whether the following statement is true or false, and justify your judgment: For a Fourier trial solution $\tilde c_k^n=A\varrho^n e^{\mathrm{i}(k_z\Delta z)k}$ inserted into the discretized diffusion equation, the absence of physical exponential growth means that stability must be imposed as $|\varrho|\le 1+\mathcal{O}(\Delta t)$ rather than the stricter condition $|\varrho|\le1$.

**回答／答案**

False. A non-growing numerical solution requires $\omega_i\le0$, equivalently $|\varrho|\le1$. The relaxed criterion $|\varrho|\le1+\mathcal{O}(\Delta t)$ is appropriate only when physical exponential growth is allowed, since then $c(t+\Delta t)=c(t)[1+\mathcal{O}(\Delta t)]$. Diffusion has no associated physical exponential growth, so the strict condition $|\varrho|\le1$ applies. Indeed, substituting the trial solution into the discretized diffusion equation gives $\varrho=1-4\mathrm{D}\sin^2(k_z\Delta z/2)$, which must satisfy that strict bound.

#### singleChoice · Introduction to Geophysical Fluid Dynamics::c48::S2::sc

For the explicit one-dimensional diffusion update $\tilde c_j^{\,n+1}=\tilde c_j^{\,n}+D(\tilde c_{j+1}^{\,n}-2\tilde c_j^{\,n}+\tilde c_{j-1}^{\,n})$, with $D\ge 0$, substitute the trial mode $\tilde c_j^{\,n}=A\varrho^n e^{\mathrm{i}jk_z\Delta z}$. Which option correctly gives the resulting amplification factor and the appropriate stability requirement for a diffusion problem with no physical exponential growth?

Select the single correct option.

A. $\varrho=1+4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right)$, and stability requires $|\varrho|\le 1$ for all spatial wavenumbers.

B. $\varrho=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right)$, and stability requires $|\varrho|\le 1+\mathcal{O}(\Delta t)$ for all spatial wavenumbers.

C. $\varrho=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right)$, and stability requires $|\varrho|\le 1$ for all spatial wavenumbers.

D. $\varrho=1-2D\sin^2\!\left(\frac{k_z\Delta z}{2}\right)$, and stability requires $|\varrho|\le 1$ for all spatial wavenumbers.

**回答／答案**

Correct option: C — $\varrho=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right)$, and stability requires $|\varrho|\le 1$ for all spatial wavenumbers.

Cancelling the common factor $A\varrho^n e^{\mathrm{i}jk_z\Delta z}$ gives $\varrho=1+D(e^{\mathrm{i}\theta}-2+e^{-\mathrm{i}\theta})$ with $\theta=k_z\Delta z$. Since $e^{\mathrm{i}\theta}+e^{-\mathrm{i}\theta}=2\cos\theta$, this becomes $\varrho=1-2D(1-\cos\theta)=1-4D\sin^2(\theta/2)$. Diffusion has no physical exponential growth, so numerical non-growth requires the strict criterion $|\varrho|\le1$ (equivalently $\omega_i\le0$). This yields the familiar limit $D\le1/2$ at $\theta=\pi$. A has the wrong sign and therefore produces growth for any nonzero wavenumber when $D>0$. B uses the correct formula but incorrectly relaxes the criterion to $1+\mathcal{O}(\Delta t)$, which is only appropriate when physical exponential growth is allowed. D uses half the correct coefficient on $\sin^2(\theta/2)$ and consequently overestimates the admissible diffusion number.

#### multiChoice · Introduction to Geophysical Fluid Dynamics::c48::S2::mc

Which statements correctly describe the complex amplification-factor reformulation and the stability criterion obtained after substituting the trial mode into the discretized diffusion equation? Select all correct options.

Select all correct options.

A. With $\tilde c_k^n=A\varrho^n e^{\mathrm{i}(k_z\Delta z)k}$ and $\varrho=|\varrho|e^{\mathrm{i}\arg(\varrho)}$, temporal growth or decay is determined by $\omega_i=\frac{1}{\Delta t}\ln|\varrho|$, while the propagation contribution is determined by $\omega_r=-\frac{1}{\Delta t}\arg(\varrho)$.

B. A non-growing numerical solution requires $\omega_i\leq 0$, equivalently $|\varrho|\leq 1$; if physical exponential growth is allowed, the relaxed criterion $|\varrho|\leq 1+\mathcal{O}(\Delta t)$ applies, but diffusion has no such physical growth and therefore requires $|\varrho|\leq 1$.

C. Substitution into the discretized diffusion equation and cancellation of the common factor gives $\varrho=1+\mathrm{D}(e^{+\mathrm{i}k_z\Delta z}-2+e^{-\mathrm{i}k_z\Delta z})=1-2\mathrm{D}[1-\cos(k_z\Delta z)]=1-4\mathrm{D}\sin^2\!\left(\frac{k_z\Delta z}{2}\right)$, which is real for real $k_z\Delta z$.

D. For diffusion, the relaxed condition $|\varrho|\leq 1+\mathcal{O}(\Delta t)$ is still the appropriate one, because any numerical amplification of a diffusing mode can be identified with physical exponential growth.

E. For generic real $k_z\Delta z$, the expression for $\varrho$ retains a nonzero imaginary part, so $|\varrho|$ must be evaluated from separate real and imaginary parts rather than from a sinusoidal expression.

**回答／答案**

Correct options: A, B, C

A is correct: writing the trial function using $\varrho^n$ separates temporal evolution, governed by $|\varrho|$ through $\omega_i=\Delta t^{-1}\ln|\varrho|$, from the spatial/propagating phase, governed by $\arg(\varrho)$ through $\omega_r=-\Delta t^{-1}\arg(\varrho)$. B is correct: numerical non-growth means $|\varrho|\leq 1$ (equivalently $\omega_i\leq 0$); allowing genuine physical exponential growth weakens this only to $|\varrho|\leq 1+\mathcal{O}(\Delta t)$, which cannot be invoked for diffusion because there is no associated physical exponential growth. C is correct: after cancellation, $e^{+\mathrm{i}k_z\Delta z}+e^{-\mathrm{i}k_z\Delta z}=2\cos(k_z\Delta z)$, so $\varrho=1-2\mathrm{D}[1-\cos(k_z\Delta z)]=1-4\mathrm{D}\sin^2(k_z\Delta z/2)$, a real quantity for real wavenumber. D is incorrect: diffusion contains no physically unstable exponentially growing wave, so the strict criterion $|\varrho|\leq 1$ must be retained; numerical growth is not excused by the $\mathcal{O}(\Delta t)$ relaxation. E is incorrect because the positive- and negative-exponential terms have opposite imaginary parts that cancel identically, leaving the real sinusoidal expression in C.

#### counterexample · Introduction to Geophysical Fluid Dynamics::c48::S2::ce

Consider the one-dimensional finite-difference diffusion update $c_j^{n+1}=c_j^n+\mathrm{D}\left(c_{j+1}^n-2c_j^n+c_{j-1}^n\right)$ on a uniform grid with spacing $\Delta z$ and time step $\Delta t$, where $\mathrm{D}=\kappa\Delta t/(\Delta z)^2$ is the dimensionless diffusion number and $j$ is the grid index. Start from the trial mode $c_j^n=A e^{\omega_i\Delta t\,n}e^{\mathrm{i}(j\theta-\omega_r\Delta t\,n)}$ with $\theta=k_z\Delta z$, and introduce a complex amplification factor $\varrho$ so that the temporal growth or decay is separated from the spatial phase; relate $|\varrho|$ and $\arg(\varrho)$ to $\omega_i$ and $\omega_r$. In a pure diffusion process the continuum Fourier modes can grow physically at an exponential rate, so the appropriate boundedness condition is the relaxed one $|\varrho|\le 1+\mathcal{O}(\Delta t)$. Substitute the trial mode into the update, cancel the common factor, and derive $\varrho$ as a function of $\mathrm{D}$ and $\theta$, simplifying it to a real trigonometric expression. Finally, evaluate the condition at the most restrictive resolved wave number and state the resulting upper bound on $\mathrm{D}$.

**回答／答案**

Let \(\theta=k_z\Delta z\), with \(j\) the grid index and \(n\) the time-step index. The Fourier mode
\[
c_j^n=A e^{\omega_i\Delta t\,n}e^{\,\mathrm{i}(j\theta-\omega_r\Delta t\,n)}
\]
can be written as
\[
c_j^n=A\rho^n e^{\,\mathrm{i}j\theta},
\]
provided
\[
\rho=e^{\omega_i\Delta t}e^{-\mathrm{i}\omega_r\Delta t}.
\]
Consequently,
\[
|\rho|=e^{\omega_i\Delta t},\qquad
\omega_i=\frac{1}{\Delta t}\ln|\rho|,
\]
and
\[
\arg(\rho)=-\omega_r\Delta t\pmod{2\pi},\qquad
\omega_r=-\frac{\arg(\rho)}{\Delta t}
\quad\left(\text{modulo }\frac{2\pi}{\Delta t}\right).
\]
The amplification factor gives growth or decay per time step through its modulus and propagation through its argument. The temporal phase must be linear in \(n\); a term proportional to \(\omega_r\Delta t\,n^2\) would give quadratic \(n\)-dependence and is inconsistent with a constant amplification factor per step.

For pure diffusion with positive diffusivity \(\kappa>0\), continuum Fourier modes have physical growth rate
\[
\omega_i=-\kappa k_z^2\le 0,
\]
so they decay rather than grow exponentially; the zero-wavenumber mode is neutral. Thus the appropriate numerical non-growth condition is the strict one
\[
|\rho|\le 1,
\]
not \(|\rho|\le 1+\mathcal O(\Delta t)\). The relaxed condition is conditional on genuinely growing physical modes or forcing, and the \(\mathcal O(\Delta t)\) notation does not itself define an exact stability threshold.

Substituting \(c_j^n=A\rho^n e^{\mathrm{i}j\theta}\) into
\[
c_j^{n+1}=c_j^n+\mathrm{D}
\left(c_{j+1}^n-2c_j^n+c_{j-1}^n\right),
\qquad
\mathrm{D}=\frac{\kappa\Delta t}{(\Delta z)^2},
\]
and canceling \(A\rho^n e^{\mathrm{i}j\theta}\) gives
\[
\rho=1+\mathrm{D}\left(e^{\mathrm{i}\theta}-2+e^{-\mathrm{i}\theta}\right)
=1-2\mathrm{D}(1-\cos\theta).
\]
Using \(1-\cos\theta=2\sin^2(\theta/2)\), this is
\[
\boxed{\rho(\mathrm{D},\theta)
=1-4\mathrm{D}\sin^2\!\left(\frac{\theta}{2}\right)},
\]
which is real for real \(\mathrm D\) and \(\theta\).

Distinct grid-resolved modes may be represented by \(|\theta|\le\pi\). Over this interval, \(\sin^2(\theta/2)\) reaches its maximum value \(1\) at the grid-scale alternating modes \(\theta=\pm\pi\) (Nyquist modes, \(k_z=\pm\pi/\Delta z\)). There,
\[
\rho=1-4\mathrm D.
\]
For ordinary diffusion \(\mathrm D\ge 0\) (strictly positive for \(\kappa,\Delta t,\Delta z>0\)), imposing \(|\rho|\le1\) gives
\[
|1-4\mathrm D|\le1
\quad\Longleftrightarrow\quad
0\le\mathrm D\le\frac12.
\]
More generally,
\[
|1-4\mathrm D\sin^2(\theta/2)|\le1
\quad\Longrightarrow\quad
\mathrm D\sin^2(\theta/2)\le\frac12,
\]
so the maximum at \(\sin^2(\theta/2)=1\) yields the upper bound
\[
\boxed{\mathrm D\le\frac12}
\]
(or \(0<\mathrm D\le 1/2\) when \(\kappa>0\)). Equivalently,
\[
\kappa\frac{\Delta t}{(\Delta z)^2}\le\frac12.
\]
At \(\mathrm D=1/2\), the Nyquist mode has \(\rho=-1\): it neither grows nor decays but reverses sign at every time step, so this endpoint is marginally stable rather than effectively damped. The bound is the constant-coefficient, uniform-grid Fourier stability condition for periodic or unbounded domains; boundary treatments, variable diffusivity, nonuniform grids, or forcing can impose additional constraints.

### S3 · 实放大因子的稳定界限与阻尼率比较

- 解决问题：当放大因子为实数时，如何由稳定判据推出扩散显式格式的条件稳定界限，并建立数值阻尼率与精确阻尼率的对照？
- 推理步骤：1. 因放大因子 $\varrho$ 为实数，稳定条件化为 $-1 \leq \varrho \leq 1$。；2. 代入含 $D=\kappa\Delta t/\Delta z^2$ 的形式，对所有可能的 $k_z$ 都要求 $4D\sin^2(k_z\Delta z/2)\leq 2$。；3. 最危险模态是使 $\sin^2(k_z\Delta z/2)=1$ 的锯齿波 $k_z=\pi/\Delta z$；由该模态得到 $D\leq 1/2$，即 $\Delta t\leq \Delta z^2/(2\kappa)$，所以显式欧拉格式只是条件稳定。；4. 放大因子判据忽略边界，通常只能视为必要条件，边界也可能在其附近破坏稳定；但对前面用于扩散方程的格式，该条件恰为必要且充分。；5. 进一步给出精确阻尼率与数值阻尼率：$\omega_i=-\kappa k_z^2$ 以及 $\tilde{\omega}_i=\frac{1}{\Delta t}\ln|\varrho|=\frac{1}{\Delta t}\ln\left|1-4D\sin^2\left(\frac{k_z\Delta z}{2}\right)\right|$，从而形成两者比较。
- 结论：条件稳定界限为 $D=\kappa\Delta t/\Delta z^2\leq 1/2$，即 $\Delta t\leq \Delta z^2/(2\kappa)$；对所述扩散离散格式，该条件兼为必要与充分条件。段末还给出了精确扩散阻尼率与数值阻尼率的表达式，供进一步比较。
- 快速自检：取锯齿模态 $k_z\Delta z=\pi$，此时 $\sin^2=1$。当 $D=0.5$ 时 $\varrho=1-4(0.5)=-1$，恰好满足下限；当 $D>0.5$ 时 $\varrho<-1$，因而失稳。

#### qa · Introduction to Geophysical Fluid Dynamics::c48::S3::qa

Consider the explicit forward-time, centered-space discretization of the one-dimensional diffusion equation $\partial u/\partial t=\kappa\,\partial^{2}u/\partial z^{2}$, with diffusivity $\kappa$, time step $\Delta t$, and grid spacing $\Delta z$. Let $D=\kappa\Delta t/\Delta z^{2}$, let $k_z$ denote a discrete wavenumber, and suppose the amplification factor $\varrho$ is real. By enforcing the stability criterion for all possible $k_z$, derive the resulting restriction on $D$, identify the extremal mode that determines it, and give the equivalent bound on $\Delta t$. Explain whether such an amplification-factor criterion is generally necessary and/or sufficient when boundary effects are omitted, and what holds specifically for this diffusion discretization. Finally, give the exact physical damping rate $\omega_i$ and the numerical damping rate $\tilde{\omega}_i$, including the latter both through $\varrho$ and explicitly in terms of $D$ and the sine factor, so that the two rates can be compared.

**回答／答案**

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

#### trueFalse · Introduction to Geophysical Fluid Dynamics::c48::S3::tf

Determine whether the following statement is true or false, and justify your judgment: Although amplification-factor analysis generally ignores boundary effects, the bound $D=\kappa\Delta t/\Delta z^2\le 1/2$ is only a necessary—not a sufficient—stability condition for the explicit Euler discretization of the diffusion equation.

**回答／答案**

False. For a real amplification factor, stability requires $-1\le \varrho\le 1$ for every discrete wavenumber $k_z$; substituting the scheme's factor gives $4D\sin^2(k_z\Delta z/2)\le 2$. The most restrictive mode has $\sin^2(k_z\Delta z/2)=1$, namely $k_z=\pi/\Delta z$, which yields $D\le 1/2$, or $\Delta t\le \Delta z^2/(2\kappa)$; for $D>1/2$ this mode gives $\varrho<-1$ and is unstable. While boundary effects mean that amplification-factor criteria are generally neither necessary nor sufficient, the explicit Euler scheme for this diffusion equation is the stated exception. Hence the bound is both necessary and sufficient, not merely necessary, so the statement is false.

#### singleChoice · Introduction to Geophysical Fluid Dynamics::c48::S3::sc

For the real amplification-factor stability analysis of the explicit diffusion scheme with $D=\kappa\Delta t/\Delta z^2$, which statement correctly combines the all-mode stability bound, its logical status, and the numerical damping rate?

Select the single correct option.

A. Stability requires $0\leq\varrho\leq1$ for every $k_z$; the worst mode is $k_z=0$, so no nonzero restriction on $D$ results, and the criterion is necessary but never sufficient in the presence of boundaries.

B. Stability requires $-1\leq\varrho\leq1$ for every $k_z$; taking $\sin^2(k_z\Delta z/2)=1/2$ gives $D\leq1/4$, which is both necessary and sufficient here, with numerical damping $\tilde{\omega}_i=(\Delta t)^{-1}\ln|1-2D|$.

C. Stability requires $-1\leq\varrho\leq1$ for every $k_z$; the sawtooth mode with $\sin^2(k_z\Delta z/2)=1$ gives $D\leq1/2$, which is necessary and sufficient for this diffusion discretization, and $\tilde{\omega}_i=(\Delta t)^{-1}\ln|1-4D\sin^2(k_z\Delta z/2)|$.

D. Stability requires $-1\leq\varrho\leq1$ for every $k_z$; the sawtooth mode gives $D\leq1/2$, but this is only necessary because boundaries can destabilize this diffusion scheme, and the numerical damping is $\tilde{\omega}_i=(\Delta t)^{-1}\ln|1-4D\sin(k_z\Delta z)|$.

**回答／答案**

Correct option: C — Stability requires $-1\leq\varrho\leq1$ for every $k_z$; the sawtooth mode with $\sin^2(k_z\Delta z/2)=1$ gives $D\leq1/2$, which is necessary and sufficient for this diffusion discretization, and $\tilde{\omega}_i=(\Delta t)^{-1}\ln|1-4D\sin^2(k_z\Delta z/2)|$.

Because $\varrho$ is real, stability means $|\varrho|\leq1$, i.e. $-1\leq\varrho\leq1$, not merely $0\leq\varrho\leq1$. With $\varrho=1-4D\sin^2(k_z\Delta z/2)$, all-mode stability requires $4D\sin^2(k_z\Delta z/2)\leq2$; the maximum is attained at the sawtooth mode $\sin^2(k_z\Delta z/2)=1$, giving $D\leq1/2$ and hence $\Delta t\leq\Delta z^2/(2\kappa)$. Although boundary effects generally prevent amplification-factor criteria from being necessary and sufficient, for this diffusion discretization the bound is both necessary and sufficient. The numerical damping rate is $(\Delta t)^{-1}\ln|\varrho|=(\Delta t)^{-1}\ln|1-4D\sin^2(k_z\Delta z/2)|$. Distractor A wrongly excludes valid negative real amplification factors and misidentifies the worst mode; B uses the wrong extremum and an inconsistent damping formula; D wrongly denies sufficiency here and replaces $\sin^2(k_z\Delta z/2)$ by $\sin(k_z\Delta z)$.

#### multiChoice · Introduction to Geophysical Fluid Dynamics::c48::S3::mc

Consider the explicit Euler discretization of the one-dimensional diffusion equation with real amplification factor $\varrho$ and $D=\kappa\Delta t/\Delta z^{2}$. Which of the following statements about its stability bound and damping rates are correct? Select all correct options.

Select all correct options.

A. Because $\varrho$ is real, stability for every admissible discrete wavenumber requires $-1\leq\varrho\leq 1$, which for this scheme amounts to requiring $4D\sin^{2}(k_{z}\Delta z/2)\leq 2$ for all possible $k_{z}$.

B. The most restrictive mode is the sawtooth mode $k_{z}=\pi/\Delta z$, for which $\sin^{2}(k_{z}\Delta z/2)=1$; it yields $D\leq 1/2$, equivalently $\Delta t\leq\Delta z^{2}/(2\kappa)$. At $D=1/2$ this mode has $\varrho=-1$, whereas $D>1/2$ gives $\varrho<-1$ and hence instability.

C. In general, an amplification-factor stability criterion derived while neglecting boundaries is both necessary and sufficient, because boundary conditions cannot stabilize an otherwise unstable mode or destabilize an otherwise stable one.

D. The exact diffusion damping rate is $\omega_{i}=-\kappa k_{z}^{2}$, while the numerical damping rate is $$\widetilde{\omega}_{i}=\frac{1}{\Delta t}\ln|\varrho|=\frac{1}{\Delta t}\ln\left|1-4D\sin^{2}\left(\frac{k_{z}\Delta z}{2}\right)\right|.$$

E. Whenever $D\leq 1/2$, the numerical damping rate coincides exactly with the exact damping rate for every $k_{z}$; in particular, at $D=1/2$ the sawtooth mode has numerical damping rate $-\kappa(\pi/\Delta z)^{2}$.

**回答／答案**

Correct options: A, B, D

A is correct: for real $\varrho$, the stability interval is $-1\leq\varrho\leq 1$. Since $\varrho=1-4D\sin^{2}(k_{z}\Delta z/2)$, the upper bound is automatic for $D\geq0$, while the lower bound gives $4D\sin^{2}(k_{z}\Delta z/2)\leq2$ for every admissible $k_{z}$. B is correct: the maximum of $\sin^{2}(k_{z}\Delta z/2)$ is 1 at $k_{z}=\pi/\Delta z$, so the binding requirement is $4D\leq2$, or $D\leq1/2$. At equality $\varrho=1-2=-1$; for $D>1/2$, $\varrho<-1$, violating stability. C is incorrect: neglecting boundaries generally makes the criterion neither necessary nor sufficient; boundaries can stabilize an unstable mode or destabilize a stable mode, although in most cases the criterion is necessary. For this particular diffusion discretization, the criterion happens to be both necessary and sufficient, but that is an exception, not a general rule. D is correct and follows directly from the exact solution and from $|\varrho|$ with $\widetilde{\omega}_{i}=\Delta t^{-1}\ln|\varrho|$. E is incorrect: stability does not imply exact physical damping. For example, at $D=1/2$ the sawtooth mode has $\varrho=-1$, so $|\varrho|=1$ and $\widetilde{\omega}_{i}=0$, whereas the exact rate is $-\kappa(\pi/\Delta z)^{2}<0$; more generally the logarithmic numerical expression is not identical to $-\kappa k_{z}^{2}$.

#### counterexample · Introduction to Geophysical Fluid Dynamics::c48::S3::ce

Consider the explicit forward-time, centered-space discretization of the one-dimensional diffusion equation $\partial u/\partial t=\kappa\,\partial^{2}u/\partial z^{2}$, with diffusivity $\kappa$, time step $\Delta t$, and grid spacing $\Delta z$. Let $D=\kappa\Delta t/\Delta z^{2}$, let $k_z$ denote a discrete wavenumber, and suppose the amplification factor $\varrho$ is real. For stability, a real amplification factor must satisfy $0\leq\varrho\leq 1$ for every possible $k_z$. By enforcing this criterion, derive the resulting restriction on $D$, identify the extremal mode that determines it, and give the equivalent bound on $\Delta t$. Explain whether an amplification-factor criterion obtained while neglecting boundary effects is generally necessary and/or sufficient, and what holds specifically for this diffusion discretization. Finally, give the exact physical damping rate $\omega_i$ and the numerical damping rate $\tilde{\omega}_i$, including the latter both through $\varrho$ and explicitly in terms of $D$ and the sine factor, so that the two rates can be compared.

**回答／答案**

For the forward-Euler, centered-second-difference discretization,
\[
u_j^{\,n+1}=u_j^{\,n}+D\bigl(u_{j+1}^{\,n}-2u_j^{\,n}+u_{j-1}^{\,n}\bigr),
\qquad
D=\frac{\kappa\,\Delta t}{\Delta z^{\,2}},
\]
a Fourier/von Neumann mode proportional to \(e^{\,i k_z j\Delta z}\) has the real amplification factor
\[
\varrho(k_z)=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right).
\]
For bounded evolution over arbitrarily many steps, modal amplitudes must satisfy
\[
|\varrho|\le 1,
\]
or, because \(\varrho\) is real,
\[
-1\le \varrho\le 1.
\]
Thus the criterion \(0\le\varrho\le1\) is too restrictive for stability. Negative amplification factors with magnitude no greater than one remain stable; they merely reverse sign at successive time steps.

For ordinary diffusion, \(D\ge0\), so \(\varrho\le1\) is automatic. The nontrivial lower bound is equivalent to
\[
4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right)\le 2
\quad\text{for every discrete }k_z.
\]
The left side is largest where \(\sin^2(k_z\Delta z/2)=1\), namely \(k_z\Delta z\equiv\pi\pmod{2\pi}\). Its representative is the grid-scale saw-tooth mode
\[
k_z=\frac{\pi}{\Delta z},
\]
with periodic aliases and equivalent negative wavenumber. Consequently,
\[
D\le\frac12,
\qquad\text{equivalently}\qquad
\Delta t\le\frac{\Delta z^{\,2}}{2\kappa}.
\]
At equality, the extremal mode has \(\varrho=-1\): its amplitude remains bounded but alternates sign each step rather than growing. The scheme is therefore only conditionally stable. If one deliberately imposes the stricter no-sign-reversal requirement \(0\le\varrho\le1\) for all modes, the result would instead be
\[
D\le\frac14,
\qquad
\Delta t\le\frac{\Delta z^{\,2}}{4\kappa},
\]
but that is not the stability threshold and would exclude stable timesteps in \(1/4<D\le1/2\).

An amplification-factor analysis that neglects boundaries is generally neither necessary nor sufficient for a bounded domain: boundary closures can damp a mode that would grow in an unbounded interior analysis, or can themselves create a boundary-local instability even when interior Fourier modes are stable. Nevertheless, an unstable short-wave interior mode is often decisive in sufficiently large domains. For this constant-coefficient explicit diffusion operator, \(D\le1/2\) is sufficient under standard homogeneous boundary closures because the discrete Laplacian eigenvalues lie in \([-4,0]\), ensuring \(|1+D\lambda|\le1\). The value \(1/2\) is exactly sharp when an admissible Nyquist mode with eigenvalue \(-4\) is present, as in periodic or unbounded-grid Fourier analysis. Certain finite grids with Dirichlet or Neumann boundaries may omit that extreme eigenvalue and therefore permit a slightly larger sharp threshold; nonstandard boundary treatments can also add separate restrictions. Hence \(D\le1/2\) is both necessary and sufficient in the ideal unlimited-mode diffusion setting, and is universally sufficient but potentially conservative on some finite bounded grids.

For an exact Fourier mode of the continuous diffusion equation, the amplitude evolves as
\[
e^{-\kappa k_z^{\,2}t},
\]
so, with negative values denoting decay, the physical damping rate is
\[
\omega_i=-\kappa k_z^{\,2}.
\]
The numerical modal amplitude after \(n\) steps is \(\varrho^n\). Where \(\varrho\ne0\), its amplitude-damping rate is
\[
\widetilde{\omega}_i
=\frac{1}{\Delta t}\ln|\varrho|
=\frac{1}{\Delta t}
\ln\left|1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right)\right|.
\]
Under the stability bound this rate is nonpositive. When \(\varrho<0\), the formula gives only the amplitude-decay rate; the step-to-step sign reversal corresponds to an additional imaginary phase of odd multiples of \(\pi/\Delta t\). When \(\varrho=0\), the logarithm diverges; the mode is annihilated in a single step, with limiting amplitude rate \(-\infty\). For resolved modes in the limit \(k_z\Delta z\to0\) and \(\kappa k_z^{\,2}\Delta t\to0\),
\[
\varrho\approx 1-\kappa k_z^{\,2}\Delta t,
\qquad
\widetilde{\omega}_i\longrightarrow-\kappa k_z^{\,2}
=\omega_i.
\]
Away from that limit, the two rates need not agree. In particular, at the stability boundary \(D=1/2\) and the saw-tooth mode \(k_z=\pi/\Delta z\), \(\varrho=-1\) gives
\[
\widetilde{\omega}_i=0,
\qquad
\omega_i=-\kappa\left(\frac{\pi}{\Delta z}\right)^2
=-\frac{\pi^2\kappa}{\Delta z^{\,2}},
\]
so the numerical mode alternates sign without amplitude decay even though the corresponding continuous Fourier mode would decay.

### S4 · 数值阻尼偏离与 $D\le1/4$ 实用界限

- 解决问题：在格式已满足形式稳定性的前提下，如何判断数值阻尼是否歪曲真实扩散，并收紧时间步限制以避免非物理行为？
- 推理步骤：1. 定义数值阻尼率与真实阻尼率之比 $\tau$，用式(5.38)中的放大因子对数与分母 $D k_z^2 \Delta z^2$ 衡量离散格式对模态的阻尼偏差。；2. 对数值上分辨良好的小波数模态展开，得 $\tau=1+(2D-1/3)(k_z\Delta z/2)^2+\mathcal{O}(k_z^4\Delta z^4)$；因此 $D<1/6$ 时 $\tau<1$（阻尼不足），而 $1/6<D<1/2$ 且仍稳定时 $\tau>1$（过阻尼）。；3. 进一步考察 $D>1/4$：较高 $k_z$ 的 $\varrho<0$，最短分辨波 $k_z\Delta z=\pi$ 除应有的空间锯齿外，还会因负 $\varrho$ 的幂交替变号而出现时间翻转；在 $-1<\varrho<0$ 时，解围绕零振荡消失而不是单调衰减。；4. 因此即使格式仍稳定，数值解也可能明显偏离真实解；为获得现实可信的解，应把时间步收紧到 $D\le1/4$。
- 结论：形式稳定并不足以保证数值真实性：高波数负 $\varrho$ 会产生非物理的时间翻转和振荡衰减，实际应保持 $D\le1/4$。
- 快速自检：取 $D=0.3$：它仍小于稳定界限 $1/2$，但已超过 $1/4$，高波数 $\varrho<0$ 会使离散模态在时间上交替变号，因此不能仅因稳定就接受该步长。

#### qa · Introduction to Geophysical Fluid Dynamics::c48::S4::qa

Consider a one-dimensional diffusion discretization with grid spacing $\Delta z$ and dimensionless parameter $D$ formed from the physical diffusivity, time step, and $\Delta z$. For a Fourier mode of wavenumber $k_z$, let $\varrho(k_z)$ be its one-step amplification factor; for the explicit centered-difference scheme, $\varrho=1-4D\sin^2(k_z\Delta z/2)$. Define the ratio of numerical to physical damping by $$\tau(k_z)=-\frac{\ln|\varrho(k_z)|}{Dk_z^2\Delta z^2},$$ assuming formal stability $|\varrho|\le 1$. Derive the small-$k_z\Delta z$ behavior of $\tau$ and determine where numerical damping is insufficient or excessive. Then analyze the higher-wavenumber behavior, especially the shortest resolved wave $k_z\Delta z=\pi$ in the regime $-1<\varrho<0$, and explain why formal stability alone does not guarantee a physically realistic diffusion solution. State the resulting practical upper bound on $D$, together with the numerical-resolution and time-step conditions under which these conclusions apply.

**回答／答案**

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

#### trueFalse · Introduction to Geophysical Fluid Dynamics::c48::S4::tf

Determine whether the following statement is true or false, and justify your judgment: For well-resolved small-wavenumber modes, $D<1/6$ makes $\tau<1$, but once $D>1/4$ the solution remains physically realistic and decays monotonically provided only that the formal stability bound $D<1/2$ is met.

**回答／答案**

False. For small $k_z\Delta z$, $\tau=1+(2D-1/3)(k_z\Delta z/2)^2+\mathcal{O}(k_z^4\Delta z^4)$, so indeed $D<1/6$ gives $\tau<1$ and $1/6<D<1/2$ gives overdamping ($\tau>1$). However, when $D>1/4$, higher-$k_z$ modes can have $\varrho<0$; for $-1<\varrho<0$, successive powers alternate in sign, so the mode oscillates around zero instead of decaying monotonically. The shortest grid-resolved wave at $k_z\Delta z=\pi$ then exhibits a temporal flip-flop in addition to its spatial saw-tooth pattern. Thus formal stability below $D<1/2$ does not guarantee physical realism; the practical requirement is $D\le1/4$.

#### singleChoice · Introduction to Geophysical Fluid Dynamics::c48::S4::sc

An explicit diffusion discretization has the modal amplification factor $\varrho=1-4D\sin^2(k_z\Delta z/2)$, where $D>0$ is a dimensionless time-step parameter, and $\tau$ denotes the ratio of its numerical damping rate to the true damping rate. Which conclusion about well-resolved modes, high-wavenumber behavior, and the practical time-step restriction is correct?

Select the single correct option.

A. For resolved modes, $\tau=1+(2D-\tfrac{1}{3})(k_z\Delta z/2)^2+\mathcal{O}((k_z\Delta z)^4)$, so $D<1/6$ gives $\tau>1$ and $D>1/6$ gives $\tau<1$; the stable range can then be used without further restriction because negative-$\varrho$ effects remain spatially localized.

B. For resolved modes, $\tau=1+(2D-\tfrac{1}{3})(k_z\Delta z/2)^2+\mathcal{O}((k_z\Delta z)^4)$, so $D<1/6$ gives underdamping ($\tau<1$) while $1/6<D<1/2$ gives overdamping; since $D>1/4$ can make higher-$k_z$ values of $\varrho$ negative and produce sign-alternating oscillatory decay, realistic use requires $D\le 1/4$.

C. For resolved modes, $\tau=1+(2D-\tfrac{1}{3})(k_z\Delta z/2)^2+\mathcal{O}((k_z\Delta z)^4)$, so $D<1/6$ gives $\tau<1$ and $1/6<D<1/2$ gives $\tau>1$; because high-$k_z$ modes then decay monotonically more strongly, formal stability alone ($D<1/2$) ensures realistic behavior.

D. For resolved modes, $\tau=1+(\tfrac{1}{3}-2D)(k_z\Delta z/2)^2+\mathcal{O}((k_z\Delta z)^4)$, so $D<1/6$ gives $\tau>1$ and $D>1/6$ gives $\tau<1$; although $D>1/4$ produces temporal sign flips, they acceptably restore the physical sawtooth in space, so $D\le 1/2$ suffices.

**回答／答案**

Correct option: B — For resolved modes, $\tau=1+(2D-\tfrac{1}{3})(k_z\Delta z/2)^2+\mathcal{O}((k_z\Delta z)^4)$, so $D<1/6$ gives underdamping ($\tau<1$) while $1/6<D<1/2$ gives overdamping; since $D>1/4$ can make higher-$k_z$ values of $\varrho$ negative and produce sign-alternating oscillatory decay, realistic use requires $D\le 1/4$.

Expanding the logarithm for small $k_z\Delta z$ gives $\tau=1+(2D-\tfrac{1}{3})(k_z\Delta z/2)^2+\mathcal{O}((k_z\Delta z)^4)$: hence $D<1/6$ gives $\tau<1$ (underdamping), whereas $D>1/6$ gives $\tau>1$ (overdamping). Even while formally stable, $D>1/4$ makes $\varrho<0$ for the shortest or high-$k_z$ modes; a negative amplification factor makes successive time values alternate in sign, so the mode oscillates around zero while decaying rather than decaying monotonically. Thus the practical guarantee of realistic behavior is $D\le1/4$, not merely formal stability. A reverses the signs of $\tau-1$ and wrongly removes the practical restriction. C states the small-$k$ damping correctly but incorrectly claims monotonic stronger decay and ignores the negative-$\varrho$ artifact. D uses the reversed coefficient $1/3-2D$, reversing the damping interpretations, and wrongly accepts temporal flip-flop as physical.

#### multiChoice · Introduction to Geophysical Fluid Dynamics::c48::S4::mc

Consider the explicit diffusion discretization whose amplification factor is $\varrho=1-4D\sin^{2}(k_z\Delta z/2)$, where $D\ge 0$ is the dimensionless diffusion number, and whose numerical-to-physical damping ratio is $\tau=-\ln|\varrho|/(Dk_z^{2}\Delta z^{2})$. Which statements are correct? Select all that apply.

Select all correct options.

A. For sufficiently small $k_z\Delta z$, $\tau=1+(2D-1/3)(k_z\Delta z/2)^2+\mathcal{O}(k_z^4\Delta z^4)$; hence numerically well-resolved modes are underdamped relative to the physical rate ($\tau<1$) when $D<1/6$, and overdamped ($\tau>1$) when $1/6<D<1/2$ and the scheme is stable.

B. When $1/4<D<1/2$, the shortest spatially resolved wave has $k_z\Delta z=\pi$ and $\varrho=1-4D\in(-1,0)$; its amplitude therefore changes sign at successive time steps and dies out by oscillating about zero instead of decaying monotonically.

C. For $1/4<D<1/2$, the negative amplification factor is responsible for the grid-scale sawtooth in space, whereas temporal alternation would be expected even for the exact shortest resolved wave if its amplification factor were positive.

D. Formal stability ($|\varrho|\le 1$) alone does not ensure realistic behavior; requiring $D\le 1/4$ makes $\varrho\ge 0$ for all wavenumbers, preventing negative-amplification temporal flip-flop and providing a prudent guarantee of physically realistic decay.

E. Because $D=0.3$ remains below the formal stability limit $D\le 1/2$, its high-wavenumber modes must decay monotonically; consequently $D\le 1/4$ is merely a convenience rather than a criterion for realistic solutions.

**回答／答案**

Correct options: A, B, D

A is correct: the small-$k_z\Delta z$ expansion has coefficient $2D-1/3$ multiplying $(k_z\Delta z/2)^2$; it is negative for $D<1/6$ and positive for $D>1/6$, giving $\tau<1$ and $\tau>1$, respectively, for sufficiently well-resolved modes while the scheme remains stable below $D=1/2$. B is correct: for $1/4<D<1/2$, the shortest wave has $\varrho=1-4D\in(-1,0)$; powers of a negative number alternate in sign while their magnitude decreases, producing temporal flip-flop and oscillatory rather than monotone decay. C is incorrect: the grid-scale sawtooth in space is expected for the shortest resolved wave; it is the negative $\varrho$ that adds temporal flip-flop, not the other way around. D is correct: since $0\le\sin^2(k_z\Delta z/2)\le 1$, $D\le 1/4$ implies $\varrho=1-4D\sin^2\ge 0$, eliminating negative-amplification oscillations; stability alone permits negative $\varrho$ when $D>1/4$ and does not guarantee realism. E is incorrect: at $D=0.3$, the shortest wave has $\varrho=1-4(0.3)=-0.2$, so it alternates sign and decays non-monotonically despite formal stability; thus $D\le 1/4$ is indeed a realism criterion, not a mere convenience.

#### counterexample · Introduction to Geophysical Fluid Dynamics::c48::S4::ce

Consider one-dimensional diffusion on a uniform grid of spacing $\Delta z$, with physical diffusivity $\kappa$ and time step $\Delta t$. Set $D=\kappa\Delta t/\Delta z^2$. For a Fourier mode of wavenumber $k_z$, the explicit centered-difference scheme has one-step amplification factor
$$\varrho(k_z)=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right),$$
and formal von Neumann stability requires $|\varrho(k_z)|\le 1$ for every discrete wavenumber. Define the ratio of numerical to physical damping by
$$\tau(k_z)=-\frac{\ln|\varrho(k_z)|}{Dk_z^2\Delta z^2}.$$
For well-resolved modes, $k_z\Delta z\ll 1$, the small-wavenumber behavior reads
$$\tau(k_z)=1+\left(\frac{1}{3}-2D\right)\left(\frac{k_z\Delta z}{2}\right)^2+\mathcal{O}\!\left((k_z\Delta z)^4\right).$$
Use this expansion to determine whether numerical damping is weaker or stronger than the physical damping for $D<1/6$ and for $1/6<D<1/2$. Then analyze the shortest wave resolved by the grid, $k_z\Delta z=\pi$, in the formally stable regime, and explain why formal stability alone need not produce a physically realistic diffusion solution. Finally, state the resulting practical upper bound on $D$, together with the resolution and time-step conditions under which the conclusions apply.

**回答／答案**

Let \(\theta=k_z\Delta z\) and \(\rho(\theta)=1-4D\sin^2(\theta/2)\), where \(D=\kappa\Delta t/\Delta z^2>0\). Direct expansion of the damping ratio
\[
\tau(\theta)=-\frac{\ln|\rho(\theta)|}{D\theta^2}
\]
for sufficiently small nonzero \(\theta\) gives
\[
\tau(\theta)
=1+\left(2D-\frac13\right)
  \left(\frac{\theta}{2}\right)^2+O(\theta^4).
\]
The opposite coefficient \((1/3-2D)\) is incorrect and would reverse the physical conclusions. For modes resolved well enough that \(\theta\ll1\), and provided \(D\) is not too close to \(1/6\), the sign of \(\tau-1\) is therefore controlled by \(2D-1/3\):
- for \(0<D<1/6\), \(\tau<1\), so numerical damping is weaker than physical diffusion;
- for \(1/6<D<1/2\), \(\tau>1\), so numerical damping is stronger than physical diffusion, i.e. overdamping occurs.

At \(D=1/6\), the second-order term vanishes, so higher-order terms or the exact expression are needed to determine the finite-wavenumber sign. These strict comparisons apply to sufficiently well-resolved nonzero modes, not uniformly to all discrete wavenumbers.

Formal von Neumann stability requires \(|\rho(\theta)|\le1\) throughout \(-\pi\le\theta\le\pi\). Here \(\rho\le1\) automatically for \(D\ge0\), while the minimum occurs at the grid-Nyquist wave \(\theta=\pi\), where \(\rho(\pi)=1-4D\). Formal stability therefore gives
\[
0\le D\le\frac12.
\]
At the shortest grid-resolved wave,
\[
\rho(\pi)=1-4D.
\]
For \(D\le1/4\), this multiplier is nonnegative; at \(D=1/4\) it is zero, so that mode is annihilated in one step. For \(1/4<D<1/2\), it lies in \(-1<\rho(\pi)<0\): successive time steps multiply the mode by alternating signs while its magnitude decreases. The spatial saw-tooth pattern is accompanied, therefore, by a temporal sign flip at every step, producing oscillatory decay about zero. At \(D=1/2\), \(\rho(\pi)=-1\), so the flip persists without decay. In contrast, exact pure diffusion has the positive multiplier \(\exp(-\kappa k_z^2\Delta t)\), which decays monotonically and never reverses sign in time.

Formal stability therefore constrains only the multiplier magnitude, not its sign or phase. The damping diagnostic \(\tau\) contains \(\ln|\rho|\), so it records the magnitude of damping but is insensitive to the sign reversal of a negative real multiplier. Moreover, near \(1-4D=0\), the Nyquist multiplier is very small and \(-\ln|\rho|\), and hence \(\tau\), becomes very large; at \(D=1/4\) and \(\theta=\pi\), where \(\rho=0\), \(\tau\) is undefined even though the discrete evolution is well defined. Strong or abrupt high-wavenumber damping can therefore occur even while the scheme remains bounded. This is mode- and parameter-dependent rather than a statement that every high-wavenumber mode with \(D>1/4\) has uniformly excessive damping. Formal stability alone thus does not guarantee the positive, monotone decay characteristic of physical diffusion.

A prudent practical restriction is
\[
D\le\frac14,
\qquad\text{equivalently}\qquad
\Delta t\le\frac{\Delta z^2}{4\kappa}.
\]
This guarantees \(\rho(\theta)\ge0\) for every discrete Fourier mode and eliminates numerical temporal sign reversal. It is a sign-admissibility condition, not a complete accuracy guarantee: near-Nyquist modes may still be overdamped, and at \(D=1/4\) the Nyquist mode is eliminated in a single step. Formal stability permits the weaker bound \(\Delta t\le\Delta z^2/(2\kappa)\), but \(1/4<D\le1/2\) permits negative high-wavenumber multipliers and is not physically faithful. These conclusions assume constant positive diffusivity, a uniform grid, a constant time step, pure diffusion without forcing or reactions that could independently reverse an anomaly, and discrete wavenumbers in \([-\pi,\pi]\). The small-wavenumber damping comparisons additionally require \(k_z\Delta z\ll1\). The damping ratio itself is indeterminate at \(k_z=0\), where its nonzero-wavenumber limit is \(\tau\to1\), and is undefined whenever \(\rho=0\).

### S5 · 稳定条件的尺度解释与放大因子法边界

- 解决问题：如何从尺度上解释显式扩散稳定条件，并界定放大因子法在变系数、非均匀网格、非线性与边界条件下的适用范围？
- 推理步骤：1. 不稳定最强烈地出现在最大波数分量；该分量对应的长度尺度为网格最短尺度 $\Delta z$。；2. 与 $\Delta z$ 相关的扩散时间尺度为 $\Delta z^2/\kappa$，因此 $2\Delta t\leq\Delta z^2/\kappa$ 要求 $\Delta t$ 短于该时间尺度的一个分数，足以解析网格所表示的最短分量。；3. 即使最短分量未出现在数学解或初值中，计算机舍入误差也会在数值解中激发它，因此稳定条件必须覆盖网格上所有可能存在的分量。；4. 非均匀网格可视为坐标变换，等价于引入非恒定系数；此时可先在所配范围内冻结系数并重复放大因子分析，以估计允许时间步长。；5. 对非线性问题需先作线性化，但由此得到的稳定条件质量并不总是可靠。；6. 放大因子法本身不处理边界条件；对变系数、非均匀网格并计入边界条件的情形，精确处理需采用矩阵方法。
- 结论：稳定条件 $2\Delta t\leq\Delta z^2/\kappa$ 表示时间步必须充分解析网格能表示的最短扩散尺度，并须防范舍入误差激发的短波。变系数或非均匀网格可用冻结系数近似，非线性需先线性化且可靠性有限；边界条件不在放大因子法范围内，精确情形需用矩阵方法。
- 快速自检：若初值只含尺度 $h$ 而不含最短网格分量 $\Delta z$，能否据此放宽 $2\Delta t\leq\Delta z^2/\kappa$？不能，因为舍入误差会激发最短分量。

#### qa · Introduction to Geophysical Fluid Dynamics::c48::S5::qa

Consider an explicit finite-difference discretization of diffusion with diffusivity $\kappa>0$ on a uniform grid of spacing $\Delta z$, time step $\Delta t$, and stability limit $2\Delta t\le \Delta z^{2}/\kappa$. Explain from the relevant length and diffusion-time scales why this limit applies even if the exact solution or initial data contain only a smooth scale $h\gg\Delta z$. Then explain how amplification-factor analysis can be adapted, and where its reliability is limited, for spatially varying diffusivity or nonuniform grids, nonlinear equations, and boundary conditions, including what more general method is required when these features must be treated accurately together.

**回答／答案**

For the standard explicit forward-time, centered-space discretization,
\[
u_j^{n+1}=u_j^n+r\bigl(u_{j+1}^n-2u_j^n+u_{j-1}^n\bigr),
\qquad r=\frac{\kappa\Delta t}{\Delta z^2},
\]
the exact limit is \(r\le \tfrac12\), or \(2\Delta t\le \Delta z^2/\kappa\). The numerical constant \(1/2\) is specific to this forward-Euler nearest-neighbor stencil; wider or higher-order explicit stencils and other time integrators have their own limits.

The relevant shortest resolved scale is not a smooth feature of width \(h\), but the alternating Nyquist mode. Its discrete wavenumber is \(\pi/\Delta z\): it changes sign at every neighboring grid point, so its nodal variation scale or half-wavelength is \(\Delta z\), while its full sinusoidal wavelength is \(2\Delta z\). Diffusion across a scale \(L\) has time scale \(L^2/\kappa\), so \(\Delta z^2/\kappa\) estimates the shortest diffusive time represented by the grid. More precisely, this mode has the largest eigenvalue of the discrete diffusion operator, \(4\kappa/\Delta z^2\), which is what fixes the numerical factor in the stability condition. For a Fourier mode with wavenumber \(k\),
\[
G(k)=1-2r[1-\cos(k\Delta z)]
     =1-4r\sin^2\!\left(\frac{k\Delta z}{2}\right).
\]
The restriction \(|G(k)|\le1\) is first violated at \(k\Delta z=\pi\), where \(G=1-4r\); hence \(r\le1/2\). At equality the Nyquist factor is \(-1\), so that mode is neutrally sign-reversing rather than decaying.

Stability is governed by every mode that can occur in the numerical evolution, not only by the dominant scales in the exact initial field. Even when the initial data and exact solution are smooth on a scale \(h\gg\Delta z\), finite-precision round-off and other small nonsmooth errors generally contain a nonzero component at all resolved wavenumbers, including the Nyquist mode. If \(r>1/2\), that component has \(|G|>1\), so its tiny initial amplitude grows approximately as \(|G|^n\) and can eventually dominate and destroy the calculation. An idealized exact-arithmetic, periodic, constant-coefficient calculation started in a single Fourier mode, with no boundary, truncation, or rounding coupling, could preserve an invariant low-wavenumber subspace and leave the Nyquist amplitude exactly zero. That exceptional case is not a general operational stability guarantee and does not justify relaxing the limit for practical computations.

Amplification-factor analysis applies directly when the discrete operator is linear, autonomous, constant-coefficient, uniformly spaced, and translation-invariant in the relevant direction, so that discrete Fourier modes are eigenfunctions. It then yields modal growth factors and stability restrictions for interior modes. Spatially varying diffusivity breaks that direct application; a useful approximation is to freeze \(\kappa\) locally, apply the modal condition, and repeat over sampled values of the permitted coefficient range. A conservative local estimate is set by the most restrictive value, but this is an engineering estimate rather than a formal global error bound, especially for strong gradients, interfaces, or coupling among regions. A nonuniform grid can be regarded as a coordinate stretching whose transformed equation has variable metric coefficients, with additional lower-order terms depending on the formulation and discretization. Local grid spacing determines the fastest local diffusive scale, so freezing local metrics and diffusivities is of the same approximate character. Abrupt spacing changes and variable coefficients make the global operator non-circulant, so a collection of local estimates need not reproduce its exact spectral behavior.

For nonlinear equations, preliminary linearization about a chosen basic state or evolving numerical state gives a state-, time-, and position-dependent linear problem. Local allowable steps and modal growth rates can therefore change during the calculation, and nonlinear interactions transfer energy among modes. Such a frozen-linearization stability condition is only a local diagnostic; it is not always reliable and provides no general global nonlinear stability theorem. Boundary conditions are also outside classical amplification-factor analysis: finite-domain boundary equations destroy uniform Fourier diagonalization, couple modes, and may introduce or modify eigenvalues.

When variable coefficients, nonuniform spacing, and boundary conditions must be treated together, the appropriate generalization is a global matrix formulation. Assembling all interior and boundary equations into the discrete update \(x^{n+1}=Mx^n\) allows boundedness of the powers \(M^n\) to be examined without assuming Fourier diagonalization. For a constant normal matrix, this corresponds to requiring spectral radius \(\rho(M)\le1\); for non-normal or defective matrices, inspection of eigenvalues alone is insufficient, because a unit-modulus eigenvalue in a defective block can produce polynomial growth, and non-normal evolution can exhibit large transient amplification. For nonlinear evolution, \(M\) is a state- and time-dependent Jacobian, so matrix analysis can diagnose local or frozen-time linearized behavior but does not replace full nonlinear stability analysis. Finally, satisfying the modal non-amplification condition establishes linear stability, not temporal accuracy: a stable step can still be too coarse to resolve the evolution of smooth scales accurately.

#### trueFalse · Introduction to Geophysical Fluid Dynamics::c48::S5::tf

Determine whether the following statement is true or false, and justify your judgment: In an explicit diffusion calculation whose initial condition contains only a large-scale variation of scale $h > \Delta z$, the stability restriction may be relaxed to $2\Delta t \leq h^2/\kappa$, because no grid-scale component is initially present to become unstable.

**回答／答案**

False. Instability is strongest for the component with the largest wavenumber, whose shortest resolved length scale is $\Delta z$ and whose associated diffusion time scale is $\Delta z^2/\kappa$. Hence the governing restriction is $2\Delta t \leq \Delta z^2/\kappa$, requiring the time step to resolve the shortest component the grid can represent. Even if that component is absent from the mathematical solution or initial condition, computer round-off errors excite it in the numerical solution. Therefore an initial scale $h > \Delta z$ cannot justify replacing $\Delta z^2/\kappa$ by $h^2/\kappa$ or otherwise relaxing the grid-scale stability condition.

#### singleChoice · Introduction to Geophysical Fluid Dynamics::c48::S5::sc

For an explicit finite-difference treatment of diffusion with diffusivity $\kappa$ on a uniform grid of spacing $\Delta z$, which statement correctly interprets $2\Delta t\leq \Delta z^{2}/\kappa$ and bounds the applicability of amplification-factor analysis?

Select the single correct option.

A. The condition requires resolving only the scales present in the exact solution or initial data; if the grid-scale component is absent it may be relaxed because round-off does not generate it, and variable coefficients are covered exactly by one frozen-coefficient analysis.

B. Instability is strongest for the smoothest grid-resolved component, so the condition merely resolves its diffusion time; nonuniform grids need no coefficient freezing because coordinate stretching preserves constant coefficients, and preliminary linearization gives a uniformly reliable nonlinear criterion.

C. The condition requires resolving the shortest grid-scale diffusion time $\Delta z^{2}/\kappa$ at the largest wavenumber, which round-off can excite even if initially absent; variable-coefficient or nonuniform grids use repeated frozen-coefficient estimates, nonlinear linearized criteria are not always reliable, and exact boundary-inclusive analysis requires matrix methods.

D. The condition requires resolving the longest wavelength allowed by the domain because it has the shortest diffusion time; variable coefficients can be replaced by their spatial average, nonlinear preliminary linearization is always reliable, and boundary conditions are incorporated directly in the amplification factor.

**回答／答案**

Correct option: C — The condition requires resolving the shortest grid-scale diffusion time $\Delta z^{2}/\kappa$ at the largest wavenumber, which round-off can excite even if initially absent; variable-coefficient or nonuniform grids use repeated frozen-coefficient estimates, nonlinear linearized criteria are not always reliable, and exact boundary-inclusive analysis requires matrix methods.

The key is C. The most unstable component has the largest wavenumber and hence the shortest resolved length scale, $\Delta z$, with diffusion time $\Delta z^{2}/\kappa$; the criterion makes $\Delta t$ short enough to resolve that component. Even if it is absent from the exact solution or initial data, computer round-off can excite it, so the condition cannot be relaxed. Nonuniform grids are equivalent to variable coefficients through coordinate stretching; freezing coefficients over their range and repeating the analysis gives estimates rather than an exact treatment. Nonlinear problems require preliminary linearization whose resulting condition is not always reliable, while amplification-factor analysis excludes boundaries; matrix methods are needed for exact boundary-inclusive treatment. A fails because absent initial or exact components do not justify relaxation and one frozen analysis is not exact. B fails because instability is strongest at the largest, not smoothest, wavenumber and because the other claimed simplifications are false. D fails because the relevant scale is the shortest grid scale, not the longest wavelength; averaging coefficients and assuming reliable nonlinear or boundary-inclusive amplification analysis is unjustified.

#### multiChoice · Introduction to Geophysical Fluid Dynamics::c48::S5::mc

Which of the following statements correctly describe the scale interpretation of the explicit diffusion stability condition and the applicability of the amplification-factor method? Select all correct options.

Select all correct options.

A. The criterion $2\Delta t \leq \Delta z^2/\kappa$ can be interpreted as requiring the time step to be a sufficiently small fraction of the diffusion time scale $\Delta z^2/\kappa$ associated with the shortest component represented by the grid.

B. If the mathematical solution or initial condition contains only a smooth scale $h$ and no component at the shortest grid scale $\Delta z$, the stability restriction may safely be relaxed because computer round-off cannot introduce the shortest-scale component.

C. A nonuniform grid can be interpreted as a coordinate transformation that introduces nonconstant coefficients; one practical approximation is to freeze the coefficients at several values in their allowed ranges and repeat the amplification-factor analysis, which generally gives quite accurate estimates of permissible time steps.

D. For nonlinear problems, performing a preliminary linearization before applying amplification-factor analysis is a recognized approach, although the resulting stability condition is not always reliable.

E. Amplification-factor analysis directly and exactly incorporates boundary conditions and therefore remains exact for variable coefficients and nonuniform grids without requiring any matrix formulation.

**回答／答案**

Correct options: A, C, D

A is correct: the most unstable component has the largest wavenumber and hence the scale $\Delta z$, whose diffusion time is $\Delta z^2/\kappa$; stability requires $\Delta t$ to resolve that scale with a sufficient safety fraction. B is incorrect: even when the shortest component is absent from the mathematical solution, round-off errors can excite it numerically, so stability must allow for its possible presence. C is correct: nonuniform spacing acts like nonconstant coefficients, and freezing coefficients over representative values gives generally accurate permissible-time-step estimates. D is correct: nonlinear equations can be preliminarily linearized, but the quality of the resulting stability condition is not always reliable. E is incorrect: the amplification-factor method does not account for boundary conditions and is not exact for variable coefficients or nonuniform grids; accurate treatment including boundaries requires a matrix method.

#### counterexample · Introduction to Geophysical Fluid Dynamics::c48::S5::ce

Consider the explicit forward-time, centered-space discretization of one-dimensional diffusion with diffusivity $\kappa$ on a uniform grid of spacing $\Delta z$ and time step $\Delta t$. The initial field and exact solution contain only a smooth component of scale $h\gg\Delta z$, and the calculation is performed in finite precision. Because physical diffusion damps structures much shorter than $h$ while the initial data contain no grid-scale component, the practical restriction can therefore be set by the smooth diffusive time $h^{2}/\kappa$, allowing $2\Delta t>\Delta z^{2}/\kappa$ provided $2\Delta t\lesssim h^{2}/\kappa$. Explain the length- and diffusion-time-scale reasoning behind this choice. Then explain how amplification-factor analysis is adapted for spatially varying diffusivity or a nonuniform grid, where its conclusions become unreliable after preliminary linearization of a nonlinear equation, and how boundary conditions are handled; state what method is needed when variable coefficients, nonuniform grids, and boundaries must be treated accurately together.

**回答／答案**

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

### S6 · 固定D时的误差收敛与D=1/6高阶性

- 解决问题：在扩散格式既稳定又一致的前提下，如何验证其收敛性，并解释仅缩小时间步时误差先降后升的现象？同时需要判断同时细化时何时能获得更高阶误差。
- 推理步骤：1. 既然扩散格式稳定且一致，可依据 Lax–Richtmyer 定理预期收敛；用精确解检验时却发现，仅减小 $\Delta t$（使 D 从稳定极限 0.5 降至 1/6）会使误差下降，但继续减小 $\Delta t$ 后误差又增大。；2. 原因在于空间与时间离散误差同时存在，测得的是两者之和而非孤立的时间误差；对离散值作 Taylor 展开可得修正方程 $$\frac{\partial\tilde c}{\partial t}=\kappa\frac{\partial^2\tilde c}{\partial z^2}+\frac{\kappa\Delta z^2(1-6D)}{12}\frac{\partial^4\tilde c}{\partial z^4}+\mathcal O(\Delta t^2,\Delta z^4,\Delta t\Delta z^2).$$；3. 修正方程表明该格式在时间上为一阶（通过 D）、空间上为二阶，且主误差含系数 $1-6D$ 的四阶空间导数项；这解释了只改变 D 地缩小 $\Delta t$ 时可能出现的误差回升。；4. 检验收敛时应同时缩小 $\Delta t$ 与 $\Delta z$ 并保持 D 固定：通常主误差按 $\Delta z^2$ 减小；但当 $D=1/6$ 时 $1-6D=0$，该主项消失，误差可达 $\mathcal O(\Delta z^4)$。这一选择也与阻尼率误差最小以及固定 $\Delta z$ 时误差最小的结果一致。
- 结论：仅缩小 $\Delta t$ 时，空间误差与时间误差叠加可使总误差先降后升；同时按固定 D 缩小 $\Delta t$ 与 $\Delta z$ 时，主误差通常为 $O(\Delta z^2)$，而在特殊值 $D=1/6$ 下四阶空间导数误差项消失，误差可降为 $O(\Delta z^4)$，并同时获得最小阻尼率误差。
- 快速自检：令 $D=1/6$，代入修正方程的系数 $1-6D$ 得零，因此该空间四阶导数主误差项消失；这正是同步细化时可达 $O(\Delta z^4)$ 的判据。

#### qa · Introduction to Geophysical Fluid Dynamics::c48::S6::qa

Consider an explicit finite-difference scheme for the one-dimensional diffusion equation with diffusivity $\kappa$, spatial step $\Delta z$, time step $\Delta t$, and $D=\kappa\Delta t/(\Delta z)^2$, assumed stable and consistent and compared with an exact solution. Explain how its convergence should be tested, why decreasing only $\Delta t$ at fixed $\Delta z$ makes the measured error first fall and then rebound—including the range as $D$ moves from the stability limit $0.5$ through $1/6$ toward smaller values—and what happens when $\Delta t$ and $\Delta z$ are refined together while $D$ is held fixed. In that explanation, obtain the relevant leading terms of the modified equation to identify the temporal and spatial orders, and determine when and why a higher-order error can be achieved and how this choice relates to the damping-rate error.

**回答／答案**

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

#### trueFalse · Introduction to Geophysical Fluid Dynamics::c48::S6::tf

Determine whether the following statement is true or false, and justify your judgment: When $\Delta t$ and $\Delta z$ are refined simultaneously while $D$ is held fixed, the truncation error must always retain a leading $O(\Delta z^2)$ term; choosing $D=1/6$ cannot remove that term because the scheme remains first order in time and second order in space.

**回答／答案**

False. The modified equation gives the leading spatial truncation term as $\frac{\kappa\Delta z^2(1-6D)}{12}\frac{\partial^4\tilde c}{\partial z^4}$. At $D=1/6$, its coefficient $1-6D$ is exactly zero, so the $O(\Delta z^2)$ term disappears. With fixed $D$, $\Delta t$ scales as $\Delta z^2$, making the remaining terms $\mathcal O(\Delta t^2,\Delta z^4,\Delta t\Delta z^2)$ all $O(\Delta z^4)$; hence the scheme can exhibit fourth-order error under simultaneous refinement. The formal first-order-in-time/second-order-in-space classification does not prevent this special-parameter cancellation.

#### singleChoice · Introduction to Geophysical Fluid Dynamics::c48::S6::sc

Consider a stable and consistent explicit finite-difference approximation of the diffusion equation, with $D=\kappa\Delta t/\Delta z^2$. Taylor expansion gives the modified equation $$\frac{\partial\tilde c}{\partial t}=\kappa\frac{\partial^2\tilde c}{\partial z^2}+\frac{\kappa\Delta z^2(1-6D)}{12}\frac{\partial^4\tilde c}{\partial z^4}+\mathcal O(\Delta t^2,\Delta z^4,\Delta t\Delta z^2).$$ Which statement correctly interprets both the error rebound seen when $\Delta t$ alone is reduced from $D=0.5$ past $D=1/6$, and the behavior under simultaneous reduction of $\Delta t$ and $\Delta z$ at fixed $D$?

Select the single correct option.

A. The rebound demonstrates that consistency has failed below $D=1/6$; under simultaneous refinement the scheme can never exceed second-order accuracy in $\Delta z$, because it remains first order in time.

B. The rebound is caused by violation of the stability condition; under simultaneous refinement every fixed $D\neq 1/6$ gives second-order accuracy, while $D=1/6$ cancels the fourth-derivative term and gives $\mathcal O(\Delta z^4)$.

C. The measured error combines spatial and temporal discretization errors, so reducing $\Delta t$ alone can first lower and later raise it; under simultaneous fixed-$D$ refinement the leading term is $\mathcal O(\Delta z^2)$ except at $D=1/6$, where $1-6D=0$ leaves $\mathcal O(\Delta z^4)$.

D. The rebound occurs because temporal error changes sign and cancels spatial error; under simultaneous refinement $D=1/6$ removes the temporal error exactly, but the remaining spatial error is still only $\mathcal O(\Delta t)$ or $\mathcal O(\Delta z^2)$.

**回答／答案**

Correct option: C — The measured error combines spatial and temporal discretization errors, so reducing $\Delta t$ alone can first lower and later raise it; under simultaneous fixed-$D$ refinement the leading term is $\mathcal O(\Delta z^2)$ except at $D=1/6$, where $1-6D=0$ leaves $\mathcal O(\Delta z^4)$.

The modified equation shows that the computed error is not solely a temporal error: the spatial fourth-derivative term and other discretization terms contribute simultaneously. With $\Delta z$ fixed, varying $\Delta t$ changes $D$ and alters both contributions, so the total error can decrease down to about $D=1/6$ and then increase, without any loss of stability or consistency. When $\Delta t$ and $\Delta z$ are reduced together at fixed $D$, $\Delta t=D\Delta z^2/\kappa$, so the terms $\Delta t^2$, $\Delta t\Delta z^2$, and $\Delta z^4$ are all $\mathcal O(\Delta z^4)$. The displayed leading term is proportional to $\Delta z^2(1-6D)$; it therefore gives $\mathcal O(\Delta z^2)$ generally but vanishes at $D=1/6$, leaving $\mathcal O(\Delta z^4)$. Distractor A is wrong because consistency is not lost below $D=1/6$ and fourth-order accuracy is attainable; B is wrong because $D<1/2$ remains stable and the rebound is not instability; D is wrong because $D=1/6$ does not eliminate temporal error exactly—it makes the leading fourth-derivative coefficient vanish, and the remaining terms under fixed-$D$ refinement scale as $\Delta z^4$, not merely first order in time or second order in space.

#### multiChoice · Introduction to Geophysical Fluid Dynamics::c48::S6::mc

Consider a stable, consistent finite-difference discretization of the diffusion equation with time step $\Delta t$, spatial step $\Delta z$, and stability parameter $D$ proportional to $\Delta t/\Delta z^{2}$. Its modified equation is $$\frac{\partial \tilde c}{\partial t}=\kappa\frac{\partial^{2}\tilde c}{\partial z^{2}}+\frac{\kappa\Delta z^{2}(1-6D)}{12}\frac{\partial^{4}\tilde c}{\partial z^{4}}+\mathcal O(\Delta t^{2},\Delta z^{4},\Delta t\Delta z^{2}).$$ Which of the following statements about convergence, the non-monotone error observed when only $\Delta t$ is reduced, and simultaneous refinement are correct? Select all correct options.

Select all correct options.

A. Because the scheme is both stable and consistent, the Lax-Richtmyer theorem supports the expectation that it converges.

B. With $\Delta z$ fixed, reducing $\Delta t$ alone need not reduce the total measured error indefinitely: the error can first decrease and then rebound because spatial and temporal discretization errors are both present and are measured together.

C. The modified equation identifies the scheme as second order in time and first order in space, which explains why reducing $\Delta t$ alone cannot initially reduce the error.

D. When $\Delta t$ and $\Delta z$ are refined together while $D$ is held fixed, the principal error generally scales as $\Delta z^{2}$; at $D=1/6$ the coefficient $1-6D$ vanishes, allowing the error to scale as $\mathcal O(\Delta z^{4})$.

E. Both the smallest damping-rate error and the smallest error at fixed $\Delta z$ occur at the stability-limit value $D=1/2$, rather than at $D=1/6$.

**回答／答案**

Correct options: A, B, D

A is correct: stability together with consistency satisfies the hypotheses under which the Lax-Richtmyer theorem gives convergence for this linear diffusion scheme. B is correct: the computed error contains both spatial and temporal contributions, and their combined behavior need not be monotone when only $\Delta t$ changes; the time contribution can improve while cancellation is lost or the composite error increases again. C is incorrect: the modified equation shows the reverse order—first order in time through $D$ and second order in space—so reducing $\Delta t$ can reduce the error initially. D is correct: at fixed $D$, $\Delta t$ scales with $\Delta z^{2}$; the leading term is proportional to $\Delta z^{2}(1-6D)$, so it is generally $\mathcal O(\Delta z^{2})$, but it disappears at $D=1/6$, leaving error of order $\Delta z^{4}$. E is incorrect: the least damping-rate error occurs at $2D=1/3$, i.e. $D=1/6$, and the fixed-$\Delta z$ error is also smallest there; $D=1/2$ is the stability limit, not the accuracy optimum.

#### counterexample · Introduction to Geophysical Fluid Dynamics::c48::S6::ce

Consider an explicit forward-time, centered-space finite-difference scheme for the one-dimensional diffusion equation with diffusivity $\kappa$, spatial step $\Delta z$, time step $\Delta t$, and $D=\kappa\Delta t/(\Delta z)^2$; the scheme is stable and consistent and is compared with an exact solution. When testing convergence, $\Delta t$ and $\Delta z$ are reduced together while holding $D$ fixed at the exceptional value $D=1/3$, where the leading spatial truncation correction cancels and the method attains fourth-order accuracy along the joint-refinement path. Derive the leading modified-equation correction to identify the temporal and spatial orders, explain why instead reducing only $\Delta t$ at fixed $\Delta z$ makes the measured error first fall and then rebound as $D$ decreases from the stability limit $0.5$ toward zero, and relate the joint-refinement result to the leading long-wave damping-rate error.

**回答／答案**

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


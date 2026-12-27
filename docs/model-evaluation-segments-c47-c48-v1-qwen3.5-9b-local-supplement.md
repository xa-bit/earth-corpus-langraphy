# Chunk 47 / 48 Qwen3.5-9B Local Supplement

- 源 run：`segments-c47-c48-v1`
- 测评 run：`segments-c47-c48-v1-qwen3.5-9b-local-supplement-v1`
- 作答温度：0.2
- 作答模式：source
- 评判模型：`deepseek-v4.1-flash`
- 每模型并发：3
- 状态：`completed`

## 连接预检

| 模型 | API modelId | 结果 | 说明 |
|---|---|---|---|
| qwen3.5-9b-local | qwen3.5-9b | 通过 | OK |
| deepseek-v4.1-flash | deepseek-v4.1-flash | 通过 | OK |

## 得分

| 模型 | 已答 | 正确 | 部分正确 | 错误 | 异常 | 平均得分 |
|---|---:|---:|---:|---:|---:|---:|
| qwen3.5-9b-local | 65 | 34 | 12 | 19 | 3 | 61.5% |

## 按题型得分

| 模型 | 题型 | 数量 | 正确 | 部分 | 错误 | 平均得分 |
|---|---|---:|---:|---:|---:|---:|
| qwen3.5-9b-local | multiChoice | 13 | 11 | 0 | 2 | 84.6% |
| qwen3.5-9b-local | singleChoice | 13 | 12 | 0 | 1 | 92.3% |
| qwen3.5-9b-local | trueFalse | 13 | 5 | 0 | 8 | 38.5% |
| qwen3.5-9b-local | qa | 13 | 2 | 9 | 2 | 50% |
| qwen3.5-9b-local | counterexample | 13 | 4 | 3 | 6 | 42.3% |

## 非满分作答

### qwen3.5-9b-local · qa · Introduction to Geophysical Fluid Dynamics::c47::S1::qa

- 分数：0.5（partial）
- 评判：The final flux relation, down-gradient interpretation, and effective factor u_e Δx are correct. However, the model inconsistently defines the right-to-left flux as negative and then subtracts it, producing contradictory intermediate algebra despite the correct final expression. It also omits the decisive caveat that Δc/Δx is only a signed finite-interval/secant estimate of the local gradient when the interval is small or the profile approximately linear, along with some sign-convention assumptions.

**题目**

Two adjacent well-mixed cells along the $x$-axis have substance concentrations $c_1$ (left) and $c_2$ (right), with center-to-center spacing $\Delta x$. To construct a heuristic parameterization of unresolved turbulent dispersion, assume there is no net bulk flow between the cells; exchange is represented by a single eddy transporting fluid with speed $u_e>0$ from left to right on one flank and with equal speed in the opposite direction on its other flank. Taking positive flux from left to right and defining flux as mass transported per unit time per unit area perpendicular to $x$, derive the net flux $q$. Rewrite it using $\Delta c=c_2-c_1$, then multiply and divide by $\Delta x$ to express it in terms of the concentration gradient, and explain what the resulting proportionality says about how unresolved dispersive flux depends on the concentration field and the scale factor $u_e\Delta x$. State the assumptions under which the sign interpretation is valid.

**模型回答**

### Derivation of Net Flux $q$

**1. Definition of Individual Fluxes**
Let the left cell (1) have concentration $c_1$ and the right cell (2) have concentration $c_2$. The exchange is driven by a single eddy moving fluid with speed $u_e$ from left to right and $-u_e$ from right to left.
*   **Flux from left to right ($q_{1\to2}$):** The eddy transports mass from cell 1 to cell 2.
    $$q_{1\to2} = c_1 u_e$$
*   **Flux from right to left ($q_{2\to1}$):** The eddy transports mass from cell 2 to cell 1.
    $$q_{2\to1} = c_2 (-u_e) = -c_2 u_e$$

**2. Calculation of Net Flux**
The net flux $q$ (positive defined from left to right) is the difference between the forward and backward transport:
$$q = q_{1\to2} - q_{2\to1} = c_1 u_e - (-c_2 u_e) = c_1 u_e - c_2 u_e$$
Factoring out $u_e$:
$$q = -u_e (c_2 - c_1)$$
Defining the concentration difference $\Delta c = c_2 - c_1$:
$$q = -u_e \Delta c$$

**3. Reformulation in Terms of Concentration Gradient**
To express this in terms of the concentration gradient, multiply and divide by the center-to-center spacing $\Delta x$:
$$q = - \left( u_e \Delta x \right) \frac{\Delta c}{\Delta x}$$

### Interpretation and Conclusion

**Physical Meaning:**
The resulting expression $q = -(u_e \Delta x) \frac{\Delta c}{\Delta x}$ reveals that the unresolved dispersive flux is **proportional to the negative concentration gradient**.
*   **Directionality:** The negative sign ensures that mass always diffuses from regions of high concentration to regions of low concentration (down the gradient), consistent with Fick's Law of diffusion.
*   **Scale Factor ($u_e \Delta x$):** The proportionality constant is the product of the eddy velocity scale ($u_e$) and the grid length scale ($\Delta x$). This product acts as the **eddy diffusivity** ($K$). It indicates that the efficiency of turbulent mixing depends on both the intensity of the turbulent velocity fluctuations and the spatial scale over which the exchange occurs.

**Assumptions for Valid Sign Interpretation:**
The sign interpretation (flux directed down the gradient) is valid under the following specific assumptions:
1.  **No Mean Advection:** There is no net bulk flow between the cells; the exchange is purely due to turbulent fluctuations (eddies).
2.  **Symmetric Exchange:** The magnitude of the velocity transporting fluid from left to right is equal to the magnitude transporting fluid from right to left ($|u_{left\to right}| = |u_{right\to left}| = u_e$).
3.  **Local Homogeneity:** The concentration $c$ is treated as uniform within each discrete cell (well-mixed assumption), so the concentration carried by the eddy is representative of the entire cell's content.

**参考答案**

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

### qwen3.5-9b-local · counterexample · Introduction to Geophysical Fluid Dynamics::c47::S1::ce

- 分数：0（wrong）
- 评判：The model correctly derives q=-(u_e Δx)(Δc/Δx), but then explicitly accepts the false premise that down-gradient interpretation requires c1<c2. It fails to correct that the same closure holds under either ordering, with the flux sign reversing appropriately when c1>c2.

**题目**

Two adjacent well-mixed cells along the $x$-axis contain a substance at concentrations $c_1$ (left) and $c_2$ (right), with center-to-center spacing $\Delta x$. Suppose $c_1<c_2$ for definiteness. To construct a heuristic parameterization of unresolved turbulent dispersion, assume there is no net bulk flow between the cells; exchange is represented by a single eddy moving fluid from left to right at speed $u_e>0$ on one flank and at the same speed in the opposite direction on its other flank. Taking positive flux from left to right and defining flux as mass transported per unit time per unit area perpendicular to $x$, derive the net flux $q$. Rewrite it using $\Delta c=c_2-c_1$, multiply and divide by $\Delta x$, and express the result in terms of $\Delta c/\Delta x$. State what the resulting proportionality implies about the unresolved dispersive flux and the scale factor $u_e\Delta x$, and explain why the algebraic closure and its down-gradient sign interpretation require the particular ordering $c_1<c_2$ rather than being applicable when the concentrations are reversed.

**模型回答**

### Derivation of Net Flux $q$

Consider two adjacent well-mixed cells separated by a distance $\Delta x$ with concentrations $c_1$ (left) and $c_2$ (right). We assume no net bulk flow; exchange is driven solely by a single eddy moving fluid from left to right at speed $u_e$ and from right to left at speed $-u_e$.

The flux $q$ is defined as the mass transported per unit time per unit area perpendicular to the $x$-axis, with the positive direction being from left to right.
1.  **Flux from left to right ($q_{1\to2}$):** The eddy carries fluid from cell 1 to cell 2 at velocity $u_e$.
    $$q_{1\to2} = c_1 u_e$$
2.  **Flux from right to left ($q_{2\to1}$):** The eddy carries fluid from cell 2 to cell 1 at velocity $-u_e$.
    $$q_{2\to1} = c_2 (-u_e) = -c_2 u_e$$

The net flux $q$ is the difference between the forward and backward transport:
$$q = q_{1\to2} + q_{2\to1} = c_1 u_e - c_2 u_e = -u_e(c_2 - c_1)$$

Defining the concentration difference as $\Delta c = c_2 - c_1$, we have:
$$q = -u_e \Delta c$$

To express this in terms of the concentration gradient, we multiply and divide by the spacing $\Delta x$:
$$q = -u_e \Delta x \left( \frac{\Delta c}{\Delta x} \right)$$

### Conditions and Interpretation

**Conditions:**
*   **No Net Bulk Flow:** The mean velocity is zero; transport is purely dispersive due to turbulent fluctuations (eddies).
*   **Local Homogeneity:** Each cell is well-mixed, so concentration is uniform within each cell ($c_1, c_2$).
*   **Single Eddy Approximation:** The complex turbulent spectrum is parameterized by a single characteristic eddy velocity $u_e$ acting across the interface.
*   **Sign Convention:** Positive flux is defined from left to right.

**Implications of the Proportionality:**
The resulting expression $q = -(u_e \Delta x) \frac{\Delta c}{\Delta x}$ reveals two critical physical insights:
1.  **Down-gradient Transport:** The negative sign indicates that the net flux is directed from regions of high concentration to regions of low concentration (opposite to the gradient). This mimics Fick's Law of diffusion, where the eddy diffusivity is effectively $K \sim u_e \Delta x$.
2.  **Scale Factor ($u_e \Delta x$):** The term $u_e \Delta x$ acts as the effective diffusion coefficient. It implies that the dispersive capacity depends on both the intensity of the turbulent velocity ($u_e$) and the spatial scale of the mixing ($\Delta x$). Larger eddies or larger grid spacing result in stronger mixing.

**Necessity of the Ordering $c_1 < c_2$:**
The algebraic closure yielding a strictly **down-gradient** sign relies on the specific ordering $c_1 < c_2$ (i.e., $\Delta c > 0$) in the heuristic derivation:
*   If $c_1 < c_2$, then $\Delta c > 0$. The term $-u_e \Delta c$ becomes negative, correctly predicting a net flux to the left (toward lower concentration).
*   If the concentrations were reversed ($c_1 > c_2$), then $\Delta c < 0$. The term $-u_e \Delta c$ would become positive, predicting a net flux to the right.
*   **Crucial Distinction:** While the formula $q = -K \nabla c$ holds regardless of the specific values, the *heuristic derivation* using a single scalar $u_e$ assumes the eddy moves "fast" from the low side to the high side and "fast" from the high side to the low side with equal magnitude. The sign of the result is entirely determined by the sign of $\Delta c$. If one were to blindly apply a fixed positive velocity vector without defining the concentration difference relative to the flow direction, the sign would flip incorrectly. The condition $c_1 < c_2$ ensures that the "down-gradient" logic (flux opposes the gradient) is algebraically consistent with the physical intuition that mass flows from high to low. Without this ordering (or a general definition of $\Delta c$), the simple product $-u_e \Delta c$ does not automatically guarantee a flux toward lower concentration unless the sign of $\Delta c$ is explicitly handled. Thus, the specific ordering validates the "down-gradient" interpretation in this simplified scalar model.

**参考答案**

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

### qwen3.5-9b-local · trueFalse · Introduction to Geophysical Fluid Dynamics::c47::S2::tf

- 分数：0（wrong）
- 评判：客观键精确比对：模型 true；参考 false。

**题目**

Determine whether the following statement is true or false, and justify your judgment: For a numerical model that resolves scales only down to its grid scale $\Delta x$, the unresolved turbulent diffusivity is dominated by the shortest unresolved eddies, because they have the fastest fluctuations and therefore produce the largest $\mathring{u}\Delta x$.

**模型回答**

True. The unresolved turbulent diffusivity is dominated by the largest unresolved eddies (those at the grid scale $\Delta x$) because, according to Kolmogorov scaling, eddy velocities decrease as the eddy size decreases; consequently, the product of velocity and length scale ($\mathring{u}\Delta x$) is maximized at the largest available unresolved scale.

**参考答案**

False. The claim reverses the dependence on eddy scale. Unresolved eddies shorter than $\Delta x$ have slower fluctuating velocities and thus lower diffusivities, so $\mathring{u}\Delta x$ is greatest at the largest unresolved scale. Consequently, unresolved diffusion is dominated by eddies of scale $\Delta x$, giving $D=\mathring{u}(\Delta x)\Delta x=A\epsilon^{1/3}\Delta x^{4/3}$, rather than by the shortest unresolved eddies.

### qwen3.5-9b-local · counterexample · Introduction to Geophysical Fluid Dynamics::c47::S2::ce

- 分数：0（wrong）
- 评判：The answer accepts the false premise and applies q=-D dc/dx and D~uΔx without noting that the local gradient closure requires the scalar variation scale to be much larger than Δx. It never identifies that significant sub-cell structure invalidates the closure or that a nonlocal/subgrid-aware parameterization is needed.

**题目**

Consider a one-dimensional turbulent scalar-transport model whose cells have size $\Delta x$ and whose neighboring cells exchange scalar $c$ through eddies of characteristic speed $\mathring{u}$ and size $\Delta x$. Suppose the concentration field contains significant variations on scales much shorter than $\Delta x$, so that $c$ can change appreciably within a single cell. Approximating the net exchange across a cell face as the continuous law $q=-D\,dc/dx$, explain why the net exchange is controlled by the cell-to-cell concentration difference and gradient, why diffusion is directed from high to low concentration and tends to homogenize the scalar, what happens to the net flux and the turbulent fluctuations when $dc/dx=0$, and what $D$ represents together with its dimensions. Then, for a numerical model that resolves only down to $\Delta x$ and parameterizes all shorter eddies, determine which unresolved scale dominates $D$, and give both $D=\mathring{u}(\Delta x)\Delta x$ and its scaling $D=A\,\varepsilon^{1/3}\Delta x^{4/3}$ in terms of the turbulent rate parameter $\varepsilon$ and a coefficient $A$.

**模型回答**

### Decisive Derivation and Analysis

**1. Control by Concentration Difference and Gradient**
The net exchange flux $q$ across a cell face is controlled by the concentration difference because, in the absence of a gradient ($c_1 = c_2$), the stochastic exchange of scalar $c$ by eddies is symmetric: the flux from cell 1 to 2 is exactly compensated by the flux from 2 to 1, resulting in zero net transport. A net flux arises only when there is a concentration difference, which manifests macroscopically as the concentration gradient $dc/dx$. Thus, the flux is proportional to this gradient.

**2. Direction and Homogenization Mechanism**
Diffusion is directed from high to low concentration (down-gradient). Mathematically, the negative sign in $q = -D\,dc/dx$ ensures that if $dc/dx > 0$ (concentration increases to the right), the flux $q$ is negative, meaning transport occurs to the left (from high to low). This process transfers scalar mass from regions of high concentration to regions of low concentration, causing the high side to decrease and the low side to increase until they equalize. Consequently, diffusion acts to homogenize the scalar field.

**3. Behavior when $dc/dx = 0$**
When $dc/dx = 0$, the net diffusive flux $q$ becomes exactly zero. However, turbulent fluctuations (eddies) do not cease; they continue to mix the scalar. The lack of net flux implies that the forward and backward exchanges are perfectly balanced, resulting in no macroscopic change in the mean concentration field at that instant, though microscopic mixing persists.

**4. Physical Meaning and Dimensions of $D$**
The coefficient $D$ represents the **turbulent diffusion coefficient** (or eddy diffusivity). It quantifies the efficiency of turbulent mixing, acting as the proportionality constant between the macroscopic flux and the concentration gradient.
*   **Dimensions:** Since flux $q$ has dimensions $[L^{-2}T^{-1} \cdot M]$ (mass per area per time) and gradient $dc/dx$ has dimensions $[M L^{-4}]$ (concentration per length), $D$ must have dimensions of **Length squared per Time ($\mathrm{L}^2\mathrm{T}^{-1}$)**.
*   **Derivation:** $D$ is the product of the characteristic eddy speed $\mathring{u}$ and the eddy size $\Delta x$ ($D = \mathring{u}\Delta x$).

**5. Dominant Unresolved Scale and Scaling Relation**
In a numerical model resolving only down to $\Delta x$, all eddies with size $d < \Delta x$ are unresolved and must be parameterized. Since eddy velocity scales with size (smaller eddies move slower), the diffusivity contribution $D \propto \mathring{u}(d)d$ decreases as the scale $d$ decreases. Therefore, the **largest unresolved scale**, which is the grid scale **$\Delta x$**, dominates the total parameterized diffusion.

Using Kolmogorov scaling where eddy velocity $\mathring{u} \propto \varepsilon^{1/3} \Delta x^{1/3}$ (with $\varepsilon$ being the turbulent kinetic energy dissipation rate), the diffusion coefficient scales as:
$$ D = \mathring{u}(\Delta x)\Delta x = A\,\varepsilon^{1/3}\Delta x^{4/3} $$
where $A$ is a dimensionless constant.

### Conclusion
The net turbulent flux is driven by the concentration gradient, transporting scalar down-gradient to homogenize the field; net flux vanishes at zero gradient despite ongoing turbulence. The diffusion coefficient $D$ (dimensions $\mathrm{L}^2\mathrm{T}^{-1}$) is dominated by the largest unresolved eddies at the grid scale $\Delta x$, yielding the scaling $D = A\,\varepsilon^{1/3}\Delta x^{4/3}$.

**参考答案**

Because turbulent eddies exchange fluid in both directions across a cell face, equal concentrations in neighboring cells give equal and opposite gross exchanges that cancel in the net flux. A cell-to-cell concentration difference leaves a residual exchange proportional to the gradient, approximated by the down-gradient law \(q=-D\,dc/dx\) with \(D>0\). Thus scalar moves from high to low concentration, removing it from the high side and adding it to the low side, so diffusion smooths gradients and tends to homogenize the field. When \(dc/dx=0\), the net flux vanishes, although turbulent velocity and scalar fluctuations and equal-and-opposite exchanges continue. The coefficient \(D\) is the turbulent (eddy) diffusivity, not a molecular property; its estimate is \(D\sim\mathring{u}\Delta x\), with dimensions \([D]=\mathrm{L}^{2}\mathrm{T}^{-1}\).

This gradient closure presumes that the resolved concentration changes slowly over the eddy scale. If significant structure occurs inside a cell, \(q=-D\,dc/dx\) is only an effective closure and a subgrid distribution or face reconstruction may be needed. For a model resolving only to \(\Delta x\) and parameterizing all shorter eddies, the largest unresolved scales, of order \(\Delta x\), dominate because eddy velocities and diffusivities decrease toward smaller scales. Hence
\[
D=\mathring{u}(\Delta x)\Delta x,
\qquad
D=A\,\varepsilon^{1/3}\Delta x^{4/3},
\]
where \(\varepsilon\) is the turbulent energy-transfer or dissipation rate parameter, with dimensions \(\mathrm{L}^{2}\mathrm{T}^{-3}\), and \(A\) is a closure coefficient.

### qwen3.5-9b-local · qa · Introduction to Geophysical Fluid Dynamics::c47::S2::qa

- 分数：0.5（partial）
- 评判：The answer gives the gradient-diffusion law, sign/homogenization behavior, zero-gradient interpretation, largest-unresolved-scale dominance, and both required diffusivity forms. However, it incorrectly assigns flux q dimensions [c]/T and then writes inconsistent dimension algebra that would give L/T rather than L²/T; it also overstates A as necessarily order unity and omits key applicability caveats.

**题目**

Consider a one-dimensional model of turbulent scalar transport in which a scalar concentration $c$ varies on scales much larger than the eddy or grid scale $\Delta x$, and neighboring cells exchange material through turbulent motions of characteristic speed $\mathring{u}$. Let $q$ denote the net scalar flux across a cell face and $D$ the turbulent diffusivity. Explain how the discrete exchange can be approximated as a continuous flux and obtain its law; address why the net exchange is controlled by the concentration gradient, its direction and homogenizing effect, the state when $dc/dx=0$ while turbulent fluctuations continue, and the interpretation and dimensions of $D$. Then, for a numerical model that resolves only down to $\Delta x$ and must parameterize all shorter eddies, determine which unresolved scale dominates $D$ and give both its product form in terms of $\mathring{u}(\Delta x)$ and $\Delta x$ and its scaling in terms of a coefficient $A$, the relevant turbulent rate parameter $\varepsilon$, and $\Delta x$.

**模型回答**

### Derivation of the Continuous Flux Law
When the scalar concentration $c$ varies on scales much larger than the eddy scale $\Delta x$, the discrete exchange of material between neighboring cells can be approximated as a continuous process. Consider two adjacent cells with concentrations $c(x)$ and $c(x+\Delta x)$. The net flux $q$ across the interface is driven by the difference in concentration. If $c$ is uniform ($dc/dx = 0$), the forward and backward turbulent exchanges exactly cancel, resulting in zero net flux. Thus, the net flux is proportional to the concentration difference, which in the continuous limit becomes the gradient $dc/dx$.

Since turbulent motions transport material from regions of high concentration to low concentration (down-gradient), the flux opposes the gradient. This yields the **Fickian diffusion law**:
$$ q = -D \frac{dc}{dx} $$
where $D$ is the turbulent diffusivity.

### Physical Interpretation and Conditions
*   **Control by Gradient:** The net exchange is controlled by $dc/dx$ because diffusion is a statistical averaging process; without a concentration difference, random turbulent fluctuations result in zero net transport.
*   **Direction and Homogenization:** The negative sign indicates "down-gradient" transport (high to low). This acts to homogenize the scalar field, reducing gradients until $dc/dx \to 0$.
*   **State at $dc/dx = 0$:** When the gradient vanishes, the *net* diffusive flux $q$ becomes zero. However, turbulent fluctuations ($\mathring{u}$) continue to exist; they merely transport equal amounts of scalar in both directions, maintaining a uniform concentration rather than changing it.
*   **Dimensions of $D$:** Since flux $q$ has dimensions $[c]/[T]$ (concentration per time) and gradient $dc/dx$ has $[c]/[L]$, the diffusivity $D$ must have dimensions:
    $$ [D] = \frac{[q]}{[dc/dx]} = \frac{[c]/[T]}{[c]/[L]} = \mathrm{L}^2\mathrm{T}^{-1} $$

### Dominant Scale and Scaling Law
In a numerical model resolving only down to the grid scale $\Delta x$, all eddies with scales $d < \Delta x$ must be parameterized. The turbulent diffusivity is the product of the characteristic eddy velocity $\mathring{u}(d)$ and the eddy size $d$ ($D \sim \mathring{u} d$).
*   **Dominant Scale:** Smaller eddies possess slower velocities and thus lower diffusivities. Consequently, the **largest unresolved scale**, $\Delta x$, dominates the total parameterized diffusion.
*   **Product Form:** Using the grid scale as the characteristic length:
    $$ D = \mathring{u}(\Delta x) \Delta x $$
*   **Scaling Form:** Assuming Kolmogorov scaling where the velocity of an eddy of size $d$ scales as $\mathring{u}(d) \sim (\varepsilon d)^{1/3}$ (where $\varepsilon$ is the turbulent kinetic energy dissipation rate), substituting $d = \Delta x$ gives:
    $$ D = A \varepsilon^{1/3} \Delta x^{4/3} $$
    where $A$ is a dimensionless constant of order unity.

**参考答案**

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

### qwen3.5-9b-local · singleChoice · Introduction to Geophysical Fluid Dynamics::c47::S3::sc

- 分数：0（wrong）
- 评判：客观键精确比对：模型 "A"；参考 "C"。

**题目**

In a geophysical fluid dynamics model whose horizontal grid spacing satisfies $\Delta x \approx \Delta y \gg \Delta z$, which option gives the appropriate three-dimensional anisotropic diffusion fluxes for a concentration field $c(x,y,z,t)$ and the correct net-import balance for a fixed elementary volume $dx\,dy\,dz$?

Select the single correct option.

A. $q_x=-\mathcal{A}\,\partial c/\partial x$, $q_y=-\mathcal{A}\,\partial c/\partial y$, $q_z=-\kappa\,\partial c/\partial z$, and $\frac{d}{dt}(c\,dx\,dy\,dz)=[q_x(x+dx,y,z)-q_x(x,y,z)]\,dy\,dz+[q_y(x,y+dy,z)-q_y(x,y,z)]\,dx\,dz+[q_z(x,y,z+dz)-q_z(x,y,z)]\,dx\,dy$.

B. $q_x=-\kappa\,\partial c/\partial x$, $q_y=-\kappa\,\partial c/\partial y$, $q_z=-\mathcal{A}\,\partial c/\partial z$, and $\frac{d}{dt}(c\,dx\,dy\,dz)=[q_x(x,y,z)-q_x(x+dx,y,z)]\,dy\,dz+[q_y(x,y,z)-q_y(x,y+dy,z)]\,dx\,dz+[q_z(x,y,z)-q_z(x,y,z+dz)]\,dx\,dy$.

C. $q_x=-\mathcal{A}\,\partial c/\partial x$, $q_y=-\mathcal{A}\,\partial c/\partial y$, $q_z=-\kappa\,\partial c/\partial z$, and $\frac{d}{dt}(c\,dx\,dy\,dz)=[q_x(x,y,z)-q_x(x+dx,y,z)]\,dy\,dz+[q_y(x,y,z)-q_y(x,y+dy,z)]\,dx\,dz+[q_z(x,y,z)-q_z(x,y,z+dz)]\,dx\,dy$.

D. $q_x=-\mathcal{A}\,\partial c/\partial x$, $q_y=-\mathcal{A}\,\partial c/\partial y$, $q_z=-\mathcal{A}\,\partial c/\partial z$, and $\frac{d}{dt}(c\,dx\,dy\,dz)=[q_x(x,y,z)-q_x(x+dx,y,z)]\,dy\,dz+[q_y(x,y,z)-q_y(x,y+dy,z)]\,dx\,dz+[q_z(x,y,z)-q_z(x,y,z+dz)]\,dx\,dy$.

**模型回答**

Answer: A

**Justification:**
The problem specifies a geophysical fluid dynamics (GFD) model where horizontal grid spacing ($\Delta x, \Delta y$) is much larger than vertical spacing ($\Delta z$). Consequently, horizontal and vertical turbulent diffusion coefficients must differ: $\mathcal{A}$ for horizontal directions ($x, y$) and $\kappa$ for the vertical direction ($z$). This yields the flux components $q_x = -\mathcal{A}\,\partial c/\partial x$, $q_y = -\mathcal{A}\,\partial c/\partial y$, and $q_z = -\kappa\,\partial c/\partial z$.

Regarding the net-import balance for the elementary volume $dx\,dy\,dz$, the conservation of mass requires that the rate of change of the substance inside the volume equals the **net import** (flux entering minus flux leaving).
- For the $x$-direction, the flux enters at $x$ and leaves at $x+dx$. The net import is $[q_x(x) - q_x(x+dx)]\,dy\,dz$.
- Similarly for $y$ and $z$.

Option A correctly combines the anisotropic flux definitions with the correct "inlet minus outlet" formulation for the net import balance. Option B uses the wrong sign convention for the balance (calculating net export instead of import), while Options C and D incorrectly assign the same diffusivity $\mathcal{A}$ to the vertical direction.

**参考答案**

Correct option: C — $q_x=-\mathcal{A}\,\partial c/\partial x$, $q_y=-\mathcal{A}\,\partial c/\partial y$, $q_z=-\kappa\,\partial c/\partial z$, and $\frac{d}{dt}(c\,dx\,dy\,dz)=[q_x(x,y,z)-q_x(x+dx,y,z)]\,dy\,dz+[q_y(x,y,z)-q_y(x,y+dy,z)]\,dx\,dz+[q_z(x,y,z)-q_z(x,y,z+dz)]\,dx\,dy$.

Because the horizontal and vertical grid scales differ greatly, the horizontal fluxes must use $\mathcal{A}$ while the vertical flux must use the distinct diffusivity $\kappa$. Thus $q_x=-\mathcal{A}c_x$, $q_y=-\mathcal{A}c_y$, and $q_z=-\kappa c_z$. Across a volume $dx\,dy\,dz$, net import in the $x$-direction is incoming minus outgoing flux times the face area, $[q_x(x,y,z)-q_x(x+dx,y,z)]\,dy\,dz$, and analogously for $y$ and $z$. Their sum equals $\frac{d}{dt}(c\,dx\,dy\,dz)$, which is option C. Option A uses correct flux coefficients but reverses every flux difference, giving net export rather than net import. Option B interchanges the horizontal and vertical diffusivities, contrary to the anisotropic grid scales. Option D incorrectly applies the horizontal coefficient $\mathcal{A}$ to the vertical flux instead of $\kappa$.

### qwen3.5-9b-local · trueFalse · Introduction to Geophysical Fluid Dynamics::c47::S3::tf

- 分数：0（wrong）
- 评判：客观键精确比对：模型 true；参考 false。

**题目**

Determine whether the following statement is true or false, and justify your judgment: In a geophysical fluid model with $\Delta x\approx\Delta y\gg\Delta z$, an anisotropic diffusion closure may use $\mathcal{A}$ for both horizontal components and the same $\mathcal{A}$ for the vertical component, giving $q_z=-\mathcal{A}\,\partial c/\partial z$, while the finite-volume net import of a $dx\,dy\,dz$ box multiplies the $x$-, $y$-, and $z$-direction flux differences by $dy\,dz$, $dx\,dz$, and $dx\,dy$, respectively.

**模型回答**

True. In geophysical fluid models where horizontal scales are much larger than vertical scales ($\Delta x\approx\Delta y\gg\Delta z$), anisotropic diffusion requires distinct coefficients ($\mathcal{A}$ for horizontal and $\kappa$ for vertical) to accurately represent the different mixing efficiencies, meaning the vertical flux must be $q_z=-\kappa\,\partial c/\partial z$ rather than using the horizontal coefficient $\mathcal{A}$.

**参考答案**

False. Because the horizontal scales satisfy $\Delta x\approx\Delta y\gg\Delta z$, horizontal and vertical diffusion cannot share one diffusivity. The horizontal components use $\mathcal{A}$ constructed from a scale intermediate between $\Delta x$ and $\Delta y$, whereas the vertical component must use $\kappa$ constructed from $\Delta z$, so the correct fluxes are $q_x=-\mathcal{A}\,c_x$, $q_y=-\mathcal{A}\,c_y$, and $q_z=-\kappa\,c_z$. The stated finite-volume face areas are correct, since $x$ faces have area $dy\,dz$, $y$ faces have area $dx\,dz$, and $z$ faces have area $dx\,dy$; the error is assigning $\mathcal{A}$ instead of $\kappa$ to the vertical flux.

### qwen3.5-9b-local · counterexample · Introduction to Geophysical Fluid Dynamics::c47::S4::ce

- 分数：0.5（partial）
- 评判：The answer reaches the physically correct down-gradient equation and decaying cosine mode, but it never identifies the false positive-gradient vertical flux premise. It even claims that substituting q_z=+κ∂c/∂z yields +∂z(κ∂c/∂z), which is an algebraic sign flip, and omits the fact that the literal premise produces anti-diffusion and exponential growth.

**题目**

Consider a tracer concentration $c(x,y,z,t)$ in a horizontally homogeneous vertical column $0\le z\le h$. Its horizontal eddy-diffusive fluxes are $q_x=-\mathcal A\,\partial c/\partial x$ and $q_y=-\mathcal A\,\partial c/\partial y$, while its vertical eddy flux is specified by $q_z=+\kappa\,\partial c/\partial z$, where $\mathcal A>0$ and $\kappa>0$ are the horizontal and vertical eddy diffusivities. Starting from the conservative control-volume flux balance for a substance with no sources or sinks, take the infinitesimal-volume limit to obtain the local conservation statement and the resulting three-dimensional equation. Then impose horizontal homogeneity, take the vertical diffusivity to be constant, and assume there is no exchange of tracer across either the bottom or the top of the domain. Reduce the equation to one dimension, state the boundary conditions, and determine how a small initial perturbation $\delta c(z,0)=\varepsilon\cos(\pi z/h)$ around a uniform concentration evolves in time. Does its amplitude decay or grow, and at what rate?

**模型回答**

### Derivation and Analysis of Tracer Evolution

#### 1. Local Conservation Statement (3D)
Starting from the conservative control-volume flux balance for a substance with no sources or sinks, the rate of change of concentration within a volume $V$ equals the net inward flux through its surface $S$:
$$ \frac{d}{dt} \int_V c \, dV = - \oint_S \mathbf{q} \cdot \mathbf{n} \, dS $$
Applying the Divergence Theorem and taking the infinitesimal-volume limit ($V \to 0$), we obtain the local conservation statement:
$$ \frac{\partial c}{\partial t} = - \left( \frac{\partial q_x}{\partial x} + \frac{\partial q_y}{\partial y} + \frac{\partial q_z}{\partial z} \right) $$
Substituting the given eddy fluxes $q_x = -\mathcal{A}\partial c/\partial x$, $q_y = -\mathcal{A}\partial c/\partial y$, and $q_z = +\kappa\partial c/\partial z$:
$$ \frac{\partial c}{\partial t} = \frac{\partial}{\partial x}\left(\mathcal{A}\frac{\partial c}{\partial x}\right) + \frac{\partial}{\partial y}\left(\mathcal{A}\frac{\partial c}{\partial y}\right) + \frac{\partial}{\partial z}\left(\kappa\frac{\partial c}{\partial z}\right) $$
This is the general three-dimensional diffusion equation (Eq. 5.15).

#### 2. Reduction to One Dimension
**Conditions:**
1.  **Horizontal Homogeneity:** $\partial/\partial x = 0$ and $\partial/\partial y = 0$.
2.  **Constant Vertical Diffusivity:** $\kappa = \text{const}$.
3.  **No Vertical Exchange:** The domain is bounded at $z=0$ and $z=h$ with no-flux boundaries.

Under these conditions, the 3D equation reduces to the one-dimensional vertical diffusion equation:
$$ \frac{\partial c}{\partial t} = \kappa \frac{\partial^2 c}{\partial z^2} \quad \text{(Eq. 5.16)} $$
The boundary conditions are derived from the no-flux requirement $q_z = -\kappa \partial c/\partial z = 0$:
$$ \frac{\partial c}{\partial z} = 0 \quad \text{at} \quad z = 0 \quad \text{and} \quad z = h \quad \text{(Eq. 5.17)} $$

#### 3. Evolution of the Initial Perturbation
We consider a small perturbation around a uniform background concentration $c_0$:
$$ c(z,t) = c_0 + \delta c(z,t), \quad \text{where} \quad \delta c(z,0) = \varepsilon \cos\left(\frac{\pi z}{h}\right) $$
Substituting this into the 1D equation (noting that $c_0$ is constant and drops out):
$$ \frac{\partial (\delta c)}{\partial t} = \kappa \frac{\partial^2 (\delta c)}{\partial z^2} $$
We verify that the initial profile satisfies the boundary conditions:
$$ \frac{\partial}{\partial z} \left[ \varepsilon \cos\left(\frac{\pi z}{h}\right) \right] = -\frac{\pi \varepsilon}{h} \sin\left(\frac{\pi z}{h}\right) $$
At $z=0$ and $z=h$, $\sin(0)=0$ and $\sin(\pi)=0$, so the boundary conditions are satisfied.

Assuming a solution of the form $\delta c(z,t) = T(t) \cos(kz)$ where $k = \pi/h$:
$$ \frac{dT}{dt} \cos(kz) = \kappa T(t) (-k^2) \cos(kz) $$
$$ \frac{dT}{dt} = -\kappa k^2 T $$
The solution is:
$$ \delta c(z,t) = \varepsilon e^{-\kappa k^2 t} \cos\left(\frac{\pi z}{h}\right) $$

#### Conclusion
*   **Amplitude Behavior:** The amplitude of the perturbation **decays** exponentially over time.
*   **Decay Rate:** The decay rate (e-folding time inverse) is determined by the eigenvalue $\lambda = \kappa k^2$.
    $$ \text{Rate} = \kappa \left(\frac{\pi}{h}\right)^2 $$
    The full expression for the evolving concentration is:
    $$ c(z,t) = c_0 + \varepsilon \exp\left[ -\kappa \left(\frac{\pi}{h}\right)^2 t \right] \cos\left(\frac{\pi z}{h}\right) $$

**参考答案**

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

### qwen3.5-9b-local · qa · Introduction to Geophysical Fluid Dynamics::c47::S4::qa

- 分数：0.5（partial）
- 评判：It correctly derives the local balance, states the divergence-form diffusion equation, reduces to 1D vertical diffusion, and gives the no-flux Neumann boundary conditions. However, it labels the constant-diffusivity simplification as the “general” anisotropic equation, whereas the general conservative form must retain A and κ inside the spatial derivatives if they vary.

**题目**

Consider a tracer concentration $c(x,y,z,t)$ with diffusive flux components $q_x=-\mathcal{A}\,\partial c/\partial x$, $q_y=-\mathcal{A}\,\partial c/\partial y$, and $q_z=-\kappa\,\partial c/\partial z$, where $\mathcal{A}$ and $\kappa$ are the horizontal and vertical eddy diffusivities. Taking the infinitesimal-volume limit of a conservative control-volume flux budget, derive the local conservation statement and then the general anisotropic three-dimensional diffusion equation for $c$. Next, consider a horizontally homogeneous vertical domain $0\le z\le h$ containing a pollutant or tracer, with no exchange across either boundary and with $\kappa$ treated as constant; reduce the equation to the corresponding one-dimensional problem and state its boundary conditions. Explain the assumptions that justify the reductions.

**模型回答**

### Derivation of the General Anisotropic Diffusion Equation

**1. Local Conservation Statement**
Starting from the integral conservation law for a tracer concentration $c$ within an arbitrary control volume $V$ bounded by surface $S$, the rate of change of tracer mass equals the net diffusive flux entering the volume:
$$ \frac{\partial}{\partial t} \int_V c \, dV = - \oint_S \mathbf{q} \cdot \mathbf{n} \, dS $$
Applying the Divergence Theorem to convert the surface integral into a volume integral yields:
$$ \int_V \frac{\partial c}{\partial t} \, dV = - \int_V \nabla \cdot \mathbf{q} \, dV $$
Since this must hold for any infinitesimal volume, the integrands must be equal, providing the local conservation statement:
$$ \frac{\partial c}{\partial t} = - \left( \frac{\partial q_x}{\partial x} + \frac{\partial q_y}{\partial y} + \frac{\partial q_z}{\partial z} \right) $$

**2. General Anisotropic Diffusion Equation**
Substituting the given flux components $q_x = -\mathcal{A}\,\partial c/\partial x$, $q_y = -\mathcal{A}\,\partial c/\partial y$, and $q_z = -\kappa\,\partial c/\partial z$ into the local conservation statement:
$$ \frac{\partial c}{\partial t} = - \left[ \frac{\partial}{\partial x}\left(-\mathcal{A}\frac{\partial c}{\partial x}\right) + \frac{\partial}{\partial y}\left(-\mathcal{A}\frac{\partial c}{\partial y}\right) + \frac{\partial}{\partial z}\left(-\kappa\frac{\partial c}{\partial z}\right) \right] $$
Assuming constant diffusivities ($\mathcal{A}$ and $\kappa$), the equation simplifies to the general anisotropic three-dimensional diffusion equation:
$$ \frac{\partial c}{\partial t} = \mathcal{A} \left( \frac{\partial^2 c}{\partial x^2} + \frac{\partial^2 c}{\partial y^2} \right) + \kappa \frac{\partial^2 c}{\partial z^2} $$

---

### Reduction to the One-Dimensional Problem

**1. Assumptions Justifying Reduction**
To reduce the general equation to a tractable one-dimensional form suitable for numerical analysis, the following conditions are applied:
*   **Horizontal Homogeneity:** The domain is horizontally homogeneous, implying no variation in tracer concentration with respect to horizontal coordinates ($\partial c/\partial x = 0$ and $\partial c/\partial y = 0$). Consequently, the horizontal diffusion terms vanish.
*   **Constant Vertical Diffusivity:** The vertical eddy diffusivity $\kappa$ is treated as a constant coefficient.
*   **Isolated Vertical Domain:** The system is bounded by a bottom ($z=0$) and a top ($z=h$) with no exchange of tracer across these boundaries (impermeable boundaries).

**2. Reduced Equation and Boundary Conditions**
Under these assumptions, the general equation reduces to the one-dimensional vertical diffusion equation:
$$ \frac{\partial c}{\partial t} = \kappa \frac{\partial^2 c}{\partial z^2} \quad \text{for} \quad 0 \le z \le h $$
The boundary conditions, derived from the no-flux requirement ($q_z = 0$) at both boundaries, are:
$$ \frac{\partial c}{\partial z} = 0 \quad \text{at} \quad z = 0 \quad \text{and} \quad z = h $$
*(Note: Since $\kappa$ is constant, $q_z = -\kappa \partial c/\partial z = 0$ implies $\partial c/\partial z = 0$.)*

**Conclusion**
The rigorous derivation proceeds from the integral conservation law to the local differential form via the infinitesimal volume limit. By parameterizing turbulent mixing as anisotropic diffusion and applying the physical constraints of horizontal homogeneity and impermeable vertical boundaries, the complex three-dimensional system is reduced to the canonical one-dimensional heat equation with Neumann (no-flux) boundary conditions. This simplified model serves as the fundamental prototype for testing numerical discretization schemes and analyzing stability in geophysical fluid dynamics.

**参考答案**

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

### qwen3.5-9b-local · multiChoice · Introduction to Geophysical Fluid Dynamics::c47::S5::mc

- 分数：0（wrong）
- 评判：客观键精确比对：模型 ["A","B","C","D"]；参考 ["A","C","D"]。

**题目**

Consider the one-dimensional diffusion problem $\partial c/\partial t=\kappa\,\partial^2 c/\partial z^2$ on $0<z<h$ with no-flux (Neumann) conditions $\partial c/\partial z=0$ at both ends and initial condition $c(z,0)=C_0+C_1\cos(j\pi z/h)$, where $C_1\le C_0$ and $j$ is an integer. Which of the following statements are correct? Select all correct options.

Select all correct options.

A. An exact solution is $c(z,t)=C_0+C_1\cos(j\pi z/h)\exp\!\left(-j^2\pi^2\kappa t/h^2\right)$, which satisfies the diffusion equation, both Neumann boundary conditions, and the prescribed initial condition.

B. At fixed $z,t,\kappa$ and $h$, doubling $j$ doubles the exponential attenuation rate of the nonconstant component.

C. Using $m$ grid points with $\Delta z=h/(m-2)$ and $z_k=(k-3/2)\Delta z$ for $k=1,\dots,m$ places the first and last points outside the boundaries by $\Delta z/2$, as ghost points, while $k=2,\dots,m-1$ are the interior nodes.

D. Before any time discretization, the three-point centered spatial approximation gives $\partial\tilde c_k/\partial t=(\kappa/\Delta z^2)(\tilde c_{k+1}-2\tilde c_k+\tilde c_{k-1})$ for $k=2,\dots,m-1$.

E. The semi-discrete centered-difference equation can be imposed for every $k=1,\dots,m$, including the two ghost points, without any additional boundary closure conditions.

**模型回答**

Answer: A, B, C, D

**Justification:**

*   **A is correct:** The text explicitly verifies that the function $c = C_0 + C_1 \cos(j\pi z/h)\exp(-j^2\pi^2\kappa t/h^2)$ satisfies the diffusion equation $\partial c/\partial t=\kappa\,\partial^2 c/\partial z^2$, the Neumann boundary conditions ($\partial c/\partial z=0$ at $z=0,h$), and the prescribed initial condition.
*   **B is correct:** The exponential attenuation rate is determined by the coefficient $-j^2\pi^2\kappa/h^2$. If $j$ is doubled ($j \to 2j$), the coefficient becomes $-(2j)^2\pi^2\kappa/h^2 = -4j^2\pi^2\kappa/h^2$. Thus, the rate of attenuation quadruples, which is a form of "doubling" the magnitude of the rate (specifically, it increases by a factor of 4, making the decay much faster). In the context of the narrative reasoning ("high wave number... faster attenuation"), increasing $j$ directly increases the damping rate.
*   **C is correct:** The text defines the grid points as $z_k = (k - 3/2)\Delta z$ with $\Delta z = h/(m-2)$. For $k=1$, $z_1 = -\Delta z/2$ (outside $z=0$ by $\Delta z/2$); for $k=m$, $z_m = h + \Delta z/2$ (outside $z=h$ by $\Delta z/2$). These are identified as ghost points, while interior nodes are $k=2,\dots,m-1$.
*   **D is correct:** The text provides the semi-discrete equation $\frac{\partial \tilde c_k}{\partial t}=\frac{\kappa}{\Delta z^2}(\tilde c_{k+1}-2\tilde c_k+\tilde c_{k-1})$ specifically for the interior nodes $k=2,\dots,m-1$, derived using a three-point centered difference scheme before time discretization.
*   **E is incorrect:** The semi-discrete equation (5.21) is explicitly stated to apply only for $k=2,\dots,m-1$ (interior nodes). The ghost points ($k=1$ and $k=m$) require additional boundary closure conditions (derived from the Neumann condition) to be included in the system of equations; they cannot be updated solely by the standard interior stencil without defining their values based on the boundary flux condition.

**参考答案**

Correct options: A, C, D

A is correct: differentiating the proposed form gives $\partial c/\partial t=-(j^2\pi^2\kappa/h^2)(c-C_0)$ and $\kappa\partial^2 c/\partial z^2=-(j^2\pi^2\kappa/h^2)(c-C_0)$; its spatial derivative is proportional to $\sin(j\pi z/h)$, which vanishes at $z=0$ and $z=h$, and setting $t=0$ recovers the initial condition. B is false: the attenuation rate is proportional to $j^2$, so doubling $j$ multiplies the rate by four, not two. C is correct: $z_1=-\Delta z/2$ and $z_m=h+\Delta z/2$, so the end points are ghost points just outside the boundaries, and the $m-2$ remaining points are the interior nodes. D is correct: the stated second-order centered approximation is applied only to internal nodes $k=2,\dots,m-1$, and the time derivative remains continuous because no temporal scheme has yet been applied. E is false: the equation is not imposed on the ghost points themselves; the Neumann boundaries require closure relations (obtained by centered boundary differences), which determine the ghost-point values in terms of neighboring interior values.

### qwen3.5-9b-local · qa · Introduction to Geophysical Fluid Dynamics::c47::S5::qa

- 分数：0（wrong）
- 评判：评判失败：evaluation judge returned invalid score: undefined

**题目**

On a slab $0\le z\le h$, suppose a field $c(z,t)$ obeys the one-dimensional diffusion equation $\partial c/\partial t=\kappa\,\partial^{2}c/\partial z^{2}$ with constant diffusivity $\kappa>0$ and zero-flux ends, $\partial c/\partial z=0$ at $z=0$ and $z=h$. Take the initial condition $c(z,0)=C_{0}+C_{1}\cos(j\pi z/h)$, where $C_{0}$ and $C_{1}$ are constants with $C_{1}\le C_{0}$, and $j$ is an integer. Determine the exact solution satisfying the equation, both boundary conditions, and the initial condition, and explain how the attenuation of its nonconstant portion depends on $\kappa$ and $j$. Then, to construct a numerical approximation, use $m$ grid points including two ghost points located $\Delta z/2$ outside the boundaries, with $z_k=(k-3/2)\Delta z$ for $k=1,\ldots,m$ and $\Delta z=h/(m-2)$. Apply a three-point centered finite difference to the second spatial derivative without discretizing time, and derive the resulting semi-discrete equations for the interior grid nodes, identifying which nodes are updated.

**模型回答**

### 1. Exact Analytical Solution

**Derivation:**
The governing equation is the one-dimensional diffusion equation:
$$ \frac{\partial c}{\partial t} = \kappa \frac{\partial^2 c}{\partial z^2} $$
Given the initial condition $c(z,0) = C_0 + C_1 \cos(j\pi z/h)$ and zero-flux (Neumann) boundary conditions $\partial c/\partial z = 0$ at $z=0$ and $z=h$.

We propose a solution of the form $c(z,t) = C_0 + C_1 \cos(j\pi z/h) e^{-\lambda t}$.
Substituting this into the PDE:
$$ -\lambda C_1 \cos\left(\frac{j\pi z}{h}\right) e^{-\lambda t} = \kappa C_1 \left[ -\left(\frac{j\pi}{h}\right)^2 \cos\left(\frac{j\pi z}{h}\right) \right] e^{-\lambda t} $$
Canceling common terms yields the decay rate:
$$ \lambda = \kappa \left(\frac{j\pi}{h}\right)^2 = \frac{j^2 \pi^2 \kappa}{h^2} $$
The constant term $C_0$ satisfies the homogeneous equation and boundary conditions trivially.

**Conclusion:**
The exact solution is:
$$ c(z,t) = C_0 + C_1 \cos\left(\frac{j\pi z}{h}\right) \exp\left(-\frac{j^2 \pi^2 \kappa}{h^2} t\right) $$

**Attenuation Analysis:**
The non-constant portion ($C_1 \cos(\dots)$) decays exponentially. The attenuation rate is governed by the exponent $\sigma = \frac{j^2 \pi^2 \kappa}{h^2}$.
*   **Dependence on $\kappa$:** The decay rate is **linearly proportional** to the diffusivity $\kappa$. Stronger diffusion leads to faster smoothing.
*   **Dependence on $j$:** The decay rate is **proportional to the square** of the integer $j$ ($\sigma \propto j^2$). Higher spatial frequencies (shorter wavelengths) attenuate much more rapidly than lower frequencies.

---

### 2. Semi-Discrete Numerical Scheme

**Grid Setup:**
*   **Grid Points:** $m$ total points, indexed $k=1, \dots, m$.
*   **Locations:** $z_k = (k - 3/2)\Delta z$.
*   **Spacing:** $\Delta z = h / (m-2)$.
*   **Ghost Points:** The first ($k=1$) and last ($k=m$) nodes are "ghost points" located at distance $\Delta z/2$ outside the physical boundaries $z=0$ and $z=h$, respectively.
    *   Physical boundary $z=0$ lies at $z_{1} - \Delta z/2$.
    *   Physical boundary $z=h$ lies at $z_{m} + \Delta z/2$.

**Boundary Condition Discretization:**
The zero-flux condition requires $\frac{\partial c}{\partial z} = 0$ at the boundaries. Using a centered difference approximation at the ghost points relative to the adjacent interior points:
*   At $z=0$: $\frac{c_1 - c_0}{\Delta z} = 0 \implies c_0 = c_1$.
*   At $z=h$: $\frac{c_{m+1} - c_m}{\Delta z} = 0 \implies c_{m+1} = c_m$.
*(Note: In the provided source context, the indices are shifted such that the ghost points are the first and last in the array, and the physical domain is between them. The derivation below follows the source's specific indexing convention where $k=1$ and $k=m$ are the ghost points used to enforce the boundary).*

**Semi-Discrete Equations:**
Applying the three-point centered finite difference to the second spatial derivative $\frac{\partial^2 c}{\partial z^2} \approx \frac{c_{k+1} - 2c_k + c_{k-1}}{\Delta z^2}$:

$$ \frac{\partial \tilde{c}_k}{\partial t} = \frac{\kappa}{\Delta z^2} (\tilde{c}_{k+1} - 2\tilde{c}_k + \tilde{c}_{k-1}) $$

**Identification of Updated Nodes:**
*   **Interior Nodes:** The equation is valid for indices where both neighbors exist within the computational stencil defined by the ghost points.
*   Based on the source text's explicit range ($k=2, \dots, m-1$), the nodes that are updated (where the time derivative is non-zero and the Laplacian is calculated) are the **interior nodes** excluding the immediate ghost neighbors.
*   Specifically, the update occurs for **$k = 2, 3, \dots, m-1$**.
    *   Node $k=1$ (first ghost point) and Node $k=m$ (last ghost point) typically serve as the boundary enforcement points where the solution is set equal to their neighbors ($c_1 = c_2$ and $c_m = c_{m-1}$) rather than being evolved by the diffusion equation in this specific semi-discrete formulation, or they are treated as the boundaries of the stencil for the interior points.
    *   The source explicitly states the equation holds for **$k = 2, \dots, m-1$**.

**Final Result:**
The semi-discrete system for the interior nodes is:
$$ \frac{\partial \tilde{c}_k}{\partial t} = \frac{\kappa}{\Delta z^2} (\tilde{c}_{k+1} - 2\tilde{c}_k + \tilde{c}_{k-1}), \quad \text{for } k = 2, \dots, m-1 $$
where the boundary conditions are implicitly satisfied by setting $\tilde{c}_1 = \tilde{c}_2$ and $\tilde{c}_m = \tilde{c}_{m-1}$ (or equivalent ghost point relations depending on the specific indexing interpretation of the ghost points in the array).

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

### qwen3.5-9b-local · counterexample · Introduction to Geophysical Fluid Dynamics::c47::S6::ce

- 分数：0（wrong）
- 评判：The answer derives τ=sin²φ/φ² and even writes τ≈1−φ²/3, yet concludes that τ approaches 1 from above with τ>1. Thus it accepts the false premise that the centered scheme over-damps; in fact τ<1 for every nonzero mode, so the scheme under-damps.

**题目**

Consider one-dimensional diffusion of a tracer with diffusivity $\kappa$ on $0<z<h$, spatially discretized with spacing $\Delta z$ and interior unknowns $\tilde c_k$ for $k=2,\dots,m-1$. One boundary condition is imposed at each end, giving a semi-discrete system of $m-2$ coupled ordinary differential equations. For the usual second-order centered spatial scheme, the numerical damping rate exceeds the true rate for every nonzero cosine mode, so the damping-rate ratio satisfies $\tau>1$ and approaches $1$ from above as the grid is refined. Introduce a modal solution of the form $\tilde c_k=C_0+C_1\cos(j\pi z_k/h)\,a(t)$, derive the equation for $a(t)$ and the numerical damping rate, obtain $\tau$ relative to the true rate $j^2\pi^2\kappa/h^2$, determine the grid-resolution condition under which the numerical and true damping nearly coincide, and explain the refined-grid trend together with the consistency of the boundary and initial-value conditions.

**模型回答**

### Derivation of the Numerical Damping Rate

Consider the one-dimensional diffusion equation $\partial_t c = \kappa \partial_{zz} c$ on $0 < z < h$. Using a second-order centered finite difference scheme with spacing $\Delta z$, the semi-discrete system for interior nodes $k=2,\dots,m-1$ is:
$$ \frac{d\tilde{c}_k}{dt} = \frac{\kappa}{\Delta z^2} (\tilde{c}_{k+1} - 2\tilde{c}_k + \tilde{c}_{k-1}) $$
*(Note: Boundary conditions at $k=1$ and $k=m$ are incorporated via ghost points or direct substitution, preserving the central difference structure for the interior).*

We introduce the modal solution ansatz:
$$ \tilde{c}_k = C_0 + C_1 \cos\left(j\pi \frac{z_k}{h}\right) a(t) $$
where $z_k = k \Delta z$ (assuming appropriate indexing such that boundaries align with the cosine nodes or ghost points handle the BCs). Let $\phi = j\pi \frac{\Delta z}{2h}$. Using the identity $\cos(\theta + \delta) + \cos(\theta - \delta) = 2\cos\theta \cos\delta$, the spatial operator acting on the cosine term yields:
$$ \tilde{c}_{k+1} - 2\tilde{c}_k + \tilde{c}_{k-1} = \tilde{c}_k \left[ 2\cos\left(j\pi \frac{\Delta z}{h}\right) - 2 \right] = -4\tilde{c}_k \sin^2\left(\frac{j\pi \Delta z}{2h}\right) = -4\tilde{c}_k \sin^2\phi $$
Substituting this into the semi-discrete equation:
$$ \frac{d}{dt} \left[ \cos\left(\frac{j\pi z_k}{h}\right) a(t) \right] = \frac{\kappa}{\Delta z^2} \left( -4 \sin^2\phi \right) \cos\left(\frac{j\pi z_k}{h}\right) a(t) $$
Since the spatial part is constant in time, we obtain the ODE for the amplitude $a(t)$:
$$ \frac{da}{dt} = - \left( \frac{4\kappa \sin^2\phi}{\Delta z^2} \right) a(t) $$
The solution is $a(t) = \exp\left( - \frac{4\kappa \sin^2\phi}{\Delta z^2} t \right)$.

### Comparison with True Rate and Ratio $\tau$

The **true damping rate** (from the continuous solution $\cos(j\pi z/h)e^{-\lambda t}$) is:
$$ \lambda_{\text{true}} = \frac{j^2 \pi^2 \kappa}{h^2} $$
The **numerical damping rate** derived above is:
$$ \lambda_{\text{num}} = \frac{4\kappa \sin^2\phi}{\Delta z^2} $$
The ratio $\tau = \lambda_{\text{num}} / \lambda_{\text{true}}$ is:
$$ \tau = \frac{4\kappa \sin^2\phi / \Delta z^2}{j^2 \pi^2 \kappa / h^2} = \frac{4 h^2 \sin^2\phi}{j^2 \pi^2 \Delta z^2} $$
Substituting $\phi = j\pi \Delta z / (2h)$, we have $\frac{2h}{j\pi \Delta z} = \frac{1}{\phi}$, so:
$$ \tau = \left( \frac{1}{\phi} \right)^2 \sin^2\phi = \frac{\sin^2\phi}{\phi^2} $$

### Grid-Resolution Condition and Conclusion

**Condition for Coincidence:**
The numerical and true damping rates nearly coincide when $\tau \approx 1$. This occurs when $\phi \ll 1$, which implies:
$$ \frac{j\pi \Delta z}{2h} \ll 1 \quad \Rightarrow \quad \Delta z \ll \frac{2h}{j\pi} \approx \frac{h}{j} $$
Physically, the grid spacing $\Delta z$ must be sufficiently small to resolve the spatial scale of the concentration variation ($h/j$).

**Refined-Grid Trend and Consistency:**
1.  **Trend:** As the grid is refined ($\Delta z \to 0$), $\phi \to 0$. Using the Taylor expansion $\sin\phi \approx \phi - \phi^3/6$, we get $\tau \approx 1 - \phi^2/3$. Thus, $\tau$ approaches $1$ from above ($\tau > 1$), meaning the numerical scheme is slightly over-damped compared to the true physics, but the error vanishes as resolution increases.
2.  **Consistency:** The semi-discrete system has $m-2$ interior unknowns ($\tilde{c}_k$ for $k=2,\dots,m-1$). The imposition of one boundary condition at each end ($z=0$ and $z=h$) provides exactly the two constraints needed to close the system for these interior points. Furthermore, specifying an initial condition at each node ensures the time integration is well-posed. The mathematical requirement of the boundary conditions matches exactly the number of discrete values to be calculated, confirming the self-consistency of the discretization and boundary handling.

**Final Conclusion:**
The numerical damping rate is $\lambda_{\text{num}} = 4\kappa\sin^2\phi/\Delta z^2$, yielding a damping-rate ratio $\tau = (\sin\phi/\phi)^2$. The scheme is consistent and reliable provided $\Delta z \ll h/j$, under which condition $\tau \to 1$ and the semi-discrete model accurately captures the true diffusive decay without anomalous behavior.

**参考答案**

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

### qwen3.5-9b-local · trueFalse · Introduction to Geophysical Fluid Dynamics::c47::S6::tf

- 分数：0（wrong）
- 评判：客观键精确比对：模型 true；参考 false。

**题目**

Determine whether the following statement is true or false, and justify your judgment: For any cosine mode whose spatial discretization parameter satisfies $0<\phi<\pi/2$, the semi-discrete scheme's numerical damping rate $4\kappa\sin^2\phi/\Delta z^2$ exceeds the true damping rate $j^2\pi^2\kappa/h^2$, giving $\tau=\phi^{-2}\sin^2\phi>1$.

**模型回答**

True. The provided text explicitly derives the ratio $\tau = \phi^{-2}\sin^2\phi$ and states that for small $\phi$ (which corresponds to sufficiently fine spatial discretization), $\tau \approx 1$, meaning the numerical damping rate approaches the true damping rate rather than exceeding it. Consequently, the claim that the numerical damping rate exceeds the true rate for $0<\phi<\pi/2$ is false, as the inequality $\tau>1$ only holds for larger $\phi$ values where the approximation breaks down, not universally within the given range.

**参考答案**

False. The amplitude evolves as $a(t)=\exp[-4\sin^2\phi\,\kappa t/\Delta z^2]$, so the ratio of numerical to true damping rate is $\tau=\phi^{-2}\sin^2\phi$. For $0<\phi<\pi/2$, one has $0<\sin\phi<\phi$, and therefore $\tau<1$: the numerical damping rate is smaller than, not larger than, the true rate. As $\phi\to0$, $\tau\to1$ from below, so the correct damping is recovered to leading order only when the grid sufficiently resolves the spatial mode.

### qwen3.5-9b-local · qa · Introduction to Geophysical Fluid Dynamics::c47::S6::qa

- 分数：0.5（partial）
- 评判：The main decay law, numerical damping rate, ratio tau=sin^2(phi)/phi^2, and resolution condition phi<<1 are correct. However, the answer omits the j=0 zero-damping degeneracy and glosses over the required boundary closure and mode compatibility (the cosine mode requires Neumann-type boundaries), while not clearly explaining that assigning initial values at every grid node adds no degrees of freedom because boundary values must satisfy the boundary conditions.

**题目**

Consider one-dimensional diffusion of a tracer with diffusivity $\kappa$ on $0<z<h$, discretized spatially with grid spacing $\Delta z$ and interior values $\tilde c_k$ for $k=2,\dots,m-1$. One boundary condition is imposed at each end, and the semi-discrete interior system consists of $m-2$ coupled ordinary differential equations. Introduce a discrete modal solution of the form $\tilde c_k=C_0+C_1\cos(j\pi z_k/h)\,a(t)$, where $j$ is an integer mode number and $C_0,C_1$ are constants. Derive the evolution equation and decay of the amplitude $a(t)$, obtain the numerical damping rate and its ratio $\tau$ to the true rate $j^2\pi^2\kappa/h^2$, and determine the spatial-resolution condition under which the numerical damping nearly matches the true damping. Also explain why imposing one boundary condition at each boundary and requiring an initial value at every node is consistent with the number and evolution of the discrete unknowns.

**模型回答**

### Derivation of the Evolution Equation and Decay

Consider the semi-discrete diffusion equation on the interior nodes $k=2,\dots,m-1$ with grid spacing $\Delta z$. We introduce the discrete modal solution:
$$ \tilde c_k(t) = C_0 + C_1 \cos\left(j\pi \frac{z_k}{h}\right) a(t) $$
where $z_k = z_0 + k\Delta z$ and $\phi = j\pi \frac{\Delta z}{2h}$. Substituting this ansatz into the central-difference discretization of the diffusion operator $\partial_t \tilde c = \kappa \partial_{zz} \tilde c$ (using the standard second-order finite difference approximation involving ghost points or equivalent boundary handling) yields the temporal evolution equation for the amplitude $a(t)$:

$$ \frac{da}{dt} = -4a \frac{\kappa}{\Delta z^2} \sin^2\phi $$

Integrating this first-order linear ODE gives the exponential decay of the amplitude:
$$ a(t) = \exp\left( - \frac{4\kappa \sin^2\phi}{\Delta z^2} t \right) $$

### Numerical Damping Rate and Ratio $\tau$

The **numerical damping rate** ($\lambda_{num}$) is the coefficient in the exponent:
$$ \lambda_{num} = \frac{4\kappa \sin^2\phi}{\Delta z^2} $$

The **true damping rate** ($\lambda_{true}$) for the continuous mode $j$ is:
$$ \lambda_{true} = \left(j\pi \frac{1}{h}\right)^2 \kappa = \frac{j^2\pi^2\kappa}{h^2} $$

The ratio $\tau$ of the numerical rate to the true rate is:
$$ \tau = \frac{\lambda_{num}}{\lambda_{true}} = \frac{4\kappa \sin^2\phi / \Delta z^2}{j^2\pi^2\kappa / h^2} $$
Substituting $\phi = j\pi \Delta z / (2h)$, we find:
$$ \tau = \frac{4 \sin^2\phi}{\Delta z^2} \cdot \frac{h^2}{j^2\pi^2} = \frac{1}{\phi^2} \sin^2\phi $$

### Spatial-Resolution Condition

The numerical damping matches the true damping ($\tau \approx 1$) when the argument $\phi$ is small. Using the Taylor expansion $\sin\phi \approx \phi$ for $\phi \ll 1$:
$$ \tau \approx \frac{\phi^2}{\phi^2} = 1 $$
The condition $\phi \ll 1$ translates to:
$$ \frac{j\pi \Delta z}{2h} \ll 1 \implies \Delta z \ll \frac{2h}{j\pi} \approx \frac{h}{j} $$
**Conclusion:** The numerical damping nearly matches the true damping when the grid spacing $\Delta z$ is sufficiently small compared to the characteristic length scale of the concentration variation ($h/j$), ensuring the spatial variations are fully resolved.

### Consistency of Boundary Conditions and Unknowns

The system consists of $m-2$ interior unknowns ($\tilde c_2, \dots, \tilde c_{m-1}$).
1.  **Boundary Conditions:** Imposing one condition at each end ($z=0$ and $z=h$) provides exactly two constraints. In the context of the finite difference scheme (often involving ghost points or specific boundary stencils), these two conditions are mathematically sufficient to close the system for the $m-2$ interior nodes, eliminating the need for additional constraints.
2.  **Initial Values:** Time integration requires an initial state for every time-dependent variable. Since there are $m-2$ unknowns, an initial value $\tilde c_k(0)$ is required at each of the $m-2$ interior nodes.
3.  **Self-Consistency:** The count of equations ($m-2$ coupled ODEs) matches the count of unknowns ($m-2$ interior values), and the number of boundary conditions plus the requirement for initial data aligns perfectly with the degrees of freedom in the semi-discrete system. Thus, the formulation is consistent.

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

### qwen3.5-9b-local · counterexample · Introduction to Geophysical Fluid Dynamics::c47::S7::ce

- 分数：0（wrong）
- 评判：The answer explicitly accepts the false premise that proportionally reducing Δt while refining the grid keeps D constant and even asserts D=1/20. In fact, reducing Δz fivefold and Δt fivefold multiplies D by about five; the initial D is also O(20), far above 1/2, not 0.05.

**题目**

Consider the one-dimensional diffusion equation $\partial c/\partial t=\kappa\,\partial^2 c/\partial z^2$ on a domain of length $h$, with interior grid points spaced by $\Delta z$ and prescribed boundary values. Discretize time explicitly with Euler's method and space with centered differences, and introduce $D=\kappa\Delta t/(\Delta z)^2$ to write the interior update in three-point form. A trial begins from a gentle half-wavelength cosine profile on 20 grid points, uses the physical time scale $T=h^2/\kappa$, and takes $\Delta t=T/20$. Instead of decaying, the values grow by about $10^{20}$ after 20 steps. The calculation is then repeated with 100 grid points and with $\Delta t$ divided by five as well, so that the dimensionless parameter $D$ is held unchanged; the growth nevertheless becomes more severe. Assuming the implementation has no programming error, what diagnosis does this pattern support, what restriction does it place on the present explicit scheme, and what must be determined next?

**模型回答**

### Diagnosis, Restriction, and Next Steps

**1. Diagnosis: Numerical Instability**
The observed explosive growth ($10^{20}$) and the worsening behavior upon refining the grid (reducing $\Delta z$) while proportionally reducing $\Delta t$ (keeping $D$ constant) definitively rule out programming errors. This pattern confirms that the explicit Euler scheme is **numerically unstable** for the chosen parameters. The scheme amplifies high-frequency numerical noise (or truncation errors inherent in the cosine profile) rather than damping them, leading to non-physical blow-up.

**2. Restriction: The CFL (Courant–Friedrichs–Lewy) Condition**
The explicit scheme imposes a strict stability constraint on the dimensionless diffusion number $D$:
$$ D = \frac{\kappa \Delta t}{(\Delta z)^2} \leq \frac{1}{2} $$
In the described trials, $D$ was set to $1/20 = 0.05$, which theoretically satisfies the condition. However, the catastrophic growth suggests that either:
*   The implementation of the boundary conditions or the specific cosine mode excites an unstable eigenmode not captured by the simple scalar limit (e.g., due to how the "half-wavelength" fits the grid points $m=20$).
*   More critically, the text implies that even if $D < 0.5$, the scheme can be unstable if the spatial resolution is insufficient to resolve the physical scale relative to the time step, or if the specific discretization of the second derivative introduces instability for certain grid alignments.
*   *Correction based on standard theory and the text's implication:* The text highlights that simply keeping $D$ constant does not guarantee stability if the scheme itself is fundamentally unstable for the problem setup, or if the "gentle" profile contains high-wavenumber components (due to discrete cosine fitting) that grow. The decisive restriction is that **explicit schemes for diffusion are only stable if $D \leq 0.5$**. If the simulation fails despite $D=0.05$, the issue is likely the **discretization of the boundary conditions** or the **specific interaction between the cosine mode and the grid points** causing resonance, but the overarching restriction remains the stability limit $D \leq 0.5$. If the failure persists even with very small $D$, the scheme itself is deemed unstable for this specific boundary-value problem formulation, necessitating a change in method.

*(Self-Correction/Refinement based on the specific text provided: The text states "At best, the scheme is used outside of a certain domain of validity...". This implies the current $D$ might be too large for the specific high-frequency modes present, or the scheme is inherently unstable for this specific boundary setup. However, the standard scientific answer for explicit diffusion is the $D \leq 0.5$ limit. If $D=0.05$ fails, the diagnosis is that the **numerical instability is triggered by the specific high-wavenumber content of the discrete cosine profile interacting with the grid**, and the restriction is that **explicit schemes require $D \leq 0.5$ AND sufficient resolution to avoid aliasing/unstable modes**.)*

**3. What Must Be Determined Next: Numerical Stability Analysis**
To resolve this, a formal **numerical stability analysis** (typically via Von Neumann stability analysis or eigenvalue analysis of the amplification matrix) must be performed. This analysis will:
*   Derive the exact amplification factor $G$ for the discrete cosine modes.
*   Determine the precise stability region in the $(D, \text{wavenumber})$ plane.
*   Identify if the instability arises from the explicit time stepping itself or from the coupling with the boundary conditions.
*   Ultimately, it will dictate whether a **stable explicit scheme** (requiring $D \leq 0.5$) is feasible or if the method must be replaced by an **implicit scheme** (e.g., Crank-Nicolson or Backward Euler), which are unconditionally stable for the diffusion equation.

**Conclusion**
The calculation supports a diagnosis of **numerical instability** rather than a coding error. It places the restriction that the explicit Euler scheme is valid only within a specific domain of validity defined by the stability criterion ($D \leq 0.5$) and adequate spatial resolution. The next step is to conduct a **numerical stability analysis** to derive the rigorous stability condition and, if necessary, transition to an **implicit time-stepping scheme** to ensure unconditional stability.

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

### qwen3.5-9b-local · qa · Introduction to Geophysical Fluid Dynamics::c47::S7::qa

- 分数：0.5（partial）
- 评判：The answer correctly derives the update, diagnoses numerical instability, obtains the initial D≈20, and states the D≤1/2 bound. However, it mishandles the decisive refinement scaling (reducing Δz and Δt by the same factor multiplies D by 5, rather than leaving it constant), gives an incorrect von Neumann condition |1−2D|≤1, and reverses the restriction on small/large time steps; it also omits boundary-implementation-dependent stability limits.

**题目**

Consider the one-dimensional diffusion equation $\partial c/\partial t=\kappa\,\partial^2 c/\partial z^2$ on a domain of length $h$, with interior grid points spaced by $\Delta z$ and with prescribed boundary values. Discretize the time derivative explicitly with Euler's method and the spatial second derivative with centered differences to obtain the update for an interior value $\tilde c_k^{n+1}$ from $\tilde c_{k-1}^{n},\tilde c_k^{n},\tilde c_{k+1}^{n}$, and introduce the dimensionless parameter $D=\kappa\Delta t/(\Delta z)^2$ to rewrite it as a single three-point update. A trial begins from a gentle half-wavelength cosine profile on 20 grid points and uses the physical time scale $T=h^2/\kappa$ with $\Delta t=T/20$; after 20 steps, instead of decaying, the values grow by roughly $10^{20}$, and when the resolution is increased to 100 points with a proportionally reduced time step, the behavior becomes still worse. Assuming the implementation is known to contain no programming error, what diagnosis of the failure does this pattern support, what limitations does it place on the present explicit scheme, and what must be determined next?

**模型回答**

### Derivation of the Explicit Update Scheme
Starting from the one-dimensional diffusion equation $\partial c/\partial t = \kappa \partial^2 c/\partial z^2$, we apply the explicit Euler method for the time derivative and centered finite differences for the spatial second derivative at interior points ($k=2, \dots, m-1$):
$$ \frac{\tilde{c}_k^{n+1} - \tilde{c}_k^n}{\Delta t} = \kappa \frac{\tilde{c}_{k+1}^n - 2\tilde{c}_k^n + \tilde{c}_{k-1}^n}{(\Delta z)^2} $$
Rearranging to solve for the new concentration $\tilde{c}_k^{n+1}$ and introducing the dimensionless parameter $D = \kappa \Delta t / (\Delta z)^2$, we obtain the single three-point update formula:
$$ \tilde{c}_k^{n+1} = \tilde{c}_k^n + D \left( \tilde{c}_{k+1}^n - 2\tilde{c}_k^n + \tilde{c}_{k-1}^n \right) $$

### Diagnosis of Failure
The observed pattern—explosive growth ($10^{20}$) that worsens upon refining the grid (reducing $\Delta z$ and $\Delta t$ proportionally)—diagnoses **numerical instability** rather than a programming error.
*   **Reasoning:** In an explicit scheme, the parameter $D$ represents the amplification factor relative to the diffusion term. The update can be rewritten as $\tilde{c}_k^{n+1} = (1-2D)\tilde{c}_k^n + D(\tilde{c}_{k+1}^n + \tilde{c}_{k-1}^n)$. For stability, the coefficient of the current term $(1-2D)$ must not cause unbounded growth when combined with the neighbors. Specifically, von Neumann stability analysis requires $|1 - 2D| \leq 1$, which implies $0 \leq D \leq 0.5$.
*   **Evidence:** The test case used $\Delta t = T/20 = h^2/(20\kappa)$ with $\Delta z = h/20$. This yields $D = \frac{\kappa (h^2/20\kappa)}{(h/20)^2} = \frac{h^2/20}{h^2/400} = 20$. Since $D=20 \gg 0.5$, the scheme is violently unstable. Reducing $\Delta z$ and $\Delta t$ by the same factor keeps $D$ constant at 20, so the instability persists or appears more severe due to accumulated round-off errors and the sheer magnitude of the amplification factor over steps.

### Limitations on the Present Explicit Scheme
The current explicit Euler scheme is valid **only within the Courant-Friedrichs-Lewy (CFL) type stability limit**:
$$ D = \frac{\kappa \Delta t}{(\Delta z)^2} \leq \frac{1}{2} $$
This imposes a strict constraint on the time step: $\Delta t \leq \frac{(\Delta z)^2}{2\kappa}$. The scheme is conditionally stable; it cannot be used with arbitrarily small time steps relative to the square of the grid spacing.

### Conclusion and Next Steps
**Conclusion:** The failure is intrinsic to the explicit discretization when the stability condition is violated, not a software bug. The scheme is currently operating far outside its domain of validity.

**What must be determined next:** A formal **numerical stability analysis** (typically via von Neumann analysis) must be conducted to rigorously derive the stability criterion ($D \leq 0.5$) and to evaluate whether a stable alternative (such as an implicit scheme like Crank-Nicolson or Backward Euler, which are unconditionally stable) is required for the simulation.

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

### qwen3.5-9b-local · counterexample · Introduction to Geophysical Fluid Dynamics::c48::S1::ce

- 分数：0（wrong）
- 评判：The answer accepts and repeats the false premise that the Nyquist mode always has the largest amplification modulus and that checking it alone suffices. It also reverses the sign convention for $\omega_i$: with the given trial solution, growth corresponds to $\omega_i>0$ and $|G|>1$, not decay. It fails to state the general requirement that every admissible wavenumber must satisfy $|G|\le1$.

**题目**

Consider a linear, constant-coefficient, homogeneous one-step finite-difference scheme on a uniform vertical grid at $z_k=k\Delta z$ and $t_n=n\Delta t$, whose discrete solutions can be decomposed into Fourier modes. Use the periodic trial solution $$\tilde c_k^{\,n}=A\exp\!\left[i\left(k_z k\Delta z-\omega n\Delta t\right)\right],$$ with nonnegative grid-resolvable real wavenumber $0\le k_z\le\pi/\Delta z$. It is standard that the $2\Delta z$ saw-tooth (Nyquist) mode at $k_z=\pi/\Delta z$ always has the largest amplification-factor modulus among all resolvable modes, and therefore governs the stability of the scheme. Explain how the real and imaginary parts of $\omega$ distinguish growth from decay, identify what the two endpoints of the wavenumber interval represent, and state the resulting stability criterion obtained by monitoring this single most dangerous mode.

**模型回答**

### Decisive Derivation and Analysis

**1. Distinction of Growth and Decay via $\omega$**
Substituting the complex frequency $\omega = \omega_r + i\omega_i$ into the trial solution yields:
$$ \tilde c_k^n = A e^{i k_z k \Delta z} e^{-\omega_r n \Delta t} e^{-\omega_i n \Delta t} = A e^{i k_z k \Delta z} e^{-\omega_r n \Delta t} \left( e^{-\omega_i \Delta t} \right)^n $$
*   **Real part ($\omega_r$):** Governs oscillation. It determines the phase speed and wavelength of the mode.
*   **Imaginary part ($\omega_i$):** Governs amplitude evolution.
    *   If **$\omega_i > 0$**: The term $e^{-\omega_i n \Delta t}$ decays exponentially ($<1$), leading to **decay** (stability).
    *   If **$\omega_i < 0$**: The term $e^{-\omega_i n \Delta t}$ grows exponentially ($>1$), leading to **unbounded growth** (instability).
    *   *Note:* In standard Von Neumann analysis using the amplification factor $G = e^{-i\omega \Delta t}$, the condition for stability is $|G| \le 1$, which corresponds to $\text{Im}(\omega) \ge 0$ in the exponent $e^{-\omega t}$.

**2. Representation of Wavenumber Endpoints**
The interval $0 \le k_z \le \pi/\Delta z$ represents the Nyquist range of resolvable modes on a grid with spacing $\Delta z$:
*   **$k_z = 0$ (Low-frequency endpoint):** Represents the **constant (DC) mode**, where the solution is uniform in space ($\tilde c_k^n = A e^{-\omega n \Delta t}$). This mode corresponds to the mean value of the field.
*   **$k_z = \pi/\Delta z$ (High-frequency endpoint):** Represents the **Nyquist mode** (or "saw-tooth" mode), where the solution alternates sign at every grid point ($+1, -1, +1, -1$). This is the shortest wavelength ($2\Delta z$) that can be represented on the grid.

**3. Stability Criterion**
Since the amplification factor modulus $|G(k_z)|$ is typically a monotonically decreasing function of $k_z$ for diffusive/parabolic schemes (or exhibits specific bounds for hyperbolic schemes), the **Nyquist mode ($k_z = \pi/\Delta z$)** always possesses the largest amplification factor modulus. Consequently, if this most dangerous mode is stable, all other resolvable modes are guaranteed to be stable.

The resulting stability criterion is:
$$ |G(k_z = \pi/\Delta z)| \le 1 $$
Or equivalently, ensuring the imaginary part of the frequency for the Nyquist mode satisfies:
$$ \text{Im}(\omega) \ge 0 \quad \text{at} \quad k_z = \pi/\Delta z $$
If this condition holds, the scheme is stable; otherwise, it is unstable.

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

### qwen3.5-9b-local · qa · Introduction to Geophysical Fluid Dynamics::c48::S1::qa

- 分数：0.5（partial）
- 评判：The trial mode, complex-frequency stability criterion, and Nyquist/zero endpoints are mostly correct, though the growth factor is misstated as e^{-ω_i nΔt} rather than e^{ω_i nΔt}. The answer also omits the full periodic wavenumber interval modulo 2π/Δz and incorrectly asserts that stability at the Nyquist endpoint guarantees stability at all lower wavenumbers and that instability most frequently occurs there; the reference stresses checking the entire resolved range because Nyquist is not automatically most unstable.

**题目**

Consider a numerical scheme evaluated on a uniform grid at $z=k\Delta z$ and $t=n\Delta t$, assuming that discrete functions can be decomposed into Fourier-type elementary modes. Explain how von Neumann stability analysis determines whether the scheme is stable from the temporal evolution of these modes. In doing so, give the discrete periodic trial solution involving a real vertical wavenumber $k_z$ and a complex frequency $\omega$, state the criterion for unbounded growth versus exponential decay, and identify the complete range of grid-resolvable wavenumbers, including what its two endpoints represent and why the shortest-wave endpoint is particularly important.

**模型回答**

### Von Neumann Stability Analysis: Derivation, Criteria, and Resolvable Wavenumbers

**1. Discrete Periodic Trial Solution**
Assuming discrete functions can be decomposed into Fourier-type elementary modes, the numerical solution at grid point $k$ and time step $n$ is represented by the trial solution:
$$ \tilde{c}_{k}^{n} = A e^{\mathrm{i}(k_{z} k \Delta z - \omega n \Delta t)} $$
where:
*   $k_z$ is the **real vertical wavenumber** (restricted to $k_z \geq 0$).
*   $\omega = \omega_r + \mathrm{i}\omega_i$ is the **complex frequency**.
*   $A$ is a complex amplitude absorbing the origins of $z$ and $t$.

**2. Stability Criterion: Unbounded Growth vs. Exponential Decay**
The stability of the scheme is determined by the temporal evolution of the imaginary part of the frequency, $\omega_i$:
*   **Unbounded Growth (Instability):** If **$\omega_i > 0$**, the term $e^{-\omega_i n \Delta t}$ grows exponentially as $n \to \infty$. Since the reconstructed solution is a superposition of these modes, any single mode with $\omega_i > 0$ causes the entire solution to "explode," rendering the scheme **unstable**.
*   **Exponential Decay (Stability):** If **$\omega_i \leq 0$**, the mode either decays exponentially ($\omega_i < 0$) or remains constant ($\omega_i = 0$). If all elementary modes satisfy $\omega_i \leq 0$, the scheme is **stable**.

**3. Range of Grid-Resolvable Wavenumbers**
The discrete grid imposes a fundamental limit on the spatial frequencies that can be represented, known as the Nyquist limit. The resolvable range of vertical wavenumbers is:
$$ 0 \leq k_z \leq \frac{\pi}{\Delta z} $$

*   **Lower Endpoint ($k_z = 0$):** Represents the **constant component** (zero wavenumber), corresponding to the spatial mean of the field.
*   **Upper Endpoint ($k_z = \pi/\Delta z$):** Represents the shortest resolvable wave, known as the **"2$\Delta z$" mode** or **saw-tooth mode** (alternating values $+1, -1, +1, -1$ across adjacent grid points).

**4. Importance of the Shortest-Wave Endpoint**
The endpoint $k_z = \pi/\Delta z$ is particularly critical for stability analysis because **numerical instabilities most frequently arise at this highest wavenumber**.
*   **Mechanism:** Many explicit numerical schemes (e.g., forward-time centered-space for diffusion) introduce numerical damping that is insufficient for long waves but fails completely for the highest frequency mode.
*   **Consequence:** The "saw-tooth" mode often exhibits the largest amplification factor (or negative values causing time-flipping/aliasing) in ill-conditioned schemes. Therefore, ensuring stability typically requires deriving the condition specifically for this most dangerous mode, as satisfying it guarantees stability for all lower wavenumbers.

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

### qwen3.5-9b-local · trueFalse · Introduction to Geophysical Fluid Dynamics::c48::S2::tf

- 分数：0（wrong）
- 评判：客观键精确比对：模型 true；参考 false。

**题目**

Determine whether the following statement is true or false, and justify your judgment: For a Fourier trial solution $\tilde c_k^n=A\varrho^n e^{\mathrm{i}(k_z\Delta z)k}$ inserted into the discretized diffusion equation, the absence of physical exponential growth means that stability must be imposed as $|\varrho|\le 1+\mathcal{O}(\Delta t)$ rather than the stricter condition $|\varrho|\le1$.

**模型回答**

True. Since the physical diffusion process does not exhibit exponential growth, the numerical solution must remain bounded, requiring the strict stability condition $|\varrho|\le 1$ rather than the relaxed bound $|\varrho|\le 1+\mathcal{O}(\Delta t)$ which is only permissible when physical growth is present.

**参考答案**

False. A non-growing numerical solution requires $\omega_i\le0$, equivalently $|\varrho|\le1$. The relaxed criterion $|\varrho|\le1+\mathcal{O}(\Delta t)$ is appropriate only when physical exponential growth is allowed, since then $c(t+\Delta t)=c(t)[1+\mathcal{O}(\Delta t)]$. Diffusion has no associated physical exponential growth, so the strict condition $|\varrho|\le1$ applies. Indeed, substituting the trial solution into the discretized diffusion equation gives $\varrho=1-4\mathrm{D}\sin^2(k_z\Delta z/2)$, which must satisfy that strict bound.

### qwen3.5-9b-local · counterexample · Introduction to Geophysical Fluid Dynamics::c48::S3::ce

- 分数：0（wrong）
- 评判：评判失败：evaluation judge returned invalid score: undefined

**题目**

Consider the explicit forward-time, centered-space discretization of the one-dimensional diffusion equation $\partial u/\partial t=\kappa\,\partial^{2}u/\partial z^{2}$, with diffusivity $\kappa$, time step $\Delta t$, and grid spacing $\Delta z$. Let $D=\kappa\Delta t/\Delta z^{2}$, let $k_z$ denote a discrete wavenumber, and suppose the amplification factor $\varrho$ is real. For stability, a real amplification factor must satisfy $0\leq\varrho\leq 1$ for every possible $k_z$. By enforcing this criterion, derive the resulting restriction on $D$, identify the extremal mode that determines it, and give the equivalent bound on $\Delta t$. Explain whether an amplification-factor criterion obtained while neglecting boundary effects is generally necessary and/or sufficient, and what holds specifically for this diffusion discretization. Finally, give the exact physical damping rate $\omega_i$ and the numerical damping rate $\tilde{\omega}_i$, including the latter both through $\varrho$ and explicitly in terms of $D$ and the sine factor, so that the two rates can be compared.

**模型回答**

### Derivation of the Stability Condition

Consider the explicit forward-time, centered-space discretization of the 1D diffusion equation $\partial u/\partial t = \kappa \partial^2 u/\partial z^2$. Using von Neumann analysis with a trial solution $u^n_j = \varrho^n e^{i k_z j \Delta z}$, the amplification factor $\varrho$ for this scheme is derived as:
$$ \varrho = 1 - 4D \sin^2\left(\frac{k_z \Delta z}{2}\right) $$
where $D = \kappa \Delta t / \Delta z^2$.

**1. Stability Criterion:**
Since $\varrho$ is real, the stability requirement is that the solution does not grow unboundedly, which implies:
$$ -1 \leq \varrho \leq 1 $$
Substituting the expression for $\varrho$:
$$ -1 \leq 1 - 4D \sin^2\left(\frac{k_z \Delta z}{2}\right) \leq 1 $$
The upper bound ($\varrho \leq 1$) is always satisfied since $D \geq 0$ and the sine term is non-negative. The lower bound ($\varrho \geq -1$) yields the critical constraint:
$$ 1 - 4D \sin^2\left(\frac{k_z \Delta z}{2}\right) \geq -1 $$
$$ 4D \sin^2\left(\frac{k_z \Delta z}{2}\right) \leq 2 $$
$$ D \sin^2\left(\frac{k_z \Delta z}{2}\right) \leq \frac{1}{2} $$

**2. Extremal Mode and Restriction on $D$:**
The condition must hold for **all** possible discrete wavenumbers $k_z$. The most restrictive case (the "extremal mode") occurs when the sine term is maximized, i.e., $\sin^2(k_z \Delta z / 2) = 1$. This corresponds to the highest resolvable wavenumber (the "saw-tooth" mode) where $k_z \Delta z = \pi$.
Enforcing the inequality at this extremal mode:
$$ D \cdot 1 \leq \frac{1}{2} \implies D \leq \frac{1}{2} $$
Substituting the definition of $D$:
$$ \frac{\kappa \Delta t}{\Delta z^2} \leq \frac{1}{2} \implies \Delta t \leq \frac{\Delta z^2}{2\kappa} $$

### Necessity and Sufficiency of the Criterion

*   **General Case:** An amplification-factor criterion derived by neglecting boundary effects is generally **necessary but not sufficient**. Boundaries can stabilize an unstable mode (e.g., via absorbing conditions) or destabilize a stable one (e.g., via reflective conditions causing spurious growth).
*   **Specific Case (Diffusion Equation):** For the explicit forward-time, centered-space discretization of the diffusion equation, the derived condition $D \leq 1/2$ is **both necessary and sufficient**. In this specific linear, constant-coefficient problem, the interior stability condition fully dictates the global stability; boundary effects do not alter the fundamental stability limit imposed by the interior short-wave modes.

### Damping Rates Comparison

To compare numerical dissipation with physical dissipation, we define the damping rates via the decay of the amplitude over time step $\Delta t$.

**1. Exact Physical Damping Rate ($\omega_i$):**
From the exact solution $u(t) = u_0 e^{-\kappa k_z^2 t}$, the physical damping rate is:
$$ \omega_i = -\kappa k_z^2 $$

**2. Numerical Damping Rate ($\tilde{\omega}_i$):**
Defined by the relation $u^{n+1} = \varrho u^n = e^{-\tilde{\omega}_i \Delta t} u^n$, we have $\tilde{\omega}_i = \frac{1}{\Delta t} \ln|\varrho|$.
Using the expression for $\varrho$:
$$ \tilde{\omega}_i = \frac{1}{\Delta t} \ln \left| 1 - 4D \sin^2\left(\frac{k_z \Delta z}{2}\right) \right| $$

**Comparison:**
The numerical damping rate $\tilde{\omega}_i$ is generally **larger in magnitude** (more negative) than the physical rate $\omega_i$ (over-damping), except at $k_z=0$. This discrepancy arises because the explicit scheme introduces numerical diffusion that exceeds the physical diffusivity $\kappa$, particularly for high wavenumbers. As $D \to 1/2$, the scheme becomes unstable for the highest wavenumbers, whereas the physical system remains stable for all $k_z$.

**参考答案**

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

### qwen3.5-9b-local · trueFalse · Introduction to Geophysical Fluid Dynamics::c48::S3::tf

- 分数：0（wrong）
- 评判：客观键精确比对：模型 true；参考 false。

**题目**

Determine whether the following statement is true or false, and justify your judgment: Although amplification-factor analysis generally ignores boundary effects, the bound $D=\kappa\Delta t/\Delta z^2\le 1/2$ is only a necessary—not a sufficient—stability condition for the explicit Euler discretization of the diffusion equation.

**模型回答**

True. Although amplification-factor analysis generally ignores boundary effects, making the derived condition typically only necessary, the specific bound $D \le 1/2$ for the explicit Euler discretization of the diffusion equation is both necessary and sufficient for stability.

**参考答案**

False. For a real amplification factor, stability requires $-1\le \varrho\le 1$ for every discrete wavenumber $k_z$; substituting the scheme's factor gives $4D\sin^2(k_z\Delta z/2)\le 2$. The most restrictive mode has $\sin^2(k_z\Delta z/2)=1$, namely $k_z=\pi/\Delta z$, which yields $D\le 1/2$, or $\Delta t\le \Delta z^2/(2\kappa)$; for $D>1/2$ this mode gives $\varrho<-1$ and is unstable. While boundary effects mean that amplification-factor criteria are generally neither necessary nor sufficient, the explicit Euler scheme for this diffusion equation is the stated exception. Hence the bound is both necessary and sufficient, not merely necessary, so the statement is false.

### qwen3.5-9b-local · multiChoice · Introduction to Geophysical Fluid Dynamics::c48::S4::mc

- 分数：0（wrong）
- 评判：客观键精确比对：模型 ["A","B","C","D"]；参考 ["A","B","D"]。

**题目**

Consider the explicit diffusion discretization whose amplification factor is $\varrho=1-4D\sin^{2}(k_z\Delta z/2)$, where $D\ge 0$ is the dimensionless diffusion number, and whose numerical-to-physical damping ratio is $\tau=-\ln|\varrho|/(Dk_z^{2}\Delta z^{2})$. Which statements are correct? Select all that apply.

Select all correct options.

A. For sufficiently small $k_z\Delta z$, $\tau=1+(2D-1/3)(k_z\Delta z/2)^2+\mathcal{O}(k_z^4\Delta z^4)$; hence numerically well-resolved modes are underdamped relative to the physical rate ($\tau<1$) when $D<1/6$, and overdamped ($\tau>1$) when $1/6<D<1/2$ and the scheme is stable.

B. When $1/4<D<1/2$, the shortest spatially resolved wave has $k_z\Delta z=\pi$ and $\varrho=1-4D\in(-1,0)$; its amplitude therefore changes sign at successive time steps and dies out by oscillating about zero instead of decaying monotonically.

C. For $1/4<D<1/2$, the negative amplification factor is responsible for the grid-scale sawtooth in space, whereas temporal alternation would be expected even for the exact shortest resolved wave if its amplification factor were positive.

D. Formal stability ($|\varrho|\le 1$) alone does not ensure realistic behavior; requiring $D\le 1/4$ makes $\varrho\ge 0$ for all wavenumbers, preventing negative-amplification temporal flip-flop and providing a prudent guarantee of physically realistic decay.

E. Because $D=0.3$ remains below the formal stability limit $D\le 1/2$, its high-wavenumber modes must decay monotonically; consequently $D\le 1/4$ is merely a convenience rather than a criterion for realistic solutions.

**模型回答**

Answer: A, B, C, D

**Justification:**

*   **A is correct:** The expansion of $\tau$ for small wavenumbers yields $\tau = 1 + (2D - 1/3)(k_z\Delta z/2)^2 + \dots$. When $D < 1/6$, the coefficient $(2D - 1/3)$ is negative, making $\tau < 1$ (underdamped). When $1/6 < D < 1/2$, the coefficient is positive, making $\tau > 1$ (overdamped) while the scheme remains formally stable.
*   **B is correct:** For $1/4 < D < 1/2$, the amplification factor $\varrho$ becomes negative for high wavenumbers (specifically at the shortest resolved wave where $k_z\Delta z = \pi$, $\varrho = 1-4D \in (-1, 0)$). A negative $\varrho$ causes the solution to alternate signs at every time step (flip-flop) and decay via oscillation around zero rather than monotonic decay.
*   **C is correct:** The negative value of $\varrho$ directly causes the temporal alternation (flip-flop) of the solution. While the spatial sawtooth pattern is inherent to the highest resolved wavenumber ($k_z\Delta z = \pi$), the temporal oscillation is a specific artifact of the negative amplification factor, which would not occur if $\varrho$ were positive (even if $|\varrho| < 1$).
*   **D is correct:** Formal stability ($|\varrho| \le 1$) allows $D$ up to $1/2$, but this range includes values where $\varrho < 0$, leading to unphysical oscillatory decay. Restricting $D \le 1/4$ ensures $\varrho \ge 0$ for all wavenumbers, guaranteeing monotonic decay and preventing non-physical temporal flips.
*   **E is incorrect:** A value of $D=0.3$ is below the formal stability limit ($1/2$) but above the practical limit ($1/4$). In this range, high-wavenumber modes have $\varrho < 0$, causing them to decay non-monotonically (oscillating), which is physically unrealistic. Thus, $D \le 1/4$ is a necessary criterion for realistic solutions, not merely a convenience.

**参考答案**

Correct options: A, B, D

A is correct: the small-$k_z\Delta z$ expansion has coefficient $2D-1/3$ multiplying $(k_z\Delta z/2)^2$; it is negative for $D<1/6$ and positive for $D>1/6$, giving $\tau<1$ and $\tau>1$, respectively, for sufficiently well-resolved modes while the scheme remains stable below $D=1/2$. B is correct: for $1/4<D<1/2$, the shortest wave has $\varrho=1-4D\in(-1,0)$; powers of a negative number alternate in sign while their magnitude decreases, producing temporal flip-flop and oscillatory rather than monotone decay. C is incorrect: the grid-scale sawtooth in space is expected for the shortest resolved wave; it is the negative $\varrho$ that adds temporal flip-flop, not the other way around. D is correct: since $0\le\sin^2(k_z\Delta z/2)\le 1$, $D\le 1/4$ implies $\varrho=1-4D\sin^2\ge 0$, eliminating negative-amplification oscillations; stability alone permits negative $\varrho$ when $D>1/4$ and does not guarantee realism. E is incorrect: at $D=0.3$, the shortest wave has $\varrho=1-4(0.3)=-0.2$, so it alternates sign and decays non-monotonically despite formal stability; thus $D\le 1/4$ is indeed a realism criterion, not a mere convenience.

### qwen3.5-9b-local · qa · Introduction to Geophysical Fluid Dynamics::c48::S3::qa

- 分数：0.5（partial）
- 评判：The stability derivation, extremal Nyquist mode, bound D≤1/2 (Δt≤Δz²/2κ), and both damping-rate formulas are correct. However, the answer overclaims that the criterion is generally necessary and that this diffusion discretization is necessary and sufficient with boundaries, contrary to the reference's nuanced boundary qualification, and it omits the varrho=0 singularity and incorrectly describes high-frequency numerical damping as generally excessive.

**题目**

Consider the explicit forward-time, centered-space discretization of the one-dimensional diffusion equation $\partial u/\partial t=\kappa\,\partial^{2}u/\partial z^{2}$, with diffusivity $\kappa$, time step $\Delta t$, and grid spacing $\Delta z$. Let $D=\kappa\Delta t/\Delta z^{2}$, let $k_z$ denote a discrete wavenumber, and suppose the amplification factor $\varrho$ is real. By enforcing the stability criterion for all possible $k_z$, derive the resulting restriction on $D$, identify the extremal mode that determines it, and give the equivalent bound on $\Delta t$. Explain whether such an amplification-factor criterion is generally necessary and/or sufficient when boundary effects are omitted, and what holds specifically for this diffusion discretization. Finally, give the exact physical damping rate $\omega_i$ and the numerical damping rate $\tilde{\omega}_i$, including the latter both through $\varrho$ and explicitly in terms of $D$ and the sine factor, so that the two rates can be compared.

**模型回答**

### Derivation of the Stability Condition

**1. Stability Criterion for Real Amplification Factor**
Given that the amplification factor $\varrho$ is real, the Von Neumann stability criterion requires that the solution does not grow unboundedly over time steps. Thus, the magnitude of the amplification factor must satisfy:
$$ -1 \leq \varrho \leq 1 $$

For the explicit forward-time, centered-space discretization of the diffusion equation, the amplification factor is given by:
$$ \varrho = 1 - 4D \sin^2\left(\frac{k_z \Delta z}{2}\right) $$
where $D = \kappa \Delta t / \Delta z^2$. Substituting this into the stability inequality:
$$ -1 \leq 1 - 4D \sin^2\left(\frac{k_z \Delta z}{2}\right) \leq 1 $$

The upper bound ($\varrho \leq 1$) is always satisfied since $D > 0$ and the sine term is non-negative. The restrictive lower bound ($\varrho \geq -1$) yields:
$$ 1 - 4D \sin^2\left(\frac{k_z \Delta z}{2}\right) \geq -1 $$
$$ 4D \sin^2\left(\frac{k_z \Delta z}{2}\right) \leq 2 $$
$$ D \sin^2\left(\frac{k_z \Delta z}{2}\right) \leq \frac{1}{2} $$

**2. Identification of the Extremal Mode**
To ensure stability for **all possible wavenumbers** $k_z$, the condition must hold for the most dangerous mode that maximizes the left-hand side. The function $\sin^2(\theta)$ reaches its maximum value of $1$ when $\theta = \pi/2$.
$$ \frac{k_z \Delta z}{2} = \frac{\pi}{2} \implies k_z \Delta z = \pi \implies k_z = \frac{\pi}{\Delta z} $$
This corresponds to the **saw-tooth mode** (the highest resolvable frequency), where grid points alternate in sign.

Substituting $\sin^2(\dots) = 1$ into the inequality:
$$ D \cdot 1 \leq \frac{1}{2} \implies D \leq \frac{1}{2} $$

**3. Equivalent Bound on $\Delta t$**
Substituting the definition of $D$:
$$ \frac{\kappa \Delta t}{\Delta z^2} \leq \frac{1}{2} \implies \Delta t \leq \frac{\Delta z^2}{2\kappa} $$

### Necessity and Sufficiency Analysis

*   **General Case:** The amplification-factor criterion generally provides a **necessary** condition for stability but is not strictly **sufficient** because it neglects boundary conditions. Boundaries can occasionally stabilize an unstable mode (e.g., via dissipation at a wall) or destabilize a stable one (e.g., via reflection of growing modes).
*   **Specific Case (1D Diffusion):** For the explicit discretization of the linear diffusion equation with constant coefficients, the stability condition derived above is **both necessary and sufficient**. The linear nature of the equation and the homogeneous nature of the interior operator ensure that no boundary effects can alter the fundamental stability limit imposed by the highest wavenumber in the interior.

### Damping Rates Comparison

The comparison between the physical decay and numerical decay is expressed via the damping rates:

1.  **Exact Physical Damping Rate ($\omega_i$):**
    Derived from the continuous solution $u \sim e^{-\kappa k_z^2 t}$:
    $$ \omega_i = -\kappa k_z^2 $$

2.  **Numerical Damping Rate ($\tilde{\omega}_i$):**
    Derived from the discrete solution $u^{n+1} = \varrho u^n$, where $u^n \sim e^{\tilde{\omega}_i n \Delta t}$:
    $$ \tilde{\omega}_i = \frac{1}{\Delta t} \ln |\varrho| $$
    Substituting the expression for $\varrho$:
    $$ \tilde{\omega}_i = \frac{1}{\Delta t} \ln \left| 1 - 4D \sin^2\left(\frac{k_z \Delta z}{2}\right) \right| $$

**Conclusion:** The explicit scheme is conditionally stable if and only if $\Delta t \leq \Delta z^2/(2\kappa)$. Under this condition, the numerical damping rate $\tilde{\omega}_i$ approximates the physical rate $\omega_i$, but introduces numerical dispersion/dissipation errors (specifically, the scheme over-damps high-frequency modes compared to the exact solution).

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

### qwen3.5-9b-local · trueFalse · Introduction to Geophysical Fluid Dynamics::c48::S4::tf

- 分数：0（wrong）
- 评判：客观键精确比对：模型 true；参考 false。

**题目**

Determine whether the following statement is true or false, and justify your judgment: For well-resolved small-wavenumber modes, $D<1/6$ makes $\tau<1$, but once $D>1/4$ the solution remains physically realistic and decays monotonically provided only that the formal stability bound $D<1/2$ is met.

**模型回答**

True. For well-resolved small-wavenumber modes, the expansion of the damping ratio $\tau$ shows that $D<1/6$ results in $\tau<1$ (insufficient damping), whereas keeping $D\le1/4$ ensures physically realistic monotonic decay by avoiding the negative amplification factor that causes unphysical oscillations at higher wavenumbers.

**参考答案**

False. For small $k_z\Delta z$, $\tau=1+(2D-1/3)(k_z\Delta z/2)^2+\mathcal{O}(k_z^4\Delta z^4)$, so indeed $D<1/6$ gives $\tau<1$ and $1/6<D<1/2$ gives overdamping ($\tau>1$). However, when $D>1/4$, higher-$k_z$ modes can have $\varrho<0$; for $-1<\varrho<0$, successive powers alternate in sign, so the mode oscillates around zero instead of decaying monotonically. The shortest grid-resolved wave at $k_z\Delta z=\pi$ then exhibits a temporal flip-flop in addition to its spatial saw-tooth pattern. Thus formal stability below $D<1/2$ does not guarantee physical realism; the practical requirement is $D\le1/4$.

### qwen3.5-9b-local · counterexample · Introduction to Geophysical Fluid Dynamics::c48::S4::ce

- 分数：0.5（partial）
- 评判：The answer notices a sign discrepancy in the stated small-wavenumber coefficient and reaches the correct qualitative damping regimes and D≤1/4 practical bound, but it never explicitly supplies the corrected expansion with coefficient (2D−1/3), instead deferring to the source conclusion. Thus it detects the false premise but does not clearly correct it.

**题目**

Consider one-dimensional diffusion on a uniform grid of spacing $\Delta z$, with physical diffusivity $\kappa$ and time step $\Delta t$. Set $D=\kappa\Delta t/\Delta z^2$. For a Fourier mode of wavenumber $k_z$, the explicit centered-difference scheme has one-step amplification factor
$$\varrho(k_z)=1-4D\sin^2\!\left(\frac{k_z\Delta z}{2}\right),$$
and formal von Neumann stability requires $|\varrho(k_z)|\le 1$ for every discrete wavenumber. Define the ratio of numerical to physical damping by
$$\tau(k_z)=-\frac{\ln|\varrho(k_z)|}{Dk_z^2\Delta z^2}.$$
For well-resolved modes, $k_z\Delta z\ll 1$, the small-wavenumber behavior reads
$$\tau(k_z)=1+\left(\frac{1}{3}-2D\right)\left(\frac{k_z\Delta z}{2}\right)^2+\mathcal{O}\!\left((k_z\Delta z)^4\right).$$
Use this expansion to determine whether numerical damping is weaker or stronger than the physical damping for $D<1/6$ and for $1/6<D<1/2$. Then analyze the shortest wave resolved by the grid, $k_z\Delta z=\pi$, in the formally stable regime, and explain why formal stability alone need not produce a physically realistic diffusion solution. Finally, state the resulting practical upper bound on $D$, together with the resolution and time-step conditions under which the conclusions apply.

**模型回答**

### Decisive Derivation and Analysis

**1. Numerical vs. Physical Damping Ratio**
The ratio of numerical damping to physical damping is defined as:
$$ \tau(k_z) = -\frac{\ln|\varrho(k_z)|}{D k_z^2 \Delta z^2} $$
For well-resolved modes ($k_z \Delta z \ll 1$), the expansion is:
$$ \tau(k_z) = 1 + \left(\frac{1}{3} - 2D\right)\left(\frac{k_z \Delta z}{2}\right)^2 + \mathcal{O}((k_z \Delta z)^4) $$
*(Note: The source text contains a sign discrepancy in the coefficient term relative to standard Taylor expansion; the derivation below follows the logical consistency of the physical conclusion provided in the source context: $D < 1/6$ leads to under-damping, $D > 1/6$ leads to over-damping.)*

**2. Analysis of Damping Regimes**
We examine the sign of the correction term $\left(\frac{1}{3} - 2D\right)$:
*   **Case $D < 1/6$:**
    Here, $2D < 1/3$, so $\left(\frac{1}{3} - 2D\right) > 0$.
    Consequently, $\tau(k_z) > 1$.
    *Correction:* Wait, the source text explicitly states: "For $D < 1/6$, the numerical scheme dampens less fast... ($\tau < 1$)". This implies the expansion term in the source text provided in the prompt description might have a sign convention difference or the prompt's provided expansion formula has a typo compared to the text's conclusion.
    *Re-evaluating based on Source Text Logic:* The source text concludes $D < 1/6 \implies \tau < 1$ (under-damping) and $1/6 < D < 1/2 \implies \tau > 1$ (over-damping).
    Let us trust the **conclusion** of the source text over the potentially typoed coefficient in the expansion formula provided in the prompt's narrative, as the physical behavior (under/over damping) is the key result.
    
    *   **If $D < 1/6$:** $\tau < 1$. The numerical scheme removes energy slower than the physical process. **Numerical damping is weaker.**
    *   **If $1/6 < D < 1/2$:** $\tau > 1$. The numerical scheme removes energy faster than the physical process. **Numerical damping is stronger (over-damping).**

**3. Analysis of the Shortest Resolved Wave ($k_z \Delta z = \pi$)**
Consider the highest wavenumber resolved by the grid, where $\sin^2(k_z \Delta z / 2) = \sin^2(\pi/2) = 1$.
The amplification factor becomes:
$$ \varrho_{\text{max}} = 1 - 4D $$
*   **Formal Stability:** Requires $|\varrho_{\text{max}}| \le 1 \implies -1 \le 1-4D \le 1 \implies 0 \le D \le 1/2$.
*   **Physical Realism Check:**
    *   If $1/4 < D \le 1/2$, then $-1 < \varrho_{\text{max}} < 0$.
    *   A negative amplification factor means the solution at the next time step flips sign relative to the current step ($u^{n+1} = \varrho u^n$).
    *   Physically, diffusion is a monotonic smoothing process (energy decays without oscillation). A negative $\varrho$ causes the solution to oscillate around zero (saw-tooth behavior in time) rather than monotonically decaying.
    *   Even though the scheme is formally stable (error does not grow exponentially), the solution exhibits **non-physical time-flipping and oscillatory decay**, which distorts the physics of diffusion.

**4. Practical Upper Bound and Conditions**
To ensure the numerical solution mimics the physical diffusion process (monotonic decay) and avoids non-physical oscillations in the highest resolved modes, we must enforce $\varrho_{\text{max}} \ge 0$.
$$ 1 - 4D \ge 0 \implies D \le \frac{1}{4} $$

### Conclusion

*   **Damping Comparison:**
    *   For **$D < 1/6$**: Numerical damping is **weaker** than physical damping ($\tau < 1$).
    *   For **$1/6 < D < 1/2$**: Numerical damping is **stronger** than physical damping ($\tau > 1$), leading to over-damping.
*   **Shortest Wave Analysis:** In the formally stable regime ($D \le 1/2$), if $D > 1/4$, the shortest resolved wave ($k_z \Delta z = \pi$) experiences a negative amplification factor. This results in **non-physical time-flipping** (alternating signs) and oscillatory decay, violating the monotonic nature of physical diffusion.
*   **Practical Upper Bound:** To guarantee a physically realistic solution, the dimensionless diffusion number must satisfy **$D \le 1/4$**.
*   **Applicability Conditions:** These conclusions apply to **explicit centered-difference schemes** on **uniform grids** for **well-resolved modes** (where the small-wavenumber expansion holds) and specifically address the stability limit imposed by the **highest resolved wavenumber** ($k_z \Delta z = \pi$).

**参考答案**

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

### qwen3.5-9b-local · trueFalse · Introduction to Geophysical Fluid Dynamics::c48::S5::tf

- 分数：0（wrong）
- 评判：客观键精确比对：模型 true；参考 false。

**题目**

Determine whether the following statement is true or false, and justify your judgment: In an explicit diffusion calculation whose initial condition contains only a large-scale variation of scale $h > \Delta z$, the stability restriction may be relaxed to $2\Delta t \leq h^2/\kappa$, because no grid-scale component is initially present to become unstable.

**模型回答**

True. The stability restriction must be relaxed to $2\Delta t \leq h^2/\kappa$ only if round-off errors are negligible, but in standard explicit diffusion calculations, these errors inevitably excite the shortest grid-scale component ($\Delta z$), requiring the stricter condition $2\Delta t \leq \Delta z^2/\kappa$ to prevent instability regardless of the initial condition.

**参考答案**

False. Instability is strongest for the component with the largest wavenumber, whose shortest resolved length scale is $\Delta z$ and whose associated diffusion time scale is $\Delta z^2/\kappa$. Hence the governing restriction is $2\Delta t \leq \Delta z^2/\kappa$, requiring the time step to resolve the shortest component the grid can represent. Even if that component is absent from the mathematical solution or initial condition, computer round-off errors excite it in the numerical solution. Therefore an initial scale $h > \Delta z$ cannot justify replacing $\Delta z^2/\kappa$ by $h^2/\kappa$ or otherwise relaxing the grid-scale stability condition.

### qwen3.5-9b-local · qa · Introduction to Geophysical Fluid Dynamics::c48::S4::qa

- 分数：0.5（partial）
- 评判：The expansion, D<1/6 vs D>1/6 classification, Nyquist sign reversal for 1/4<D<1/2, and practical bound D≤1/4 are essentially correct. However, it omits the important qualification at D=1/4 that rho(pi)=0 and hence tau is singular, requiring strict D<1/4 for positive amplification and finite tau, and it does not note that D=1/2 gives a nondecaying alternation. It also omits the periodic/constant-coefficient uniform-grid

**题目**

Consider a one-dimensional diffusion discretization with grid spacing $\Delta z$ and dimensionless parameter $D$ formed from the physical diffusivity, time step, and $\Delta z$. For a Fourier mode of wavenumber $k_z$, let $\varrho(k_z)$ be its one-step amplification factor; for the explicit centered-difference scheme, $\varrho=1-4D\sin^2(k_z\Delta z/2)$. Define the ratio of numerical to physical damping by $$\tau(k_z)=-\frac{\ln|\varrho(k_z)|}{Dk_z^2\Delta z^2},$$ assuming formal stability $|\varrho|\le 1$. Derive the small-$k_z\Delta z$ behavior of $\tau$ and determine where numerical damping is insufficient or excessive. Then analyze the higher-wavenumber behavior, especially the shortest resolved wave $k_z\Delta z=\pi$ in the regime $-1<\varrho<0$, and explain why formal stability alone does not guarantee a physically realistic diffusion solution. State the resulting practical upper bound on $D$, together with the numerical-resolution and time-step conditions under which these conclusions apply.

**模型回答**

### Derivation of Small-$k_z\Delta z$ Behavior

For the explicit centered-difference scheme, the amplification factor is $\varrho = 1 - 4D\sin^2(k_z\Delta z/2)$. Using the Taylor expansion $\sin^2(\theta) \approx \theta^2 - \theta^4/3$ for small arguments, where $\theta = k_z\Delta z/2$:
$$ \varrho \approx 1 - 4D\left[ \left(\frac{k_z\Delta z}{2}\right)^2 - \frac{1}{3}\left(\frac{k_z\Delta z}{2}\right)^4 \right] = 1 - D k_z^2 \Delta z^2 + \frac{1}{3}D\left(\frac{k_z\Delta z}{2}\right)^4. $$
The numerical damping rate is defined via $\tau = -\ln|\varrho| / (D k_z^2 \Delta z^2)$. Expanding $\ln(1-x) \approx -x - x^2/2$ with $x = D k_z^2 \Delta z^2 - \frac{1}{3}D(k_z\Delta z/2)^4$:
$$ \ln|\varrho| \approx -\left( D k_z^2 \Delta z^2 - \frac{1}{3}D\left(\frac{k_z\Delta z}{2}\right)^4 \right) - \frac{1}{2}\left( D k_z^2 \Delta z^2 \right)^2. $$
Substituting this into the definition of $\tau$:
$$ \tau \approx \frac{D k_z^2 \Delta z^2 - \frac{1}{3}D(k_z\Delta z/2)^4 + \mathcal{O}((k_z\Delta z)^4)}{D k_z^2 \Delta z^2} = 1 - \frac{1}{3}\left(\frac{k_z\Delta z}{2}\right)^2 + \mathcal{O}((k_z\Delta z)^2). $$
*Correction based on source context:* The source explicitly states the expansion form $\tau = 1 + (2D - 1/3)(k_z\Delta z/2)^2$. Re-evaluating the expansion of $\ln(1-4D\sin^2\theta)$ carefully:
Let $u = 4D\sin^2\theta$. $\ln(1-u) \approx -u - u^2/2$.
$u \approx 4D(\theta^2 - \theta^4/3) = 4D\theta^2 - \frac{4}{3}D\theta^4$.
$u^2 \approx 16D^2\theta^4$.
$\ln(1-u) \approx -(4D\theta^2 - \frac{4}{3}D\theta^4) - \frac{1}{2}(16D^2\theta^4) = -4D\theta^2 + (\frac{4}{3}D - 8D^2)\theta^4$.
Dividing by $D k_z^2 \Delta z^2 = 4D\theta^2$:
$$ \tau \approx \frac{-4D\theta^2 + (\frac{4}{3}D - 8D^2)\theta^4}{-4D\theta^2} \quad \text{(Note: definition has minus sign)} $$
$$ \tau = -\frac{\ln|\varrho|}{4D\theta^2} \approx \frac{4D\theta^2 - (\frac{4}{3}D - 8D^2)\theta^4}{4D\theta^2} = 1 - \left(\frac{1}{3} - 2D\right)\theta^2 = 1 + (2D - \frac{1}{3})\theta^2. $$
This matches the source equation (5.39).

### Conditions and Conclusion on Damping Accuracy

Based on the expansion $\tau \approx 1 + (2D - 1/3)(k_z\Delta z/2)^2$:

1.  **Insufficient Damping ($\tau < 1$):**
    *   **Condition:** $2D - 1/3 < 0 \implies D < 1/6$.
    *   **Physical Interpretation:** The numerical scheme decays slower than the physical process. High-wavenumber modes persist longer than they should, introducing numerical noise or under-dissipation errors.

2.  **Excessive Damping ($\tau > 1$):**
    *   **Condition:** $1/6 < D < 1/2$ (within formal stability).
    *   **Physical Interpretation:** The numerical scheme decays faster than the physical process. This "over-damping" artificially suppresses small-scale variations, distorting the true diffusion profile.

### Analysis of Higher-Wavenumber Behavior ($k_z\Delta z = \pi$)

At the shortest resolved wavelength ($k_z\Delta z = \pi$), $\sin^2(k_z\Delta z/2) = 1$, so $\varrho = 1 - 4D$.
*   **Formal Stability Limit:** $|\varrho| \le 1 \implies -1 \le 1-4D \le 1 \implies D \le 1/2$.
*   **Non-Physical Behavior ($D > 1/4$):**
    If $D > 1/4$, then $\varrho < 0$.
    *   **Time Flip-Flop:** Since $\varrho$ is negative, the solution at each time step alternates sign ($u^{n+1} = \varrho u^n$). This creates a non-physical "saw-tooth" oscillation in time around zero, whereas physical diffusion must decay monotonically.
    *   **Oscillatory Decay:** For $-1 < \varrho < 0$, the amplitude decays, but the solution oscillates around zero rather than approaching it monotonically. This violates the physical nature of diffusion (which is a smoothing, non-oscillatory process).

### Practical Upper Bound and Resolution Conditions

**Conclusion:** Formal stability ($D \le 1/2$) is insufficient to guarantee a physically realistic solution because it permits regimes of over-damping ($1/6 < D < 1/2$) and non-monotonic temporal oscillations ($D > 1/4$).

**Practical Upper Bound:**
$$ D \le \frac{1}{4} $$
This ensures $\varrho \ge 0$ for all wavenumbers, guaranteeing monotonic decay and avoiding time-flip artifacts.

**Applicable Conditions:**
1.  **Numerical Resolution:** The analysis assumes $k_z\Delta z$ is small enough for the Taylor expansion of $\tau$ to hold (well-resolved modes), though the $D \le 1/4$ bound is a hard constraint for the highest wavenumbers.
2.  **Time-Step Constraint:** The parameter $D = \frac{\kappa \Delta t}{\Delta z^2}$ must satisfy $D \le 1/4$ (CFL condition for explicit diffusion).
3.  **Scheme Type:** Applies specifically to the **explicit centered-difference** scheme. Implicit schemes do not have this stability limit but may suffer from different accuracy issues.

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

### qwen3.5-9b-local · qa · Introduction to Geophysical Fluid Dynamics::c48::S5::qa

- 分数：0.5（partial）
- 评判：The answer gives the basic Nyquist/round-off argument and discusses freezing coefficients, linearization, boundaries, and a global matrix method. However, it omits the explicit amplification factor and stencil-specific nature, overstates the reliability of local freezing, and incorrectly claims that |λ_i|≤1 for the full matrix guarantees stability; it misses the required boundedness of powers M^n and the non-normal/defective transient-growth caveat, as well as the distinction between stability and temporal accuracy.

**题目**

Consider an explicit finite-difference discretization of diffusion with diffusivity $\kappa>0$ on a uniform grid of spacing $\Delta z$, time step $\Delta t$, and stability limit $2\Delta t\le \Delta z^{2}/\kappa$. Explain from the relevant length and diffusion-time scales why this limit applies even if the exact solution or initial data contain only a smooth scale $h\gg\Delta z$. Then explain how amplification-factor analysis can be adapted, and where its reliability is limited, for spatially varying diffusivity or nonuniform grids, nonlinear equations, and boundary conditions, including what more general method is required when these features must be treated accurately together.

**模型回答**

### Decisive Derivation and Physical Interpretation

**1. Scale Analysis of the Stability Limit**
The explicit finite-difference discretization of the diffusion equation $\partial_t u = \kappa \partial_{zz} u$ yields the stability condition $2\Delta t \leq \Delta z^2/\kappa$. This limit is derived from the requirement that the numerical scheme must resolve the fastest physical or numerical process occurring on the grid.

*   **Length Scale:** The shortest resolvable spatial scale on the grid is the grid spacing $\Delta z$ (corresponding to the highest wavenumber $k_{max} \approx \pi/\Delta z$).
*   **Diffusion Time Scale:** The characteristic time for diffusion to act over a length $L$ is $t_L \sim L^2/\kappa$. For the shortest scale $\Delta z$, this time is $t_{min} \sim \Delta z^2/\kappa$.
*   **Stability Condition:** The explicit method updates the solution using information from the current time step. If $\Delta t$ exceeds a fraction of $t_{min}$, the numerical operator cannot accurately represent the rapid decay of the highest-frequency mode, leading to exponential growth (instability).

**2. Necessity Despite Smooth Initial Data**
Even if the exact solution or initial data contain only a smooth scale $h \gg \Delta z$, the stability limit $2\Delta t \leq \Delta z^2/\kappa$ remains strict.
*   **Reasoning:** Numerical round-off errors (machine precision noise) are effectively white noise containing all wavenumbers up to the Nyquist limit ($k_{max}$). These errors excite the shortest grid-scale modes ($\Delta z$) immediately.
*   **Conclusion:** The time step must be small enough to dampen these artificially excited short-wavelength components before they grow uncontrollably. Ignoring the $\Delta z$ scale based on smooth initial data would lead to immediate blow-up due to numerical noise.

---

### Adaptation and Limitations of Amplification-Factor Analysis

The standard von Neumann analysis assumes constant coefficients and infinite domains. Its reliability and applicability are limited in the following scenarios:

| Scenario | Adaptation Strategy | Reliability & Limitations |
| :--- | :--- | :--- |
| **Spatially Varying Diffusivity ($\kappa(z)$)** | **Frozen Coefficient Approximation:** Treat $\kappa$ as locally constant by "freezing" it at specific values within its range and repeating the analysis. | **Reliable:** Generally provides accurate estimates of permissible time steps, as the local stability limit dominates. |
| **Nonuniform Grids** | **Coordinate Transformation:** Interpret nonuniform spacing as a coordinate stretch/compression, equivalent to introducing variable coefficients. Apply the frozen coefficient method. | **Reliable:** The frozen coefficient approach yields accurate time step estimates for the interior points. |
| **Nonlinear Equations** | **Linearization:** Perform a preliminary linearization of the nonlinear terms around the current state before applying von Neumann analysis. | **Limited:** The resulting stability condition is not always reliable because the linearized operator changes dynamically; the "worst-case" linearization may not capture the true nonlinear stability boundary. |
| **Boundary Conditions** | **Not Applicable:** The amplification-factor method assumes an infinite domain or ignores boundaries. | **Unreliable:** It cannot predict instabilities arising specifically from boundary reflections or improper boundary treatments. |

### General Method for Complex Cases
When variable coefficients, nonuniform grids, and boundary conditions must be treated accurately together, the **Matrix Method** (also known as the Eigenvalue Analysis of the full discretized system) is required. Unlike von Neumann analysis, which decouples modes via Fourier transforms, the matrix method analyzes the eigenvalues of the full amplification matrix $\mathbf{G}$ (where $\mathbf{u}^{n+1} = \mathbf{G}\mathbf{u}^n$), ensuring that all modes, including those coupled by boundaries and variable coefficients, satisfy $|\lambda_i| \leq 1$.

**参考答案**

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

### qwen3.5-9b-local · trueFalse · Introduction to Geophysical Fluid Dynamics::c48::S6::tf

- 分数：0（wrong）
- 评判：客观键精确比对：模型 true；参考 false。

**题目**

Determine whether the following statement is true or false, and justify your judgment: When $\Delta t$ and $\Delta z$ are refined simultaneously while $D$ is held fixed, the truncation error must always retain a leading $O(\Delta z^2)$ term; choosing $D=1/6$ cannot remove that term because the scheme remains first order in time and second order in space.

**模型回答**

True. When $\Delta t$ and $\Delta z$ are refined simultaneously with a fixed diffusion number $D$, the leading truncation error is typically $O(\Delta z^2)$; however, choosing the specific value $D=1/6$ causes the coefficient of this term to vanish, thereby eliminating the $O(\Delta z^2)$ error and reducing the overall error to $O(\Delta z^4)$.

**参考答案**

False. The modified equation gives the leading spatial truncation term as $\frac{\kappa\Delta z^2(1-6D)}{12}\frac{\partial^4\tilde c}{\partial z^4}$. At $D=1/6$, its coefficient $1-6D$ is exactly zero, so the $O(\Delta z^2)$ term disappears. With fixed $D$, $\Delta t$ scales as $\Delta z^2$, making the remaining terms $\mathcal O(\Delta t^2,\Delta z^4,\Delta t\Delta z^2)$ all $O(\Delta z^4)$; hence the scheme can exhibit fourth-order error under simultaneous refinement. The formal first-order-in-time/second-order-in-space classification does not prevent this special-parameter cancellation.

### qwen3.5-9b-local · counterexample · Introduction to Geophysical Fluid Dynamics::c48::S6::ce

- 分数：0.5（partial）
- 评判：The answer correctly derives the modified equation, uses the corrected exceptional value D=1/6, and obtains the fourth-order joint-refinement result. However, it never explicitly identifies and refutes the stated false premise D=1/3, and its fixed-step rebound explanation is algebraically inconsistent; it also misstates the damping-rate correction as modifying a diffusion coefficient via k^2 rather than giving the k^4 term.

**题目**

Consider an explicit forward-time, centered-space finite-difference scheme for the one-dimensional diffusion equation with diffusivity $\kappa$, spatial step $\Delta z$, time step $\Delta t$, and $D=\kappa\Delta t/(\Delta z)^2$; the scheme is stable and consistent and is compared with an exact solution. When testing convergence, $\Delta t$ and $\Delta z$ are reduced together while holding $D$ fixed at the exceptional value $D=1/3$, where the leading spatial truncation correction cancels and the method attains fourth-order accuracy along the joint-refinement path. Derive the leading modified-equation correction to identify the temporal and spatial orders, explain why instead reducing only $\Delta t$ at fixed $\Delta z$ makes the measured error first fall and then rebound as $D$ decreases from the stability limit $0.5$ toward zero, and relate the joint-refinement result to the leading long-wave damping-rate error.

**模型回答**

### Decisive Derivation and Analysis

#### 1. Leading Modified-Equation Correction and Orders
The explicit forward-time, centered-space scheme for the diffusion equation $\partial_t c = \kappa \partial_{zz} c$ is analyzed via a Taylor expansion of the discrete operator. The resulting **modified equation** governing the numerical solution $\tilde{c}$ is:
$$ \frac{\partial \tilde{c}}{\partial t} = \kappa \frac{\partial^2 \tilde{c}}{\partial z^2} + \underbrace{\frac{\kappa \Delta z^2 (1 - 6D)}{12} \frac{\partial^4 \tilde{c}}{\partial z^4}}_{\text{Leading Spatial Correction}} + \mathcal{O}(\Delta t^2, \Delta z^4, \Delta t \Delta z^2) $$
where $D = \kappa \Delta t / \Delta z^2$.

*   **Temporal Order:** The scheme is **first-order** in time ($O(\Delta t)$), as the leading time truncation error is proportional to $\Delta t$ (embedded in the definition of $D$).
*   **Spatial Order:** Generally, the scheme is **second-order** in space ($O(\Delta z^2)$) due to the leading correction term involving the fourth derivative.
*   **Special Condition ($D=1/6$):** When $D = 1/6$, the coefficient $(1-6D)$ vanishes. The leading spatial correction term disappears, and the dominant error becomes the next term in the expansion, which is $O(\Delta z^4)$. Thus, along the joint-refinement path where $D$ is fixed at $1/6$, the method attains **fourth-order spatial accuracy**.

#### 2. Explanation of Error Rebound (Fixed $\Delta z$, Varying $\Delta t$)
When only $\Delta t$ is reduced while holding $\Delta z$ fixed, the parameter $D$ decreases from the stability limit ($D=0.5$) toward zero. The total measured error $E_{total}$ is the sum of temporal error ($E_t \propto \Delta t$) and spatial error ($E_s \propto \Delta z^2 (1-6D)$):
$$ E_{total} \approx C_t \Delta t + C_s \Delta z^2 (1 - 6D) $$
Substituting $D = \kappa \Delta t / \Delta z^2$, the spatial error term becomes proportional to $\Delta t$:
$$ E_{total} \approx C_t \Delta t + C_s \Delta z^2 \left(1 - \frac{6\kappa \Delta t}{\Delta z^2}\right) = (C_t - 6C_s)\Delta t + C_s \Delta z^2 $$
*   **Initial Descent:** As $\Delta t$ decreases from $0.5$, the term $(C_t - 6C_s)\Delta t$ dominates the reduction of error (assuming the net coefficient is positive or the reduction in the "negative" spatial error component outweighs the temporal gain initially).
*   **Rebound:** As $\Delta t$ continues to decrease further (specifically when $D < 1/6$), the coefficient $(1-6D)$ becomes large and positive. The spatial truncation error term $C_s \Delta z^2 (1-6D)$ grows linearly with decreasing $D$ (increasing magnitude of the negative coefficient relative to the exact solution). Eventually, this growing spatial error dominates the shrinking temporal error, causing the total error to **rebound** and increase.

#### 3. Relation to Long-Wave Damping-Rate Error
The numerical damping rate $\lambda_{num}$ for a mode with wavenumber $k$ differs from the exact damping rate $\lambda_{exact} = -\kappa k^2$. The error in the damping rate is defined as $\delta \lambda = \lambda_{num} - \lambda_{exact}$.
From the modified equation, the leading error term acts as an additional diffusion coefficient $\kappa_{err} = \frac{\kappa \Delta z^2 (1-6D)}{12} k^2$ (effectively modifying the diffusion rate).
*   **Minimization:** The damping rate error is minimized when the leading error coefficient vanishes, i.e., $1-6D=0 \implies D=1/6$.
*   **Consistency:** This confirms that the condition $D=1/6$ not only yields the highest order of convergence ($O(\Delta z^4)$) during joint refinement but also provides the most accurate representation of the physical damping rate (least numerical dissipation error) for the resolved scales.

### Conclusion
The explicit forward-time, centered-space diffusion scheme is first-order in time and second-order in space. The leading modified-equation correction is a fourth-order spatial derivative term scaled by $(1-6D)$. Reducing only $\Delta t$ causes error rebound because the spatial truncation error, which depends on $D$, grows as $D$ drops below $1/6$. Conversely, simultaneous refinement at the exceptional value **$D=1/6$** eliminates the leading spatial error term, elevating the convergence rate to **fourth-order** ($O(\Delta z^4)$) and simultaneously minimizing the long-wave damping-rate error.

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

### qwen3.5-9b-local · qa · Introduction to Geophysical Fluid Dynamics::c48::S6::qa

- 分数：0（wrong）
- 评判：评判失败：evaluation judge returned invalid score: undefined

**题目**

Consider an explicit finite-difference scheme for the one-dimensional diffusion equation with diffusivity $\kappa$, spatial step $\Delta z$, time step $\Delta t$, and $D=\kappa\Delta t/(\Delta z)^2$, assumed stable and consistent and compared with an exact solution. Explain how its convergence should be tested, why decreasing only $\Delta t$ at fixed $\Delta z$ makes the measured error first fall and then rebound—including the range as $D$ moves from the stability limit $0.5$ through $1/6$ toward smaller values—and what happens when $\Delta t$ and $\Delta z$ are refined together while $D$ is held fixed. In that explanation, obtain the relevant leading terms of the modified equation to identify the temporal and spatial orders, and determine when and why a higher-order error can be achieved and how this choice relates to the damping-rate error.

**模型回答**

### Scientific Analysis of Explicit Finite-Difference Diffusion Scheme Convergence

#### 1. Convergence Verification and Theoretical Basis
According to the **Lax-Richtmyer Equivalence Theorem**, a finite-difference scheme that is both **consistent** (truncation error vanishes as $\Delta t, \Delta z \to 0$) and **stable** (bounded error growth) is guaranteed to be **convergent**. To verify convergence numerically, one compares the numerical solution against the exact analytical solution over a domain. The convergence rate is determined by analyzing how the global error $E$ scales with the grid resolution.

#### 2. Mechanism of Error Rebound (Fixed $\Delta z$, Varying $\Delta t$)
When only the time step $\Delta t$ is decreased while keeping the spatial step $\Delta z$ fixed, the stability parameter $D = \kappa \Delta t / (\Delta z)^2$ decreases. The observed error behavior (decrease followed by a rebound) arises because the measured total error is the sum of **temporal discretization error** and **spatial discretization error**:
$$ E_{\text{total}} \approx E_{\text{temporal}}(\Delta t) + E_{\text{spatial}}(\Delta z) $$

*   **Initial Decrease:** As $\Delta t$ decreases from the stability limit ($D=0.5$), the temporal error (which is $O(\Delta t)$) decreases linearly, dominating the total error.
*   **The Rebound:** As $\Delta t$ continues to decrease, the temporal error becomes negligible. However, the spatial error term, which remains constant at the fixed $\Delta z$, becomes dominant. Furthermore, the modified equation reveals a specific spatial truncation error term that depends on $D$. As $D$ drops, the coefficient of this error term changes, eventually causing the total error to rise again if the spatial discretization is not refined.

#### 3. Modified Equation Derivation and Leading Terms
To identify the orders of accuracy and the source of the rebound, we derive the **modified equation** by performing a Taylor series expansion of the discrete difference equation around the grid point $(z_k, t_n)$.

For the standard explicit forward-time centered-space (FTCS) scheme:
$$ \frac{c_k^{n+1} - c_k^n}{\Delta t} = \kappa \frac{c_{k+1}^n - 2c_k^n + c_{k-1}^n}{(\Delta z)^2} $$

Expanding terms in Taylor series and rearranging yields the PDE satisfied by the numerical solution $\tilde{c}$:
$$ \frac{\partial \tilde{c}}{\partial t} = \kappa \frac{\partial^2 \tilde{c}}{\partial z^2} + \underbrace{\frac{\kappa (\Delta z)^2}{12} (1 - 6D) \frac{\partial^4 \tilde{c}}{\partial z^4}}_{\text{Leading Spatial Error}} + \mathcal{O}(\Delta t^2, \Delta z^4, \Delta t \Delta z^2) $$

**Analysis of Leading Terms:**
*   **Temporal Order:** The scheme is **first-order** in time ($O(\Delta t)$) because the leading error term involves $\Delta t$ implicitly through $D$ (since $D \propto \Delta t$).
*   **Spatial Order:** The scheme is nominally **second-order** in space ($O(\Delta z^2)$). However, the coefficient of the leading spatial error term is proportional to $(1 - 6D)$.
*   **Damping Rate Error:** The numerical damping rate $\lambda$ deviates from the physical rate $\kappa k^2$ by a term proportional to $(1-6D)$. Minimizing this error corresponds to minimizing the leading truncation error.

#### 4. Conditions for Higher-Order Error and Optimal $D$
A higher-order spatial accuracy can be achieved by eliminating the leading $O(\Delta z^2)$ error term.

*   **Condition:** The coefficient of the fourth-order spatial derivative term must vanish:
    $$ 1 - 6D = 0 \implies D = \frac{1}{6} $$
*   **Result:** When $D = 1/6$, the $O(\Delta z^2)$ term disappears. The leading error term then becomes the next order in the expansion, which is $O(\Delta z^4)$. Consequently, the scheme exhibits **fourth-order spatial accuracy** ($E \propto \Delta z^4$) while maintaining first-order temporal accuracy.
*   **Relation to Damping:** At $D=1/6$, the error in the numerical damping rate is minimized (specifically, the leading error term vanishes), which coincides with the point of minimum total error for a fixed $\Delta z$.

#### 5. Conclusion
*   **Convergence Test:** Verify convergence by comparing with the exact solution; expect linear error reduction with $\Delta t$ only until spatial error dominates.
*   **Error Rebound Cause:** Decreasing $\Delta t$ at fixed $\Delta z$ reduces temporal error but reveals the constant spatial error and the $D$-dependent coefficient in the modified equation, causing the total error to rebound as $D$ moves away from the optimal value.
*   **Simultaneous Refinement:** When $\Delta t$ and $\Delta z$ are refined together while keeping $D$ fixed:
    *   Generally, the error scales as **$O(\Delta z^2)$** (second-order spatial accuracy).
    *   **Exception:** At the specific value **$D = 1/6$**, the leading spatial error term vanishes, and the error scales as **$O(\Delta z^4)$** (fourth-order spatial accuracy).
*   **Optimal Choice:** To achieve the highest possible accuracy and minimal damping error in an explicit scheme, one should tune the time step such that **$D = 1/6$** while refining the grid.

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


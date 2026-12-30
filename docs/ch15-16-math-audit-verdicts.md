# Ch.15–16 双错题 base/trap Answer+Thinking 数学审计裁决（2026-12-30）

审计对象：[ch15-16-both-wrong-base-trap-answer-thinking.md](ch15-16-both-wrong-base-trap-answer-thinking.md) 中的 86 项（按该文件编号 1–86）。方法：逐项对照对应 source block、small chain、上游 reference answer，独立重推公式；Jacobian 部分另写周期网格数值程序验证（随机场 + 多组权重）。结论分三类：

- ✅ **真**：确有数学/论证/量纲/符号错误；
- ⚠️ **部分真**：确有某一处错，但原分析夸大了范围、位置或严重度；
- ❌ **假**：原分析不成立。

> 一句话结论：**10 组里没有一组是纯粹胡编，但有 4 组（1–2、53–54、77–78、81–82）被显著夸大或误归位；41–42 只有 41 有错；真正必须重写的硬算错集中在 3、9–10、11–14（证明缺口）、41、63–64、83–84。**

## 0. 裁决总表

| 组 | 原指控 | 裁决 | 实际出错位置 | 最终结论是否仍对 |
|---|---|---|---|---|
| 1–2 | front 处 $h=0$ 不能直接推 $u=0$ | ⚠️ 部分真（边界正则性） | 1–2 的 Answer/Thinking；1 的 Question 也用了“everywhere” | 对（$h>0$ 处 $u=0$；front 点需连续性） |
| 3 | 求导时 $v_x$ 符号错 | ✅ 真（硬符号错，局部） | **仅** 3 的 Thinking 第 5 步 | 对（Answer 与 Thinking 第 4 步正确） |
| 9–10 | 能量表达式漏 $\rho_0$ | ✅ 真（量纲/因子错） | 9–10 的 A/T；**10 的 Q 也漏**（9 的 Q 正确） | 对（比值 1/3 不变） |
| 11–14 | 正定能量密度不足以证明 constrained minimum | ✅ 真（**证明缺口**，非结论错） | 11 A+T；12 T；13 A+T；14 T | 对（二阶变分可证严格局部极小） |
| 41–42 | 梯度比 $r$ 的代数关系错 | ⚠️ **仅 41 有错；42 干净** | 41 的 A+T；42 无 $r$ 运算 | 对（定性 TVD 结论成立） |
| 53–54 | 第 53 题称忽略时间导数却保留该项 | ⚠️ 部分真（仅 53 Answer 措辞矛盾；非数学错） | 仅 53 Answer 的“negligible” | 对（保留 $\partial_t\rho'$ 正确；54 不受影响） |
| 63–64 | QG 时间尺度平衡式量纲错 | ✅ 真（硬量纲/代数错） | 63 A+T；64 A+T+**Q** | 对（$T\sim L/U$ 正确；上游 reference 同错） |
| 77–78 | zonal/meridional 压力梯度与速度分量混淆 | ⚠️ 部分真（仅两题 **Answer**） | 77/78 的 A；Q 欠明确；T 正确 | 对（$\beta$ 致辐合与西移结论正确） |
| 81–82 | 将 $\sum\psi J$ 与 $\sum qJ$ 说成等价 | ⚠️ 部分真（概念确实混淆，但位置被夸大） | 81 A；82 A+T；81 T 未说等价；81 Q 欠明确 | 全三形式对两者都守恒，但两条件不等价 |
| 83–84 | Jacobian 系数约束的代数推导错 | ✅ 真（硬代数/条件错） | 83 A+T；84 A+T | 对（$\alpha=\beta=1/3$ 正确，但原推导不成立） |

---

## 1. 第 1–2 组（items 1–2）：front 处 $h=0$ 不能直接推出 $u=0$ — ⚠️ 部分真

**成立的部分（局部、边界点）**：
- 定常连续方程给 $hu=C$；$h=0$ 处得 $C=0$，故湿润层 $h>0$ 上 $u=0$。
- 在 front 的**单个点** $h=0$，$hu=0\cdot u=0$ 对任意有限 $u$ 都成立，**不能由 $hu=0$ 推出** $u=0$。原 Answer/Thinking 中“and $u=0$ at the front as well”“at the front $u$ is likewise zero”是未加说明的外推。

**不成立/被夸大的部分**：
- 核心结论 $u=0$（$h>0$ 区域）正确；若 $u$ 在 front 连续（或加运动学边界条件），才有 front 处 $u=0$。原分析把它称为“必须修正的硬错误”过重，属于**边界正则性/表述缺口**。
- **item 2 的 Question 没有这个错**：它是故意设计成“$hu$ 为非零常数”的 trap 题干，其错误前提是 trap 本身，不应计入“Question 错误”。
- item 1 Question 的“Show that $u=0$ everywhere”过于绝对；已改为“wherever $h>0$，并解释 front 条件只固定 $hu$ 的常数”。item 1 的 Answer 原本已先写对“wherever $h>0$”，后面的括注才越界。

已修正：item 1 的 Q/A/T、item 2 的 A/T（及两者的 referenceAnswer）。正确说法：$hu=0\Rightarrow u=0\ (h>0)$；front 点由连续性取极限 $u=0$，不能从乘积条件直接推出。

---

## 2. 第 3 题：求导时 $v_x$ 的符号错误 — ✅ 真（仅 Thinking 第 5 步）

由 $-fv=-g'h_x$ 得 $v=(g'/f)h_x$，故 $v_x=(g'/f)h_{xx}$。item 3 Thinking 第 5 步写成
$$\partial v/\partial x=-(g'/f)\,d^2h/dx^2$$
多了一个负号；第 4 步、整个 Answer 和最终 ODE $h_{xx}-(f^2/(g'H))h=-f^2/g'$ 都正确。正确替代推导：$v_x=(g'/f)h_{xx}$，且 PV 微分得 $v_{xx}=(f/H)h_x=(f^2/(g'H))v$，即 $v_{xx}-(f^2/(g'H))v=0$。已修正 Thinking 第 5 步；Answer 无需改。

---

## 3. 第 9–10 组：能量表达式漏掉 $\rho_0$ — ✅ 真（量纲/因子硬错）

题面/源文给出的能量是
$$PE_i=\frac{\rho_0}{2}\int g'H^2dx,\quad KE_f=\frac{\rho_0}{2}\int hv^2dx,\quad PE_f=\frac{\rho_0}{2}\int g'h^2dx.$$
由这些定义作差必有
$$\boxed{\Delta PE=\frac{\rho_0}{4}g'H^2R,\qquad \Delta KE=\frac{\rho_0}{12}g'H^2R}.$$
而生成 Answer/Thinking 写成 $\frac14 g'H^2R$、$\frac1{12}g'H^2R$，漏 $\rho_0$。事实上源文 (15.20)–(15.21) 本身就与 (15.17)–(15.19) 不一致（上游缺陷），两题上游 reference 也照抄了漏 $\rho_0$ 的版本。

- item 9 Q 的输入能量式**带** $\rho_0$，无错；item 9–10 的 A/T 漏 $\rho_0$；
- item 10 **Q 本身**也写 $\Delta PE=\frac14g'H^2R$（漏 $\rho_0$），已一并修正；
- 比值 $\Delta KE/\Delta PE=(\rho_0/12)/(\rho_0/4)=1/3$ 不变，最终“1/3 转化为动能”正确。

已修正 9–10 的 A/T（10 含 Q）及 referenceAnswer。上游 (15.20)–(15.21) 的 $\rho_0$ 缺失建议在教材/源文本修正。

---

## 4. 第 11–14 组：正定能量密度不足以证明 constrained minimum — ✅ 真（证明缺口；结论可救）

原 Answer/Thinking（11 A+T、12 T、13 A+T、14 T）复述源文“unconstrained energy 正定 ⇒ extremum is minimum”。这个推论**不成立**：
- $E[h,u,v]=\frac{\rho_0}{2}\int[g'h^2+h(u^2+v^2)]dx$ 在 $h>0$ 时 integrand 为正，但泛函在 $(h,u)$、$(h,v)$ 上**不是凸的**（$hu^2$ 的 Hessian 行列式 $-4u^2<0$）；正定≠凸，驻点可能是约束极大或鞍点。
- 必须检查**约束切空间上的二阶变分**。

直接计算（可救回结论）：约束 $C=f+v_x-(f/H)h=0$；在驻点 $u=0,\ v=(g'/f)h_x$，可允许扰动满足 $\delta v_x=(f/H)\delta h$。取 $\delta h=(H/f)\delta v_x$，并利用 $v_x=(f/H)h-f$ 分部积分交叉项后得
$$\delta^2E=\rho_0\int\left[g'\left(\frac{H}{f}\right)^2(\delta v_x)^2+h_0(\delta u)^2+H(\delta v)^2\right]dx>0$$
（局部/周期边界项消失），所以驻点**确实是严格局部约束极小**——但这是二阶变分的结论，不是“能量密度正定”的直接推论。上游源文和 item 11 的 reference 也重复了该错误推理。

已把上述二阶变分证明写入受影响条目并同步修正 reference（item 11）。item 12 的 Answer、item 14 的 Answer 未含此推理，未改；12 T、14 T 已改。

---

## 5. 第 41–42 组：梯度比 $r$ 的代数关系 — ⚠️ 仅 item 41 错；item 42 干净

记 $d=\tilde c_i^n-\tilde c_{i-1}^n$，$e=\tilde c_{i+1}^n-\tilde c_i^n$，定义 $r_{i+1/2}=d/e$。则
$$e=\frac{d}{r_{i+1/2}}\quad(\text{不是 }-r_{i+1/2}d).$$
由 (15.76) 直接整理：
$$\tilde c_i^{n+1}=\tilde c_i^n-Cd-\frac{C(1-C)}{2}\Phi_+e+\frac{C(1-C)}{2}\Phi_-d=\tilde c_i^n-a_{i-1/2}d,$$
$$\boxed{a_{i-1/2}=C\left[1-\frac{1-C}{2}\left(\Phi_{i-1/2}-\frac{\Phi_{i+1/2}}{r_{i+1/2}}\right)\right]}$$
（等价于 $a=C[1-\Phi_-(1-C)/2+\Phi_+(1-C)/(2r)]$，与源文 (15.78) 一致）。原 Answer/Thinking 写成 $e=-rd$ 且 $a=C[1+\frac{1-C}{2}(\Phi_- -\Phi_+ r)]$，倒数和两项符号都错。已按正确式修正 item 41 的 A/T；item 42 不涉及 $r$ 代数，**完全未改**。

---

## 6. 第 53–54 组：称忽略时间导数又保留 — ⚠️ 仅 item 53 Answer 的措辞矛盾

- item 53 Answer 写“$\partial_t\rho'$ is **negligible**”，随即又把 $\partial_t\rho'$ 保留在 (16.12) 中，字面自相矛盾。
- 但 item 53 Thinking 只说“small”，并保留两项，未称“negligible”；item 54 的 Answer/Thinking 也没有说忽略时间导数（其 trap 前提是“$w$ 与地转水平速度同阶”）。所以“53–54 都声称忽略时间导数”是**夸大/误归位**。
- 正确表述：$\partial_t\rho'$ 相比被丢弃项是小的，但在 QG 密度方程 (16.12) 中**保留在 leading order**；其“小”使 (16.10) 的非地转修正在此方程中成为高阶项，而不是把 $\partial_t\rho'$ 删掉。源文用的也是“very small”且保留，未说 negligible。
- 已把 53 Answer 的“negligible”改为“small ... retained at leading order”，Thinking 加同义说明；54 只做“very small → small ... retained at leading order”的澄清，非数学改动。

---

## 7. 第 63–64 组：QG 时间尺度平衡式量纲错误 — ✅ 真（硬量纲/代数错；最终 $T$ 仍对）

源文 (16.24 附近) 给出
$$\frac{Q}{T}\sim \frac{UL}{L}\frac{Q}{L}=\frac{UQ}{L}\quad\Longrightarrow\quad \frac1T\sim\frac UL\quad\Longrightarrow\quad T\sim\frac LU.$$
$[Q]=T^{-1}$、$[UQ/L]=T^{-2}$，左右都为 $T^{-2}$，量纲正确。

生成 63/64 的 Answer、Thinking 及 64 的 Question 却写成
$$\frac QT\sim \left(\frac UL\right)\left(\frac QL\right)=\frac{UQ}{L^2},$$
这是 $T^{-2}L^{-1}$，量纲错误；由此“约掉 $Q$ 得 $T\sim L/U$”也不是合法代数（会得到 $T\sim L^2/U$）。71–72 的 thinking 里还出现了“$L^2/U$? No — recheck”的自相矛盾修正过程（已重写）。

- item 63 Q 没有写出错误公式（只要求推导），无错；
- item 64 Q 明文写了错误平衡式，已改；
- 63–64 的 A/T 均重写为 $(UL/L)(Q/L)=UQ/L$ 的正确链条；最终 $T\sim L/U$ 本身正确；
- **上游 reference 63/64 也写错为 $(U/L)(Q/L)$**，一并修正并记录。

---

## 8. 第 77–78 组：zonal/meridional 压力梯度与速度分量 — ⚠️ 仅两题 Answer 错；Q 欠明确，T 正确

正确关系（Northern Hemisphere）：
$$u_g=-\frac{1}{\rho_0 f}\frac{\partial p}{\partial y},\qquad v_g=\frac{1}{\rho_0 f}\frac{\partial p}{\partial x}.$$
所以**经向速度 $v_g$ 由纬向压力梯度 $\partial p/\partial x$ 驱动**；纬向速度 $u_g$ 才由经向压力梯度 $\partial p/\partial y$ 驱动。

- item 77 Answer 写“under a uniform **meridional** pressure gradient the geostrophic meridional velocity $v\propto(1/f)\partial p/\partial x$”——把梯度方向叫成 meridional，却写 $\partial p/\partial x$，自相矛盾。应改为 uniform **zonal** pressure gradient。
- item 78 Answer 写“$u_g\propto(1/f)\partial p/\partial y$ decreases... northward flow decelerates”——把经向流写成了 $u_g$ 且用 $\partial p/\partial y$；应为 $v_g=(1/(\rho_0 f))\partial p/\partial x$。
- 两题的 Thinking 正确使用 $v\propto(1/f)\partial p/\partial x$；Question 只是没有写明“zonal”，属欠明确（trap 题 78 的 Q 不涉及该分量的显式公式）；**上游 reference 没有这个分量错误**。
- 根因之一是 `block-logic` c113 block 8 的 condition 写成“Uniform pressure gradient **along** the meridional flow”（应为 across / zonal）；已同时在 block-logic 中修正。
- 已修正 77/78 的 Q、A、T 与 reference；最终 $\beta$ 导致经向辐合、西移的结论不变。

---

## 9. 第 81–82 组：$\sum\psi J$ 与 $\sum qJ$ 等价 — ⚠️ 部分真（确有问题，但“等价”被误归位）

设 $J=w_{++}J^{++}+w_{+\times}J^{+\times}+w_{\times+}J^{\times+}$，$w_{++}=1-\alpha-\beta,\ w_{+\times}=\alpha,\ w_{\times+}=\beta$。逐点乘积抵消给出**两个不同条件**（已在随机周期网格上数值验证）：

| 权重 $(w_{++},w_{+\times},w_{\times+})$ | 例子 | $\sum\psi J$ 守恒？ | $\sum qJ$ 守恒？ |
|---|---|---|---|
| $(0,1,0)$ | $J^{+\times}$ | ❌ | ✅ |
| $(0,0,1)$ | $J^{\times+}$ | ✅ | ❌ |
| $(1,1,0)$ | $J^{++}+J^{+\times}$ | ✅ | ❌ |
| $(1,0,1)$ | $J^{++}+J^{\times+}$ | ❌ | ✅ |
| $(1,1,1)$ | 全三形式 | ✅ | ✅ |

即
$$\boxed{\sum\psi J\ \text{守恒}\iff w_{++}=w_{+\times}\iff 2\alpha+\beta=1,}$$
$$\boxed{\sum qJ\ \text{守恒}\iff w_{++}=w_{\times+}\iff \alpha+2\beta=1.}$$
全三形式 $(1,1,1)$ 同时满足两者（并含 $\alpha=\beta=1/3$ 的 Arakawa 组合），但两个条件**并不等价**。

对应的原分析错位：
- item 81 Answer 的“(equivalently the corresponding $qJ$ integral)”是真错（且上游 reference 就有）；但 item 81 Thinking **没有**写“等价”，它只做了 $\psi J$ 的抵消；
- item 82 Answer/Thinking 的错误不是“等价”，而是把“all three”说成 $\psi J$ 守恒的**必要条件**（“only when / requires”）；实际上 $J^{++}+J^{+\times}$ 已守恒 $\psi J$，$J^{\times+}$ 单独也守恒，全三同样守恒。$J^{++}$ 单独对 $\psi J$ 不守恒是 item 82 trap 的正确前提，没有问题；
- 81 Q 只问 $\psi J$ 的守恒组合，未说明是否也要求 $qJ$，故欠明确；82 Q 是 trap 题干，无此错；
- 上游 reference 81/82 同时含“equivalently”与“requires all three”，已修正。

已改正 81 A、81 T 第 6 步、82 A、82 T 第 6 步及两者的 reference；明确了 $\psi J$ 与 $qJ$ 各自的守恒族，同时保留“全三 Arakawa 组合对两者都守恒”的正确结论。

---

## 10. 第 83–84 组：Jacobian 系数约束代数 — ✅ 真（硬代数错；最终 $1/3$ 仍对）

由上面两个约束得完整正确推导：
$$\sum qJ\ \text{守恒}\iff w_{++}=w_{\times+}\iff 1-\alpha-\beta=\beta\iff \boxed{\alpha+2\beta=1},$$
$$\text{anti-symmetry}\iff w_{+\times}=w_{\times+}\iff \boxed{\alpha=\beta}$$
（$J^{++}$ 自动反对称；$J^{+\times}$、$J^{\times+}$ 单独不；其和对称）。联立：
$$\alpha=\beta,\quad \alpha+2\beta=1\ \Longrightarrow\ 3\beta=1\ \Longrightarrow\ \boxed{\alpha=\beta=\frac13},$$
且 $w_{++}=1/3$，即 Arakawa Jacobian。**这里不需要也不存在**原文声称的“额外 normalization $1-\alpha-\beta=1/3$”——那个 $1/3$ 是解方程的结果。

- item 83 Answer/Thinking 把 $w_{++}=w_{\times+}$ 错翻成 $\alpha=\beta$（并称 qJ 约束需要 $\alpha=\beta$），随后用“normalization”凑出 $1/3$；**上游 reference 83 同错**。已按正确约束重写。
- item 84 Answer/Thinking 又新增一个更硬错误：声称 $J^{++}$ **单独**也守恒 $\sum qJ$（数值：$J^{++}$ 的 $\sum qJ\ne0$，只有 $J^{+\times}$ 与 $J^{++}+J^{\times+}$ 属于 qJ 守恒族）；并且说“$\alpha=\beta$ + [错误 qJ 列表] 选 $1/3$”。reference 84 没有 $J^{++}$ 错列，但“together with qJ constraint”未写出 $\alpha+2\beta=1$；已 clarify。
- 两题最终 $\alpha=\beta=1/3$ 结论正确；但如原分析所说，只看终值会漏掉这些中间错。

---

## 11. 哪些是“假问题”或被夸大

| 原分析说法 | 裁决 |
|---|---|
| “1–2 是必须修正的硬错误，Question/Answer/Thinking 都错” | 夸大：核心结论 $u=0$（$h>0$）正确；只是 front 单点不能由 $hu=0$ 直接推出；item 2 Q 是正确设计的 trap 题干，不是错误 |
| “41–42 的梯度比 $r$ 代数错误” | 只 41；**42 干净** |
| “53–54 称忽略时间导数又保留” | 只 53 Answer 的“negligible”措辞自相矛盾；53 Thinking、54 均无此问题；非数学错 |
| “77–78 的 Question/Answer/Thinking 都混淆分量” | 只 77/78 Answer 混淆；Q 是欠明确（已补 zonal 说明）；53–54 的 T 正确；上游 reference 无此错 |
| “81–82 把 $\sum\psi J$ 与 $\sum qJ$ 说成等价” | 只 81 Answer 明说等价；81 Thinking 未说；82 的问题是把 all-three 说成 $\psi J$ 的必要条件，不是等价；不过 81/82 的守恒族确实需要区分 |
| “11–14 的正定论证错” | 真，但属于证明缺口：最终“constrained minimum”结论本身正确（二阶变分严格正），不能因此说结论错 |

**没有任何一组是纯属捏造**；但如果按“硬错误且结论错”标准，1–2、53–54、77–78（Question/Thinking 部分）都不成立/被夸大。

---

## 12. 上游缺陷（已同步标注；部分同时修正 reference）

1. **源文 (15.20)–(15.21)** 与 (15.17)–(15.19) 不一致：能量式带 $\rho_0$，差值式漏 $\rho_0$。上游 reference 9/10 与生成 A/T 都照抄；已修 reference 与生成。
2. **源文 c105 约束变分段**：“positive definite in absence of constraint ⇒ minimum”推理不成立；结论可由二阶变分证明。已修生成 A/T 与 item 11 reference。
3. **源文 c114**：block 3 先写 $(J^{++}+J^{+\times})$ 守恒 **$\psi J$**，随后又说“discrete integral of **$qJ$** conserved if ...”; 两积分在此并不等价（见上表）。上游 reference 81/82 也把二者混同，并说 $\psi J$ 需要 all three。已修生成与 reference；建议校对源文。
4. **上游 reference 63/64** 使用 $(U/L)(Q/L)$，量纲错误；source block 的 $(UL/L)(Q/L)=UQ/L$ 才正确。已修 reference、64 Q 与生成 A/T。
5. **上游 reference 83**：“integral constraint requires $\alpha=\beta$”错误（应为 $\alpha+2\beta=1$）。已修 reference 83 与生成。
6. **block-logic c113 block 8** condition 写“along the meridional flow”，应 across/zonal；已修 block-logic。
7. 既有 `c112::qb3::base2::trap` “无 false premise 的假 trap”缺陷仍保留在 selection/aggregate 标注（`trapDefect: statement_is_correct`）。

---

## 13. 本次已落盘的修正

- **20 个生成项**（含 A/T/Q）与对应 **referenceAnswer** 已更新：1–3、9–14、41、53–54（54 仅措辞）、63–64、77–78、81–84；每项在 aggregate JSONL、canonical `section-questions.jsonl`、`answers.jsonl`、`thinking.jsonl`、section-question cache、qa-artifact cache、aggregate MD 中同步，带 `mathAudit` 元数据；**item 42 未改**。
- 修正问题题干：item 1（everywhere→wherever $h>0$）、10（补 $\rho_0$）、64（正确平衡式）、77/78（明确 zonal pressure gradient）。
- 修正 reference：1/2、9/10、11、63/64、77/78、81/82/83/84；上游 reference 中原有错误的说明见上。
- 同步刷新 7 个受影响 chunk 的 preview 与 aggregate md/jsonl；`node scripts/render-ch15-16-both-wrong-report.js` 可重建 MD。
- 验证：周期网格数值试验（多组随机场）验证 Jacobian 守恒条件/权重族；上述各式的量纲/符号复核；`npm test`、`npm run test:browser` 结果见 verification §75。

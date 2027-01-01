# 第四章 4.1 块 02 全链路报告：从切分块、逻辑链、Lean 到问题与质量检验

**附：为什么 4.1 的块 04 / 04 是一个“全是公式、没有文字”的切分块，以及如何从它获取信息**

> 报告日期：2027-01-01（CET）  
> 对象：`Introduction to Geophysical Fluid Dynamics`，run `section-chunks-review-v1`，section **4.1 Reynolds-averaged equations**，chunk `c30`。  
> 模板／数据：`docs/ch4-block02-pipeline-data.json`（本报告引用的原始 block 生成物、问题、gate 记录与提示词 hash）。  
> 模型：`deepseek-v4.1-flash`；Lean 快照：`data/lean/gfd-textbook-lean-snapshot.json`，sha256 `296de181da3f…`（textbook-lean commit `1aa06e1`）。  
> **2027-01-01 review 后修订**：评审指出 Base1/Base2 公开条件、block-logic 不可压缩、`supported_by_lean` 证据等级、required-hypothesis 对账等缺陷；已执行修复，见 [ch4-block02-contract-repair-20270101.md](ch4-block02-contract-repair-20270101.md)。本报告 §II.4.4/§II.5 的旧 gate 记录（0 material missing、10/10 pass）是**修复前旧口径**，不再作为最终证明；当前修复后的状态与剩余限制见该修复报告。
>
> **2027-01-01 追加优化**：已按用户“允许相邻块共享少量文字”的思路实现 **boundary context overlap**；4.1 块04 preview 现在是 p16–18 / 1786 字符（开头为“Similar averages…yield”，同一句仍保留在块03），见 §I.3.4。本次优化不重跑 LLM；现有 4.1 题目/逻辑仍是优化前 1681 文本的生成结果；4.1 block02 文本未变（2149），第二部分仍完全适用。
>
> 说明：这是对已经发生的生成（2026-12-31 晚）与本次可复核数据的说明。LLM 的逐次 **raw completion** 没有持久化日志；持久化的是输入数据（block、section chain、Lean 快照）、prompt 模板（hash 与 cache 一致）、cache 中的结构化输出和后置 gate 结果。本报告中的 prompt 为 cache 对应版本的模板原文（全文见附录 D）；实际渲染时的 `{{payload}}` 由文中列出的数据构成。

---

## 0. 结论速览

### 问题 1：为什么 4.1 的块 04 / 04 全是公式？

1. **不是 PDF 抽取失败、不是 LLM 切分、也不是源文没有文字。** 源文在块 04 之前的一句“**Similar averages of the y- and z-momentum equations (3.22)–(3.24) over the turbulent fluctuations yield**”被留在了**块 03 的最后一段**（paragraph 16，103 字符）；块 04 只包含它引出的两个独立公式段（paragraph 17 = 式 (4.5)，paragraph 18 = 式 (4.6)）。  
2. 块 04 的 `heading` 是空串；“所属小节 4.1 Reynolds-averaged equations”来自 `sectionTitle`（整个 section 的标题），不是块 04 的标题。  
3. 切分是**确定性、无 LLM** 的 `smart-medium-window`：`interval=1800`、`maxChars=3600`、`minBlockChars=900`。块 03 在 paragraph 16 后已有 `1621` 字符；下一个 semantic atom（paragraph 17，833 字符）会到 `2456` 字符。按 `buildWindows` 的“balanced-semantic-boundary-before-target”规则（`1621 < 1800`，停下距离 179 ≤ 越过距离 654），窗口在 paragraph 17 前停下。  
4. 之后的边界修复 `repairWindowBoundaries` 只处理“**当前块开头**的回指段/回指句向上一块移动”，**不处理“上一块结尾的引语向下一块移动”**。块 04 开头是 `$$` 公式，不是回指句；块 03/04 都 ≥ `minBlockChars`（1621/1681 > 900），`mergeShortBlocks` 不触发；虽然两块合起来 3304 ≤ 3600，但 short-block merge 只对 `<900` 生效。因此留下一个**纯公式块**。  
5. **根因**：窗口按 paragraph/atom 打包，但“前置引导句 + display 公式”没有被当作不可拆的 discourse unit；缺少 **forward lead-in repair**。  
6. **信息并未消失**：可从 (a) 公式本身（4.5/4.6 的项与符号）；(b) 块 03 末段/块 03 全文；(c) section chain 第 5、6 步；(d) Lean 的 4.5/4.6 记录与假设；(e) 已生成的 block 04 逻辑链（4 步 small chain）与 10 道题（2 base + 8 derived）中获取。本轮块 04 的 **10/10 题通过 Lean gate**，说明纯公式块在“公式 + 前后文 + section chain + Lean”共同使用时可生成可用题目；但**仅把块 04 单独交给读者**会丢掉“为什么/承接什么”，需要补回前一句上下文。

### 问题 2：块 02 的完整链路是什么？

块 02（`c30::block:2`，paragraphs 6–12，2149 字符）的完整链路是：

```
chunk c30 (18 paragraphs)
  └─ inner-segments (no LLM): block 2 = p6–12, 2149 chars
section-logic.jsonl (既有 6-step section chain)
  └─ Phase 0 section-chain-source-audit（对全文）→ ok, 6 steps，不重写
Lean snapshot (4.2 / 4.3 / 4.4; 16 required / 16 source-unclear)
  └─ Phase 1 block-logic（block.text + section chain + lean_reference）
       → small_chain（3 steps）+ stepIndices [1,2,3] + 5 conditions + leanRequirements
  └─ Phase 2 block-qa-set（+ assigned section steps + small_chain + lean_reference）
       → 2 base QA + 2 trap + 2 TF + 2 SC + 2 MC = 10 items
  └─ 确定性 validator（evidence、coverage、trap、key、schema…）→ accepted
  └─ Lean gate（lean-math-audit + deterministic）→ 10/10 pass
  └─ 4.8 独立质量审计有做；对 block 02 的 audit-question-quality 本次因 workspace 周额度 429 未完成（所有 10 项 audit_error）
```

- **块 02 的 2 个 base QA**：`base1` 覆盖 block small-chain step 0（乘积平均恒等式）；`base2` 覆盖 steps 1–2（平均 x 动量 (4.3) → 展开 (4.4)）。coverage 为 `{0} ∪ {1,2} = {0,1,2}`，无重复。
- **Lean 的 16 条 required hypotheses**（全部也是 source-unclear）中，与本块直接相关的物理/数学条件进入了 block small chain 的 5 条 conditions，并在 public stem 中体现在：线性、平均场幂等、零均值扰动（base1）；不可压缩、平均与导数可交换、常数 `f,f*,ρ0,ν`、零均值扰动（base2）。`ρ0≠0` 与“充分可微”主要在 `assumptions` 中（gate 标为 minor，不是 material）——这是本报告要指出的两个小裂缝。
- **Gate**：10/10 pass；40 条 `required_hypothesis_checks` 中 36 stated、4 minor missing、**0 material missing**；无 `defects`。  
- **重要的限定**：Lean 4.3 的 `semanticReview.status` 是 **blocked**（其 Lean 证明假设 `h44`/式 (4.4) 作为前提，并没有证明从 (3.21) 到 (4.3) 的 Reynolds 平均推导）；4.4 是 `changes_requested`；4.2 只过了 rule-audit（`semanticStatus=changes_requested`）。因此本链路用 Lean 做的是**公式表达、适用假设与范围/分母条件的校准**，不能理解成“Lean 已证明题面声称的每一步推导”。Gate 这次仍把 base2 判为 pass；这是一个需要认识的证据边界（详见 §II.6）。

---

# 第一部分：4.1 的块 04 / 04 纯公式块分析

## I.1 数据事实

`previews/inner-segments/section-chunks-review-v1/Introduction_to_Geophysical_Fluid_Dynamics_c30.json`：

| 属性 | 块 03 | 块 04 |
|---|---:|---:|
| block index | 3 / 4 | **4 / 4** |
| paragraphs | 13–16（4 段） | **17–18（2 段）** |
| heading | `""` | `""` |
| chars | 1621 | **1681** |
| `reason` | `semantic-window` | `semantic-window` |
| 内容 | 叙述“mean field 与原方程同形 + 3 个新项”、与黏性项合并、Reynolds stresses、非牛顿解释；**最后一句是 y/z 方程的引导句** | **仅两个 display 公式：式 (4.5) 与式 (4.6)** |

**块 03 的最后一段（paragraph 16，103 字符）**：

````text
Similar averages of the y- and z-momentum equations (3.22)–(3.24) over the turbulent fluctuations yield
````

**块 04 的全文（paragraphs 17–18，1681 字符）**：

````latex
$$
\begin{array}{l} \frac {\partial \left<   v \right > }{\partial t} + \frac {\partial (\left<   u \right> \left<   v \right > )}{\partial x} + \frac {\partial (\left<   v \right> \left<   v \right > )}{\partial y} + \frac {\partial (\left<   v \right> \left<   w \right > )}{\partial z} + f \left<   u \right> - \frac {1}{\rho_ {0}} \frac {\partial \left<   p \right > }{\partial y} = \\ \frac {\partial}{\partial x} \left(\nu \frac {\partial \langle v \rangle}{\partial x} - \langle u ^ {\prime} v ^ {\prime} \rangle\right) + \frac {\partial}{\partial y} \left(\nu \frac {\partial \langle v \rangle}{\partial y} - \langle v ^ {\prime} v ^ {\prime} \rangle\right) + \frac {\partial}{\partial z} \left(\nu \frac {\partial \langle v \rangle}{\partial z} - \langle v ^ {\prime} w ^ {\prime} \rangle\right) \tag {4.5} \\ \end{array}
$$

$$
\begin{array}{l} \frac {\partial \langle w \rangle}{\partial t} + \frac {\partial (\langle u \rangle \langle w \rangle)}{\partial x} + \frac {\partial (\langle v \rangle \langle w \rangle)}{\partial y} + \frac {\partial (\langle w \rangle \langle w \rangle)}{\partial z} - f _ {*} \langle u \rangle - \frac {1}{\rho_ {0}} \frac {\partial \langle p \rangle}{\partial z} = - g \langle \rho \rangle \\ \frac {\partial}{\partial x} \left(\nu \frac {\partial \langle w \rangle}{\partial x} - \langle u ^ {\prime} w ^ {\prime} \rangle\right) + \frac {\partial}{\partial y} \left(\nu \frac {\partial \langle w \rangle}{\partial y} - \langle v ^ {\prime} w ^ {\prime} \rangle\right) + \frac {\partial}{\partial z} \left(\nu \frac {\partial \langle w \rangle}{\partial z} - \langle w ^ {\prime} w ^ {\prime} \rangle\right). \tag {4.6} \\ \end{array}
$$
````

核对（**优化前**的切分）：这段文本只有 `$$…$$` 两个公式和 `\tag {4.5}`/`\tag {4.6}`；去掉数学块后没有自然语言句子。块 04 的 `heading` 为空；界面上的“所属小节 4.1 Reynolds-averaged equations”是 `sectionTitle` 字段，不是块内标题。**2027-01-01 优化后**：块 04 的 `text` 现在以 paragraph 16 的引导句开头（p16–18，1786 字符；`coreText` 仍为本文 1681 字符）；下面全文与生成结果保留为优化前基线，见 §I.3.4。

`c30` 的源 chunk 元数据：`charLen=6942`、18 paragraphs、`sourceRange={startOffset:204003,endOffset:210945}`；块 04 对应源偏移 `209264..210945`，块 03 最后一句在 `209159..209262`。

## I.2 为什么算法会这样切

### I.2.1 切分入口与参数

- `scripts/plan-inner-segments.js --section=4.1` 调用 `buildInnerSegments`（`src/workflow/services/inner-segmenter.js`）。
- c30 没有内嵌的 `N.M.K` 子小节标题（`stats.internalHeadings=0`），因此走 **`smart-medium-window`**（不是 subsubsection-aware），参数：
  - `interval=1800`（目标窗口）
  - `maxChars=3600`（硬上限）
  - `minBlockChars=900`
  - `overlap=0`
  - **完全确定性，不调用 LLM**
- `buildInnerSegments` 将 chunk 的 paragraphs 交给 `buildWindows`（`src/workflow/stages/knowledge.js:144`）；`buildWindows` 先 `segmentSemanticAtoms`，保持整段/display formula/inline math 不切开，再把 complete semantic atoms 按目标与硬上限打包。

### I.2.2 具体计算（为什么停在第 16 段与第 17 段之间）

c30 相关段落的长度：

| paragraph | 内容 | 长度（字符） |
|---:|---|---:|
| 13 | “We note that this last equation…” | 310 |
| 14 | display：黏性项与雷诺应力项的三个散度并排 | 418 |
| 15 | “indicates that the averages… Reynolds stresses… non-Newtonian fluid” | 784 |
| 16 | “Similar averages of the y- and z-momentum equations (3.22)–(3.24)… yield” | 103 |
| 17 | display：式 (4.5)（y 动量） | 833 |
| 18 | display：式 (4.6)（z 动量） | 846 |

块 03 打包 paragraphs 13–16：

`310 + 2 + 418 + 2 + 784 + 2 + 103 = 1621`

此时 `chars=1621 < effectiveTarget=1800`。下一个 atom 是 paragraph 17（833 字符）：

- 不加入时距目标：`1800 − 1621 = 179`
- 加入后越过目标：`(1621 + 2 + 833) − 1800 = 656`（即 2456 − 1800；`buildWindows` 按不含 variable 2 的 atom 长度算为 654，结论相同）
- 条件要求 `chars ≥ 900`（满足）且 `stopDistance ≤ overshootDistance`（179 ≤ 654）→ **`balanced-semantic-boundary-before-target`，在 paragraph 17 前停止**。
- 下一窗口（块 04）从 p17 开始，接着装入 p18（846）：`833 + 2 + 846 = 1681`，到达 chunk 末尾，`chunk-end`。

所以块 03 正好结束在 section 的**前置引导句**上，块 04 从公式本身开始。

### I.2.3 为什么后续的边界修复没有救回来

`repairWindowBoundaries()`（`inner-segmenter.js`）的设计是“**向后修正**”：

1. 检查**当前块开头**的 paragraph 是否是回指/承接（`looksLikeLookback`：`This set of equations…`、`Equation (…)`、`from the preceding…` 等），是则移给上一块；
2. 检查当前块开头的短标签、以及末尾块的单段 continuation 是否并回上一块；
3. `mergeShortBlocks` 只在**某块 < minBlockChars (900)** 时把小块并入邻块。

对块 04：

- 开头是 `$$`，不是自然语言回指段；`looksLikeLookback` 不成立；
- 前一块块 03 末尾的 p16 是 **forward lead-in**（“以下将得到…”），修复函数**没有“把上一块末尾的引导句移到当前块”的规则**；
- 块 04 的 1681 ≥ 900，`mergeShortBlocks` 不合并；
- 虽然 `1621 + 2 + 1681 = 3304 ≤ maxChars 3600`，合并规则只看 `<900`，不会因为“纯公式块 + 前有引导句”而合并；
- `heading` 为空，section 标题仅作 metadata 展示。

**结论**：这是**窗口边界规则的一个缺口**：按 semantic atom 打包时，lead-in 与 display formula 被分到两个窗口；边界修复只有 look-back，没有 forward lead-in。不是源文抽取丢失，也不是 LLM 判断；源文的引导句完整保存在块 03。它也不是这一篇文档独有的问题：任何“长叙述块尾部的短引导句 + 连续 display 公式超过窗口 target”的位置都可能出现。

## I.3 从块 04 如何获取信息

### I.3.1 信息实际分布在哪里

| 要获取的信息 | 位置 | 具体内容 |
|---|---|---|
| 公式本身 | block 04 的 `text` / `paragraphs 17–18` | (4.5) y 动量：含 `+f⟨u⟩`、压力梯度、右端三个 `∂(ν∂⟨v⟩/∂x_j − ⟨u'_j v'⟩)` 型通量；(4.6) z 动量：含 `−f*⟨u⟩`、`−g⟨ρ⟩`、三个 `∂(ν∂⟨w⟩/∂x_j − ⟨w'u'_j⟩)` 通量 |
| 为什么会有这两个公式 | **块 03 最后一句**（p16） | “Similar averages of the y- and z-momentum equations (3.22)–(3.24) over the turbulent fluctuations yield” |
| 在该节论证中的位置 | `section-logic.jsonl` 的 section chain **step 5（0-based）**，以及 block 04 的 `stepIndices: [5]` | “第六步：对 y、z 动量方程作同样的平均，得到含相应雷诺应力项的平均方程（式 4.5、4.6），从而把平均流控制方程系统化。” |
| Lean 的公式校准与假设 | snapshot 的 **4.5 / 4.6**（以及本案的 4.2/4.1） | 4.5 与 4.6 均 kernel-verified；但 semantic review 分别为 **blocked** 与 **changes_requested**（4.5 的 Lean 结论只展开到 `sx+sy+sz`，未完整编码源 RHS 三项通量结构；4.6 有 scalarization caveats）。block 04 的 `leanRequirements`: `equations=[4.5,4.6,005]`, `required=25`, `source-unclear=23` |
| 生成物如何理解这块 | `block-logic.jsonl` 的 `c30::block:4` | 4 步 small chain、`stepIndices [5]`、条件（Boussinesq、ρ0≠0、常数 ν、可微性、雷诺分解、平均线性/可交换等） |
| 题目及其 gate 结果 | `section-questions.jsonl` 的 `c30::qb4::*`（10 项）；`lean-gate/ch4-lean-gate-v1/` | 2 base（4.5 / 4.6 各一）+ 8 derived；Lean gate **10/10 pass**；0 material missing |

### I.3.2 已生成结果证明该块“可获得信息”

即使 block 04 没有一句自然语言，block-logic 生成出：

- `small_chain.chainTitle`: 雷诺平均 $y$、$z$ 动量方程与雷诺应力通量形式
- `stepIndices`: [5]；`role`: This block completes the Reynolds-averaged momentum system by writing out the averaged $y$- and $z$-momentum equations, showing that each component acquires the same viscous-plus-Reynolds-stress flux structure already found for the $x$-component.

0. 对 $y$ 动量方程取平均，把对流项写成平均速度乘积的散度 $\partial(\langle u\rangle\langle v\rangle)/\partial x+\partial(\langle v\rangle\langle v\rangle)/\partial y+\partial(\langle v\rangle\langle w\rangle)/\partial z$，并保留科氏项 $+f\langle u\rangle$ 与压力梯度项 $-\frac{1}{\rho_0}\partial\langle p\rangle/\partial y$。
1. 把 $y$ 方向的黏性扩散与雷诺应力合并为三个通量散度 $\partial/\partial x(\nu\partial\langle v\rangle/\partial x-\langle u'v'\rangle)+\partial/\partial y(\nu\partial\langle v\rangle/\partial y-\langle v'v'\rangle)+\partial/\partial z(\nu\partial\langle v\rangle/\partial z-\langle v'w'\rangle)$，得到式 (4.5)。
2. 对 $z$ 动量方程作同样平均，左端出现 $-f_*\langle u\rangle$、$-\frac{1}{\rho_0}\partial\langle p\rangle/\partial z$ 与浮力项 $-g\langle\rho\rangle$，右端为 $\partial/\partial x(\nu\partial\langle w\rangle/\partial x-\langle u'w'\rangle)+\partial/\partial y(\nu\partial\langle w\rangle/\partial y-\langle v'w'\rangle)+\partial/\partial z(\nu\partial\langle w\rangle/\partial z-\langle w'w'\rangle)$，得到式 (4.6)。
3. 由此三个方向的平均动量方程具有统一结构：平均流方程与原方程同形，但每个方向的扩散项都被 $\nu\partial\langle u_i\rangle/\partial x_j-\langle u_i'u_j'\rangle$ 形式的通量取代，雷诺应力作为附加湍流摩擦进入平均流平衡。

**result**: 平均 $y$、$z$ 动量方程分别为式 (4.5) 与 (4.6)：左端为平均速度乘积的对流散度加科氏项、压力梯度项（$z$ 方向另有浮力项 $-g\langle\rho\rangle$），右端为 $\nu\partial\langle u_i\rangle/\partial x_j-\langle u_i'u_j'\rangle$ 的三个方向散度之和；与 $x$ 方向一起构成完整的雷诺平均动量方程组。

**conditions（6 条）**:

- 变量按雷诺分解 $u=\langle u\rangle+u'$ 等分解，且 $\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$，从而 $\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$ 可用于 $\langle uv\rangle$、$\langle vv\rangle$、$\langle wv\rangle$、$\langle uw\rangle$、$\langle vw\rangle$、$\langle ww\rangle$ 等乘积。
- 平均运算与时间、空间导数可交换：$\langle\partial q/\partial x_i\rangle=\partial\langle q\rangle/\partial x_i$，且平均场在平均下不变，交叉项 $\langle\langle a\rangle b'\rangle$ 因 $\langle b'\rangle=0$ 而消失。
- 线性项（科氏项 $f\langle u\rangle$、$-f_*\langle u\rangle$、压力梯度、浮力）平均后只需把各场替换为平均值。
- 运动黏性系数 $\nu$ 为空间常数（或按通量写法移入导数内），使 $\nu\nabla^2\langle v\rangle$、$\nu\nabla^2\langle w\rangle$ 可写成 $\partial/\partial x_j(\nu\partial\langle u_i\rangle/\partial x_j)$ 并与雷诺应力散度合并。
- 参考密度 $\rho_0\neq 0$，使压力梯度项中的因子 $1/\rho_0$ 有定义；方程基于 Boussinesq 型近似（出现 $\rho_0$、$f$、$f_*$、$-g\langle\rho\rangle$）。
- 所涉及的平均场与脉动场足够光滑，使式中的时间与空间偏导数存在。


对应的题目（10 项）在 Lean gate 中全部 pass（见 `docs/ch4-block02-pipeline-data.json` 的 `gateBlock4`）；例如：

- `c30::qb4::base1`：要求写出平均 y 动量式 (4.5)，并识别三个 Reynolds-stress 项；公开 stem 带出 `ρ0≠0`、常数 `ν`、`⟨u'⟩=⟨v'⟩=⟨w'⟩=0`、`⟨ab⟩=⟨a⟩⟨b⟩+⟨a'b'⟩`。
- `c30::qb4::base2`：要求写出平均 z 动量式 (4.6)，包括 Coriolis、压力梯度、浮力、黏性、Reynolds-stress 项；公开 stem 同样带出所需条件。

这些公开条件并非从块 04 的“文字”中直接读出——块 04 没有文字；它们来自 (1) 块 03/前文的 Reynolds 分解上下文、 (2) section chain step 5 的“对 y、z 动量方程作同样的平均”，(3) Lean 4.5/4.6 的假设及 4.1–4.4 的公共前置条件， (4) block-04 生成逻辑与 QA 阶段再次获得的 `lean_reference`。

### I.3.3 实用获取步骤（按现有数据）

1. **先接回引导句**：从 `previews/inner-segments/...c30.json` 取 block 3 最后一个段落（`paragraphEnd`/`text` 的最后一个 `\n\n` 之后，p16），接到 block 4 前面阅读；或直接从 `chunks.jsonl` 的 paragraphs 16–18 取连续原文（偏移 209159–210945）。块的 `paragraphStart/End` 为 17–18，前一块 13–16，join 不会重叠。
2. **读 section chain 的 step 5**（`section-logic.jsonl`）与 block 的 `stepIndices`；它明确“y、z 动量方程作同样的平均，得到 4.5、4.6”。
3. **读 Lean 4.5/4.6**：不要只看 `leanVerified`；同时看 `semanticReview.status`、`limitations`、`assumptions`。4.5 的 blocked 与 4.6 的 changes_requested 提醒：Lean 只保证对其**编码的标量结论**的核验证，不等同于完整向量 PDE 或完整 RHS 的语义等价。
4. **读 block-logic 的 `smallChain` 与 `leanRequirements`**：`c30::block:4` 已把 (4.5)/(4.6) 的项、条件、前置关系写成可审查的 4 步链。
5. **以题目/ gate 复核**：`c30::qb4::base1/base2` 及 derived 的 `usedVerified`、`required_hypothesis_checks`、`cited_unknown` 都记录在 gate 文件；纯公式块如果单独送入 QA 且不带 section chain，模型就会缺少“为什么”的证据，因此 QA 仍使用块 03 的 section chain 和 Lean 参考。

### I.3.4 最终落地：边界上下文重叠（2027-01-01 优化）

报告初稿曾建议 A（把 p16 移到块 04）；按用户“允许少量文字同时存在于多个小节/块”的思路，实际实现为 **boundary context overlap**：**不移动** p16，保留在块 03 末尾，同时把它复制到块 04 开头（同一段文字同时属于两块）。

**实现（已提交）**

- `src/workflow/services/inner-segmenter.js` 新增 `attachBoundaryContextOverlap`（`buildInnerSegments` 默认启用；`DEFAULT_CONTEXT_OVERLAP_CHARS=240`；CLI `--context-overlap-chars=240`，传 `0` 关闭）。
- 触发条件（保守，避免噪音）：
  1. 当前块第一个 paragraph 以 display math 开头（`$$` / `\[` / `\begin{equation|align|...}`）；
  2. 两个块属于同一 sub-subsection（有内部 N.M.K heading 时不允许跨组；保持“块不跨小小节”的不变量）；
  3. 上一块最后 paragraph 是短 narrative（整段 ≤ maxChars，或长段的最后一句是 lead-in 且 ≤ maxChars；不含 heading/display math）；
  4. 加入后当前块不超过 `maxChars`（3600）。
- 动作：克隆该段到当前块开头；保存 `coreText` / `coreChars` / `coreParagraphStart` / `coreParagraphEnd`（不重叠的原始块文本）和 `overlap.leading = {fromBlock, fromBlockId, paragraphOrder, chars, maxChars, reason: "lead-in-context"}`；重算 `text/chars/paragraphStart/paragraphCount`。上一块完全不变（其 `coreText` 等于 `text`）。
- 预算：“少量”默认 **≤240 字符**，且只取**一段**（短段全文或长段末句）；不是把任意相邻正文都复制。

**对 c30 / 4.1 的效果（preview 已重跑；所有 Ch4 preview 均已重跑）**

| 指标 | 优化前 | 优化后 |
|---|---:|---:|
| block 04 paragraphs | 17–18 | **16–18**（3 段） |
| block 04 `chars` | 1681 | **1786**（`coreChars=1681` + 2 + 103） |
| block 04 `text` 开头 | `$$ …` | **“Similar averages of the y- and z-momentum equations (3.22)–(3.24) over the turbulent fluctuations yield”** 后接 (4.5)/(4.6) |
| block 03 | p13–16, 1621 | **不变**（仍含 p16） |
| block 02 / block 01 | 2149 / 1485 | **不变**（2 部分报告继续完全适用） |
| `stats` 4.1 | totalChars 6936, overlap 0 | totalChars 7041, overlapChars **103**, overlapBlocks **1** |

`previews/inner-segments/.../Introduction_to_Geophysical_Fluid_Dynamics_c30.json` 已更新：block4 `overlap.leading={fromBlock:3, paragraphOrder:16, chars:103,...}`，`p16–18 / 1786 字符`；HTML 顶部显示 `↳ 含上块 p16 末句 · +103 字符（重叠）`。4.3 block2 也自然触发（p10–18 → p9–18，1656 → 1764，重叠 106 字符），说明它是通用规则而非针对 c30 的硬编码。
生成器缓存现在对带 `overlap` 的块加 `__ctx<hash>` tag，下一次生成会用新的 1786 字符块文本并绕过旧 block4 cache；**本次不重跑 LLM**（额度限制），所以 `block-logic.jsonl` / `section-questions.jsonl` 中的 block4 生成结果仍是旧 1681 文本的版本（10/10 gate pass）。下一次生成会重新生成 block4；block1–3 文本未变，cache 可继续命中。

**与初稿 A/B/C 的关系**

- A（forward lead-in repair）**未采用**：移动会从块 03 拿走 p16；重叠版本保留了两块各自的完整性。
- B（formula-only merge）未采用：不把 3304 字符合并成大块。
- C（UI 提示）已部分落地：预览显示“含上块 p16 末句（重叠）”badge 和说明文字。

---

# 第二部分：切分块 02 / 04 的全链路（详细）

## II.1 样本与原始输入

- `sectionKey=4.1`；`chunkId=Introduction to Geophysical Fluid Dynamics::c30`；`blockIndex=2`；`blockId=…::c30::block:2`。
- inner block：paragraphs **6–12**（7 段），**2149** 字符；`heading=""`；section title 为 `4.1 Reynolds-averaged equations`；源 chunk 共 6942 字符、18 段。
- 块 02 的全文（**输入给 block-logic 与 block-qa 的 `block.text`，逐字**）：

````latex
Quadratic expressions such as the product **uv** of two velocity components have the following property:

$$
\begin{array}{l} \langle u v \rangle = \langle \langle u \rangle \langle v \rangle \rangle + \langle \langle u \rangle v ^ {\prime} \rangle^ {= 0} + \langle \langle v \rangle u ^ {\prime} \rangle^ {= 0} + \langle u ^ {\prime} v ^ {\prime} \rangle \\ = \langle u \rangle \langle v \rangle + \langle u ^ {\prime} v ^ {\prime} \rangle \tag {4.2} \\ \end{array}
$$

and similarly for $\langle uu\rangle ,\langle wu\rangle ,\langle u\rho \rangle$ etc. We recognize here that the average of a product is not equal to the product of the averages. This is a double-edged sword: On one hand, it generates mathematical complications but, on the other hand, it also creates interesting situations.

Our objective is to establish equations governing the mean quantities, $\langle u\rangle ,\langle v\rangle ,\langle w\rangle ,\langle p\rangle$ and $\langle\rho\rangle$. Starting with the average of the **x−**momentum equation (3.21), we have:

$$
\frac {\partial \langle u \rangle}{\partial t} + \frac {\partial \langle u u \rangle}{\partial x} + \frac {\partial \langle v u \rangle}{\partial y} + \frac {\partial \langle w u \rangle}{\partial z} + f _ {*} \langle w \rangle - f \langle v \rangle = - \frac {1}{\rho_ {0}} \frac {\partial \langle p \rangle}{\partial x} + \nu \nabla^ {2} \langle u \rangle \tag {4.3}
$$

which becomes

$$
\begin{array}{l} \frac {\partial \langle u \rangle}{\partial t} + \frac {\partial (\langle u \rangle \langle u \rangle)}{\partial x} + \frac {\partial (\langle u \rangle \langle v \rangle)}{\partial y} + \frac {\partial (\langle u \rangle \langle w \rangle)}{\partial z} + f _ {*} \langle w \rangle - f \langle v \rangle = \\ - \frac {1}{\rho_ {0}} \frac {\partial \langle p \rangle}{\partial x} + \nu \nabla^ {2} \langle u \rangle - \frac {\partial \left\langle u ^ {\prime} u ^ {\prime} \right\rangle}{\partial x} - \frac {\partial \left\langle u ^ {\prime} v ^ {\prime} \right\rangle}{\partial y} - \frac {\partial \left\langle u ^ {\prime} w ^ {\prime} \right\rangle}{\partial z}. \tag {4.4} \\ \end{array}
$$
````

这段文本包含：(i) 乘积平均恒等式 (4.2) 与“平均的乘积 ≠ 乘积的平均”；(ii) 对 x 动量方程 (3.21) 取平均得到 (4.3)；(iii) 展开为含三个脉动相关项的平均方程 (4.4)。本块 `heading` 为空（section 内无子标题），它由正文起句与公式界定。

### II.1.1 4.1 的 section chain（块 02 的上级全局链）

`section-logic.jsonl` 中 4.1 的既有 section chain 如下（生成阶段使用、未在本轮重写；prompt 见附录 D.5）：

**chain_title**: 雷诺平均与雷诺应力闭合问题

**problem**: 地球物理流通常处于湍流状态，而人们只关心统计平均流；如何从原始动量方程出发，推导出平均量的控制方程，并识别湍流脉动对平均流的贡献？

**reasoning_steps**（0-based index）:

- **step 0**：第一步：按雷诺分解把每个变量写成平均量与脉动量之和，$u=\langle u\rangle+u'$，并定义 $\langle u'\rangle=0$；平均取为对快速湍流脉动的时间平均，时间间隔需足够长以获得统计显著的平均，又足够短以保留所研究流动的慢演变。
- **step 1**：第二步：考察乘积的平均，得到 $\langle uv\rangle=\langle u\rangle\langle v\rangle+\langle u'v'\rangle$，即平均的乘积不等于乘积的平均；交叉项 $\langle\langle u\rangle v'\rangle$ 与 $\langle\langle v\rangle u'\rangle$ 因 $\langle u'\rangle=\langle v'\rangle=0$ 而消失，只留下脉动相关项。
- **step 2**：第三步：对 $x$ 动量方程取平均，得到 $\partial\langle u\rangle/\partial t+\partial\langle uu\rangle/\partial x+\partial\langle vu\rangle/\partial y+\partial\langle wu\rangle/\partial z+f_*\langle w\rangle-f\langle v\rangle=-\frac{1}{\rho_0}\partial\langle p\rangle/\partial x+\nu\nabla^2\langle u\rangle$。
- **step 3**：第四步：用第二步的乘积平均关系展开对流项，把脉动相关项移到右端，得到平均方程：其形式与原方程相同，但右端多出 $-\partial\langle u'u'\rangle/\partial x-\partial\langle u'v'\rangle/\partial y-\partial\langle u'w'\rangle/\partial z$ 三项，代表湍流脉动对平均流的作用。
- **step 4**：第五步：把这些项与黏性项合并为 $\partial/\partial x(\nu\partial\langle u\rangle/\partial x-\langle u'u'\rangle)$ 等形式，说明 $-\langle u'u'\rangle$、$-\langle u'v'\rangle$、$-\langle u'w'\rangle$ 起附加摩擦应力的作用，称为雷诺应力；因其形式不同于黏性应力，平均湍流表现为非牛顿流体。
- **step 5**：第六步：对 $y$、$z$ 动量方程作同样的平均，得到含相应雷诺应力项的平均方程（式 4.5、4.6），从而把平均流控制方程系统化。

**result**: 平均流满足与原始方程同形、但右端附加雷诺应力散度项的控制方程，例如 $x$ 方向为 $\partial\langle u\rangle/\partial t+\nabla\cdot(\langle u\rangle\langle\mathbf{u}\rangle)+f_*\langle w\rangle-f\langle v\rangle=-\frac{1}{\rho_0}\partial\langle p\rangle/\partial x+\nu\nabla^2\langle u\rangle-\partial\langle u'u'\rangle/\partial x-\partial\langle u'v'\rangle/\partial y-\partial\langle u'w'\rangle/\partial z$；雷诺应力 $-\langle u'_iu'_j\rangle$ 与黏性应力相加，构成湍流摩擦。

**conditions**:

- 变量可分解为平均量与脉动量，且 $\langle u'\rangle=0$ 按定义成立。
- 平均取为对快速湍流脉动的时间平均，存在一个既足够长（统计显著）又足够短（保留慢演变）的中间时间间隔。
- 平均运算与时间、空间导数可交换，从而可对动量方程逐项取平均。
- 方程基于 Boussinesq 型近似（出现 $\rho_0$、$f$、$f_*$、$-g\langle\rho\rangle$ 项）及常黏性系数 $\nu$。

**quick_check**: 若脉动为零（$u'=v'=w'=0$），则 $\langle uv\rangle=\langle u\rangle\langle v\rangle$，雷诺应力项全部消失，平均方程退化为原始动量方程；量纲上 $\langle u'w'\rangle$ 为速度平方，与 $\nu\partial\langle u\rangle/\partial z$ 同为 $\mathrm{m^2/s^2}$，故可相加。


> 4.1 的 section chain 是在之前的 section-level 流程（prompt `section-logic-chain`）中生成的；本轮 block 线只**读取 + 审计**它，不重新生成。`section-chain-source-audit` 的输出为 `verdict=ok`（6 steps；日志 `/tmp/ch4-rerun-full-summary.log:6`），所以没有触发 repair。源 chunk 没有 `known_source_errors`（`activeErrorsForChunk(...)=[]`）。

### II.1.2 块 02 在 section chain 里的位置

| section step index | 原文步骤（摘要） | 块 02 的小链步骤 |
|---:|---|---|
| 0 | 雷诺分解与时间平均约定 | （归 block 1） |
| **1** | 乘积平均得到 (4.2)，交叉项消失 | **small_chain step 0** |
| **2** | 对 x 动量方程取平均得到 (4.3) | **small_chain step 1** |
| **3** | 展开得到 (4.4)，右端出现三个脉动相关项 | **small_chain step 2** |
| 4 | 合并黏性项与雷诺应力，定义 Reynolds stress | （归 block 3） |
| 5 | 对 y、z 动量方程作同样的平均，得到 (4.5)/(4.6) | （block 3 与 block 4 均映射） |

最终 block 02 的 `stepIndices=[1,2,3]`，`stepIndicesFallback=[3]`。**重要过程细节**：模型生成时给出的是 `[1,2]`；所有块生成后，section step 3 在整个 chunk 中未被任何 block 认领，生成器的 lexical fallback 选 token 重叠最高的 block 2 补上 step 3，写入 `stepIndicesFallback:[3]`（日志：`coverage fallback: step 3 assigned to 4.1 block 2`）。这是**确定性的覆盖修复**，不是模型额外推理；重生成时可能不同。

## II.2 阶段一：构建块 02 的 Lean reference

### II.2.1 快照与匹配

- 快照：`data/lean/gfd-textbook-lean-snapshot.json`，sha256 `296de181…`，Ch4 76/76 kernel；block-2 的实际 `leanRequirements.snapshotHash=296de181da`。
- `src/workflow/services/lean-knowledge.js` 的 `generationReference(snapshot, sectionKey, {blockText})` 主要做：
  1. 取 `verifiedForSection(snapshot, "4.1")`（并在当前实现中解析 block 中显式引用的跨节公式）；
  2. 对每个 equation 计算是否出现在 block 文本：equation number 直接出现（+10），或规范化 LaTeX 前 48 字符的实质片段出现在 block 文本/小链中（+6）；避免用 `f`、`ρ` 这类到处出现的符号拉入整节；
  3. 本块内命中的进 `verified_equations`；本节其余进 `section_context_equations`（不允许导入、只做背景）；未 kernel-verified 的进 `unverified_equations_do_not_rely_on`；
  4. 对使用的 verified equations 取 `required_hypotheses`（`necessaryForTheorem` 的 assumptions + semantic-review `additionalAssumptions`），再取其中 `source_clarity != "explicit-in-source"` 的子集为 `source_unclear_hypotheses`；
  5. 同时给出 `raw_latex`、`lean_declaration`、`assumptions`（含 `formalizationSideCondition`）、`limitations`、`semantic_status`/`semantic_review`、`derivation`（title/summary/status/unresolved）。

**实际持久化的 block-2 `leanRequirements`**：`equations=["4.2","4.3","4.4"]`，`required_hypotheses=16`，`source_unclear_hypotheses=16`。  
也就是说，本节其它已核验节点（4.1、4.5、4.6、16 个 unnumbered 等）在 block-logic 阶段是 `section_context_equations` 或未在 block.text 直接命中，**不**作为 block 02 的 Lean 输入；例如 4.1 的雷诺分解虽然在语义上使用，但 block 02 文本没有直接出现 (4.1)，因此 4.1 节点未进入该块的 Lean 输入（只在语义/QA 上下文中出现）。最终在 QA 阶段生成 `small_chain` 后，生成器会用 `blockText + small_chain` 重新计算 Lean reference（QA 阶段），但本题的 4.2–4.4 核心集合不变。

> 实现备注：当前 `generationReference` 在 block 中显式引用 (3.21) 时会额外把已核验的 3.21 作为跨节公式纳入（`cross_section_equations`）。本报告采用的 block-02 row 是**当时缓存命中**的结果（16 条，无 3.21）；当前代码重建会得到 17 条（含 3.21:hrho）。`gate` 阶段使用当前代码的跨节解析；对 block-02 的实际证明 `usedVerified` 不含 3.21。这个差别不影响本报告对 16 条实际注入、及其进入题面的结论；重新生成 block 02 时应以新 `leanRequirements` 为准。

### II.2.2 16 条 required / source-unclear hypotheses（原文）

| # | equation | id | source | kind | source_clarity | lean_representation | statement |
|---:|---|---|---|---|---|---|---|
| 1 | 4.2 | `4.2:L` | assumption | mathematical | not-explicit-in-source | L | For deterministic factors a, b and fields f, g, the averaging operator satisfies \langle a f + b g \rangle = a\langle f \rangle + b\langle g \rangle. |
| 2 | 4.2 | `4.2:L` | assumption | definitional | not-explicit-in-source | L | \langle u ^ {\prime} \rangle = 0 and \langle v ^ {\prime} \rangle = 0. |
| 3 | 4.2 | `4.2:L` | assumption | mathematical | not-explicit-in-source | L | \langle \langle u \rangle \langle v \rangle \rangle = \langle u \rangle \langle v \rangle and \langle \langle u \rangle v ^ {\prime} \rangle = \langle u \rangle \langle v ^ {\prime} \rangle, with the analogous identity for \langle v \rangle u ^ {\prime}. |
| 4 | 4.2 | `4.2:semantic-review-0` | semantic-review | semantic-review-additional | semantic-review-additional | — | book_gfd_ce60786f-assumption-averaging_operator_linearity_4_2 |
| 5 | 4.3 | `4.3:h44` | assumption | definitional | not-explicit-in-source | h44 | \frac{du}{dt} = \frac{\partial u}{\partial t} + u\frac{\partial u}{\partial x} + v\frac{\partial u}{\partial y} + w\frac{\partial u}{\partial z} |
| 6 | 4.3 | `4.3:h44` | assumption | physical | not-explicit-in-source | h44 | \frac{\partial u}{\partial x} + \frac{\partial v}{\partial y} + \frac{\partial w}{\partial z} = 0 |
| 7 | 4.3 | `4.3:hU` | assumption | mathematical | not-explicit-in-source | hU | \langle a+b\rangle=\langle a\rangle+\langle b\rangle,\quad \left\langle \frac{\partial f}{\partial x_i}\right\rangle=\frac{\partial \langle f\rangle}{\partial x_i},\quad \langle \nabla^2 f\rangle=\nabla^2\langle f\rangle |
| 8 | 4.3 | `4.3:hV` | assumption | physical | not-explicit-in-source | hV | f,\ f_*,\ \rho_0,\ \nu\ \text{are independent of the averaging variable and may be pulled outside averages.} |
| 9 | 4.3 | `4.3:semantic-review-0` | semantic-review | semantic-review-additional | semantic-review-additional | — | `h44`: the already Reynolds-decomposed equation (4.4) is assumed as an equality involving mean-product flux terms and fluctuation-flux terms. |
| 10 | 4.3 | `4.3:semantic-review-1` | semantic-review | semantic-review-additional | semantic-review-additional | — | `hU`: `uux = uubarx + upupx`, asserting the scalar decomposition of the x-direction `u u` flux term. |
| 11 | 4.4 | `4.4:hU` | assumption | definitional | not-explicit-in-source | hU | v = ⟨v⟩ + v′ and w = ⟨w⟩ + w′, in addition to u = ⟨u⟩ + u′. |
| 12 | 4.4 | `4.4:hV` | assumption | definitional | not-explicit-in-source | hV | ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0. |
| 13 | 4.4 | `4.4:hW` | assumption | mathematical | not-explicit-in-source | hW | The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a. |
| 14 | 4.4 | `4.4:h3` | assumption | mathematical | not-explicit-in-source | h3 | The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist. |
| 15 | 4.4 | `4.4:semantic-review-0` | semantic-review | semantic-review-additional | semantic-review-additional | — | h3: an already scalarized version of the preceding momentum balance is assumed. |
| 16 | 4.4 | `4.4:semantic-review-1` | semantic-review | semantic-review-additional | semantic-review-additional | — | hU: uux is assumed to equal uubarx + upupx directly, instead of deriving this from Reynolds decomposition and averaging properties. |


**如何读这张表**：

- `source_unclear_hypotheses = 16 = required_hypotheses`：4.2–4.4 的 16 条必要假设在快照中全部标为 `not-explicit-in-source` 或 `semantic-review-additional`（没有 `explicit-in-source`）。这**不**等于每一条都是必须塞入题面的物理条件：其中既有数学/物理条件（线性、幂等、零均值、不可压缩、导数可交换、常数系数、可微性），也有语义复核用来解释 Lean 证明结构的 caveat（如 `4.3:semantic-review-0` 谈 `h44` 假设了已经雷诺平均后的方程；`4.4:semantic-review-0/1` 谈 scalarized equality）。Prompt 规则要求按“题面 claim 实际依赖的条件”筛选，而不是机械照抄全部 16 条。
- 可读性/数据瑕疵：`4.2:semantic-review-0` 的 `statement` 是内部字符串 `book_gfd_ce60786f-assumption-averaging_operator_linearity_4_2`，不是自然语言条件。Block logic/QA 没有把这个字符串写进题面；对应的内容实际由 `4.2:L` 线性条件承载。这个字段在生产化前应清洗成可读的条件或与已有 assumption 去重。
- 这些条件中实际被 block-logic 写进 `small_chain.conditions` 的有：零均值扰动、线性、幂等、导数交换、常数系数、可微性（以及“确定性因子”措辞），对应表里的 L、hU、hV、h3 等。**不可压缩性 h44** 没有被写进 block 02 的 conditions（见 §II.3.3 的缺口）；QA 阶段又看到了 Lean reference，并在 base2 的 public stem 补上了“incompressible”。

### II.2.3 Lean 记录的“证据等级”：必须一并读 semantic review

| 公式 | Lean declaration | kernel verified | `semanticStatus` | `semanticReview.status` | 关键 caveat |
|---|---|---|---|---:|---|
| **4.2** | `reynolds_average_product_identity_4_2` | 是 | changes_requested | **passed**（rule-audit 机械预审） | `limitations`: 显示的偏导被当作实标量参数；`semanticReview.findings` 说明该 review 是 rule audit，不是完整语义等价证明 |
| **4.3** | `reynolds_averaged_x_momentum_4_3` | 是 | changes_requested | **blocked** | Lean 证明假设了 `h44`（即已经雷诺平均后的式 4.4）与 `hU/hV/hW`；**没有从 (3.21) 推出 (4.3)**；`rho0` 无约束（实除法在 0 处总化）；推导摘要：先展开物质导数、用不可压缩改写成通量散度，在线性且与导数可交换的平均下得 (4.3) |
| **4.4** | `reynolds_averaged_x_momentum_expanded_4_4` | 是 | changes_requested | **changes_requested** | 等式在标量槽位上匹配；没有编码微分算子/场/坐标/平均算子；hU/hV/hW 直接假设了各项分解；`rho0` 可为零无约束；来源证据从“which becomes”开始，(4.1)–(4.3) 由相邻内容间接引用 |

**含义（本报告的核心限定）**：

- `leanVerified=true` 表示**给定这些 assumption，Lean 已核验该标量命题**；它**不**自动表示 semantic review 已通过，更不等于“教科书原本的物理推导被 Lean 完整证明”。
- 对 4.3，source 的推导（3.21 → 4.3）在物理/数学上是本块的主题，题面 `base2` 也要求“Starting from x-momentum equation… derive (4.3)”；但 Lean 4.3 的 blocked 说明 Lean 证明是**条件性的**（假设了 4.4 作为前提）。所以本题的 `pass` 应理解为：**题面公式/条件/结论与 Lean 的标量记录一致，且 gate 认为推导由来源/derivation summary 支持**，而不是“Lean 已证明从 3.21 到 4.3 的步骤”。如果未来要求更严格的 Lean-gate，应该对 “blocked” 的 formula 增加规则：若题面声称 Lean 不支持的 derivation，需要独立 source-grounding 或降级为 `pass_with_gaps` / 重形式化。
- 4.2 的 `semanticReview.status=passed` 只是 rule audit；`semanticStatus` 仍为 `changes_requested`。对题面来说其公式与条件一致，但同样的 caveat 应保留。

## II.3 阶段二：生成 block 02 的逻辑链（block-logic）

### II.3.1 调用的 prompt 与 payload

- prompt：`config/prompts/block-logic.md`（sha256 前缀 `c2872e2160c2`，cache `promptRevision` 一致）；模型 `deepseek-v4.1-flash`；`temperature=0.2`；`maxTokens=12288`；`reasoningId="effort:none"`；`timeout=600s`；最多 3 次尝试（`logCall` 内置 retry）。
- 实际传给模型的概念 payload：

| 字段 | 值（block 02） |
|---|---|
| `section` | `{chunk_id: ...::c30, section_key: "4.1", title: "...4.1 Reynolds-averaged equations"}` |
| `section_chain` | 上表 6-step chain（完整见附录 B） |
| `block` | `{block_index: 2, heading: "", text: <上面 2149 字符>}` |
| `lean_reference` | `verified_equations` 4.2/4.3/4.4 + 16 req/unclear；`section_context_equations` 为同节其余公式；带 `limitations/semantic_review/derivation` |
| `known_source_errors` | 无（chunk c30 没有活跃错误条目；payload 不包含该字段） |
| `review_feedback` | 最终被接受的请求不含反馈；中间是否经历过 validator 拒绝并重试，cache 不保留逐次 raw 记录，无法从现有产物断定 |
| **没有**的内容 | 没有 `small_chain`（尚未生成）；没有 `assigned_section_steps`（block 自己选 step_indices）；没有其他块的文本的直接全文（只有 section chain 与 Lean 的 section 背景公式） |

- 缓存：`step 04-knowledge-questions/section-chunks-review-v1/chapter14-15-block-cache/Introduction_to_Geophysical_Fluid_Dynamics_c30__block2__lean-296de181da.json`，`version=block-qa-v1`，`promptRevision=c2872e2160c2`，`snapshotHash=296de181da`，生成时间 `2026-12-31T22:50:42.798Z`（CET 23:50:42）。

### II.3.2 模型的输出与确定性验证

`block-logic` prompt 的硬要求：`step_indices` 必须指向 section chain 的有效步骤；`role` 1–2 句；`small_chain` 2–4 步、有 title/problem/result/conditions；evidence 必须为 `block.text` 的逐字子串。验证器（`validateBlockLogic`）检查了这些；最终输出通过 validator 并写入 cache；没有留下 `.failed` 记录（这只说明最终成功，不能证明没有重试；逐次尝试未持久化）。

**生成的 block 02 逻辑链（structured output 的核心）**：

**step_indices**: [1,2,3]（`stepIndicesFallback`: [3]）

**role**: This block derives the Reynolds product-average identity and applies it to the averaged x-momentum equation, producing the mean-flow equation with explicit fluctuation-correlation terms. It supplies the algebraic mechanism that turns the averaged momentum balance into the Reynolds-stress form.

**small_chain.chainTitle**: 乘积平均恒等式与平均 x 动量方程

**small_chain.problem**: 如何对两个速度分量的乘积取平均，并把该恒等式用于平均 x 动量方程，从而得到含脉动相关项的平均流方程？

**small_chain.steps**:

0. 将 $u=\langle u\rangle+u'$、$v=\langle v\rangle+v'$ 代入 $uv$ 并展开，利用平均算子的线性性、平均场在平均下不变（$\langle\langle u\rangle\langle v\rangle\rangle=\langle u\rangle\langle v\rangle$）以及 $\langle u'\rangle=\langle v'\rangle=0$，得到 $\langle uv\rangle=\langle u\rangle\langle v\rangle+\langle u'v'\rangle$（式 4.2）；同理适用于 $\langle uu\rangle$、$\langle wu\rangle$、$\langle u\rho\rangle$ 等。
1. 对 $x$ 动量方程逐项取平均，利用平均与时间、空间导数可交换以及 $f$、$f_*$、$\rho_0$、$\nu$ 与平均变量无关，得到 $\partial\langle u\rangle/\partial t+\partial\langle uu\rangle/\partial x+\partial\langle vu\rangle/\partial y+\partial\langle wu\rangle/\partial z+f_*\langle w\rangle-f\langle v\rangle=-\frac{1}{\rho_0}\partial\langle p\rangle/\partial x+\nu\nabla^2\langle u\rangle$（式 4.3）。
2. 用式 4.2 展开式 4.3 中的三个对流乘积项，并把脉动相关项移到右端，得到式 4.4：平均方程左端只含平均量，右端在压力梯度与黏性项之外多出 $-\partial\langle u'u'\rangle/\partial x-\partial\langle u'v'\rangle/\partial y-\partial\langle u'w'\rangle/\partial z$。

**small_chain.result**: 平均 x 动量方程（式 4.4）与原始方程形式相同，但右端附加三个脉动相关项的散度；这些项来自 $\langle uv\rangle\neq\langle u\rangle\langle v\rangle$，代表湍流脉动对平均流的贡献。

**small_chain.conditions**:

- 雷诺分解 $u=\langle u\rangle+u'$、$v=\langle v\rangle+v'$，且 $\langle u'\rangle=\langle v'\rangle=0$。
- 平均算子线性：$\langle af+bg\rangle=a\langle f\rangle+b\langle g\rangle$（$a,b$ 为确定性因子）。
- 平均场在平均下不变：$\langle\langle u\rangle\langle v\rangle\rangle=\langle u\rangle\langle v\rangle$，且 $\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$。
- 平均与时间、空间导数可交换，且 $f$、$f_*$、$\rho_0$、$\nu$ 与平均变量无关。
- 平均速度场与脉动场足够光滑，使式 4.3、4.4 中的偏导数存在。

**evidence_quotes**（生成时输出；每条须是 block.text 的逐字子串）:

- `\langle u v \rangle = \langle u \rangle \langle v \rangle + \langle u ^ {\prime} v ^ {\prime} \rangle`
- `We recognize here that the average of a product is not equal to the product of the averages.`
- `Our objective is to establish equations governing the mean quantities`
- `\frac {\partial \langle u \rangle}{\partial t} + \frac {\partial \langle u u \rangle}{\partial x} + \frac {\partial \langle v u \rangle}{\partial y} + \frac {\partial \langle w u \rangle}{\partial z} + f _ {*} \langle w \rangle - f \langle v \rangle = - \frac {1}{\rho_ {0}} \frac {\partial \langle p \rangle}{\partial x} + \nu \nabla^ {2} \langle u \rangle`
- `- \frac {\partial \left\langle u ^ {\prime} u ^ {\prime} \right\rangle}{\partial x} - \frac {\partial \left\langle u ^ {\prime} v ^ {\prime} \right\rangle}{\partial y} - \frac {\partial \left\langle u ^ {\prime} w ^ {\prime} \right\rangle}{\partial z}.`


- **`stepIndices` 说明**：模型初稿选了 `[1,2]`；最终 `[1,2,3]` 中的 3 是上述 lexical coverage fallback 补入的，故 `stepIndicesFallback=[3]`。但 block 自己的 `small_chain` 有 3 步（step 2 就是展开到 4.4），所以逻辑本身覆盖了 4.4；fallback 只是把它重新映射到 section 的第 3 步。这一步不是重新生成的内容。
- **`role`** 说明本块在整节中的职责：从乘积平均恒等式推出平均 x 动量方程与 Reynolds-stress 散度。
- **条件与 Lean 的对应**：`conditions[0]` 对应 4.2:L（零均值）、4.4:hU/hV；`conditions[1]` 对应 4.2:L（线性）；`conditions[2]` 对应 4.2:L（幂等/均值不变）；`conditions[3]` 对应 4.3:hU/hV；`conditions[4]` 对应 4.4:h3（可微性）。**缺口**：`incompressibility`（4.3:h44）没有出现在 block 02 的 `conditions` 中，虽然 step 1 使用了 (3.21) 的 flux form；block.text 本身没有明说“不可压缩”。QA 阶段利用 Lean reference 补入（见 §II.4.4）。
- **evidence** 全部来自 block.text 的逐字片段；validator 已验证（`assertEvidence`）。

### II.3.3 这一阶段“借鉴 Lean”的实际形态

不是让模型引用 Lean 定理名，而是把 Lean 的以下内容作为**输入数据**：

1. `verified_equations` 的 `raw_latex`：给 block 的公式解析提供权威公式形态；
2. `required_hypotheses`/`source_unclear_hypotheses`：被 prompt 明确要求写入 `small_chain.conditions`，并在对应步骤/结果说明（如“平均算子线性”“⟨u'⟩=⟨v'⟩=⟨w'⟩=0”“f,f*,ρ0,ν 与平均变量无关”）；
3. `limitations`、`semantic_status`、`semantic_review`、`derivation`：限制不能把 Lean 的标量/条件性结论扩展成强物理推导或“任意数据均精确”。

由于 4.3 的 semantic review 是 blocked、4.4 是 changes_requested，block-logic 的条件没有照抄这些证明结构 caveat；这些小链的物理步骤来自 block.text/section chain。这是有意的“按依赖筛选”，但也是 §II.6 讨论的风险点。

## II.4 阶段三：从逻辑链生成问题（block-qa-set）

### II.4.1 调用参数与 payload

- prompt：`config/prompts/block-qa-set.md`（sha256 前缀 `af0cda3d6820`）；模型同；`temperature=0.25`；`maxTokens=24576`；`reasoningId="effort:none"`；最多 5 次 validator 反馈重试。
- `trapForm="statement"`；`base_qa_min=1`；`base_qa_max=3`（= small_chain.steps.length）；`base_qa_policy` 要求 union of `chain_step_ids` 覆盖全部 0..2，且不同 base 的 step 集合不可相同。
- payload 相比 block-logic 增加：`assigned_section_steps`（`[{index:1,text:...},{index:2,...},{index:3,...}]`）、`small_chain`（上节产物）、`base_qa_min/max/policy`、`trap_form`、`lean_reference`（用 `blockText + smallChain` 重算）。仍然没有其他块的全文、没有 `known_source_errors`；最终接受版本未见 `review_feedback`（重试历史未持久化）。
- 缓存：`.../chapter14-15-block-cache/qa-lean-296de181da/Introduction_to_Geophysical_Fluid_Dynamics_c30__block2.json`，`version=block-qa-v2`，`promptRevision=af0cda3d6820`，`at=2026-12-31T22:51:12.371Z`。最终被接受的 QA 请求没有 `review_feedback`；是否发生过 validator 重试同样没有逐次记录。

### II.4.2 模型选择：2 个 base，覆盖 3 个小链步骤

| base | `chain_step_ids` | 覆盖知识点 | 派生（每个 base 4 个） |
|---|---|---|---|
| `c30::qb2::base1` | `[0]` | 乘积平均恒等式 ⟨uv⟩ = ⟨u⟩⟨v⟩ + ⟨u′v′⟩、均值-脉动交叉项消失 | trap / TF / SC / MC |
| `c30::qb2::base2` | `[1,2]` | 对 x 动量方程逐项平均得 (4.3)，展开得 (4.4) 与三项 Reynolds-stress 散度 | trap / TF / SC / MC |

- `N=2 ≤ max 3`；两个 base 的 step 集合不同；并集 = `{0,1,2}` = 全部小链步骤（validateQuestionSet 强制）；每 base 派生 4 项；共 10 行。
- 每项 `chainStepIds` 都与自己的 base 共享（base1 全部 `[0]`；base2 全部 `[1,2]`），每个 `focusPoint` 对应各自 base 的知识点；验证器检查了 trap 与 base 至少共享一个 step、无重复 base、无 duplicate question。

### II.4.3 生成的两个 base QA（原文）

### c30::qb2::base1（`qa` / `base_qa`）

**Question**

For a turbulent velocity field decomposed as $u=\langle u\rangle+u'$ and $v=\langle v\rangle+v'$, with the averaging operator linear, idempotent on mean fields ($\langle\langle u\rangle\rangle=\langle u\rangle$), and satisfying $\langle u'\rangle=\langle v'\rangle=0$, derive the identity for $\langle uv\rangle$ and explain why the average of a product is not generally the product of the averages.

**Reference answer**

Expand $uv=(\langle u\rangle+u')(\langle v\rangle+v')=\langle u\rangle\langle v\rangle+\langle u\rangle v'+\langle v\rangle u'+u'v'$. Applying linearity of the averaging operator term by term, using that mean fields are fixed under averaging ($\langle\langle u\rangle\langle v\rangle\rangle=\langle u\rangle\langle v\rangle$) and that $\langle u'\rangle=\langle v'\rangle=0$, the two cross terms $\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$ and $\langle\langle v\rangle u'\rangle=\langle v\rangle\langle u'\rangle$ vanish. What remains is $\langle uv\rangle=\langle u\rangle\langle v\rangle+\langle u'v'\rangle$. The extra term $\langle u'v'\rangle$ is the covariance of the fluctuations; it vanishes only when the fluctuations are uncorrelated, so in general $\langle uv\rangle\neq\langle u\rangle\langle v\rangle$.

**Assumptions**

1. Reynolds decomposition $u=\langle u\rangle+u'$, $v=\langle v\rangle+v'$ with $\langle u'\rangle=\langle v'\rangle=0$.
2. The averaging operator is linear: $\langle af+bg\rangle=a\langle f\rangle+b\langle g\rangle$ for deterministic factors $a,b$.
3. Mean fields are invariant under averaging: $\langle\langle u\rangle\langle v\rangle\rangle=\langle u\rangle\langle v\rangle$ and $\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$.
4. The average is taken over rapid turbulent fluctuations with an averaging interval long enough for statistical significance and short enough to retain the slow evolution of the mean flow.

**focus_point**: Derivation of the Reynolds product-average identity $\langle uv\rangle=\langle u\rangle\langle v\rangle+\langle u'v'\rangle$ and the vanishing of the mean–fluctuation cross terms.

**chain_step_ids**: [0]

**evidence_quotes**: `\langle u v \rangle = \langle u \rangle \langle v \rangle + \langle u ^ {\prime} v ^ {\prime} \rangle`；`We recognize here that the average of a product is not equal to the product of the averages.`

### c30::qb2::base2（`qa` / `base_qa`）

**Question**

Starting from the $x$-momentum equation in flux form, $\partial u/\partial t+\partial(uu)/\partial x+\partial(vu)/\partial y+\partial(wu)/\partial z+f_*w-fv=-(1/\rho_0)\partial p/\partial x+\nu\nabla^2 u$, assume the flow is incompressible, the averaging operator is linear and commutes with time and space derivatives, and $f$, $f_*$, $\rho_0$, $\nu$ are constants independent of the averaging variable. Derive the averaged equation (4.3) and then, using $\langle uv\rangle=\langle u\rangle\langle v\rangle+\langle u'v'\rangle$ with $\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$, obtain the expanded mean equation (4.4) with the three fluctuation-correlation terms on the right-hand side.

**Reference answer**

Averaging the flux-form equation term by term and commuting the average with the derivatives gives $\partial\langle u\rangle/\partial t+\partial\langle uu\rangle/\partial x+\partial\langle vu\rangle/\partial y+\partial\langle wu\rangle/\partial z+f_*\langle w\rangle-f\langle v\rangle=-(1/\rho_0)\partial\langle p\rangle/\partial x+\nu\nabla^2\langle u\rangle$, which is equation (4.3). Applying the product-average identity to each double velocity average, $\langle uu\rangle=\langle u\rangle\langle u\rangle+\langle u'u'\rangle$, $\langle vu\rangle=\langle u\rangle\langle v\rangle+\langle u'v'\rangle$, and $\langle wu\rangle=\langle u\rangle\langle w\rangle+\langle u'w'\rangle$, and moving the fluctuation terms to the right-hand side yields equation (4.4): $\partial\langle u\rangle/\partial t+\partial(\langle u\rangle\langle u\rangle)/\partial x+\partial(\langle u\rangle\langle v\rangle)/\partial y+\partial(\langle u\rangle\langle w\rangle)/\partial z+f_*\langle w\rangle-f\langle v\rangle=-(1/\rho_0)\partial\langle p\rangle/\partial x+\nu\nabla^2\langle u\rangle-\partial\langle u'u'\rangle/\partial x-\partial\langle u'v'\rangle/\partial y-\partial\langle u'w'\rangle/\partial z$. The mean equation has the same form as the original, with the three Reynolds-stress divergence terms representing the effect of turbulent fluctuations on the mean flow.

**Assumptions**

1. Incompressible flow, so the advective terms can be written in flux-divergence form $\partial(uu)/\partial x+\partial(vu)/\partial y+\partial(wu)/\partial z$.
2. Reynolds decomposition for all three velocity components with $\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$.
3. The averaging operator is linear, commutes with time and space derivatives, and leaves mean fields invariant.
4. The coefficients $f$, $f_*$, $\rho_0$ (with $\rho_0\neq0$) and $\nu$ are constant and independent of the averaging variable.
5. The mean and fluctuating velocity fields are sufficiently differentiable for the displayed derivatives to exist.
6. Averaging is over rapid turbulent fluctuations with an interval long enough for statistical significance and short enough to retain slow mean evolution.

**focus_point**: Averaging the $x$-momentum equation term by term and expanding the convective products to expose the Reynolds-stress divergence terms.

**chain_step_ids**: [1,2]

**evidence_quotes**: `\frac {\partial \langle u \rangle}{\partial t} + \frac {\partial \langle u u \rangle}{\partial x} + \frac {\partial \langle v u \rangle}{\partial y} + \frac {\partial \langle w u \rangle}{\partial z} + f _ {*} \langle w \rangle - f \langle v \rangle = - \frac {1}{\rho_ {0}} \frac {\partial \langle p \rangle}{\partial x} + \nu \nabla^ {2} \langle u \rangle`；`- \frac {\partial \left\langle u ^ {\prime} u ^ {\prime} \right\rangle}{\partial x} - \frac {\partial \left\langle u ^ {\prime} v ^ {\prime} \right\rangle}{\partial y} - \frac {\partial \left\langle u ^ {\prime} w ^ {\prime} \right\rangle}{\partial z}.`



### II.4.4 Lean condition 如何进入题面

| Lean 条件（简写） | base1 public stem | base1 assumptions | base2 public stem | base2 assumptions | gate |
|---|---|---|---|---|---|
| 4.2:L 线性平均 | “averaging operator linear” | “linear: …” | “averaging operator is linear and commutes with time and space derivatives” | “linear, commutes with …” | base1 3/3；base2 stated |
| 4.2:L 幂等/均值不变 | “idempotent on mean fields” | “mean fields invariant…” | stem 未写 “idempotent”；写 product identity 与零均值 | assumption 3: “leaves mean fields invariant” | base1 3/3；base2 的 “linearity and idempotence” 检查记为 stated |
| 4.2:L ⟨u'⟩=⟨v'⟩=0 | “⟨u'⟩=⟨v'⟩=0” | 同 | “⟨u'⟩=⟨v'⟩=⟨w'⟩=0” | 同 | 已 stated |
| 4.3:h44 不可压缩 | — | — | “assume the flow is incompressible” | “Incompressible flow…” | base2 stated=true |
| 4.3:hU 线性 + 导数/Laplacian 可交换 | — | — | “averaging operator is linear and commutes with time and space derivatives” | 同 | base2 stated=true |
| 4.3:hV f,f*,ρ0,ν 常数 | — | — | “f, f*, ρ0, ν are constants…” | 同 | base2 stated=true |
| 4.4:hU/hV 速度分解与零均值 | — | — | 公开零均值 `⟨u'⟩=⟨v'⟩=⟨w'⟩=0`（未逐字写 “Reynolds decomposition”） | assumption 2：三分量 Reynolds 分解 + 零均值 | base2 stated true |
| 4.4:h3 充分可微 | — | — | —（未在 stem） | “The mean and fluctuating velocity fields are sufficiently differentiable…” | **minor**（stated_in_public false, material false） |
| 4.3 的 ρ0≠0 | — | — | stem 中出现 `1/ρ0`，但未写 “ρ0≠0” | “ρ0 (with ρ0≠0)” | gate precondition: **minor**（未在 public stem；material false） |
| semantic-review proof-structure caveats（4.3 h44 前置、4.4 scalarized equality 等） | — | — | — | — | 没有作为 public 条件；gate 的 required-hypothesis checks 也没有要求这些 proof caveat |

**解读**：base1 的 public stem 把 4.2 的三个核心条件都写了；base2 的 public stem 把不可压缩、线性/可交换、常系数与零均值都写了。**两个 minor** 是：
- “充分可微”在 `assumptions` 里，不在 public stem；
- `ρ0≠0` 只在 `assumptions` 里，不在 public stem（stem 有 `1/ρ0`，gate 判为 material=false，属标准背景）。

这与 pilot 的“public contract”理想（source-unclear 相关的关键条件都要在 public stem）相比是**可改进项**；但对 key 的真值/唯一性没有影响，gate 因此没有判 fail。另一个流程观察：block small chain 没写 incompressibility，QA 阶段通过 `lean_reference` 补上——说明**QA 阶段的 Lean reference 注入是必要的第二道保险**，不能只靠 block logic 的条件输出。

### II.4.5 8 个派生项一览

| item | kind | 题面/陈述摘要 | key / 判定 | chain_step_ids |
|---|---|---|---|---|
| `base1::trap` | counterexample | For a turbulent velocity field with Reynolds decomposition $u=\langle u\rangle+u'$, $v=\langle v\rangle+v'$, linear averaging, mean fields invariant under averaging, and $\langle u'\rangle=\langle v'\rangle=0$,… | false（counterexample） | [0] |
| `base1::tf` | trueFalse | Under Reynolds decomposition $u=\langle u\rangle+u'$, $v=\langle v\rangle+v'$ with linear averaging, mean fields invariant under averaging, and $\langle u'\rangle=\langle v'\rangle=0$, the cross terms $\langle\… | true | [0] |
| `base1::sc` | singleChoice | For a turbulent velocity field with Reynolds decomposition $u=\langle u\rangle+u'$, $v=\langle v\rangle+v'$, linear averaging, mean fields invariant under averaging, and $\langle u'\rangle=\langle v'\rangle=0$,… | B | [0] |
| `base1::mc` | multiChoice | For a turbulent velocity field with Reynolds decomposition $u=\langle u\rangle+u'$, $v=\langle v\rangle+v'$, linear averaging, mean fields invariant under averaging, and $\langle u'\rangle=\langle v'\rangle=0$,… | ["A","B","C"] | [0] |
| `base2::trap` | counterexample | For incompressible flow with linear averaging that commutes with time and space derivatives, constant $f$, $f_*$, $\rho_0\neq0$ and $\nu$, and Reynolds decomposition with $\langle u'\rangle=\langle v'\rangle=\l… | false（counterexample） | [1,2] |
| `base2::tf` | trueFalse | For incompressible flow with linear averaging commuting with time and space derivatives, constant $f$, $f_*$, $\rho_0\neq0$ and $\nu$, and Reynolds decomposition with zero-mean fluctuations, the averaged $x$-mo… | true | [1,2] |
| `base2::sc` | singleChoice | For incompressible flow with linear averaging commuting with time and space derivatives, constant $f$, $f_*$, $\rho_0\neq0$ and $\nu$, and Reynolds decomposition with zero-mean fluctuations, which set of terms … | A | [1,2] |
| `base2::mc` | multiChoice | For incompressible flow with linear averaging commuting with time and space derivatives, constant $f$, $f_*$, $\rho_0\neq0$ and $\nu$, and Reynolds decomposition with $\langle u'\rangle=\langle v'\rangle=\langl… | ["A","B","C"] | [1,2] |


> 每个 derived 的完整 question/options/rationale/assumptions/counterexample 保存在 `docs/ch4-block02-pipeline-data.json` 的 `questionsBlock2`；题面与答案均是生成原样，未人工改动。

**trap 设计示例（base1 trap）**：公开陈述“⟨uv⟩ = ⟨u⟩⟨v⟩”漏掉协方差 ⟨u′v′⟩；`counterexample.false_premise` 指认这个错误；`why_false` 说明交叉项消失但协方差保留；`expected_correction` 给正确恒等式。`reference_answer` 和 `thinking` 均推导并纠正；trap 为 statement 形式，无问号/hint（validator 检查 `TRAP_CORRECT_REF_RE`、pseudo-trap、hint regex 等）。base2 的 trap 类似地声称“平均方程没有额外项”，false_premise 是不存在的附加项。

**MC key 示例**：base1 MC 的 key 是 `["A","B","C"]`（A 恒等式、B 交叉项消失理由、C 一般不等）；D 说恒等式要求不相关 → 错，错误项被解释；base2 MC 的 key `["A","B","C"]`，D 声称“任何湍流的脉动项恒为零”→ 错。Validator 强制 MC 2–3 个正确选项、key 与选项 label 一致。

### II.4.6 确定性 validator（生成器内）

`validateQuestionSet` / `validateOneBaseSet`（`scripts/generate-chapter14-15-block-questions.js`）在写 cache 前执行；block 02 最终有成功 cache，没有 `.failed.json`（没有最终失败；中间重试未记录）。检查要点：

- `base_qas` 至少 1 个，≤ small-chain step 数；两个 base 的 `chain_step_ids` 不同；union 覆盖 0..n-1；
- base 必须是 question form；`assumptions` 非空；reference answer 非空；`focus_point` 存在；`evidence_quotes` 必须是本 block 的逐字子串（`assertEvidence`）；
- 每个 base 的 4 个 derived 必须齐全；trap 必须 statement 形式（无 `?`、非提问式开头、不能含 hint 词、`false_premise/why_false/expected_correction` 非空且不是 pseudo-trap，不能以“statement is correct/true”开头）；trap 必须和 base 共享至少一个 step；
- TF 的 `expected_answer` 为 boolean；SC 恰 4 个 A–D 选项、正确选项唯一；MC 恰 4 个选项、2–3 个正确；rationale 非空；`$` 数学分隔符平衡；public 文本不得含 `according to the source/passage/…` 等 scaffolding；`HINT_RE`/`META_RE` 检查；
- 通用 `checkAssumptions`（该函数对 15.1–15.3 有额外章节规则；4.1 主要靠 evidence/public 规则和 general schema）通过；
- base `answers`/`thinking` 行在 step07/08 中只为 trap 生成（本块 `base1::trap` 与 `base2::trap` 2 行都已写入；`base_qa` 不进 step07/08）。

## II.5 后置 Lean gate（本样本的核心质量检查）

### II.5.1 gate 的输入与判定

`scripts/lean-verify-block-questions.js --target-prefixes=4. --gate-id=ch4-lean-gate-v1 --report=docs/lean-verification-ch4.md --concurrency=6`（实际首轮 + 修复后复跑；300 Ch4 items）。

对每个 item：

1. `L.itemForLeanAudit(q)` 取 `questionId/kind/variant/question|statement/options/reference_answer/key/rationale/assumptions/focus_point`，并加入 `thinking` 与 `counterexample`（trap 的推理/反例也进入 gate 文本）；
2. `L.gateContext(snapshot, q)`：从**整个 section** 的 verified equations 出发，加上 item 明确引用的跨节公式（如 4.21c–e）、展开复合组（4.21、4.7）、标出 source-only 4.21a/b；从 item 的题面/答案/选项/assumptions 扫描 citation；提供 `required_hypotheses` / `source_unclear_hypotheses`（每条含 equation、source、kind、lean_representation、source_clarity）；
3. 组装 prompt `lean-math-audit`（sha256 前缀 `486ffb333b2f`；gate 记录 `promptVersion d54dbc9534a4cf8c` 是 prompt + snapshot 的连接 hash），`temperature=0`，`maxTokens=3600`；
4. 模型返回 `used_verified_equations`、`expression_checks`、`precondition_checks`、**`required_hypothesis_checks`**、`derivation_checks`、`defects`、`verdict`；
5. `combineStatus` 做确定性合并：
   - `cited_unknown` 非空 → material defect / fail；
   - 若 `required_hypothesis_checks` 中 `material && stated_in_public === false` 且 eq 在 `usedVerified ∪ cited_verified` → 追加 `missing_premise` material defect（即使模型没在 defects 复述）；
   - 非 math 的定性 item 可 pass；math item 无 verified 使用 → `needs_lean_formalization`；verified + unverified 混用 → `pass_with_gaps`；material defects → fail；
   - gateOk = 无 fail/error；coverageComplete 另计。
6. gate 结果写入 `lean-verification.jsonl` 与 summary；cache 保存在 `lean-gate/ch4-lean-gate-v1/cache/`，key 为 `sha1({q, ctx, prompt, snapshot})`。

### II.5.2 block 02 的 gate 结果

| questionId | kind | status | used verified | required checks（stated/total） | minor missing | material missing | defects |
|---|---|---|---|---|---:|---:|---|
| `c30::qb2::base1` | qa | **pass** | 4.1, 4.2 | 3/3 | 0 | 0 | 0 |
| `qb2::base1::trap` | counterexample | **pass** | 4.2, 4.1 | 3/3 | 0 | 0 | 0 |
| `qb2::base1::tf` | trueFalse | **pass** | 4.2, 4.1 | 3/3 | 0 | 0 | 0 |
| `qb2::base1::sc` | singleChoice | **pass** | 4.2 | 3/3 | 0 | 0 | 0 |
| `qb2::base1::mc` | multiChoice | **pass** | 4.1, 4.2 | 3/3 | 0 | 0 | 0 |
| `c30::qb2::base2` | qa | **pass** | 4.1, 4.2, 4.3, 4.4 | 6/7 | 1 | 0 | 0 |
| `qb2::base2::trap` | counterexample | **pass** | 4.3, 4.4, 4.2 | 5/6 | 1 | 0 | 0 |
| `qb2::base2::tf` | trueFalse | **pass** | 4.3, 4.4, 4.2 | 4/4 | 0 | 0 | 0 |
| `qb2::base2::sc` | singleChoice | **pass** | 4.4, 4.2, 4.1 | 3/4 | 1 | 0 | 0 |
| `qb2::base2::mc` | multiChoice | **pass** | 4.3, 4.4, 4.2, 4.1 | 3/4 | 1 | 0 | 0 |


（`gate` 10/10 pass；block 2 的 gate 记录见 `docs/ch4-block02-pipeline-data.json` 的 `gateBlock2`；`docs/lean-verification-ch4.md` 为全 300 项报告。）

- **base1**：`usedVerified=[4.1,4.2]`；3 条 required checks 全 stated；`expression_checks` 2 条全 matches；`precondition_checks` 1 条；无 defects。Gate reason 认为 expansion、交叉项消失、最终 ⟨uv⟩ 与 4.2 一致，public stem 线性/幂等/零均值齐全。
- **base2**：`usedVerified=[4.1,4.2,4.3,4.4]`；7 条 required checks：6 stated、1 minor（充分可微）；`precondition_checks` 2 条：都标 material=false，分别指出 public stem 未显式写 `ρ0≠0`（但在 `1/ρ0` 与 assumptions 中）和未显式写 differentiability；`expression_checks` 4 条全 matches；`derivation_checks` 2 条 supported_by_lean=true；无 defects。Gate reason 明确说“semantic-review caveats concern Lean proof structure (scalarized assumptions) rather than the item's mathematical claims”。
- 汇总：**40 条 required checks / 10 items：36 stated，4 minor missing，0 material missing**；无 item defects；所有 item 的 `cited_unknown=[]`。

### II.5.3 Gate 不能证明什么（以 block 02 为例）

1. **4.3 的 blocked semantic review 未被 gate 转成 fail**。Gate 的 `derivation_checks` 对 base2 的“从 (3.21) 平均得 (4.3)”写了 `supported_by_lean=true`，理由是 `derivation summary` 支持；但同一快照的 `semanticReview` 明确说 4.3 证明假设了 4.4/h44、没有证明该步。**从严格 Lean 语义看，这是证据过度声明风险**：`supported_by_lean` 至少应区分“source/derivation summary 支持”与“Lean kernel 证明支持”。本报告建议把 4.3 这种 blocked 的 derivation claim 暴露为 `pass_with_gaps` 或至少 `confidence=medium`，并在 gate prompt/记录中把 `derivation_checks.supported_by_lean` 改为 `supported_by_source_and_scalar_record` 等更精确的字段。
2. **LLM judge 会漏**：在 Ch4 的 4.8 的 4.54 组里，gate 首轮只抓到 3 个 fail，但同组还有 1 个伪 trap（陈述实际为真）、1 个 SC key 错误；是人工复核 4.54 组时发现并修复的。故本 block 02 的 10/10 pass 是“该 gate 视角下通过”，不是形式化证明。
3. **Gate 的 required-hypothesis 检查只覆盖模型列出的条目**；模型可漏列（例如 base2 的 `ρ0≠0` 没在 required_hypothesis_checks，但在 precondition_checks 出现且 material=false）。`required_hypothesis_checks` 不是对 16 条 Lean 假设的逐条机械对账；它是 LLM 抽取 + 确定性 `stated_in_public` 标记。
4. **没有质量审计结论**：本样本的 `audit-question-quality` 尝试全部因 workspace 周额度 429 失败（见 §II.6）；不能把 gate pass 当作独立质量审计 pass。

## II.6 其他后置质量检验与本次实际状态

| 检验 | 是否运行（block 02） | 结果 |
|---|---|---|
| section chain source audit（全 chunk 文本） | 是（Phase 0） | 4.1 `ok (6 steps)`；无 repair |
| block-logic validator（schema/step/role/evidence/conditions） | 是 | 通过；写入 cache |
| block-QA validator（coverage/trap/keys/evidence/schema） | 是 | 通过；写入 cache；无 `.failed.json` |
| Lean gate `ch4-lean-gate-v1`（当前 prompt+snapshot） | 是 | 10/10 pass；0 material missing；0 defects |
| 4.8 独立质量审计 `ch4-lean-pilot-quality`（参考） | 另批运行 | 55 项中 49 valid、6 audit_error 429；49/49 completed valid；不覆盖 block 02 |
| block 02 独立质量审计 `ch4-block2-quality` | 尝试运行 | **10/10 audit_error**：HTTP 429 “OpenCode Go usage limit reached (weekly, resets in 2d 12h)”；无 valid/invalid 结论（不能算通过） |
| `lean-natural-review` / `lean-small-chain-audit` | 未在 block 线上运行 | 不在本次生成 pipeline 内；未执行 |
| DS/Qwen Model Eval、错题分析 | 未运行 | 本轮不做 |
| 全 Ch4 质量审计 | 未运行（仅 4.8；block 02 尝试被额度拦截） | 未完成；需额度恢复后补跑 |

> 质量审计尝试目录（ignored data）：`…/earth corpus graphy/evaluations/ch4-block2-quality/`；`question-quality-audit-summary-subset.json` 显示 total 10 / valid 0 / invalid 10，全部是 `audit_error`（429），不是问题缺陷。运行该脚本时会默认覆盖 `docs/chapter15-16-question-quality-audit.md`；本次已用 `git checkout --` 恢复，不纳入变更。额度恢复后可重跑：
> `node scripts/audit-question-quality.js --target-prefixes=4.1 --eval-id=ch4-block2-quality --only=c30::qb2::base1,c30::qb2::base2 --concurrency=2`。

## II.7 值得发现的流程问题与建议

1. **Lean semantic status 应进入 gate 的硬规则**：4.3 是 blocked，但 base2 仍 pass，且 `derivation_checks` 写 `supported_by_lean=true`。建议：gate prompt 明确要求 `derivation_checks.supported_by_lean` 只能在 Lean 的 `derivation.status` 与 `semanticReview.status` 都允许时置 true；若 semantic blocked，verdict 至少 `pass_with_gaps`，除非题面把 derivation 明确标为“根据教材/来源的推导”且 source-audit 独立支持。否则“Lean 依据”会被误读为完整证明。对 block 02：base2 仍然可以是好题（source 推导经典且正确），但其标签应诚实反映 Lean 证据边界。
2. **`incompressibility` 在 block small chain 条件中缺失**：block-logic prompt 要求 source-unclear 依赖进入 conditions；block 02 `lean_reference` 有 `4.3:h44`，block.text 没有明说 incompressible，模型漏写；QA 阶段才补上。建议加一个确定性检查：对每个 `small_chain` 使用的公式，若它的 `source_unclear_hypotheses` 中 `kind=physical`（或 h44/hV 等）没有出现在 `conditions` 中，则给 block-logic 一次 review_feedback 重试；或在 block logic 输出中强制 `lean_required_conditions` 列表。至少可把这种缺口记录到 block row 的 `leanCoverageWarnings`。
3. **`rho0≠0` 与 differentiability 只在 assumptions、不在 public stem**：按本轮 pilot 的 public-contract 原则（source-unclear 相关条件应在 public stem），可以更严格；gate 判断 material=false（标准背景/不会改变答案）可以理解，但应与 prompt 的文字统一。建议把“影响公式定义/分母的条件（如 ρ0≠0）”在 stem 中也明确写出；或在 prompt 中明确“如果 `1/ρ0` 已显示在 stem，是否可不写 ρ0≠0”——当前规则两者并存，容易漂移。
4. **`book_gfd_…` semantic-review strings**：4.2 的 semantic-review additional 是内部 ID；应清洗/映射为自然语言，或与已有 assumption 去重；否则 `source_unclear_hypotheses` 的噪声会随块数增加。本块模型没有把它写入题面，gate 也没把它作为必需项；但这是数据质量问题。
5. **Step 3 的 lexical fallback**：这一步是透明的，但在“无任何 block 认领 section step”时直接归到 token 重叠最高的 block；如果 fallback 选的块没有真正讲这个 step，会让 block 的 `stepIndices` 与 small chain 不完全忠实。建议记录 `stepIndicesFallback` 并在 block preview/QA payload 中显示警告，或在 fallback 后要求一次 block-logic 复核；本轮 block 02 的 small chain 本身有 3 步，实质影响有限。
6. **区块 04 的 forward lead-in 修复**（第一部分）：若落地，可让 block 04 不再纯公式；建议同时加一条数据检查“block 无自然语言且非白板 → 标 `needs_previous_context`”，让 UI 显示前一块末句。  
7. **质量审计 / 模型评估**：本轮只完成 Lean gate；block 02 的 `audit-question-quality` 因额度未完成。下一轮在额度恢复后应先跑 block 02（10 项），再视情况扩大；不要把本次的 10/10 gate pass 写成“已通过质量审计”。

## II.8 复现命令（与本次实际一致）

```bash
# 工作目录：/Users/xsc/d/git project/earth-corpus-langraphy
# 1) 固定快照（本次生成前）
#    data/lean/gfd-textbook-lean-snapshot.json  sha256 296de181…；contentHash 1b26024…
# 2) 生成 Ch4 全 block 线（Lean-aware）
node scripts/generate-chapter14-15-block-questions.js \
  --target-prefixes=4. --lean-refs=1 --concurrency=4 \
  --model=deepseek-v4.1-flash --no-previews=1

# 3) 4.8#4 首轮 chain_step_ids 重复失败后补跑（block 02 不受影响）
node scripts/generate-chapter14-15-block-questions.js \
  --target-prefixes=4. --sections=4.8 --lean-refs=1 --max-base=1 \
  --concurrency=4 --model=deepseek-v4.1-flash --no-previews=1

# 4) Lean gate（Ch4 全 300 项；修复后复跑）
node scripts/lean-verify-block-questions.js --target-prefixes=4. \
  --gate-id=ch4-lean-gate-v1 --report=docs/lean-verification-ch4.md \
  --lean-snapshot=data/lean/gfd-textbook-lean-snapshot.json --concurrency=6

# 5) 质量审计（block 02 子集；本次因额度 429 未完成）
node scripts/audit-question-quality.js --target-prefixes=4.1 \
  --eval-id=ch4-block2-quality --only=c30::qb2::base1,c30::qb2::base2 --concurrency=2
```

（4.1 的 block-logic/QA 缓存文件时间：`22:50:42Z` / `22:51:12Z`；prompt hash 与 cache 中 `promptRevision` 一致：block-logic `c2872e2160c2`，block-qa-set `af0cda3d6820`；Lean snapshot hash 前缀 `296de181da`。）

## II.9 本样本的一句话总结

> Block 02 是一条“**text-grounded block text → 既有 section chain → Lean 4.2/4.3/4.4 的公式与 16 条假设 → 3 步 small chain → 2 个 base + 8 个派生题 → validator + Lean gate**”的完整链；它成功把 `⟨uv⟩` 恒等式、平均 (4.3)、(4.4) 与 zero-mean/linear/idempotent/commuting/constant/incompressible 条件写进题面，10 项 gate pass。它同时暴露了三个边界：Lean 4.3 的 semantic “blocked” 不是形式化推导证明；block small chain 漏了 incompressibility（QA 补回）；public stem 对 `ρ0≠0`/可微性只在 assumptions（gate 记为 minor），且独立质量审计本次因额度未跑。把块 04 这种纯公式块当作“公式 + 上一块引导句 + section chain + Lean”的联合对象来读，才能恢复完整语义。

---

# 附录

## 附录 A：块 02 原始 block.text（2149 字符，verbatim）

````latex
Quadratic expressions such as the product **uv** of two velocity components have the following property:

$$
\begin{array}{l} \langle u v \rangle = \langle \langle u \rangle \langle v \rangle \rangle + \langle \langle u \rangle v ^ {\prime} \rangle^ {= 0} + \langle \langle v \rangle u ^ {\prime} \rangle^ {= 0} + \langle u ^ {\prime} v ^ {\prime} \rangle \\ = \langle u \rangle \langle v \rangle + \langle u ^ {\prime} v ^ {\prime} \rangle \tag {4.2} \\ \end{array}
$$

and similarly for $\langle uu\rangle ,\langle wu\rangle ,\langle u\rho \rangle$ etc. We recognize here that the average of a product is not equal to the product of the averages. This is a double-edged sword: On one hand, it generates mathematical complications but, on the other hand, it also creates interesting situations.

Our objective is to establish equations governing the mean quantities, $\langle u\rangle ,\langle v\rangle ,\langle w\rangle ,\langle p\rangle$ and $\langle\rho\rangle$. Starting with the average of the **x−**momentum equation (3.21), we have:

$$
\frac {\partial \langle u \rangle}{\partial t} + \frac {\partial \langle u u \rangle}{\partial x} + \frac {\partial \langle v u \rangle}{\partial y} + \frac {\partial \langle w u \rangle}{\partial z} + f _ {*} \langle w \rangle - f \langle v \rangle = - \frac {1}{\rho_ {0}} \frac {\partial \langle p \rangle}{\partial x} + \nu \nabla^ {2} \langle u \rangle \tag {4.3}
$$

which becomes

$$
\begin{array}{l} \frac {\partial \langle u \rangle}{\partial t} + \frac {\partial (\langle u \rangle \langle u \rangle)}{\partial x} + \frac {\partial (\langle u \rangle \langle v \rangle)}{\partial y} + \frac {\partial (\langle u \rangle \langle w \rangle)}{\partial z} + f _ {*} \langle w \rangle - f \langle v \rangle = \\ - \frac {1}{\rho_ {0}} \frac {\partial \langle p \rangle}{\partial x} + \nu \nabla^ {2} \langle u \rangle - \frac {\partial \left\langle u ^ {\prime} u ^ {\prime} \right\rangle}{\partial x} - \frac {\partial \left\langle u ^ {\prime} v ^ {\prime} \right\rangle}{\partial y} - \frac {\partial \left\langle u ^ {\prime} w ^ {\prime} \right\rangle}{\partial z}. \tag {4.4} \\ \end{array}
$$
````

## 附录 B：4.1 section chain（`section-logic.jsonl`）

**chain_title**: 雷诺平均与雷诺应力闭合问题

**problem**: 地球物理流通常处于湍流状态，而人们只关心统计平均流；如何从原始动量方程出发，推导出平均量的控制方程，并识别湍流脉动对平均流的贡献？

**reasoning_steps**（0-based index）:

- **step 0**：第一步：按雷诺分解把每个变量写成平均量与脉动量之和，$u=\langle u\rangle+u'$，并定义 $\langle u'\rangle=0$；平均取为对快速湍流脉动的时间平均，时间间隔需足够长以获得统计显著的平均，又足够短以保留所研究流动的慢演变。
- **step 1**：第二步：考察乘积的平均，得到 $\langle uv\rangle=\langle u\rangle\langle v\rangle+\langle u'v'\rangle$，即平均的乘积不等于乘积的平均；交叉项 $\langle\langle u\rangle v'\rangle$ 与 $\langle\langle v\rangle u'\rangle$ 因 $\langle u'\rangle=\langle v'\rangle=0$ 而消失，只留下脉动相关项。
- **step 2**：第三步：对 $x$ 动量方程取平均，得到 $\partial\langle u\rangle/\partial t+\partial\langle uu\rangle/\partial x+\partial\langle vu\rangle/\partial y+\partial\langle wu\rangle/\partial z+f_*\langle w\rangle-f\langle v\rangle=-\frac{1}{\rho_0}\partial\langle p\rangle/\partial x+\nu\nabla^2\langle u\rangle$。
- **step 3**：第四步：用第二步的乘积平均关系展开对流项，把脉动相关项移到右端，得到平均方程：其形式与原方程相同，但右端多出 $-\partial\langle u'u'\rangle/\partial x-\partial\langle u'v'\rangle/\partial y-\partial\langle u'w'\rangle/\partial z$ 三项，代表湍流脉动对平均流的作用。
- **step 4**：第五步：把这些项与黏性项合并为 $\partial/\partial x(\nu\partial\langle u\rangle/\partial x-\langle u'u'\rangle)$ 等形式，说明 $-\langle u'u'\rangle$、$-\langle u'v'\rangle$、$-\langle u'w'\rangle$ 起附加摩擦应力的作用，称为雷诺应力；因其形式不同于黏性应力，平均湍流表现为非牛顿流体。
- **step 5**：第六步：对 $y$、$z$ 动量方程作同样的平均，得到含相应雷诺应力项的平均方程（式 4.5、4.6），从而把平均流控制方程系统化。

**result**: 平均流满足与原始方程同形、但右端附加雷诺应力散度项的控制方程，例如 $x$ 方向为 $\partial\langle u\rangle/\partial t+\nabla\cdot(\langle u\rangle\langle\mathbf{u}\rangle)+f_*\langle w\rangle-f\langle v\rangle=-\frac{1}{\rho_0}\partial\langle p\rangle/\partial x+\nu\nabla^2\langle u\rangle-\partial\langle u'u'\rangle/\partial x-\partial\langle u'v'\rangle/\partial y-\partial\langle u'w'\rangle/\partial z$；雷诺应力 $-\langle u'_iu'_j\rangle$ 与黏性应力相加，构成湍流摩擦。

**conditions**:

- 变量可分解为平均量与脉动量，且 $\langle u'\rangle=0$ 按定义成立。
- 平均取为对快速湍流脉动的时间平均，存在一个既足够长（统计显著）又足够短（保留慢演变）的中间时间间隔。
- 平均运算与时间、空间导数可交换，从而可对动量方程逐项取平均。
- 方程基于 Boussinesq 型近似（出现 $\rho_0$、$f$、$f_*$、$-g\langle\rho\rangle$ 项）及常黏性系数 $\nu$。

**quick_check**: 若脉动为零（$u'=v'=w'=0$），则 $\langle uv\rangle=\langle u\rangle\langle v\rangle$，雷诺应力项全部消失，平均方程退化为原始动量方程；量纲上 $\langle u'w'\rangle$ 为速度平方，与 $\nu\partial\langle u\rangle/\partial z$ 同为 $\mathrm{m^2/s^2}$，故可相加。


## 附录 C：块 02 的 Lean required hypotheses（16 条，exact from `block-logic.jsonl`）

| # | equation | id | source | kind | source_clarity | lean_representation | statement |
|---:|---|---|---|---|---|---|---|
| 1 | 4.2 | `4.2:L` | assumption | mathematical | not-explicit-in-source | L | For deterministic factors a, b and fields f, g, the averaging operator satisfies \langle a f + b g \rangle = a\langle f \rangle + b\langle g \rangle. |
| 2 | 4.2 | `4.2:L` | assumption | definitional | not-explicit-in-source | L | \langle u ^ {\prime} \rangle = 0 and \langle v ^ {\prime} \rangle = 0. |
| 3 | 4.2 | `4.2:L` | assumption | mathematical | not-explicit-in-source | L | \langle \langle u \rangle \langle v \rangle \rangle = \langle u \rangle \langle v \rangle and \langle \langle u \rangle v ^ {\prime} \rangle = \langle u \rangle \langle v ^ {\prime} \rangle, with the analogous identity for \langle v \rangle u ^ {\prime}. |
| 4 | 4.2 | `4.2:semantic-review-0` | semantic-review | semantic-review-additional | semantic-review-additional | — | book_gfd_ce60786f-assumption-averaging_operator_linearity_4_2 |
| 5 | 4.3 | `4.3:h44` | assumption | definitional | not-explicit-in-source | h44 | \frac{du}{dt} = \frac{\partial u}{\partial t} + u\frac{\partial u}{\partial x} + v\frac{\partial u}{\partial y} + w\frac{\partial u}{\partial z} |
| 6 | 4.3 | `4.3:h44` | assumption | physical | not-explicit-in-source | h44 | \frac{\partial u}{\partial x} + \frac{\partial v}{\partial y} + \frac{\partial w}{\partial z} = 0 |
| 7 | 4.3 | `4.3:hU` | assumption | mathematical | not-explicit-in-source | hU | \langle a+b\rangle=\langle a\rangle+\langle b\rangle,\quad \left\langle \frac{\partial f}{\partial x_i}\right\rangle=\frac{\partial \langle f\rangle}{\partial x_i},\quad \langle \nabla^2 f\rangle=\nabla^2\langle f\rangle |
| 8 | 4.3 | `4.3:hV` | assumption | physical | not-explicit-in-source | hV | f,\ f_*,\ \rho_0,\ \nu\ \text{are independent of the averaging variable and may be pulled outside averages.} |
| 9 | 4.3 | `4.3:semantic-review-0` | semantic-review | semantic-review-additional | semantic-review-additional | — | `h44`: the already Reynolds-decomposed equation (4.4) is assumed as an equality involving mean-product flux terms and fluctuation-flux terms. |
| 10 | 4.3 | `4.3:semantic-review-1` | semantic-review | semantic-review-additional | semantic-review-additional | — | `hU`: `uux = uubarx + upupx`, asserting the scalar decomposition of the x-direction `u u` flux term. |
| 11 | 4.4 | `4.4:hU` | assumption | definitional | not-explicit-in-source | hU | v = ⟨v⟩ + v′ and w = ⟨w⟩ + w′, in addition to u = ⟨u⟩ + u′. |
| 12 | 4.4 | `4.4:hV` | assumption | definitional | not-explicit-in-source | hV | ⟨u′⟩ = ⟨v′⟩ = ⟨w′⟩ = 0. |
| 13 | 4.4 | `4.4:hW` | assumption | mathematical | not-explicit-in-source | hW | The averaging operator is linear and satisfies ⟨⟨a⟩⟩ = ⟨a⟩ for every averaged field a. |
| 14 | 4.4 | `4.4:h3` | assumption | mathematical | not-explicit-in-source | h3 | The averaged and fluctuating velocity fields are sufficiently differentiable for the displayed partial derivatives to exist. |
| 15 | 4.4 | `4.4:semantic-review-0` | semantic-review | semantic-review-additional | semantic-review-additional | — | h3: an already scalarized version of the preceding momentum balance is assumed. |
| 16 | 4.4 | `4.4:semantic-review-1` | semantic-review | semantic-review-additional | semantic-review-additional | — | hU: uux is assumed to equal uubarx + upupx directly, instead of deriving this from Reynolds decomposition and averaging properties. |


## 附录 D：LLM 提示词原文（cache 版本；sha256 前缀与 cache 一致）

| 阶段 | prompt | 文件 | sha256 前缀（12） |
|---|---|---|---:|
| 生成 section chain 的历史步骤（4.1 既有链来源；本轮未重跑） | section-logic-chain | `config/prompts/section-logic-chain.md` | `e8d39a0f1e70` |
| Phase 0 对 4.1 chain 做全文审计 | section-chain-source-audit | `config/prompts/section-chain-source-audit.md` | `c4715183f29a` |
| Phase 1 block 02 逻辑小链 | block-logic | `config/prompts/block-logic.md` | `c2872e2160c2` |
| Phase 2 block 02 问题集 | block-qa-set | `config/prompts/block-qa-set.md` | `af0cda3d6820` |
| 后置 Lean gate（全 Ch4） | lean-math-audit | `config/prompts/lean-math-audit.md` | `486ffb333b2f` |

> 以下为文件全文（不含运行时替换的 `{{payload}}`）。实际渲染时生成器把 payload JSON 填入 `{{payload}}`；本报告的 §II.1–II.4 给出了 block 02 的 payload 组成。注意 lean-math-audit prompt 在 4.8 首轮后又修改过（本轮修复后 gate 复跑用当前版本）；block-logic/block-qa-set 的 hash 与 block 02 缓存中的 `promptRevision` 一致。

### D.1 section-chain-source-audit（全文）

````markdown
# Section Chain Source Audit (grounded in exact section text)

You verify ONE section-level logic chain against the exact source section. You see the section text and the chain. Be strict and concrete.

## Input

`{{payload}}` contains:
- `section`: `{chunk_id, section_key, title, text}` — exact source.
- `logic_chain`: `{chain_title, problem, setup_transition, reasoning_steps, result, conditions, importance, quick_check, dimensional_checks, evidence_quotes}`.

## Check

1. Every `reasoning_steps[i]` is factually correct and supported by the section text (formulas, signs, thresholds, inequalities, units, mechanism, applicability). Do NOT accept a step merely because it sounds plausible.
2. `result`, `conditions`, `setup_transition`, `quick_check` are consistent with the source and with the steps.
3. No material claim is hallucinated, no key relation omitted/misstated, no wrong dimension (e.g. deformation radius must be $R=\sqrt{g'H}/f$, not $g'H/f$; impulse $I$ has velocity units).
4. `evidence_quotes` are verbatim source substrings and actually support the chain.
5. If a step is a valid implication but not explicitly stated in the source, it may pass only if derivable from the source without extra assumptions.

## Output JSON (return ONLY JSON, no markdown fence)

```json
{
  "verdict": "ok",
  "confidence": "high",
  "step_findings": [
    {"index": 0, "verdict": "ok", "issue": ""},
    {"index": 1, "verdict": "issue", "issue": "what is wrong / what the source actually says"}
  ],
  "issues": [],
  "source_grounded": true
}
```

- `verdict` is `"ok"` only if every step is supported and all result/conditions/units/evidence are right; otherwise `"needs_fix"` with concrete `issues`.
- `step_findings` must have one entry per `reasoning_steps` index.
- If the chain is fine, use `issues: []`, all step verdicts `ok`, `verdict: "ok"`.

````

### D.2 block-logic（全文）

````markdown
# Inner-Block Logic: section-chain role + block small logic chain

You write the logic metadata for ONE inner block of a section chunk. The section-level logic chain already exists.

## Input

`{{payload}}` has:
- `section`: `{chunk_id, section_key, title}`
- `section_chain`: the accepted section-level chain (`reasoning_steps`, etc.)
- `block`: `{block_index, heading, text}` — exact text of this inner block.
- `lean_reference` (optional; enabled for the Chapter 4 Lean-aware pilot): kernel-verified `textbook-lean` equations for this block. Only `verified_equations` whose equation number or formula actually appears in THIS block may support the chain; `section_context_equations` are other blocks' results and must not be imported. `required_hypotheses` are the Lean theorem's hypotheses (with `lean_representation` and `source_clarity`); `source_unclear_hypotheses` are the subset the Lean statement needs that the source text may not state clearly (hidden `m>0`, `Δt≠0`, `a≠0`, `ρ0≠0`, `L,U,H,Ω>0`, `Δx≠0`, `κT≠0`, `2κT+u_bΔx≠0`, smoothness/Taylor conditions, closure/linearization assumptions, etc.). `limitations`, `semantic_status`, `derivation.status` and `derivation.unresolved_questions` bound what the Lean record actually proves (a definitional/`rfl` record does not prove a physical derivation; `changes_requested`/`blocked` semantic reviews mean caveats remain).

## Output JSON (return ONLY JSON, no markdown fence)

```json
{
  "step_indices": [0, 1],
  "role": "1-2 sentences: which part of the section chain this block is responsible for and how it advances the section's argument.",
  "small_chain": {
    "chain_title": "short title of this block's own small logic chain",
    "problem": "the local question/problem this block addresses",
    "steps": ["step 1 ...", "step 2 ...", "step 3 ..."],
    "result": "the block's own local result/conclusion",
    "conditions": ["assumptions/conditions specific to this block"],
    "evidence_quotes": ["verbatim quote(s) from block.text"]
  },
  "evidence_quotes": ["verbatim quote(s) from block.text"]
}
```

## Rules

- `step_indices`: 0-based indices into `section_chain.reasoning_steps`; choose EXACTLY the section-chain steps that this block actually develops (usually 1–3; may be non-contiguous but should reflect the block). Do not assign steps the block does not cover.
- `role`: in 1–2 sentences state in words which part of the section argument this block is responsible for and what local work it does; do NOT mention numeric step indices or “steps 0/1” in `role` (display uses `step_indices` for numbering). Do not just copy the block heading.
- `small_chain`: the block's OWN mini reasoning chain, **2–4 ordered steps**, derived strictly from `block.text` plus its assigned section-chain steps. It must not merely repeat the whole section chain; it must be specific to this block.
  - `small_chain.steps` should be ordered cause→effect: local setup/definitions → derivation/mechanism → result → consequence/limitation where present.
  - `small_chain.result` is this block's local conclusion; `conditions` its local assumptions.
- `evidence_quotes`: exact verbatim substrings of `block.text` (2–5 short quotes) that support the block logic; quote text exactly including notation.
- Use LaTeX for all formulas/symbols (`$...$`); no bare Unicode math; no typos.
- No claims from outside `block.text`; no reference to “chunk”, “chain”, “section” in scientific content except metadata `role` may say section-chain steps.
- If the block is very short/transitional, still give a 2-step small chain grounded in its text.

## Lean-required hypotheses (`lean_reference`)

When `lean_reference` is present, bake its requirements into the block logic rather than leaving them in a separate assumption list:

- For every `source_unclear_hypotheses` entry that belongs to a formula/derivation the small chain actually relies on, add the hypothesis explicitly to `small_chain.conditions` **and** mention it at the step/result where it is used (for example `m>0`, `Δt≠0`, `a≠0`; `ρ0≠0`; `U>0, L>0, H>0, Ω>0`; `Δx>0`; `κT≠0`; smoothness needed for a Taylor expansion; equal diffusivities / linearized EOS / closure assumptions). These conditions are part of the logic: without them the step or its conclusion need not hold.
- State the mathematical content as an ordinary assumption in LaTeX; **never** write “Lean says”, “the Lean theorem”, or a theorem name in `small_chain` text. Do not invent conditions that are neither in the block/section chain nor in `lean_reference`.
- Do not turn a Lean hypothesis into a stronger physical conclusion. If the source uses an approximation (e.g. dropping higher-order terms, treating $\rho\approx\rho_0$, using a leading-order error ansatz), keep it labelled as an approximation and include its range condition; do not present the result as exact for arbitrary data.
- Do not import `section_context_equations` or their hypotheses into this block. If an in-block equation's hypothesis is not needed by this block's claim, do not force it into the chain. If a Lean record is only definitional, do not claim a derivation beyond the block's own argument.
- `conditions` must still read as a normal list of assumptions specific to this block; the Lean requirement is not an extra condition type, it is what makes the block's equations true over the stated range.

## Known source errors (`known_source_errors`) — overrides the textbook

If the payload contains `known_source_errors`, each entry marks a span of the block's source text that is **known to be wrong** (verified against the underlying equations), with the corrected fact. Build the small-chain result/conditions from the **corrected fact**, never from the wrong span; do not carry the erroneous sentence into `result`, `conditions` or step texts. Objective correctness takes priority over verbatim source fidelity.

````

### D.3 block-qa-set（全文）

````markdown
# Block QA Set: ≥1 base QA per inner block, each anchoring exactly one derived trap QA / true-false / single-choice / multiple-choice

You write the question set for ONE inner block under the **base-QA-driven, multi-base** design.

The number of base QAs is **not fixed to one**. Choose `N ≥ 1` base QAs for this block:
- `N = 1` is allowed when one coherent question covers the whole small logic chain well.
- Use `N > 1` (up to `small_chain.steps.length`) when the block's small chain contains distinct mechanisms, separate derivations/regimes, or several knowledge points that a single question would only superficially bundle.
- **Coverage is mandatory:** the union of `chain_step_ids` across all base QAs must include **every** small-chain step `0..n-1`, including the final result step. Each base QA must cover at least one step. Do not create duplicate base QAs with identical `chain_step_ids`.
- For **each base QA**, exactly one trap QA + one true/false + one single-choice + one multiple-choice target **that base QA's** knowledge point. So a block with `N` base QAs has `5N` question rows (base + 4 derived per base).
- `base_qa_min = 1`; `base_qa_max = small_chain.steps.length` is the hard ceiling. Prefer the smallest N that genuinely covers the chain without forcing unrelated mechanisms into one giant question.

## Input

`{{payload}}` has:
- `section`: `{chunk_id, section_key, title}` and `block`: `{block_index, heading, text}` — exact block source.
- `section_chain`: accepted section-level chain.
- `assigned_section_steps`: section-chain steps this block is responsible for: `[{index, text}]`.
- `small_chain`: the block's own logic chain (`chainTitle`, `problem`, `steps`, `result`, `conditions`).
- `base_qa_min`: `1`; `base_qa_max`: hard ceiling; `base_qa_policy`: the coverage rule above.
- `trap_form`: `"statement"` — every trap is a declarative claim, never a question.
- `review_feedback` (only on retries): `{failures:[...], instruction:"..."}` — if present, fix every listed failure.
- `lean_reference` (optional, only when Lean calibration is enabled): kernel-verified textbook-lean equations for this section plus each equation's Lean assumptions (`formalizationSideCondition` marks proof-technical side conditions), semantic-review status, limitations and derivation pointer. **Block scope comes first:** only `verified_equations` whose equation number or formula actually appears in THIS block's text/small_chain may be used as premises, values or option claims. `section_context_equations` are other blocks' results — do NOT import them into this block's items (not as exact formulas, limits or derived results) unless this block's own text/small_chain already states them; a Lean-proved later result is still a source-scope defect here. Then treat the in-block equations as authoritative calibration where they cover the math: (a) do not contradict a verified expression (signs, factors, g′, ρ0, derivatives); (b) whenever a stem/statement/option relies on one of those equations, state its **physical/model preconditions and nonvanishing denominators** (e.g. Boussinesq/constant ρ0, f-plane/sign of f/f≠0, H>0, g′>0 or ≥0, nonzero horizontal density gradient, strict range C∈(0,1) vs C=1) in the **public** text; (c) do not claim a derivation/necessity beyond the verified statement's `limitations` or `semantic_status` (a definitional record does not prove a derivation); (d) `unverified_equations_do_not_rely_on` must not be silently used — ground such a claim explicitly in the block, or avoid it; prefer verified equations for options that assert formulas.
- **`required_hypotheses` / `source_unclear_hypotheses` are part of the public contract (Chapter 4 pilot).** `lean_reference.required_hypotheses` lists the theorem's required hypotheses with `equation`, `kind`, `lean_representation`, `explicit_in_source` and `source_clarity`; `source_unclear_hypotheses` is the subset the Lean statement needs that the source/formalization may not state clearly (data-range restrictions such as $m>0$, $\Delta t\ne0$, $a\ne0$, $\rho_0\ne0$, nonzero denominators, $U,L,H,\Omega>0$, smoothness/Taylor-order conditions, closure/linearization/equal-diffusivity assumptions). **Whenever a stem, statement, option, key, reference answer or rationale uses an in-block equation or relies on its derivation/result, the PUBLIC stem or statement must state every `source_unclear_hypotheses` entry that the claim depends on** (not merely the metadata `assumptions`). Use ordinary scientific wording (for example “Assume $m>0$, $\Delta t\ne0$ and $a\ne0$”); never mention “Lean”, theorem names or the audit in public text. Put the same content in `assumptions`. If a required condition makes the intended claim false or degenerate, either restrict the claim to the valid range or choose a narrower question—do not omit the condition to keep a preferred key. If the claim does not need that equation/step, do not import its hypotheses. A missing range restriction that changes truth, uniqueness, sign or validity of a keyed option is a **material** defect, even if the original source omitted it.

## Output schema — return ONLY JSON, no markdown fence

```json
{
  "base_qas": [
    {
      "base_qa": {
        "question": "question-form prompt (ends with '?' or an explicit imperative); no bare claim",
        "reference_answer": "2–6 sentences, decisive reasoning + result",
        "assumptions": ["explicit assumption(s) needed for a unique answer"],
        "chain_step_ids": [0, 1],
        "focus_point": "what small-chain link this covers",
        "evidence_quotes": ["verbatim quote from block.text"]
      },
      "derived": {
        "trap_qa": {
          "question": "trap text; ALWAYS a declarative statement (no question mark, no request)",
          "trap_form": "statement",
          "counterexample": {"false_premise": "the single hidden false claim", "why_false": "why false per source", "expected_correction": "correct statement/relation"},
          "reference_answer": "for statement form: says the claim is incorrect and gives the problem + correction",
          "thinking": "3–6 reasoning steps ending in the correct conclusion",
          "assumptions": ["..."], "chain_step_ids": [0, 1], "focus_point": "...", "evidence_quotes": ["..."]
        },
        "true_false": {
          "statement": "a declarative scientific claim (no 'True or false?')",
          "expected_answer": true,
          "rationale": "why true/false, tied to source",
          "assumptions": ["..."], "chain_step_ids": [0, 1], "focus_point": "...", "evidence_quotes": ["..."]
        },
        "single_choice": {
          "question": "self-contained stem (no options inside)",
          "options": [{"label":"A","text":"..."},{"label":"B","text":"..."},{"label":"C","text":"..."},{"label":"D","text":"..."}],
          "correct_option": "B",
          "rationale": "why correct and each distractor wrong",
          "assumptions": ["..."], "chain_step_ids": [0, 1], "focus_point": "...", "evidence_quotes": ["..."]
        },
        "multi_choice": {
          "question": "self-contained stem",
          "options": [{"label":"A","text":"..."},{"label":"B","text":"..."},{"label":"C","text":"..."},{"label":"D","text":"..."}],
          "correct_options": ["A", "C"],
          "rationale": "why each option is correct/incorrect",
          "assumptions": ["..."], "chain_step_ids": [0, 1], "focus_point": "...", "evidence_quotes": ["..."]
        }
      }
    }
  ]
}
```

## Hard rules

### Base QAs
- **Question form:** an actual question (`?`) or an explicit imperative (“Explain …”, “Derive …”, “Determine …”); never a bare declarative claim.
- **Collective coverage:** `chain_step_ids` over all `base_qas` must include every index `0..n-1` of `small_chain.steps`; each base has at least one valid step; no two base QAs may have identical `chain_step_ids`; merge closely coupled steps; do not mechanically make one base per step.
- Each base QA's `focus_point` names the distinct knowledge point / link it anchors; derived items for that base use the **same** knowledge point.
- `assumptions` must list every explicit assumption needed for a unique answer; these must also be stated in the public question. At minimum include where relevant: **Boussinesq approximation and constant reference density $\rho_0$** for density/thermal-wind relations; **f-plane and hemisphere / sign of $f$** when signs or limits depend on it; **exact formulas with $\sqrt{g'H}$** for deformation radii/velocities; the exact initial state for adjustment/energy results; numerical settings one-dimensional, $u>0$, explicit Euler, CFL $C\in[0,1]$, TVD ratio $r$, and define every symbol used in the public text/options ($H,g',\rho_0,R,\omega,I,I_c,d,\tau_0,E,\Phi,r,C$…).
- **Lean required hypotheses supersede source omissions.** When `lean_reference` is provided, every relevant entry of `lean_reference.source_unclear_hypotheses` (and any `required_hypotheses` the claim depends on) must be stated in the **public** stem/statement and repeated in `assumptions`; they are not optional metadata. This includes data-range restrictions ($m>0$, $\Delta t\neq0$, $a\neq0$, $\rho_0\neq0$), nonzero denominators ($\Delta x\neq0$, $\kappa_T\neq0$, $2\kappa_T+u_b\Delta x\neq0$), positive scales ($U,L,H,\Omega>0$), smoothness/Taylor-order conditions, linearization/closure/equal-diffusivity assumptions, and domain restrictions ($q\ge0$, $m_d+m_v>0$). Phrase them as ordinary scientific assumptions; never write “Lean”, a theorem name or an audit reference in public text. If the source/block omitted such a condition, add it rather than repeating the omission; if that would invalidate the intended question, narrow the question.
- **Setup completeness triggers (put facts in public stem/statement/options, not only metadata):**
  * Thermal wind / geostrophic or hydrostatic balance with horizontal density gradient, or any use of $\rho_0$: state Boussinesq / constant reference density $\rho_0>0$ and $f\ne0$.
  * Any sign of $\partial v/\partial z$, sign of $v$, positive $d/R$, or $f\to0$ limit: state $f$-plane and hemisphere / sign of $f$ (e.g. Northern Hemisphere $f>0$) or use $|f|$.
  * Deformation radius $R$, $R_\omega$, velocity amplitude, $d=I/f-R$: state the exact formula with $\sqrt{g'H}$ ($R=\sqrt{g'H}/f$, $|v|=\sqrt{g'H}$, $R_\omega=\sqrt{g'H/(f^2-\omega^2)}$); never drop a square root.
  * Profiles $h(x),v(x)$, PV $(f+\partial v/\partial x)/h$: state the domain (e.g. $x\le d$; $h=0$ for $x>d$ is dry) and PV conservation only where $h>0$; do not claim “everywhere”.
  * Adjustment/energy/$d=R$: state the exact initial state (e.g. initially at rest, $h=H$ for $x<0$ and $h=0$ for $x>0$; finite-amplitude: initially at rest, wind impulse $I$ with branches); energy ratios depend on it.
  * Numerical 15.6–15.7: one-dimensional, $u>0$, explicit Euler, CFL $C\in[0,1]$, define $r=(\tilde c_i-\tilde c_{i-1})/(\tilde c_{i+1}-\tilde c_i)$ (and $\Phi(0)=0$); avoid generic function $f(x)$ where it could be confused with Coriolis $f$ (use $s(x)$ or $F(x)$).
  * **Define EVERY symbol** used in public text/options; **no content outside this block**; no mention of “chain”, “section”, “chunk”, “passage”, “textbook”, “previous question”.
  * **Universal-consequence preconditions (decisive):** if any option/statement asserts a universal or necessary consequence (“must vary with height”, “cannot vanish except at discrete levels”, “always”, “necessarily”, “requires”), the **public stem/statement must state every precondition the claim needs** (e.g. nonzero horizontal density gradients for nonzero thermal-wind shear). Counterexample test before output: imagine a state satisfying exactly the stem's stated assumptions; if the claim can fail there (e.g. horizontally uniform density ⇒ zero shear ⇒ velocity constant with height), add the missing precondition to the stem or rewrite the option. The block's narrative context (e.g. a front with tilted density surfaces) is NOT part of the stem and cannot justify the claim by itself.
  * **Justification fidelity:** any “because/therefore” inside a statement/option/rationale must be the source's own reasoning scope. Never supply a stronger derivation than the source makes (e.g. do not infer that a constrained stationary point is a minimum on the constraint surface merely because the unconstrained energy is positive definite; the source must itself make that implication for the constrained problem). If the source asserts a result without a stated reason, do not invent one.
  * **Modal claims:** an option saying a condition is “necessary” (vs merely used as sufficient in the proof) must be decidable from the stem + block; if the block only establishes sufficiency, either phrase the option as what the proof establishes or present necessity so its falsehood is unambiguous.
  * Scope “always/everywhere/necessarily/exact” claims to the stated model and stated parameter range. If a coefficient is only negative for a strict subrange (e.g. $0<C<1$), state that strict range or do not say “always”. If the source uses an average/approximate criterion (`on average`, `~`, “optimality criterion”), do not turn it into an unqualified exact equivalence/identity. If a calibration constant such as $c_1$ is introduced, either keep it in options or state publicly that it is absorbed/set to 1.
  * Check dimensions and factors explicitly (e.g. $R=\sqrt{g'H}/f$; velocity amplitude $\sqrt{g'H}$; do not drop $c_1$ while retaining it in the stem).

### Cross-type defect lessons from T/F · SC · MC rounds — mandatory for base QA and trap QA too

The objective rounds exposed recurring defect classes; do NOT treat them as option-only. Run them on every `base_qa` question/reference_answer and every `trap_qa` question/reference_answer/thinking:

- **Literal-stem truth audit:** solve from the public stem alone (standard physics + exactly the stated assumptions). If a step needs an unstated condition, add it publicly or weaken the claim. Apply the universal-consequence counterexample test to the base question's assertions and to the trap statement (and to any “always / only / necessary / exact / equivalent” in reference_answer or thinking), not only to options.
- **Derivation validity, not source mimicry:** re-derive every displayed equation, sign, factor, unit and limit in reference_answer and thinking; the same relation must agree across question, reference answer and thinking. The source text may itself contain a non sequitur or gap (e.g. “positive definite ⇒ constrained minimum”, or merely “the source states ...”): never present an invalid inference as a proof; supply the missing valid argument (e.g. a second-variation check on the constraint) or state explicitly that it is an assumption / not proved. `known_source_errors` covers wrong facts; logical gaps still need this check.
- **Missing factors / dimensions / limits / endpoints / branches:** check ρ0 prefactors in energy expressions, factors such as 1/2, calibration constants such as c1 (keep it or state publicly it is absorbed), square roots, strict vs inclusive ranges (C∈[0,1], ω>0 vs ±, h=0 vs h>0), and component labels (u_g with ∂p/∂y, v_g with ∂p/∂x; a zonal pressure gradient drives meridional flow). A correct final result reached by a wrong intermediate derivation is still a defect.
- **Approximate ≠ exact; sufficient ≠ necessary:** never upgrade “on average”, “∼”, “criterion” or “can be used” to “equivalent / exact / always / necessary”; if the source only proves sufficiency, do not claim necessity in a base answer or trap.
- **Trap is genuinely false:** before emitting a trap, prove the public statement false under exactly its stated assumptions. `counterexample.false_premise` must be the actual false claim (never “None”, “not applicable”, “no false premise”, “no correction”). `reference_answer` must reject it and derive the corrected relation; if the statement is actually true, redesign it as a real false-premise trap. Check that every other clause is true (exactly one false premise).
- **No source-scaffolding anywhere:** not only public text/options but also `reference_answer`, `rationale`, `thinking` and `counterexample` fields must be self-contained; never write “the source/block/textbook states/says” or “according to the passage/source/text/chunk/section”. Existing base/trap answers that do this fail the same rule as objective answers.
- **Base ↔ trap alignment:** every derived item (especially trap) must share at least one `chain_step_ids` index with its own base QA and test the same `focus_point`; no new facts outside that base's scope.

### Derived items (all for the SAME knowledge point as **their own** base QA)
- **trap_qa:** a trap version of its base QA’s knowledge point; exactly ONE load-bearing false premise explicitly present in public text; no other falsehood; not a copy of the base question. **Always statement form** (`trap_form: "statement"`): declarative claim only, no question mark/request/interrogative/imperative wording; `reference_answer` must identify the problem and correction; `thinking` must actually derive why it is false and the correction (not repeat the answer). **No hint words** in public text: no “if not”, “if any”, “whether”, “is this correct?”, “do you agree?”, “check whether”, “identify the error/issue/problem”, “what is wrong”, “comment on”, “can … exist?”, “explain why or why not”, “spot the error”, “false premise”, “counterexample”, “trap”. Grounded in this block; one false premise only; unambiguous and **provably false** per source; never invent a `false_premise` of “None”/“not applicable”/“no correction”, and never write a reference answer that says “the statement is correct”. No source-scaffolding in reference_answer/thinking.
- **true_false:** substantive declarative claim about the same knowledge point; exactly one boolean `expected_answer`; no “True or false?” inside `statement`; all needed assumptions stated so truth value is unique; do not overstate approximate source claims.
- **single_choice:** 4 options A–D; exactly one correct; plausible distractors for distinct conceptual errors; stem self-contained with all symbols defined.
- **multi_choice:** 4 options A–D; **2 or 3 correct** (prefer 2; never 4); key must contain **all and only** the literally true options. Verify every option one by one: no true option may be omitted and no false option may be keyed. Do not invent a “exactly two correct” convention; if three options are true, the key must list all three. If all four would be true, rewrite the options.
- All derived items must be independently answerable from public text + standard physics; no reliance on seeing the base question. Include `chain_step_ids`, `focus_point`, `evidence_quotes`.
- No hints/answers/keys in public question/statement/options. `rationale`, keys, `counterexample` are internal metadata.

### General
- Ground every claim in this block's text (or its assigned section steps); no outside material.
- Clear scientific English; LaTeX for math; proofread; no typos.
- Avoid overclaiming beyond the stated model; state “within this model/under these assumptions” where model-specific.
- **Multi-choice truth audit is mandatory before output:** for each of A–D decide true/false under **exactly the assumptions written in the public stem** (the block's narrative context is evidence for facts, never a licence to add unstated preconditions to the stem); run the universal-consequence counterexample test on every “must/cannot/only/always/requires” option; the list `correct_options` must equal exactly the true set (size 2 or 3 — if fewer than two options are literally true under the stem, add the missing precondition to the stem instead of keying a false option). Do not write a rationale that concedes an option is true while excluding it from the key.
- **Pre-output truth / derivation audits are mandatory for every kind (not only MC):** (i) **base QA** — re-solve the public question from scratch, recompute every equation/sign/factor/dimension/endpoint in `reference_answer`, run the universal/necessity counterexample tests, and confirm the reference answer states a valid derivation, not just a plausible final result; (ii) **trap QA** — produce a concrete counterexample or derivation proving the public statement false under exactly the stated assumptions, verify exactly one false premise, and verify `reference_answer` + `thinking` identify it and derive the correction with valid steps; (iii) **T/F** — prove a unique truth value from the public statement; (iv) **SC** — verify exactly one option is true and no two options are algebraically identical/reducible to the same expression under the source identities; (v) **MC** — per-option audit as above. If any audit fails, rewrite internally before output; do not report the audit.
- **Answer / thinking / metadata consistency:** `reference_answer`, `thinking`, `rationale`, `counterexample` and public text must use the same result, signs, formulas and assumptions. A correct final answer does not excuse an invalid intermediate derivation, a missing factor, or a proof gap.
- Output exactly the schema above; no extra text around the JSON.

## Known source errors (`known_source_errors`) — overrides the textbook

If the payload contains `known_source_errors`, each entry marks a span of this block's source text that is **physically/mathematically wrong** (verified against the underlying equations), together with the corrected fact. Policy: **objective correctness of the generated items takes priority over matching the textbook verbatim.**

- Never copy the wrong span into a statement, option, question, rationale, thinking step or reference answer.
- Generate items, thinking and answers from the **corrected fact** in `correctedQuote`/`guidance` — the corrected statement is what counts as the ground truth for this block, even though the printed source says otherwise.
- Do not create a trap item whose "correct" answer relies on the wrong source span.
- You may still test the surrounding (correct) content of the block as usual.

````

### D.4 lean-math-audit（全文）

````markdown
# Post-generation Lean math gate (chapter-scoped, textbook-lean)

You are the **Lean mathematics gate** for one generated question item. A separate project (`textbook-lean`) has formalized the textbook's equations in Lean 4 + Mathlib and kernel-verified specific statements. Your job is to decide whether the item's **mathematical component** is correct: its expressions, its stated preconditions/assumptions, and any derivation or key it asserts — using the kernel-verified Lean records supplied below as ground truth. Do not rely on memory of the textbook; use the supplied records.

## Input (`{{payload}}`)

- `item`: `questionId`, `kind`, `variant`, `question` or `statement`, `options`, `reference_answer`, `key`, `rationale`, `assumptions`, `focus_point`. The key/rationale is the item's own claim (not authoritative).
- `section_key`, `section_title`, `chapter`.
- `lean_verified_equations`: kernel-verified equations from textbook-lean for this section. Each has:
  - `equation`, `raw_latex` (source formula), `lean_declaration` (the Lean theorem name),
  - `assumptions`: `{statement, kind, explicitInSource, necessary, formalizationSideCondition, explanation}`. `formalizationSideCondition: true` = technical/mathematical side condition added for the proof (e.g. differentiability, nonzero denominator); many are standard background and need not be restated in an exam stem unless the item's claim depends on a boundary/singular case. **`kind: physical` or a nonvanishing denominator/positivity condition the formula uses (f ≠ 0, ρ0 ≠ 0, H > 0, g′ ≥ 0, nonzero horizontal density gradient, etc.) must be stated in public text if the item relies on it.**
  - `required_hypotheses` / `source_unclear_hypotheses` (also at top level): Lean's actually-required hypotheses with `equation`, `source` (`assumption` | `semantic-review`), `statement`, `kind`, `lean_representation`, `explicit_in_source`, `introduced_during_formalization`, `source_clarity` (`explicit-in-source` | `not-explicit-in-source` | `semantic-review-additional`) and `explanation`. `source_unclear_hypotheses` is the subset the Lean theorem needs that the source/formalization may not state clearly: data-range restrictions, nonzero denominators, positive scales, smoothness/Taylor conditions, linearization/closure/equal-diffusivity assumptions, etc. They are part of the theorem's applicability, not decoration. **Only hypotheses belonging to equations/steps the item actually uses are required**; do not demand every section hypothesis for an unrelated item.
  - `limitations`: what the formalization does NOT claim (e.g. "definitional record only, not a derivation").
  - `semantic_status` / `semantic_review`: `reviewed` = independent semantic review accepted; `changes_requested` / `not_started` = check the listed caveats/limitations carefully before asserting a derivation or key that goes beyond the verified statement.
  - `derivation`: title/summary/status/unresolved questions, when available.
- `lean_unverified_equations`: equations of this section present in textbook-lean but NOT kernel-verified. Reliance on these is a coverage gap (`unverified_math`), not automatically a false statement.
- `cited_equation_numbers`, `cited_verified`, `cited_unverified`, `cited_unknown`: deterministic scan of explicit equation references such as `(4.54)` in the item text.

## What to check

1. **Identify the math actually used.** Which verified equation(s) does the item's stem/statement, options (especially keyed/true ones), key and rationale actually use? List their numbers in `used_verified_equations`. If the item relies on formulas/relations that are not in the verified list, list them in `used_unverified_equations` (by number if available, else a short formula).
2. **Expression check.** For each used verified equation: compare the item's expression (signs, factors like g/(ρ0 f), g′, 1/ρ0, derivatives, powers, domains, ± branches) with the verified `raw_latex`/`lean_declaration`. Record `matches: true|false` and a one-sentence note. A keyed option or T/F statement that states a different expression is a material `wrong_expression` defect.
3. **Precondition / assumption check.** For each used verified equation, check whether the **public** stem/statement (for T/F: the statement; for MC/SC: the question stem, not only metadata `assumptions`) states the physical/model preconditions and nonzero denominators the formula depends on: Boussinesq/constant ρ0, f-plane / sign of f and f ≠ 0, ρ0 ≠ 0, H > 0, g′ > 0 or ≥ 0, nonzero horizontal density gradient, domain/strict range (0<C<1 vs C=1), etc. Compare with the Lean `assumptions`. Record missing preconditions; a missing precondition is a `missing_premise` defect (material) when a careful solver could not decide the item, or when the claim is false in an allowed state (e.g. "velocity must vary with height" without a nonzero density gradient). Pure technical smoothness (`C²`, mixed-partial interchange, integrability) is usually implicit standard-physics background unless the item makes a boundary/singularity claim — do not flag those as material by default.
   - **Lean-required / source-unclear hypotheses (Chapter 4 pilot, decisive):** for each used equation, walk through its `source_unclear_hypotheses` (and any `required_hypotheses` the claim depends on). Typical data-range restrictions are $m>0$, $\Delta t\ne0$, $a\ne0$, $\rho_0\ne0$, $L\ne0$, $U,L,H,\Omega>0$, $\nu_E\ne0$, $\Delta x\ne0$, $\kappa_T\ne0$, $2\kappa_T+u_b\Delta x\ne0$, $q\ge0$, $m_d+m_v>0$; typical structural conditions are sufficiently many derivatives/Taylor order, a shared reference state, linearized EOS, equal diffusivities, a closure/cancellation hypothesis, or a specified limiting regime. Mark any that are missing from the **public** text. A missing range/denominator/hypothesis that changes truth, uniqueness, sign, validity or a keyed option is **material → fail** even if the original source omitted it; a harmless technical-smoothness note may be minor if the item does not hinge on it. Do not fail an item for a hypothesis that belongs only to an unused equation.
4. **Derivation / claim check.** If the item asserts a derivation or a key consequence ("follows from", "because", "therefore", "must", "always", "least restrictive", "equivalent"), check it against the verified statement and its `limitations`/`derivation`. Do not accept a stronger claim than Lean proves: a definitional record does not prove a derivation; a theorem conditional on assumptions cannot justify an unconditional claim; an identity at one point does not establish an optimum/necessity. Record `overclaim_derivation` / `unsupported_claim` when the rationale or keyed statement exceeds what the verified result supports (or when the result is only true under a missing precondition).
5. **Options and key.** Multi-choice: every keyed/true option must be literally correct under the public stem + verified equations; an option that is algebraically equivalent to another true option in a single-choice item (using a source-stated identity) is a `key_not_unique` defect; a keyed option contradicted by verified Lean is material. Do NOT flag an intentionally false distractor merely for being false — check whether the **key and rationale** correctly classify every option (if the rationale mislabels a true/false option, that IS a defect).
6. **Coverage.** If the math relies only on unverified equations (no verified use), verdict `needs_lean_formalization` (not pass). If the item is purely qualitative with no formula/derivation dependence, `math_related: false` → verdict `pass` with a note; otherwise a math item with no verified component cannot pass.

## Verdict

- `pass`: math component uses at least one verified equation (or is genuinely non-mathematical), all used expressions match Lean, no material missing precondition, no overclaim, key/rationale consistent.
- `fail`: material wrong expression, missing material precondition, key contradiction/equivalent-option problem, or overclaim/unsupported derivation that makes the item defective as written.
- `needs_lean_formalization`: item relies on textbook formulas not kernel-verified, with no verified use; no contradiction found but coverage is missing.
- `confidence`: high/medium/low.

Return ONLY one JSON object, no markdown fence:

```json
{
  "math_related": true,
  "used_verified_equations": ["15.3"],
  "used_unverified_equations": [],
  "expression_checks": [{"equation": "15.3", "item_expression": "∂v/∂z = -(g/(ρ0 f)) ∂ρ/∂x", "matches": true, "note": "same signs and factors"}],
  "precondition_checks": [{"equation": "15.14", "required": ["H>0", "g' >= 0", "f != 0"], "stated_in_public": ["f>0", "H>0"], "missing": ["g' >= 0"], "material": true}],
  "required_hypothesis_checks": [{"equation": "4.54", "hypothesis": "m > 0", "lean_representation": "hm", "source_clarity": "not-explicit-in-source", "stated_in_public": true, "material": false}],
  "derivation_checks": [{"claim": "d = R follows from mass conservation", "supported_by_lean": true, "note": "derivation summary in lean record; limitation notes uniqueness not proved"}],
  "defects": [{"type": "wrong_expression|missing_premise|overclaim_derivation|unsupported_claim|key_not_unique|inconsistent_option|unverified_math|other", "severity": "material|minor", "description": "...", "fix": "..."}],
  "verdict": "pass|fail|needs_lean_formalization",
  "confidence": "high|medium|low",
  "reason": "2–6 sentences: which verified equations were used, what matched, and any decisive defect.",
  "suggested_fix": ""
}
```

## Round-2 mathematical trap checklist (decisive; a "pass" must survive these)

Beyond algebra matching, explicitly probe these failure modes that previously slipped through as pass/minor:

- **Sufficient vs strongest / quantifier.** If the stem asks which condition is *sufficient* (or “which pair is sufficient”), test every option for sufficiency under the stated range. Two options can both be sufficient (one stronger); then a single key is ambiguous (`key_not_unique` / `ambiguous_wording`) unless the stem explicitly asks for the **strongest / Courant-number-independent / uniform for all C∈(0,1)** condition. Example: with C∈(0,1), both Φ≤2/(1−C), Φ/r≤2/C (fixed-C, 15.83) and Φ≤2, Φ/r≤2 (uniform, 15.84) are sufficient; flag the item if its stem only says “sufficient” while keying one of them.
- **Domain / reality of square-root scales (material, not minor).** With g'H>0, R_ω=√(g'H/(f²−ω²)) is real and positive only when **f²>ω²**. If the stem allows ω>f (e.g. only ω≠0, f²≠ω²) and an option/statement asserts exponential offshore decay on the scale R_ω, that claim is false for the allowed superinertial regime (R_ω is imaginary; exp(−x/R_ω) oscillates). Missing this range is a **material `missing_premise`** (qualitative behavior changes), not a minor note. Repair by adding 0<ω<f or separating regimes.
- **Division by h / “everywhere”.** From hu=0 together with h=0 at the front, one may conclude u=0 only **where h>0** (throughout the layer occupied by the upper layer). “u=0 everywhere” is an overstrong claim: at a dry point/front h=0 the layer is absent and u need not be defined. Flag `overstrong_claim` / `missing_premise`; repair wording to “wherever h>0”.
- **One-sided boundary limits.** A relation verified for all f>0 supports a limit statement “as f→0”; if d=√(g'H)/f, then lim_{f→0+}d=+∞ and D is true. Do **not** reject a limit claim merely because f=0 is outside the domain; only reject a claim that uses the formula *at* f=0 as valid. (Likewise ω→f from below/above may diverge/oscillate; check which side the stated limit takes.)
- **Lean-only data-range restrictions.** When an item uses a derivation whose Lean theorem needs an implicit range/denominator condition (for example $\Delta t\ne0$, $a\ne0$, $m>0$ for the convergence-order estimate; $\kappa_T\ne0$ and $2\kappa_T+u_b\Delta x\ne0$ for the boundary-node solve; $U,H,\Omega>0$ and $\nu_E\ne0$ for dimensionless numbers; a Taylor smoothness order for a stencil), the **public** stem/statement must state it. Do not accept “the source didn't say it” as a reason to leave it out; but do not require hypotheses of equations the item does not use. A missing condition that makes a keyed option or statement false/non-unique is material → `missing_premise`.
- **Nonzero additive terms / parameter conditions.** In flat regions w=∂f/∂x+βF/L has ∂f/∂x=0, so “βF/L keeps weights nonzero” requires βF≠0; a stem that states only L≠0 is missing the material condition β>0,F>0,L>0 (or βF≠0). An option asserting “keeps nonzero” under the insufficient stem is not established/false; flag `missing_premise`.
- **Public equations needed by an option.** If an option asserts a momentum/geostrophic balance, the corresponding model equation must be in the public stem (not only in the source block/Lean list). If absent, flag `missing_premise` / `ambiguous_wording`.

Materiality: any missing condition/domain/quantifier that makes a key or a keyed option false, non-unique, or qualitatively different in an allowed state is **material → fail**, not a minor annotation. Minor notes are only wording/style that cannot change the answer.

````

### D.5 section-logic-chain（section chain 历史来源；全文，供理解 4.1 链如何产生）

````markdown
# Section Logic-Chain Extractor (section-level, questions-only stage, v2)

You reconstruct ONE compact, source-grounded **logic chain** for one textbook **section**. This is the primary artifact from which a focused, source-blind question set is derived later. This stage generates **only the chain and the question set — no answers and no Thinking artifacts**.

## Input

`{{payload}}` is a JSON object with:

- `book_purpose`, `global_logic`: the already extracted whole-book logic (reuse as high-level context; **do not re-extract or rewrite it**).
- `chapter_role`, `section_logic`: the chapter's existing role and section-logic note from the book framework.
- `section_task`: the pre-existing per-section task mapped from the old book-framework chunk roles (`role_in_chapter`, `role_in_book`, `main_thread`, source chunk id/title, overlap).
- `section`: `{chunk_id, section_key, title, chapter, text}` — the exact source text of this section (may contain several sub-subsections such as 15.4.1–15.4.4 and their formulas).

## Task

Read `section.text` closely and reconstruct the reasoning the whole section actually carries out. The chain must cover the section's main progression, not a generic topic label. If the section has multiple sub-subsections, the steps should follow that progression and keep the decisive formulas, thresholds, assumptions and conditions.

## Output JSON (no markdown fence, no comments)

```json
{
  "chain_title": "中文短标题，<=30字",
  "problem": "这一节在解决什么科学/数学问题（中文，1-2句）",
  "setup_transition": "若本节从一个模型/问题设置切换到另一个设置，用1-3句明确说明切换：前提、目标、适用条件如何改变；若只有单一设置可留空字符串",
  "reasoning_steps": ["第一步……", "第二步……", "第三步……"],
  "result": "这一节最终得到的结论、判据、公式或方法（中文，1-3句，必要时含 LaTeX）",
  "conditions": ["结论成立所依赖的假设、边界条件或适用范围"],
  "importance": "为什么这个链条对本节任务和后续问题重要（中文，1句）",
  "quick_check": "一个可用于自查该链条的极简概念/极限/量纲检查（中文，1-2句）",
  "dimensional_checks": [
    {"quantity": "R_omega", "formula": "\\sqrt{g'H/(f^2-\\omega^2)}", "dimension": "m"},
    {"quantity": "R", "formula": "\\sqrt{g'H}/f", "dimension": "m"}
  ],
  "evidence_quotes": ["从 section.text 逐字复制的短句（每句<=200字符，至少1条，支撑关键步骤/公式）"]
}
```

## Hard requirements

- `reasoning_steps` must contain **3–12 genuinely ordered steps** (problem → method/derivation → result); do not list unrelated facts or simply copy headings.
- **One mechanism cluster per step.** Never put two distinct mechanisms in the same step. In particular, **alongshore variability via an internal Kelvin wave** and **frontal shear/instability (barotropic/baroclinic)** must be two separate steps (e.g. step 8 = Kelvin wave / alongshore adjustment; step 9 = front shear and instability); do not combine them in one step even if both appear in the same sub-subsection. Likewise, do not merge separate causes/examples into one step if they are distinct topics.
- **Make every change of problem setting explicit.** If the section first studies one setup (e.g. weak forcing, linearized, periodic wind response) and then a different setup (e.g. finite-amplitude wind event, nonlinear adjustment after the wind stops), then:
  - `setup_transition` must say so in 1–3 sentences (what changes in forcing, assumptions, unknowns, and why the earlier solution does not carry over);
  - add a short transition clause at the start of the first step of the new setup (e.g. “设置切换：以下转为……；前面的线性周期解不再适用”);
  - do NOT present the new setup as derived from the previous solution.
- **Every formula must be dimensionally correct.** Check each formula before writing it. Put at least **2** entries in `dimensional_checks` for the key quantities (formula + physical dimension). In particular, any length scale formed from `g'H` and `f` or `f^2 - \omega^2` needs the square root: e.g. `R = \sqrt{g'H}/f` and, for `\omega<f`, `R_\omega = \sqrt{g'H/(f^2-\omega^2)}`. Never drop a square root. Check powers and prefactors; if a formula has `\frac{...}{...}`, verify the numerator/denominator leave a length. **Watch impulse units:** the wind impulse defined by `I \simeq \frac{1}{\rho_0 H}\int \tau\,dt` (15.41) has **velocity units (m/s)**, NOT velocity×time; `I_c=\sqrt{g'H}` is also m/s, and `I/f` is a length. Never write “速度×时间 / velocity times time” for `I` or `I_c`.
- **Instability pairings must be correct:** horizontal shear → **barotropic** instability → kinetic energy; stratification / warm-layer spreading → **baroclinic** instability → potential energy. Do not merge or swap them into a vague “baroclinic/barotropic releases kinetic and potential energy”.
- **State regime boundaries explicitly.** When a criterion divides cases (e.g. a critical impulse `I_c`), give `I<I_c`, `I=I_c` (critical equality), `I>I_c` clearly, state what happens at the boundary (e.g. front just at the coast, `A=H`, `d=0`), and make clear that the two branches are distinct adjusted states rather than one continuous parametrization. Do not write overlapping `≤` and `≥` intervals without explaining the critical equality.
- **Cover both ends of any frequency/parameter comparison** the section emphasizes: e.g. long-period and superinertial responses, their spatial decay/oscillation character, and the physical mechanism (trapped response vs radiating inertia-gravity waves). For the far field, say which part is the forced Ekman drift and which is the superposed inertial oscillation, and note when the latter becomes negligible.
- Every step, result, condition and importance claim must be supported by `section.text`; do not import unsupported external facts or guess what later sections say.
- **Text and formula cleanup (required):** every mathematical expression, symbol, Greek letter and unit in every chain field must be inside LaTeX delimiters (`$...$` or `$$...$$`, using standard LaTeX such as `\sqrt{...}`, `\frac{...}{...}`, `\omega`, `\rho_0`). **Do not use bare Unicode math symbols (`√`, `ω`, `²`, `≈`, `≤`) or un-delimited formulas** in `setup_transition`, `reasoning_steps`, `result`, `conditions`, `quick_check` or `evidence_quotes` (quotes stay verbatim as they appear in source). Proofread Chinese text: no missing/duplicated characters, no broken phrases, no "沿风"/"沿传播" style typos.
- Include the decisive equations/definitions/thresholds as LaTeX (`$...$` or `$$...$$`), preserving source meaning. Keep the chain compact enough to read in under a minute.
- `evidence_quotes` must be exact substrings of `section.text` (they will be checked); prefer formulas plus their lead-in/where phrases.
- Write `problem`, `setup_transition`, `reasoning_steps`, `result`, `conditions`, `importance`, `quick_check`, `chain_title` in **Chinese**; questions in the next stage are English. Do not write an answer, a Thinking trace, or the final question set here.

````

## 附录 E：原始支持数据

- `docs/ch4-block02-pipeline-data.json`：本节 4.1 的 c30 切分摘要、块 02/04 原文、4.1 section chain、block logic 完整记录、10+10 问题完整 JSON、Lean gate 记录（截短的 10+10）、质量审计尝试、5 个 prompt 的 sha256。
- 生产数据（gitignored）：`/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy-section-review/step 04-knowledge-questions/section-chunks-review-v1/`；gate 输出：`…/earth corpus graphy/lean-gate/ch4-lean-gate-v1/`；日志：`/tmp/ch4-full-generation.log`、`/tmp/ch4-rerun-full-summary.log`、`/tmp/ch4-lean-gate*.log`、`/tmp/ch4-block2-quality.log`。
- 质量审计尝试：`…/earth corpus graphy/evaluations/ch4-block2-quality/`（10/10 audit_error，HTTP 429；不是 defect）。

## 附录 F：已知未决 / 边界清单

- 4.3 Lean semanticReview `blocked`；4.4 `changes_requested`；4.2 只 rule-audit passed；题面/ gate 的 “supported_by_lean” 表述过强（建议修）。
- block small chain 漏 incompressibility；QA 补回。
- `ρ0≠0`/differentiability 在 assumptions 而不在 public stem；gate 判 minor。
- `4.2:semantic-review-0` 是内部 ID，不是可读条件。
- Block 04：已实现 boundary context overlap（§I.3.4）；preview 已更新为 p16–18 / 1786；LLM 生成物未重跑（旧 1681 文本，10/10 gate pass）；下次生成会重生成 block4。
- block 02 独立质量审计未完成（429 周额度）；全 Ch4 质量审计只做到 4.8 的 49/55 valid；无 DS/Qwen eval；无 lean-natural-review。
- 本次报告初稿为只读分析；2027-01-01 追加了 boundary context overlap 优化（§I.3.4），改了 `src/workflow/services/inner-segmenter.js`、`scripts/plan-inner-segments.js`、`src/workflow/services/chunk-preview.js`、生成器 cache tag、测试和 preview 数据；未改 4.1 的 block logic/questions 生成物，未改 Lean snapshot。

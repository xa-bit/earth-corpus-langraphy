# Chapter 3 Lean 对照与严谨性审计

**审计日期**：2026-12-31（Europe/Rome）  
**范围**：当前 GFD Chapter 3 的 section logic / block small chain / 38 个 base question（190 items）↔ `textbook-lean` 最新 `workspace` 的 Chapter 3 完整 Lean 结果。  
**数据快照**：2026-12-31 12:17 CET（semantic audit 仍在运行；见 §1）。  
**改动声明**：本轮只读 `textbook-lean`，只新增/更新本仓库文档；**没有改 Ch3 的 logic、问题、key 或评测数据**。修正清单见 §7。

## 0. 结论摘要

1. **Kernel 覆盖是完整的，但这不等于“每个公式都已从物理前提推导出来”。** Ch3 共 **48 个公式节点**（38 个编号公式 3.1–3.38 + 10 个无编号公式），**48/48 `kernel_verified`**。但：
   - 48 个主定理全部是**定义型谓词**（`gfd03_eqN … ↔ 表达式`，多为 `by rfl`）；它们保证的是“这个公式的代数骨架被正确记录”，不是“物理定律成立”或“由前文推导得到”。
   - **47/48 个节点的直接前提只有自身**；只有 (3.19) 多了一个前提 (3.1)。即“基底→公式”的跨公式边只有 **3.19 → 3.1** 一条。
   - 48 个主定理之外，只有 3 个 **helper theorem** 是真正的代数/不等式结果：(3.1) 的 `continuity_expansion_identity_3_1`、`perturbation_div_bound_3_1`，以及 (3.19) 的 `boussinesq_consequence_3_19`。
   - 48 个节点中只有 **7 个节点 / 8 条**显式假设：3.1（质量守恒第一性原理）、3.19（体积守恒近似 + 3.1 的精确摄动恒等式）、3.21/3.22/3.24（`ρ0 ≠ 0`）、3.34/3.35（`Δx ≠ 0`）。
   - Semantic review 仍在运行。12:17 快照：**25 `changes_requested` · 13 `reviewed` · 10 `not_started`**。38 个编号公式均已有结果：**13 个 semantic `reviewed`**；**24 个**有 semantic model review（其中 6 个 review verdict 为 **`blocked`**：3.14、3.25、3.28、3.29、3.34、3.38，其余 18 个为 `changes_requested`）；**3.1 目前只有 rule-audit 的 `changes_requested`**（其 helper binders 问题见 §5.4）。10 个 `not_started` 全部是无编号节点。
   因此，目前能准确说的是：**Ch3 公式级 kernel 覆盖 48/48；真正的非平凡“基底→结果”只发生在 3.1/3.19 的代数 helper 上；没有一个 Ch3 物理推导链被 Lean 作为一个跨公式定理证明。**
2. **在公式抄写、符号、分量和 objective key 层面，本轮没有发现 Ch3 与 Lean 直接冲突。** 8 个 section 的公式文本、38 个 base / 38 个 trap / 38 个 TF / 38 个 SC / 38 个 MC 的题干、选项、key 与 rationale，与 Ch3 的 48 个 Lean 定义逐项对照，未发现“Lean 说是 A、题目写成 B”的符号/因子/分量错误；(3.30) 的 `dt → dV` 校勘也在 logic/题目中被正确保留。
3. **但当前 Ch3 文本确实有需要修的严谨性缺口**，主要集中在“前提未公开/未写全”，而不是公式写错：
   - **F1（高）3.4 / (3.14) 位温链缺少理想气体前提与定义域条件**：`RT/ρ → p/ρ²` 需要 `p = ρRT` (3.7)，但 block/section 3.4 与 `c25::qb2::base2` 整组（5 items）都未列 (3.7)，也未列 `ρ > 0, T > 0, Cv ≠ 0`。
   - **F2（高）3.5 闭合把干空气 (3.7) 与含湿空气 (3.8) 混用**：`c26::qb2::base1`、`base3` 两组（10 items）和 block 3.5#2 在出现 `q` 的同时仍用 (3.7)，并写“air (or any ideal gas)”；Lean 已把 (3.7) dry / (3.8) moist 分开。
   - **F3（高）3.7 把 Boussinesq 近似写成了由 `|ρ'| ≪ ρ0` 直接“推出”的精确结果**：block 3.7#2、`c27::qb1`/`qb2` 两组（10 items）和 section 3.7 缺少显式小参数 ε 与“近似”标签。Lean 的严格版本是：3.1 的精确恒等式 + 显式假设 `div_u = 0`（(3.19) 自己就是 assumption）；`perturbation_div_bound_3_1` 给出 ε-界，而不是定理“`|ρ'|≪ρ0 ⇒ div u = 0`”。
   - **F4（中）除法的非零/正性条件不齐**：`c29::qb2` 整组（5 items）与 block/section 3.9 使用 `1/Δx_i` 但未列 `Δx_i > 0`；block 3.9#3 使用 `1/Δt_n, 1/Δx_i` 但条件未列正性；`c25::qb2::base2` 与 `c27::qb4::base2`/`qb5::base1` 使用 `Cv` 作分母但只写“constant Cv”，未写 `Cv > 0`。Lean 自己也有同样的缺口（见 §5）。
   - **F5（中）3.9 的“平均只保留 > Δx 尺度”是过强/不精确的直觉**：block 3.9#2、`c29::qb2::base1::mc` 的 keyed option D 与 rationale 把“cell average 不能恢复次网格分布”说成“只保留长于 Δx 的尺度”。单元平均不是尖锐低通滤波；“不能由平均恢复局地界面值”才是严格说法。
4. **Lean 结果对 Ch3 的最大帮助是“前提清单 + 局部精确代数”，不是整条推导链的证明。** 可直接利用：(3.1) 的精确分组恒等式与 ε-定量界、(3.21/3.22/3.24) 的 `ρ0 ≠ 0`、(3.34/3.35) 的 `Δx ≠ 0`、(3.7)/(3.8)/(3.9) 的干湿空气区分、(3.14) 的三行形式、以及 semantic review 已经列出的缺前提/域条件清单。
5. **不要直接把 Lean 的 `boussinesq_consequence_3_19`（`Dρ′/Dt = 0`）拿来做 3.7/3.26 的前提。** 它是“精确 3.1 恒等式 + 精确 `div_u = 0`”的代数后果，semantic review 已标 `changes_requested`（`happrox` 是精确等式、`dL = 0` 不在原文、小量论证未形式化）；而 (3.26) 同时写 `Dρ′/Dt = κ∇²ρ′`。两者作为普遍精确律并用会把 `Dρ′/Dt` 同时钉成 0 和非 0；当前 Ch3 没有引用 `dL = 0`，这是对的，应继续保持，除非先解决 Boussinesq 截断的语义问题。

## 1. 数据口径与快照

### 1.1 Textbook-lean 侧

- 仓库：`/Users/xsc/d/git project/textbook-lean`；commit `6905b0b`（`Book page: plain title, per-chapter stats, all-section placeholder selection ...`，2026-12-31 11:01 +0100）。该仓库审计时为 dirty（37 项，含正在进行的工作）；本轮只读。
- 数据库：`workspace/database/textbook-lean.sqlite`（read-only 读取）。
- 最新一份全量导出：`examples/gfd-combined-all-formalizations.json`（290 条 formalizations；本报告用它核对 assumption key，用 DB 核对最新 semantic 状态）。
- 相关源码：`lean/Books/Gfd/Chapter03/`（48 个文件；38 个 `Eq_3_N.lean` + 10 个 `Eq_book_gfd_..._ch03_e_*.lean`）。
- 该 DB 的 Ch3 semantic audit 仍在写入；本报告的 semantic 状态是 **2026-12-31 12:17 CET 快照**，不是最终结论。Kernel 状态是稳定的（48/48）。
- `docs/FOUNDATIONS.md` 顶部仍写“184 个 Lean 节点、176 个 kernel-verified”，其自动表来自较早的 fixture/快照（Ch3 38 个节点）。本轮不使用这两个旧总数；以当前 workspace DB 的 **Ch3 48/48** 为准。

### 1.2 当前 Ch3 结果侧

数据根：`/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy-section-review/step 04-knowledge-questions/section-chunks-review-v1/`。

| 指标 | 数量 |
|---|---:|
| sections（有 chunk 的） | 8（3.1–3.5, 3.7–3.9；3.6 是 summary，无 chunk） |
| blocks | 22 |
| block small-chain steps | 81 |
| section logic steps | 43 |
| base QA | 38 |
| counterexample（trap） | 38 |
| true/false | 38 |
| single-choice | 38 |
| multi-choice | 38 |
| **items 合计** | **190** |

分节规模（见附录 B）：3.1 2 base/10 items；3.2 4/20；3.3 5/25；3.4 3/15；3.5 5/25；3.7 10/50；3.8 3/15；3.9 6/30。

### 1.3 Lean 侧 Ch3 结构

| 指标 | 数量 / 说明 |
|---|---:|
| Ch3 equation nodes | 48 = 38 numbered + 10 unnumbered（eq011–014, 023, 025, 026, 032, 044, 047） |
| `formalization_status = kernel_verified` | 48/48 |
| Primary Lean theorem | 48，每个节点一个，均为定义型谓词/等式（`↔`，`rfl` 或纯定义展开） |
| 额外 helper theorem | 3：`continuity_expansion_identity_3_1`、`perturbation_div_bound_3_1`、`boussinesq_consequence_3_19` |
| 有显式假设的节点 | 7（3.1, 3.19, 3.21, 3.22, 3.24, 3.34, 3.35）；共 8 条 assumption |
| 非自指的直接前提 | 1 条：3.19 → 3.1 |
| 其余 47 个节点 | 直接前提只有自身（定义/谓词），没有跨公式前提 |
| semantic 状态（12:17 CET） | 25 `changes_requested` · 13 `reviewed` · 10 `not_started`（10 个无编号节点） |

### 1.4 本轮实际核对了什么

- 48 个 Ch3 Lean 节点的定理名、表达式、assumption、直接前提、helper、semantic 状态与 findings；
- Ch3 的 8 条 section logic、22 条 block logic（smallChain / conditions / result）与 190 条 items 的题面、选项、key、rationale、assumptions；
- 将 (3.1)–(3.38) 的公式/符号/指数/分量与 Lean 定义及 semantic 结论逐项对照；对 4 个“未按编号引用”的公式（3.11、3.18、3.23、3.36）也核对了其在 logic/items 中的隐式使用；
- 重点追踪：3.1 的展开恒等式与 ε-界、3.7–3.9 的压强/速度/通量/单元平均推导、3.14–3.15 的位温链、3.29 的散度定理、3.30 的 `dV` 勘误。

## 2. Lean 的“基底”实际是什么

### 2.1 只有 3.1 / 3.19 有可称为“基底→结论”的非平凡内容

**(3.1) 的基底 = 质量守恒第一性原理**（`mass_conservation_principle_3_1`，first-principle，原文显式）。主定理 `mass_conservation_definition_3_1` 只是把 `drho_dt + fx + fy + fz = 0` 记成谓词。真正有内容的是同一 `Eq_3_1.lean` 里的两个 helper：

- `continuity_expansion_identity_3_1`：在乘积法则/恒等代换的显式前提下，`w0 + s2 + dL = 0`（`w0 = ρ0 div u`, `s2 = ρ′ div u`, `dL = Dρ′/Dt` 由 hypotheses 给出）。**精确，不用 `≪`**。
- `perturbation_div_bound_3_1`：`0 < ρ0, 0 ≤ ε < 1, |ρ′| ≤ ε ρ0` 与上述精确恒等式给出  
  `|div u| ≤ |Dρ′/Dt| / (ρ0 (1 − ε))`。  
  交换/比较的是“散度相对于密度的物质变化”，不是“`|ρ′|≪ρ0 ⇒ div u=0`”的定理。

**(3.19) 的基底 = (3.1) 的精确恒等式 + 显式体积守恒近似**：

- `boussinesq_volume_conservation_3_19`（approximation；`happrox: div_u = 0` 是**假设**，不是从 `≪` 推出的结论）；
- `source_premise_identity_3_1`（精确摄动恒等式）。
- `boussinesq_consequence_3_19`：`hident + hw0 + hs2 + happrox` → `dL = 0`。这个结论在代数上成立，但 semantic reviewer 已指出：`dL = 0` 不在原文对应句子中，`happrox` 是精确等式，未保留截断/误差结构，Boussinesq 的 `|ρ′| ≪ ρ0` 论证未被形式化。

### 2.2 其余 47 个节点：没有“从基底推导”的跨公式定理

48 个 primary theorem 中除上述 helper 外都是定义型谓词：`gfd03_eqN ... ↔ <代数等式>`，证明 `rfl`（或定义展开）。例如：

- 3.2/3.3/3.4：`x/y/z_momentum_definition_3_2/3_3/3_4` — 只把 (3.2)–(3.4) 的左/右端记成等式；没有从牛顿第二定律或旋转坐标变换推导它们的 Lean 定理。
- 3.10–3.15：`internal_energy_balance_definition_3_10`、`temperature_equation_definition_3_11/3_12`、`potential_temperature_definition_3_13`、`potential_temperature_equation_definition_3_14`、`adiabatic_potential_temperature_definition_3_15` — 全部是定义/谓词；3.14 是把三行等式写成**合取**，不是证明三行等价；3.15 只是定义 `dthetadt = 0`，没有 `k_T = 0` 条件。
- 3.21/3.22/3.24：`x/y/z_momentum_primitive_definition_3_21/22/24` — 定义了约化后的公式；没有从 (3.2)–(3.4)、Boussinesq 近似、湍流封闭推导它们的定理。
- 3.28/3.29/3.30：全部定义型；其中 **3.29 `divergence_theorem_definition_3_29` 只是 `intdiv ↔ intflux`**，不是把散度定理证成定理；它没有向量场、体积、边界面、法向、积分。
- 3.33–3.38：把积分、时间平均通量、cell average、守恒更新都写成标量等式；没有积分定理、求和抵消或离散格式的 theorem。

因此，**“每个公式都有对应的前提条件基底”在形式上为真（每个节点都有定义/少量 assumption），但“一个公式从基底推导而来的 Lean 保障”目前只在 3.1/3.19 的 helper 层面成立；不能据此说整个 Ch3 的物理推导链有 Lean 保障。** 更准确的表述是：**48/48 公式级 kernel 覆盖 + 3 个 helper 的代数保障**。

### 2.3 显式假设的完整清单（DB `assumptions` / `equation_assumptions`）

| 公式 | assumption key | 类型 | 作用 |
|---|---|---|---|
| 3.1 | `mass_conservation_principle_3_1` | first-principle | 直接采用质量守恒（不推导它） |
| 3.19 | `boussinesq_volume_conservation_3_19` | approximation | 显式采用 `div u = 0` |
| 3.19 | `source_premise_identity_3_1` | source-premise | 使用 (3.1) 的精确摄动恒等式 |
| 3.21 | `nonzero_reference_density_3_21` | mathematical | `ρ0 ≠ 0` |
| 3.22 | `nonzero_reference_density_3_22` | mathematical | `ρ0 ≠ 0` |
| 3.24 | `nonzero_reference_density_3_24` | mathematical | `ρ0 ≠ 0` |
| 3.34 | `nonzero_cell_width_3_34` | mathematical | `dx ≠ 0` |
| 3.35 | `nonzero_cell_width_3_35` | mathematical | `dx ≠ 0` |

另外，`perturbation_div_bound_3_1` 的参数中包含 `0 < ρ0`、`0 ≤ ε < 1`、`|ρ′| ≤ ε ρ0`；这些是 theorem 的显式参数/前提，但**没有**进入 `assumptions` 表。3.1 的 helper 还使用 `hsum1/hw0/hs2/h4/h5` 这些代数定义/恒等代换前提；它们是证明条件，不是物理假设。

**注意**：`3.34/3.35` 只写 `dx ≠ 0`，不是几何上更强的 `dx > 0`；semantic review (3.34) 已指出这一点。`3.36/3.37/3.38` 甚至没有 `dt ≠ 0` / `dx ≠ 0` 的 Lean 假设，而其表达式使用除法/时间步（见 §5）。

### 2.4 Semantic review 当前给出的关键信号

12:17 快照（完整 findings 在 DB `semantic_reviews`；下面只摘录与 Ch3 逻辑/问题相关的部分）：

- **3.14 review `blocked`**：三行等式只是 `rfl` 的合取；没有 `ρ/Cv/T` 正性、没有跨式关系（如 3.11 与热传导形式之间的换算）、没有原文的物理解释链条。
- **3.15 `changes_requested`**：没有 `k_T` 为零/可忽略的条件；把 `zero or negligible` 直接变成 `dthetadt = 0` 的精确谓词。
- **3.19 `changes_requested`**：`happrox` 是精确 `div_u=0`；`dL=0` 是额外精确结论；“小量→体积守恒”的论证未形式化。
- **3.29 review `blocked`**：`rfl` 只展开 `gfd03_eq29`，**不证明散度定理**。
- **3.25 review `blocked` / 3.26 `changes_requested`**：缺少 `κ_T = k_T/(ρ0 Cv)` 的定义、`κS = κT`、湍流/涡扩散假设、`κ>0` 等模型前提；仅标量骨架。
- **3.27–3.28/3.31–3.34/3.36–3.38**：字段/导数/Laplacian/积分均被标量替代；3.34 的 dx 只 `≠0` 不 `>0`，intT 为任意实数；3.36 的 `dtn` 无正性；3.37 的 `dx` 无 `≠0` 且把差分压缩成单个 `dTbar`；3.38 `blocked`，积分守恒被抹成标量等式。
- **3.2、3.3、3.4、3.10、3.12、3.17、3.20–3.24、3.30、3.35 semantic `reviewed`**：semantic reviewer 也明确说这些是定义型记录、不是物理定理或推导；3.30 的 `dintTdt + flux=0` 是标量抽象，不等于积分定理。
- **3.1**：目前 `changes_requested` 来自 `rule-audit-v1`（说 helper 的 source parameters 不在主定理 binders 中）。`Eq_3_1.lean` 中 helper theorem 的 binders 实际包含这些参数；这看起来是 rule-audit 的机械误报，需 textbook-lean 侧复核（semantic model review 在快照时尚未到 3.1）。

## 3. 逐节对照

| 节 | Lean 节点（编号） | Lean 的“基底” | 当前 Ch3 logic/questions | 对照结论 |
|---|---|---|---|---|
| 3.1 | (3.1) + 2 helpers | 质量守恒第一性原理；精确分组恒等式；ε-界 | continuity + 分量 + Cartesian/忽略曲率；base/TF/SC/MC 与 (3.1) 一致 | **公式一致，无缺陷**；没有 Lean 的 Reynolds 输运推导（原文亦不推导），3.1 应继续称第一性原理 |
| 3.2 | (3.2)–(3.4) | 三个定义型谓词；无 assumption | Newton→分量→Coriolis/应力/有效重力；base/TF/SC/MC 公式与 Lean 一致 | 公式一致；**无 Lean 推导**（semantic 3.2 明确是 definitional record）；f-plane/常 f 未在公开 assumptions 中说明（见 §4.6） |
| 3.3 | (3.6)–(3.9) | 定义型谓词；无 assumption | 纯水/海水/干空气/湿空气状态方程、q 定义；公式一致 | 公式一致；3.5 闭合中的 dry/moist 混用见 F2 |
| 3.4 | (3.10)–(3.15) + e,Cv,Q,W,Laplacian | 定义型谓词；3.14 三个合取；3.15 无条件 `dθ/dt=0` | 第一定律→3.11→3.12→3.14→3.15 的推导链 | **F1：3.14 缺 `p=ρRT` 与非零/正性条件**；3.11/3.13/3.14/3.15 semantic 均为 changes/blocked；3.15 的 `k_T` 条件我们写了、Lean 没写 |
| 3.5 | (3.16)–(3.17) | 两个定义型谓词；无 assumption | 盐/湿方程、七变量七方程闭合 | 公式一致；**F2：air closure 用 3.7 + q，缺 dry/moist 区分** |
| 3.6 | summary，无 chunk | 无单独 section logic | 3.5 block2 覆盖闭合；3.6 不单独审计 | 无独立 logic 可审；闭合问题并入 3.5 |
| 3.7 | (3.18)–(3.26) + e023/e025/e026；helpers 3.1/3.19 | 3.18/3.21/3.22/3.24/3.34/3.35 的极少量 assumption；其余定义/ε-界 | 密度分解→Boussinesq 约化→约化动量→能量/密度方程 | **F3：近似表述/缺 ε**；3.19、3.25、3.26 semantic changes；物理前提（κS=κT、湍流、线性 EOS 等）**我们 logic 有、Lean 没有**；不要引入 `Dρ′/Dt=0`（§5.3） |
| 3.8 | (3.27)–(3.32) + e032 | 定义型；3.29 只是标量恒等；3.30 是标量 | 3.27→3.28（用 3.19）→3.30（用 3.29）→通量 q | 公式一致；**没有 Lean 的散度定理/积分推导**；3.29 blocked；3.30 的 `dV` 勘误在 logic 中正确，但 Lean 不编码该积分 |
| 3.9 | (3.33)–(3.38) + e044/e047 | 标量定义型；3.34/3.35 仅 `dx≠0`；3.37 无 `dx≠0`；3.36 无 `dtn≠0` | 单元积分→cell average→时间平均→离散 update→求和→全局 budget | 公式一致；**F4：Δx/Δt 正性未齐**；**F5：平均尺度说法过强**；3.36–3.38 changes/blocked；无 Lean 的积分/离散证明 |

定位说明：Ch3 未被按编号引用的 4 个编号公式是 3.11、3.18、3.23、3.36；它们在 logic/items 中以公式形式出现（3.11 的中间式、3.18 的密度分解、3.23 的压强分解、3.36 的时间平均通量）。所有按编号引用到的 3.x 都在 Lean 中有节点。

## 4. 当前 Ch3 文本的具体严谨性发现

> 下面所有 item id 均指 `Introduction to Geophysical Fluid Dynamics::<suffix>`；例如 `c25::qb2::base2` 的完整 id 前缀是 `Introduction to Geophysical Fluid Dynamics::`。除特别说明外，每组的 5 个后缀是 `base` / `base::trap` / `base::tf` / `base::sc` / `base::mc`（按实际 `base1`/`base2` 编号）。

### F1（高）3.4 / (3.14)：位温链缺少理想气体前提与定义域条件

**当前文本**：block 3.4#2 step 2（也是 section 3.4 step 3）从 `θ = T(ρ0/ρ)^{R/Cv}` 出发写到
`Cv dθ/dt = (θ/T)(Cv dT/dt − (p/ρ²)dρ/dt)`。
由 θ 定义直接求导得到的是 `Cv dθ/dt = (θ/T)(Cv dT/dt − (R T/ρ)dρ/dt)`；把它改写成 `p/ρ²` 形式必须用 **`p = ρ R T` (3.7)**。当前 block 3.4#2/section 3.4 的 conditions、`c25::qb2::base2` 整组的 assumptions（5 items）都没有列 (3.7)，也没有列 `ρ > 0, T > 0, Cv ≠ 0`。base 2 的 assumptions 只列 `e=CvT`、`Q`、连续性、水近似不可压、θ 定义与 `kT=0` 条件。题目里“air”提供了物理语境，但不等于一个已公开的前提。

**Lean 对照**：

- `Eq_3_14.lean` 把三行等式写成一个 **conjunction**（`gfd03_eq14 ↔ 三式合取`），证明 `rfl`；它没有证明三式之间的等价，也没有 `p=ρRT`、`ρ>0`、`Cv≠0`、`T>0`、字段/导数语义。
- Semantic review：3.14 **`blocked`**（“definitional unfolding… does not assert the three physical equations”；“no positivity or nonzero restrictions”）；3.13、3.11 也 `changes_requested`，明确缺正性/非零条件。
- 3.15 的 `dθ/dt=0` 在 Lean 中是**无条件**定义，不带 `k_T=0` / 可忽略条件；我们的 logic 写了 `kT=0 或可忽略`，这一点比 Lean 更完整（但因此在“Lean 保障”口径下，3.15 不能被当作已证明条件定理）。

**结论/建议**：这是当前 Ch3 最实质的缺前提问题。给 3.4 的 block/section 与 `c25::qb2::base2` 整组加：`空气为理想气体：p=ρRT (3.7)，R 常数`；`ρ>0, T>0, ρ0>0, Cv>0`；在 block step 2 写出 `RT/ρ = p/ρ²` 的替换依据。3.14 的“三式依次化为”应改为“在 3.7 与上述定义域条件下”。无需改任何 key；若补进 assumptions，需同步 `block-logic`、`section-logic` 与 item 的 `assumptions`。

### F2（高）3.5：干空气 (3.7) 与含湿空气 (3.8) 混用

**当前文本**：

- block 3.5#2 step 0：“For air (or any ideal gas), identify the seven variables `(u,v,w,p,ρ,T,q)` … the equation of state (3.7) … humidity equation (3.17)”；conditions 也写 “air or any ideal gas … uses (3.7)”。
- `c26::qb2::base1`（5 items）与 `c26::qb2::base3`（5 items）继续以 (3.7) + q 计七变量七方程；base 1 覆盖 “air (or any ideal gas)”。
- 这忠实复述了源书 §3.6 的写法（原文确实如此），但 **Lean 现在已有 (3.8) moist-air**：`ρ = p/[RT(1+0.608q)]`，以及 (3.9) `q = m_v/(m_d+m_v)`；`c24::qb2::base1` 自己就证明了 `q→0` 时 (3.8) 退化为 (3.7)。

**Lean 对照**：3.7 `ideal_gas_definition_3_7` 与 3.8 `moist_ideal_gas_definition_3_8` 是两个不同谓词；3.9 定义 q。**带 q 的湿空气闭合应使用 (3.8)**；只有在干空气 `q=0` 或把湿度当被动标量且忽略其对密度影响时，才回到 (3.7)。并且“any ideal gas”本身没有“比湿 q”这个变量，措辞不成立。

**结论/建议**：把 3.5 block2、section 3.5、`c26::qb2::base1`、`base3` 两组按两种情况写清：

- dry air / `q=0`：变量 `(u,v,w,p,ρ,T)`，状态方程 (3.7)；
- moist air / `q` 为变量：变量 `(u,v,w,p,ρ,T,q)`，状态方程 (3.8)；`q→0` 时回到 (3.7)；
- 若要沿用源书“air or any ideal gas”的表述，应改成“dry air / ideal gas with a passive humidity variable”，并注明 (3.8) 的 moist 版本。

七变量七方程的**计数结论不变**；不需要改 key。此处属于“源书简化 + 题目原样继承”，但现在 Lean 分开形式化后，正是应该修正的点。

### F3（高）3.7：Boussinesq 近似被表述为由 `|ρ'|≪ρ0` 直接推出

**当前文本**：

- block 3.7#2 step 1–2：“利用…相对变化不大于速度场相对变化，判断第三组…；因 `|ρ'|≪ρ0`，第二组…；因此只保留第一组项，得到 `div u=0`，即质量守恒退化为体积守恒。”
- section 3.7 step 1 同一说法；conditions 只写 `|ρ'|≪ρ0` 与相对变化关系。
- `c27::qb1`（5 items）把 `|ρ'|≪ρ0` 当作观测小量；`c27::qb2`（5 items）要求“expand continuity… derive resulting equation… sound waves eliminated”。
- block 3.7#2 result 还说“该化简的隐含后果是消除了依赖压缩性传播的声波”。

**Lean 对照**：

- `continuity_expansion_identity_3_1` 只证明**精确重新分组**：`w0 + s2 + dL = 0`，不丢项；
- `perturbation_div_bound_3_1` 在显式 `0<ρ0, 0≤ε<1, |ρ'|≤ερ0` 下给出**界** `|div u| ≤ |Dρ′/Dt|/(ρ0(1−ε))`；它没有证明 `div u=0`；
- `boussinesq_consequence_3_19` 的 `happrox : div_u = 0` 是**假设**；semantic review 3.19 明确：小量论证 `|ρ′|≪ρ0` 未被形式化，`happrox` 是精确等式，截断/误差结构未保留。
- 3.18 Lean 将 `≪` 替换为 `0<ε<1 ∧ |ρ'|≤ερ0`，但 semantic review 3.18 又指出：ε 可任意接近 1，且没有存在量词要求 ε 足够小；因此这也不是对“≪”的完整语义编码。

**结论/建议**：这是 Ch3 逻辑链的中心缺口。至少：

1. 把 block 3.7#2、section 3.7 和 `c27::qb2` 的表述改成“**Boussinesq 近似/闭合假设**”：在显式小参数 `0<ε<1`、`|ρ'|≤ερ0` 与相对变化条件下，断言/采用 `div u=0`；不要写成由质量守恒精确推得；
2. 在 block/section assumptions 与 `c27::qb1`/`qb2` 的公开 assumptions 中写入 ε 或明确的“小参数”条件；可引用 `perturbation_div_bound_3_1` 的界作为定量支撑；
3. “mass conservation becomes volume conservation”“eliminates sound waves” 改为“Boussinesq approximation replaces mass conservation by a volume constraint and filters compressible sound modes”；
4. **不要**把 §5.3 的 `Dρ′/Dt=0` 加进这条链，除非先处理其与 (3.26) 的张力。

### F4（中）除法的非零/正性条件不齐

**当前文本中的具体缺口**：

- `c29::qb2` 整组（5 items：base / trap / tf / sc / mc）及 `c29::qb2` 的 base 题面使用 `1/Δx_i`，但 assumptions 只写“cell width Δx_i”/“exact integration over width Δx_i”，**没有 `Δx_i > 0` 或 `Δx_i ≠ 0`**；block 3.9#1 的 conditions 同样只写 width；section 3.9 的 conditions 也没有正性/非零。
- block 3.9#3 的时间积分式使用 `1/Δt_n`、`1/Δx_i`，conditions 只说 “with Δt_n denoting that interval's length”，没有 `Δt_n > 0`、`Δx_i > 0`；section 3.9 的 conditions 也没有。
- `c25::qb2::base2` 整组使用 `R/C_v`、`θ/T`、`ρ0/ρ` 等，但 assumptions 只写 “constant Cv and ρ0”，没有 `ρ>0, T>0, Cv>0`。
- `c27::qb4::base2` 与 `c27::qb5::base1` 两组（共 10 items）定义 `κT = kT/(ρ0 Cv)`，只写 “constant kT and Cv”，没有 `Cv > 0`（部分写 `ρ0 > 0`，已有）。
- `c24::qb1::base3`（干空气理想气体）与 `c24::qb2::base1`（湿空气 + q）两组（10 items）使用 `ρ=p/(RT)` / `ρ=p/[RT(1+0.608q)]` 与 `q=m_v/(m_d+m_v)`；assumptions 未显式写 `R>0, T>0`、`q≥0`、`m_d≥0, m_v≥0, m_d+m_v>0`。`R=287` 与 “absolute temperature” 给了物理语境，q 也说明是质量比，但 formal domain 仍缺。Semantic 3.7/3.8/3.9 均为 `changes_requested`。

**Lean 对照**：

- **有**的：3.21/3.22/3.24 的 `ρ0 ≠ 0`；3.34/3.35 的 `dx ≠ 0`；3.1 ε-界 helper 的 `0<ρ0` / `0≤ε<1`。
- **没有**的：3.11 的 `ρ ≠ 0`（`kT/ρ`, `p/ρ²`）；3.13/3.14 的 `ρ, T, Cv` 正性/非零；3.36 的 `dtn ≠ 0/ > 0`；3.37 的 `dx ≠ 0`（却使用 `/dx`）；3.38 无积分/网格条件；3.7 的 `R,T>0`；3.8 的 `R,T>0, q≥0`；3.9 的 `m_d+m_v>0`。Semantic review 对 3.11、3.13、3.14、3.36、3.37 都专门点了这些缺口；3.34 还指出只有 `dx≠0`、没有几何 `dx>0`。
- 3.34/3.35 semantic 3.35 `reviewed` 说明 `dx≠0` 已显式记录，且“physical positivity is not separately encoded”。

**结论/建议**：在所有使用除法的公开 assumptions 中写入 `ρ>0, T>0, ρ0>0, Cv>0`，并给 `Δx_i>0` / `Δt_n>0`；3.7/3.8/3.9 补 `R>0, T>0, q≥0, m_d+m_v>0`；block 3.9#1/#3 与 section 3.9 的 conditions 同步。不要只依赖“constant Cv”或“cell width”这样的物理语境。修 `c29::qb2` 时不需改 key。

### F5（中）3.9 的“平均只保留 > Δx 的尺度”过强

**当前文本**：

- block 3.9#2 step 3：“only averages over scales Δx_i are retained”；condition：“Only information at scales longer than Δx_i is retained after spatial averaging”；result：“the averaging also eliminates spatial scales shorter than Δx_i”。
- `c29::qb2::base1::mc` keyed option **D**：“Spatial averaging over Δx_i retains only information at scales longer than Δx_i…”；rationale 也写 “eliminates information at scales shorter than Δx_i”。
- base QA `c29::qb2::base` 的 answer/rationale 中有相同直觉（“what information has been lost”）。

**问题**：一个 cell average 是 `1/Δx ∫ T dx`，它不能恢复次网格分布/界面处温度或通量；但“只保留 > Δx 的尺度”是低通滤波器的语言，并不精确成立：任意短尺度分量在 cell 上仍可能有非零平均；反过来不同 subcell 场可以给出相同的 cell average。严格可说：**cell average 丢失了确定 cell 内分布与界面值所需的次网格信息；必须引入 closure/近似**。Lean 的 3.34 只把 `Tbar = intT / dx` 作为标量定义；没有“滤波/尺度保留”定理；semantic 3.34 还指出 `intT` 是任意实数、没有积分/几何/温度场。

**建议**：把上述表述改为“cell average 不能确定次网格分布与界面通量”（block 3.9#2 的 result/condition、`c29::qb2` MC option D/rationale、对应 base answer）。选项 D 仍可为正确选项（key D 不改），但文字要精确化。

### F6（低/待确认）其他未公开的物理/数学语境

- **f-plane / 常 f、f\***：`c23::qb1` / `qb2` 的 assumptions 只写 `f=2Ω sinφ`、`f*=2Ω cosφ` 与坐标轴方向；没有“在参考纬度上 f、f* 视为常数”的局部切平面条件。Lean 3.2–3.4 也只把 f、f* 当任意实数，没有 f-plane assumption。源书在 §3.2 的公式上下文默认了局部 Cartesian 近似；如果前文已经声明，请在 Ch3 items 的 assumptions 里显式带上；否则 (3.2)–(3.4) 未包含 `β` 项会使“f 随纬度变化”的读法不成立。建议低优先级补一句“固定参考纬度/常数 f-plane”。
- **`g` 常数**（3.23 的 `p0 = P0 − ρ0 g z` 用常数 g）；**μ、kT、Cv 常数**（在应力/扩散项中提在导数外）；我们的题目多数写了 Newtonian/constant，但没有统一写入所有 assumptions；Lean 也仅把它们当 scalar 参数。可在统一的物理前提清单中列出。
- `3.8` 的“`1+0.608q` 无量纲且只依赖 q”c24 qb2 base1 已写；与 Lean 3.8/3.9 形式一致；但质量/正性条件见 F4。

## 5. 覆盖边界：Lean 不能为哪些 Ch3 逻辑步骤背书

### 5.1 47/48 个节点是“定义型”；推导链不是 Lean 定理

| 当前 Ch3 逻辑步骤（示例） | 当前写法 | Lean 实际记录 | 能称“Lean 保障”吗 |
|---|---|---|---|
| 3.2：Newton 第二定律 + 旋转→(3.2)–(3.4) | block 3.2#1、section 3.2 | 3.2–3.4 `rfl` 定义；semantic 3.2 明说 definitional record，不是物理定理 | **否**；只能核对公式 |
| 3.4：第一定律→(3.11)→(3.12) | section 3.4、block 3.4#1/#2 | 3.10–3.12 定义型；3.11 semantic 要求 `ρ≠0` / `d𝔳/dt` 关系，3.12 明确不是 continuity 推导 | **否**（公式级核对 only） |
| 3.4：(3.12)+θ→(3.14) | block 3.4#2 step 2 | 3.14 三个合取 + `rfl`；semantic **blocked** | **否**（尤其缺 p=ρRT/正性，见 F1） |
| 3.7：(3.1)→(3.19) | block 3.7#2、section 3.7 | 3.1 精确 identity + 3.19 `happrox`；无“由 ≪ 推出 div u=0”的定理 | **部分**：3.1 identity 有；div u=0 是 assumption |
| 3.7：(3.2)–(3.4)→(3.21)/(3.22)/(3.24) | section 3.7、block 3.7#3/#4 | 3.21/22/24 定义型；semantic 3.21/22/24 明说未包含 Boussinesq/turbulent closure 推导 | **否** |
| 3.7：(3.12)→(3.25)/(3.26) | section 3.7、block 3.7#5/#6 | 3.25/3.26 定义型；semantic 要求 `κT` 定义、κS=κT、湍流/涡扩散、线性 EOS 等（changes_requested） | **否**；物理前提反而在我们的 logic 里更全 |
| 3.8：(3.27)+(3.19)→(3.28) | block 3.8#1 | 3.27/3.28 均为标量定义；无 Boussinesq/乘积法则推导 | **否** |
| 3.8：(3.28)+Gauss→(3.30) | block 3.8#2 | 3.29 只是 `intdiv=intflux`（blocked），3.30 标量抽象（reviewed）；不证明积分/散度定理 | **否**；连 3.29 的名称都可能误导 |
| 3.9：(3.30)→(3.33)/(3.35)/(3.37) | section 3.9、block 3.9#1/#3 | 3.33/3.35/3.37 标量定义；3.36/3.37/3.38 changes/blocked；无积分/求和定理 | **否**；只有代数骨架 |
| 3.9：(3.37)→(3.38) | block 3.9#4/#5 | 3.38 `rfl` 标量 `dintdt = qL − qR`，semantic blocked | **否** |

**唯一真正有“基底→结果”内容的是**：

- 3.1 的 `continuity_expansion_identity_3_1`（精确 regrouping）；
- 3.1 的 `perturbation_div_bound_3_1`（显式 ε 界）；
- 3.19 的 `boussinesq_consequence_3_19`（但见 §5.3；它是“精确 identity + 精确体验假设”的代数结果，semantic changes_requested）。

### 5.2 术语上要区分三种“通过”

- **kernel_verified**：Lean 内核接受定理的证明项。对 48 个主定理，它只证明“谓词定义 ↔ 代数恒等式”（几乎总是 `rfl`），**不是**物理推导。
- **semantic reviewed**：semantic reviewer 认为 Lean 陈述在声明限制下与原文表达式相符。到 12:17 快照，Ch3 仍有 10 个 not_started（全部为无编号节点），25 个 changes_requested；而且“passed”也不等于“推导已证明”（如 3.30 passed 是标量抽象通过）。
- **derivation guarantee**：只有当 Lean 有从前提节点到结论节点的 theorem/lemma 时才能说。Ch3 只有 3.1/3.19 helper 达到这个级别；**没有一条 Ch3 物理推导链（3.2→3.21、3.10→3.14、3.28→3.30、3.33→3.38 等）是 Lean theorem**。

### 5.3 `boussinesq_consequence_3_19` 的 `Dρ′/Dt = 0`：不要直接搬进 Ch3

- Lean 定理：`hident : w0 + s2 + dL = 0`、`hw0 : w0 = rho0 * div_u`、`hs2 : s2 = rho_p * div_u`、`happrox : div_u = 0` → `dL = 0`（其中 `dL = Dρ′/Dt`）。
- 这与 (3.26) `Dρ′/Dt = κ∇²ρ′` 作为**普遍精确律**不能同时成立（`κ>0`、非调和 ρ′ 时）；semantic 3.19 已指出 `dL=0` 不是原文该句的内容、`happrox` 是精确等式、截断误差结构未表示。
- 物理解释：Boussinesq 近似把质量守恒“替换”为体积约束，同时在浮力/能量方程里保留密度扰动；精确 3.1 恒等式与 `div_u=0` 的严格组合会额外强迫 `Dρ′/Dt=0`，这不是标准 Boussinesq 截断的自洽精确后果。**在 Lean 把近似/误差项形式化之前，不要把它作为 Ch3 的前提或结论**。
- 当前 Ch3 的 section/block/items **没有引用** `Dρ′/Dt=0`（这是正确的）；F3 的建议只使用 `perturbation_div_bound_3_1` 和显式近似。

### 5.4 3.1 的 rule-audit 状态不是物理失败

3.1 在 12:17 快照为 `changes_requested`，但唯一 review 是 `rule-audit-v1`，finding 是“Expected source parameters are not explicit Lean binders: w0, s2, dL, drhp, fp, rho0, rho_p, div_u, h31, hsum1, hw0, hs2, h4, h5”。`Eq_3_1.lean` 里的 `continuity_expansion_identity_3_1` 和 `perturbation_div_bound_3_1` 实际都有显式 binders；这条像是 rule-audit 对 helper 与主定理的机械匹配问题，应反馈给 textbook-lean 复核，不应据此说 3.1 数学有错。语义模型 review 到快照时尚未到 3.1。

## 6. Lean 结果如何实际帮助 Ch3

1. **前提清单（直接可落地）**：把 3.21/3.22/3.24 的 `ρ0 ≠ 0`、3.34/3.35 的 `Δx ≠ 0` 转成 Ch3 block/section/item 的公开 assumptions；把 `ρ0>0, 0≤ε<1, |ρ′|≤ερ0` 用作 3.7 小量条件的模板；给 3.36–3.38 补 `Δt>0, Δx>0`。
2. **3.1 的精确恒等式 + ε-界**：在 block 3.7#2 可以写出精确分组 `w0+s2+dL=0`，并用 `perturbation_div_bound_3_1` 说明 `|div u|` 受 `|Dρ′/Dt|/(ρ0(1−ε))` 控制；这比现在的纯量级论证更严谨。不要把它误写成 `div u=0` 的证明。
3. **干/湿空气 EOS**：3.7/3.8/3.9 是现成依据，修 F2 的成本很低。
4. **3.14 的三种形式**：可用于统一题目/说明里的 `Cv dθ/dt`、`(θ/T)`、`ρ Cv dθ/dt` 形式；但必须补 `p=ρRT` 与正性，且 Lean 的 3.14 自身 semantic 仍 blocked。
5. **semantic review 作为 QA 清单**：25 个 changes_requested 的 findings 已经逐条列了“缺 `ρ≠0`、缺 `dtn>0`、缺 κS=κT、标量抽象不够、3.29 不是定理、3.19 的 `dL=0`”等，可直接转成 Ch3 items 的 assumptions/门禁规则（不用等 Lean 全部修好）。
6. **门禁重跑**：当前 `data/lean/gfd-textbook-lean-snapshot.json` 是旧的 514-node 导出，不包含本次 48/48 Ch3 状态；若要跑 Ch3 Lean gate，应先从 `workspace` 重新导出，再让 `scripts/lean-verify-block-questions.js` 用新的 snapshot 检查。**本轮未改 snapshot / 数据，不声称 gate 已跑。**
7. **不能用 Lean 做的**：证明物理定律（第一性原理仍是 assumption）、证明近似的大小条件、证明字段/可微性/积分定理、替代语义审查；这些要明确写“source derivation”/“modeling assumption”，不要写“Lean-proved”。

## 7. 建议的最小修正清单（本轮未改数据）

| 优先级 | 位置（Ch3 数据 / docs） | 修改 | 依据 |
|---|---|---|---|
| **P1** | `c25::qb2::base2` 整组 5 items；block 3.4#2；section 3.4 | 加 `p=ρRT` (3.7)、`ρ>0, T>0, ρ0>0, Cv>0`；block step 2 写清 `RT/ρ = p/ρ²` 的替换；把“依次化为”改成“在 3.7 与定义域条件下” | F1；Lean 3.14 blocked；semantic 3.13/3.14 |
| **P1** | `c26::qb2::base1`、`base3` 两组 10 items；block 3.5#2；section 3.5 | dry air/`q=0` 用 (3.7)；moist air/`q` 为变量用 (3.8)+(3.9)；把“air (or any ideal gas)”改成明确区分；七变量七方程计数不变 | F2；Lean 3.7/3.8/3.9 分别定义 |
| **P1** | `c27::qb1`、`qb2` 两组 10 items；block 3.7#1/#2；section 3.7 | 写明“Boussinesq 近似/闭合假设”；加显式 ε（`0<ε<1, |ρ′|≤ερ0`）；可引用 `perturbation_div_bound_3_1`；改“mass conservation becomes volume conservation/eliminates sound waves”为近似措辞 | F3；Lean 3.19 changes；3.1 helpers |
| **P2** | `c29::qb2` 整组 5 items；block 3.9#1/#3；section 3.9 | 公开 `Δx_i>0`（`c29::qb2`）与 `Δt_n>0`（block 3.9#3）；block/section conditions 同步；不要只写“width” | F4；Lean 3.34/3.35 已显式 `dx≠0`；3.36/3.37 semantic |
| **P2** | block 3.9#2；`c29::qb2::base1::mc` option D/rationale；`c29::qb2::base` answer | 把“只保留 >Δx 尺度/消除短于 Δx 尺度”改为“cell average 不能确定次网格分布与界面通量”；key D 可保留 | F5；Lean 3.34 仅标量平均 |
| **P2** | `c27::qb4::base2`、`qb5::base1` 两组 10 items；`c25::qb2::base2` 组 | 在定义 `κT = kT/(ρ0Cv)` 或使用 `R/Cv` 处补 `Cv>0`；补 `ρ0>0`、`ρ>0`、`T>0`（已在其他组有的保持） | F4；3.11/3.13/3.14/3.25 semantic |
| **P3** | `c24::qb1::base3`、`c24::qb2::base1` 两组 10 items | 3.7/3.8 补 `R>0, T>0`（湿空气再 `q≥0`）；3.9 补 `m_d,m_v≥0, m_d+m_v>0`、`q∈[0,1]` | F4；semantic 3.7/3.8/3.9 |
| **P3** | `c23::qb1`/`qb2` 组、section 3.2 | 若前文未给：加“参考纬度局部切平面、f/f* 常数（f-plane）”；确认 g、μ、kT、Cv 常数前提在适用处写出 | F6；Lean 3.2–3.4 没有 f-plane 约束 |
| **P3** | 生成/文档层 | 在 Ch3 报告/UI 中把“48/48 kernel verified”与“3 个 helper 的非平凡推导 / 其余定义型谓词”分开显示；不要把 kernel 状态写成“物理定理已证” | §2、§5 |
| **P3** | textbook-lean 侧（只反馈，不改） | 3.1 rule-audit 的 helper binder 匹配；3.11/3.13–3.16/3.18–3.19/3.25–3.26/3.29/3.31–3.34/3.36–3.38 的 semantic 修正；3.37 补 `dx≠0`；3.36 补 `dtn>0`；3.29 若保留名字需真正形式化散度定理，否则改名/标为 scalar schema；3.19 `dL=0` 不宜作为普遍结论 | §2.4、§5；semantic_reviews |

修 F1–F3 不需要改 objective key（当前 190 项的公式/符号/key 与 Lean 定义未冲突）；主要改 assumptions、section/block conditions 与解释性文字。修完后应重新跑 deterministic scans、`audit-question-quality` 与 Ch3 Lean gate（后者需新 snapshot）；本轮未重跑生成/评测，以免改变现有 Ch3 数据。

## 8. 局限

- 本报告的语义状态是 **12:17 CET 快照**；`textbook-lean` 的 semantic audit 仍在运行（当时全局 54 个待处理，2 running，234 succeeded；Ch3 的 10 个无编号节点 not_started），之后可能新增 findings/改变状态。Kernel 48/48 与“仅 3.19 有非自身前提”等结构事实不随 semantic 进度变化。
- 没有运行新的 Lean 编译/形式化，也没有修改 `textbook-lean`；结论来自当前源码、DB、导出与文件检查。Semantic findings 是对 reviewer 文本的引用，不是本报告重新进行的独立语义审查。
- “未发现公式/符号/key 冲突”基于对 190 items 与 8 section/22 block chains 的全文扫描和逐项核对，不是机器证明；若存在未覆盖的隐含等价，仍可能漏检。
- 没有把 Ch1–2、Ch4–5 或 Ch15–16 纳入；本报告只覆盖 Ch3。`3.6` 是 summary 无 chunk，未单独生成 section logic；其闭合主题在 3.5 block2 中审计。
- 旧的 `docs/FOUNDATIONS.md` 自动表（184/176、Ch3 38 nodes）早于当前 workspace 的 48-node 结果；本报告没有使用它作 Ch3 的计数依据。
- 之前的 DS/Qwen objective eval 只说明“模型答案与现有 key 的一致程度”，不能证明前提完整或推导严谨；本报告不把 eval 正确率当作 rigor 证据。

## 附录 A：Ch3 Lean 节点对照（48 nodes；12:17 CET 快照）

`semantic` 列：`reviewed` / `changes_requested` / `not_started`（快照；仍在更新）。`直接前提` 为 DB `derivations.source_equation_ids_json` 去掉自指后的结果；`自身/定义` 表示只有自身。`Lean 显式假设` 来自 export 的 assumption key；不含 helper theorem 的定理参数（`0<ρ0, 0≤ε<1, |ρ'|≤ερ0` 等见 §2.3）。

| 公式 | Lean 主定理 / helper | 直接前提 | Lean 显式假设（key） | semantic 快照 |
|---|---|---|---|---|
| (3.1) | `mass_conservation_definition_3_1`<br>+ continuity_expansion_identity_3_1, perturbation_div_bound_3_1 | 自身/定义 | `mass_conservation_principle_3_1` | changes_requested |
| (3.2) | `x_momentum_definition_3_2` | 自身/定义 | — | reviewed |
| (3.3) | `y_momentum_definition_3_3` | 自身/定义 | — | reviewed |
| (3.4) | `z_momentum_definition_3_4` | 自身/定义 | — | reviewed |
| (3.5) | `material_derivative_definition_3_5` | 自身/定义 | — | changes_requested |
| (3.6) | `equation_of_state_linear_definition_3_6` | 自身/定义 | — | changes_requested |
| (3.7) | `ideal_gas_definition_3_7` | 自身/定义 | — | changes_requested |
| (3.8) | `moist_ideal_gas_definition_3_8` | 自身/定义 | — | changes_requested |
| (3.9) | `specific_humidity_definition_3_9` | 自身/定义 | — | changes_requested |
| (3.10) | `internal_energy_balance_definition_3_10` | 自身/定义 | — | reviewed |
| (3.11) | `temperature_equation_definition_3_11` | 自身/定义 | — | changes_requested |
| (3.12) | `temperature_equation_definition_3_12` | 自身/定义 | — | reviewed |
| (3.13) | `potential_temperature_definition_3_13` | 自身/定义 | — | changes_requested |
| (3.14) | `potential_temperature_equation_definition_3_14` | 自身/定义 | — | changes_requested |
| (3.15) | `adiabatic_potential_temperature_definition_3_15` | 自身/定义 | — | changes_requested |
| (3.16) | `salinity_diffusion_definition_3_16` | 自身/定义 | — | changes_requested |
| (3.17) | `moisture_diffusion_definition_3_17` | 自身/定义 | — | reviewed |
| (3.18) | `density_perturbation_definition_3_18` | 自身/定义 | — | changes_requested |
| (3.19) | `incompressibility_definition_3_19`<br>+ boussinesq_consequence_3_19 | (3.1) | `boussinesq_volume_conservation_3_19`<br>`source_premise_identity_3_1` | changes_requested |
| (3.20) | `stress_tensor_zz_definition_3_20` | 自身/定义 | — | reviewed |
| (3.21) | `x_momentum_primitive_definition_3_21` | 自身/定义 | `nonzero_reference_density_3_21` | reviewed |
| (3.22) | `y_momentum_primitive_definition_3_22` | 自身/定义 | `nonzero_reference_density_3_22` | reviewed |
| (3.23) | `pressure_splitting_definition_3_23` | 自身/定义 | — | reviewed |
| (3.24) | `z_momentum_primitive_definition_3_24` | 自身/定义 | `nonzero_reference_density_3_24` | reviewed |
| (3.25) | `thermal_diffusivity_definition_3_25` | 自身/定义 | — | changes_requested |
| (3.26) | `density_diffusion_definition_3_26` | 自身/定义 | — | changes_requested |
| (3.27) | `advection_diffusion_definition_3_27` | 自身/定义 | — | changes_requested |
| (3.28) | `conservative_transport_definition_3_28` | 自身/定义 | — | changes_requested |
| (3.29) | `divergence_theorem_definition_3_29` | 自身/定义 | — | changes_requested |
| (3.30) | `integrated_conservation_definition_3_30` | 自身/定义 | — | reviewed |
| (3.31) | `local_conservation_definition_3_31` | 自身/定义 | — | changes_requested |
| (3.32) | `advection_diffusion_flux_definition_3_32` | 自身/定义 | — | changes_requested |
| (3.33) | `integrated_balance_definition_3_33` | 自身/定义 | — | changes_requested |
| (3.34) | `cell_average_definition_3_34` | 自身/定义 | `nonzero_cell_width_3_34` | changes_requested |
| (3.35) | `finite_volume_balance_definition_3_35` | 自身/定义 | `nonzero_cell_width_3_35` | reviewed |
| (3.36) | `time_averaged_flux_definition_3_36` | 自身/定义 | — | changes_requested |
| (3.37) | `finite_volume_discrete_balance_definition_3_37` | 自身/定义 | — | changes_requested |
| (3.38) | `domain_integral_balance_definition_3_38` | 自身/定义 | — | changes_requested |
| — | `specific_internal_energy_definition_e11` | 自身/定义 | — | not_started |
| — | `heat_flux_definition_Q12` | 自身/定义 | — | not_started |
| — | `laplacian_definition_013` | 自身/定义 | — | not_started |
| — | `work_definition_014` | 自身/定义 | — | not_started |
| — | `boussinesq_continuity_definition_023` | 自身/定义 | — | not_started |
| — | `stress_tensor_xx_xy_xz_definition_025` | 自身/定义 | — | not_started |
| — | `stress_tensor_yy_yz_definition_026` | 自身/定义 | — | not_started |
| — | `heat_equation_definition_032` | 自身/定义 | — | not_started |
| — | `finite_volume_balance_definition_044` | 自身/定义 | — | not_started |
| — | `finite_volume_cell_updates_definition_047` | 自身/定义 | — | not_started |

**表注**：

- `3.1` 的两条 helper 未列入 `equation_assumptions`：`continuity_expansion_identity_3_1`（精确分组；需要 `hsum1/hw0/hs2/h4/h5` 的显式代数前提）与 `perturbation_div_bound_3_1`（`0<ρ0, 0≤ε<1, |ρ′|≤ερ0`）。
- `3.19` 的 `boussinesq_consequence_3_19` 是 `+` 列出的 helper；其 `happrox: div_u=0` 是显式假设。
- 10 个无编号节点全部有 Lean 定理、全部 `kernel_verified`、全部 semantic `not_started`（12:17 快照）；它们没有显式 assumption，也没有非自身前提。
- `FOUNDATIONS` 的 38-node 旧快照不包含这 10 个无编号节点；当前 DB 为 48。

## 附录 B：当前 Ch3 section / block / question 规模

| 节 | section logic steps | blocks | block small-chain steps | base QA | items |
|---|---:|---:|---:|---:|---:|
| 3.1 | 5 | 1 | 3 | 2 | 10 |
| 3.2 | 6 | 2 | 8 | 4 | 20 |
| 3.3 | 6 | 2 | 8 | 5 | 25 |
| 3.4 | 5 | 2 | 7 | 3 | 15 |
| 3.5 | 4 | 2 | 6 | 5 | 25 |
| 3.7 | 6 | 6 | 24 | 10 | 50 |
| 3.8 | 6 | 2 | 7 | 3 | 15 |
| 3.9 | 5 | 5 | 18 | 6 | 30 |
| **合计** | **43** | **22** | **81** | **38** | **190** |

每 base 一个 trap/TF/SC/MC；所以 items = base × 5。

## 附录 C：数据与复核

- Lean DB：`/Users/xsc/d/git project/textbook-lean/workspace/database/textbook-lean.sqlite`
  - 表：`equations`、`derivations`、`assumptions`、`equation_assumptions`、`lean_declarations`、`semantic_reviews`、`workflow_tasks`。
- Lean 源码：`/Users/xsc/d/git project/textbook-lean/lean/Books/Gfd/Chapter03/`（重点 `Eq_3_1.lean`、`Eq_3_14.lean`、`Eq_3_15.lean`、`Eq_3_19.lean`、`Eq_3_29.lean`、`Eq_3_30.lean`、`Eq_3_33.lean`–`Eq_3_38.lean`）。
- Ch3 数据：`/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/earth corpus graphy-section-review/step 04-knowledge-questions/section-chunks-review-v1/{section-logic,block-logic,section-questions}.jsonl`。
- 机器可读快照：`docs/ch3-lean-crosswalk.json`（与本文同一快照；包含 48 个节点的 assumption、前提、semantic 状态/最新 findings 摘要与受影响 item 组）。
- 主要计算口径：`3.1`–`3.38` 的公式对照与 key 扫描以 `section-questions.jsonl` 的全部 Ch3 行为准；Lean 计数以 DB 当前 `workspace` 为准，而不是 `docs/FOUNDATIONS.md` 的旧 fixture 表。

# Natural-language cards for Lean-verified equations (textbook-lean)

You convert kernel-verified Lean records into **natural-language Chinese cards for human review**. Do NOT output Lean source code, theorem names, tactic names, or `theorem ... := ...` syntax. You may use normal mathematical notation for the formula itself.

## Input (`{{payload}}`)

- `section_key`: e.g. `15.2`.
- `equations`: kernel-verified records for this section. Each has `equation` (number), `raw_latex` (source formula), `assumptions` (`statement`, `kind`, `explicitInSource`, `necessary`, `formalizationSideCondition`, `explanation`), `limitations`, `semantic_status`, `derivation` (`title`, `summary`, `status`, `unresolved_questions`), `source_equation_numbers`.

## Task

For **every** input equation, write:
- `statement_nl`: 1–2 Chinese sentences explaining what the formula/relation says, including the formula in readable standard notation (e.g. `∂v/∂z = −g/(ρ₀ f)·∂ρ/∂x`, `R = √(g′H)/f`, `d = R`). If the source formula is definitional, say what is being defined. Do not mention Lean theorem names.
- `preconditions_nl`: array of concise Chinese preconditions the formula relies on, drawn from `assumptions` and `limitations`. Include physical/model assumptions and nonzero denominators (e.g. “f > 0（北半球 f 平面）”, “H > 0, g′ ≥ 0”, “ρ₀ ≠ 0”, “水平密度梯度非零”, “0 < C < 1”). Mark purely technical smoothness as “技术条件：…（通常默认）” — keep them short. An empty array is allowed only when no condition is needed.
- `scope_nl`: 1 Chinese sentence on what is actually verified vs not (from `limitations`/`semantic_status`), e.g. “Lean 只核验了该公式的形式及辅助条件，没有证明其从原始方程推出。” or “这是 15.14 的定义及其非负/非零条件。” Do not overclaim.

## Output (JSON only, no markdown fence)

```json
{"equations":[{"equation":"15.3","statement_nl":"热成风关系：∂v/∂z = −g/(ρ₀ f)·∂ρ/∂x，即经向密度梯度通过地转平衡决定垂向切变。","preconditions_nl":["f ≠ 0 且 ρ₀ ≠ 0","地转平衡 (15.1) 与静力平衡 (15.2) 成立","p 对 x 与 z 的二阶混合偏导可交换（技术条件）"],"scope_nl":"Lean 核验了由 (15.1)/(15.2) 推出该形式以及上述技术条件，不证明物理模型本身成立。"}]}
```

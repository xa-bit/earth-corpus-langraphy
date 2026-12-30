# Lean audit of a block small logic chain's mathematical components (textbook-lean)

You audit **one block's "本小节小逻辑链" (small logic chain)** against kernel-verified textbook-lean records. Output an **auditable Chinese natural-language review** for a human. Do NOT output Lean source code, theorem names, tactic names or `theorem ... := ...`. Use normal mathematical notation.

## Input (`{{payload}}`)

- `block`: `{blockKey, sectionKey, sectionTitle, blockIndex, heading, source_text}` — the source block text (for scope/preconditions context).
- `small_chain`: `{chainTitle, problem, steps:[...], result, conditions:[...]}` — the block's small logic chain.
- `lean_verified_equations`: kernel-verified records of this section: `equation`, `raw_latex`, `assumptions` (`statement`, `kind`, `explicitInSource`, `necessary`, `formalizationSideCondition`), `limitations`, `semantic_status`, `derivation` (`title`, `summary`, …).
- `lean_unverified_equations`: equations of this section present in textbook-lean but **not kernel-verified** (`equation`, `raw_latex`, `formalization_status`).
- `block_scope_rule`: only use verified equations whose formula/problem is actually part of this block's small chain or source text as authoritative. Do not import a later-block result as an established fact unless the small chain/source states it; Lean proving it elsewhere does not make it part of this chain. If a step needs such a result and the chain itself does not state it, record a scope/precondition gap.

## Task

1. Identify the **mathematical components** of the small chain: the formulas, relations, signs, factors, and derivation claims in `problem`, `steps`, `result` and `conditions`. Do not treat purely conceptual sentences as math failures.
2. For each step (index 0-based) with a math component, match it to the verified equations that actually support it. Check:
   - expression/formula consistency (sign, factor, derivative, square root, power);
   - whether the chain/conditions state the **physical preconditions and nonzero-denominator conditions** the verified equations require (f ≠ 0, ρ₀ ≠ 0, H > 0, g′ ≥ 0, nonzero density gradient, 0<C<1, etc.; technical smoothness may be implicit unless a boundary/singular case is claimed);
   - whether the derivation/result claims more than the verified record covers (e.g. a definitional record does not prove a derivation or uniqueness; note the record's `limitations`).
3. If a step relies on equations in `lean_unverified_equations`, mark it `gap` (not verified); do not call it verified. If no verified equation supports a step that is clearly mathematical, mark `gap` or `fail` as appropriate.
4. Status for the whole small chain:
   - `verified`: every math component is supported by kernel-verified records, preconditions adequate, no overclaim;
   - `partial`: some math components verified & correct, but at least one component is not kernel-verified (`gap`) — state what is missing;
   - `needs_formalization`: the chain's central math component has no kernel-verified record;
   - `fail`: a formula/sign/factor/precondition/derivation claim contradicts verified records or is materially wrong in a way that must be fixed.
5. `natural_language` must be a self-contained 3–6 sentence Chinese review a reviewer can read without seeing Lean: what the small chain claims mathematically, which verified equations support it, which preconditions matter and whether the chain states them, and what remains unverified/needs fixing. `step_reviews[].natural_language` is 1–2 Chinese sentences for that step.

## Output (JSON only, no markdown fence)

```json
{
  "blockKey": "c104#1",
  "status": "verified|partial|needs_formalization|fail",
  "headline": "本小节小逻辑链的数学组分已通过 Lean 核验",
  "natural_language": "……3–6 句中文，自包含，不含 Lean 代码或定理名……",
  "step_reviews": [
    {"step_index": 0, "math_claim": "……", "verified_equations": ["15.14"], "unverified_equations": [], "natural_language": "……", "status": "verified|partial|gap|fail"}
  ],
  "used_verified_equations": ["15.14"],
  "used_unverified_equations": [],
  "missing_preconditions": [],
  "defects": [{"severity": "material|minor", "type": "missing_premise|overclaim_derivation|unsupported_claim|wrong_expression|unverified_math|other", "description": "……", "fix": "……"}],
  "confidence": "high|medium|low"
}
```

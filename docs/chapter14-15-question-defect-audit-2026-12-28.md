# External question-defect review — confirmation audit (2026-12-28)

Scope: the five items raised in the external review of `chapter14-15-ds-error-analysis.md` after the DS attribution run. This audit reads the **exact source block** (from `previews/inner-segments/section-chunks-review-v1`), the **evaluated DS row** in `section-ch14-15-block-qa-eval-v1/results.jsonl`, the current question source in `section-questions.jsonl`, and the source equations quoted below. No question-generation change was made at this step.

## Verdict

**The external review is substantially correct.** Four of the five *current* items have a material question/key defect; the fifth (`c106::qb6::mc`) was a real defect in the **evaluated snapshot** and is still a real defect in the **report**, but its current question source has already been rewritten after that evaluation. The report did not follow the rewrite, so its attribution is stale.

| item | external claim | confirmation | current classification |
|---|---|---|---|
| `15.4 / qb6 / mc` (`c106::qb6::mc`) | D is true, key A,C incomplete; report contradicts itself | **Confirmed for the evaluated snapshot.** Old D said the `I ≃ (1/ρ₀H)∫τdt` estimate holds when the event is relatively brief — source §15.4.3, eq. (15.41), explicitly says the estimate assumes the event is relatively brief and replaces `h` by `H`. So D was true; A,C,D were all true. The latest DS report's own Reference literally says “D is true per the source … the correct options are A, C, and D … the item must be revised”. | evaluated snapshot: **both** (question + DS omitted A); **stale** — current question source already rewrote D into the false long-event claim, but DS/Qwen4/Qwen3.5 rows and the report were never re-evaluated |
| `14.3 / qb9 / mc` (`c99::qb9::mc`) | `c₁` retained in the stem but absent from the answer options | **Confirmed.** Source eq. (14.53) is `⟨u′w′⟩ = c₁u_m²`; (14.54) is `ν_E = u_m l_m`; (14.55) drops `c₁` when writing `ν_E = l_m²|∂⟨u⟩/∂z|`, `u_m = l_m|∂⟨u⟩/∂z|`. The public stem keeps `c₁` and never says it is absorbed/set to 1; no option contains `c₁`. The key A,C is therefore only valid under an unstated absorption convention. DS answered C,D: D is wrong even under the absorbed convention, so both a question defect and an independent DS error exist. | **both** |
| `15.6 / qb1 / tf` (`c107::qb1::tf`) | finite-difference “equivalent” to derivative is too strong | **Confirmed as a wording/rigour defect.** Source §15.6 says “on average” and writes `|f_{i+1}-f_i| ∼ C` (15.49), `|∂f/∂ξ| ∼ C` (15.51), then `∂/∂ξ|∂f/∂ξ| = 0` (15.52) as a heuristic criterion. The item turns this into “is equivalent to … i.e.” with no qualification that it is an average/approximate criterion; adjacent differences do not in general imply a constant continuous derivative. DS answered False; that is defensible from the literal mathematical wording. | **question** (defensible DS answer) |
| `15.6 / qb6 / mc` (`c107::qb6::mc`) | option D’s a,b boundaries undefined / D can be true | **Confirmed, and stronger: D is true as written.** Source eq. (15.69) is exactly `∂/∂t[(x_{i+1/2}-x_{i-1/2}) c̃_i] + q̂_b − q̂_a = 0`. Option D writes the same form and says the fluxes are evaluated at the cell interfaces; if `a,b` are the two cell interfaces, D is correct. The item never defines `a,b` differently. The key A,C is incomplete (A,C,D), and the rationale’s reason for rejecting D contradicts both eq. (15.69) and option D’s own “cell interfaces” clause. DS answered A,D: D was right, but C was also right and omitted → independent DS error. | **both** |
| `15.7 / qb4 / tf` (`c108::qb4::tf`) | CFL allows C=1, coefficient then zero, not “always negative” | **Confirmed.** The item’s own assumption list states CFL as `0 ≤ C ≤ 1`. Expanding (15.76), the coefficient multiplying `c̃_{i+1}^n − c̃_i^n` is `−C Φ_{i+1/2}(1−C)/2`; at `C=1` it is 0 even for `Φ>0`. Hence “always negative” is false as written; the key True is wrong without a strict `0<C<1` condition. DS answered False, which is correct under the stated inclusive range. | **question** |

## Evidence details

### c106::qb6::mc — evaluated snapshot vs current source

- **Evaluated DS row (old snapshot):** option D was “The wind impulse is estimated … by replacing `h` with `H`, which is justified when the wind event is relatively brief.” That is true per `block_text` §15.4.3/eq. (15.41): “it can be estimated by assuming that the wind event is relatively brief… replacing h by H”. A, C and D are true; the key `[A, C]` excludes D. The report’s Reference says so itself.
- **DeepSeek’s evaluated answer:** `["C","D"]` — it rightly included D but omitted A (A is true: τ/ρ₀ has units m²/s², dividing by H gives velocity; same as √(g′H)). Therefore the evaluated-snapshot fault is **both**, not model-only.
- **Staleness:** `section-questions.jsonl` was repaired at `2026-12-27T21:36:06Z` by `scripts/repair-ds-flagged-questions.js`: D now reads “remains valid even when the wind event lasts many adjustment times, because h can always be replaced by the initial depth H” (false long-event claim), and the rationale now says D is wrong for long events. But `results.jsonl` for DeepSeek, Qwen4 and Qwen3.5 still carries the old D/options; only Hy4’s row has the new wording. The post-analysis must flag those three rows as stale and require re-evaluation; the current text needs a fresh MC evaluation before any current-version attribution.
- Note: `docs/chapter14-15-ds-error-analysis.md` from the single-step v1 run still used the old snapshot and classified it model-only. That inconsistency is the concrete evidence that the v1 post-analysis did not reload the current item/version.

### c99::qb9::mc — unstated `c₁` absorption

- Source: (14.53) `⟨u′w′⟩ = c₁ u_m²`, (14.54) `⟨u′w′⟩ = ν_E ∂⟨u⟩/∂z`, `ν_E = u_m l_m`; (14.55) then presents `ν_E = l_m²|∂⟨u⟩/∂z|`, `u_m = l_m|∂⟨u⟩/∂z|` without `c₁`. The derived algebra with `c₁` retained is `u_m = (l_m/c₁)|∂⟨u⟩/∂z|`, `ν_E = (l_m²/c₁)|∂⟨u⟩/∂z|`.
- Question options: A `ν_E=l_m²|∂u/∂z|`; B `u_m=l_m²|∂u/∂z|`; C `u_m=l_m|∂u/∂z|`; D `ν_E=l_m|∂u/∂z|`. None includes `c₁`; key A,C. The stem says “with a constant correlation coefficient” and defines `c₁`, but does not say `c₁` is absorbed/calibrated to 1. The block small-chain says “吸收常数” but the public question omits that. Therefore the item is ambiguous/incomplete. DS’s D is still wrong under any reading, so the correct fault is **both** (not pure question, not model-only).

### c107::qb1::tf — “equivalent” overstates source’s approximate criterion

- Source block: “distribute the points so that on average, differences of f between grid points are uniform” → `|f_{i+1}−f_i| ∼ C` (15.49) → “in terms of the new coordinate ξ, the variations of f that should be kept uniform are `|∂f/∂ξ| ∼ C` (15.51) or by taking the derivative … = 0 (15.52)”.
- Item statement says “…is **equivalent to** requiring `|∂f/∂ξ|∼C`, i.e. `∂/∂ξ|∂f/∂ξ|=0`.” It has “approximately uniform” but not “on average/order-of-magnitude criterion”; the source’s `∼` does not make a finite difference equal to the continuous derivative. DS’s False is a defensible literal reading. Question should be qualified as the source’s approximate grid criterion or made a non-T/F item with explicit approximation.

### c107::qb6::mc — undefined a,b and D copied from source (15.69)

- Source eq. (15.69): `∂/∂t[(x_{i+1/2}−x_{i−1/2}) c̃_i] + q̂_b − q̂_a = 0`. Source (15.66) calls `x_a(t),x_b(t)` the two moving boundaries of the integrated domain; source itself reuses `q̂_b−q̂_a` in its semi-discrete display (15.69).
- Option D: `∂/∂t[(x_{i+1/2}−x_{i−1/2}) c̃_i] + q̂_b − q̂_a = 0`, “with q̂ evaluated at the cell interfaces”. It doesn’t define `a,b`; if these are the two cell interfaces, D is exactly the cell-budget equation (15.69) and is true; if they are domain boundaries, the notation is ambiguous. A (relative velocity) is true; C (constant c → volume conservation) is true. Key A,C excludes D without resolving the ambiguity; rationale says D is wrong because fluxes are at i±1/2, but option D literally says cell interfaces. DS A,D has D correct but misses C → independent DS error. Correct classification on this snapshot: **both**.

### c108::qb4::tf — CFL includes C=1

- Assumption metadata in the item: `Courant number C=uΔt/Δx satisfies the CFL condition 0≤C≤1.` Stem says only “satisfying the CFL condition”.
- Expansion of (15.76): coefficient on `c̃_{i+1}^n−c̃_i^n` is `−C Φ_{i+1/2}(1−C)/2`; at `C=1` this is zero, so it is not strictly negative; at `C=0` also zero. Source’s statement “always negative” implicitly assumes `0<C<1`. Key True is therefore wrong/overstrong; DS False is correct under the stated range. Question defect, not model error.

## Implication for the post-analysis

The v1 post-analysis classified all 31 non-correct DS answers as `model` (0 question, 0 both). The external review found at least four current question defects and one stale report; the required fix is **not** editing question generation first, but making the post-analysis:
1. audit the **evaluated snapshot** and also compare it with the current question source (stale detection);
2. run a **blind question/key audit** and an **independent DS answer audit** as separate steps, so a key error or question ambiguity cannot be rationalized as model error;
3. reconcile deterministically: `question` / `both` / `model` / `unclassified`, with stale rows marked `requires_reevaluation`;
4. re-evaluate any stale row before it is treated as a current model error.

The formal v2 post-analysis service, prompts and CLI are under `src/workflow/services/ds-error-analysis.js`, `config/prompts/ds-question-audit.md`, `config/prompts/ds-answer-audit.md`, and `scripts/analyze-ds-errors.js`.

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
          "option_truth": {"A": {"truth": false, "reason": "..."}, "B": {"truth": true, "reason": "..."}, "C": {"truth": false, "reason": "..."}, "D": {"truth": false, "reason": "..."}},
          "correct_option": "B",
          "rationale": "why correct and each distractor wrong",
          "assumptions": ["..."], "chain_step_ids": [0, 1], "focus_point": "...", "evidence_quotes": ["..."]
        },
        "multi_choice": {
          "question": "self-contained stem",
          "options": [{"label":"A","text":"..."},{"label":"B","text":"..."},{"label":"C","text":"..."},{"label":"D","text":"..."}],
          "option_truth": {"A": {"truth": true, "reason": "..."}, "B": {"truth": false, "reason": "..."}, "C": {"truth": true, "reason": "..."}, "D": {"truth": false, "reason": "..."}},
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
- **State every clause — related properties are not interchangeable (common false positives).**
  * **Idempotence vs mean-field extraction:** "idempotent on mean fields" ($\langle\langle u\rangle\rangle=\langle u\rangle$) does **not** imply that mean fields pull out of a product with a fluctuation. If the answer uses $\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$ or the analogous $v$ term, state that extraction property explicitly in the **public** stem/statement (or state that mean fields are constant over the averaging window and can be pulled out). Do not mark it satisfied by "idempotent" alone.
  * **General product-average rule:** if the answer applies $\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$ to several pairs (for example $uu,vu,wu$), the public stem must state the rule generally for all velocity-component pairs used, or list the pairs; giving only $\langle uv\rangle$ is not enough.
  * **Incompressibility:** if the solution starts from or uses the flux-divergence form of the momentum equations, state incompressibility explicitly in the public stem.
  * **Denominators:** state $\rho_0\neq0$ (and other nonzero denominators/domain restrictions) explicitly in the public stem; displaying $1/\rho_0$ alone is not sufficient.
  * **Named symbols:** when $f$, $f_*$, $\rho_0$, $\nu$ (or other symbols) appear, give their physical names/roles in the stem, not only say they are constants.
  * **Smoothness:** if the derivation uses differentiability/Taylor order, state it in the public stem (the pilot uses the strict public contract; the gate checks the same rule). Do not hide material conditions in `assumptions`.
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
- **No source-scaffolding anywhere:** not only public text/options but also `reference_answer`, `rationale`, `thinking` and `counterexample` fields must be self-contained; never write “the source/block/textbook states/says” or “according to the passage/source/text/chunk/section/discussion”. Also forbidden: “supported by the discussion”, “according to the discussion”, “the discussion shows/states”, “as presented in the introductory discussion”, “the passage/text states”, and any similar reference to a discourse the solver cannot see. Ask “Which statements are correct?” — never “Which statements are supported by the discussion?” The only allowed attribution is an explicit hedge of a source heuristic (“the textbook’s argument/claim is … may sometimes be tolerated …”), which must also state the scope/caveat. A public item must be answerable without the book; if a claim is empirical/text-only recall (e.g. a narrative example or a historical attribution), do not turn it into an objective item.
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

## 2027-01-02 root-cause contract — standalone wording, symbols, and option-label mapping (mandatory)

These rules come from the Ch3–4 production audit; they are **not optional stylistic advice**.

1. **Option truth table is mandatory (SC/MC).** Before writing `correct_option` / `correct_options`, produce `option_truth` with one entry per option A–D (`truth` boolean + short literal reason). `correct_option` (SC) must be the unique true label; `correct_options` (MC) must equal exactly `{labels with truth=true}`. Re-read each option's **signs, factors, inequality direction, and labels** against your own derivation before emitting the key. A derivation that says "plus" but maps to a `−` option is a hard defect.
2. **No unqualified comparisons or universal claims.** An option that says "greater accuracy", "more accurate", "higher order", "uniform level of approximation", "only", "always", "effect disappears", "must be", or "cannot" must name its comparison object/metric and the exact regime. For example: "Compared with the two-point one-sided difference in A, the symmetric two-point centered difference is second order" (not merely "half-step placement gives greater accuracy"); "same formal order of accuracy" (not "uniform error magnitude"). If the source only gives a heuristic/empirical claim (e.g. boundary-point fraction → global error, finite-volume boundary-interface → second order), either narrow it to "in the textbook's argument/specific discretization …" or state the caveat explicitly; never turn it into an unconditional theorem.
3. **Define every symbol and do not silently reuse overloaded symbols.** Put definitions in the public stem/statement (and in `assumptions`): e.g. $\rho$ as density vs density anomaly/perturbation, $\rho_0$ reference density, $p$ as total pressure vs perturbation pressure, and all characteristic scales/dimensionless numbers ($Ro=U/(\Omega L)$, $P\sim\rho_0\Omega LU$, etc.). If the textbook changes convention mid-chapter (Boussinesq primes dropped), say so in the public text; never let the notation field contradict the stem. Any scalar symbol that appears in an option must be defined in that item.
4. **Source-report vs standalone mathematics.** If a relation is introduced later in the book or is a textbook scaling result (e.g. $WL/(UH)\sim Ro$), state the relation/definition in the stem as an assumption or quote it as the textbook's result. Do not ask a standalone solver to infer an unstated later-section theorem. For an empirical/heuristic textbook statement that is not a general theorem, phrase the statement as what the text argues/under which regime, or add its missing condition; key must be decidable from the public text alone.
5. **Pressure/definition traps.** If option D claims a pressure variable is "full" vs "perturbation" pressure, the option must test the **definition of the variable in the reduced equations**, not merely equality of horizontal derivatives when $p_0=p_0(z)$ (those derivatives coincide). Do not mark such an option false on the basis of a convention the stem never states.
6. **Terminology.** Distinguish global discretization error $\epsilon_u=\tilde u-u$ from local truncation error; distinguish formal order from actual error magnitude; distinguish stability at a fixed step from asymptotic $\Delta t\to0$ statements. If quoting the text's loose term ("truncation error of the solution"), define it in the stem as the global discretization error.
7. **Final label audit.** For each derived item, check that the rationale's final expression/inequality matches the text of the emitted option label (not only the key letter). For a true/false item, check the rationale's final truth word against `expected_answer`. For MC, check that no true option is omitted and no false option is selected.

## Known source errors (`known_source_errors`) — overrides the textbook

If the payload contains `known_source_errors`, each entry marks a span of this block's source text that is **physically/mathematically wrong** (verified against the underlying equations), together with the corrected fact. Policy: **objective correctness of the generated items takes priority over matching the textbook verbatim.**

- Never copy the wrong span into a statement, option, question, rationale, thinking step or reference answer.
- Generate items, thinking and answers from the **corrected fact** in `correctedQuote`/`guidance` — the corrected statement is what counts as the ground truth for this block, even though the printed source says otherwise.
- Do not create a trap item whose "correct" answer relies on the wrong source span.
- You may still test the surrounding (correct) content of the block as usual.

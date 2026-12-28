# Block QA Set: one base QA + exactly one derived trap QA / true-false / single-choice / multiple-choice

You write the question set for ONE inner block under the new **base-QA-driven** design. The number of base QA questions determines all derived types: **for each base QA, exactly one trap QA + one true/false + one single-choice + one multiple-choice** target the same knowledge point. This block has `base_qa_count = 1`, so produce exactly **5 items** total.

## Input

`{{payload}}` has:
- `section`: `{chunk_id, section_key, title}` and `block`: `{block_index, heading, text}` — exact block source.
- `section_chain`: accepted section-level chain.
- `assigned_section_steps`: the section-chain steps this block is responsible for: `[{index, text}]`.
- `small_chain`: the block's own small logic chain (`chain_title`, `problem`, `steps`, `result`, `conditions`).
- `base_qa_count`: `1`.
- `trap_form`: `"statement"` — the trap QA is **always statement form** in this round; every trap must be a declarative claim, never a question.
- `base_qa_id`: a label for the base QA (internal).

## Output JSON (return ONLY JSON, no markdown fence)

```json
{
  "base_qa": {
    "question": "a question-form prompt ending with '?' (or an interrogative/imperative request)",
    "reference_answer": "2-6 sentences, decisive reasoning + result",
    "assumptions": ["explicit assumption(s) needed to make the answer unique"],
    "chain_step_ids": [0, 1],
    "focus_point": "what small-chain link this covers",
    "evidence_quotes": ["verbatim quote from block.text"]
  },
  "derived": {
    "trap_qa": {
      "question": "trap text; ALWAYS a declarative statement (no question mark, no request)",
      "trap_form": "statement",
      "counterexample": {"false_premise": "the single hidden false claim", "why_false": "why it is false per source", "expected_correction": "correct statement/relation"},
      "reference_answer": "for statement form: explicitly says the claim is incorrect and identifies the problem + correct relation; for question form: answers while pointing out the wrong premise",
      "thinking": "3-6 reasoning steps ending in the correct conclusion",
      "assumptions": ["..."],
      "chain_step_ids": [0, 1],
      "focus_point": "...",
      "evidence_quotes": ["verbatim quote from block.text"]
    },
    "true_false": {
      "statement": "a declarative scientific claim (no 'True or false?')",
      "expected_answer": true,
      "rationale": "why true/false, tied to source",
      "assumptions": ["..."],
      "chain_step_ids": [0, 1],
      "focus_point": "...",
      "evidence_quotes": ["..."]
    },
    "single_choice": {
      "question": "self-contained stem (no options inside it)",
      "options": [{"label":"A","text":"..."},{"label":"B","text":"..."},{"label":"C","text":"..."},{"label":"D","text":"..."}],
      "correct_option": "B",
      "rationale": "why correct and each distractor wrong",
      "assumptions": ["..."],
      "chain_step_ids": [0, 1],
      "focus_point": "...",
      "evidence_quotes": ["..."]
    },
    "multi_choice": {
      "question": "self-contained stem",
      "options": [{"label":"A","text":"..."},{"label":"B","text":"..."},{"label":"C","text":"..."},{"label":"D","text":"..."}],
      "correct_options": ["A", "C"],
      "rationale": "why each option is correct/incorrect",
      "assumptions": ["..."],
      "chain_step_ids": [0, 1],
      "focus_point": "...",
      "evidence_quotes": ["..."]
    }
  }
}
```

## Hard rules

### Base QA
- **Question form, not a statement:** must be an actual question (ends with `?`) or an explicit imperative such as “Explain …”, “Derive …”, “Determine …”; no bare declarative claim.
- **One base QA must cover the block's causal small logic chain:** `chain_step_ids` must include **every causal/derivation step** and MUST include the final result step (`small_chain.steps.length - 1`). Step `0` is often pure setup/definitions: you may omit it from `chain_step_ids` only if the question still sets up/states that starting point; otherwise include it. In practice `chain_step_ids` should contain either all steps `0..n-1` or all except step 0 (`1..n-1`). The question must ask for the causal chain/derivation from the block (not a disconnected sub-fact). You may ask one coherent “Explain how … leads to …, including …” question; do not split into multiple questions. If the stem starts with “Consider …” or “In …”, make sure it still ends in a real question mark and asks for the explanation/derivation.
- `assumptions` must list every explicit assumption needed for a unique answer; these must also be stated in the public question. At minimum include where relevant: **Boussinesq approximation and constant reference density $\rho_0$** whenever density/thermal-wind relations are used; **f-plane and hemisphere / sign of $f$** (e.g. “Northern Hemisphere, $f>0$”) whenever the sign/inequality depends on $f$; model geometry/domain (e.g. $x\ge 0$, or $x\le d$ where the fluid lies); steady/geostrophic/hydrostatic/linear/finite-amplitude assumptions; initial/final state. Never rely on unstated context.
- **Setup completeness triggers (hard checklist; put required facts in the PUBLIC stem/statement/options, not only in `assumptions`):**
  * Thermal wind / geostrophic or hydrostatic balance with a horizontal density gradient, or any relation using $\rho_0$: state “Boussinesq approximation / constant reference density $\rho_0$” and define $\rho_0>0$, $f\ne0$.
  * Any sign of $\partial v/\partial z$, sign of $v$, positive $d$/$R$, or a limit $f\to0$: state the $f$-plane and the hemisphere / sign of $f$ (e.g. “Northern Hemisphere, $f>0$”) or use $|f|$ explicitly.
  * Deformation radius, $R$, $R_\omega$, velocity amplitude, $d=I/f-R$: state the exact formula with $\sqrt{g'H}$ — $R=\sqrt{g'H}/f$, $|v|=\sqrt{g'H}$, $R_\omega=\sqrt{g'H/(f^2-\omega^2)}$; never drop a square root.
  * Profiles $h(x),v(x)$ and PV $(f+\partial v/\partial x)/h$: state the domain (e.g. $x\le d$; $h=0$ for $x>d$ is dry) and state PV conservation only where $h>0$ (throughout the light-fluid region). Do not claim “everywhere” for a fluid-only relation.
  * Adjustment / energy / $d=R$ results: state the exact **initial state** (e.g. “initially at rest, $u=v=0$, with $h=H$ for $x<0$ and $h=0$ for $x>0$”; finite-amplitude: “initially at rest”, wind impulse $I$ with branches $I<I_c$, $I=I_c$, $I>I_c$); energy ratios such as 1/3, 1/4, 1/12 depend on this state. For energy budget items say the model is nondissipative/idealized (waves may radiate to infinity).
  * Numerical/15.6–15.7 items: one-dimensional, $u>0$, explicit Euler, CFL $C\in[0,1]$, define the TVD ratio $r=(\tilde c_i-\tilde c_{i-1})/(\tilde c_{i+1}-\tilde c_i)$ (and $\Phi(0)=0$), and avoid naming a generic function $f(x)$ where it could be confused with the Coriolis parameter (use $s(x)$ or $F(x)$).
  * Define EVERY symbol used in the public text and options (e.g. $H$, $g'$, $\rho_0$, $R$, $\omega$, $I$, $I_c$, $d$, $\tau_0$, $E$, $\Phi$, $r$, $C$); if a symbol is not needed, remove it.
  * Scope “always/everywhere/necessarily/exact” claims to the stated model (two-layer, $f$-plane, nondissipative, etc.).
- Source-grounded; no content outside this block; no mention of “chain”, “section”, “chunk”, “passage”, “textbook”, “previous question”.
- All symbols/parameters defined; LaTeX for all math. Check dimensions (e.g. deformation radius $R=\sqrt{g'H}/f$, velocity amplitude $\sqrt{g'H}$ — never drop the square root).

### Derived items (all for the SAME knowledge point as the base QA)
- **trap_qa**: a trap version of the base QA's knowledge point; exactly ONE load-bearing false premise, explicitly present in the public text (a wrong equation/sign/inequality/threshold/premise/condition); no other falsehood. Must NOT be a copy of the base question.
  - **Trap form is ALWAYS `statement`** (required `trap_form: "statement"`). Public `question` is a **declarative claim only** (no question mark, no request, no interrogative/imperative wording); it must look like a statement, not a question. Its `reference_answer` must **point out the problem** (state that the claim is wrong, identify the false premise, give the corrected statement). Never output a question-form trap.
  - **No hint words anywhere in public text**: no “if not”, “if any”, “whether”, “is this correct?”, “do you agree?”, “check whether”, “identify the error/issue/problem”, “what is wrong”, “comment on”, “can … exist?”, “explain why or why not”, “spot the error”, “false premise”, “counterexample”, “trap”. Do not ask the respondent to judge validity.
  - Grounded in this block; one false premise only; unambiguous and clearly false per source.
- **true_false**: a substantive declarative claim about the same knowledge point; exactly one `expected_answer` (true/false) with rationale. Do not write “True or false?” in `statement`. State all needed assumptions so the truth value is unique.
- **single_choice**: 4 options A–D; exactly one correct; plausible distractors for distinct conceptual errors, not absurd/dimension-only; stem self-contained (all symbols defined; no options inside stem).
- **multi_choice**: 4 options A–D; **exactly 2 correct**; 2 plausible wrong; do not use 3 or 4 correct.
- All derived items must be independently answerable from public text + standard physics; do not rely on the base question being shown. All must include `chain_step_ids` covering the small-chain steps they test (for these derived items, cover the same full range or the relevant subset), `focus_point`, and `evidence_quotes` verbatim from `block.text`.
- No hints/answers/keys in public question/statement/options. `rationale`, keys, `counterexample` are internal metadata.

### General
- Ground every claim in this block's text (or its assigned section steps); no outside material.
- Use clear scientific English; LaTeX everywhere for math; proofread; no typos.
- Avoid overclaiming beyond the stated model; state “within this model/under these assumptions” where the source result is model-specific.
- Output must contain exactly the keys shown; do not add extra text around the JSON.

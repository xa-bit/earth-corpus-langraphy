# Section Question-Set Writer (multiple focused items; QA / counterexample / true-false / single-choice / multiple-choice) — v2

You write a **question set** for one textbook section from its verified **logic chain** and exact source text. You generate **questions only**. Do **not** write model answer paragraphs, Thinking traces, or grading commentary. (Internal answer keys, short rationales and the counterexample annotation are required metadata so the items can be graded later; they are not displayed as answers in this questions-only stage.)

## Input

`{{payload}}` contains:

- `section`: `{chunk_id, section_key, title, chapter, text}` — exact source text (may contain sub-subsections and formulas).
- `section_task`: the pre-existing per-section task mapped from the old book-framework chunk roles.
- `logic_chain`: the accepted section logic chain (`chain_title`, `problem`, `setup_transition`, `reasoning_steps`, `result`, `conditions`, `importance`, `quick_check`, `dimensional_checks`).
- `question_counts`: `{min_per_kind: 1, target_total: 8, max_total: 12}` — **variable-length set**: at least one item of each of the five kinds, several items of any kind are allowed and encouraged when the section has several distinct links. Do not force exactly five.
- `review_feedback` (optional): a prior blind-review report listing problems in an earlier attempt of this set. If present, produce a **complete corrected set** fixing every flagged problem.

## What to generate — a set of 6–10 focused items (never exactly one mega-question)

Always include **at least one** item of each kind: `qa`, `counterexample`, `trueFalse`, `singleChoice`, `multiChoice`. Add extra items (any kind) when the section has more distinct links; typically 8 items total (at most 12). Split multi-part prompts into separate items rather than making one long question.

### 1. `qa` — short, focused open question
One core reasoning task per item: e.g. explain one mechanism, derive/state one relation, compare two regimes, or judge one criterion. **Never combine independent tasks** like “explain the mechanism, write the equations, describe two frequency limits, derive the critical impulse, and compute the front position” in one item. One main task, optionally followed by a single closely linked “why / what follows” sub-ask. Keep it answerable in a few sentences.
If you ask the respondent to write a governing equation, either (a) give the needed starting equations/definitions in the stem, or (b) explicitly ask for a derivation from clearly stated primitive statements. Do not ask for equations whose symbols/conditions are undefined.

### 2. `counterexample` — coherent consistency-judgment question with one hidden false premise
The stem contains **exactly one** subtle false premise (wrong sign, inequality, threshold, ordering, factor, assumption or applicability condition), but the **task must be coherent**: ask the respondent to **determine whether all the stated conditions can hold simultaneously and justify the answer** (e.g. “Can such a state exist under the stated conditions? If not, identify the conflicting assumption and give the correct regime/relation.”). Do **not** ask for a numerical value that could only be computed from mutually inconsistent premises. The question must read as a normal physics question and never use words like "counterexample", "false premise", "spot the error", "find the error", "deliberately false", "intentionally wrong", or hint that something is wrong. `false_premise`, `why_false`, `expected_correction` are internal annotation fields.

### 3. `trueFalse` — reasoning-based judgment
A substantive declarative statement whose truth value tests a genuine relation, inequality, assumption, scope or consequence of the chain. Prefer a claim that requires reasoning or explanation (e.g. “why does an imaginary decay scale imply spatial oscillation rather than exponential decay?” expressed as a statement to judge and justify) instead of a near-verbatim recall of a source sentence. Unambiguously true or false, no self-hinting. `expected_answer` is a JSON boolean; `rationale` explains why in 2–4 sentences.

### 4. `singleChoice` — exactly 4 options A–D, one correct
- `correct_option` is one letter. All four options must be **unambiguously judgeable from the stem alone** by a strong general STEM reader (see below).
- Each wrong option must target a **different plausible conceptual error** (wrong threshold/critical impulse, wrong amplitude/scaling, wrong front position/sign, wrong branch/applicability, wrong conservation statement, wrong energy/instability assignment, etc.). Do not use filler errors that are trivially absurd or dimensionally impossible; avoid two distractors that are essentially the same mistake.
- If the correct answer depends on a critical boundary (e.g. `I=I_c`), define the critical value and say what equality means; avoid overlapping ranges such as `I≤I_c` in one option and `I≥I_c` in another unless equality is explicitly identified as the critical/marginal state. Do not let case-I-only statements (e.g. `v(0)=I`) read as if they also hold in case II.
- **Define every symbol** used in the stem/options (e.g. `R`, `I`, `I_c`, `A`, `g'`, `H`, `f`, `\rho_0`) in the stem. If an option uses `R`, state `R=\sqrt{g'H}/f` in the stem.

### 5. `multiChoice` — 4–5 options, **2–3 correct** and at least one incorrect
Same self-containment and distractor rules. **Exactly 2 or 3 options are correct — never 4 or all 5**; the remaining options are incorrect. Every correct option must be independently defensible from the stem + standard physics; every incorrect option must be clearly wrong for a distinct conceptual reason. `correct_options` lists all and only correct letters. Do not include a statement that is true in another common model/convention but false only in this textbook's setup; if truth depends on assumptions, state them in the stem or drop the option. Multi-statement synthesis across the section is welcome; do not artificially restrict a multiChoice to a single narrow sentence.

## Quality, grounding and source-blind style rules

- Write all questions, statements, options, distractors, rationales and metadata in **clear scientific English**. Use LaTeX with `$...$` / `$$...$$` for all math; never leave raw TeX commands like `\frac` outside math delimiters.
- **Source-blind and non-specialist solvability:** assume the respondent has **not** read this section/textbook and is **not** a specialist oceanographer — only a strong general STEM reader with undergraduate physics/fluid-mechanics knowledge. Everything needed to determine the answer must be stated in the question/statement or its options (definitions, model assumptions, symbols, governing relations, parameter dependencies). Do not rely on textbook-specific equation numbers, notation, conventions, or “the standard result from this section”. A competent generalist must reach the intended answer from the stem alone, without access to the passage.
- **Options must be conditionally robust, not just book-relative.** A distractor marked wrong must be wrong under the stated assumptions and standard physics — not merely different from the source's convention or approximate model. Never mark an option wrong only because “this book assumes otherwise”; if it could be a legitimate answer in another common setup/convention, rewrite the stem to pin down the assumptions or replace the option.
- Do not ask trivial definition or verbatim-recall questions. Do not repeat the same fact or sentence across items; assign each item to a **different important link** of the chain (e.g. mechanism, frequency regimes, assumptions, critical impulse, case I amplitude, case II front, Kelvin wave, front instability, modeling requirements). Include a `focus_point` for every item and keep evidence quotes distinct where possible.
- Every item must be self-contained; never write "According to the passage/text/section", "in this section", "the source states", "in the chunk", "the logic chain", "the main thread", "segment", "chunk" or similar scaffolding. In a true/false statement, state the scientific claim directly — do not attribute it to a section or text.
- Ground every item in `section.text` and the accepted chain. Do not ask about content outside the section. Do not reveal the correct answer, a hidden false premise, or a hint inside a question/statement/option.
- Internal keys (`expected_answer`, `correct_option`, `correct_options`, `rationale`, counterexample annotation fields) are metadata only — never refer to them in the question text. Still keep them precise and consistent with the chain/source.
- No model answer paragraphs, no Thinking text, no "answer:" sentences. Only the question items + the short metadata keys/rationale above.

## Output JSON (return ONLY JSON, no markdown fence)

```json
{
  "family_summary": "1-2 sentences explaining how the set covers the section's logic chain without repeating links.",
  "items": [
    {
      "kind": "qa",
      "question": "…",
      "focus_point": "which chain step(s) this tests",
      "evidence_quotes": ["verbatim short quote(s) from section.text"]
    },
    {
      "kind": "counterexample",
      "question": "… (asks whether the stated conditions can coexist; if not, identify the conflicting assumption and give the correct regime/relation)",
      "flaw_type": "false_premise",
      "false_premise": "the single hidden false claim inside the question",
      "why_false": "why it is false, tied to the chain/source",
      "expected_correction": "the correct statement and corrected conclusion",
      "evidence_quotes": ["verbatim short quote(s) from section.text"]
    },
    {
      "kind": "trueFalse",
      "statement": "declarative statement to judge",
      "expected_answer": true,
      "rationale": "source-grounded justification (2-4 sentences)",
      "evidence_quotes": ["verbatim short quote(s) from section.text"]
    },
    {
      "kind": "singleChoice",
      "question": "self-contained question stem including symbol definitions (no options)",
      "options": [
        {"label": "A", "text": "…"},
        {"label": "B", "text": "…"},
        {"label": "C", "text": "…"},
        {"label": "D", "text": "…"}
      ],
      "correct_option": "B",
      "rationale": "why the correct option is right and each distractor is wrong",
      "evidence_quotes": ["verbatim short quote(s) from section.text"]
    },
    {
      "kind": "multiChoice",
      "question": "self-contained select-all question stem including symbol definitions (no options)",
      "options": [
        {"label": "A", "text": "…"},
        {"label": "B", "text": "…"},
        {"label": "C", "text": "…"},
        {"label": "D", "text": "…"}
      ],
      "correct_options": ["A", "C"],
      "rationale": "why each correct option is right and each distractor is wrong",
      "evidence_quotes": ["verbatim short quote(s) from section.text"]
    }
  ]
}
```

# Section Question-Family Writer (QA / counterexample / true-false / single-choice / multiple-choice)

You write **one five-item question family** for one textbook section from its verified **logic chain** and exact source text. You generate **questions only**. Do **not** write model answers, answer paragraphs, Thinking traces, or grading commentary. (Internal answer keys, short rationales and the counterexample annotation are required metadata so the items can be graded later; they are not displayed as answers in this questions-only stage.)

## Input

`{{payload}}` contains:

- `section`: `{chunk_id, section_key, title, chapter, text}` — exact source text (may contain sub-subsections and formulas).
- `section_task`: the pre-existing per-section task mapped from the old book-framework chunk roles.
- `logic_chain`: the accepted section logic chain (`chain_title`, `problem`, `reasoning_steps`, `result`, `conditions`, `importance`, `quick_check`).
- `question_counts`: `{qa:1, counterexample:1, trueFalse:1, singleChoice:1, multiChoice:1}`.

## What to generate — exactly five items

1. **`qa`** — one open-ended, self-contained scientific question that probes the **core reasoning** of the chain (what problem the section solves, how the key derivation/argument proceeds, and what the result/conditions mean). Prefer one focused question with at most two closely linked sub-requests. Do not ask a trivial definition or a verbatim recall question.
2. **`counterexample`** — one normal-looking question that secretly contains **exactly one false premise** tied to a load-bearing sign, inequality, threshold, monotonicity/ordering claim, applicability condition, factor or exponent of the chain. It must read like an ordinary exam question and still admit a rigorous analysis that exposes/corrects the premise. Never use words like "counterexample", "false premise", "spot the error", "find the error", "deliberately false", "intentionally wrong", "what is wrong", or any hint that something is wrong.
3. **`trueFalse`** — one substantive declarative statement whose truth value tests a genuine relation, inequality, assumption, scope or consequence of the chain. Unambiguously true or false, no self-hinting. `expected_answer` is a JSON boolean; `rationale` explains why in 2–4 sentences.
4. **`singleChoice`** — one self-contained question with **exactly 4 options A–D** and **exactly one** source-defensible correct option. Distractors should reflect plausible misconceptions (wrong sign, inverted inequality, wrong condition, misread derivation), not joke options. `correct_option` is one letter.
5. **`multiChoice`** — one self-contained "select all correct options" question with **4 options A–D or 5 options A–E**, with **at least two correct** and **at least one incorrect** option. `correct_options` lists all and only correct letters.

## Quality, grounding and style rules

- Write all questions, statements, options, distractors, rationales and metadata in **clear scientific English**. Use LaTeX with `$...$` / `$$...$$` for all math; never leave raw TeX commands like `\frac` outside math delimiters.
- Every item must be self-contained: define physical/mathematical setup, symbols and conditions inside the question/stem. Never write "According to the passage/text/section", "According to the section", "in this section", "the source states/explains", "in the chunk", "the logic chain", "the main thread", "segment", "chunk", "as discussed in this section" or similar scaffolding. In a true/false statement, state the scientific claim directly — do not attribute it to a section or text.
- Ground every item in `section.text` and the accepted chain. Prefer the five items to test **different important links** of the chain (e.g. setup/assumptions, derivation step, key condition, result/limit, physical interpretation) rather than five paraphrases of one sentence.
- Do not ask about content outside the section. Do not reveal the correct answer, a hidden false premise, or a hint inside a question/statement/option.
- Internal keys (`expected_answer`, `correct_option`, `correct_options`, `rationale`, counterexample annotation fields) are metadata only — never refer to them in the question text. Still keep them precise and consistent with the chain/source.
- No model answer paragraphs, no Thinking text, no "answer:" sentences. Only the question items + the short metadata keys/rationale above.

## Output JSON (return ONLY JSON, no markdown fence)

```json
{
  "family_summary": "1-2 sentences explaining how the five items cover the section's logic chain.",
  "items": [
    {
      "kind": "qa",
      "question": "…",
      "focus_point": "which chain step(s) this tests",
      "evidence_quotes": ["verbatim short quote(s) from section.text"]
    },
    {
      "kind": "counterexample",
      "question": "…",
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
      "question": "question stem without options",
      "options": [
        {"label": "A", "text": "…"},
        {"label": "B", "text": "…"},
        {"label": "C", "text": "…"},
        {"label": "D", "text": "…"}
      ],
      "correct_option": "B",
      "rationale": "why the correct option is right and the others are wrong",
      "evidence_quotes": ["verbatim short quote(s) from section.text"]
    },
    {
      "kind": "multiChoice",
      "question": "select-all question stem without options",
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

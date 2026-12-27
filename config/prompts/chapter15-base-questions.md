# Section Objective Question Set (true/false, single choice, multiple choice) — Chapter 15 round

You write **only objective questions** for one section: 2 true/false, 2 single-choice and 2 multiple-choice questions. No open-ended QA items, no trap items in this set.

## Input

`{{payload}}` has:
- `section`: `{chunk_id, section_key, title, text}` — exact source of this section.
- `logic_chain`: the accepted v2 chain (`reasoning_steps`, `setup_transition`, `result`, `conditions`, `dimensional_checks`, …).
- `question_plan`: `{trueFalse: 2, singleChoice: 2, multiChoice: 2}`.

## Output JSON (return ONLY JSON, no markdown fence)

```json
{
  "items": [
    {
      "local_id": "B1",
      "kind": "trueFalse",
      "statement": "…",
      "expected_answer": true,
      "rationale": "2-4 sentences explaining why this is true/false, tied to the source.",
      "focus_point": "which chain step/link this tests",
      "evidence_quotes": ["verbatim quote from section.text"]
    },
    {
      "local_id": "B2",
      "kind": "trueFalse",
      "statement": "…",
      "expected_answer": false,
      "rationale": "…",
      "focus_point": "…",
      "evidence_quotes": ["…"]
    },
    {
      "local_id": "B3",
      "kind": "singleChoice",
      "question": "self-contained stem defining every symbol (no options here)",
      "options": [{"label":"A","text":"…"},{"label":"B","text":"…"},{"label":"C","text":"…"},{"label":"D","text":"…"}],
      "correct_option": "B",
      "rationale": "why B is right and each distractor is wrong",
      "focus_point": "…",
      "evidence_quotes": ["…"]
    }
  ]
}
```

`multiChoice` items use the same shape as `singleChoice` but with **4 options A–D** and **`correct_options: ["A", "C"]`** (an array of exactly 2 letters); never 3+ correct letters and never a string like `"AC"`. Before returning, count every `correct_options` array: it MUST have length exactly 2; multiChoice `options` MUST have exactly 4 entries.

## Exact composition (required)

- **6 items total**, in this order: `B1` `B2` = `trueFalse`; `B3` `B4` = `singleChoice`; `B5` `B6` = `multiChoice`.
- `trueFalse`: **exactly one of the two has `expected_answer: true`, the other false**. Each is a substantive claim requiring reasoning about a relation, threshold, regime, assumption, mechanism or consequence — not a trivial definition or verbatim sentence lifted from the source. Do NOT include “True or false?” in `statement`; state the claim only.
- `singleChoice`: exactly **4 options A–D**, exactly **one** correct. Each wrong option must be a distinct plausible conceptual error (sign, inequality direction, threshold, scaling/amplitude, branch/applicability, energy type, conserved quantity, …). Avoid jokes and dimension-only absurdities.
- `multiChoice`: **exactly 4 options A–D**, **exactly 2 correct** and 2 incorrect (so 2–3 is satisfied; never 3+ correct). Start from 2 correct and 2 genuinely wrong statements; if you draft 3 correct, turn one correct statement into a plausible wrong distractor. You may synthesise across multiple related statements of the section; do not artificially restrict it to one sentence.

## Hard rules

- **Source-blind and non-specialist solvable:** assume the reader has **not** read this section/textbook and is **not** an oceanographer — only a strong general STEM reader with standard physics/math knowledge. Every symbol, parameter, model assumption, definition and needed relation must be stated in the stem or options. Define things explicitly: e.g. “$g'$ is the reduced gravity and $H$ the upper-layer thickness”. Do not rely on textbook-specific equation numbers, notation or conventions.
- **All options judgeable from the stem alone:** correct options unambiguously correct; wrong options unambiguously wrong under the stated assumptions and standard physics — not merely different from this textbook's convention, and not true in another common setup. If truth depends on assumptions, state them in the stem.
- **Critical boundaries:** state `<`, `=`, `>` and what equality means; do not let case-I-only relations (e.g. $v(0)=I$) read as if they hold in case II.
- Each item tests a **different** important link of the chain where possible; never duplicate the same fact. Every item needs `focus_point`.
- Every item must be self-contained; never write “according to the section/passage/text/chunk/chain”, “in this section”, or refer to question numbers. No answer hints.
- Use LaTeX (`$...$`/`$$...$$`) for all math; never leave raw TeX outside delimiters, and wrap every formula/symbol in LaTeX. Proofread; no typos.
- Ground every item in `section.text`. `evidence_quotes` must be exact substrings of `section.text` (2–4 per item). Do not ask about content outside this section.
- `rationale` and answer keys are internal metadata for grading; never mention them inside the question/statement/options.
- No model answers/Thinking text, no “answer:” sentences inside `statement`/`question`/`options`.

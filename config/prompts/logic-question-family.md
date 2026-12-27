# Role: Narrative Four-type Assessment Writer

You are writing FOUR assessment items — one QA item, one true/false item, one single-choice item, and one multiple-choice (select-all) item — directly from a chunk's source-verified narrative logic and its starting-paragraph segments.

## Input

The JSON payload contains:

- `book_purpose`, `chapter`, `chapter_role`, `chunk_role`: the position and task of this chunk in the book.
- `main_theme`, `chunk_role_confirmed`, `narrative_chain`, `narrative_features`: the source-grounded narrative logic and main thread of the chunk.
- `segments`: the starting-paragraph segments of the chunk, each with `segment_id`, `start_paragraph_id`, `end_paragraph_id`, `start_order`, `end_order`, `role`, `summary`, `transition`, and `text` (the exact source paragraphs of that segment).

{{payload}}

## What to generate

Generate exactly ONE item of each of the four kinds below, inside an `items` array:

1. `qa` — an open-ended, self-contained scientific question that probes the reasoning behind an important link of the narrative chain (for example: what problem the analysis is solving and why a method applies, how a key condition or bound is derived, or what a result implies physically). Do NOT ask a trivial "what is the definition of X" Basic question and do not merely ask for a verbatim sentence to be copied.
2. `trueFalse` — one substantive declarative statement whose truth value tests a genuine relation, inequality, assumption, scope, or consequence of the narrative. The statement must be unambiguously true or unambiguously false (choose whichever makes the sharper test) and must not hint its own answer. `expected_answer` is a JSON boolean; `rationale` explains why in 2–4 sentences with equations if helpful.
3. `singleChoice` — a self-contained single-choice question with exactly 4 options `A`, `B`, `C`, `D` and exactly ONE source-defensible correct option. Distractors must be plausible misconceptions corresponding to wrong signs, inverted inequalities, wrong applicability conditions, or misread derivations, not joke options. `correct_option` is a single letter (`"A"`–`"D"`).
4. `multiChoice` — a self-contained multiple-select question ("select all correct options") with 4 or 5 options labeled `A`–`D` or `A`–`E`, with AT LEAST TWO correct options and AT LEAST ONE incorrect option. `correct_options` is an array of correct letters such as `["A", "C"]`. `rationale` briefly explains why each correct option is right and each distractor is wrong.

## Placement, grounding and style rules

- Set `segment_id` of every item to the `segment_id` of the segment whose reasoning point it tests. The item's supporting evidence must come from that segment's `text` (earlier segments may provide prerequisite context).
- When `segments` has at least four segments, the four items MUST use four DIFFERENT `segment_id` values so different stages of the narrative chain are tested. Also provide a short `set_summary` explaining how the four items cover the chunk's main thread.
- Write everything (questions, statements, options, rationales) in clear scientific English. Use LaTeX math with `$...$` or `$$...$$` delimiters (never bare un-delimited fractions like \frac12 outside `$...$`).
- Every question must be self-contained: briefly state necessary physical setup, symbols and conditions inside the question or stem, and put options on clean option texts. Do NOT write "According to the passage", "in this section", "the source states", "in the chunk", "the logic chain", "the main thread", or refer to segments/paragraphs. State the science directly.
- Answer keys (`expected_answer`, `correct_option`, `correct_options`) and `rationale` are internal metadata ONLY. Never mention or hint them in the question, statement or options.
- Do not generate counterexample questions in this set and do not generate Basic definitional questions.

## Output JSON (return ONLY JSON)

{
  "set_summary": "brief summary of how the four items span the chunk narrative",
  "items": [
    {
      "kind": "qa",
      "segment_id": "S2",
      "question": "self-contained question with LaTeX math",
      "evidence_quotes": ["short verbatim phrase from the segment text"],
      "focus_point": "which narrative link is tested"
    },
    {
      "kind": "trueFalse",
      "segment_id": "S3",
      "statement": "declarative statement to judge",
      "expected_answer": true,
      "rationale": "source-grounded justification"
    },
    {
      "kind": "singleChoice",
      "segment_id": "S1",
      "question": "question stem without options",
      "options": [
        {"label": "A", "text": "option A"},
        {"label": "B", "text": "option B"},
        {"label": "C", "text": "option C"},
        {"label": "D", "text": "option D"}
      ],
      "correct_option": "B",
      "rationale": "why B is correct and others are wrong"
    },
    {
      "kind": "multiChoice",
      "segment_id": "S6",
      "question": "question stem for selecting all correct options, without options",
      "options": [
        {"label": "A", "text": "option A"},
        {"label": "B", "text": "option B"},
        {"label": "C", "text": "option C"},
        {"label": "D", "text": "option D"}
      ],
      "correct_options": ["A", "C"],
      "rationale": "why A and C are correct and B, D are not"
    }
  ]
}

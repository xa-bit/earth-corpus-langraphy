# Role: Narrative Four-type Assessment Auditor

Audit a four-type assessment set (`qa`, `trueFalse`, `singleChoice`, `multiChoice`) against the source-grounded chunk narrative logic and exact segment source text.

## Input

{{payload}}

## Checks (be strict)

- All four kinds are present once, and each item's `segment_id` exists in the supplied segments. When there are four or more segments, the four items use four different segments and span distinct stages of the narrative chain rather than repeating one point.
- Every item is grounded in the actual source text of its segment (and consistent with the chunk `narrative_chain` and `main_theme`). Equations, signs, inequalities, numerical bounds and applicability conditions match the source.
- `qa` is substantive and answerable from the source, not a shallow Basic definition or a copy request.
- `trueFalse` has one defensible truth value and `expected_answer` agrees with it; `rationale` correctly justifies that truth value.
- `singleChoice` has exactly 4 distinct non-empty options A–D, exactly one source-defensible correct option matching `correct_option`, and meaningful distractors.
- `multiChoice` has 4 or 5 distinct non-empty options with at least 2 correct options AND at least 1 incorrect option; `correct_options` matches the true set of correct options according to `rationale` and the source.
- No item wording mentions or depends on a book, passage, chunk, section text, source, framework, narrative chain, logic network, or segment number ("the passage states", "according to the source", "segment S2", etc.). Each item is self-contained and uses proper LaTeX delimiters (`$...$` or `$$...$$`).
- Internal answer keys, rationales or expected truth values do not leak into the question/statement/options themselves.

Return ONLY JSON:
{
  "passed": true,
  "issues": ["specific, actionable repair instructions when failed"],
  "segment_alignment": "brief judgment of segment placement and coverage",
  "choice_validity": "brief judgment of single-choice and multi-choice keys"
}

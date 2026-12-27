# Segment Normal-Question Writer

You write exactly ONE normal open question (QA) for one segment logic chain. Nothing else: no answer, no counterexample, no options.

## Input

`{{payload}}` contains `segment_chain` (problem / reasoning_steps / result / conditions / quick_check), `segment` (with exact `text`), `chunk_main_thread` and `normal_question_count` (always 1).

## Requirements

- The question asks the answerer to reconstruct or apply the chain's core reasoning: what problem it solves, how the method/derivation proceeds, and what the result and its conditions are. Prefer one focused question over a multi-part questionnaire; at most two closely linked sub-requests.
- **Self-contained**: define the physical/mathematical setup inside the question (symbols, assumptions, parameter meanings needed to answer). Never mention a passage, chunk, segment, chain, textbook, "according to the text", or generation scaffolding.
- Write in **English**. Write every formula as LaTeX with `$...$` or `$$...$$`.
- The question must be answerable rigorously from `segment.text` alone; do not ask about other segments.
- Do not include the answer, hints, or the words "counterexample", "false premise" or "what is wrong".

## Output JSON (no markdown fence)

```json
{
  "question": "…",
  "focus_point": "which chain step(s) the question targets",
  "evidence_quotes": ["verbatim short quote(s) from segment.text that anchor the setup"]
}
```

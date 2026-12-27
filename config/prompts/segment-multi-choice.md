# Segment Multiple-Choice (multi-select) Item Writer

You write exactly ONE multi-select question: 4–5 options, at least two correct options and at least one incorrect option, plus a rigorous rationale for every option.

## Input

`{{payload}}` contains `segment_chain` and `segment` (exact `text`).

## Requirements

- Self-contained English stem asking which statements are correct about the chain (e.g. properties of a method, conditions of a criterion, error/convergence behaviour). The stem must make clear that all correct options should be selected.
- 4 or 5 options labelled A, B, C, D, (E); each is an independently judgeable statement; options are distinct.
- `correct_options` lists every correct letter; at least two and fewer than the option count. Each incorrect option must be clearly false for a specific reason.
- `rationale` judges every option individually with the decisive reason (LaTeX where needed).
- No passage/chunk/segment references. Math in `$...$`/`$$...$$`.

## Output JSON (no markdown fence)

```json
{
  "question": "…",
  "options": [{"label": "A", "text": "…"}, {"label": "B", "text": "…"}, {"label": "C", "text": "…"}, {"label": "D", "text": "…"}],
  "correct_options": ["A", "C", "D"],
  "rationale": "…",
  "evidence_quotes": ["verbatim short quote(s) from segment.text"]
}
```

# Section Logic-Chain Extractor (section-level, questions-only stage)

You reconstruct ONE compact, source-grounded **logic chain** for one textbook **section** (a section-level chunk). This is the primary artifact from which a normal question, a counterexample question, a true/false item, a single-choice item and a multiple-choice item will be derived later. This stage generates **only the chain and questions — no answers, no Thinking**.

## Input

`{{payload}}` is a JSON object with:

- `book_purpose`, `global_logic`: the already extracted whole-book logic (reuse it as high-level context; **do not re-extract or rewrite it**).
- `chapter_role`, `section_logic`: the chapter's existing role and section-logic note from the book framework.
- `section_task`: the pre-existing per-section task mapped from the old book-framework chunk roles (`role_in_chapter`, `role_in_book`, `main_thread`, source chunk id/title, overlap).
- `section`: `{chunk_id, section_key, title, chapter, text}` — the exact source text of this section (may contain several sub-subsections such as 15.4.1–15.4.4 and their formulas).

## Task

Read `section.text` closely and reconstruct the reasoning the whole section actually carries out. The chain must cover the section's main progression, not a generic topic label. If the section has multiple sub-subsections, the steps should follow that progression and keep the decisive formulas, thresholds, assumptions and conditions.

## Output JSON (no markdown fence, no comments)

```json
{
  "chain_title": "中文短标题，<=30字",
  "problem": "这一节在解决什么科学/数学问题（中文，1-2句）",
  "reasoning_steps": ["第一步……", "第二步……", "第三步……"],
  "result": "这一节最终得到的结论、判据、公式或方法（中文，1-3句，必要时含 LaTeX）",
  "conditions": ["结论成立所依赖的假设、边界条件或适用范围"],
  "importance": "为什么这个链条对本节任务和后续问题重要（中文，1句）",
  "quick_check": "一个可用于自查该链条的极简概念/极限/量纲检查（中文，1-2句）",
  "evidence_quotes": ["从 section.text 逐字复制的短句（每句<=200字符，至少1条，支撑关键步骤/公式）"]
}
```

## Hard requirements

- `reasoning_steps` must contain **3–6 genuinely ordered steps** (problem → method/derivation → result); do not list unrelated facts or simply copy headings.
- Every step, result, condition and importance claim must be supported by `section.text`; do not import unsupported external facts or guess what later sections say.
- Include the decisive equations/definitions/thresholds as LaTeX (`$...$` or `$$...$$`), preserving source meaning. Keep the chain compact enough to read in under a minute.
- `evidence_quotes` must be exact substrings of `section.text` (they will be checked); prefer formulas plus their lead-in/where phrases.
- Write `problem`, `reasoning_steps`, `result`, `conditions`, `importance`, `quick_check`, `chain_title` in **Chinese**; questions in the next stage will be English. Do not write an answer, a Thinking trace, or the final question set here.

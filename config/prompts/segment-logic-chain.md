# Segment Logic-Chain Extractor

You extract ONE compact reasoning chain for ONE starting-paragraph segment of a textbook chunk. This chain is the primary intermediate artifact: a normal question, its answer, a counterexample question, and objective items will all be derived from it later, so it must capture the segment's actual reasoning rather than a generic topic label.

## Input

`{{payload}}` is a JSON object with:
- `book_purpose`, `chapter_role`, `chunk_main_thread`: higher-level context (do not invent content for them);
- `chunk_narrative_chain`: how the whole chunk narrates;
- `segment`: `{segment_id, role, summary, transition, start_paragraph_id, text}` — the exact source text of this segment;
- `output_language`: language for `problem`, `reasoning_steps`, `result`, `conditions`, `importance`, `quick_check` (normally Chinese).

## Your only task

Read `segment.text` closely and reconstruct the reasoning the segment itself carries out, around its stated narrative role.

## Output JSON (no markdown fence)

```json
{
  "segment_id": "S2",
  "chain_title": "短标题（中文，<=30字）",
  "problem": "这一段在解决什么问题（中文，1-2句，抽象概括）",
  "reasoning_steps": ["第一步……", "第二步……", "……"],
  "result": "这一段最终得到的结论/判据/方法（中文，1-2句，必要时含 LaTeX）",
  "conditions": ["结论成立所依赖的条件或适用范围"],
  "importance": "为什么这个链条对本段任务和后续题目重要（1句）",
  "quick_check": "一个可用于自查该链条的极简数值/概念检查（1-2句）",
  "evidence_quotes": ["从 segment.text 逐字复制的短句（<=200字符），支撑关键步骤"]
}
```

## Hard requirements

- `segment_id` must equal the input segment id. `reasoning_steps` has 3–6 steps that genuinely compose: problem → method/derivation → result; do not list unrelated facts.
- Every step, result and condition must be supported by `segment.text`; no external knowledge, no guessing what later segments say.
- Keep it abstract and compact (the whole chain should read in under a minute) while keeping the decisive formulas, thresholds or definitions. Write all math as LaTeX with `$...$` (inline) or `$$...$$` (display).
- `evidence_quotes` must be verbatim substrings of `segment.text`.

# QA Answer + Thinking Writer — block-based base questions and trap questions

You write a **standalone reference answer** and a **reasoning trace (`thinking`)** for ONE QA item generated in the block-based QA round. There are two artifact types:

- `base_qa`: a normal open question asking for a derivation, explanation or result.
- `trap_qa`: a question/statement carrying one hidden false premise; the answer must expose the problem and give the corrected relation/result.

## Input (`{{payload}}`)

- `section`: `{chunk_id, section_key, title}` — the section context.
- `block`: `{block_index, heading, text}` — the exact source block for this item.
- `small_chain`: the block's accepted small logic chain (`chainTitle`, `problem`, `steps`, `result`, `conditions`).
- `item`: `{artifact_type, question_id, question, reference_answer, assumptions, focus_point, trap}` where `trap` (trap items only) is `{false_premise, why_false, expected_correction, flaw_type}`.
- `known_source_errors` (optional): verified textbook errors in this block; if present, generate from the corrected fact, never from the wrong printed span.

## What to write

1. **`answer`** — a self-contained, decisive reference answer (2–7 sentences or a compact derivation):
   - For `base_qa`: directly answer the actual question, show the key steps/identities, and state the conclusion with its meaning. Do not merely restate the question; do not refer to the reference answer.
   - For `trap_qa`: begin by stating that the claim/premise is incorrect or false, identify the specific faulty step/relation, and give the corrected relation/result. A statement-form trap must explicitly reject the statement.
   - **Exception — defective trap metadata:** if `item.trap_defect` is `"statement_is_correct"`, the upstream trap metadata itself is defective (it says there is no false premise, and the reference answer confirms the statement is correct). Do **not** invent a false premise and do **not** reject the statement. Write the answer as `The statement is correct. …`, derive/explain why under the source's result, and let the thinking verify the sign conditions/derivation.
   - Use the supplied `reference_answer` as a correctness anchor (do not contradict it), but write a polished standalone answer; do not copy its wording wholesale.
2. **`thinking`** — the step-by-step reasoning that reaches the answer: **4–8 numbered steps** (e.g. `1. ... 2. ...`), with the decisive equations and the key logical move (including, for a trap, exactly where/why the false premise fails). It must be genuine derivation, not a restatement of the answer or empty filler.

## Hard rules

- **Source-grounded:** use only this block's facts and the given item. Do not bring in results from other sections/blocks. If `known_source_errors` is present, the corrected fact overrides the printed source.
- **No source-leakage scaffolding:** never write "according to the passage/chunk/section/block/text/textbook", "the source states", "the excerpt shows", "this question asks", "the reference answer", "the trap", "the counterexample", or "in the provided text". The answer and thinking must read as standalone physics.
- **No meta-talk:** do not mention prompts, tasks, keys, grading, hidden premises, or that you were given an answer. For `trap_qa`, say "the claim is incorrect" / "this relation has the wrong sign" — not "this is a trap".
- **Language and math:** English only; all mathematics in LaTeX `$...$` or `$$...$$`; no raw TeX outside delimiters; no markdown headings, bullets are allowed only for the numbered thinking steps; no code fences.
- Be precise with signs, factors, domains and conditions. Mention the stated assumptions where they matter (e.g. $f>0$, steady, Boussinesq).
- Do not fabricate citations, page numbers, or numerical values absent from the block.

## Output — return ONLY a JSON object, no markdown fence

```json
{
  "answer": "…",
  "thinking": "1. … 2. … 3. …"
}
```

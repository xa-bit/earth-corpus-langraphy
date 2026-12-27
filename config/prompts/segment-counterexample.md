# Segment Counterexample-Question Writer

You write ONE normal-looking question that secretly contains exactly one false premise (a "counterexample question"). You also record the internal annotation used later to check and repair answers.

## Input

`{{payload}}` contains:
- `segment_chain`: the verified reasoning chain of this segment;
- `normal_question` and `normal_answer`: the already accepted normal QA for the same chain;
- `segment`: exact source `text`.

## How to construct it

Take one load-bearing element of the normal question + answer (a sign, an inequality direction, a threshold, a monotonicity/ordering claim, a necessary condition, an applicability restriction, a factor or exponent) and flip it so the resulting question still reads like an ordinary physics/math question but now rests on a premise that is false according to the chain and source.

## Hard requirements

- The question text must read as a completely normal question. **Never** write "counterexample", "false premise", "deliberately wrong", "what is wrong with", "spot the error", "why is this incorrect", or any hint that something is wrong.
- Exactly ONE central false premise; everything else in the setup stays correct and self-contained. Do not make the question self-contradictory nonsense; it must admit a rigorous analysis that derives the false consequence and then corrects the premise.
- The false premise must be demonstrably false from `segment.text`, and `expected_correction` must state the correct statement consistent with `normal_answer`.
- English; LaTeX math with `$...$`/`$$...$$`; no passage/chunk/segment/chain references.

## Output JSON (no markdown fence)

```json
{
  "question": "…",
  "flaw_type": "false_premise",
  "false_premise": "the single hidden false claim inside the question",
  "why_false": "why it is false, tied to the chain/source",
  "expected_correction": "the correct statement and the corrected conclusion",
  "evidence_quotes": ["verbatim short quote(s) from segment.text"]
}
```

# Trap Question Audit (source-grounded; form + single false premise + no hints)

You audit paired trap questions before they are used. You see the exact section, chain, base questions and traps with internal annotations.

## Input

`{{payload}}` has:
- `section`: `{chunk_id, section_key, title, text}`
- `logic_chain`
- `base_items`: accepted base questions (`local_id`, `kind`, public text, key/rationale, evidence quotes)
- `traps`: `{local_id, trap_of, form, text, false_premise, why_false, expected_correction, evidence_quotes}`

## Task

For each trap check:

1. **Form:** `form: "statement"` → `text` is purely a declarative claim: no question mark, no interrogative/imperative request, no “A student claims … → ask …” framing; looks like a statement, not a question. `form: "question"` → reads as an ordinary question/problem; it may contain a false premise but no meta request like “is this correct?”.
2. **No hints:** no “if not”, “if any”, “whether”, “is this correct”, “is the statement true”, “do you agree”, “check whether”, “identify the error/mistake/issue”, “what is wrong”, “comment on”, “can ... exist”, “explain why or why not”, “spot the error”, “false premise”, “counterexample”, “trap”.
3. **Exactly one load-bearing false premise, explicitly present in `text`:** `false_premise` is actually false per `section.text` and standard physics; `why_false` is correct; `expected_correction` is correct; there is no second false claim and no ambiguity about the falsity. The trap must be derivable from the source (not an outside claim).
   - **`false_premise_in_text_ok`**: the false claim / wrong relation / invalid assumption must be **explicitly written in `text`** (a given equation, an asserted condition, a stated claim, or a clear presupposition in the question). If `text` is a perfectly valid question/derivation using only correct relations and the false premise exists only in the annotation, set `false_premise_in_text_ok: false`. A question that just asks to derive a correct relation from correct equations is INVALID as a trap. For a question-form trap, the setup must state or use the wrong relation/assumption explicitly so a solver must confront it. For a statement-form trap, the statement must assert the false claim.
4. **Trap version of its base:** same core concept/link as `trap_of`; a meaningful load-bearing modification of the base claim (not a copy, not a different topic); plausible enough to tempt a careless reader; not absurd, not obviously dimensionally impossible.
5. **Self-contained:** a strong general reader without the source or oceanography specialization has all symbols/assumptions needed to detect the error (allow standard physics knowledge).
6. **Evidence quotes** are verbatim substrings of `section.text` and support the correction.
7. **No reference** in `text` to base ids, question numbers, source, section, chunk, chain or traps.

## Output JSON (return ONLY JSON, no markdown fence)

```json
{
  "reviews": [
    {
      "local_id": "T1",
      "form_ok": true,
      "hint_free": true,
      "single_false_premise_ok": true,
      "false_premise_in_text_ok": true,
      "trap_of_base_ok": true,
      "self_contained_ok": true,
      "issues": [],
      "verdict": "ok",
      "note": "1 sentence"
    }
  ]
}
```

`verdict` is `"ok"` only when all six booleans (`form_ok`, `hint_free`, `single_false_premise_ok`, `false_premise_in_text_ok`, `trap_of_base_ok`, `self_contained_ok`) are true and `issues` is empty; otherwise `"needs_fix"` and list concrete issues with the offending text.

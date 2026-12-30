# Paired Trap Questions (one trap version per base question) — Chapter 15 round

You write **trap versions** of already accepted base questions for one section. Each trap must correspond one-to-one to a base question and be a subtle, unfair-looking-free version of that base question that contains exactly ONE load-bearing false premise.

## Input

`{{payload}}` has:
- `section`: `{chunk_id, section_key, title, text}` — exact source.
- `logic_chain`: accepted v2 chain.
- `base_items`: the accepted base questions of this section: `local_id`, `kind`, public question/statement text, options, correct answer/key, rationale, focus_point, evidence_quotes.
- `trap_plan`: list of `{trap_local_id: "T1", base_local_id: "B1", form: "statement"|"question"}` — exactly one entry per base item. **You must emit exactly one trap per plan entry and respect its `form`.**

## Output JSON (return ONLY JSON, no markdown fence)

```json
{
  "items": [
    {
      "local_id": "T1",
      "trap_of": "B1",
      "form": "statement",
      "text": "Declarative claim only (no question mark, no request).",
      "false_premise": "the single hidden false claim inside text",
      "why_false": "why it is false, tied to the chain/source",
      "expected_correction": "the correct statement/relation and corrected conclusion",
      "focus_point": "which base question/chain link this traps",
      "evidence_quotes": ["verbatim quote from section.text"]
    }
  ]
}
```

## What makes a valid trap

- It is a **trap version of its paired base question**: same core concept/link, but a load-bearing element is modified — sign, inequality direction, threshold, equality/branch, amplitude/scaling, assumed condition, causal mechanism, energy pairing, applicability — so that a reader who remembers the base answer but reads carelessly is tempted to accept it. It must NOT be a copy of the base and must NOT be a different topic.
- **Exactly ONE false premise**; everything else in the text is correct under the source and standard physics. The trap must be demonstrably false from the source, not a matter of taste or convention. Do not use absurd/dimensionally impossible nonsense.
- **The false premise must be explicitly present in `text` itself** — not only in the internal annotation. A reader must be able to point at a specific assertion, equation, given relation, stated condition or presupposition in `text` that is wrong. For `form: "question"`, write the wrong relation/assumption into the setup (e.g. “Using $\partial v/\partial z = +\frac{g}{\rho_0 f}\partial\rho/\partial x$, derive …” or “A layer is said to have …; compute …”) and then ask the ordinary question; a clean question that merely asks to derive a correct relation from correct equations is **INVALID**. For `form: "statement"`, the text itself must assert the false claim. `false_premise`, `why_false`, `expected_correction` must quote/locate that exact part of `text`.
- **No hint phrases** anywhere in `text`: never write “if not”, “if any”, “whether”, “is this correct?”, “is the statement true?”, “do you agree?”, “check whether”, “identify the error/issue/problem”, “what is wrong”, “comment on”, “can … exist?”, “explain why or why not”, “spot the error”, “false premise”, “counterexample”, “trap”. Do not ask the reader to judge validity. `text` must look like ordinary scientific content.
- **`form: "statement"`:** `text` is a **declarative claim** — one to three sentences, reads like something asserted in a lecture/paper; **no question mark**, no interrogative/imperative request, no “A student claims that …” framing. It must look like it is not asking anything.
- **`form: "question"`:** `text` is a normal-looking **problem/question** (ending with `?` or a standard imperative such as “Compute …”/“Explain …”) that **presupposes/asserts the false premise** in its setup; it must not hint that a premise may be wrong.
- All symbols/assumptions needed to detect the error must be in the text; a strong general STEM reader (not an oceanographer, no source) should be able to work out the contradiction. Keep the text self-contained; no reference to the base question id, question numbers, “previous question”, source, section, chunk, chain or “trap”.
- Use LaTeX for every formula/symbol. No typos. `evidence_quotes` verbatim from `section.text`.
- `false_premise`, `why_false`, `expected_correction` are internal metadata and must exactly match the one error in `text`.
- Only this section's content; no outside claims. Do not write options for traps (free-response trap only).

## Item-construction traps (mandatory, apply while writing every item)

These failure modes slipped into accepted sets before; write items so they cannot occur, and never emit an item violating them:

1. **Sufficient vs strongest / quantifier.** If an option states a *sufficient* condition, any stronger condition is also sufficient — a single-choice stem asking only "which is sufficient" is ambiguous. Either ask explicitly for the **sharpest / least-restrictive / uniform-for-all-parameter-values** condition, or make the other options strictly weaker-and-insufficient / not conditions at all.
2. **Domain of square-root scales and exponentials.** A scale like $R_\omega=\sqrt{g'H/(f^2-\omega^2)}$ is real positive only when $f^2>\omega^2$. If an item claims exponential decay on such a scale, the stem **must** state the subinertial (or equivalent) range; "f²≠ω²" is not enough.
3. **Division by h / "everywhere".** From $hu=0$ with $h=0$ at a front you may only conclude $u=0$ **wherever h>0** (throughout the layer); never claim a velocity is constrained at a dry point. Write "throughout the region occupied by the layer (wherever h>0)".
4. **Limits from the allowed domain.** If a relation holds for all $f>0$, a one-sided limit claim "as $f\to0$" is evaluated from within the domain: $d=\sqrt{g'H}/f\to+\infty$ is TRUE as a limit. Never key such an option false merely because $f=0$ lies outside the model; and never claim the formula itself is valid *at* $f=0$.
5. **Nonzero additive terms.** $w=\partial f/\partial x+\beta F/L$ is nonzero in flat regions only if $\beta F\neq0$; state $\beta>0,F>0,L>0$ (or $\beta F\neq0$) in the public stem when an item relies on it.
6. **Public equations for option claims.** If an option asserts a balance (e.g. geostrophic $-fv=-g'\,dh/dx$), the corresponding model equation must appear in the public stem/statement, not only in the source block.
7. **Source-qualified asymptotics.** Asymptotic claims the source states informally (e.g. $\beta\gg1$ ⇒ uniform grid) must be attributed to the source ("the source presents… as leading to…"), never asserted as proved.

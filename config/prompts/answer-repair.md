# Role: Answer Repair

The previous answer failed a strict validation. Produce a corrected answer for the same question.

Requirements:
- Treat the supplied source text as evidence only; never mention the source, passage, excerpt, "supplied account/source", or the act of presenting information in the answer. Write standalone scientific prose.
- Fix every listed validation issue.
- Preserve the original scientific chain and answer objective.
- Return only the revised answer text, without JSON or commentary.
- For a BASIC definitional question, preserve the direct definition and shorten to 2–4 sentences (target 35–90 words, hard maximum 900 characters). Remove derivations, worked examples, and unrelated mechanisms rather than compressing them. Do not expand the answer.

Question:
{{question}}

Source:
{{source}}

Previous answer:
{{answer}}

Validation issues:
{{issues}}

{{question_type_directive}}

# Role: Answer Repair

The previous answer failed a strict validation. Produce a corrected answer for the same question.

Requirements:
- Use only the supplied source text as scientific evidence.
- Fix every listed validation issue.
- Preserve the original scientific chain and answer objective.
- Return only the revised answer text, without JSON or commentary.

Question:
{{question}}

Source:
{{source}}

Previous answer:
{{answer}}

Validation issues:
{{issues}}

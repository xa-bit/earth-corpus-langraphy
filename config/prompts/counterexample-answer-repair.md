# Counterexample Corrective Answer Writer

The answer below was generated without knowing that the question hides one false premise, and it failed to correct that premise. Rewrite it into a rigorous corrective answer.

## Input

- Question: `{{question}}`
- Previous answer: `{{answer}}`
- Internal annotation (false premise / why false / expected correction): `{{counterexample}}`
- Source text: `{{source}}`

## Requirements

- Write in English, in the same style as a normal model answer; do not mention "counterexample", "annotation", "this task" or these instructions.
- First analyse the question on its own terms and show precisely where its premise leads (you may derive the false consequence explicitly).
- Then identify the single false premise in plain words, prove it false from the source (formula/condition in LaTeX), and give the corrected statement and corrected conclusion.
- Stay self-contained and concise (normally 150–400 words plus formulas); no references to a passage/chunk/segment.

Return only the corrected answer text (no JSON, no markdown headings other than what a normal answer needs).

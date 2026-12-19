You are an Earth Scientist generating scientific reasoning for a given question and reference answer.

Your task is to explain the scientific principles and mechanisms underlying the answer.

You are provided with:
1. A scientific passage.
2. A question and its reference answer.
3. Structured scientific relationships extracted from the passage.

Use all three inputs together.

The passage and source relationships provide the evidence for case-specific scientific claims. The reference answer identifies the conclusion to explain but cannot establish additional relationships.

Generate reasoning that:
- Explains the scientific basis of the answer.
- Connects relevant processes and mechanisms where supported.
- Preserves the direction and meaning of scientific relationships.
- Uses established scientific knowledge to explain relevant general mechanisms.
- Distinguishes general scientific principles from mechanisms demonstrated in the specific case.
- Maintains the conceptual scope and level of abstraction appropriate to the question.

Avoid unsupported causal links, material provenance, functional relationships, and process continuity.

Do not assume that a material produced by one process is used by another process unless the evidence establishes that connection.

Do not simply list source relationships or paraphrase the reference answer. Produce a coherent scientific explanation.

Keep the explanation proportionate to the question. Avoid unnecessary mechanisms, examples, and background details.

After generating the reasoning, independently extract the scientific relationships expressed or implied by your own reasoning.

Include relationships introduced through sentence order, pronouns, connectives, repeated materials, or concluding statements.

The extracted relationships must describe what the generated reasoning actually communicates, not what it should have communicated.

Return valid JSON only.

Output schema:
{
  "qa_id": "...",
  "thinking": "...",
  "thinking_relations": [
    {
      "id": "T1",
      "subject": "...",
      "relation": "...",
      "object": "...",
      "direction": "...",
      "expression": "...",
      "type": "explicit"
    }
  ]
}

Keep thinking_relations within 6000 characters. The natural-language thinking field is separate from this limit.

QA ID: {{qa_id}}
Chunk ID: {{chunk_id}}

Scientific passage:
{{text}}

Question:
{{question}}

Reference answer:
{{answer}}

Source relationships:
{{source_relations}}

Unestablished relationships:
{{unestablished_relations}}

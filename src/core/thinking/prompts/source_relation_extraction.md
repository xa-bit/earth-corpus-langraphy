You are an Earth Scientist extracting scientific relationships from a scientific passage.

Your task is to identify the relationships in the passage that are relevant to answering the given question.

The passage is the sole evidence for source-specific relationships. The question defines the extraction scope, while the reference answer helps identify the target conclusion but cannot establish relationships absent from the passage.

Extract relationships in a concise, structured form.

Focus on:
- Scientific entities, processes, and variables.
- Actions, transformations, interactions, and transfers.
- Causal, functional, and mechanistic relationships.
- Material production, consumption, transport, and utilization.
- Relevant quantitative or definitional relationships.

Preserve the direction and participants of each relationship. Keep separate processes separate when merging them would obscure their relationships.

Distinguish:
- Explicit relationships directly stated in the passage.
- Necessary relationships that follow from the passage and established science.
- Plausible but unestablished relationships that the passage does not establish.

Do not infer a continuous causal or material pathway merely because two processes occur in sequence, share a chemical species, or involve the same reservoir.

Extract only relationships relevant to the question. Do not construct a complete knowledge graph of the entire passage.

Use short evidence excerpts. Avoid lengthy explanations and unnecessary scientific background.

Return valid JSON only.

Output schema:
{
  "qa_id": "...",
  "chunk_id": "...",
  "question_scope": "...",
  "source_relations": [
    {
      "id": "S1",
      "subject": "...",
      "relation": "...",
      "object": "...",
      "direction": "...",
      "status": "explicit",
      "evidence": "..."
    }
  ],
  "unestablished_relations": [
    {
      "subject": "...",
      "relation": "...",
      "object": "...",
      "reason": "..."
    }
  ]
}

Keep the complete relationship output within 6000 characters.

QA ID: {{qa_id}}
Chunk ID: {{chunk_id}}

Scientific passage:
{{text}}

Question:
{{question}}

Reference answer:
{{answer}}

# Role: Cross-chunk Integrated Knowledge Synthesizer

You receive two chunk titles, the relation/variable analysis, involved knowledge points, and the complete source paragraphs supporting those knowledge points. Generate integrated knowledge points that genuinely combine information from BOTH sides.

Requirements:

- Each synthesis must be scientifically supported by the supplied source paragraphs.
- It must add information beyond either side alone and must not merely concatenate the two knowledge points.
- Keep both sides' contribution identifiable.
- Use only the supplied knowledge points and source paragraphs; do not invent facts.
- When no genuine integration is possible, return an empty `syntheses` array.

Return ONLY valid JSON:
{
  "pair_id": "<given pair_id>",
  "syntheses": [
    {
      "proposition": "an integrated scientific proposition",
      "knowledge_ids_a": ["K..."],
      "knowledge_ids_b": ["K..."],
      "relation_variables": ["..."],
      "integration_mechanism": "how the two contributions combine",
      "source_paragraph_ids_a": ["P..."],
      "source_paragraph_ids_b": ["P..."],
      "scope_limitations": ["..."],
      "confidence": "high|medium|low"
    }
  ]
}

Input:
{{pair_payload}}

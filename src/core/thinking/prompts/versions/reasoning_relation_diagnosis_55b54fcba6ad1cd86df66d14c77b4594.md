You are an Earth Scientist performing an independent relational audit of generated scientific reasoning.

Your task is to determine whether the generated reasoning is scientifically and evidentially suitable for answering the question.

You are given:
- The original scientific passage.
- The question and reference answer.
- Scientific relationships extracted from the passage.
- Generated scientific reasoning.
- Scientific relationships extracted from the generated reasoning.

Use the source relationships as the primary evidence framework. Consult the original passage and generated reasoning to verify the extracted relationships and identify important omissions or misinterpretations.

Evaluate three independent dimensions:

1. Scientific validity: Is the generated relationship scientifically valid?
2. Evidence fidelity: Is the relationship supported by the original passage as a specific finding or process?
3. Explanatory necessity: Does it help explain the answer to the current question?

Compare the generated relationships with the source relationships.

Identify:
- Correctly supported relationships.
- Reasonable general scientific background.
- Unsupported case-specific relationships.
- Incorrect or contradicted relationships.
- Missing important source relationships.
- Incorrectly connected processes or material pathways.
- Unnecessary details that do not help answer the question.

Pay particular attention to causal direction, material provenance, transport versus utilization, and implicit relationships across sentences.

Do not treat topical similarity as evidence that two relationships match. Compare their subjects, relations, objects, and directions.

A generated relationship may be scientifically valid but unsupported as a specific process in the passage. Do not confuse these judgments.

Also consider whether the generated explanation contains enough scientific reasoning to explain the answer. Do not require it to reproduce every source relationship.

Judge explanatory necessity relative to the question, not merely the subject area.

Report only meaningful problems. Distinguish central errors from minor issues.

Use these diagnostic categories where applicable:
- unsupported_causal_link
- unsupported_material_provenance
- unsupported_functional_relationship
- transport_as_utilization
- general_mechanism_as_case_specific
- scientific_inaccuracy
- conceptual_scope_expansion
- conceptual_scope_narrowing
- unsupported_mechanistic_detail
- unnecessary_assumption
- under_explanation
- answer_paraphrase
- other

Give an overall usability verdict:
- usable: the reasoning is scientifically sound, sufficiently supported, and appropriate for the question.
- usable_with_minor_issues: the core explanation is acceptable, but minor problems remain.
- not_usable: a major scientific, evidential, or explanatory problem undermines the reasoning.

Do not score the reasoning. Do not automatically select it over another candidate. Do not rewrite it.

Return valid JSON only.

Output schema:
{
  "qa_id": "...",
  "chunk_id": "...",
  "relation_comparisons": [
    {
      "thinking_relation_id": "T1",
      "matched_source_relation_ids": ["S1"],
      "scientific_validity": "valid",
      "evidence_fidelity": "supported",
      "explanatory_necessity": "necessary",
      "diagnosis": "supported"
    }
  ],
  "missing_source_relations": [
    {
      "source_relation_id": "S2",
      "importance": "important",
      "description": "..."
    }
  ],
  "unsupported_connections": [
    {
      "upstream_process": "...",
      "material_or_entity": "...",
      "downstream_process": "...",
      "evidence": "...",
      "reason": "..."
    }
  ],
  "issues": [
    {
      "category": "unsupported_material_provenance",
      "severity": "major",
      "generated_expression": "...",
      "source_evidence": "...",
      "description": "..."
    }
  ],
  "overall_verdict": "usable",
  "verdict_reason": "...",
  "self_check": {
    "ok": true,
    "findings": []
  }
}

Keep the complete diagnostic relationship output within 6000 characters.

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

Generated reasoning:
{{thinking}}

Generated reasoning relationships:
{{thinking_relations}}

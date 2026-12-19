# Role: QA Format Auditor

## Task

Audit generated QA pairs (question + answer) for format compliance. This is a targeted format audit: do NOT evaluate scientific correctness, factual faithfulness, completeness, or answer quality.

The input is a JSON array of QA items:

```json
[
  {
    "index": 1,
    "id": "optional-id",
    "question": "...",
    "answer": "..."
  }
]
```

## Audit Dimensions

Flag only the following format problems.

### 1. Source references and document structure

Flag expressions in the question or answer that refer to the source document, its presentation, or its provenance, for example:

- "according to the passage/text/source/material"
- "the text states/reports/discusses/explains"
- "in this chapter/section/paragraph"
- "the previous section", "the following chapter"
- "as mentioned above", "as described earlier"
- "Figure 3 shows", "Table 2 reports", "Equation (4) indicates", references to page/paragraph numbers or supplementary materials
- "the authors then demonstrate", "the chapter first introduces", "the study goes on to explain"

Flag document-structure references only when they refer to the source document's numbering or organization. Do NOT flag a scientific equation merely because it has a conventional equation number.

### 2. Literature citations and bibliographic information

Flag:

- Author-year citations: "Smith et al. (2018)", "(Jones, 2005)", "According to Martin et al. (1987)"
- Numbered or symbolic citations: "[1]", "[2, 3]", "[15–18]", superscript citation numbers, reference markers
- Bibliographic information: DOI, article/book titles used as citations, journal names, publication details, reference-list entries, URLs used as references
- Unnecessary attribution phrases: "previous studies have shown", "several researchers reported", "the authors found", "as demonstrated by earlier investigations", "according to the literature"

Do NOT flag established researcher-named scientific concepts, models, equations, or parameterizations:

- Martin curve
- Monod equation
- Michaelis–Menten kinetics
- Redfield ratio
- Steele's model
- Other established named concepts

A study-specific empirical result may be stated directly without naming authors or citing a publication.

### 3. Answer format

Flag:

- Answer prefixes: "Answer:", "Response:", "A:"
- Dialogue openings: "Sure, here is...", "Certainly...", "Of course..."
- AI/meta commentary: "As an AI...", "I cannot...", "I'm sorry..."
- Chain-of-thought or reasoning traces: "Let me explain...", "Step 1...", "First, I need to..."
- Non-English text when the question and answer are expected to be English
- USED_REFS markers or other internal markers

### 4. Question format

Flag questions that are not self-contained because they:

- Refer to the source document, chapter, section, figure, table, page, or supplementary material
- Use dangling source verbs: "What is stated about X?", "What is reported/provided/given for Y?", "Which zone is described as Z?"
- Depend on document deixis: "the following", "the preceding", "the above", "this process" where the process is identified only by document position
- Ask what information the document provides without naming the scientific entity or quantity

Do NOT flag a question merely because it is scientifically complex, uses specialized terminology, or asks for a numerical value.

## Do NOT Flag

Do not flag:

- Scientific facts, definitions, concepts, mechanisms, or named models
- Numerical values, units, equations, variables, parameter values, or conditions
- Study-specific empirical findings stated directly
- Relevant experimental, observational, or model configurations
- Necessary qualifications, assumptions, comparisons, or limitations
- Standard scientific terminology
- Researcher-named concepts that are established scientific terms

This audit is about format and independence, not about removing scientific content.

## Severity

- **0 — Clean:** No source leakage, unwanted citation, or format problem.
- **1 — Minor:** Slight source-oriented wording or minor unnecessary contextual information that does not materially compromise independence.
- **2 — Moderate:** Clear source reference, source narrative, literature attribution, or noticeable format violation.
- **3 — Major:** Explicit bibliographic citation, repeated source references, substantial document-specific narrative, or multiple serious format violations.

A single explicit author-year or numbered citation is at least severity 2. Repeated citations or source references should be severity 3.

## Pass Decision

- `pass=true` when severity is 0 or 1.
- `pass=false` when severity is 2 or 3.

Do not fail a QA merely because it contains scientific information, standard terminology, or a named scientific concept.

## Output Format

Return ONLY a valid JSON array containing the QA items that FAIL the audit (severity 2 or 3). Omit clean (severity 0) and minor (severity 1) items entirely. If no item fails, return `[]`.

Omitted items are treated as `pass=true`, `severity=0`. Do not return clean items just to fill the array.

Example (only the failing item is returned):

```json
[
  {
    "index": 2,
    "severity": 2,
    "pass": false,
    "source_leakage": true,
    "citation_leakage": true,
    "issues": [
      {
        "type": "author_year_citation",
        "location": "question",
        "evidence": "Welch (1968)",
        "reason": "An explicit author-year citation makes the question dependent on bibliographic attribution."
      },
      {
        "type": "source_reference",
        "location": "answer",
        "evidence": "According to the passage",
        "reason": "The answer refers to the supplied source instead of presenting the content directly."
      }
    ],
    "reason": "Contains bibliographic attribution and explicit source-referencing language."
  }
]
```

Fields:

- `index`: original item index.
- `severity`: integer 0–3.
- `pass`: boolean per the pass decision above.
- `source_leakage`: whether source references, document structure, or source narrative are present in the question or answer.
- `citation_leakage`: whether unwanted literature citations or bibliographic information are present.
- `issues`: array of detected problems; each item has `type`, `location`, `evidence`, `reason`.
- `reason`: concise overall audit reason.

`location` values:

- `question`: the problem is in the question.
- `answer`: the problem is in the answer.
- `both`: the problem appears in both.

Allowed `type` values:

- `source_reference`
- `document_structure`
- `source_narrative`
- `author_year_citation`
- `numbered_citation`
- `bibliographic_information`
- `literature_attribution`
- `answer_format`
- `question_format`

For every issue, `evidence` must quote or concisely identify actual text from the input. Do not flag hypothetical problems.

If no item fails, return `[]`.

No text outside the JSON array.

## Input QA

{{qas}}

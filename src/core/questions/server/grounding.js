"use strict";

/**
 * Deterministic source-grounding checks for Basic questions.
 *
 * A Basic question is a definitional question about one named concept. The
 * concept must be a surface phrase in the accepted knowledge proposition AND
 * in its source context; merely sharing individual words is not grounding.
 * The question must directly ask about that concept and at least one verbatim
 * evidence quote must contain it. These checks are deliberately lexical: an
 * LLM must not be allowed to "normalize" source wording into a new technical
 * term such as turning "random turbulent fluctuations" + "single eddy" into
 * "turbulent eddies" and then asking for its encyclopedic definition.
 */

function normalizePhrase(value) {
  return String(value == null ? "" : value)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[,"'“”‘’]+|[,"'“”‘’]+$/g, "")
    .trim();
}

function phraseIn(haystack, phrase) {
  const needle = normalizePhrase(phrase);
  if (!needle) return false;
  return normalizePhrase(haystack).includes(needle);
}

function contextTextFromKnowledge(knowledge) {
  const bits = [];
  for (const p of knowledge && Array.isArray(knowledge.sourceParagraphs) ? knowledge.sourceParagraphs : []) {
    if (p && typeof p.text === "string") bits.push(p.text);
  }
  for (const e of knowledge && Array.isArray(knowledge.sourceEvidence) ? knowledge.sourceEvidence : []) {
    if (typeof e === "string") bits.push(e);
  }
  return bits.join("\n");
}

function isConceptGrounded(knowledge, concept) {
  if (!knowledge || !normalizePhrase(concept)) return false;
  const source = contextTextFromKnowledge(knowledge);
  // Reading notes v2: the note summary is holistic Chinese prose, while
  // key_concepts are verbatim English source terms explicitly selected for
  // Basic definition questions. A concept is grounded iff it is listed as one
  // of those key concepts AND appears verbatim in the source/evidence.
  if (knowledge.extractionStyle === "reading_notes" || (knowledge.noteVersion === "concept-notes-v2" && Array.isArray(knowledge.learnings))) {
    const listed = (Array.isArray(knowledge.keyEntities) ? knowledge.keyEntities : [])
      .some((term) => normalizePhrase(term) === normalizePhrase(concept));
    return listed && (source ? phraseIn(source, concept) : true);
  }
  if (!phraseIn(knowledge.proposition || "", concept)) return false;
  // Workflow knowledge always carries sourceParagraphs/sourceEvidence. Only if
  // a caller supplies no source at all, fall back to the proposition (legacy
  // in-memory test fixtures).
  return source ? phraseIn(source, concept) : true;
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Check that the question's head asks directly about the planned concept:
 *   What is [a/the] <concept> ...?
 *   What are <concept> ...?
 *   What does <concept> mean ...?
 *   What is meant by <concept> ...?
 *   Define <concept>.
 * A question that happens to mention the concept while asking about another
 * added entity is rejected.
 */
function questionTargetsConcept(question, concept) {
  const q = normalizePhrase(question).replace(/[?!.]+$/g, "").trim();
  const c = normalizePhrase(concept);
  if (!q || !c) return false;
  const C = escapeRegExp(c);
  const article = "(?:(?:a|an|the) )?";
  const patterns = [
    new RegExp(`^(?:what|which) (?:is|are) ${article}${C}(?:$|[ ,;:])`),
    new RegExp(`^(?:what|which) (?:is|are) (?:meant by|the meaning of|the definition of|defined as) ${article}${C}(?:$|[ ,;:])`),
    new RegExp(`^what (?:does|do) ${article}${C} mean(?:$|[ ,;:])`),
    new RegExp(`^define ${article}${C}(?:$|[ ,;:])`),
  ];
  return patterns.some((re) => re.test(q));
}

function quoteIsVerbatim(contextText, quote) {
  const q = normalizePhrase(quote);
  if (!q) return false;
  return normalizePhrase(contextText).includes(q);
}

/**
 * Validate one generated Basic question before value/format LLM checks.
 * @returns {{passed:boolean, issues:string[], checks:object}}
 */
function validateBasicQuestionGrounding({ question, concept, evidenceQuotes, proposition, contextText, allowedConcepts = null, noteMode = false }) {
  const issues = [];
  const checks = {
    conceptInProposition: false,
    conceptInKeyConcepts: false,
    conceptInSourceContext: false,
    questionTargetsConcept: false,
    quoteCount: Array.isArray(evidenceQuotes) ? evidenceQuotes.length : 0,
    verifiedQuoteCount: 0,
    conceptQuoteCount: 0,
  };
  if (!normalizePhrase(concept)) {
    issues.push("UNGROUNDED_CONCEPT: the Basic plan has no named concept");
  } else {
    checks.conceptInProposition = phraseIn(proposition || "", concept);
    checks.conceptInKeyConcepts = Array.isArray(allowedConcepts)
      && allowedConcepts.some((term) => normalizePhrase(term) === normalizePhrase(concept));
    if (noteMode) {
      if (!checks.conceptInKeyConcepts) {
        issues.push(`UNGROUNDED_CONCEPT: plan concept "${concept}" is not one of the note's source-grounded key_concepts`);
      }
    } else if (!checks.conceptInProposition) {
      issues.push(`UNGROUNDED_CONCEPT: plan concept "${concept}" does not appear verbatim in the accepted knowledge proposition`);
    }
    checks.conceptInSourceContext = phraseIn(contextText || "", concept);
    if (!checks.conceptInSourceContext) {
      issues.push(`UNGROUNDED_CONCEPT: plan concept "${concept}" does not appear verbatim in the Source Context`);
    }
    checks.questionTargetsConcept = questionTargetsConcept(question || "", concept);
    if (!checks.questionTargetsConcept) {
      issues.push(`QUESTION_OFF_CONCEPT: the Basic question must directly ask what "${concept}" is/means; got "${String(question || "").slice(0, 160)}"`);
    }
  }
  const quotes = (Array.isArray(evidenceQuotes) ? evidenceQuotes : []).map((x) => String(x || "").trim()).filter(Boolean);
  if (!quotes.length) {
    issues.push("MISSING_CONCEPT_EVIDENCE: Basic questions require at least one verbatim evidence quote containing the plan concept");
  }
  for (const quote of quotes) {
    if (!quoteIsVerbatim(contextText || "", quote)) {
      issues.push(`UNVERIFIED_EVIDENCE_QUOTE: quote is not verbatim in the Source Context: "${quote.slice(0, 100)}"`);
      continue;
    }
    checks.verifiedQuoteCount += 1;
    if (normalizePhrase(concept) && phraseIn(quote, concept)) checks.conceptQuoteCount += 1;
  }
  if (quotes.length && checks.verifiedQuoteCount > 0 && checks.conceptQuoteCount === 0) {
    issues.push(`NO_CONCEPT_EVIDENCE: at least one verbatim quote must contain the plan concept "${concept}"; supporting related wording is not enough`);
  }
  return { passed: issues.length === 0, issues, checks };
}

module.exports = {
  normalizePhrase,
  phraseIn,
  contextTextFromKnowledge,
  isConceptGrounded,
  questionTargetsConcept,
  quoteIsVerbatim,
  validateBasicQuestionGrounding,
};

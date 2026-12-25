"use strict";

/**
 * Output budgets for Basic (definitional) questions.
 *
 * Basic questions ask "What is X?" and are expected to receive a short
 * encyclopedia-style definition. Without an explicit type-aware contract the
 * four-stage answer pipeline and three-stage thinking pipeline use the same
 * "complete scientific synthesis" prompts as advanced questions, which turns
 * Basic answers/thinking into long chunk summaries. The prompt directives below
 * steer generation; the length checks are deterministic hard gates enforced by
 * validateArtifact so an overlong Basic output cannot be accepted.
 */

const BASIC_ANSWER_MAX_CHARS = 900;
const BASIC_ANSWER_TARGET_WORDS = [35, 90];
const BASIC_THINKING_MAX_CHARS = 800;
const BASIC_THINKING_TARGET_WORDS = [40, 100];

function isBasicQuestionType(questionType) {
  return String(questionType || "").trim().toLowerCase() === "basic";
}

function answerTypeDirective(questionType) {
  if (!isBasicQuestionType(questionType)) return "";
  return `

## Question-type output contract — BASIC definitional question

This is a BASIC definitional question (question_type: basic). Its sole objective is a short encyclopedia-style definition of ONE named concept. Do not turn it into a complete review of the chunk or topic.

- Final answer: target ${BASIC_ANSWER_TARGET_WORDS[0]}–${BASIC_ANSWER_TARGET_WORDS[1]} English words in 2–4 sentences; HARD MAXIMUM ${BASIC_ANSWER_MAX_CHARS} characters (whitespace included). A deterministic validation gate rejects an over-length Basic answer.
- Answer structure: (1) one direct definition sentence naming the concept's genus and distinguishing property; (2) at most 1–3 sentences giving only the minimum essential defining properties or relationship. Stop once the concept is defined.
- Exclude unless strictly required to define the concept: full derivations, worked examples, the two-cell/chunk narrative, unrelated mechanisms, broad background, exhaustive limitations, and restatements of the same point.
- Stage 1 extraction, Stage 2 enhanced knowledge, Stage 3 answer and Stage 4 correction must all stay selective for this Basic question: extract only the definitional source information for the target concept; do not integrate the entire chunk inventory; do not expand in correction.
- Every statement must remain grounded in the supplied Source Context; do not add technical terminology absent from the supplied material.
- Write standalone scientific prose: never refer to the source, passage, excerpt, "supplied account/source", or the act of presenting information. State the definition directly.
- When unsure, prefer a shorter scientifically sufficient definition.`;
}

function thinkingTypeDirective(questionType) {
  if (!isBasicQuestionType(questionType)) return "";
  return `

## Question-type output contract — BASIC definitional question

This is a BASIC definitional question (question_type: basic). The thinking section must only make the short definition understandable; it is NOT a full scientific derivation or chunk summary.

- Thinking: target ${BASIC_THINKING_TARGET_WORDS[0]}–${BASIC_THINKING_TARGET_WORDS[1]} English words in 2–5 sentences; HARD MAXIMUM ${BASIC_THINKING_MAX_CHARS} characters inside the thinking tags (whitespace included). A deterministic validation gate rejects over-length Basic thinking.
- Keep the reasoning plan minimal: key facts, reasoning steps and must_preserve items only for what is needed to justify the definition. Do not enumerate the whole chunk, alternative derivations, worked examples or every qualification.
- In the final thinking, explain the meaning of the concept and the essential basis/relationship of the definition. Do not reproduce the complete derivation, the full source equation chain, or unrelated mechanisms merely because they exist in the reference answer/source.
- Do not repeat the reference answer in full or add a second concluding answer.
- Do not add terminology absent from the supplied question/answer/source.
- Write standalone scientific reasoning: never refer to "the supplied account/source", "the passage", "the excerpt", or the act of presenting information.
- When unsure, prefer a shorter scientifically sufficient explanation.`;
}

function answerLengthIssues(obj) {
  if (!isBasicQuestionType(obj && obj.questionType)) return [];
  const length = String((obj && obj.answer) || "").trim().length;
  if (length <= BASIC_ANSWER_MAX_CHARS) return [];
  return [`basic answer is too long: ${length} characters (hard maximum ${BASIC_ANSWER_MAX_CHARS}). Give a direct 2–4 sentence definition (${BASIC_ANSWER_TARGET_WORDS[0]}–${BASIC_ANSWER_TARGET_WORDS[1]} words); remove derivations, examples and unrelated background.`];
}

function thinkingLengthIssues(obj) {
  if (!isBasicQuestionType(obj && obj.questionType)) return [];
  const text = String((obj && obj.thinking) || "").trim();
  const inner = text.replace(/<\/?think>/g, "").trim();
  if (inner.length <= BASIC_THINKING_MAX_CHARS) return [];
  return [`basic thinking is too long: ${inner.length} characters (hard maximum ${BASIC_THINKING_MAX_CHARS}). Keep only 2–5 sentences (${BASIC_THINKING_TARGET_WORDS[0]}–${BASIC_THINKING_TARGET_WORDS[1]} words) explaining the definition; remove derivations, examples and unrelated background.`];
}

module.exports = {
  BASIC_ANSWER_MAX_CHARS,
  BASIC_ANSWER_TARGET_WORDS,
  BASIC_THINKING_MAX_CHARS,
  BASIC_THINKING_TARGET_WORDS,
  isBasicQuestionType,
  answerTypeDirective,
  thinkingTypeDirective,
  answerLengthIssues,
  thinkingLengthIssues,
};

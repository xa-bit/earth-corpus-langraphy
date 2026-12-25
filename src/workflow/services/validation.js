"use strict";

const { answerLengthIssues, thinkingLengthIssues } = require("../../core/common/question-budget");

function nonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function hasThinkTag(value) {
  const text = String(value || "");
  const opens = (text.match(/<think>/g) || []).length;
  const closes = (text.match(/<\/think>/g) || []).length;
  if (opens !== 1 || closes !== 1) return "thinking must contain exactly one <think> and one </think> tag";
  const start = text.indexOf("<think>");
  const end = text.lastIndexOf("</think>");
  if (end < start) return "thinking close tag appears before open tag";
  const inside = text.slice(start + "<think>".length, end).trim();
  if (!inside) return "thinking tag content is empty";
  const outside = (text.slice(0, start) + text.slice(end + "</think>".length)).trim();
  if (outside) return "content exists outside the thinking tags";
  return null;
}

function validateHard(artifactType, input) {
  const issues = [];
  const push = (message) => issues.push(message);
  const obj = input && typeof input === "object" ? input : {};

  if (!input || typeof input !== "object") {
    return { passed: false, issues: ["artifact is not an object"] };
  }

  switch (artifactType) {
    case "knowledge-point": {
      if (!nonEmptyString(obj.proposition)) push("knowledge proposition is missing");
      if (!Array.isArray(obj.sourceParagraphs) || !obj.sourceParagraphs.length) {
        push("knowledge sourceParagraphs is empty");
      } else {
        for (const p of obj.sourceParagraphs) {
          if (!nonEmptyString(p.text)) push("a source paragraph has empty text");
          if (!Number.isFinite(Number(p.startOffset)) || !Number.isFinite(Number(p.endOffset))) {
            push("a source paragraph is missing offsets");
          }
        }
      }
      if (!nonEmptyString(obj.chunkId)) push("chunkId is missing");
      if (!nonEmptyString(obj.bookId)) push("bookId is missing");
      break;
    }
    case "basic-question":
    case "single-question": {
      if (!nonEmptyString(obj.question)) push("question is missing");
      if (!["basic", "single"].includes(obj.questionType)) push("invalid questionType");
      if (!nonEmptyString(obj.knowledgeId)) push("knowledgeId is missing");
      if (!nonEmptyString(obj.chunkId)) push("chunkId is missing");
      if (!nonEmptyString(obj.bookId)) push("bookId is missing");
      if (!Array.isArray(obj.sourceParagraphs) || !obj.sourceParagraphs.length) {
        push("sourceParagraphs is empty");
      }
      break;
    }
    case "cross-question": {
      if (!nonEmptyString(obj.question)) push("question is missing");
      if (obj.questionType !== "cross") push("questionType must be cross");
      if (!nonEmptyString(obj.crossKnowledgeId)) push("crossKnowledgeId is missing");
      if (!nonEmptyString(obj.chunkAId) || !nonEmptyString(obj.chunkBId)) {
        push("chunkAId/chunkBId are required");
      }
      if (!Array.isArray(obj.knowledgeIdsA) || !obj.knowledgeIdsA.length) {
        push("knowledgeIdsA is empty");
      }
      if (!Array.isArray(obj.knowledgeIdsB) || !obj.knowledgeIdsB.length) {
        push("knowledgeIdsB is empty");
      }
      if (!Array.isArray(obj.sourceParagraphsA) || !obj.sourceParagraphsA.length) {
        push("sourceParagraphsA is empty");
      }
      if (!Array.isArray(obj.sourceParagraphsB) || !obj.sourceParagraphsB.length) {
        push("sourceParagraphsB is empty");
      }
      break;
    }
    case "cross-knowledge-point": {
      if (!nonEmptyString(obj.proposition)) push("cross knowledge proposition is missing");
      if (!nonEmptyString(obj.chunkAId) || !nonEmptyString(obj.chunkBId)) {
        push("chunkAId/chunkBId are required");
      }
      if (!Array.isArray(obj.knowledgeIdsA) || !obj.knowledgeIdsA.length) {
        push("knowledgeIdsA is empty");
      }
      if (!Array.isArray(obj.knowledgeIdsB) || !obj.knowledgeIdsB.length) {
        push("knowledgeIdsB is empty");
      }
      if (!Array.isArray(obj.sourceParagraphsA) || !obj.sourceParagraphsA.length) {
        push("sourceParagraphsA is empty");
      }
      if (!Array.isArray(obj.sourceParagraphsB) || !obj.sourceParagraphsB.length) {
        push("sourceParagraphsB is empty");
      }
      break;
    }
    case "answer": {
      if (!nonEmptyString(obj.question)) push("question is missing");
      if (!nonEmptyString(obj.answer)) push("answer is missing");
      for (const issue of answerLengthIssues(obj)) push(issue);
      break;
    }
    case "thinking": {
      if (!nonEmptyString(obj.question)) push("question is missing");
      if (!nonEmptyString(obj.answer)) push("answer is missing");
      const issue = hasThinkTag(obj.thinking);
      if (issue) push(issue);
      for (const lenIssue of thinkingLengthIssues(obj)) push(lenIssue);
      break;
    }
    case "final-qa": {
      if (!nonEmptyString(obj.question)) push("question is missing");
      if (!nonEmptyString(obj.answer)) push("answer is missing");
      const issue = hasThinkTag(obj.thinking);
      if (issue) push(issue);
      if (obj.classification && Array.isArray(obj.classification.subjects)) {
        if (obj.classification.subjects.length > 2) push("more than two top-level subjects");
        for (const s of obj.classification.subjects) {
          if (Array.isArray(s.l2s) && s.l2s.length > 2) push("more than two second-level subjects for a top-level subject");
        }
      }
      break;
    }
    default:
      push(`unknown artifact type: ${artifactType}`);
  }
  return { passed: issues.length === 0, issues };
}

function normalizeLlmResult(parsed, fallback = {}) {
  if (!parsed || typeof parsed !== "object") {
    return {
      passed: false,
      issues: ["LLM validator returned non-JSON/invalid output"],
      retryable: true,
    };
  }
  if (typeof parsed.passed === "boolean") {
    return {
      passed: parsed.passed,
      issues: Array.isArray(parsed.issues) ? parsed.issues.map(String) : [],
      retryable: parsed.retryable !== false,
    };
  }
  if (typeof parsed.keep === "boolean") {
    return {
      passed: parsed.keep,
      issues: [parsed.reason || parsed.issues || fallback.failureMessage || "LLM check rejected"].flat(),
      retryable: parsed.retryable !== false,
    };
  }
  if (typeof parsed.necessary === "boolean") {
    return {
      passed: parsed.necessary,
      issues: parsed.necessary ? [] : [parsed.reason || "two-chunk necessity check failed"],
      retryable: parsed.retryable !== false,
    };
  }
  if (typeof parsed.score === "number") {
    return {
      passed: parsed.score >= 3 && parsed.factual_ok !== false,
      issues: Array.isArray(parsed.reasons) ? parsed.reasons.map(String) : [],
      retryable: parsed.factual_ok !== false,
    };
  }
  return {
    passed: false,
    issues: ["LLM validator response lacks a recognized pass/fail field"],
    retryable: true,
  };
}

/**
 * Unified validation interface required by the workflow:
 *   validateArtifact(artifactType, input, context, validationPolicy)
 *
 * validationPolicy supports:
 *   {
 *     llmChecks: [{
 *       role, prompt: (input, context) => string, parser: (parsed) => {passed, issues, retryable}
 *     }]
 *   }
 * Hard checks always run first; LLM checks only run if hard checks pass.
 */
async function validateArtifact(artifactType, input, context, validationPolicy = {}) {
  const hard = validateHard(artifactType, input);
  const result = {
    passed: hard.passed,
    validator: "unified-validator",
    artifactType,
    hardChecks: { passed: hard.passed, issues: hard.issues },
    llmChecks: [],
    issues: [...hard.issues],
    retryable: true,
    attempt: validationPolicy.attempt || 1,
  };
  if (!hard.passed) return result;

  for (const check of validationPolicy.llmChecks || []) {
    let prompt;
    try {
      prompt = check.prompt(input, context);
    } catch (error) {
      result.llmChecks.push({ role: check.role, passed: false, issues: [error.message] });
      result.issues.push(`validator prompt error: ${error.message}`);
      result.passed = false;
      result.retryable = true;
      return result;
    }
    let raw;
    try {
      raw = await context.llm.call({
        role: check.role,
        prompt,
        temperature: check.temperature,
        maxTokens: check.maxTokens,
        cache: false,
        meta: { artifactType, validator: check.name || check.role },
      });
    } catch (error) {
      result.llmChecks.push({ role: check.role, passed: false, issues: [error.message] });
      result.issues.push(error.message);
      result.passed = false;
      result.retryable = true;
      return result;
    }
    let normalized;
    try {
      const parsed = check.parse ? check.parse(raw) : context.prompts.extractJson(raw);
      normalized = check.normalize ? check.normalize(parsed) : normalizeLlmResult(parsed);
    } catch (error) {
      normalized = { passed: false, issues: [`invalid validator output: ${error.message}`], retryable: true };
    }
    result.llmChecks.push({
      role: check.role,
      passed: normalized.passed,
      issues: normalized.issues || [],
      raw: raw.length > 4000 ? raw.slice(0, 4000) + "…" : raw,
    });
    if (!normalized.passed) {
      result.passed = false;
      result.issues.push(...(normalized.issues || []));
      result.retryable = normalized.retryable !== false;
    }
  }
  if (!validationPolicy.llmChecks || !validationPolicy.llmChecks.length) result.retryable = false;
  return result;
}

module.exports = {
  validateArtifact,
  validateHard,
  normalizeLlmResult,
  nonEmptyString,
  hasThinkTag,
};

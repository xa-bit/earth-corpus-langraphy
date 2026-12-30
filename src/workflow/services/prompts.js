"use strict";

const { hashText } = require("./store");

function fill(template, params) {
  let out = String(template || "");
  for (const [key, value] of Object.entries(params || {})) {
    out = out.split(`{{${key}}}`).join(String(value ?? ""));
  }
  return out;
}

function createPromptService({ promptOverrides }) {
  const overrides = promptOverrides || {};

  function override(name, fallback) {
    return Object.prototype.hasOwnProperty.call(overrides, name) ? overrides[name] : fallback;
  }

  const mdKnowledge = require("../../core/chunking/server/knowledge.js");
  const qPrompts = require("../../core/questions/server/prompts.js");
  const qBasicPlans = require("../../core/questions/server/basic-plans.js");
  const qBasicDedup = require("../../core/questions/server/basic-dedup.js");
  const qaPrompts = require("../../core/answers/server/prompts.js");
  const qaStatsTaxonomy = require("../../core/classification/server/taxonomy.js");
  const wikiOverview = require("../../core/overview/server/overview.js");
  const qaRLlm = require("../../core/thinking/server/llm.js");
  const qaThinkPrompts = require("../../core/thinking/server/prompts.js");

  const extractJson = (output) => qPrompts.extractJson(output);

  function promptForNew(name, params) {
    const template = overrides[name];
    if (!template) throw new Error(`Prompt override/default not found: ${name}`);
    return fill(template, params);
  }

  return {
    promptOverrides: overrides,
    extractJson,
    fill,
    mdKnowledge,
    qBasicPlans,
    qBasicDedup,
    qaPrompts,
    qaRLlm,
    qaStatsTaxonomy,
    wikiOverview,

    knowledgeExtraction({ text, quota, style }) {
      const overrideText = Object.prototype.hasOwnProperty.call(overrides, "knowledge-extraction")
        ? overrides["knowledge-extraction"]
        : "";
      return mdKnowledge.buildKnowledgePrompt({ text, quota, prompt: overrideText, style: style || "" });
    },
    knowledgeValue({ contextText, inventory }) {
      const template = override("knowledge-value", qPrompts.INDIVIDUAL_ASSESSMENT_PROMPT_EN);
      return fill(template, { contextText, inventory });
    },
    basicQuestions({ plans, inventory, contextText, language }) {
      const template = override("question-basic", qPrompts.INDIVIDUAL_BASIC_GENERATION_PROMPT_EN);
      return fill(template, {
        plans,
        inventory,
        contextText,
        question_language: language || "English",
      });
    },
    singleQuestions({ plans, inventory, contextText, language }) {
      const template = override("question-single", qPrompts.INDIVIDUAL_GENERATION_PROMPT_EN);
      return fill(template, {
        plans,
        inventory,
        contextText,
        question_language: language || "English",
      });
    },
    counterexampleQuestions({ plans, inventory, contextText, language }) {
      const template = override("question-counterexample", qPrompts.COUNTEREXAMPLE_GENERATION_PROMPT_EN);
      return fill(template, {
        plans,
        inventory,
        contextText,
        question_language: language || "English",
      });
    },
    crossQuestions({ plans, inventory, contextText, language }) {
      const template = override("question-cross", qPrompts.CROSS_DOCUMENT_GROUP_GENERATION_PROMPT_EN);
      return fill(template, {
        plans,
        inventory,
        contextText,
        question_language: language || "English",
      });
    },
    questionValue({ questions }) {
      const template = override("question-value", qPrompts.QCHECK_PROMPT);
      return fill(template, { questions });
    },
    questionFormat({ questions }) {
      const template = override("question-format", qPrompts.FORMAT_CHECK_PROMPT);
      return fill(template, { questions });
    },
    questionCounterexampleCheck({ questions }) {
      const template = override("question-counterexample-check", qPrompts.COUNTEREXAMPLE_CHECK_PROMPT);
      return fill(template, { questions });
    },
    counterexampleAnswerCheck({ question, text, answer, counterexample }) {
      const template = override("counterexample-answer-check", qaPrompts.COUNTEREXAMPLE_ANSWER_CHECK_PROMPT);
      return fill(template, { question, text, answer, counterexample });
    },
    answerCheck({ question, text, answer }) {
      return fill(qaPrompts.ACHECK_PROMPT, { question, text, answer });
    },
    newPrompt(name, params) {
      return promptForNew(name, params);
    },
    promptVersion(name) {
      const value = overrides[name];
      return value ? hashText(value).slice(0, 12) : null;
    },
    promptSnapshot() {
      const names = [
        "book-framework",
        "book-chunk-roles",
        "chunk-logic-map",
        "logic-question-family",
        "logic-question-family-check",
        "knowledge-extraction",
        "knowledge-value",
        "question-basic",
        "question-single",
        "question-counterexample",
        "question-counterexample-check",
        "question-cross",
        "question-value",
        "question-format",
        "pair-screening",
        "relation-variables",
        "cross-synthesis",
        "cross-knowledge-value",
        "cross-knowledge-format",
        "cross-necessity",
        "question-leakage",
        "knowledge-format",
        "answer-format",
        "answer-repair",
        "wrong-answer-reason",
        "lean-math-audit",
        "lean-equation-nl",
        "lean-small-chain-audit",
        "counterexample-answer-check",
        "classification",
      ];
      const out = {};
      // Include built-in prompt text hashes for core existing prompts.
      out["knowledge-extraction"] = hashText(
        override("knowledge-extraction", mdKnowledge.KNOWLEDGE_ANALYSIS_PROMPT_EN)
      ).slice(0, 12);
      out["knowledge-value"] = hashText(
        override("knowledge-value", qPrompts.INDIVIDUAL_ASSESSMENT_PROMPT_EN)
      ).slice(0, 12);
      out["question-basic"] = hashText(
        override("question-basic", qPrompts.INDIVIDUAL_BASIC_GENERATION_PROMPT_EN)
      ).slice(0, 12);
      out["question-single"] = hashText(
        override("question-single", qPrompts.INDIVIDUAL_GENERATION_PROMPT_EN)
      ).slice(0, 12);
      out["question-counterexample"] = hashText(
        override("question-counterexample", qPrompts.COUNTEREXAMPLE_GENERATION_PROMPT_EN)
      ).slice(0, 12);
      out["question-counterexample-check"] = hashText(
        override("question-counterexample-check", qPrompts.COUNTEREXAMPLE_CHECK_PROMPT)
      ).slice(0, 12);
      out["question-cross"] = hashText(
        override("question-cross", qPrompts.CROSS_DOCUMENT_GROUP_GENERATION_PROMPT_EN)
      ).slice(0, 12);
      out["question-value"] = hashText(override("question-value", qPrompts.QCHECK_PROMPT)).slice(0, 12);
      out["question-format"] = hashText(override("question-format", qPrompts.FORMAT_CHECK_PROMPT)).slice(0, 12);
      out["answer-check"] = hashText(qaPrompts.ACHECK_PROMPT).slice(0, 12);
      out["answer-extract"] = hashText(qaPrompts.getExtractTemplate()).slice(0, 12);
      out["answer-enhance"] = hashText(qaPrompts.getEnhanceTemplate()).slice(0, 12);
      out["answer"] = hashText(qaPrompts.getAnswerTemplate()).slice(0, 12);
      out["answer-correct"] = hashText(qaPrompts.getCorrectTemplate()).slice(0, 12);
      out["counterexample-answer-check"] = hashText(
        override("counterexample-answer-check", qaPrompts.COUNTEREXAMPLE_ANSWER_CHECK_PROMPT)
      ).slice(0, 12);
      out["thinking-prepare"] = hashText(qaThinkPrompts.getThinkingPrepareTemplate()).slice(0, 12);
      out["thinking-generate"] = hashText(qaThinkPrompts.getThinkingGenerateTemplate()).slice(0, 12);
      out["thinking-validate"] = hashText(qaThinkPrompts.getThinkingValidateTemplate()).slice(0, 12);
      out["basic-dedup-within-chunk"] = hashText(qBasicDedup.WITHIN_CHUNK_PROMPT_EN).slice(0, 12);
      out["basic-dedup-whole-book"] = hashText(qBasicDedup.WHOLE_BOOK_PROMPT_EN).slice(0, 12);
      for (const name of names) {
        if (!Object.prototype.hasOwnProperty.call(out, name) && overrides[name]) {
          out[name] = hashText(overrides[name]).slice(0, 12);
        }
      }
      return out;
    },
  };
}

module.exports = { createPromptService, fill };

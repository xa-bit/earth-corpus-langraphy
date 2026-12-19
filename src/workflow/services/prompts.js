"use strict";

const path = require("path");
const { hashText } = require("./store");

function fill(template, params) {
  let out = String(template || "");
  for (const [key, value] of Object.entries(params || {})) {
    out = out.split(`{{${key}}}`).join(String(value ?? ""));
  }
  return out;
}

function createPromptService({ projectRoots, promptOverrides }) {
  const overrides = promptOverrides || {};

  function override(name, fallback) {
    return Object.prototype.hasOwnProperty.call(overrides, name) ? overrides[name] : fallback;
  }

  function requireProject(projectKey, relative) {
    return require(path.join(projectRoots[projectKey], relative));
  }

  const mdKnowledge = requireProject("mdChunks", "server/knowledge.js");
  const qPrompts = requireProject("qFactual", "server/prompts.js");
  const qBasicPlans = requireProject("qFactual", "server/basic-plans.js");
  const qPipeline = requireProject("qFactual", "server/pipeline.js");
  const qBasicDedup = requireProject("qFactual", "server/basic-dedup.js");
  const qaPrompts = requireProject("qa", "server/prompts.js");
  const qaStatsTaxonomy = requireProject("qaStats", "server/taxonomy.js");
  const qaStatsRules = requireProject("qaStats", "server/rules.js");
  const wikiOverview = requireProject("wikiQa", "server/overview.js");
  const qaRLlm = requireProject("qaThinking", "server/llm.js");

  const extractJson = (output) => qPrompts.extractJson(output);

  function promptForNew(name, params) {
    const template = overrides[name];
    if (!template) throw new Error(`Prompt override/default not found: ${name}`);
    return fill(template, params);
  }

  return {
    projectRoots,
    promptOverrides: overrides,
    extractJson,
    fill,
    mdKnowledge,
    qBasicPlans,
    qPipeline,
    qBasicDedup,
    qaPrompts,
    qaRLlm,
    qaStatsTaxonomy,
    qaStatsRules,
    wikiOverview,

    knowledgeExtraction({ text, quota }) {
      const overrideText = Object.prototype.hasOwnProperty.call(overrides, "knowledge-extraction")
        ? overrides["knowledge-extraction"]
        : "";
      return mdKnowledge.buildKnowledgePrompt({ text, quota, prompt: overrideText });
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
        "knowledge-extraction",
        "knowledge-value",
        "question-basic",
        "question-single",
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
      out["question-cross"] = hashText(
        override("question-cross", qPrompts.CROSS_DOCUMENT_GROUP_GENERATION_PROMPT_EN)
      ).slice(0, 12);
      out["question-value"] = hashText(override("question-value", qPrompts.QCHECK_PROMPT)).slice(0, 12);
      out["question-format"] = hashText(override("question-format", qPrompts.FORMAT_CHECK_PROMPT)).slice(0, 12);
      out["answer-check"] = hashText(qaPrompts.ACHECK_PROMPT).slice(0, 12);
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

"use strict";

const ROLE_FALLBACKS = {
  questionGenerationBasic: ["questionGeneration"],
  questionGenerationSingle: ["questionGeneration"],
  crossQuestionGeneration: ["questionGeneration"],
  crossQuestionValueJudge: ["questionValueJudge"],
  crossQuestionFormatJudge: ["crossQuestionValueJudge", "questionFormatJudge"],
  questionFormatJudge: ["questionValueJudge"],
  knowledgeFormatJudge: ["knowledgeValueJudge"],
  crossKnowledgeFormatJudge: ["crossKnowledgeValueJudge"],
  answerValidation: ["answerGeneration"],
  thinkingValidation: ["thinkingGeneration"],
};

function hasUsableEndpoint(m) {
  return !!(m && m.endpoint && (m.modelId || m.modelName));
}

function modelScore(m) {
  let score = 0;
  if (m.source === "config" || m.source === "local") score += 100;
  if (m.apiKey) score += 20;
  const endpoint = String(m.endpoint || "");
  const modelId = String(m.modelId || m.modelName || "");
  if (/deepseek\.com/i.test(endpoint)) score += 15;
  if (/deepseek/i.test(modelId)) score += 8;
  if (/flash/i.test(modelId)) score += 3;
  if (/localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(endpoint)) score += 2;
  if (!m.apiKey && !/localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(endpoint)) score -= 5;
  return score;
}

function createModelResolver({ models, assignments, defaultModel }) {
  function pickAuto() {
    if (defaultModel && models[defaultModel] && hasUsableEndpoint(models[defaultModel])) {
      return models[defaultModel];
    }
    const candidates = Object.values(models).filter(hasUsableEndpoint);
    if (!candidates.length) {
      throw new Error(
        "No usable model is configured. Add a model under `models` in the run config or the Web model registry."
      );
    }
    return candidates.sort((a, b) => modelScore(b) - modelScore(a) || String(a.key).localeCompare(String(b.key)))[0];
  }

  function resolveExplicit(value) {
    if (!value || value === "auto") return null;
    if (typeof value === "string") {
      if (!models[value]) throw new Error(`Assigned model not found: ${value}. Available: ${Object.keys(models).join(", ")}`);
      return models[value];
    }
    if (typeof value === "object" && value.key) {
      if (!models[value.key]) throw new Error(`Assigned model not found: ${value.key}`);
      return models[value.key];
    }
    throw new Error(`Invalid model assignment: ${JSON.stringify(value)}`);
  }

  function resolveRole(role) {
    const visited = new Set();
    const chain = [role];
    let current = role;
    while (ROLE_FALLBACKS[current] && !visited.has(current)) {
      visited.add(current);
      for (const parent of ROLE_FALLBACKS[current]) chain.push(parent);
      current = ROLE_FALLBACKS[current][0];
    }
    for (const r of [...new Set(chain)]) {
      const assigned = resolveExplicit(assignments[r]);
      if (assigned) return { role, model: assigned };
    }
    return { role, model: pickAuto() };
  }

  function getRoleModel(role) {
    return resolveRole(role).model;
  }

  function resolvedAssignments() {
    const out = {};
    for (const role of new Set([
      ...Object.keys(assignments || {}),
      ...Object.keys(ROLE_FALLBACKS),
      "knowledgeGeneration",
      "knowledgeValueJudge",
      "knowledgeFormatJudge",
      "questionGeneration",
      "questionValueJudge",
      "questionFormatJudge",
      "pairScreening",
      "relationAnalysis",
      "crossKnowledgeSynthesis",
      "crossKnowledgeValueJudge",
      "crossKnowledgeFormatJudge",
      "crossQuestionGeneration",
      "crossNecessityJudge",
      "answerGeneration",
      "answerValidation",
      "thinkingGeneration",
      "thinkingValidation",
      "disciplineClassification",
    ])) {
      try {
        out[role] = resolveRole(role).model.key;
      } catch {
        out[role] = null;
      }
    }
    return out;
  }

  function describeModels() {
    return Object.values(models).map((m) => ({
      key: m.key,
      source: m.source || null,
      provider: m.provider || null,
      endpoint: m.endpoint || null,
      modelId: m.modelId || m.modelName || null,
      hasApiKey: !!m.apiKey,
      contextWindow: m.contextWindow || null,
      maxOutputTokens: m.maxOutputTokens || m.maxTokens || null,
      supportsJson: m.supportsJson !== false,
      temperature: m.temperature ?? null,
    }));
  }

  return {
    models,
    assignments,
    resolveRole,
    getRoleModel,
    resolvedAssignments,
    describeModels,
    pickAuto,
  };
}

module.exports = { createModelResolver, modelScore, ROLE_FALLBACKS };

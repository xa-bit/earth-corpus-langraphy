"use strict";

const path = require("path");
const { AsyncLocalStorage } = require("node:async_hooks");

function createLlmService({ resolver, projectRoots, textDefaults, logger, chatCompletion, cache }) {
  if (!chatCompletion) {
    const qaLlm = require(path.join(projectRoots.qa, "server", "llm.js"));
    chatCompletion = qaLlm.chatCompletion;
  }
  const defaults = textDefaults || {};
  const cacheSaltStore = new AsyncLocalStorage();

  async function call({
    role,
    prompt,
    system,
    temperature,
    maxTokens,
    timeoutMs,
    retries,
    cache: useCache,
    meta,
  }) {
    const resolved = resolver.resolveRole(role);
    const model = resolved.model;
    const modelConfig = {
      endpoint: model.endpoint,
      apiKey: model.apiKey,
      modelId: model.modelId || model.modelName,
      modelName: model.modelName,
      temperature:
        temperature !== undefined
          ? Number(temperature)
          : model.temperature !== undefined
            ? Number(model.temperature)
            : defaults.temperature !== undefined
              ? Number(defaults.temperature)
              : 0.2,
      maxTokens:
        Number(maxTokens) > 0
          ? Number(maxTokens)
          : Number(model.maxOutputTokens || model.maxTokens || defaults.maxOutputTokens || 8192),
      reasoningId: model.reasoningId || "",
    };
    const cacheKey =
      cache && cache.enabled && useCache !== false
        ? cache.keyFor({
            role,
            prompt,
            system,
            model,
            temperature: modelConfig.temperature,
            maxTokens: modelConfig.maxTokens,
            cacheSalt: cacheSaltStore.getStore() || "",
          })
        : null;
    if (cacheKey) {
      const hit = cache.get(cacheKey);
      if (hit) {
        if (logger) logger.debug(`LLM cache hit role=${role} key=${cacheKey.slice(0, 12)}`);
        return hit.content;
      }
    }
    try {
      if (logger) logger.debug(`LLM role=${role} model=${model.key} promptChars=${String(prompt || "").length}`);
      const content = await chatCompletion(modelConfig, String(prompt || ""), {
        timeoutMs: Number(timeoutMs) > 0 ? Number(timeoutMs) : defaults.timeoutMs || 600000,
        retries:
          retries !== undefined
            ? Number(retries)
            : defaults.llmRetries !== undefined
              ? Number(defaults.llmRetries)
              : 1,
        system,
      });
      if (cacheKey) {
        cache.set(cacheKey, {
          createdAt: new Date().toISOString(),
          role,
          model: model.key,
          promptHash: cacheKey,
          content,
        });
      }
      return content;
    } catch (error) {
      const wrapped = new Error(
        `LLM call failed for role ${role} on model ${model.key}: ${error.message}`
      );
      wrapped.code = /context|token|length|too long/i.test(error.message)
        ? "CONTEXT_LENGTH"
        : "LLM_CALL_FAILED";
      wrapped.role = role;
      wrapped.model = model.key;
      wrapped.cause = error;
      throw wrapped;
    }
  }

  function withCacheSalt(salt, fn) {
    return cacheSaltStore.run(String(salt || ""), fn);
  }

  return { call, resolver, withCacheSalt };
}

function estimateTokens(text, options = {}) {
  const s = String(text || "");
  const latin = options.charsPerToken || 3.5;
  const cjk = options.cjkCharsPerToken || 1.7;
  let cjkChars = 0;
  let otherChars = 0;
  for (const ch of s) {
    if (/[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff]/u.test(ch)) cjkChars++;
    else otherChars++;
  }
  return Math.max(1, Math.ceil(cjkChars / cjk + otherChars / latin));
}

function availableInputChars(model, textDefaults = {}, reservePromptTokens = 1200) {
  const context = Number(model.contextWindow || textDefaults.contextWindow || 128000);
  const output = Number(model.maxOutputTokens || model.maxTokens || textDefaults.maxOutputTokens || 8192);
  const reserve = Number(textDefaults.reservePromptTokens || reservePromptTokens);
  const charsPerToken = Number(textDefaults.charsPerToken || 3.5);
  const availableTokens = Math.max(1024, context - output - reserve);
  return Math.floor(availableTokens * charsPerToken);
}

module.exports = { createLlmService, estimateTokens, availableInputChars };

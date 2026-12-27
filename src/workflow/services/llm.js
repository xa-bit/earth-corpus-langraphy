"use strict";

const { AsyncLocalStorage } = require("node:async_hooks");

const QWEN_FALLBACK_MODEL_KEY = "deepseek-v4.1-flash";
const QWEN_HEALTH_URL = "http://127.0.0.1:18000/v1/models";
const QWEN_HEALTH_TIMEOUT_MS = 2500;

/** qwen4 / local-vllm 端点（本机 ssh 隧道转到 tethys vLLM 18000 端口）。 */
function isLocalVllmModel(model) {
  if (!model) return false;
  if (model.provider === "vllm-local") return true;
  if (model.key === "qwen4") return true;
  return /(?:127\.0\.0\.1|localhost|0\.0\.0\.0):18000(?:\/|$)/.test(String(model.endpoint || ""));
}

/** 探测本机 qwen/tunnel 是否可达；短超时，任何异常都视为不可达。 */
async function probeQwenHealth(url = QWEN_HEALTH_URL, timeoutMs = QWEN_HEALTH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method: "GET", signal: controller.signal });
    if (res.body && typeof res.body.cancel === "function") {
      try {
        await res.body.cancel();
      } catch {
        /* 释放探测响应体失败不影响可达性判断 */
      }
    }
    return { ok: !!res.ok, detail: `HTTP ${res.status}` };
  } catch (error) {
    const detail =
      error && error.name === "AbortError"
        ? `timeout after ${timeoutMs}ms`
        : [error && error.cause && error.cause.code, error && error.message].filter(Boolean).join(": ") ||
          String(error);
    return { ok: false, detail };
  } finally {
    clearTimeout(timer);
  }
}

function createLlmService({
  resolver,
  textDefaults,
  logger,
  chatCompletion,
  cache,
  healthProbe,
  healthUrl = QWEN_HEALTH_URL,
  healthTimeoutMs = QWEN_HEALTH_TIMEOUT_MS,
  fallbackModelKey = QWEN_FALLBACK_MODEL_KEY,
  fallbackModel = null,
}) {
  if (!chatCompletion) {
    chatCompletion = require("../../core/answers/server/llm.js").chatCompletion;
  }
  const defaults = textDefaults || {};
  const cacheSaltStore = new AsyncLocalStorage();
  // 本进程内 qwen/tunnel 已被判定不可达后，后续 qwen 角色调用直接走 fallback。
  let localVllmDown = false;
  let localVllmDownReason = "";

  function logWarn(message) {
    if (logger && typeof logger.warn === "function") logger.warn(message);
    else if (logger && typeof logger.info === "function") logger.info(message);
    else if (typeof console !== "undefined" && typeof console.warn === "function") console.warn(message);
  }

  function logDebug(message) {
    if (logger && typeof logger.debug === "function") logger.debug(message);
  }

  function configuredFallback() {
    if (fallbackModel) return fallbackModel;
    const models = (resolver && resolver.models) || {};
    return models[fallbackModelKey] || null;
  }

  function modelConfigFor(model, { temperature, maxTokens }) {
    return {
      endpoint: model.endpoint,
      apiKey: model.apiKey,
      modelId: model.modelId || model.modelName,
      modelName: model.modelName,
      provider: model.provider,
      transport: model.transport || (model.provider === "opencode-cli" ? "opencode-cli" : undefined),
      cliModel: model.cliModel,
      cliPath: model.cliPath,
      cliStandalone: model.cliStandalone,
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
  }

  function wrapFailure(error, role, model) {
    const wrapped = new Error(`LLM call failed for role ${role} on model ${model.key}: ${error.message}`);
    wrapped.code = /context|token|length|too long/i.test(error.message) ? "CONTEXT_LENGTH" : "LLM_CALL_FAILED";
    wrapped.role = role;
    wrapped.model = model.key;
    wrapped.cause = error;
    return wrapped;
  }

  async function attemptModel({ role, model, prompt, system, temperature, maxTokens, timeoutMs, retries, useCache }) {
    const modelConfig = modelConfigFor(model, { temperature, maxTokens });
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
        logDebug(`LLM cache hit role=${role} key=${cacheKey.slice(0, 12)}`);
        return hit.content;
      }
    }
    try {
      logDebug(`LLM role=${role} model=${model.key} promptChars=${String(prompt || "").length}`);
      const content = await chatCompletion(modelConfig, String(prompt || ""), {
        timeoutMs,
        retries,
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
      throw wrapFailure(error, role, model);
    }
  }

  async function checkLocalHealth() {
    if (typeof healthProbe === "function") {
      try {
        const result = await healthProbe(healthUrl, healthTimeoutMs);
        if (result === true) return { ok: true, detail: "probe ok" };
        if (result && typeof result === "object" && typeof result.ok === "boolean") {
          return { ok: result.ok, detail: result.detail || (result.ok ? "probe ok" : "probe failed") };
        }
        return { ok: false, detail: "probe failed" };
      } catch (error) {
        return { ok: false, detail: String((error && error.message) || error) };
      }
    }
    return probeQwenHealth(healthUrl, healthTimeoutMs);
  }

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
    const primary = resolved.model;
    const isLocal = isLocalVllmModel(primary);
    const fallback = isLocal ? configuredFallback() : null;
    const canFallback = !!(fallback && fallback.key !== primary.key);
    const callTimeout = Number(timeoutMs) > 0 ? Number(timeoutMs) : defaults.timeoutMs || 600000;
    const callRetries =
      retries !== undefined
        ? Number(retries)
        : defaults.llmRetries !== undefined
          ? Number(defaults.llmRetries)
          : 1;
    const baseArgs = { role, prompt, system, temperature, maxTokens, timeoutMs: callTimeout };

    // 本进程已标记 qwen 不可用：后续 qwen 角色直接走 fallback，不再打隧道。
    if (isLocal && canFallback && localVllmDown) {
      logDebug(`LLM role=${role}: qwen marked down (${localVllmDownReason}); using ${fallback.key}`);
      return attemptModel({ ...baseArgs, model: fallback, retries: callRetries, useCache });
    }

    let primaryError;
    try {
      return await attemptModel({ ...baseArgs, model: primary, retries: callRetries, useCache });
    } catch (error) {
      primaryError = error;
    }
    if (!isLocal) throw primaryError;
    if (!canFallback) {
      logWarn(
        `qwen call failed for role ${role} but fallback model "${fallbackModelKey}" is not configured; rethrowing`
      );
      throw primaryError;
    }

    const health = await checkLocalHealth();
    if (!health.ok) {
      localVllmDown = true;
      localVllmDownReason = health.detail || "health probe failed";
      logWarn(
        `qwen unavailable; falling back to ${fallback.key} for rest of process (${healthUrl} probe: ${localVllmDownReason}; role ${role})`
      );
    } else {
      logWarn(
        `qwen health probe reachable (${health.detail || "ok"}) after role ${role} failed; retrying ${primary.key} once`
      );
      try {
        return await attemptModel({ ...baseArgs, model: primary, retries: 0, useCache });
      } catch (retryError) {
        const retryDetail = retryError && retryError.cause ? retryError.cause.message : String(retryError && retryError.message);
        logWarn(
          `qwen retry failed for role ${role} after reachable probe (${retryDetail}); falling back to ${fallback.key} for this call only`
        );
      }
    }

    try {
      return await attemptModel({ ...baseArgs, model: fallback, retries: callRetries, useCache });
    } catch (fallbackError) {
      const combined = new Error(
        `LLM call failed for role ${role} on model ${primary.key}: ${primaryError.message}; fallback ${fallback.key} also failed: ${fallbackError.message}`
      );
      combined.code = fallbackError.code || "LLM_CALL_FAILED";
      combined.role = role;
      combined.model = primary.key;
      combined.fallbackModel = fallback.key;
      combined.cause = fallbackError.cause || fallbackError;
      throw combined;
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

module.exports = {
  createLlmService,
  estimateTokens,
  availableInputChars,
  isLocalVllmModel,
  probeQwenHealth,
  QWEN_FALLBACK_MODEL_KEY,
  QWEN_HEALTH_URL,
  QWEN_HEALTH_TIMEOUT_MS,
};

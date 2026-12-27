"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createModelResolver } = require("../../src/workflow/services/models.js");
const { createLlmService, QWEN_HEALTH_URL } = require("../../src/workflow/services/llm.js");

function makeResolver(extraModels = {}) {
  const models = {
    qwen4: {
      key: "qwen4",
      provider: "vllm-local",
      endpoint: "http://127.0.0.1:18000/v1",
      modelId: "qwen4-local",
      modelName: "qwen4-local",
      temperature: 0.2,
    },
    "deepseek-v4.1-flash": {
      key: "deepseek-v4.1-flash",
      provider: "opencode-go",
      endpoint: "https://opencode.ai/inference/go/openai/v1",
      modelId: "deepseek-v4.1-flash",
      modelName: "deepseek-v4.1-flash",
      temperature: 0.3,
    },
    ...extraModels,
  };
  return createModelResolver({
    models,
    assignments: { answerValidation: "qwen4", knowledgeFormatJudge: "qwen4" },
    defaultModel: "deepseek-v4.1-flash",
  });
}

function makeLogger() {
  const logs = { debug: [], info: [], warn: [] };
  return {
    logs,
    logger: {
      debug: (m) => logs.debug.push(String(m)),
      info: (m) => logs.info.push(String(m)),
      warn: (m) => logs.warn.push(String(m)),
    },
  };
}

test("qwen4 failure with unreachable health probe falls back for the rest of the process", async () => {
  const resolver = makeResolver();
  const calls = [];
  const { logs, logger } = makeLogger();
  let probes = 0;
  const chatCompletion = async (cfg) => {
    calls.push(cfg);
    if (cfg.modelId === "qwen4-local") throw new Error("connect ECONNREFUSED 127.0.0.1:18000");
    return "deepseek answer";
  };
  const llm = createLlmService({
    resolver,
    logger,
    chatCompletion,
    healthProbe: async (url) => {
      probes++;
      assert.equal(url, QWEN_HEALTH_URL);
      return { ok: false, detail: "timeout after 2500ms" };
    },
  });

  const first = await llm.call({ role: "answerValidation", prompt: "judge 1", retries: 0 });
  assert.equal(first, "deepseek answer");
  assert.equal(probes, 1);
  assert.deepEqual(
    calls.map((c) => c.modelId),
    ["qwen4-local", "deepseek-v4.1-flash"]
  );
  assert.ok(
    logs.warn.some((line) => line.includes("qwen unavailable; falling back to deepseek-v4.1-flash for rest of process")),
    `expected rest-of-process fallback log, got: ${JSON.stringify(logs.warn)}`
  );

  // Subsequent qwen4 roles skip qwen entirely and go straight to the fallback, with no new probe.
  const second = await llm.call({ role: "knowledgeFormatJudge", prompt: "judge 2", retries: 0 });
  assert.equal(second, "deepseek answer");
  assert.equal(probes, 1);
  assert.deepEqual(
    calls.map((c) => c.modelId),
    ["qwen4-local", "deepseek-v4.1-flash", "deepseek-v4.1-flash"]
  );
});

test("qwen4 failure with a reachable probe retries qwen once, then falls back only for that call", async () => {
  const resolver = makeResolver();
  const calls = [];
  const { logs, logger } = makeLogger();
  let probes = 0;
  const chatCompletion = async (cfg) => {
    calls.push(cfg);
    if (cfg.modelId === "qwen4-local") throw new Error("HTTP 500: upstream overloaded");
    return "deepseek answer";
  };
  const llm = createLlmService({
    resolver,
    logger,
    chatCompletion,
    healthProbe: async () => {
      probes++;
      return { ok: true, detail: "HTTP 200" };
    },
  });

  const first = await llm.call({ role: "answerValidation", prompt: "p1", retries: 0 });
  assert.equal(first, "deepseek answer");
  assert.equal(probes, 1);
  assert.deepEqual(
    calls.map((c) => c.modelId),
    ["qwen4-local", "qwen4-local", "deepseek-v4.1-flash"]
  );
  assert.ok(logs.warn.some((line) => line.includes("qwen health probe reachable")));
  assert.ok(logs.warn.some((line) => line.includes("this call only")));

  // Not marked down: the next call still prefers qwen.
  const second = await llm.call({ role: "knowledgeFormatJudge", prompt: "p2", retries: 0 });
  assert.equal(second, "deepseek answer");
  assert.equal(probes, 2);
  assert.deepEqual(
    calls.map((c) => c.modelId),
    ["qwen4-local", "qwen4-local", "deepseek-v4.1-flash", "qwen4-local", "qwen4-local", "deepseek-v4.1-flash"]
  );
});

test("healthy qwen4 keeps the existing path with no health probe and no fallback", async () => {
  const resolver = makeResolver();
  const calls = [];
  let probes = 0;
  const llm = createLlmService({
    resolver,
    logger: makeLogger().logger,
    chatCompletion: async (cfg) => {
      calls.push(cfg);
      return cfg.modelId === "qwen4-local" ? "qwen answer" : "deepseek answer";
    },
    healthProbe: async () => {
      probes++;
      return true;
    },
  });

  const out = await llm.call({ role: "answerValidation", prompt: "p", retries: 0 });
  assert.equal(out, "qwen answer");
  assert.equal(probes, 0);
  assert.deepEqual(
    calls.map((c) => c.modelId),
    ["qwen4-local"]
  );
});

test("non-local failures still throw without health probing or fallback", async () => {
  const resolver = makeResolver();
  const calls = [];
  let probes = 0;
  const llm = createLlmService({
    resolver,
    logger: makeLogger().logger,
    chatCompletion: async (cfg) => {
      calls.push(cfg);
      throw new Error("HTTP 500: gateway failure");
    },
    healthProbe: async () => {
      probes++;
      return false;
    },
  });

  await assert.rejects(
    () => llm.call({ role: "answerGeneration", prompt: "p", retries: 0 }),
    /LLM call failed for role answerGeneration on model deepseek-v4\.1-flash: HTTP 500/
  );
  assert.equal(probes, 0);
  assert.deepEqual(
    calls.map((c) => c.modelId),
    ["deepseek-v4.1-flash"]
  );
});

test("CLI transport fields are passed through the central LLM service", async () => {
  const resolver = makeResolver({
    "hy4-flash": {
      key: "hy4-flash",
      provider: "opencode-cli",
      transport: "opencode-cli",
      cliModel: "opencode/hy4-flash-free",
      endpoint: "https://opencode.ai/zen/v1",
      modelId: "hy4-flash-free",
      modelName: "hy4-flash-free",
      temperature: 0.3,
    },
  });
  resolver.assignments.answerValidation = "hy4-flash";
  const captured = [];
  const llm = createLlmService({
    resolver,
    logger: makeLogger().logger,
    chatCompletion: async (cfg) => {
      captured.push(cfg);
      return "cli answer";
    },
  });

  const out = await llm.call({ role: "answerValidation", prompt: "p", retries: 0 });
  assert.equal(out, "cli answer");
  assert.equal(captured.length, 1);
  assert.equal(captured[0].provider, "opencode-cli");
  assert.equal(captured[0].transport, "opencode-cli");
  assert.equal(captured[0].cliModel, "opencode/hy4-flash-free");
  assert.equal(captured[0].modelId, "hy4-flash-free");
});

test("a failing fallback surfaces both qwen and fallback errors", async () => {
  const resolver = makeResolver();
  const { logger } = makeLogger();
  const llm = createLlmService({
    resolver,
    logger,
    chatCompletion: async (cfg) => {
      if (cfg.modelId === "qwen4-local") throw new Error("qwen down");
      throw new Error("deepseek down");
    },
    healthProbe: async () => ({ ok: false, detail: "probe failed" }),
  });

  await assert.rejects(
    () => llm.call({ role: "answerValidation", prompt: "p", retries: 0 }),
    (error) => {
      assert.match(error.message, /on model qwen4: LLM call failed for role answerValidation on model qwen4: qwen down/);
      assert.match(error.message, /fallback deepseek-v4\.1-flash also failed/);
      assert.equal(error.model, "qwen4");
      assert.equal(error.fallbackModel, "deepseek-v4.1-flash");
      return true;
    }
  );
});

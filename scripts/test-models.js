#!/usr/bin/env node
"use strict";

/**
 * Connectivity preflight for configured models, using the same testModel() path
 * as the Web UI and the evaluation scripts (HTTP or OpenCode CLI transport).
 *
 * Usage:
 *   node scripts/test-models.js [modelKey ...] [--all] [--write-status]
 *
 * Default keys: hy4-flash, beam-contributor, iceman-contributor-free, qwen4, deepseek-v4.1-flash, qwen3.5-9b-local.
 * --write-status updates data/model-status.local.json with the results.
 * Never prints API keys.
 */

const { getRawModel, getRawModels, setModelStatus } = require("../src/workflow/services/config-store");
const { testModel, isCliTransport } = require("../src/core/answers/server/llm.js");

const DEFAULT_KEYS = ["hy4-flash", "beam-contributor", "iceman-contributor-free", "qwen4", "deepseek-v4.1-flash", "qwen3.5-9b-local"];

async function main() {
  const args = process.argv.slice(2);
  const writeStatus = args.includes("--write-status");
  const all = args.includes("--all");
  const explicit = args.filter((value) => !value.startsWith("--"));
  const keys = all ? Object.keys(getRawModels()) : explicit.length ? explicit : DEFAULT_KEYS;

  const rows = [];
  for (const key of keys) {
    const cfg = getRawModel(key);
    if (!cfg) {
      rows.push({ model: key, ok: false, detail: "模型不存在（config-store 未找到）" });
      console.log(`FAIL ${key}: 模型不存在`);
      continue;
    }
    const transport = isCliTransport(cfg) ? "opencode-cli" : cfg.provider || "http";
    const started = Date.now();
    const result = await testModel(cfg);
    const latencyMs = Date.now() - started;
    if (writeStatus) {
      setModelStatus(key, { status: result.ok ? "available" : "failed", detail: result.detail });
    }
    rows.push({
      model: key,
      transport,
      cliModel: cfg.cliModel || null,
      ok: result.ok,
      detail: result.detail,
      latencyMs,
    });
    console.log(`${result.ok ? "PASS" : "FAIL"} ${key} [${transport}${cfg.cliModel ? ` ${cfg.cliModel}` : ""}] ${latencyMs}ms: ${result.detail}`);
  }

  console.log("\n" + JSON.stringify(rows, null, 2));
  if (rows.some((row) => !row.ok)) process.exitCode = 1;
}

main().catch((error) => {
  console.error("MODEL_TEST_FATAL", error);
  process.exitCode = 1;
});

#!/usr/bin/env node
"use strict";

const { loadEnvFile } = require("../src/workflow/services/env");
const {
  promptSyncConfig,
  syncAllPrompts,
} = require("../src/workflow/services/langsmith-prompts");

function parseArgs(argv) {
  const options = { force: false, only: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--force") options.force = true;
    else if (arg === "--only") {
      const value = argv[++i];
      if (!value) throw new Error("--only requires a prompt id.");
      options.only.push(value);
    } else if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return options;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log("Usage: npm run prompts:sync -- [--force] [--only <prompt-id>]");
    return;
  }
  loadEnvFile();
  const config = promptSyncConfig();
  if (!config.configured) {
    console.error("LANGSMITH_API_KEY is not configured. Add it to .env or the environment, then retry.");
    process.exitCode = 1;
    return;
  }
  const result = await syncAllPrompts({
    force: args.force,
    only: args.only.length ? args.only : undefined,
  });
  const summary = {
    status: result.status,
    prefix: config.prefix,
    visibility: config.public ? "public" : "private",
    total: result.total,
    synced: result.synced,
    skipped: result.skipped,
    "visibility-updated": result["visibility-updated"],
    failed: result.failed,
    disabled: result.disabled,
  };
  console.log(JSON.stringify(summary, null, 2));
  for (const item of result.results || []) {
    if (item.status === "failed") {
      console.error(`FAILED ${item.id}: ${item.error}`);
    } else if (item.status === "synced") {
      console.log(`SYNCED ${item.id} -> ${item.url || item.name}`);
    } else if (item.status === "skipped") {
      console.log(`SKIPPED ${item.id} (${item.reason})`);
    } else if (item.status === "visibility-updated") {
      console.log(`VISIBILITY ${item.id} -> ${item.public ? "public" : "private"}`);
    }
  }
  if (result.status !== "ok" || result.failed) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error && error.message ? error.message : String(error));
  process.exitCode = 1;
});

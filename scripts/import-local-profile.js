#!/usr/bin/env node
"use strict";

/**
 * One-time local profile importer.
 *
 * Reads settings that the sibling editorial projects already use and writes
 * them into this project's ignored local config. Runtime code never reads a
 * sibling directory: after this script runs, this repository is self-contained.
 * API keys are written only to .env / data/models.local.json and are never
 * printed.
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const PARENT = path.resolve(ROOT, "..");
const TRY_BOOK_ROOT = path.join(path.dirname(PARENT), "try", "book");

function readState(project) {
  const file = path.join(PARENT, project, "server", "state.json");
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n", "utf8");
}

const mdClean = readState("md-clean-factual").settings;
const mdChunks = readState("md-chunks-factual").settings;
const wiki = readState("wiki-qa").settings;
const qa = readState("q-a-factual").settings;
const thinking = readState("qa-r").settings;
const questions = readState("chunks-q-factual").settings;

const deepseekKey =
  mdChunks.models?.primary?.apiKey ||
  mdClean.llm?.apiKey ||
  qa.models?.primary?.apiKey ||
  questions.models?.primary?.apiKey ||
  "";
const opencodeKey = wiki.models?.primary?.apiKey || "";
if (!deepseekKey || !opencodeKey) {
  throw new Error("Could not read both the DeepSeek and OpenCode local API credentials.");
}

// Local model credentials. The base model definitions and role assignments
// live in config/ so this repository can run without sibling projects.
const localModelsFile = path.join(ROOT, "data", "models.local.json");
const localModels = fs.existsSync(localModelsFile)
  ? JSON.parse(fs.readFileSync(localModelsFile, "utf8"))
  : { models: {} };
localModels.models = localModels.models || {};
const baseModels = JSON.parse(fs.readFileSync(path.join(ROOT, "config", "models.json"), "utf8")).models;
for (const [key, model] of Object.entries(baseModels)) {
  if (model.apiKeyEnv === "DEEPSEEK_API_KEY") {
    localModels.models[key] = { ...(localModels.models[key] || {}), apiKey: deepseekKey };
  } else if (model.apiKeyEnv === "OPENCODE_API_KEY") {
    localModels.models[key] = { ...(localModels.models[key] || {}), apiKey: opencodeKey };
  }
}
writeJson(localModelsFile, localModels);
fs.chmodSync(localModelsFile, 0o600);

let env = fs.existsSync(path.join(ROOT, ".env")) ? fs.readFileSync(path.join(ROOT, ".env"), "utf8") : "";
function setEnv(name, value) {
  const line = `${name}=${value}`;
  const re = new RegExp(`^${name}=.*$`, "m");
  if (re.test(env)) env = env.replace(re, line);
  else env += (env.endsWith("\n") || env.length === 0 ? "" : "\n") + line + "\n";
}
setEnv("DEEPSEEK_API_KEY", deepseekKey);
setEnv("OPENCODE_API_KEY", opencodeKey);
fs.writeFileSync(path.join(ROOT, ".env"), env, "utf8");

function cleanOptions(options) {
  const out = { ...options };
  delete out.mode;
  return out;
}

const chunkMin = Number(mdChunks.taskConfig?.textSplitMinLength) || 1500;
const chunkMax = Math.max(chunkMin, Number(mdChunks.taskConfig?.textSplitMaxLength) || 4500);
const targetChunkSize = Math.round((chunkMin + chunkMax) / 2);

const settings = {
  input: [TRY_BOOK_ROOT],
  outputRoot: TRY_BOOK_ROOT,
  run: { createMissingBookDirs: false },
  clean: {
    // The local md-clean output files in try/book have the title/author/TOC
    // and base64 image payloads pruned (legacy cleanup semantics).  Applying
    // the same mode to raw book Markdown avoids feeding multi-megabyte
    // base64 image data to the chunker.
    mode: "legacy",
    options: cleanOptions(mdClean.options || {}),
  },
  chunk: {
    targetChunkSize,
    minChunkSize: chunkMin,
    maxChunkSize: chunkMax,
    chunkSizeUnit: "characters",
    taskConfig: mdChunks.taskConfig || {},
  },
  knowledge: {
    knowledgePointInterval: Number(mdChunks.taskConfig?.knowledgeExtraction?.knowledgePointLength) || 2000,
    windowOverlapParagraphs: 0,
  },
};

const settingsFile = path.join(ROOT, "data", "settings.local.json");
writeJson(settingsFile, settings);

// Let the loopback Web UI read the configured local workspace root.
const webFile = path.join(ROOT, "config", "web.json");
const webConfig = fs.existsSync(webFile) ? JSON.parse(fs.readFileSync(webFile, "utf8")) : {};
const relativeTry = path.relative(ROOT, TRY_BOOK_ROOT);
webConfig.allowedRoots = [...new Set([...(webConfig.allowedRoots || []), relativeTry])];
writeJson(webFile, webConfig);

console.log("Local profile imported (credentials redacted).");
console.log(`  input/outputRoot: ${TRY_BOOK_ROOT}`);
console.log(`  chunk min/max: ${chunkMin}/${chunkMax} (target guide ${targetChunkSize})`);
console.log(`  clean options: ${Object.keys(settings.clean.options).length} from md-clean-factual`);
console.log("  model keys: DeepSeek + OpenCode Go written to ignored local config.");

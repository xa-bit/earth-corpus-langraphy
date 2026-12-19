"use strict";

const fs = require("fs");
const path = require("path");
const { getDataDir } = require("../../workflow/config");
const {
  getModels,
  getAssignments,
  getDefaultModel,
  loadLocalSettings,
  saveLocalSettings,
} = require("../../workflow/services/config-store");

const PIPELINE_ROOT = path.resolve(__dirname, "..", "..", "..");

function isPlainObject(value) {
  return value && typeof value === "object" && !Array.isArray(value);
}

function mergeSettings(base, patch) {
  const out = { ...(base || {}) };
  for (const [key, value] of Object.entries(patch || {})) {
    if (value === null) {
      delete out[key];
    } else if (isPlainObject(value) && isPlainObject(out[key])) {
      out[key] = mergeSettings(out[key], value);
    } else {
      out[key] = Array.isArray(value) ? value.slice() : value;
    }
  }
  return out;
}

function stripSecrets(value) {
  if (Array.isArray(value)) return value.map(stripSecrets);
  if (!isPlainObject(value)) return value;
  const out = {};
  for (const [key, val] of Object.entries(value)) {
    // Token-count settings such as text.maxOutputTokens are not secrets.
    if (!/^(?:max|min|output|input|prompt|completion|context).*(?:tokens|tokenizer)$/i.test(key) &&
        /api[_-]?key|password|secret|token/i.test(key)) {
      continue;
    }
    out[key] = stripSecrets(val);
  }
  return out;
}

function listTaxonomyFiles() {
  const dir = path.join(PIPELINE_ROOT, "data", "taxonomy");
  try {
    return fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .sort()
      .map((file) => {
        let data = null;
        try {
          data = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
        } catch {
          data = null;
        }
        return {
          file,
          name: (data && data.name) || file.replace(/\.json$/i, ""),
          version: (data && data.version) || null,
          kind: /content-types/i.test(file) ? "content-types" : "taxonomy",
        };
      });
  } catch {
    return [];
  }
}

function publicConfig(security) {
  const defaultsPath = path.join(PIPELINE_ROOT, "config", "workflow-defaults.json");
  const defaults = JSON.parse(fs.readFileSync(defaultsPath, "utf8"));
  const local = loadLocalSettings();
  return {
    settings: stripSecrets(mergeSettings(defaults, local)),
    defaults: stripSecrets(defaults),
    local: stripSecrets(local),
    models: getModels(),
    modelAssignments: getAssignments(),
    defaultModel: getDefaultModel(),
    allowedRoots: security ? security.allowedRoots : [],
    taxonomyFiles: listTaxonomyFiles(),
    dataDir: getDataDir(),
    pipelineRoot: PIPELINE_ROOT,
  };
}

function validatePathFields(settings, security) {
  if (!security) return;
  if (settings.input !== undefined) {
    const inputs = Array.isArray(settings.input) ? settings.input : [settings.input];
    if (!inputs.length) throw new Error("input must contain at least one Markdown file or folder.");
    for (const input of inputs) security.assertAllowed(input, "input path");
  }
  if (settings.outputRoot !== undefined) {
    if (!settings.outputRoot) throw new Error("outputRoot is required.");
    security.assertAllowed(settings.outputRoot, "outputRoot");
  }
  if (settings.taxonomy && settings.taxonomy.path) security.assertAllowed(settings.taxonomy.path, "taxonomy path");
  if (settings.taxonomy && settings.taxonomy.contentTypes) {
    security.assertAllowed(settings.taxonomy.contentTypes, "content-types path");
  }
  if (settings.promptsDir) security.assertAllowed(settings.promptsDir, "promptsDir");
}

function updatePublicSettings(patch, security) {
  const clean = stripSecrets(patch || {});
  if (clean.models || clean.modelAssignments) {
    throw new Error("Use /api/models and /api/model-assignments to update model configuration.");
  }
  const current = loadLocalSettings();
  const next = mergeSettings(current, clean);
  validatePathFields(next, security);
  saveLocalSettings(next);
  return publicConfig(security);
}

module.exports = {
  publicConfig,
  updatePublicSettings,
  mergeSettings,
  stripSecrets,
  listTaxonomyFiles,
  validatePathFields,
};

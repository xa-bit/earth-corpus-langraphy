"use strict";

const fs = require("fs");
const path = require("path");
const { deepMerge } = require("../config");

const PIPELINE_ROOT = path.resolve(__dirname, "..", "..", "..");
const LOCAL_MODELS_FILE = "models.local.json";
const LOCAL_ASSIGNMENTS_FILE = "model-assignments.local.json";
const LOCAL_SETTINGS_FILE = "settings.local.json";
const MODEL_STATUS_FILE = "model-status.local.json";

function getDataDir() {
  return path.resolve(process.env.ECL_DATA_DIR || path.join(PIPELINE_ROOT, "data"));
}

function readJsonFile(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJsonFile(file, value, mode) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n", "utf8");
  if (mode) fs.chmodSync(file, mode);
}

function dataPath(file) {
  return path.join(getDataDir(), file);
}

function loadBaseModelsFile() {
  return readJsonFile(path.join(PIPELINE_ROOT, "config", "models.json"), { models: {} }) || { models: {} };
}

function loadLocalModelsFile() {
  return readJsonFile(dataPath(LOCAL_MODELS_FILE), {}) || {};
}

function loadBaseAssignments() {
  return readJsonFile(path.join(PIPELINE_ROOT, "config", "model-assignments.json"), {}) || {};
}

function loadLocalAssignments() {
  return readJsonFile(dataPath(LOCAL_ASSIGNMENTS_FILE), {}) || {};
}

function loadLocalSettings() {
  return readJsonFile(dataPath(LOCAL_SETTINGS_FILE), {}) || {};
}

function saveLocalSettings(settings) {
  writeJsonFile(dataPath(LOCAL_SETTINGS_FILE), settings);
  return settings;
}

function saveLocalModelsFile(file) {
  writeJsonFile(dataPath(LOCAL_MODELS_FILE), file, 0o600);
  return file;
}

function saveLocalAssignments(assignments) {
  writeJsonFile(dataPath(LOCAL_ASSIGNMENTS_FILE), assignments);
  return assignments;
}

function getRawModels() {
  const base = loadBaseModelsFile();
  const local = loadLocalModelsFile();
  const disabled = new Set(Array.isArray(local.disabledModels) ? local.disabledModels : []);
  const merged = deepMerge({ models: {} }, base, { models: local.models || {} });
  const models = {};
  for (const [key, model] of Object.entries(merged.models || {})) {
    if (disabled.has(key)) continue;
    if (!model || typeof model !== "object") continue;
    const entry = { ...model, key };
    if (!entry.source) entry.source = local.models && local.models[key] ? "local" : "config";
    if (entry.apiKeyEnv && !entry.apiKey && process.env[entry.apiKeyEnv]) {
      entry.apiKey = process.env[entry.apiKeyEnv];
    }
    models[key] = entry;
  }
  return models;
}

function modelToPublic(key, model, statusByKey) {
  return {
    key,
    name: model.name || key,
    provider: model.provider || null,
    transport: model.transport || (model.provider === "opencode-cli" ? "opencode-cli" : null),
    cliModel: model.cliModel || null,
    endpoint: model.endpoint || null,
    modelId: model.modelId || model.modelName || null,
    modelName: model.modelName || model.modelId || null,
    apiKeyEnv: model.apiKeyEnv || null,
    hasApiKey: !!model.apiKey,
    contextWindow: model.contextWindow || null,
    maxOutputTokens: model.maxOutputTokens || model.maxTokens || null,
    temperature: model.temperature ?? null,
    timeoutMs: model.timeoutMs || null,
    concurrency: model.concurrency || null,
    reasoningId: model.reasoningId || null,
    source: model.source || "config",
    status: (statusByKey && statusByKey[key] && statusByKey[key].status) || "untested",
    lastTestedAt: (statusByKey && statusByKey[key] && statusByKey[key].lastTestedAt) || null,
    lastTestDetail: (statusByKey && statusByKey[key] && statusByKey[key].detail) || null,
  };
}

function getModelStatuses() {
  return readJsonFile(dataPath(MODEL_STATUS_FILE), {}) || {};
}

function getModels() {
  const raw = getRawModels();
  const statuses = getModelStatuses();
  return Object.entries(raw).map(([key, model]) => modelToPublic(key, model, statuses));
}

function getRawModel(key) {
  return getRawModels()[key] || null;
}

function getDefaultModel() {
  const base = loadBaseModelsFile();
  const local = loadLocalModelsFile();
  if (local.default) return local.default;
  if (base.default) return base.default;
  return null;
}

function getAssignments() {
  const base = loadBaseAssignments();
  const local = loadLocalAssignments();
  return deepMerge(base, local);
}

function saveModel(input) {
  const key = String(input && input.key ? input.key : "").trim();
  if (!key) throw new Error("Model key is required.");
  if (!/^[A-Za-z0-9._:-]+$/.test(key)) {
    throw new Error("Model key may only contain letters, digits, dot, underscore, colon and hyphen.");
  }
  const local = loadLocalModelsFile();
  local.models = local.models || {};
  const base = loadBaseModelsFile();
  const previous = { ...((base.models && base.models[key]) || {}), ...(local.models[key] || {}) };
  const next = { ...previous };
  const fields = [
    "name",
    "provider",
    "transport",
    "cliModel",
    "cliPath",
    "cliStandalone",
    "endpoint",
    "modelId",
    "modelName",
    "apiKeyEnv",
    "contextWindow",
    "maxOutputTokens",
    "temperature",
    "timeoutMs",
    "concurrency",
    "reasoningId",
  ];
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(input, field) && input[field] !== undefined) {
      if (input[field] === "" || input[field] === null) delete next[field];
      else next[field] = input[field];
    }
  }
  if (input.clearApiKey === true) delete next.apiKey;
  else if (typeof input.apiKey === "string" && input.apiKey !== "") next.apiKey = input.apiKey;
  const cliTransport = next.transport === "opencode-cli" || next.provider === "opencode-cli";
  if (!next.endpoint && !cliTransport) throw new Error("Model endpoint is required.");
  if (!next.modelId && !next.modelName && !next.cliModel) throw new Error("Model id is required.");
  if (input.apiKeyEnv && !next.apiKeyEnv) next.apiKeyEnv = input.apiKeyEnv;
  next.source = "local";
  local.models[key] = next;
  local.disabledModels = (local.disabledModels || []).filter((k) => k !== key);
  if (input.default === true) local.default = key;
  saveLocalModelsFile(local);
  return modelToPublic(key, { ...next, key, source: "local" }, getModelStatuses());
}

function deleteModel(key) {
  const local = loadLocalModelsFile();
  local.models = local.models || {};
  if (local.models[key]) delete local.models[key];
  const base = loadBaseModelsFile();
  if (base.models && base.models[key]) {
    const disabled = new Set(local.disabledModels || []);
    disabled.add(key);
    local.disabledModels = [...disabled];
  }
  if (local.default === key) delete local.default;
  saveLocalModelsFile(local);
  return true;
}

function setDefaultModel(key) {
  if (key && !getRawModels()[key]) throw new Error(`Model not found: ${key}`);
  const local = loadLocalModelsFile();
  if (key) local.default = key;
  else delete local.default;
  saveLocalModelsFile(local);
  return key || null;
}

function setModelStatus(key, status) {
  const statuses = getModelStatuses();
  statuses[key] = {
    status: status.status || "failed",
    detail: status.detail || "",
    lastTestedAt: new Date().toISOString(),
  };
  writeJsonFile(dataPath(MODEL_STATUS_FILE), statuses);
  return statuses[key];
}

function updateAssignments(patch, { replace = false } = {}) {
  const local = replace ? {} : loadLocalAssignments();
  for (const [role, value] of Object.entries(patch || {})) {
    if (value === undefined || value === null || value === "") delete local[role];
    else local[role] = String(value);
  }
  saveLocalAssignments(local);
  return getAssignments();
}

function writeLocalPrompt(id, content) {
  if (!/^[A-Za-z0-9._:-]+$/.test(id)) throw new Error("Invalid prompt id.");
  const dir = path.join(getDataDir(), "prompts");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${id}.md`);
  fs.writeFileSync(file, String(content), "utf8");
  return file;
}

function deleteLocalPrompt(id) {
  if (!/^[A-Za-z0-9._:-]+$/.test(id)) throw new Error("Invalid prompt id.");
  const file = path.join(getDataDir(), "prompts", `${id}.md`);
  if (fs.existsSync(file)) fs.rmSync(file, { force: true });
  return file;
}

function localPromptPath(id) {
  return path.join(getDataDir(), "prompts", `${id}.md`);
}

module.exports = {
  PIPELINE_ROOT,
  getDataDir,
  readJsonFile,
  writeJsonFile,
  dataPath,
  loadBaseModelsFile,
  loadLocalModelsFile,
  loadBaseAssignments,
  loadLocalAssignments,
  loadLocalSettings,
  saveLocalSettings,
  saveLocalModelsFile,
  saveLocalAssignments,
  getRawModels,
  getModels,
  getRawModel,
  getDefaultModel,
  getAssignments,
  saveModel,
  deleteModel,
  setDefaultModel,
  setModelStatus,
  getModelStatuses,
  updateAssignments,
  writeLocalPrompt,
  deleteLocalPrompt,
  localPromptPath,
};

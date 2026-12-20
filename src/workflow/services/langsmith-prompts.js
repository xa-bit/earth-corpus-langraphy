"use strict";

const path = require("path");
const { Client } = require("langsmith");
const { ChatPromptTemplate } = require("@langchain/core/prompts");
const { listPrompts, getPrompt } = require("./prompt-registry");
const { getDataDir } = require("./config-store");
const { readJson, writeJson } = require("./store");

const DEFAULT_PREFIX = "ecl-";
const STATE_SCHEMA_VERSION = 1;

function promptSyncConfig(env = process.env) {
  const apiKey = env.LANGSMITH_API_KEY || env.LANGCHAIN_API_KEY || "";
  const workspaceId = env.LANGSMITH_WORKSPACE_ID || env.LANGCHAIN_WORKSPACE_ID || "";
  const rawPrefix = env.LANGSMITH_PROMPT_PREFIX;
  const rawPublic = env.LANGSMITH_PROMPT_PUBLIC;
  const rawMode = String(env.LANGSMITH_PROMPT_SYNC || "auto").toLowerCase();
  const mode = ["auto", "manual", "off"].includes(rawMode) ? rawMode : "auto";
  return {
    configured: Boolean(apiKey),
    apiKey,
    workspaceId: workspaceId || null,
    prefix: rawPrefix === undefined ? DEFAULT_PREFIX : String(rawPrefix),
    endpoint: env.LANGSMITH_ENDPOINT || env.LANGCHAIN_ENDPOINT || null,
    public: rawPublic === undefined ? true : !["false", "0", "no", "off"].includes(String(rawPublic).toLowerCase()),
    mode,
    enabled: mode !== "off",
    auto: mode === "auto",
  };
}

function defaultStateFile() {
  return path.join(getDataDir(), "langsmith-prompts.local.json");
}

function namespaceFor(config) {
  return {
    prefix: config.prefix,
    workspaceId: config.workspaceId || "default",
    endpoint: config.endpoint || "default",
  };
}

function sameNamespace(a, b) {
  return Boolean(a && b) && a.prefix === b.prefix && a.workspaceId === b.workspaceId && a.endpoint === b.endpoint;
}

function readSyncState(file) {
  const state = readJson(file, null);
  if (!state || typeof state !== "object") {
    return { schemaVersion: STATE_SCHEMA_VERSION, namespace: null, prompts: {} };
  }
  return {
    schemaVersion: state.schemaVersion || STATE_SCHEMA_VERSION,
    namespace: state.namespace || null,
    prompts: state.prompts && typeof state.prompts === "object" ? state.prompts : {},
    updatedAt: state.updatedAt || null,
  };
}

function writeSyncState(file, state) {
  writeJson(file, {
    schemaVersion: STATE_SCHEMA_VERSION,
    namespace: state.namespace || null,
    prompts: state.prompts || {},
    updatedAt: new Date().toISOString(),
  });
}

function promptSyncName(promptId, prefix = DEFAULT_PREFIX) {
  const name = `${prefix || ""}${promptId}`;
  if (!/^[a-z][a-z0-9-_]*$/.test(name)) {
    throw new Error(`Invalid LangSmith prompt name "${name}"; use lowercase letters, digits, "-" and "_".`);
  }
  return name;
}

function promptObject(prompt) {
  return ChatPromptTemplate.fromMessages([["human", prompt.currentText]], { templateFormat: "mustache" });
}

function promptDescription(prompt) {
  return [
    "Earth Corpus LangGraphy",
    prompt.name || prompt.id,
    `prompt id: ${prompt.id}`,
    `step: ${prompt.step || "—"}`,
    `role: ${prompt.role || "—"}`,
    prompt.editable ? "locally editable" : "locally read-only (upstream pipeline owns it)",
  ].join(" · ");
}

function promptReadme(prompt, object) {
  const vars = object.inputVariables || [];
  return [
    `Source: Earth Corpus LangGraphy local prompt registry (\`${prompt.id}\`).`,
    "",
    `Variables: ${vars.length ? vars.map((name) => `\`${name}\``).join(", ") : "(none)"}`,
    "",
    prompt.editable
      ? "This prompt is editable in the local Web Prompt Manager."
      : "This prompt is read-only in the local Web Prompt Manager because its upstream pipeline owns it.",
    "",
    "Local changes are pushed to LangSmith. Changes made here do not automatically flow back into the local runtime.",
  ].join("\n");
}

function redactError(error, config) {
  let message = error && error.message ? error.message : String(error);
  if (config && config.apiKey) message = message.split(config.apiKey).join("[redacted]");
  return message;
}

function makeClient(config, options = {}) {
  if (options.client) return options.client;
  return new Client({
    apiKey: config.apiKey,
    workspaceId: config.workspaceId || undefined,
  });
}

async function pushPromptWithVisibility(client, name, options, isPublic) {
  if (!isPublic) {
    return client.pushPrompt(name, { ...options, isPublic: false });
  }
  try {
    return await client.pushPrompt(name, { ...options, isPublic: true });
  } catch (error) {
    if (!/public prompt.*LangChain Hub handle|create a public prompt/i.test(String(error && error.message))) {
      throw error;
    }
    // Some accounts cannot create a public prompt directly but can make an
    // existing private prompt public via the metadata update endpoint.
    const url = await client.pushPrompt(name, { ...options, isPublic: false });
    await client.updatePrompt(name, { isPublic: true });
    return url;
  }
}

async function syncPromptToLangSmith(prompt, options = {}) {
  const config = options.config || promptSyncConfig();
  if (!config.configured) {
    return { status: "disabled", id: prompt.id, reason: "LANGSMITH_API_KEY is not configured." };
  }
  if (!config.enabled || (options.autoOnly && !config.auto)) {
    return {
      status: "disabled",
      id: prompt.id,
      reason: config.mode === "off" ? "LANGSMITH_PROMPT_SYNC=off." : "Automatic LangSmith prompt sync is disabled.",
    };
  }
  const stateFile = options.stateFile || defaultStateFile();
  const name = promptSyncName(prompt.id, config.prefix);
  const namespace = namespaceFor(config);
  const state = readSyncState(stateFile);
  if (!sameNamespace(state.namespace, namespace)) {
    state.namespace = namespace;
    state.prompts = {};
  }
  const previous = state.prompts[prompt.id];
  if (!options.force && previous && previous.hash === prompt.version) {
    const previousPublic = previous.public === undefined ? null : Boolean(previous.public);
    if (previousPublic !== config.public) {
      try {
        const client = makeClient(config, options);
        await client.updatePrompt(name, { isPublic: config.public });
        previous.public = config.public;
        writeSyncState(stateFile, state);
        return {
          status: "visibility-updated",
          id: prompt.id,
          name,
          url: previous.url || null,
          public: config.public,
          reason: "Prompt content was unchanged; visibility was updated.",
        };
      } catch (error) {
        return {
          status: "failed",
          id: prompt.id,
          name,
          error: redactError(error, config),
        };
      }
    }
    return {
      status: "skipped",
      id: prompt.id,
      name,
      url: previous.url || null,
      public: config.public,
      reason: "Content is unchanged since the last successful push.",
    };
  }
  try {
    const object = promptObject(prompt);
    const client = makeClient(config, options);
    const url = await pushPromptWithVisibility(client, name, {
      object,
      description: promptDescription(prompt),
      readme: promptReadme(prompt, object),
      commitDescription: `Sync ${prompt.id} v${prompt.version} from Earth Corpus LangGraphy`,
      commitTags: ["earth-corpus-langraphy", prompt.editable ? "editable" : "read-only"],
    }, config.public);
    state.namespace = namespace;
    state.prompts[prompt.id] = {
      hash: prompt.version,
      name,
      url,
      editable: Boolean(prompt.editable),
      public: config.public,
      syncedAt: new Date().toISOString(),
    };
    writeSyncState(stateFile, state);
    return { status: "synced", id: prompt.id, name, url, public: config.public, hash: prompt.version };
  } catch (error) {
    return {
      status: "failed",
      id: prompt.id,
      name,
      error: redactError(error, config),
    };
  }
}

async function autoSyncPrompt(prompt, options = {}) {
  const config = options.config || promptSyncConfig();
  if (!config.configured) return { status: "disabled", id: prompt.id, reason: "LANGSMITH_API_KEY is not configured." };
  if (!config.auto) return { status: "disabled", id: prompt.id, reason: "Automatic LangSmith prompt sync is disabled." };
  return syncPromptToLangSmith(prompt, { ...options, config, autoOnly: true });
}

async function syncAllPrompts(options = {}) {
  const config = options.config || promptSyncConfig();
  if (!config.configured) {
    return { status: "disabled", reason: "LANGSMITH_API_KEY is not configured.", results: [] };
  }
  if (!config.enabled) {
    return { status: "disabled", reason: "LANGSMITH_PROMPT_SYNC=off.", results: [] };
  }
  const prompts = Array.isArray(options.prompts) ? options.prompts : listPrompts().all;
  const only = options.only ? new Set((Array.isArray(options.only) ? options.only : [options.only]).map(String)) : null;
  const selected = only ? prompts.filter((prompt) => only.has(prompt.id)) : prompts;
  const results = [];
  for (const prompt of selected) {
    results.push(
      await syncPromptToLangSmith(prompt, {
        ...options,
        config,
        stateFile: options.stateFile,
      })
    );
  }
  const counts = results.reduce(
    (acc, result) => {
      acc[result.status] = (acc[result.status] || 0) + 1;
      return acc;
    },
    { synced: 0, skipped: 0, failed: 0, disabled: 0, "visibility-updated": 0 }
  );
  return {
    status: counts.failed ? "partial" : "ok",
    total: selected.length,
    ...counts,
    results,
  };
}

function getLangSmithPromptStatus(options = {}) {
  const config = options.config || promptSyncConfig();
  const state = readSyncState(options.stateFile || defaultStateFile());
  const namespace = namespaceFor(config);
  const syncedPrompts = sameNamespace(state.namespace, namespace) ? state.prompts : {};
  const syncedEntries = Object.values(syncedPrompts);
  return {
    configured: config.configured,
    enabled: config.enabled,
    auto: config.auto,
    public: config.public,
    prefix: config.prefix,
    workspaceId: config.workspaceId,
    endpoint: config.endpoint,
    synced: syncedEntries.length,
    lastSyncedAt: syncedEntries
      .map((entry) => entry.syncedAt)
      .filter(Boolean)
      .sort()
      .pop() || null,
  };
}

function getLangSmithPromptInfo(promptId, options = {}) {
  const config = options.config || promptSyncConfig();
  const prompt = options.prompt || getPrompt(promptId);
  const state = readSyncState(options.stateFile || defaultStateFile());
  const namespace = namespaceFor(config);
  const stateForNamespace = sameNamespace(state.namespace, namespace) ? state.prompts : {};
  const previous = stateForNamespace[promptId] || null;
  return {
    configured: config.configured,
    enabled: config.enabled,
    auto: config.auto,
    public: config.public,
    prefix: config.prefix,
    name: prompt ? promptSyncName(promptId, config.prefix) : null,
    url: previous ? previous.url || null : null,
    syncedAt: previous ? previous.syncedAt || null : null,
    upToDate: Boolean(prompt && previous && previous.hash === prompt.version),
  };
}

module.exports = {
  DEFAULT_PREFIX,
  promptSyncConfig,
  promptSyncName,
  promptObject,
  syncPromptToLangSmith,
  autoSyncPrompt,
  syncAllPrompts,
  getLangSmithPromptStatus,
  getLangSmithPromptInfo,
  defaultStateFile,
};

"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const {
  promptSyncConfig,
  promptSyncName,
  promptObject,
  syncPromptToLangSmith,
  autoSyncPrompt,
  syncAllPrompts,
  getLangSmithPromptStatus,
  getLangSmithPromptInfo,
} = require("../../src/workflow/services/langsmith-prompts");

function config(overrides = {}) {
  return {
    configured: true,
    apiKey: "test-key",
    workspaceId: null,
    prefix: "ecl-",
    endpoint: null,
    mode: "auto",
    enabled: true,
    auto: true,
    public: true,
    ...overrides,
  };
}

function prompt(id, version, overrides = {}) {
  return {
    id,
    name: `Prompt ${id}`,
    currentText: `Hello {{name}} for ${id}`,
    version,
    editable: true,
    step: "4-4",
    role: "questionGenerationSingle",
    ...overrides,
  };
}

test("LangSmith prompt sync uses mustache templates, skips unchanged content and supports forced updates", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-langsmith-prompts-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const stateFile = path.join(dir, "state.json");
  const calls = [];
  const updates = [];
  const client = {
    async pushPrompt(name, options) {
      calls.push({ name, options });
      return `https://smith.langchain.com/prompts/${name}`;
    },
    async updatePrompt(name, options) {
      updates.push({ name, options });
    },
  };
  const cfg = config();
  const firstPrompt = prompt("test-prompt", "aaa111");
  const object = promptObject(firstPrompt);
  assert.deepEqual(object.inputVariables, ["name"]);
  assert.equal(promptSyncName("test-prompt", "ecl-"), "ecl-test-prompt");
  assert.throws(() => promptSyncName("Bad Name", "ecl-"), /Invalid LangSmith prompt name/);

  const first = await syncPromptToLangSmith(firstPrompt, { config: cfg, client, stateFile });
  assert.equal(first.status, "synced");
  assert.equal(first.name, "ecl-test-prompt");
  assert.equal(first.url, "https://smith.langchain.com/prompts/ecl-test-prompt");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].options.isPublic, true);
  assert.equal(calls[0].options.description.includes("locally editable"), true);
  assert.match(calls[0].options.readme, /Variables: `name`/);
  assert.equal(calls[0].options.object.inputVariables[0], "name");
  assert.equal(calls[0].options.commitDescription.includes("aaa111"), true);

  const second = await syncPromptToLangSmith(firstPrompt, { config: cfg, client, stateFile });
  assert.equal(second.status, "skipped");
  assert.equal(calls.length, 1);

  const changed = { ...firstPrompt, currentText: "Changed {{name}}", version: "bbb222" };
  const third = await syncPromptToLangSmith(changed, { config: cfg, client, stateFile });
  assert.equal(third.status, "synced");
  assert.equal(calls.length, 2);

  const forced = await syncPromptToLangSmith(changed, { config: cfg, client, stateFile, force: true });
  assert.equal(forced.status, "synced");
  assert.equal(calls.length, 3);

  const hidden = await syncPromptToLangSmith(changed, { config: config({ public: false }), client, stateFile });
  assert.equal(hidden.status, "visibility-updated");
  assert.equal(calls.length, 3);
  assert.equal(updates.length, 1);
  assert.equal(updates[0].options.isPublic, false);
  const shown = await syncPromptToLangSmith(changed, { config: cfg, client, stateFile });
  assert.equal(shown.status, "visibility-updated");
  assert.equal(calls.length, 3);
  assert.equal(updates.length, 2);
  assert.equal(updates[1].options.isPublic, true);

  const status = getLangSmithPromptStatus({ config: cfg, stateFile });
  assert.equal(status.configured, true);
  assert.equal(status.auto, true);
  assert.equal(status.public, true);
  assert.equal(status.synced, 1);
  assert.ok(status.lastSyncedAt);
  const info = getLangSmithPromptInfo("test-prompt", { config: cfg, stateFile, prompt: changed });
  assert.equal(info.upToDate, true);
  assert.equal(info.name, "ecl-test-prompt");
  assert.equal(info.url, "https://smith.langchain.com/prompts/ecl-test-prompt");

  const secondPrompt = prompt("second-prompt", "ccc333", { editable: false });
  const all = await syncAllPrompts({
    config: cfg,
    client,
    stateFile,
    prompts: [changed, secondPrompt],
    force: false,
  });
  assert.equal(all.status, "ok");
  assert.equal(all.total, 2);
  assert.equal(all.skipped, 1);
  assert.equal(all.synced, 1);
  assert.equal(calls.length, 4);
  assert.match(calls[3].options.description, /locally read-only/);

  const autoDisabled = await autoSyncPrompt(changed, {
    config: config({ auto: false, mode: "manual" }),
    client,
    stateFile,
  });
  assert.equal(autoDisabled.status, "disabled");
  const noKey = await syncAllPrompts({
    config: config({ configured: false, apiKey: "" }),
    client,
    stateFile,
    prompts: [changed],
  });
  assert.equal(noKey.status, "disabled");
  assert.equal(calls.length, 4);

  assert.equal(promptSyncConfig({ LANGSMITH_PROMPT_PREFIX: "" }).prefix, "");
  assert.equal(promptSyncConfig({}).auto, true);
  assert.equal(promptSyncConfig({ LANGSMITH_PROMPT_SYNC: "manual" }).auto, false);
  assert.equal(promptSyncConfig({ LANGSMITH_PROMPT_SYNC: "off" }).enabled, false);
  assert.equal(promptSyncConfig({}).public, true);
  assert.equal(promptSyncConfig({ LANGSMITH_PROMPT_PUBLIC: "false" }).public, false);
});

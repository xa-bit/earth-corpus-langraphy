"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const PIPELINE_ROOT = path.resolve(__dirname, "..", "..");
const baseModels = JSON.parse(fs.readFileSync(path.join(PIPELINE_ROOT, "config", "models.json"), "utf8"));
const baseAssignments = JSON.parse(
  fs.readFileSync(path.join(PIPELINE_ROOT, "config", "model-assignments.json"), "utf8")
);

const FREE_MODELS = {
  "free-big-pickle": ["opencode/big-pickle", "355B"],
  "free-mimo-v2.6-flash": ["opencode/mimo-v2.6-flash-free", "309B total, 15B active"],
  "free-deepseek-v4.1-flash": ["opencode/deepseek-v4.1-flash-free", "552B"],
  "free-iceman": ["opencode/iceman-free", "undisclosed"],
  "free-nemotron-3.5-super-vl": ["opencode/nemotron-3.5-super-vl-free", "120B total, 12B active"],
  "free-nemotron-3.5-lightning": ["opencode/nemotron-3.5-lightning-free", "30B total, 3B active"],
  "free-hy4-flash": ["opencode/hy4-flash-free", "220B total, 12B active"],
  "free-muse-ember-1.1": ["opencode/muse-ember-1.1-free", "undisclosed"],
  "free-flint-v1.1": ["opencode/flint-v1.1-free", "39.8B total, 2.5B active"],
};

test("base model config routes hy4-flash and all free Zen chat models through the OpenCode CLI", () => {
  const hy4 = baseModels.models["hy4-flash"];
  assert.equal(hy4.provider, "opencode-cli");
  assert.equal(hy4.transport, "opencode-cli");
  assert.equal(hy4.cliModel, "opencode/hy4-flash-free");
  assert.match(hy4.name, /220B total, 12B active/);

  assert.equal(baseModels.models["free-hy4-flash"].cliModel, "opencode/hy4-flash-free");
  for (const [key, [cliModel, sizeLabel]] of Object.entries(FREE_MODELS)) {
    const model = baseModels.models[key];
    assert.ok(model, `missing ${key}`);
    assert.equal(model.provider, "opencode-cli", key);
    assert.equal(model.transport, "opencode-cli", key);
    assert.equal(model.cliModel, cliModel, key);
    assert.ok(model.name.includes(sizeLabel), `${key} display name must include honest size label: ${model.name}`);
    assert.ok(model.endpoint, `${key} keeps a metadata endpoint`);
  }
  // jev-1.13-free is a non-chat decision model and must not be added.
  assert.ok(!Object.keys(baseModels.models).some((key) => /jev/i.test(key)));
});

test("simple validation and classification roles are assigned to qwen4", () => {
  const qwenRoles = [
    "knowledgeFormatJudge",
    "questionFormatJudge",
    "crossQuestionFormatJudge",
    "crossKnowledgeFormatJudge",
    "answerValidation",
    "disciplineClassification",
  ];
  for (const role of qwenRoles) assert.equal(baseAssignments[role], "qwen4", role);
  assert.equal(baseAssignments.basicQuestionDedup, "deepseek-v4.1-flash");
});

test("config-store exposes and persists OpenCode CLI transport fields", () => {
  const { getRawModel, getModels, saveModel } = require("../../src/workflow/services/config-store");
  const previous = process.env.ECL_DATA_DIR;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-model-config-"));
  try {
    process.env.ECL_DATA_DIR = dir;
    const raw = getRawModel("hy4-flash");
    assert.equal(raw.transport, "opencode-cli");
    assert.equal(raw.cliModel, "opencode/hy4-flash-free");

    const pub = getModels().find((m) => m.key === "free-big-pickle");
    assert.equal(pub.transport, "opencode-cli");
    assert.equal(pub.cliModel, "opencode/big-pickle");

    // CLI models can be saved without an endpoint but still need a cliModel or model id.
    assert.throws(
      () => saveModel({ key: "broken-cli", provider: "opencode-cli", transport: "opencode-cli" }),
      /Model endpoint is required|Model id is required/
    );
    const saved = saveModel({
      key: "custom-cli",
      name: "Custom CLI",
      provider: "opencode-cli",
      transport: "opencode-cli",
      cliModel: "opencode/big-pickle",
    });
    assert.equal(saved.transport, "opencode-cli");
    assert.equal(saved.cliModel, "opencode/big-pickle");
    const onDisk = JSON.parse(fs.readFileSync(path.join(dir, "models.local.json"), "utf8"));
    assert.equal(onDisk.models["custom-cli"].cliModel, "opencode/big-pickle");
  } finally {
    if (previous === undefined) delete process.env.ECL_DATA_DIR;
    else process.env.ECL_DATA_DIR = previous;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

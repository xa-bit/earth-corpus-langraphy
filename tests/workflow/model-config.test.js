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

test("Hy4.1 Flash is restored through the OpenCode CLI; only the two Go contributor free models are registered as free", () => {
  const hy4 = baseModels.models["hy4-flash"];
  assert.ok(hy4, "hy4-flash must be present in the model registry");
  assert.equal(hy4.provider, "opencode-cli");
  assert.equal(hy4.transport, "opencode-cli");
  assert.equal(hy4.cliModel, "opencode/hy4-flash-free");
  assert.match(hy4.name, /220B total, 12B active/);

  const contributors = {
    "beam-contributor": ["beam-contributor", "501B"],
    "iceman-contributor-free": ["iceman-contributor-free", "undisclosed"],
  };
  for (const [key, [modelId, sizeLabel]] of Object.entries(contributors)) {
    const model = baseModels.models[key];
    assert.ok(model, `missing ${key}`);
    assert.equal(model.provider, "opencode-go", key);
    assert.equal(model.modelId, modelId, key);
    assert.match(model.endpoint, /\/inference\/go\/openai\/v1$/, key);
    assert.ok(model.name.includes(sizeLabel), `${key} display name should include an honest size label: ${model.name}`);
  }
  assert.equal(baseModels.models["beam-contributor"].name.includes("501B"), true);
  // The previous "free" roster is pruned: no hy4-flash, no free-* Zen CLI models.
  assert.deepEqual(Object.keys(baseModels.models).filter((key) => key.startsWith("free-")), []);
  assert.ok(!Object.keys(baseModels.models).some((key) => /jev/i.test(key)), "decision model must not be added");
  // Paid/non-free hosts stay.
  for (const key of ["deepseek-flash", "deepseek-v4.1-flash", "qwen4", "qwen3.5-9b-local"]) {
    assert.ok(baseModels.models[key], `missing non-free model ${key}`);
  }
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

test("config-store exposes and persists OpenCode CLI transport fields for optional CLI models", () => {
  const { getRawModel, saveModel } = require("../../src/workflow/services/config-store");
  const previous = process.env.ECL_DATA_DIR;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-model-config-"));
  try {
    process.env.ECL_DATA_DIR = dir;
    const raw = getRawModel("deepseek-v4.1-flash");
    assert.equal(raw.provider, "opencode-go");
    assert.ok(raw.endpoint.includes("/inference/go/openai/v1"));

    // CLI models are still supported by config-store even though the current
    // free roster uses the Go gateway instead of the OpenCode CLI.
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

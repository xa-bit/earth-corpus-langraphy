"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { createFakeWorkspace } = require("../helpers/fake-projects");

const PIPELINE_ROOT = path.resolve(__dirname, "..", "..");
const MAIN = path.join(PIPELINE_ROOT, "src", "main.js");

function runCli(args) {
  const result = spawnSync(process.execPath, [MAIN, ...args], {
    cwd: PIPELINE_ROOT,
    encoding: "utf8",
    env: { ...process.env },
  });
  let json = null;
  if (result.stdout && result.stdout.trim().startsWith("{")) {
    try {
      json = JSON.parse(result.stdout);
    } catch {
      json = null;
    }
  }
  return {
    status: result.status,
    stdout: result.stdout || "",
    stderr: result.stderr || "",
    json,
  };
}

function readJsonl(file) {
  return fs
    .readFileSync(file, "utf8")
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line));
}

test("fake six-project workspace runs full mode and produces enriched final QA", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "okp-fake-full-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const workspace = createFakeWorkspace(root);
  const runsDir = path.join(root, "runs");
  const outputDir = path.join(root, "custom-final-output");

  const result = runCli([
    "--mode",
    "full",
    "--input",
    workspace.rawInput,
    "--config",
    workspace.configPath,
    "--run-id",
    "fake-full",
    "--output-dir",
    outputDir,
    "--runs-dir",
    runsDir,
    "--json",
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.json, result.stderr);
  assert.equal(result.json.status, "completed");
  for (const stage of ["md-clean", "md-chunks", "knowledge-group", "qa-generation", "answer-generation", "qa-thinking"]) {
    assert.equal(result.json.stageStatus[stage].status, "success", `${stage}: ${JSON.stringify(result.json.stageStatus[stage])}`);
  }
  assert.ok(result.json.finalOutput?.target);
  assert.equal(path.dirname(result.json.finalOutput.target), outputDir);
  assert.ok(fs.existsSync(result.json.finalOutput.target));

  const finalRows = readJsonl(result.json.finalOutput.target);
  assert.equal(finalRows.length, 1);
  assert.match(finalRows[0].thinking, /<think>[\s\S]*<\/think>/);
  assert.equal(finalRows[0].question, "What is the fake scientific claim?");
  assert.match(finalRows[0].answer, /fake answer/i);
  assert.deepEqual(finalRows[0].knowledgeTargets, [
    { nodeId: "fake-doc::K1", proposition: "fake knowledge point" },
  ]);
  assert.equal(finalRows[0].sourceContexts[0].content, "fake source context");
  assert.deepEqual(finalRows[0].references, ["fake source context"]);

  const rawQaR = path.join(runsDir, "fake-full", "06-qa-thinking", "Example-qa-r.jsonl");
  assert.ok(fs.existsSync(rawQaR));
  const rawRows = readJsonl(rawQaR);
  assert.equal(rawRows[0].knowledgeTargets, undefined);
});

test("stage, resume and node modes reuse artifacts and invalidate downstream stages", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "okp-fake-modes-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const workspace = createFakeWorkspace(root);
  const runsDir = path.join(root, "runs");
  const common = ["--config", workspace.configPath, "--run-id", "fake-modes", "--runs-dir", runsDir, "--json"];

  const full = runCli(["--mode", "full", "--input", workspace.rawInput, ...common]);
  assert.equal(full.status, 0, full.stderr);
  assert.equal(full.json.status, "completed");
  const finalTarget = full.json.finalOutput.target;

  // Config "input" may be an object of artifact roles (a shorthand for inputArtifacts).
  const objectConfig = path.join(root, "object-input-config.json");
  fs.writeFileSync(
    objectConfig,
    JSON.stringify(
      {
        projectPaths: workspace.projects,
        input: {
          chunks: full.json.artifacts.chunks,
          knowledge: full.json.artifacts.knowledge,
          knowledgeGroups: full.json.artifacts.knowledgeGroups,
          relations: full.json.artifacts.relations,
        },
      },
      null,
      2
    ),
    "utf8"
  );
  const objectInput = runCli([
    "--mode",
    "stage",
    "--stage",
    "qa-generation",
    "--config",
    objectConfig,
    "--run-id",
    "fake-object-input",
    "--runs-dir",
    runsDir,
    "--json",
  ]);
  assert.equal(objectInput.status, 0, objectInput.stderr);
  assert.equal(objectInput.json.stageStatus["qa-generation"].status, "success");

  // Stage mode: rerun only qa-generation. Downstream outputs must be invalidated.
  const stage = runCli(["--mode", "stage", "--stage", "qa-generation", ...common]);
  assert.equal(stage.status, 0, stage.stderr);
  assert.equal(stage.json.status, "partial");
  assert.equal(stage.json.stageStatus["qa-generation"].status, "success");
  assert.equal(stage.json.stageStatus["answer-generation"].status, "pending");
  assert.equal(stage.json.stageStatus["qa-thinking"].status, "pending");
  assert.equal(stage.json.artifacts.finalQA, undefined);
  assert.equal(fs.existsSync(finalTarget), false);

  // Resume from answer-generation runs answer-generation and qa-thinking to completion.
  const resume = runCli(["--mode", "resume", "--from", "answer-generation", ...common]);
  assert.equal(resume.status, 0, resume.stderr);
  assert.equal(resume.json.status, "completed");
  assert.equal(resume.json.stageStatus["answer-generation"].status, "success");
  assert.equal(resume.json.stageStatus["qa-thinking"].status, "success");
  assert.ok(fs.existsSync(resume.json.finalOutput.target));

  // Node mode: run only qa-thinking against existing answers/questions.
  const node = runCli(["--mode", "node", "--node", "qa-thinking", ...common]);
  assert.equal(node.status, 0, node.stderr);
  assert.equal(node.json.status, "completed");
  assert.equal(node.json.stageStatus["qa-thinking"].status, "success");

  // Stage range with directory discovery starts at knowledge-group and uses saved chunks/knowledge.
  const range = runCli([
    "--mode",
    "stage",
    "--from",
    "knowledge-group",
    "--to",
    "qa-thinking",
    "--input",
    path.join(runsDir, "fake-modes"),
    ...common,
  ]);
  assert.equal(range.status, 0, range.stderr);
  assert.equal(range.json.status, "completed");
  assert.equal(range.json.stageStatus["knowledge-group"].status, "success");
});

test("failures are reported at the failing stage and downstream stages do not run", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "okp-fake-fail-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const workspace = createFakeWorkspace(root);
  const badConfig = path.join(root, "bad-config.json");
  fs.writeFileSync(
    badConfig,
    JSON.stringify({
      projectPaths: {
        ...workspace.projects,
        mdChunks: path.join(root, "missing-md-chunks-project"),
      },
    }),
    "utf8"
  );

  const result = runCli([
    "--mode",
    "full",
    "--input",
    workspace.rawInput,
    "--config",
    badConfig,
    "--run-id",
    "fake-fail",
    "--runs-dir",
    path.join(root, "runs"),
    "--json",
  ]);
  assert.equal(result.status, 1);
  assert.ok(result.json);
  assert.equal(result.json.status, "failed");
  assert.equal(result.json.stageStatus["md-clean"].status, "success");
  assert.equal(result.json.stageStatus["md-chunks"].status, "failed");
  assert.equal(result.json.stageStatus["knowledge-group"].status, "pending");
  assert.equal(result.json.artifacts.finalQA, undefined);
  assert.ok(result.json.errors.some((error) => error.stageId === "md-chunks"));
});

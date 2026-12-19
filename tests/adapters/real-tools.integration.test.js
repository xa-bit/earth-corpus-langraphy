"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const PIPELINE_ROOT = path.resolve(__dirname, "..", "..");
const WORKSPACE_ROOT = path.resolve(PIPELINE_ROOT, "..");
const MAIN = path.join(PIPELINE_ROOT, "src", "main.js");
const FIXTURE = path.join(WORKSPACE_ROOT, "md-chunks-factual", "test", "fixtures", "physics-sample.md");
const MD_CLEAN_EXISTS = fs.existsSync(path.join(WORKSPACE_ROOT, "md-clean-factual", "scripts", "run-file.js"));
const MD_CHUNKS_EXISTS = fs.existsSync(path.join(WORKSPACE_ROOT, "md-chunks-factual", "scripts", "run-files.js"));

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

test("real md-clean and md-chunks stages run and save artifacts", (t) => {
  if (!MD_CLEAN_EXISTS || !MD_CHUNKS_EXISTS || !fs.existsSync(FIXTURE)) {
    t.skip("sibling md-clean-factual / md-chunks-factual projects or fixture are not present");
    return;
  }
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "okp-real-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const runsDir = path.join(root, "runs");

  const clean = runCli([
    "--mode",
    "stage",
    "--stage",
    "md-clean",
    "--input",
    FIXTURE,
    "--run-id",
    "real-tools",
    "--runs-dir",
    runsDir,
    "--workspace-root",
    WORKSPACE_ROOT,
    "--json",
  ]);
  assert.equal(clean.status, 0, clean.stderr);
  assert.equal(clean.json.stageStatus["md-clean"].status, "success");
  const cleaned = clean.json.artifacts.cleanedMarkdown;
  assert.ok(fs.existsSync(cleaned));
  assert.match(path.basename(cleaned), /-processed\.md$/);

  // Chunking is zero-LLM. Knowledge extraction normally needs a model, so this
  // integration test verifies the real chunking CLI with extraction disabled.
  const chunksConfig = path.join(root, "chunks-config.json");
  fs.writeFileSync(
    chunksConfig,
    JSON.stringify({ stageOptions: { "md-chunks": { extractKnowledge: false } } }, null, 2),
    "utf8"
  );
  const chunks = runCli([
    "--mode",
    "resume",
    "--run-id",
    "real-tools",
    "--runs-dir",
    runsDir,
    "--from",
    "md-chunks",
    "--to",
    "md-chunks",
    "--workspace-root",
    WORKSPACE_ROOT,
    "--config",
    chunksConfig,
    "--json",
  ]);
  assert.equal(chunks.status, 0, chunks.stderr);
  assert.equal(chunks.json.stageStatus["md-chunks"].status, "success");
  assert.ok(fs.existsSync(chunks.json.artifacts.chunks));
  assert.equal(chunks.json.artifacts.knowledge, undefined);

  // Node mode against the already-generated clean input.
  const node = runCli([
    "--mode",
    "node",
    "--node",
    "md-clean",
    "--input",
    FIXTURE,
    "--run-id",
    "real-node",
    "--runs-dir",
    runsDir,
    "--workspace-root",
    WORKSPACE_ROOT,
    "--json",
  ]);
  assert.equal(node.status, 0, node.stderr);
  assert.equal(node.json.stageStatus["md-clean"].status, "success");
});

test("real md-chunks accepts an edited intermediate Markdown override", (t) => {
  if (!MD_CHUNKS_EXISTS) {
    t.skip("sibling md-chunks-factual project is not present");
    return;
  }
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "okp-override-real-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const edited = path.join(root, "Edited-Book-processed.md");
  fs.writeFileSync(
    edited,
    "# Edited Book\n\n## Chapter One\n\nAn edited cleaned Markdown input for override testing.\n\n## Chapter Two\n\nMore deterministic text for the chunker.\n",
    "utf8"
  );
  const config = path.join(root, "config.json");
  fs.writeFileSync(
    config,
    JSON.stringify({ stageOptions: { "md-chunks": { extractKnowledge: false } } }, null, 2),
    "utf8"
  );
  const result = runCli([
    "--mode",
    "stage",
    "--stage",
    "md-chunks",
    "--input-artifact",
    `cleanedMarkdown=${edited}`,
    "--config",
    config,
    "--run-id",
    "real-override",
    "--runs-dir",
    path.join(root, "runs"),
    "--workspace-root",
    WORKSPACE_ROOT,
    "--json",
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.json.artifacts.cleanedMarkdown, edited);
  assert.ok(fs.existsSync(result.json.artifacts.chunks));
  assert.match(path.basename(result.json.artifacts.chunks), /^Edited-Book-chunks\.jsonl$/);
});

test("a failing stage reports the exact stage and stops the graph", (t) => {
  if (!MD_CLEAN_EXISTS) {
    t.skip("sibling md-clean-factual project is not present");
    return;
  }
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "okp-real-fail-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const result = runCli([
    "--mode",
    "stage",
    "--stage",
    "md-clean",
    "--input",
    FIXTURE,
    "--project",
    `mdClean=${path.join(root, "missing-project")}`,
    "--run-id",
    "real-fail",
    "--runs-dir",
    path.join(root, "runs"),
    "--workspace-root",
    WORKSPACE_ROOT,
    "--json",
  ]);
  assert.equal(result.status, 1);
  assert.equal(result.json.status, "failed");
  assert.equal(result.json.stageStatus["md-clean"].status, "failed");
  assert.equal(result.json.stageStatus["md-chunks"].status, "pending");
  assert.ok(result.json.errors.some((error) => error.stageId === "md-clean"));
});

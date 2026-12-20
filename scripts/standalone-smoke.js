#!/usr/bin/env node
"use strict";

/**
 * Independence smoke test.
 *
 * Copies this repository into a temporary directory with no sibling projects,
 * installs its own dependencies, runs its own test suite, configures a mock
 * OpenAI-compatible endpoint, runs the CLI workflow and starts the Web Control
 * Center to verify preview and run-state sharing. It never relies on
 * ../md-clean-factual or any other sibling project.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const net = require("net");
const { spawn, spawnSync } = require("child_process");
const { startMockLlmServer } = require("../tests/workflow/helpers/mock-llm-server");

const SOURCE_ROOT = path.resolve(__dirname, "..");

function copyRepo(target) {
  for (const entry of ["package.json", "package-lock.json", "langgraph.json", "src", "config", "data", "tests"]) {
    const source = path.join(SOURCE_ROOT, entry);
    if (!fs.existsSync(source)) continue;
    fs.cpSync(source, path.join(target, entry), { recursive: true });
  }
  // Remove any local runtime data that may exist in the working tree. The
  // copy must only contain committed taxonomy/built-in assets.
  for (const local of [
    "models.local.json",
    "model-assignments.local.json",
    "settings.local.json",
    "model-status.local.json",
    "studio-defaults.local.json",
    "prompts",
    "logs",
  ]) {
    fs.rmSync(path.join(target, "data", local), { recursive: true, force: true });
  }
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}

function run(command, args, options = {}) {
  return spawnSync(command, args, { encoding: "utf8", ...options });
}

function runAsync(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      ...options,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    let timer = null;
    if (options.timeout) {
      timer = setTimeout(() => {
        child.kill("SIGTERM");
      }, options.timeout);
    }
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.once("error", reject);
    child.once("close", (code, signal) => {
      if (timer) clearTimeout(timer);
      resolve({ status: code, signal, stdout, stderr });
    });
  });
}

async function waitForHttp(url, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
      lastError = new Error(`HTTP ${res.status}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw lastError || new Error(`Timed out waiting for ${url}`);
}

async function main() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-standalone-"));
  const copyRoot = path.join(root, "repo");
  const workRoot = path.join(root, "work");
  const outputRoot = path.join(workRoot, "output");
  const inputDir = path.join(workRoot, "inputs");
  fs.mkdirSync(copyRoot, { recursive: true });
  fs.mkdirSync(path.join(outputRoot, "Book One"), { recursive: true });
  fs.mkdirSync(inputDir, { recursive: true });
  const inputPath = path.join(inputDir, "Book One.md");
  fs.writeFileSync(
    inputPath,
    "# Book One\n\n## Chapter 1: Ocean Heat\n\nSolar radiation heats the ocean surface. Longwave radiation, sensible heat flux and latent heat flux cool the surface. A relation is $T_s = T_0 e^{-z/H}$.\n",
    "utf8"
  );
  const mock = await startMockLlmServer();
  let webChild = null;
  try {
    copyRepo(copyRoot);
    if (fs.existsSync(path.join(copyRoot, "node_modules"))) throw new Error("copy unexpectedly contains node_modules");
    if (fs.existsSync(path.join(copyRoot, "..", "md-clean-factual"))) throw new Error("sibling project unexpectedly present");

    const install = run("npm", ["install", "--ignore-scripts", "--no-audit", "--no-fund", "--omit=dev", "--prefer-offline"], {
      cwd: copyRoot,
      env: { ...process.env },
      timeout: 180000,
    });
    if (install.status !== 0) {
      throw new Error(`npm install failed in standalone copy:\n${install.stdout}\n${install.stderr}`);
    }
    const testDataDir = path.join(copyRoot, "data-test");
    fs.mkdirSync(testDataDir, { recursive: true });
    const tests = run("npm", ["test"], {
      cwd: copyRoot,
      env: { ...process.env, ECL_DATA_DIR: testDataDir },
      timeout: 300000,
    });
    if (tests.status !== 0) {
      throw new Error(`npm test failed in standalone copy:\n${tests.stdout}\n${tests.stderr}`);
    }
    const testSummary = {};
    for (const key of ["tests", "pass", "fail", "skipped"]) {
      const match = tests.stdout.match(new RegExp(`ℹ ${key} (\\d+)`));
      if (match) testSummary[key] = Number(match[1]);
    }

    const localData = path.join(copyRoot, "data");
    const model = {
      models: {
        mock: {
          name: "Standalone Mock Model",
          provider: "mock",
          endpoint: mock.url,
          modelId: "mock-model",
          apiKey: "mock",
          contextWindow: 128000,
          maxOutputTokens: 4096,
          temperature: 0.2,
        },
      },
      default: "mock",
    };
    fs.writeFileSync(path.join(localData, "models.local.json"), JSON.stringify(model, null, 2) + "\n", "utf8");
    const baseAssignments = JSON.parse(fs.readFileSync(path.join(copyRoot, "config", "model-assignments.json"), "utf8"));
    const assignments = Object.fromEntries(Object.keys(baseAssignments).map((role) => [role, "mock"]));
    fs.writeFileSync(path.join(localData, "model-assignments.local.json"), JSON.stringify(assignments, null, 2) + "\n", "utf8");
    fs.writeFileSync(
      path.join(localData, "settings.local.json"),
      JSON.stringify(
        {
          input: [inputPath],
          outputRoot,
          run: { maxConcurrency: 4, maxTaskAttempts: 2, maxValidationRetries: 1 },
        },
        null,
        2
      ) + "\n",
      "utf8"
    );

    const env = { ...process.env, ECL_DATA_DIR: localData, OCEAN_PIPELINE_DEBUG: "" };
    const cli = await runAsync(process.execPath, [path.join("src", "cli.js"), "--mode", "full", "--run-id", "standalone-run", "--json"], {
      cwd: copyRoot,
      env,
      timeout: 180000,
    });
    if (cli.status !== 0) {
      throw new Error(`standalone CLI failed (exit ${cli.status}):\n${cli.stdout}\n${cli.stderr}`);
    }
    let cliSummary = null;
    try {
      cliSummary = JSON.parse(cli.stdout);
    } catch {
      throw new Error(`standalone CLI did not return JSON:\n${cli.stdout}\n${cli.stderr}`);
    }
    if (cliSummary.status !== "completed") {
      throw new Error(`standalone CLI did not complete: ${JSON.stringify(cliSummary.errors || cliSummary.status)}`);
    }
    const finalFile = path.join(
      outputRoot,
      "Book One",
      "langgraphy output",
      "step 10-final-statistics",
      "standalone-run",
      "final-qa.jsonl"
    );
    if (!fs.existsSync(finalFile)) throw new Error("standalone CLI did not produce final-qa.jsonl");
    const finalCount = fs.readFileSync(finalFile, "utf8").split(/\r?\n/).filter(Boolean).length;

    const port = await freePort();
    webChild = spawn(process.execPath, [path.join("src", "web", "server", "index.js"), "--port", String(port)], {
      cwd: copyRoot,
      env: {
        ...env,
        ECL_ALLOWED_ROOTS: `${copyRoot}${path.delimiter}${workRoot}`,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let webOutput = "";
    webChild.stdout.on("data", (d) => (webOutput += d.toString()));
    webChild.stderr.on("data", (d) => (webOutput += d.toString()));
    const base = `http://127.0.0.1:${port}`;
    await waitForHttp(`${base}/api/system/status`);
    const status = await (await fetch(`${base}/api/system/status`)).json();
    const graph = await (await fetch(`${base}/api/workflow/graph`)).json();
    const models = await (await fetch(`${base}/api/models`)).json();
    const preview = await (
      await fetch(`${base}/api/workflow/preview`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      })
    ).json();
    const runs = await (await fetch(`${base}/api/runs?outputRoot=${encodeURIComponent(outputRoot)}`)).json();
    if (status.ok !== true) throw new Error("standalone Web status failed");
    if (graph.nodes.length !== 15) throw new Error(`standalone Web graph returned ${graph.nodes.length} nodes`);
    if (!models.models.some((m) => m.key === "mock" && m.hasApiKey)) throw new Error("standalone Web did not load the configured mock model");
    if (!preview.ready) throw new Error(`standalone Web preview not ready: ${JSON.stringify(preview.errors)}`);
    if (!runs.runs.some((r) => r.runId === "standalone-run" && r.status === "completed")) {
      throw new Error("standalone Web did not see the CLI-created run");
    }
    const report = {
      ok: true,
      standaloneCopy: copyRoot,
      siblingProjectsPresent: false,
      npmInstall: "ok",
      npmTest: testSummary,
      cli: { status: cliSummary.status, finalQA: finalCount, runId: "standalone-run" },
      web: {
        url: base,
        graphNodes: graph.nodes.length,
        mockModelLoaded: true,
        previewReady: preview.ready,
        previewChunks: preview.chunkEstimate.totalChunks,
        previewPairs: preview.pairs.totalPairs,
        cliRunVisible: true,
      },
    };
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  } finally {
    if (webChild) {
      webChild.kill("SIGTERM");
      await new Promise((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          resolve();
        };
        webChild.once("exit", finish);
        setTimeout(finish, 1500);
      });
    }
    await mock.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
}

main().catch((error) => {
  process.stderr.write(`Standalone smoke failed: ${error.stack || error.message}\n`);
  process.exitCode = 1;
});

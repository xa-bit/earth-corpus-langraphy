"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const net = require("net");
const path = require("path");
const { spawn, spawnSync } = require("child_process");
const { Client } = require("@langchain/langgraph-sdk");
const { startMockLlmServer } = require("../workflow/helpers/mock-llm-server");
const { TASK_TYPES } = require("../../src/workflow/engine/task-types");

const ROOT = path.resolve(__dirname, "..", "..");
const PIPELINE_CLI = path.join(ROOT, "src", "cli.js");
const LANGGRAPH_CLI = path.join(
  ROOT,
  "node_modules",
  "@langchain",
  "langgraph-cli",
  "dist",
  "cli",
  "cli.mjs"
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

async function waitForHttp(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
      lastError = new Error(`HTTP ${res.status}`);
    } catch (error) {
      lastError = error;
    }
    await sleep(200);
  }
  throw lastError || new Error(`Timed out waiting for ${url}`);
}

async function waitForRunStatus(client, threadId, runId, statuses, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  let last = null;
  while (Date.now() < deadline) {
    last = await client.runs.get(threadId, runId);
    if (statuses.includes(last.status)) return last;
    await sleep(150);
  }
  throw new Error(`Run ${runId} did not reach ${statuses.join("/")}: ${JSON.stringify(last && last.status)}`);
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function maxAttempts(runDir) {
  const tasks = readJson(path.join(runDir, "tasks.json")).tasks;
  return Math.max(...tasks.map((task) => task.attempts || 0));
}

test("official LangGraph CLI loads Studio and preserves run, task-mode rerun, replay, cancellation, concurrency and lock semantics", async (t) => {
  const mock = await startMockLlmServer({ delayMs: 200 });
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-studio-cli-"));
  const dataDir = path.join(root, "data");
  const work = path.join(root, "work");
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(path.join(work, "inputs"), { recursive: true });
  const inputFile = path.join(work, "inputs", "Book A.md");
  fs.writeFileSync(
    inputFile,
    "# Book A\n\n## Chapter 1: Ocean Mixing\n\n### 1.1 Turbulence\n\nWind stress and surface cooling drive turbulence in the upper ocean. Turbulent mixing redistributes heat, salt and momentum across the mixed layer.\n",
    "utf8"
  );
  const outputs = ["out1", "out2", "out3", "out4", "out5"];
  for (const out of outputs) fs.mkdirSync(path.join(work, out, "Book A"), { recursive: true });
  const baseAssignments = JSON.parse(fs.readFileSync(path.join(ROOT, "config", "model-assignments.json"), "utf8"));
  fs.writeFileSync(
    path.join(dataDir, "models.local.json"),
    JSON.stringify(
      {
        models: {
          mock: {
            name: "Studio CLI Mock",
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
      },
      null,
      2
    )
  );
  fs.writeFileSync(
    path.join(dataDir, "model-assignments.local.json"),
    JSON.stringify(Object.fromEntries(Object.keys(baseAssignments).map((role) => [role, "mock"])), null, 2)
  );

  const port = await freePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  let logs = "";
  const child = spawn(
    process.execPath,
    [LANGGRAPH_CLI, "dev", "--host", "127.0.0.1", "--port", String(port), "--no-browser"],
    {
      cwd: ROOT,
      env: {
        ...process.env,
        ECL_DATA_DIR: dataDir,
        LANGSMITH_TRACING: "false",
        ECL_STUDIO_DEFAULTS_FILE: "0",
      },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );
  child.stdout.on("data", (data) => (logs += data.toString()));
  child.stderr.on("data", (data) => (logs += data.toString()));
  t.after(async () => {
    child.kill("SIGTERM");
    await new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      child.once("exit", finish);
      setTimeout(finish, 2000);
    });
    await mock.close();
    fs.rmSync(root, { recursive: true, force: true });
  });

  try {
    await waitForHttp(`${baseUrl}/ok`, 30000);
  } catch (error) {
    throw new Error(`LangGraph Studio server did not start: ${error.message}\n${logs}`);
  }

  const client = new Client({ apiUrl: baseUrl });
  const assistants = await client.assistants.search({ limit: 10 });
  const assistant = assistants.find((item) => item.graph_id === "scheduler");
  assert.ok(assistant, `scheduler assistant not found. Server log:\n${logs}`);
  const graph = await client.assistants.getGraph(assistant.assistant_id);
  const nodeIds = graph.nodes.map((node) => node.id);
  const taskNodes = Object.keys(TASK_TYPES);
  for (const node of ["coordinator", ...taskNodes, "finalize"]) {
    assert.ok(nodeIds.includes(node), `Studio graph missing node ${node}`);
  }
  assert.equal(nodeIds.includes("prepWorker"), false, "worker-group nodes should not remain as graph nodes");
  for (const target of [...taskNodes, "finalize"]) {
    assert.ok(
      graph.edges.some((edge) => edge.source === "coordinator" && edge.target === target && edge.conditional),
      `Studio graph missing conditional route coordinator -> ${target}`
    );
  }
  const schemas = await client.assistants.getSchemas(assistant.assistant_id);
  assert.deepEqual(schemas.input_schema.required, ["input", "outputRoot"]);
  for (const field of ["input", "outputRoot", "mode", "selectedBooks", "taskTypes", "taskIds", "modelAssignments", "taxonomy", "chunk", "knowledge", "retry"]) {
    assert.ok(schemas.input_schema.properties[field], `Studio input schema missing ${field}`);
  }
  assert.equal(JSON.stringify(schemas.input_schema).includes("apiKey"), false);

  const inputBase = {
    input: [inputFile],
    outputRoot: path.join(work, "out1"),
    runId: "studio-cli-1",
    mode: "full",
    concurrency: 4,
  };
  const thread = await client.threads.create();
  let state = await client.runs.wait(thread.thread_id, assistant.assistant_id, {
    input: inputBase,
    streamMode: ["values"],
    recursionLimit: 100000,
  });
  assert.equal(state.status, "completed", JSON.stringify(state.errors || logs));
  assert.equal(state.phase, "finalized");
  assert.ok(state.taskStatus.byStatus.succeeded > 0);
  const runDir1 = path.join(work, "out1", ".langgraphy", "runs", "studio-cli-1");
  assert.equal(readJson(path.join(runDir1, "run-state.json")).status, "completed");
  assert.equal(fs.existsSync(path.join(runDir1, "run.lock")), false);
  assert.equal(maxAttempts(runDir1), 1);

  // Repeated invocation must reuse durable task state, not re-run succeeded tasks.
  state = await client.runs.wait(thread.thread_id, assistant.assistant_id, {
    input: inputBase,
    streamMode: ["values"],
    recursionLimit: 100000,
  });
  assert.equal(state.status, "completed");
  assert.equal(maxAttempts(runDir1), 1);

  // Replay from an earlier point in the same thread must also avoid duplicate execution.
  const history = await client.threads.getHistory(thread.thread_id, { limit: 100 });
  const checkpoint =
    history.find(
      (item) =>
        item.values?.phase === "running" &&
        (item.values?.taskStatus?.byStatus?.running || 0) > 0
    ) || history.find((item) => item.values?.phase === "running");
  assert.ok(checkpoint, "no earlier Studio checkpoint available for replay");
  state = await client.runs.wait(thread.thread_id, assistant.assistant_id, {
    input: null,
    checkpointId: checkpoint.checkpoint.checkpoint_id,
    streamMode: ["values"],
    recursionLimit: 100000,
  });
  assert.equal(state.status, "completed");
  assert.equal(maxAttempts(runDir1), 1);

  // Studio task mode reuses the durable run and reruns only the selected task
  // type, exercising the taskTypes input path end to end.
  const beforeTaskMode = new Map(
    readJson(path.join(runDir1, "tasks.json")).tasks.map((task) => [task.id, task.finishedAt])
  );
  const taskThread = await client.threads.create();
  const taskState = await client.runs.wait(taskThread.thread_id, assistant.assistant_id, {
    input: {
      input: [inputFile],
      outputRoot: path.join(work, "out1"),
      runId: "studio-cli-1",
      mode: "task",
      taskTypes: ["finalStatsQuestion"],
      concurrency: 4,
    },
    streamMode: ["values"],
    recursionLimit: 100000,
  });
  assert.equal(taskState.status, "completed");
  const taskModeTasks = readJson(path.join(runDir1, "tasks.json")).tasks;
  assert.equal(taskModeTasks.every((task) => task.status === "succeeded"), true);
  for (const task of taskModeTasks) {
    if (task.type === "finalStatsQuestion") {
      assert.notEqual(
        task.finishedAt,
        beforeTaskMode.get(task.id),
        "Studio task mode should re-execute the selected terminal task type"
      );
    } else {
      assert.equal(
        task.finishedAt,
        beforeTaskMode.get(task.id),
        `Studio task mode must not re-execute unrelated task ${task.id}`
      );
    }
  }

  // Interrupted invocation: cancellation releases the business lock and leaves
  // a running-phase paused run that can be resumed without duplicate work.
  const interruptThread = await client.threads.create();
  const interruptInput = {
    input: [inputFile],
    outputRoot: path.join(work, "out2"),
    runId: "studio-cli-interrupt",
    mode: "full",
    concurrency: 2,
  };
  const interruptRun = await client.runs.create(interruptThread.thread_id, assistant.assistant_id, {
    input: interruptInput,
    streamMode: ["values"],
    recursionLimit: 100000,
  });
  await sleep(900);
  assert.equal((await client.runs.get(interruptThread.thread_id, interruptRun.run_id)).status, "running");
  await client.runs.cancel(interruptThread.thread_id, interruptRun.run_id, true, "interrupt");
  await sleep(600);
  const interruptDir = path.join(work, "out2", ".langgraphy", "runs", "studio-cli-interrupt");
  const interrupted = readJson(path.join(interruptDir, "run-state.json"));
  assert.equal(interrupted.status, "paused");
  assert.equal(interrupted.phase, "running");
  assert.equal(fs.existsSync(path.join(interruptDir, "run.lock")), false);
  const tasksBeforeResume = readJson(path.join(interruptDir, "tasks.json")).tasks;
  const succeededBeforeResume = new Set(
    tasksBeforeResume.filter((task) => task.status === "succeeded").map((task) => task.id)
  );
  state = await client.runs.wait(interruptThread.thread_id, assistant.assistant_id, {
    input: null,
    streamMode: ["values"],
    recursionLimit: 100000,
  });
  assert.equal(state.status, "completed");
  assert.equal(fs.existsSync(path.join(interruptDir, "run.lock")), false);
  const tasksAfterResume = readJson(path.join(interruptDir, "tasks.json")).tasks;
  assert.equal(tasksAfterResume.every((task) => task.status === "succeeded"), true);
  for (const id of succeededBeforeResume) {
    assert.equal(
      tasksAfterResume.find((task) => task.id === id).attempts,
      1,
      `already-succeeded task ${id} must not be re-executed after resume`
    );
  }

  // Two independent Studio threads/runs can execute concurrently.
  const c1 = await client.threads.create();
  const c2 = await client.threads.create();
  const r1 = await client.runs.create(c1.thread_id, assistant.assistant_id, {
    input: { ...inputBase, outputRoot: path.join(work, "out3"), runId: "studio-cli-concurrent-a" },
    streamMode: ["values"],
    recursionLimit: 100000,
  });
  const r2 = await client.runs.create(c2.thread_id, assistant.assistant_id, {
    input: { ...inputBase, outputRoot: path.join(work, "out4"), runId: "studio-cli-concurrent-b" },
    streamMode: ["values"],
    recursionLimit: 100000,
  });
  const [s1, s2] = await Promise.all([
    client.runs.join(c1.thread_id, r1.run_id),
    client.runs.join(c2.thread_id, r2.run_id),
  ]);
  assert.equal(s1.status, "completed");
  assert.equal(s2.status, "completed");
  assert.equal(fs.existsSync(path.join(work, "out3", ".langgraphy", "runs", "studio-cli-concurrent-a", "run.lock")), false);
  assert.equal(fs.existsSync(path.join(work, "out4", ".langgraphy", "runs", "studio-cli-concurrent-b", "run.lock")), false);

  // Same runId is rejected while another Studio thread owns the business run.
  // A separate CLI process is also rejected by the durable run lock.
  const l1 = await client.threads.create();
  const l2 = await client.threads.create();
  const lockInput = {
    input: [inputFile],
    outputRoot: path.join(work, "out5"),
    runId: "studio-cli-lock",
    mode: "full",
    concurrency: 2,
  };
  const first = await client.runs.create(l1.thread_id, assistant.assistant_id, {
    input: lockInput,
    streamMode: ["values"],
    recursionLimit: 100000,
  });
  await sleep(900);
  const second = await client.runs.create(l2.thread_id, assistant.assistant_id, {
    input: lockInput,
    streamMode: ["values"],
    recursionLimit: 100000,
  });
  const cli = spawnSync(
    process.execPath,
    [
      PIPELINE_CLI,
      "--mode",
      "full",
      "--input",
      inputFile,
      "--output-root",
      path.join(work, "out5"),
      "--run-id",
      "studio-cli-lock",
      "--json",
    ],
    {
      cwd: ROOT,
      encoding: "utf8",
      env: { ...process.env, ECL_DATA_DIR: dataDir, ECL_STUDIO_DEFAULTS_FILE: "0" },
      timeout: 30000,
    }
  );
  assert.equal(cli.status, 1);
  assert.match(`${cli.stdout || ""}${cli.stderr || ""}`, /locked/i);
  await waitForRunStatus(client, l2.thread_id, second.run_id, ["error", "success"], 10000);
  assert.equal((await client.runs.get(l2.thread_id, second.run_id)).status, "error");
  const firstFinal = await client.runs.join(l1.thread_id, first.run_id);
  assert.equal(firstFinal.status, "completed");
});

"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

// Keep the graph-level tests independent of machine-local Studio defaults.
// A separate probe below verifies the defaults loader with an explicit file.
process.env.ECL_STUDIO_DEFAULTS_FILE = "0";

const { startMockLlmServer } = require("../workflow/helpers/mock-llm-server");
const { createWorkspace } = require("../workflow/helpers/workspace");
const { scheduler, runtimeManager } = require("../../src/studio/graphs");
const { runOptionsFromRequest } = require("../../src/studio/studio-input");
const { TASK_TYPES } = require("../../src/workflow/engine/task-types");

const ROOT = path.resolve(__dirname, "..", "..");
const CLI = path.join(ROOT, "src", "cli.js");

test("Studio exports the real scheduler graph and a validated flat input schema", async (t) => {
  const graph = await scheduler.getGraphAsync({});
  const nodeNames = Object.keys(graph.nodes);
  const taskNodes = Object.keys(TASK_TYPES);
  for (const node of ["coordinator", ...taskNodes, "finalize"]) {
    assert.ok(nodeNames.includes(node), `missing scheduler node ${node}`);
  }
  assert.equal(nodeNames.includes("prepWorker"), false, "worker-group nodes should not remain as graph nodes");
  for (const target of [...taskNodes, "finalize"]) {
    assert.ok(
      graph.edges.some((edge) => edge.source === "coordinator" && edge.target === target && edge.conditional),
      `coordinator must conditionally route to ${target}`
    );
  }
  assert.equal(scheduler.checkpointer, undefined, "Studio graph must not install its own checkpointer");

  const schema = scheduler.builder._inputRuntimeDefinition.getInputJsonSchema();
  assert.deepEqual(schema.required, ["input", "outputRoot"]);
  for (const field of [
    "input",
    "outputRoot",
    "runId",
    "mode",
    "selectedBooks",
    "fromStep",
    "toStep",
    "taskTypes",
    "taskIds",
    "concurrency",
    "modelAssignments",
    "promptsDir",
    "promptOverrides",
    "taxonomy",
    "chunk",
    "knowledge",
    "retry",
    "force",
    "createMissingBookDirs",
  ]) {
    assert.ok(schema.properties[field], `missing Studio input field ${field}`);
  }
  const inputSchemaText = JSON.stringify(schema);
  assert.equal(inputSchemaText.includes("apiKey"), false);
  assert.equal(inputSchemaText.includes("password"), false);

  const config = JSON.parse(fs.readFileSync(path.join(ROOT, "langgraph.json"), "utf8"));
  const graphPath = config.graphs.scheduler.path;
  assert.match(graphPath, /^\.\/src\/studio\/graphs\.js:scheduler$/);
  assert.ok(fs.existsSync(path.join(ROOT, graphPath.split(":")[0])));

  const defaultsDir = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-studio-defaults-"));
  t.after(() => fs.rmSync(defaultsDir, { recursive: true, force: true }));
  const defaultsFile = path.join(defaultsDir, "studio-defaults.local.json");
  fs.writeFileSync(
    defaultsFile,
    JSON.stringify({
      input: ["/tmp/ecl-default-Book.md"],
      outputRoot: "/tmp/ecl-default-output",
      runId: "studio-default-check",
      mode: "full",
      concurrency: 2,
    })
  );
  const probe = spawnSync(
    process.execPath,
    [
      "-e",
      `
      const { StudioInput, StudioRequestSchema } = require("./src/workflow/engine/state");
      const { runOptionsFromRequest } = require("./src/studio/studio-input");
      const schema = StudioInput.getInputJsonSchema();
      const parsed = StudioRequestSchema.parse({});
      const options = runOptionsFromRequest({});
      process.stdout.write(JSON.stringify({
        required: schema.required,
        inputDefault: schema.properties.input.default,
        outputRootDefault: schema.properties.outputRoot.default,
        parsed: {
          input: parsed.input,
          outputRoot: parsed.outputRoot,
          runId: parsed.runId,
          mode: parsed.mode,
          concurrency: parsed.concurrency
        },
        userConfig: {
          input: options.userConfig.input,
          outputRoot: options.userConfig.outputRoot,
          runId: options.userConfig.runId,
          mode: options.userConfig.mode,
          concurrency: options.userConfig.run?.maxConcurrency
        }
      }));
      `,
    ],
    {
      cwd: ROOT,
      encoding: "utf8",
      env: { ...process.env, ECL_STUDIO_DEFAULTS_FILE: defaultsFile },
    }
  );
  assert.equal(probe.status, 0, probe.stderr);
  const defaultInfo = JSON.parse(probe.stdout);
  assert.deepEqual(defaultInfo.required, []);
  assert.deepEqual(defaultInfo.inputDefault, ["/tmp/ecl-default-Book.md"]);
  assert.equal(defaultInfo.outputRootDefault, "/tmp/ecl-default-output");
  assert.equal(defaultInfo.parsed.runId, "studio-default-check");
  assert.equal(defaultInfo.parsed.mode, "full");
  assert.equal(defaultInfo.parsed.concurrency, 2);
  assert.deepEqual(defaultInfo.userConfig, {
    input: ["/tmp/ecl-default-Book.md"],
    outputRoot: "/tmp/ecl-default-output",
    runId: "studio-default-check",
    mode: "full",
    concurrency: 2,
  });
});

test("Studio request normalization maps every supported input to shared engine options", () => {
  const request = {
    input: ["/data/Book A.md"],
    outputRoot: "/data/out",
    runId: "studio-map-1",
    mode: "stage",
    selectedBooks: ["Book A"],
    fromStep: 4,
    toStep: 9,
    taskTypes: ["finalStatsQuestion"],
    taskIds: ["finalStats:q1"],
    concurrency: 6,
    modelAssignments: { answerGeneration: "deepseek-flash-answer" },
    promptsDir: "/data/prompts",
    promptOverrides: { "pair-screening": "override" },
    taxonomy: { path: "/data/taxonomy.json", contentTypes: "/data/content-types.json" },
    chunk: { targetChunkSize: 1234 },
    knowledge: { knowledgePointInterval: 777 },
    retry: {
      maxTaskAttempts: 4,
      maxValidationRetries: 3,
      knowledge: 1,
      question: 2,
      cross: 3,
      answer: 4,
      thinking: 5,
    },
    force: true,
    createMissingBookDirs: true,
  };
  const { userConfig, cliOptions } = runOptionsFromRequest(request);
  assert.equal(userConfig.mode, "stage");
  assert.equal(userConfig.runId, "studio-map-1");
  assert.deepEqual(userConfig.selectedBooks, ["Book A"]);
  assert.equal(userConfig.fromStep, 4);
  assert.equal(userConfig.toStep, 9);
  assert.deepEqual(userConfig.taskTypes, ["finalStatsQuestion"]);
  assert.deepEqual(userConfig.taskIds, ["finalStats:q1"]);
  assert.deepEqual(userConfig.modelAssignments, { answerGeneration: "deepseek-flash-answer" });
  assert.equal(userConfig.promptsDir, "/data/prompts");
  assert.deepEqual(userConfig.promptOverrides, { "pair-screening": "override" });
  assert.deepEqual(userConfig.taxonomy, {
    path: "/data/taxonomy.json",
    contentTypes: "/data/content-types.json",
  });
  assert.equal(userConfig.chunk.targetChunkSize, 1234);
  assert.equal(userConfig.knowledge.knowledgePointInterval, 777);
  assert.equal(userConfig.knowledge.maxValidationRetries, 1);
  assert.equal(userConfig.question.maxValidationRetries, 2);
  assert.equal(userConfig.cross.maxValidationRetries, 3);
  assert.equal(userConfig.answer.maxValidationRetries, 4);
  assert.equal(userConfig.thinking.maxValidationRetries, 5);
  assert.equal(userConfig.run.maxConcurrency, 6);
  assert.equal(userConfig.run.maxTaskAttempts, 4);
  assert.equal(userConfig.run.maxValidationRetries, 3);
  assert.equal(userConfig.run.force, true);
  assert.equal(userConfig.run.createMissingBookDirs, true);
  assert.equal(cliOptions.concurrency, 6);
  assert.equal(cliOptions.force, true);
  assert.equal(cliOptions.taxonomy, undefined);
  assert.equal(JSON.stringify({ userConfig, cliOptions }).includes("apiKey"), false);
  assert.throws(() =>
    runOptionsFromRequest({
      input: ["/data/Book A.md"],
      outputRoot: "/data/out",
      mode: "full",
      models: { mock: { apiKey: "should-not-be-allowed" } },
    })
  );
});

test("Studio graph executes the real scheduler and shares durable run state with CLI", async (t) => {
  const mock = await startMockLlmServer();
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-studio-unit-"));
  const dataDir = path.join(root, "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const ws = createWorkspace(root);
  const baseAssignments = JSON.parse(fs.readFileSync(path.join(ROOT, "config", "model-assignments.json"), "utf8"));
  fs.writeFileSync(
    path.join(dataDir, "models.local.json"),
    JSON.stringify(
      {
        models: {
          mock: {
            name: "Studio Mock",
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
  const envBefore = process.env.ECL_DATA_DIR;
  process.env.ECL_DATA_DIR = dataDir;
  t.after(async () => {
    fs.rmSync(root, { recursive: true, force: true });
    await mock.close();
    if (envBefore === undefined) delete process.env.ECL_DATA_DIR;
    else process.env.ECL_DATA_DIR = envBefore;
  });

  const input = {
    input: ws.inputFiles,
    outputRoot: ws.outputRoot,
    runId: "studio-unit-1",
    mode: "full",
    concurrency: 8,
  };
  const result = await scheduler.invoke(input, {
    configurable: { thread_id: "studio-unit-thread-1" },
    recursionLimit: 100000,
  });
  assert.equal(result.status, "completed");
  assert.equal(result.phase, "finalized");
  assert.ok(result.taskStatus.byStatus.succeeded > 20);
  assert.equal(result.taskStatus.byStatus.failed || 0, 0);
  assert.ok(result.runtimeKey.startsWith("studio:studio-unit-thread-1:studio-unit-1:"));
  assert.ok(result.lastTask && result.lastTask.status === "succeeded");
  assert.equal(runtimeManager.activeRuns().length, 0, "runtime/lock must be released after finalize");

  const runDir = path.join(ws.outputRoot, ".langgraphy", "runs", "studio-unit-1");
  assert.equal(fs.existsSync(path.join(runDir, "run.lock")), false);
  assert.equal(fs.existsSync(path.join(runDir, "studio-request.json")), true);
  const runState = JSON.parse(fs.readFileSync(path.join(runDir, "run-state.json"), "utf8"));
  assert.equal(runState.status, "completed");
  assert.equal(runState.phase, "finalized");

  // The same durable run is inspectable through the unchanged CLI entry point.
  const inspect = spawnSync(
    process.execPath,
    [CLI, "--mode", "inspect", "--run-id", "studio-unit-1", "--output-root", ws.outputRoot, "--json"],
    { cwd: ROOT, encoding: "utf8", env: { ...process.env, ECL_DATA_DIR: dataDir } }
  );
  assert.equal(inspect.status, 0, inspect.stderr);
  const inspected = JSON.parse(inspect.stdout);
  assert.equal(inspected.runId, "studio-unit-1");
  assert.equal(inspected.taskSummary.total, result.taskStatus.total);

  // Selected-book filtering is supported by the Studio input schema.
  const selected = await scheduler.invoke(
    {
      input: ws.inputFiles,
      outputRoot: ws.outputRoot,
      runId: "studio-unit-selected",
      mode: "full",
      selectedBooks: ["Book A"],
      concurrency: 4,
    },
    { configurable: { thread_id: "studio-unit-thread-2" }, recursionLimit: 100000 }
  );
  assert.deepEqual(selected.selectedBooks, ["Book A"]);
  assert.equal(selected.taskStatus.byStatus.succeeded, selected.taskStatus.total);
  assert.equal(selected.taskStatus.byStatus.failed || 0, 0);

  // Repeated invocation continues from the durable task store and does not
  // reset/re-execute already-succeeded tasks.
  const repeat = await scheduler.invoke(input, {
    configurable: { thread_id: "studio-unit-thread-1" },
    recursionLimit: 100000,
  });
  assert.equal(repeat.status, "completed");
  const tasks = JSON.parse(fs.readFileSync(path.join(runDir, "tasks.json"), "utf8")).tasks;
  assert.equal(Math.max(...tasks.map((task) => task.attempts || 0)), 1);
  assert.equal(tasks.every((task) => task.status === "succeeded"), true);
});

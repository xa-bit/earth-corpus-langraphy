"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { startMockLlmServer } = require("../workflow/helpers/mock-llm-server");
const { createWorkspace } = require("../workflow/helpers/workspace");
const { createWebServer } = require("../../src/web/server/index");
const { createWorkflowService } = require("../../src/workflow/service/workflow-service");
const { stripSecrets } = require("../../src/web/server/config-view");

const PIPELINE_ROOT = path.resolve(__dirname, "..", "..");
const CLI = path.join(PIPELINE_ROOT, "src", "cli.js");

function createOneBookWorkspace(root) {
  const inputDir = path.join(root, "inputs");
  const outputRoot = path.join(root, "try");
  fs.mkdirSync(inputDir, { recursive: true });
  fs.mkdirSync(path.join(outputRoot, "One Book"), { recursive: true });
  const input = path.join(inputDir, "One Book.md");
  fs.writeFileSync(
    input,
    "# One Book\n\n## Chapter 1: Ocean Circulation\n\nOcean currents transport heat. Wind stress and the Coriolis force influence surface circulation and mixing in the upper ocean.\n",
    "utf8"
  );
  return { inputFiles: [input], outputRoot };
}

async function startTestServer(root, dataDir, mock, options = {}) {
  const service = createWorkflowService({ dataDir });
  const webSettings = {
    host: "127.0.0.1",
    port: 0,
    token: "",
    maxBodyBytes: 1048576,
    allowedRoots: [root],
    repoRoot: PIPELINE_ROOT,
    loopback: true,
    help: false,
  };
  const { server } = createWebServer({ webSettings, service, dataDir });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  async function api(url, opts = {}) {
    const res = await fetch(base + url, {
      method: opts.method || "GET",
      headers: { "content-type": "application/json", ...(opts.headers || {}) },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
    const text = await res.text();
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
    if (!res.ok) throw new Error(`${opts.method || "GET"} ${url} -> ${res.status}: ${JSON.stringify(body)}`);
    return body;
  }
  return { service, server, base, api, mockUrl: mock.url };
}

async function configureMockModels(api, mockUrl) {
  const model = await api("/api/models", {
    method: "POST",
    body: {
      key: "mock",
      name: "Mock model",
      provider: "mock",
      endpoint: mockUrl,
      modelId: "mock-model",
      apiKey: "mock",
      contextWindow: 128000,
      maxOutputTokens: 4096,
      default: true,
    },
  });
  assert.equal(model.key, "mock");
  assert.equal(model.hasApiKey, true);
  assert.equal(Object.prototype.hasOwnProperty.call(model, "apiKey"), false);
  const assignments = await api("/api/model-assignments");
  const values = Object.fromEntries(assignments.roles.map((role) => [role, "mock"]));
  await api("/api/model-assignments", { method: "PUT", body: { assignments: values } });
  const tested = await api("/api/models/mock/test", { method: "POST" });
  assert.equal(tested.ok, true);
  assert.equal(tested.status, "available");
}

async function waitForRun(api, runId, outputRoot, terminal = ["completed", "failed", "partial", "paused", "stopped"], timeoutMs = 90000) {
  const deadline = Date.now() + timeoutMs;
  let last = null;
  while (Date.now() < deadline) {
    last = await api(`/api/runs/${encodeURIComponent(runId)}?outputRoot=${encodeURIComponent(outputRoot)}`);
    if (terminal.includes(last.state.status)) return last;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Run ${runId} did not reach ${terminal.join("/")}: ${JSON.stringify(last && last.state)}`);
}

test("secret stripping removes credentials but preserves token-count settings", () => {
  const clean = stripSecrets({
    text: { maxOutputTokens: 8192, maxTokens: 4096, contextTokens: 128000 },
    auth: { apiKey: "secret", api_key: "secret", password: "secret", accessToken: "secret" },
    safe: { defaultModel: "mock" },
  });
  assert.deepEqual(clean.text, { maxOutputTokens: 8192, maxTokens: 4096, contextTokens: 128000 });
  assert.deepEqual(clean.auth, {});
  assert.deepEqual(clean.safe, { defaultModel: "mock" });
});

test("Web API authentication accepts a header or query token", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-web-auth-"));
  const dataDir = path.join(root, "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const envBefore = process.env.ECL_DATA_DIR;
  const service = createWorkflowService({ dataDir });
  const { server } = createWebServer({
    webSettings: {
      host: "127.0.0.1",
      port: 0,
      token: "test-token",
      maxBodyBytes: 1048576,
      allowedRoots: [root],
      repoRoot: PIPELINE_ROOT,
      loopback: true,
      help: false,
    },
    service,
    dataDir,
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(root, { recursive: true, force: true });
    if (envBefore === undefined) delete process.env.ECL_DATA_DIR;
    else process.env.ECL_DATA_DIR = envBefore;
  });
  assert.equal((await fetch(`${base}/api/system/status`)).status, 401);
  assert.equal((await fetch(`${base}/api/system/status?token=wrong`)).status, 401);
  const viaHeader = await fetch(`${base}/api/system/status`, { headers: { authorization: "Bearer test-token" } });
  assert.equal(viaHeader.status, 200);
  const viaQuery = await fetch(`${base}/api/system/status?token=test-token`);
  assert.equal(viaQuery.status, 200);
});

test("Web Control Center manages config, models, prompts, preview, runs, artifacts and statistics", async (t) => {
  const mock = await startMockLlmServer();
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-web-api-"));
  const dataDir = path.join(root, "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const ws = createWorkspace(root);
  const envBefore = process.env.ECL_DATA_DIR;
  const promptSyncBefore = process.env.LANGSMITH_PROMPT_SYNC;
  process.env.LANGSMITH_PROMPT_SYNC = "off";
  t.after(async () => {
    if (envBefore === undefined) delete process.env.ECL_DATA_DIR;
    else process.env.ECL_DATA_DIR = envBefore;
    if (promptSyncBefore === undefined) delete process.env.LANGSMITH_PROMPT_SYNC;
    else process.env.LANGSMITH_PROMPT_SYNC = promptSyncBefore;
    fs.rmSync(root, { recursive: true, force: true });
    await mock.close();
  });
  const srv = await startTestServer(root, dataDir, mock);
  t.after(() => new Promise((resolve) => srv.server.close(resolve)));

  const sys = await srv.api("/api/system/status");
  assert.equal(sys.ok, true);
  assert.equal(sys.version, require("../../package.json").version);
  const version = await srv.api("/api/system/version");
  assert.equal(version.name, "earth-corpus-langraphy");

  await configureMockModels(srv.api, mock.url);
  const models = await srv.api("/api/models");
  assert.ok(models.models.some((m) => m.key === "mock" && m.status === "available"));
  assert.equal(models.defaultModel, "mock");
  assert.equal(JSON.stringify(models).includes('"apiKey"'), false);

  const cfg = await srv.api("/api/config", {
    method: "PUT",
    body: { input: ws.inputFiles, outputRoot: ws.outputRoot, logicFirst: { enabled: false }, run: { maxConcurrency: 8, createMissingBookDirs: false } },
  });
  assert.equal(cfg.settings.outputRoot, ws.outputRoot);
  assert.equal(cfg.settings.input.length, 2);
  assert.equal(cfg.settings.text.maxOutputTokens, 8192);
  assert.equal(JSON.stringify(cfg).includes('"apiKey"'), false);
  const scanned = await srv.api("/api/inputs/scan", {
    method: "POST",
    body: { paths: ws.inputFiles, outputRoot: ws.outputRoot },
  });
  assert.equal(scanned.files.length, 2);
  assert.equal(scanned.duplicates.length, 0);
  const validation = await srv.api("/api/config/validate", { method: "POST", body: {} });
  assert.equal(validation.ok, true, JSON.stringify(validation.errors));

  const graph = await srv.api("/api/workflow/graph");
  assert.equal(graph.nodes.length, 21);
  assert.ok(graph.edges.some((e) => e.from === "pairInit" && e.to === "pairScreen"));
  const node = await srv.api("/api/workflow/nodes/relationAnalysis");
  assert.equal(node.step, 5);
  assert.ok(node.modelRoles.some((r) => r.role === "relationAnalysis" && r.model === "mock"));
  const preview = await srv.api("/api/workflow/preview", { method: "POST", body: {} });
  assert.equal(preview.ready, true, JSON.stringify(preview.errors));
  assert.equal(preview.chunkEstimate.known, true);
  assert.ok(preview.chunkEstimate.totalChunks >= 3);
  assert.equal(preview.pairs.totalPairs, (preview.chunkEstimate.totalChunks * (preview.chunkEstimate.totalChunks - 1)) / 2);

  const started = await srv.api("/api/runs", { method: "POST", body: { runId: "web-api-run" } });
  assert.equal(started.runId, "web-api-run");
  const run = await waitForRun(srv.api, "web-api-run", ws.outputRoot);
  assert.equal(run.state.status, "completed", JSON.stringify(run.state.errors || []));
  assert.ok(run.state.taskStatus.total > 20);
  assert.equal(run.state.taskStatus.byStatus.succeeded, run.state.taskStatus.total);

  // A Web-started run is inspectable from the CLI using the same run state.
  const inspect = spawnSync(process.execPath, [CLI, "--mode", "inspect", "--run-id", "web-api-run", "--output-root", ws.outputRoot, "--json"], {
    cwd: PIPELINE_ROOT,
    encoding: "utf8",
    env: { ...process.env, ECL_DATA_DIR: dataDir },
  });
  assert.equal(inspect.status, 0, inspect.stderr);
  const inspected = JSON.parse(inspect.stdout);
  assert.equal(inspected.runId, "web-api-run");
  assert.equal(inspected.taskSummary.total, run.state.taskStatus.total);

  const evalDashboard = await srv.api(`/api/eval/dashboard?outputRoot=${encodeURIComponent(ws.outputRoot)}&kinds=qa,counterexample,trueFalse,singleChoice,multiChoice`);
  assert.ok(Array.isArray(evalDashboard.questions));
  assert.ok(Array.isArray(evalDashboard.books));
  assert.equal(typeof evalDashboard.latest, "object");

  const chunkReview = await srv.api(`/api/chunk-review?outputRoot=${encodeURIComponent(ws.outputRoot)}`);
  assert.equal(typeof chunkReview.available, "boolean");
  assert.ok(Array.isArray(chunkReview.chunks));
  assert.ok(Array.isArray(chunkReview.runs));

  const runs = await srv.api(`/api/runs?outputRoot=${encodeURIComponent(ws.outputRoot)}`);
  assert.ok(runs.runs.some((r) => r.runId === "web-api-run" && r.status === "completed"));
  const tasks = await srv.api(`/api/runs/web-api-run/tasks?outputRoot=${encodeURIComponent(ws.outputRoot)}`);
  assert.ok(tasks.tasks.length > 0);
  assert.ok(tasks.tasks.some((task) => task.type === "answerQuestion" && task.status === "succeeded"));
  const dependencyGraph = await srv.api(
    `/api/runs/web-api-run/dependency-graph?outputRoot=${encodeURIComponent(ws.outputRoot)}`
  );
  assert.equal(dependencyGraph.summary.totalTasks, tasks.tasks.length);
  assert.equal(dependencyGraph.summary.selectedTasks, tasks.tasks.length);
  assert.ok(dependencyGraph.nodes.length > 0 && dependencyGraph.edges.length > 0);
  assert.ok(dependencyGraph.nodes.every((node) => node.id && node.type && node.status));
  const singleAnswer = dependencyGraph.nodes.find(
    (node) => node.type === "answerQuestion" && /::plan:(single|counterexample)/.test(node.questionId || "")
  );
  assert.ok(singleAnswer, "the run must include an answer task for a Single/counterexample question");
  const answerDependency = dependencyGraph.edges.find((edge) => edge.to === singleAnswer.id);
  assert.ok(answerDependency);
  assert.equal(dependencyGraph.nodes.find((node) => node.id === answerDependency.from).type, "questionChunk");
  const stepDependencyGraph = await srv.api(
    `/api/runs/web-api-run/dependency-graph?outputRoot=${encodeURIComponent(ws.outputRoot)}&step=7`
  );
  assert.ok(stepDependencyGraph.summary.selectedTasks > 0);
  assert.ok(stepDependencyGraph.summary.contextTasks > 0);
  assert.ok(stepDependencyGraph.nodes.some((node) => node.context));
  const withoutContext = await srv.api(
    `/api/runs/web-api-run/dependency-graph?outputRoot=${encodeURIComponent(ws.outputRoot)}&step=7&includeContext=false`
  );
  assert.equal(withoutContext.summary.contextTasks, 0);
  assert.equal(withoutContext.edges.length, 0);
  const logs = await srv.api(`/api/runs/web-api-run/logs?outputRoot=${encodeURIComponent(ws.outputRoot)}`);
  assert.ok(logs.lines.length > 0);

  const artifacts = await srv.api(`/api/runs/web-api-run/artifacts?outputRoot=${encodeURIComponent(ws.outputRoot)}`);
  assert.ok(artifacts.artifacts.some((a) => a.type === "knowledge"));
  assert.ok(artifacts.artifacts.some((a) => a.type === "finalQA"));
  const questions = await srv.api(`/api/runs/web-api-run/artifacts/questions?outputRoot=${encodeURIComponent(ws.outputRoot)}&limit=50`);
  assert.ok(questions.rows.some((q) => q.questionType === "basic"));
  assert.ok(questions.rows.some((q) => q.questionType === "single"));
  assert.ok(questions.rows.some((q) => q.questionType === "cross"));
  const answers = await srv.api(`/api/runs/web-api-run/artifacts/answers?outputRoot=${encodeURIComponent(ws.outputRoot)}&limit=20`);
  assert.ok(answers.rows[0].answer);
  assert.ok(answers.rows[0].questionRecord || answers.rows[0].question);
  const thinking = await srv.api(`/api/runs/web-api-run/artifacts/thinking?outputRoot=${encodeURIComponent(ws.outputRoot)}&limit=20`);
  assert.match(thinking.rows[0].thinking, /<think>/);
  const overview = await srv.api(`/api/runs/web-api-run/books/${encodeURIComponent("Book A")}/overview?outputRoot=${encodeURIComponent(ws.outputRoot)}`);
  assert.match(overview.html, /<math/);
  const crossOverview = await srv.api(`/api/runs/web-api-run/books/${encodeURIComponent("Book A")}/overview-cross?outputRoot=${encodeURIComponent(ws.outputRoot)}`);
  assert.match(crossOverview.markdown, /Cross-chunk Overview/);
  const stats = await srv.api(`/api/runs/web-api-run/statistics?outputRoot=${encodeURIComponent(ws.outputRoot)}`);
  assert.ok(stats.books["Book A"] || stats.books["Book B"]);
  assert.ok(stats.overall.dataGeneration.finalQA > 0);
  const dashboard = await srv.api(`/api/dashboard?outputRoot=${encodeURIComponent(ws.outputRoot)}`);
  assert.equal(dashboard.latestCompletedRun.runId, "web-api-run");
  assert.ok(dashboard.totals.finalQA > 0);

  // Prompt load/save/reset changes versions and restores defaults.
  const prompts = await srv.api("/api/prompts");
  assert.equal(prompts.langsmith.auto, false);
  const pairPrompt = prompts.prompts.find((p) => p.id === "pair-screening");
  assert.ok(pairPrompt && pairPrompt.editable);
  const before = await srv.api("/api/prompts/pair-screening");
  const savedPrompt = await srv.api("/api/prompts/pair-screening", { method: "PUT", body: { content: before.currentText + "\n# web test" } });
  assert.equal(savedPrompt.langsmithSync.status, "disabled");
  const changed = await srv.api("/api/prompts/pair-screening");
  assert.notEqual(changed.version, before.version);
  assert.equal(changed.isOverridden, true);
  await srv.api("/api/prompts/pair-screening/reset", { method: "POST" });
  const reset = await srv.api("/api/prompts/pair-screening");
  assert.equal(reset.version, before.version);
  assert.equal(reset.isOverridden, false);
  const syncResult = await srv.api("/api/prompts/sync", { method: "POST", body: {} });
  assert.equal(syncResult.status, "disabled");

  // Re-run exactly one terminal task through the selected-task endpoint.
  const finalTask = tasks.tasks.find((task) => task.type === "finalStatsQuestion");
  const rerun = await srv.api(`/api/runs/web-api-run/tasks/run?outputRoot=${encodeURIComponent(ws.outputRoot)}`, {
    method: "POST",
    body: { taskIds: [finalTask.id] },
  });
  assert.equal(rerun.started, true);
  const rerunStatus = await waitForRun(srv.api, "web-api-run", ws.outputRoot);
  assert.equal(rerunStatus.state.status, "completed");
});

test("default model follows the last saved default after reload and new server start", async (t) => {
  const mock = await startMockLlmServer();
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-web-default-"));
  const dataDir = path.join(root, "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const envBefore = process.env.ECL_DATA_DIR;
  t.after(async () => {
    if (envBefore === undefined) delete process.env.ECL_DATA_DIR;
    else process.env.ECL_DATA_DIR = envBefore;
    fs.rmSync(root, { recursive: true, force: true });
    await mock.close();
  });
  const first = await startTestServer(root, dataDir, mock);
  t.after(() => new Promise((resolve) => { first.server.closeAllConnections?.(); first.server.close(resolve); }));
  const mk = (key) => first.api("/api/models", {
    method: "POST",
    body: { key, name: key, provider: "mock", endpoint: mock.url, modelId: "mock-model", apiKey: "mock", contextWindow: 128000, maxOutputTokens: 4096 },
  });
  await mk("model-a");
  await mk("model-b");
  let current = await first.api("/api/models");
  assert.ok(current.defaultModel !== "model-b", "adding model-b without the default flag must not switch the default to model-b");
  await first.api("/api/models/model-b/default", { method: "POST" });
  current = await first.api("/api/config");
  assert.equal(current.defaultModel, "model-b");
  // Saving model-a without the default flag must preserve the last chosen default model-b.
  await first.api("/api/models/model-a", { method: "PUT", body: { key: "model-a", name: "Model A edited", default: false } });
  current = await first.api("/api/models");
  assert.equal(current.defaultModel, "model-b");

  // A brand-new server/service on the same dataDir must reuse the persisted default.
  const second = await startTestServer(root, dataDir, mock);
  t.after(() => new Promise((resolve) => { second.server.closeAllConnections?.(); second.server.close(resolve); }));
  current = await second.api("/api/config");
  assert.equal(current.defaultModel, "model-b");
  const listed = await second.api("/api/models");
  assert.equal(listed.defaultModel, "model-b");
  const saved = JSON.parse(fs.readFileSync(path.join(dataDir, "models.local.json"), "utf8"));
  assert.equal(saved.default, "model-b");
});

test("Web pause/resume and SSE-triggered run remain alive after client disconnect", async (t) => {
  const mock = await startMockLlmServer({ delayMs: 70 });
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-web-pause-"));
  const dataDir = path.join(root, "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const ws = createOneBookWorkspace(root);
  const envBefore = process.env.ECL_DATA_DIR;
  t.after(async () => {
    if (envBefore === undefined) delete process.env.ECL_DATA_DIR;
    else process.env.ECL_DATA_DIR = envBefore;
    fs.rmSync(root, { recursive: true, force: true });
    await mock.close();
  });
  const srv = await startTestServer(root, dataDir, mock);
  t.after(() => new Promise((resolve) => srv.server.close(resolve)));

  await configureMockModels(srv.api, mock.url);
  await srv.api("/api/config", {
    method: "PUT",
    body: { input: ws.inputFiles, outputRoot: ws.outputRoot, logicFirst: { enabled: false }, run: { maxConcurrency: 2 } },
  });
  await srv.api("/api/runs", { method: "POST", body: { runId: "pause-web" } });
  await new Promise((resolve) => setTimeout(resolve, 250));
  const pause = await srv.api(`/api/runs/pause-web/pause?outputRoot=${encodeURIComponent(ws.outputRoot)}`, { method: "POST" });
  assert.equal(pause.ok, true);
  const paused = await waitForRun(srv.api, "pause-web", ws.outputRoot, ["paused"]);
  assert.equal(paused.state.status, "paused");
  assert.ok(paused.state.taskStatus.byStatus.pending > 0);

  // CLI inspect works while a Web-started run is paused.
  const inspect = spawnSync(process.execPath, [CLI, "--mode", "inspect", "--run-id", "pause-web", "--output-root", ws.outputRoot, "--json"], {
    cwd: PIPELINE_ROOT,
    encoding: "utf8",
    env: { ...process.env, ECL_DATA_DIR: dataDir },
  });
  assert.equal(inspect.status, 0, inspect.stderr);

  const resume = await srv.api(`/api/runs/pause-web/resume?outputRoot=${encodeURIComponent(ws.outputRoot)}`, { method: "POST" });
  assert.equal(resume.started, true);
  const resumed = await waitForRun(srv.api, "pause-web", ws.outputRoot, ["completed", "failed", "partial"]);
  assert.equal(resumed.state.status, "completed", JSON.stringify(resumed.state.errors || []));

  // Start another run, open SSE, then disconnect; the run must still complete.
  await srv.api("/api/runs", { method: "POST", body: { runId: "sse-web" } });
  const controller = new AbortController();
  const sseRes = await fetch(
    `${srv.base}/api/runs/sse-web/events?outputRoot=${encodeURIComponent(ws.outputRoot)}`,
    { signal: controller.signal }
  );
  assert.equal(sseRes.status, 200);
  const reader = sseRes.body.getReader();
  let sseText = "";
  const startedAt = Date.now();
  while (Date.now() - startedAt < 1500) {
    const chunk = await Promise.race([
      reader.read(),
      new Promise((resolve) => setTimeout(() => resolve({ value: null, done: false }), 40)),
    ]);
    if (chunk.value) sseText += Buffer.from(chunk.value).toString("utf8");
    if (sseText.includes("task.") || sseText.includes("run.")) break;
  }
  controller.abort();
  assert.match(sseText, /(run\.|task\.|: heartbeat)/);
  const sseRun = await waitForRun(srv.api, "sse-web", ws.outputRoot, ["completed", "failed", "partial"]);
  assert.equal(sseRun.state.status, "completed", JSON.stringify(sseRun.state.errors || []));
});

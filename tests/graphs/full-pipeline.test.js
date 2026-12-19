"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { RunManager } = require("../../src/services/run-manager");
const { Logger } = require("../../src/services/logger");
const { buildFullPipeline } = require("../../src/graphs/full-pipeline");
const { buildStageGraph, buildNodeGraph } = require("../../src/graphs/stage-graphs");

function contextFor(t, runId) {
  const runsDir = fs.mkdtempSync(path.join(os.tmpdir(), "okp-graph-"));
  t.after(() => fs.rmSync(runsDir, { recursive: true, force: true }));
  const runManager = new RunManager({ runId, runsDir, mode: "full" });
  const logger = new Logger({ runId, logFile: runManager.logFile, silent: true });
  return {
    runManager,
    logger,
    force: false,
    projectPaths: {},
    stageOptions: {},
  };
}

test("full pipeline compiles into a six-node LangGraph", async (t) => {
  const context = contextFor(t, "graph-full");
  const built = buildFullPipeline(context);
  const graph = await built.graph.getGraph();
  assert.deepEqual(Object.keys(graph.nodes), [
    "__start__",
    "md-clean",
    "md-chunks",
    "knowledge-group",
    "qa-generation",
    "answer-generation",
    "qa-thinking",
    "__end__",
  ]);
  assert.equal(built.stageIds.length, 6);
  assert.ok(graph.edges.some((edge) => edge.source === "__start__" && edge.target === "md-clean"));
  assert.ok(graph.edges.some((edge) => edge.source === "qa-thinking" && edge.target === "__end__"));
});

test("stage and node graphs contain only the requested nodes", async (t) => {
  const context = contextFor(t, "graph-subset");
  const stage = buildStageGraph(context, { from: "knowledge-group", to: "qa-generation" });
  const stageGraph = await stage.graph.getGraph();
  assert.deepEqual(Object.keys(stageGraph.nodes), [
    "__start__",
    "knowledge-group",
    "qa-generation",
    "__end__",
  ]);

  const node = buildNodeGraph(context, { node: "answer-generation" });
  const nodeGraph = await node.graph.getGraph();
  assert.deepEqual(Object.keys(nodeGraph.nodes), ["__start__", "answer-generation", "__end__"]);
});

test("CLI --list and --graph expose the full node structure", () => {
  const main = path.resolve(__dirname, "..", "..", "src", "main.js");
  const list = spawnSync(process.execPath, [main, "--list", "--json"], {
    encoding: "utf8",
    cwd: path.resolve(__dirname, "..", ".."),
  });
  assert.equal(list.status, 0, list.stderr);
  const description = JSON.parse(list.stdout);
  assert.equal(description.stages.length, 6);
  assert.equal(description.stages[0].node, "md-clean");
  assert.equal(description.stages[5].node, "qa-thinking");

  const graph = spawnSync(process.execPath, [main, "--graph"], {
    encoding: "utf8",
    cwd: path.resolve(__dirname, "..", ".."),
  });
  assert.equal(graph.status, 0, graph.stderr);
  assert.match(graph.stdout, /flowchart TD/);
  assert.match(graph.stdout, /md_clean\["1\. md-clean/);
  assert.match(graph.stdout, /qa_thinking\["6\. qa-thinking/);
});

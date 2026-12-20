"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { projectRuntimeDependencyGraph } = require("../../src/workflow/services/dependency-graph");

function task(id, type, step, deps, overrides = {}) {
  return {
    id,
    type,
    step,
    bookId: "B",
    spaceId: "B",
    payload: {},
    deps,
    depPolicy: "all_success",
    status: "pending",
    attempts: 0,
    maxAttempts: 3,
    ...overrides,
  };
}

function scenarioTasks() {
  return [
    task("clean:B", "cleanBook", 1, [], { status: "succeeded", payload: { bookId: "B" } }),
    task("chunk:B", "chunkBook", 2, ["clean:B"], { status: "succeeded" }),
    task("title:B", "titleBook", 3, ["chunk:B"], { status: "succeeded" }),
    task("knowledge:B::c1", "knowledgeChunk", 4, ["title:B"], {
      status: "succeeded",
      payload: { chunkId: "B::c1" },
    }),
    task("question:B::c1", "questionChunk", 4, ["knowledge:B::c1"], {
      status: "running",
      payload: { chunkId: "B::c1" },
    }),
    task("answer:q1", "answerQuestion", 7, ["question:B::c1"], {
      payload: { questionId: "q1", questionType: "single" },
    }),
    task("classify:q1", "classifyQuestion", 6, ["question:B::c1"], {
      payload: { questionId: "q1", questionType: "single" },
    }),
    task("thinking:q1", "thinkingQuestion", 8, ["answer:q1"], {
      payload: { questionId: "q1", questionType: "single" },
    }),
    task("finalStats:q1", "finalStatsQuestion", 10, ["thinking:q1", "classify:q1"], {
      payload: { questionId: "q1" },
    }),
    task("question:B::failed", "questionChunk", 4, ["knowledge:B::c1"], {
      status: "failed",
      payload: { chunkId: "B::failed" },
    }),
    task("answer:failed", "answerQuestion", 7, ["question:B::failed"], {
      payload: { questionId: "q-failed" },
    }),
  ];
}

test("runtime dependency graph projects instance edges, waiting diagnostics and context filters", () => {
  const tasks = scenarioTasks();
  const graph = projectRuntimeDependencyGraph(tasks);
  const byId = new Map(graph.nodes.map((node) => [node.id, node]));

  assert.equal(graph.summary.totalTasks, tasks.length);
  assert.equal(graph.summary.selectedTasks, tasks.length);
  assert.equal(graph.summary.contextTasks, 0);
  assert.ok(graph.edges.length >= tasks.length - 1);
  assert.deepEqual(
    graph.edges.find((edge) => edge.from === "question:B::c1" && edge.to === "answer:q1"),
    {
      id: "dep:question:B::c1->answer:q1",
      from: "question:B::c1",
      to: "answer:q1",
      fromType: "questionChunk",
      toType: "answerQuestion",
      kind: "dependency",
      depPolicy: "all_success",
      label: "Basic + Single + counterexample question generation → Answer generation",
      condition: null,
      unresolved: false,
      fromContext: false,
      toContext: false,
    }
  );

  const answer = byId.get("answer:q1");
  assert.equal(answer.depth, 5);
  assert.deepEqual(answer.waitingOn, ["question:B::c1"]);
  assert.deepEqual(answer.blockedBy, []);
  assert.deepEqual(answer.deps, ["question:B::c1"]);
  assert.equal(answer.scope, "q1");

  const blocked = byId.get("answer:failed");
  assert.deepEqual(blocked.waitingOn, []);
  assert.deepEqual(blocked.blockedBy, ["question:B::failed"]);

  const final = byId.get("finalStats:q1");
  assert.equal(final.depth, 7);
  assert.deepEqual(new Set(final.waitingOn), new Set(["thinking:q1", "classify:q1"]));
  assert.ok(graph.summary.longestPath.includes("finalStats:q1"));
  assert.equal(byId.get("finalStats:q1").critical, true);
  assert.deepEqual(graph.facets.spaces, ["B"]);
  assert.deepEqual(graph.facets.steps, [1, 2, 3, 4, 6, 7, 8, 10]);

  const filtered = projectRuntimeDependencyGraph(tasks, { step: "8" });
  assert.equal(filtered.summary.selectedTasks, 1);
  assert.equal(filtered.summary.includedTasks, 2);
  assert.equal(filtered.summary.contextTasks, 1);
  assert.equal(filtered.edges.length, 1);
  const selected = filtered.nodes.find((node) => node.id === "thinking:q1");
  const context = filtered.nodes.find((node) => node.id === "answer:q1");
  assert.equal(selected.selected, true);
  assert.equal(selected.context, false);
  assert.equal(context.selected, false);
  assert.equal(context.context, true);
  assert.equal(filtered.edges[0].fromContext, true);

  const noContext = projectRuntimeDependencyGraph(tasks, { step: "8", includeContext: false });
  assert.equal(noContext.nodes.length, 1);
  assert.equal(noContext.edges.length, 0);
  assert.deepEqual(noContext.nodes[0].externalDeps, ["answer:q1"]);

  const withMissing = projectRuntimeDependencyGraph([
    ...tasks,
    task("answer:missing", "answerQuestion", 7, ["question:missing"], {
      payload: { questionId: "q-missing" },
    }),
  ]);
  const missing = withMissing.nodes.find((node) => node.id === "question:missing");
  assert.ok(missing);
  assert.equal(missing.type, "missing");
  assert.equal(missing.missing, true);
  assert.equal(withMissing.summary.missingTasks, 1);
  assert.ok(
    withMissing.edges.some(
      (edge) => edge.from === "question:missing" && edge.to === "answer:missing" && edge.unresolved
    )
  );
});

"use strict";

const { buildSchedulerGraphFromRuntime } = require("../workflow/engine/graph");
const { StudioRuntimeManager } = require("./studio-runtime");
const { studioGraphOptions } = require("./studio-config");

const runtimeManager = new StudioRuntimeManager();

// LangGraph Studio loads this compiled graph directly. `checkpointer: false`
// intentionally lets the Studio/Agent Server install its own thread
// checkpointer; business persistence remains in tasks.json, run-state.json,
// artifacts, manifest and the business event log.
const baseScheduler = buildSchedulerGraphFromRuntime(
  runtimeManager.getRuntime.bind(runtimeManager),
  studioGraphOptions
);

/**
 * The local Agent Server aborts the underlying graph stream when a Studio run
 * is cancelled or its client disconnects. Node-level AbortSignals are not
 * reliable across every LangGraph streaming path, so attach cleanup to the
 * actual graph stream lifecycle. This releases the business run lock and
 * leaves the interrupted run resumable from its durable task store.
 */
function instrumentSchedulerGraph(graph, manager) {
  const wrapIterable = (iterable, options) => {
    const threadId = options?.configurable?.thread_id || "";
    return (async function* streamWrapper() {
      try {
        for await (const event of iterable) yield event;
      } finally {
        if (threadId) manager.cleanupThread(threadId);
      }
    })();
  };
  const wrapResult = (result, options) => {
    if (result && typeof result.then === "function") {
      return result.then((stream) => wrapIterable(stream, options));
    }
    return wrapIterable(result, options);
  };

  const originalStreamEvents = graph.streamEvents.bind(graph);
  graph.streamEvents = function streamEvents(input, options, streamOptions) {
    const result = originalStreamEvents(input, options, streamOptions);
    return wrapResult(result, options);
  };

  const originalStream = graph.stream.bind(graph);
  graph.stream = function stream(input, options) {
    const result = originalStream(input, options);
    return wrapResult(result, options);
  };

  const originalInvoke = graph.invoke.bind(graph);
  graph.invoke = async function invoke(input, options) {
    const threadId = options?.configurable?.thread_id || "";
    try {
      return await originalInvoke(input, options);
    } finally {
      if (threadId) manager.cleanupThread(threadId);
    }
  };
  return graph;
}

// A task-scheduler run can legitimately execute hundreds of coordinator /
// worker supersteps. Studio otherwise uses LangGraph's default recursion
// limit (25), which is far below a real corpus run. Set the graph default while
// still allowing a caller-supplied config.recursion_limit to override it.
const scheduler = instrumentSchedulerGraph(
  baseScheduler.withConfig({ recursionLimit: 100000 }),
  runtimeManager
);

module.exports = {
  scheduler,
  runtimeManager,
  studioGraphOptions,
};

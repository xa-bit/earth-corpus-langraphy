"use strict";

const { StateGraph, START, END, MemorySaver, Send } = require("@langchain/langgraph");
const { HANDLERS } = require("./handlers");
const { WorkflowState } = require("./state");

const { TASK_TYPES } = require("./task-types");

// Plan 2: every task type is a top-level LangGraph node. Task instances
// (per book/chunk/question) are still dispatched dynamically through Send.
const TASK_NODE_NAMES = Object.keys(TASK_TYPES);
// Kept as metadata for callers that still group tasks by execution worker.
const WORKER_NAMES = [...new Set(Object.values(TASK_TYPES).map((info) => info.worker))];

/**
 * Build the real scheduler graph for a single prepared CLI/Web run. The graph
 * nodes, conditional routing and Send dispatch are the same implementation used
 * by Studio; only the runtime provider differs.
 */
function buildSchedulerGraph(ctx, scope, options = {}) {
  const runtime = createFixedRuntime(ctx, scope, options);
  return buildSchedulerGraphFromRuntime(async () => runtime, {
    ...options,
    stateSchema: options.stateSchema || WorkflowState,
  });
}

function createFixedRuntime(ctx, scope, options = {}) {
  return {
    runtimeKey: options.runtimeKey || `run:${ctx.runId}`,
    ctx,
    scope,
    finalize: options.finalize || (async () => ctx.finalizeWorkflow()),
    fail: options.fail || null,
    release: options.release || (() => {}),
  };
}

/**
 * Build the scheduler graph around an arbitrary runtime provider.
 *
 * `getRuntime(state, config, context)` must return `{ctx, scope, runtimeKey}`.
 * CLI/Web uses a pre-prepared runtime. Studio uses a lazy runtime manager that
 * resolves the run from its input on the first node invocation and can
 * rehydrate an interrupted run from the durable run directory.
 */
function buildSchedulerGraphFromRuntime(getRuntime, options = {}) {
  const stateSchema = options.stateSchema || WorkflowState;
  const inputSchema = options.inputSchema;

  async function coordinatorNode(state, config) {
    const runtime = await getRuntime(state, config, { node: "coordinator" });
    const { ctx, scope } = runtime;
    try {
      const control = ctx.readControlSignal ? ctx.readControlSignal() : null;
      if (control === "pause" || control === "stop") {
        ctx.controlSignal = control;
        const phase = control === "pause" ? "paused" : "stopped";
        const snapshot = ctx.buildStateSnapshot(phase);
        ctx.persistRunState(snapshot, { status: phase, control });
        return {
          ...snapshot,
          runtimeKey: runtime.runtimeKey,
          pendingSends: [],
          finalizeNext: true,
        };
      }

      ctx.tasks.resolveBlocked();
      const ready = ctx.tasks.nextReady(ctx.maxConcurrency, scope.isActiveTask, {
        limits: ctx.schedulerLimits || {},
      });
      for (const task of ready) ctx.tasks.markRunning(task.id);
      for (const task of ready) {
        ctx.events?.emit({
          type: "task.started",
          runId: ctx.runId,
          taskId: task.id,
          taskType: task.type,
          step: task.step,
          bookId: task.bookId,
          spaceId: task.spaceId,
          attempts: task.attempts,
        });
      }

      const pendingSends = ready.map((task) => ({
        node: task.type,
        taskId: task.id,
      }));

      if (!pendingSends.length) {
        const openActive = ctx.tasks.find(
          (task) => scope.isActiveTask(task) && (task.status === "pending" || task.status === "running")
        );
        for (const task of openActive) {
          if (task.status === "running") {
            ctx.tasks.markFailed(task.id, new Error("active task was still running when coordinator re-entered"), {
              retryable: false,
            });
          } else {
            ctx.tasks.markBlocked(
              task.id,
              "no runnable active task: dependency cannot be satisfied within the active scope"
            );
          }
        }
      }
      ctx.tasks.save();
      const finalizeNext = pendingSends.length === 0;
      const snapshot = ctx.buildStateSnapshot("running");
      ctx.persistRunState(snapshot, { status: "running" });
      return {
        ...snapshot,
        runtimeKey: runtime.runtimeKey,
        pendingSends,
        finalizeNext,
      };
    } catch (error) {
      if (runtime.fail) await runtime.fail(error);
      throw error;
    }
  }

  function routeFromCoordinator(state) {
    if (state.finalizeNext) return "finalize";
    const sends = (state.pendingSends || []).map((item) => {
      const node = item.node || item.worker;
      if (!TASK_NODE_NAMES.includes(node)) {
        throw new Error(
          `Unsupported pendingSends target "${node || "(missing)"}". Restart this run after upgrading the scheduler graph.`
        );
      }
      return new Send(node, {
          taskId: item.taskId,
          runtimeKey: state.runtimeKey,
          runId: state.runId,
          outputRoot: state.outputRoot,
        });
    });
    return sends.length ? sends : "finalize";
  }

  async function taskNode(payload, config) {
    const runtime = await getRuntime(
      {
        runId: payload && payload.runId,
        outputRoot: payload && payload.outputRoot,
        runtimeKey: payload && payload.runtimeKey,
      },
      config,
      { node: "worker", payload }
    );
    const { ctx } = runtime;
    const taskId = payload && payload.taskId;
    try {
      const task = ctx.tasks.get(taskId);
      if (!task) {
        ctx.logger.error(`dispatched task not found: ${taskId}`);
        return { lastTask: { taskId, status: "missing" } };
      }
      if (task.status === "succeeded" || task.status === "skipped" || task.status === "failed" || task.status === "blocked") {
        ctx.logger.debug(`skip already-terminal task ${taskId} (${task.status})`);
        return {
          lastTask: {
            taskId,
            type: task.type,
            status: task.status,
            attempts: task.attempts,
            skipped: true,
          },
        };
      }
      if (task.status === "pending") {
        ctx.tasks.markRunning(taskId);
      }
      const handler = HANDLERS[task.type];
      if (!handler) {
        const error = new Error(`no handler registered for task type ${task.type}`);
        ctx.tasks.markFailed(taskId, error, { retryable: false });
        ctx.logger.error(error.message);
        return {
          lastTask: {
            taskId,
            type: task.type,
            status: "failed",
            attempts: task.attempts,
            error: error.message,
          },
        };
      }
      const stage = ctx.logger.withStage(`task:${task.type}`);
      try {
        const result = await ctx.llm.withCacheSalt(`${task.id}:${task.attempts}`, () => handler(task, ctx));
        ctx.tasks.markSucceeded(taskId, result || null);
        ctx.events?.emit({
          type: "task.succeeded",
          runId: ctx.runId,
          taskId: task.id,
          taskType: task.type,
          step: task.step,
          bookId: task.bookId,
          spaceId: task.spaceId,
          attempts: task.attempts,
        });
        ctx.events?.emit({
          type: "artifact.updated",
          runId: ctx.runId,
          taskId: task.id,
          taskType: task.type,
          step: task.step,
          bookId: task.bookId,
          spaceId: task.spaceId,
        });
        stage.debug(`succeeded ${taskId}`);
        ctx.tasks.save();
        return {
          lastTask: {
            taskId,
            type: task.type,
            status: "succeeded",
            attempts: task.attempts,
          },
        };
      } catch (error) {
        const retryable = error.retryable !== false;
        const after = ctx.tasks.markFailed(taskId, error, {
          retryable,
          stage: task.type,
        });
        stage.error(
          `failed ${taskId} (status=${after.status}, attempts=${after.attempts}/${after.maxAttempts}): ${error.message}`
        );
        ctx.events?.emit({
          type: after.status === "pending" ? "task.retrying" : "task.failed",
          runId: ctx.runId,
          taskId: task.id,
          taskType: task.type,
          step: task.step,
          bookId: task.bookId,
          spaceId: task.spaceId,
          attempts: after.attempts,
          maxAttempts: after.maxAttempts,
          error: error.message,
        });
        ctx.tasks.save();
        return {
          lastTask: {
            taskId,
            type: task.type,
            status: after.status,
            attempts: after.attempts,
            maxAttempts: after.maxAttempts,
            retryable,
            error: error.message,
          },
        };
      }
    } catch (error) {
      if (runtime.fail) await runtime.fail(error);
      throw error;
    }
  }

  async function finalizeNode(state, config) {
    const runtime = await getRuntime(state, config, { node: "finalize" });
    try {
      return await runtime.finalize(state);
    } catch (error) {
      if (runtime.fail) await runtime.fail(error);
      throw error;
    }
  }

  const builder = inputSchema
    ? new StateGraph({ state: stateSchema, input: inputSchema })
    : new StateGraph(stateSchema);
  builder.addNode("coordinator", coordinatorNode);
  for (const name of TASK_NODE_NAMES) builder.addNode(name, taskNode);
  builder.addNode("finalize", finalizeNode);
  builder.addEdge(START, "coordinator");
  builder.addConditionalEdges("coordinator", routeFromCoordinator, [...TASK_NODE_NAMES, "finalize"]);
  for (const name of TASK_NODE_NAMES) builder.addEdge(name, "coordinator");
  builder.addEdge("finalize", END);

  const compileOptions = {};
  if (options.checkpointer !== false) {
    compileOptions.checkpointer = options.checkpointer || new MemorySaver();
  }
  if (options.name) compileOptions.name = options.name;
  if (options.description) compileOptions.description = options.description;
  return builder.compile(compileOptions);
}

module.exports = {
  buildSchedulerGraph,
  buildSchedulerGraphFromRuntime,
  WorkflowState,
  TASK_NODE_NAMES,
  WORKER_NAMES,
};

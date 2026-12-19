"use strict";

const { StateGraph, Annotation, START, END, MemorySaver, Send } = require("@langchain/langgraph");
const { HANDLERS } = require("./handlers");

function mergeObject(left, right) {
  return { ...(left || {}), ...(right || {}) };
}

const WorkflowState = Annotation.Root({
  runId: Annotation,
  runConfig: Annotation,
  selectedBooks: Annotation,
  inputFiles: Annotation,
  bookStatus: Annotation({ reducer: mergeObject, default: () => ({}) }),
  chunkIndex: Annotation,
  pairIndex: Annotation,
  knowledgeIndex: Annotation,
  questionIndex: Annotation,
  artifactPaths: Annotation,
  taskStatus: Annotation,
  stageStatus: Annotation,
  retryState: Annotation,
  modelAssignments: Annotation({ reducer: mergeObject, default: () => ({}) }),
  statistics: Annotation,
  errors: Annotation({ reducer: (a, b) => b || a || [], default: () => [] }),
  phase: Annotation,
  invocation: Annotation,
});

function buildSchedulerGraph(ctx, scope) {
  const workerNames = ["prepWorker", "knowledgeWorker", "questionWorker", "crossWorker", "qaWorker"];
  let pendingSends = [];
  let finalizeNext = false;

  async function coordinatorNode(state) {
    ctx.tasks.resolveBlocked();
    const ready = ctx.tasks.nextReady(ctx.maxConcurrency, scope.isActiveTask);
    for (const task of ready) ctx.tasks.markRunning(task.id);
    pendingSends = ready.map((task) => ({
      worker: task.worker || "qaWorker",
      payload: { taskId: task.id },
    }));
    if (!pendingSends.length) {
      const openActive = ctx.tasks.find(
        (task) => scope.isActiveTask(task) && (task.status === "pending" || task.status === "running")
      );
      for (const task of openActive) {
        if (task.status === "running") {
          ctx.tasks.markFailed(task.id, new Error("active task was still running when coordinator re-entered"), { retryable: false });
        } else {
          ctx.tasks.markBlocked(task.id, "no runnable active task: dependency cannot be satisfied within the active scope");
        }
      }
    }
    ctx.tasks.save();
    finalizeNext = pendingSends.length === 0;
    const snapshot = ctx.buildStateSnapshot("running");
    ctx.persistRunState(snapshot, { status: "running" });
    return snapshot;
  }

  function routeFromCoordinator() {
    if (finalizeNext) return "finalize";
    return pendingSends.map((item) => new Send(item.worker, item.payload));
  }

  async function workerNode(payload) {
    const taskId = payload && payload.taskId;
    const task = ctx.tasks.get(taskId);
    if (!task) {
      ctx.logger.error(`dispatched task not found: ${taskId}`);
      return {};
    }
    const handler = HANDLERS[task.type];
    if (!handler) {
      const error = new Error(`no handler registered for task type ${task.type}`);
      ctx.tasks.markFailed(taskId, error, { retryable: false });
      ctx.logger.error(error.message);
      return {};
    }
    const stage = ctx.logger.withStage(`task:${task.type}`);
    try {
      const result = await ctx.llm.withCacheSalt(`${task.id}:${task.attempts}`, () => handler(task, ctx));
      ctx.tasks.markSucceeded(taskId, result || null);
      stage.debug(`succeeded ${taskId}`);
    } catch (error) {
      const retryable = error.retryable !== false;
      const after = ctx.tasks.markFailed(taskId, error, {
        retryable,
        stage: task.type,
      });
      stage.error(
        `failed ${taskId} (status=${after.status}, attempts=${after.attempts}/${after.maxAttempts}): ${error.message}`
      );
    }
    ctx.tasks.save();
    return {};
  }

  async function finalizeNode() {
    const result = await ctx.finalizeWorkflow();
    return result;
  }

  const builder = new StateGraph(WorkflowState);
  builder.addNode("coordinator", coordinatorNode);
  for (const name of workerNames) builder.addNode(name, workerNode);
  builder.addNode("finalize", finalizeNode);
  builder.addEdge(START, "coordinator");
  builder.addConditionalEdges("coordinator", routeFromCoordinator, [...workerNames, "finalize"]);
  for (const name of workerNames) builder.addEdge(name, "coordinator");
  builder.addEdge("finalize", END);
  return builder.compile({ checkpointer: new MemorySaver() });
}

module.exports = { buildSchedulerGraph, WorkflowState };

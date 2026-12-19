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
    const control = ctx.readControlSignal ? ctx.readControlSignal() : null;
    if (control === "pause" || control === "stop") {
      ctx.controlSignal = control;
      pendingSends = [];
      finalizeNext = true;
      const phase = control === "pause" ? "paused" : "stopped";
      const snapshot = ctx.buildStateSnapshot(phase);
      ctx.persistRunState(snapshot, { status: phase, control });
      return snapshot;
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

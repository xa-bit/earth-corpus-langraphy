"use strict";

const fs = require("fs");
const path = require("path");
const { resolveWorkflowConfig, readJsonIfExists, deepMerge } = require("../config");
const { createWorkflowContext } = require("./context");
const { buildSchedulerGraph } = require("./graph");
const { TASK_TYPES, TASK_IDS } = require("./task-types");
const { applyArtifactOverrides } = require("./overrides");
const { stepFile } = require("../paths");
const artifacts = require("../stages/artifacts");
const { writeJson, ensureDir, hashText, shortHash, safeFilename } = require("../services/store");
const { stepDir } = require("../paths");
const { runDir: workspaceRunDir } = require("../workspace");

function acquireRunLock(runDir, options = {}) {
  ensureDir(runDir);
  const lockFile = path.join(runDir, "run.lock");
  if (fs.existsSync(lockFile)) {
    let info = null;
    try {
      info = JSON.parse(fs.readFileSync(lockFile, "utf8"));
    } catch {
      info = null;
    }
    if (info && info.pid) {
      let alive = false;
      try {
        process.kill(Number(info.pid), 0);
        alive = true;
      } catch {
        alive = false;
      }
      if (alive) {
        const sameProcess = Number(info.pid) === process.pid;
        if (!(options.allowSameProcess === true && sameProcess)) {
          throw new Error(`Run ${path.basename(runDir)} is locked by process ${info.pid} (${lockFile}).`);
        }
      }
    }
    fs.rmSync(lockFile, { force: true });
  }
  fs.writeFileSync(lockFile, JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }, null, 2) + "\n", "utf8");
  return () => {
    try {
      if (fs.existsSync(lockFile)) fs.rmSync(lockFile, { force: true });
    } catch {
      /* best effort */
    }
  };
}

function redactSecrets(value) {
  if (Array.isArray(value)) return value.map(redactSecrets);
  if (!value || typeof value !== "object") return value;
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (/apikey|password|secret|token/i.test(k) && typeof v === "string" && v) out[k] = "***";
    else out[k] = redactSecrets(v);
  }
  return out;
}

function buildManifest(ctx, options) {
  return {
    schemaVersion: 2,
    tool: "earth-corpus-langraphy",
    workflow: "scheduler-v2",
    runId: ctx.runId,
    createdAt: new Date().toISOString(),
    mode: ctx.mode,
    outputRoot: ctx.outputRoot,
    runDir: ctx.runDir,
    books: ctx.books.map((b) => ({
      bookId: b.id,
      inputPath: b.inputPath,
      bookDir: b.bookDir,
      outputDir: b.outputDir,
    })),
    crossBook: { outputDir: ctx.crossSpace.outputDir },
    inputFiles: ctx.inputFiles,
    config: redactSecrets(ctx.config),
    models: ctx.resolver.describeModels(),
    modelAssignments: ctx.resolver.resolvedAssignments(),
    taxonomy: {
      path: ctx.resolved.taxonomy.path,
      contentTypesPath: ctx.resolved.taxonomy.contentTypesPath,
      version: ctx.taxonomy?.version || null,
    },
    promptVersions: ctx.prompts.promptSnapshot(),
    chunk: {
      ...ctx.config.chunk,
      note: "md-chunks-factual is driven by its chapter-aware min/max split lengths; targetChunkSize is recorded as a guide.",
    },
    knowledge: ctx.config.knowledge,
    pairing: ctx.config.pairing,
    run: ctx.config.run,
    text: {
      ...ctx.config.text,
      apiKey: undefined,
    },
  };
}

function createInitialTasks(ctx) {
  const tasks = [];
  for (const book of ctx.books) {
    const cleanId = TASK_IDS.cleanBook(book.id);
    const chunkId = TASK_IDS.chunkBook(book.id);
    const titleId = TASK_IDS.titleBook(book.id);
    tasks.push(
      { id: cleanId, type: "cleanBook", bookId: book.id, spaceId: book.id, payload: { bookId: book.id }, deps: [] },
      { id: chunkId, type: "chunkBook", bookId: book.id, spaceId: book.id, payload: { bookId: book.id }, deps: [cleanId] },
      { id: titleId, type: "titleBook", bookId: book.id, spaceId: book.id, payload: { bookId: book.id }, deps: [chunkId] }
    );
  }
  const titleIds = ctx.books.map((b) => TASK_IDS.titleBook(b.id));
  tasks.push({
    id: TASK_IDS.pairInit(),
    type: "pairInit",
    bookId: null,
    spaceId: "cross-book",
    payload: {},
    deps: titleIds,
    depPolicy: "all_terminal",
  });
  ctx.tasks.addMany(tasks);
  return tasks;
}

function buildSpacesState(ctx) {
  const chunkIndex = {};
  const pairIndex = {};
  const knowledgeIndex = {};
  const questionIndex = {};
  for (const space of ctx.spaces) {
    chunkIndex[space.id] = stepFile(space, "titles", ctx.runId, "chunks.jsonl");
    pairIndex[space.id] = stepFile(space, "crossChunks", ctx.runId, "pairs.jsonl");
    knowledgeIndex[space.id] = stepFile(space, "knowledgeQuestions", ctx.runId, "knowledge.jsonl");
    questionIndex[space.id] = {
      questions: stepFile(space, "knowledgeQuestions", ctx.runId, "questions.jsonl"),
      crossQuestions: stepFile(space, "crossChunks", ctx.runId, "cross-questions.jsonl"),
    };
  }
  const artifactPaths = {
    runDir: ctx.runDir,
    manifestFile: ctx.paths.manifestFile,
    tasksFile: ctx.paths.tasksFile,
    runStateFile: ctx.paths.runStateFile,
    overallStatistics: ctx.paths.overallStatistics,
    overallStatisticsJson: ctx.paths.overallStatisticsJson,
    spaces: Object.fromEntries(
      ctx.spaces.map((s) => [
        s.id,
        {
          outputDir: s.outputDir,
          overview: s.overviewPath,
          overviewCross: s.overviewCrossPath,
          statisticsDir: path.join(s.outputDir, "statistics"),
        },
      ])
    ),
  };
  return { chunkIndex, pairIndex, knowledgeIndex, questionIndex, artifactPaths };
}

function buildStateSnapshot(ctx, phase) {
  const summary = ctx.tasks.summary();
  const allTasks = ctx.tasks.all();
  const bookStatus = {};
  for (const book of ctx.books) {
    bookStatus[book.id] = { status: "pending", byStatus: {}, total: 0 };
  }
  bookStatus["cross-book"] = { status: "pending", byStatus: {}, total: 0 };
  for (const task of allTasks) {
    const key = task.bookId && bookStatus[task.bookId] ? task.bookId : "cross-book";
    const rec = bookStatus[key];
    rec.total++;
    rec.byStatus[task.status] = (rec.byStatus[task.status] || 0) + 1;
  }
  for (const rec of Object.values(bookStatus)) {
    if (rec.total === 0) rec.status = "pending";
    else if (Object.keys(rec.byStatus).every((s) => s === "succeeded")) rec.status = "completed";
    else if (rec.byStatus.failed || rec.byStatus.blocked) rec.status = "partial";
    else rec.status = "in-progress";
  }
  const stageStatus = {};
  for (let step = 1; step <= 10; step++) {
    stageStatus[String(step)] = { total: 0, byStatus: {} };
  }
  for (const task of allTasks) {
    const rec = stageStatus[String(task.step)] || (stageStatus[String(task.step)] = { total: 0, byStatus: {} });
    rec.total++;
    rec.byStatus[task.status] = (rec.byStatus[task.status] || 0) + 1;
  }
  const failedOrBlocked = allTasks.filter((t) => t.status === "failed" || t.status === "blocked");
  const retrying = allTasks.filter((t) => t.status === "pending" && t.error);
  const errors = [...failedOrBlocked, ...retrying]
    .slice(0, 100)
    .map((t) => ({
      taskId: t.id,
      type: t.type,
      step: t.step,
      bookId: t.bookId,
      status: t.status,
      attempts: t.attempts,
      message: t.error && t.error.message ? t.error.message : null,
    }));
  const indices = buildSpacesState(ctx);
  return {
    runId: ctx.runId,
    runConfig: redactSecrets(ctx.config),
    selectedBooks: ctx.selectedBooks,
    inputFiles: ctx.inputFiles,
    bookStatus,
    chunkIndex: indices.chunkIndex,
    pairIndex: indices.pairIndex,
    knowledgeIndex: indices.knowledgeIndex,
    questionIndex: indices.questionIndex,
    artifactPaths: indices.artifactPaths,
    taskStatus: summary,
    stageStatus,
    retryState: {
      retries: summary.retries,
      retryingTasks: retrying.length,
      failedTasks: failedOrBlocked.length,
    },
    modelAssignments: ctx.resolver.resolvedAssignments(),
    statistics: {
      overallFile: ctx.paths.overallStatistics,
      overallJson: ctx.paths.overallStatisticsJson,
      books: Object.fromEntries(ctx.books.map((b) => [b.id, path.join(b.outputDir, "statistics", "statistics.json")])),
    },
    errors,
    phase,
  };
}

function persistRunState(ctx, snapshot, extra = {}) {
  const state = {
    schemaVersion: 2,
    runId: ctx.runId,
    mode: ctx.mode,
    ...snapshot,
    ...extra,
    updatedAt: new Date().toISOString(),
  };
  writeJson(ctx.paths.runStateFile, state);
  return state;
}

function runStatusOf(ctx) {
  const tasks = ctx.tasks.all();
  if (!tasks.length) return "failed";
  if (tasks.every((t) => t.status === "succeeded")) return "completed";
  if (tasks.some((t) => t.status === "failed" || t.status === "blocked")) return "partial";
  return "partial";
}

function invocationStatusOf(ctx, scope) {
  const active = ctx.tasks.all().filter(scope.isActiveTask);
  const failed = active.filter((t) => t.status === "failed" || t.status === "blocked");
  const open = active.filter((t) => t.status === "pending" || t.status === "running");
  return {
    status: failed.length || open.length ? "failed" : "completed",
    activeTasks: active.length,
    failedTasks: failed.length,
    openTasks: open.length,
  };
}

function normalizeMode(mode) {
  if (mode === "node") return "task";
  return mode || "full";
}

function taskMatchesChunkScope(task, options) {
  const bookId = options.bookId ? String(options.bookId) : null;
  let chunkId = options.chunkId ? String(options.chunkId) : null;
  if (chunkId && !chunkId.includes("::") && bookId) chunkId = `${bookId}::c${chunkId}`;
  if (bookId) {
    const taskBookIds = [task.bookId, task.spaceId, ...(Array.isArray(task.bookIds) ? task.bookIds : [])]
      .filter(Boolean)
      .map(String);
    if (!taskBookIds.includes(bookId) && task.spaceId !== "cross-book") return false;
  }
  if (chunkId) {
    const payload = task.payload || {};
    const chunkIds = [payload.chunkId, payload.chunkAId, payload.chunkBId].filter(Boolean).map(String);
    if (!chunkIds.includes(chunkId)) return false;
  }
  return true;
}

function prepareScope(ctx, options, taskStoreWasEmpty, rehydrate = false) {
  const mode = ctx.mode;
  if (mode === "full") {
    if (taskStoreWasEmpty) createInitialTasks(ctx);
    else ctx.tasks.resetRetryable();
    return {
      mode,
      isActiveTask: () => true,
      describe: "all tasks",
    };
  }
  if (mode === "resume") {
    if (taskStoreWasEmpty) throw new Error("resume mode requires an existing run with tasks.");
    ctx.tasks.resetRetryable();
    return { mode, isActiveTask: () => true, describe: "pending/failed/blocked tasks" };
  }
  if (mode === "stage") {
    if (taskStoreWasEmpty) createInitialTasks(ctx);
    const fromStep = Number(options.fromStep);
    const toStep = Number(options.toStep || 10);
    if (!Number.isFinite(fromStep) || fromStep < 1 || fromStep > 10) {
      throw new Error("stage mode requires --from-step <1..10> (or --stage <1..10>).");
    }
    if (!Number.isFinite(toStep) || toStep < fromStep || toStep > 10) {
      throw new Error("--to-step must be between --from-step and 10.");
    }
    const selected = ctx.tasks.find((t) => t.step >= fromStep && t.step <= toStep);
    const ids = selected.map((t) => t.id);
    if (!rehydrate) ctx.tasks.resetTasks(ids, { includeDescendants: true });
    const scope = {
      mode,
      fromStep,
      toStep,
      isActiveTask: (task) => task.step >= fromStep && task.step <= toStep,
      describe: `steps ${fromStep}-${toStep}`,
    };
    preflightScope(ctx, scope);
    return scope;
  }
  if (mode === "task") {
    if (taskStoreWasEmpty) throw new Error("task mode requires an existing run with tasks.");
    const type = options.node;
    const taskTypes =
      options.taskTypes !== undefined
        ? Array.isArray(options.taskTypes)
          ? options.taskTypes
          : [options.taskTypes]
        : type
          ? [type]
          : [];
    const taskIds = Array.isArray(options.taskIds) ? options.taskIds : [];
    let selected = [];
    if (taskTypes.length) {
      for (const taskType of taskTypes) {
        if (!TASK_TYPES[taskType]) {
          throw new Error(`Unknown task type: ${taskType}. Known: ${Object.keys(TASK_TYPES).join(", ")}`);
        }
      }
      const wantedTypes = new Set(taskTypes);
      selected = ctx.tasks.find((t) => wantedTypes.has(t.type));
    }
    if (taskIds.length) {
      const wantedIds = new Set(taskIds);
      selected = taskTypes.length
        ? selected.filter((t) => wantedIds.has(t.id))
        : taskIds.map((id) => ctx.tasks.get(id)).filter(Boolean);
    }
    selected = selected.filter((task) => taskMatchesChunkScope(task, options));
    if (!selected.length) throw new Error("task mode requires --node <taskType> and/or --task-id <id> matching existing tasks.");
    const ids = selected.map((t) => t.id);
    if (!rehydrate) ctx.tasks.resetTasks(ids, { includeDescendants: true });
    const activeIds = new Set(ids);
    const scope = {
      mode,
      taskIds: ids,
      isActiveTask: (task) => activeIds.has(task.id),
      describe: `task(s): ${ids.join(", ")}`,
    };
    preflightScope(ctx, scope);
    return scope;
  }
  throw new Error(`Unsupported mode: ${mode}`);
}

function preflightScope(ctx, scope) {
  const active = ctx.tasks.all().filter(scope.isActiveTask);
  if (!active.length) throw new Error(`No active tasks for scope: ${scope.describe}`);
  const problems = [];
  for (const task of active) {
    for (const depId of task.deps) {
      const dep = ctx.tasks.get(depId);
      if (!dep) {
        problems.push(`${task.id}: missing dependency task ${depId}`);
      } else if (!scope.isActiveTask(dep) && dep.status !== "succeeded") {
        problems.push(`${task.id}: prerequisite ${depId} is ${dep.status} (required to be succeeded)`);
      }
    }
  }
  if (problems.length) {
    throw new Error(`Active scope prerequisites are not satisfied:\n  ${problems.slice(0, 30).join("\n  ")}`);
  }
}

function prepareContextOptions(cliOptions, userConfig) {
  return { cliOptions, userConfig };
}

async function createRunSession({
  cliOptions = {},
  userConfig = {},
  quiet = false,
  modeHint: modeHintOverride,
  rehydrate = false,
  allowSameProcessLock = false,
  writeManifest = true,
  emitRunEvent = true,
  clearControl = true,
} = {}) {
  const modeHint = normalizeMode(modeHintOverride || cliOptions.mode || userConfig.mode || "full");
  let effectiveUserConfig = { ...userConfig };
  const runIdHint = cliOptions.runId || userConfig.runId || (userConfig.run && userConfig.run.runId);
  const outputRootHint = cliOptions.outputRoot || userConfig.outputRoot;
  if ((modeHint !== "full" || rehydrate) && runIdHint && outputRootHint) {
    const manifestPath = path.join(workspaceRunDir(outputRootHint, runIdHint), "manifest.json");
    const previousManifest = readJsonIfExists(manifestPath);
    if (previousManifest) {
      const baseConfig = previousManifest.config || {};
      const { models: _redactedModels, input: _baseInput, ...rest } = baseConfig;
      const taxonomy = {
        ...(rest.taxonomy || {}),
        ...(previousManifest.taxonomy
          ? {
              path: previousManifest.taxonomy.path,
              contentTypes: previousManifest.taxonomy.contentTypesPath,
            }
          : {}),
        ...(effectiveUserConfig.taxonomy || {}),
      };
      effectiveUserConfig = {
        ...rest,
        ...effectiveUserConfig,
        mode: effectiveUserConfig.mode || modeHint,
        runId: runIdHint,
        outputRoot: effectiveUserConfig.outputRoot || previousManifest.outputRoot || outputRootHint,
        input:
          effectiveUserConfig.input ||
          (previousManifest.books || []).map((b) => b.inputPath),
        taxonomy,
      };
      if (!Object.keys(effectiveUserConfig.taxonomy || {}).length) delete effectiveUserConfig.taxonomy;
    }
  }

  const resolved = resolveWorkflowConfig({ cliOptions, userConfig: effectiveUserConfig });
  resolved.mode = modeHint;
  if (["stage", "resume", "task", "inspect"].includes(resolved.mode) && !runIdHint) {
    throw new Error(`${resolved.mode} mode requires --run-id <existing-run>.`);
  }
  const releaseLock =
    resolved.mode === "inspect"
      ? () => {}
      : acquireRunLock(resolved.runDir, { allowSameProcess: allowSameProcessLock });

  let ctx = null;
  try {
    const configuredStage = effectiveUserConfig.stage;
    let configuredFrom = effectiveUserConfig.fromStep;
    let configuredTo = effectiveUserConfig.toStep;
    if (configuredStage !== undefined && configuredFrom === undefined) {
      const match = String(configuredStage).trim().match(/^(\d+)(?:-(\d+))?$/);
      if (!match) throw new Error(`Config stage expects a step number or range like 1-3, got: ${configuredStage}`);
      configuredFrom = Number(match[1]);
      configuredTo = Number(match[2] || match[1]);
    }
    const effective = {
      ...userConfig,
      ...effectiveUserConfig,
      ...cliOptions,
      fromStep: cliOptions.fromStep !== undefined ? cliOptions.fromStep : configuredFrom,
      toStep: cliOptions.toStep !== undefined ? cliOptions.toStep : configuredTo,
      node: cliOptions.node !== undefined ? cliOptions.node : effectiveUserConfig.node,
      taskTypes:
        cliOptions.taskTypes !== undefined ? cliOptions.taskTypes : effectiveUserConfig.taskTypes,
      taskIds:
        cliOptions.taskIds !== undefined && cliOptions.taskIds.length
          ? cliOptions.taskIds
          : effectiveUserConfig.taskIds,
      artifactOverrides: {
        ...((effectiveUserConfig && effectiveUserConfig.artifactOverrides) || {}),
        ...((cliOptions && cliOptions.artifactOverrides) || {}),
      },
    };
    ctx = createWorkflowContext(resolved, {
      json: cliOptions.json === true,
      quiet,
      recoverRunning: resolved.mode !== "inspect",
    });
    ctx.mode = resolved.mode;
    ctx.controlSignal = null;
    ctx.readControlSignal = () => {
      const control = readJsonIfExists(path.join(ctx.runDir, "control.json"));
      if (!control) return null;
      if (control.stop === true) return "stop";
      if (control.pause === true) return "pause";
      return null;
    };
    ctx.clearControlFile = () => {
      const file = path.join(ctx.runDir, "control.json");
      if (fs.existsSync(file)) fs.rmSync(file, { force: true });
    };
    ctx.buildStateSnapshot = (phase) => buildStateSnapshot(ctx, phase);
    ctx.persistRunState = (snapshot, extra) => persistRunState(ctx, snapshot, extra);
    ctx.finalizeWorkflow = async () => {
      if (ctx.outputs) {
        ctx.outputs.overview.refreshAll();
        ctx.outputs.stats.refreshAll();
        try {
          const { writeBookReview } = require("../services/book-review");
          const { writeChunkPreviews } = require("../services/chunk-preview");
          for (const book of ctx.books) {
            writeBookReview({ book, runId: ctx.runId });
            writeChunkPreviews({ book, runId: ctx.runId });
          }
        } catch (error) {
          ctx.logger?.warn?.(`review.md could not be refreshed: ${error.message}`);
        }
      }
      const controlled = ctx.controlSignal === "pause" ? "paused" : ctx.controlSignal === "stop" ? "stopped" : null;
      const status = controlled || runStatusOf(ctx);
      const snapshot = buildStateSnapshot(ctx, "finalized");
      persistRunState(ctx, snapshot, { status, control: ctx.controlSignal || null });
      ctx.events?.emit({
        type:
          controlled === "paused"
            ? "run.paused"
            : controlled === "stopped"
              ? "run.stopped"
              : status === "completed"
                ? "run.completed"
                : "run.failed",
        runId: ctx.runId,
        status,
        taskStatus: snapshot.taskStatus,
      });
      return { ...snapshot, status };
    };

    if (ctx.mode === "inspect") {
      if (ctx.tasks.all().length === 0) throw new Error("No tasks found for inspect (run has not started).");
      const snapshot = buildStateSnapshot(ctx, "inspect");
      const summary = {
        runId: ctx.runId,
        status: (() => {
          const rs = readJsonIfExists(ctx.paths.runStateFile);
          return rs && rs.status ? rs.status : runStatusOf(ctx);
        })(),
        taskSummary: ctx.tasks.summary(),
        books: ctx.books.map((b) => ({ bookId: b.id, inputPath: b.inputPath, outputDir: b.outputDir })),
        models: ctx.resolver.describeModels(),
        modelAssignments: ctx.resolver.resolvedAssignments(),
        config: redactSecrets(ctx.config),
        failedTasks: snapshot.errors,
        pendingPairs: ctx.tasks
          .find((t) => t.type === "pairScreen" && (t.status === "pending" || t.status === "running"))
          .slice(0, 20)
          .map((t) => ({ id: t.id, status: t.status, payload: t.payload })),
        unresolvedPairs: ctx.tasks.find((t) => t.type === "pairScreen" && t.status !== "succeeded").length,
        state: snapshot,
      };
      return { inspectResult: { exitCode: 0, status: summary.status, summary, snapshot }, releaseLock };
    }

    if (clearControl && ["full", "stage", "task", "resume"].includes(ctx.mode)) {
      ctx.clearControlFile();
    }
    let manifest = null;
    if (writeManifest) {
      manifest = buildManifest(ctx, { cliOptions });
      writeJson(ctx.paths.manifestFile, manifest);
    }
    if (emitRunEvent) {
      ctx.events?.emit({
        type: ctx.mode === "resume" ? "run.resumed" : "run.started",
        runId: ctx.runId,
        mode: ctx.mode,
      });
    }
    const taskStoreWasEmpty = ctx.tasks.all().length === 0;
    if (effective.artifactOverrides && Object.keys(effective.artifactOverrides).length) {
      applyArtifactOverrides(ctx, effective.artifactOverrides);
    }
    const scope = prepareScope(ctx, effective, taskStoreWasEmpty, rehydrate);
    const initialSnapshot = buildStateSnapshot(ctx, "starting");
    const invocationId = `${ctx.runId}:${Date.now()}`;
    return {
      ctx,
      scope,
      releaseLock,
      initialSnapshot,
      invocationId,
      manifest,
      effective,
      resolved,
      modeHint,
      rehydrate,
    };
  } catch (error) {
    if (ctx) error.workflowContext = ctx;
    releaseLock();
    throw error;
  }
}

function finishRunSession(session) {
  const { ctx, scope, invocationId } = session;
  if (ctx.controlSignal) {
    const status = ctx.controlSignal === "pause" ? "paused" : "stopped";
    const active = ctx.tasks.all().filter(scope.isActiveTask);
    const invocation = {
      status,
      activeTasks: active.length,
      failedTasks: active.filter((t) => t.status === "failed" || t.status === "blocked").length,
      openTasks: active.filter((t) => t.status === "pending" || t.status === "running").length,
    };
    const snapshot = buildStateSnapshot(ctx, status);
    const finalState = persistRunState(ctx, snapshot, {
      status,
      invocation,
      invocationId,
      scope: scope.describe,
      control: ctx.controlSignal,
    });
    return { exitCode: 0, status, invocation, summary: finalState, snapshot: finalState };
  }
  const invocation = invocationStatusOf(ctx, scope);
  const runStatus = runStatusOf(ctx);
  const snapshot = buildStateSnapshot(ctx, "finalized");
  const finalState = persistRunState(ctx, snapshot, {
    status: runStatus,
    invocation,
    invocationId,
    scope: scope.describe,
  });
  return {
    exitCode: invocation.status === "completed" ? 0 : 1,
    status: runStatus,
    invocation,
    summary: finalState,
    snapshot: finalState,
  };
}

function failRunSession(ctx, error) {
  const snapshot = buildStateSnapshot(ctx, "failed");
  const state = persistRunState(ctx, snapshot, {
    status: "failed",
    fatalError: { message: error.message, stack: error.stack || null },
  });
  ctx.events?.emit({
    type: "run.failed",
    runId: ctx.runId,
    status: "failed",
    error: error.message,
  });
  return {
    exitCode: 1,
    status: "failed",
    invocation: { status: "failed", error: error.message },
    summary: state,
    snapshot: state,
    error,
  };
}

async function runWorkflow(options = {}) {
  let session = null;
  try {
    session = await createRunSession(options);
    if (session.inspectResult) return session.inspectResult;
    const { ctx, scope, initialSnapshot, invocationId } = session;
    const graph = buildSchedulerGraph(ctx, scope, {
      runtimeKey: `run:${ctx.runId}:${invocationId}`,
    });
    await graph.invoke(initialSnapshot, {
      configurable: { thread_id: invocationId },
      recursionLimit: 100000,
    });
    return finishRunSession(session);
  } catch (error) {
    const failedCtx = (session && session.ctx) || error.workflowContext || null;
    if (failedCtx) {
      const result = failRunSession(failedCtx, error);
      if (session && session.releaseLock) session.releaseLock();
      return result;
    }
    throw error;
  } finally {
    if (session && session.releaseLock) session.releaseLock();
  }
}

module.exports = {
  runWorkflow,
  createRunSession,
  finishRunSession,
  failRunSession,
  prepareScope,
  normalizeMode,
  invocationStatusOf,
  buildStateSnapshot,
  persistRunState,
  runStatusOf,
  buildManifest,
  createInitialTasks,
  acquireRunLock,
};

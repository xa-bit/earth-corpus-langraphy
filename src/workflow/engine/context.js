"use strict";

const path = require("path");
const { Logger } = require("../../services/logger");
const { createModelResolver } = require("../services/models");
const { createLlmService } = require("../services/llm");
const { createPromptService } = require("../services/prompts");
const { LlmCache } = require("../services/cache");
const { TaskStore } = require("../services/task-store");
const { loadTaxonomySync } = require("../config");
const { ensureDir } = require("../services/store");
const { createEventSink } = require("../services/events");

function createWorkflowContext(resolved, options = {}) {
  const spacesById = new Map();
  for (const space of resolved.spaces) spacesById.set(space.id, space);
  spacesById.set(resolved.crossSpace.id, resolved.crossSpace);
  const spaces = [...resolved.spaces, resolved.crossSpace];
  const logDir = ensureDir(path.join(resolved.runDir, "logs"));
  const logFile = path.join(logDir, "pipeline.log");
  const logger = new Logger({
    runId: resolved.runId,
    logFile,
    json: options.json === true,
    silent: options.quiet === true,
  });
  const events = createEventSink(resolved.runDir);
  const resolver = createModelResolver({
    models: resolved.models,
    assignments: resolved.assignments,
    defaultModel: resolved.defaultModel,
  });
  const cache = new LlmCache({
    dir: path.join(resolved.runDir, "cache"),
    force: resolved.config?.run?.force === true || options.force === true,
  });
  const llm = createLlmService({
    resolver,
    textDefaults: resolved.config?.text || {},
    logger,
    events,
    chatCompletion: options.chatCompletion,
    cache,
  });
  const prompts = createPromptService({
    promptOverrides: resolved.promptOverrides,
  });
  const taxonomy = loadTaxonomySync({
    taxonomyPath: resolved.taxonomy.path,
    contentTypesPath: resolved.taxonomy.contentTypesPath,
    validateFn: prompts.qaStatsTaxonomy.validateTaxonomy,
  });
  resolved.taxonomy.version = taxonomy.taxonomy.version || null;
  resolved.taxonomy.path = resolved.taxonomy.path;
  resolved.taxonomy.contentTypesPath = resolved.taxonomy.contentTypesPath;

  const tasks = new TaskStore(resolved.paths.tasksFile, {
    maxAttempts: resolved.config?.run?.maxTaskAttempts || 3,
    recoverRunning: options.recoverRunning !== false,
  });

  const context = {
    resolved,
    config: resolved.config,
    runId: resolved.runId,
    mode: resolved.mode,
    outputRoot: resolved.outputRoot,
    runDir: resolved.runDir,
    paths: resolved.paths,
    pipelineRoot: resolved.pipelineRoot,
    dataDir: resolved.dataDir,
    spaces,
    spacesById,
    books: resolved.spaces,
    crossSpace: resolved.crossSpace,
    selectedBooks: resolved.selectedBooks,
    inputFiles: resolved.inputFiles,
    logger,
    resolver,
    llm,
    cache,
    prompts,
    taxonomy: taxonomy.taxonomy,
    contentTypes: taxonomy.contentTypes,
    models: resolved.models,
    assignments: resolved.assignments,
    defaultModel: resolved.defaultModel,
    tasks,
    force: resolved.config?.run?.force === true || options.force === true,
    maxConcurrency: Math.max(1, Number(resolved.config?.run?.maxConcurrency) || 4),
    maxValidationRetries: Math.max(0, Number(resolved.config?.run?.maxValidationRetries ?? 2)),
    textDefaults: resolved.config?.text || {},
  };
  const crossLimit =
    Number(resolved.config?.cross?.maxConcurrency) || Number(resolved.config?.cross?.batchSize) || 0;
  context.schedulerLimits = crossLimit > 0 ? { crossWorker: crossLimit } : {};

  context.space = (id) => {
    if (!id) return null;
    const space = context.spacesById.get(id);
    if (!space) throw new Error(`Unknown space: ${id}`);
    return space;
  };
  context.bookSpace = (bookId) => {
    const space = context.spacesById.get(bookId);
    if (!space || space.kind !== "book") throw new Error(`Unknown book space: ${bookId}`);
    return space;
  };
  const { StatsService } = require("../output/stats");
  const { OverviewService } = require("../output/overview");
  context.outputs = {
    stats: new StatsService(context),
    overview: new OverviewService(context),
  };
  context.outputs.stats.ensureLoaded();
  return context;
}

module.exports = { createWorkflowContext };

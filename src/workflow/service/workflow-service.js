"use strict";

const fs = require("fs");
const path = require("path");
const { runWorkflow } = require("../engine/engine");
const {
  resolveWorkflowConfig,
  readJsonIfExists,
  loadTaxonomySync,
  PIPELINE_ROOT,
  getDataDir,
} = require("../config");
const { createPromptService } = require("../services/prompts");
const { createModelResolver } = require("../services/models");
const { listPrompts } = require("../services/prompt-registry");
const { estimateChunksForInputs } = require("../services/preview");
const { getWorkflowGraph } = require("../engine/workflow-graph");
const { getModels, getAssignments, getDefaultModel } = require("../services/config-store");
const { readJson, readJsonl, writeJson, ensureDir } = require("../services/store");
const { createEventSink } = require("../services/events");
const { projectRuntimeDependencyGraph } = require("../services/dependency-graph");
const runArtifacts = require("../services/run-artifacts");
const { runDir: workspaceRunDir, runsDir: workspaceRunsDir } = require("../workspace");

const REQUIRED_ROLES = [
  "knowledgeGeneration",
  "knowledgeValueJudge",
  "knowledgeFormatJudge",
  "questionGenerationBasic",
  "questionGenerationSingle",
  "questionValueJudge",
  "questionFormatJudge",
  "pairScreening",
  "relationAnalysis",
  "crossKnowledgeSynthesis",
  "crossKnowledgeValueJudge",
  "crossKnowledgeFormatJudge",
  "crossQuestionGeneration",
  "crossQuestionValueJudge",
  "crossQuestionFormatJudge",
  "crossNecessityJudge",
  "basicQuestionDedup",
  "answerGeneration",
  "answerValidation",
  "thinkingGeneration",
  "thinkingValidation",
  "disciplineClassification",
];

const REQUIRED_PROMPTS = [
  "knowledge-extraction",
  "knowledge-value",
  "knowledge-format",
  "question-basic",
  "question-single",
  "question-counterexample",
  "question-counterexample-check",
  "question-value",
  "question-format",
  "question-leakage",
  "pair-screening",
  "relation-variables",
  "cross-synthesis",
  "cross-knowledge-value",
  "cross-knowledge-format",
  "question-cross",
  "cross-necessity",
  "answer-format",
  "answer-repair",
  "counterexample-answer-check",
  "classification",
];

function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (!value || typeof value !== "object") return value;
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (/api[_-]?key|password|secret|token/i.test(k) && typeof v === "string" && v) out[k] = "***";
    else out[k] = redact(v);
  }
  return out;
}

function runPaths(outputRoot, runId) {
  const runDir = workspaceRunDir(outputRoot, runId);
  return {
    runDir,
    runStateFile: path.join(runDir, "run-state.json"),
    manifestFile: path.join(runDir, "manifest.json"),
    tasksFile: path.join(runDir, "tasks.json"),
    lockFile: path.join(runDir, "run.lock"),
    controlFile: path.join(runDir, "control.json"),
    eventsFile: path.join(runDir, "events.jsonl"),
    logsDir: path.join(runDir, "logs"),
  };
}

function processAlive(pid) {
  try {
    process.kill(Number(pid), 0);
    return true;
  } catch {
    return false;
  }
}

function lockIsActive(runDir) {
  const file = path.join(runDir, "run.lock");
  if (!fs.existsSync(file)) return false;
  const info = readJsonIfExists(file);
  return !!(info && info.pid && processAlive(info.pid));
}

function createWorkflowService({ dataDir } = {}) {
  const activeRuns = new Map();

  function withDataDirEnv(fn) {
    if (!dataDir) return fn();
    const previous = process.env.ECL_DATA_DIR;
    process.env.ECL_DATA_DIR = dataDir;
    try {
      return fn();
    } finally {
      if (previous === undefined) delete process.env.ECL_DATA_DIR;
      else process.env.ECL_DATA_DIR = previous;
    }
  }

  async function withDataDirEnvAsync(fn) {
    if (!dataDir) return fn();
    const previous = process.env.ECL_DATA_DIR;
    process.env.ECL_DATA_DIR = dataDir;
    try {
      return await fn();
    } finally {
      if (previous === undefined) delete process.env.ECL_DATA_DIR;
      else process.env.ECL_DATA_DIR = previous;
    }
  }

  function getCurrentGraph() {
    const models = withDataDirEnv(() => getModels());
    const assignments = withDataDirEnv(() => getAssignments());
    const defaultModel = withDataDirEnv(() => getDefaultModel());
    const resolver = createModelResolver({
      models: Object.fromEntries(
        models.map((m) => [
          m.key,
          {
            ...m,
            apiKey: undefined,
            contextWindow: m.contextWindow || 128000,
            maxOutputTokens: m.maxOutputTokens || 8192,
          },
        ])
      ),
      assignments,
      defaultModel,
    });
    return getWorkflowGraph({ assignments: resolver.resolvedAssignments() });
  }

  async function validateConfig({ cliOptions = {}, userConfig = {} } = {}) {
    return withDataDirEnvAsync(async () => {
      const warnings = [];
      const errors = [];
      let resolved;
      try {
        resolved = resolveWorkflowConfig({ cliOptions, userConfig, dryRun: true });
      } catch (error) {
        return { ok: false, errors: [error.message], warnings, resolved: null };
      }
      if (!resolved.models || !Object.keys(resolved.models).length) {
        errors.push("No models are configured.");
      }
      if (resolved.config?.runtime?.allowExternalAdapters === true) {
        warnings.push("runtime.allowExternalAdapters is reserved for legacy adapters; the standalone engine uses bundled modules.");
      }
      const resolver = createModelResolver({
        models: resolved.models,
        assignments: resolved.assignments,
        defaultModel: resolved.defaultModel,
      });
      const assignments = resolver.resolvedAssignments();
      const missingRoles = [];
      for (const role of REQUIRED_ROLES) {
        try {
          const selected = resolver.resolveRole(role).model;
          if (!selected.apiKey && !/localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(String(selected.endpoint || ""))) {
            warnings.push(`Model ${selected.key} used by ${role} has no API key (set ${selected.apiKeyEnv || "the matching env var"}).`);
          }
        } catch (error) {
          missingRoles.push(`${role}: ${error.message}`);
        }
      }
      if (missingRoles.length) errors.push(`Model roles unresolved: ${missingRoles.join("; ")}`);

      let promptService = null;
      try {
        promptService = createPromptService({ promptOverrides: resolved.promptOverrides });
      } catch (error) {
        errors.push(`Prompt modules failed to load: ${error.message}`);
      }
      if (promptService) {
        try {
          loadTaxonomySync({
            taxonomyPath: resolved.taxonomy.path,
            contentTypesPath: resolved.taxonomy.contentTypesPath,
            validateFn: promptService.qaStatsTaxonomy.validateTaxonomy,
          });
        } catch (error) {
          errors.push(`Taxonomy validation failed: ${error.message}`);
        }
      }
      const promptList = listPrompts();
      const promptIds = new Set(promptList.all.map((p) => p.id));
      for (const id of REQUIRED_PROMPTS) {
        if (!promptIds.has(id)) errors.push(`Required prompt is missing: ${id}`);
      }
      const chunkMin = Number(resolved.config.chunk?.minChunkSize);
      const chunkMax = Number(resolved.config.chunk?.maxChunkSize);
      if (!(chunkMin > 0)) errors.push("chunk.minChunkSize must be greater than 0.");
      if (!(chunkMax >= chunkMin)) errors.push("chunk.maxChunkSize must be greater than or equal to chunk.minChunkSize.");
      if (resolved.config.chunk?.allowCrossLargeChapters === true) {
        errors.push("chunk.allowCrossLargeChapters=true is not supported by the standalone chapter-boundary chunker.");
      }
      if (!fs.existsSync(resolved.outputRoot)) {
        warnings.push(`Output root will be created at ${resolved.outputRoot}.`);
      }
      const books = resolved.spaces.map((b) => ({
        bookId: b.id,
        inputPath: b.inputPath,
        bookDir: b.bookDir,
        outputDir: b.outputDir,
        exists: fs.existsSync(b.bookDir),
      }));
      return {
        ok: errors.length === 0,
        errors,
        warnings: [...new Set(warnings)],
        resolved,
        runId: resolved.runId,
        outputRoot: resolved.outputRoot,
        inputFiles: resolved.inputFiles,
        books,
        modelAssignments: assignments,
        models: resolver.describeModels(),
        taxonomy: {
          path: resolved.taxonomy.path,
          contentTypesPath: resolved.taxonomy.contentTypesPath,
        },
        config: redact(resolved.config),
      };
    });
  }

  function computePairEstimate(books, config) {
    if (config.cross?.enabled === false) return { sameBookPairs: 0, crossBookPairs: 0, totalPairs: 0 };
    const counts = books.map((b) => Number(b.chunks) || 0);
    const total = counts.reduce((sum, n) => sum + n, 0);
    const same = counts.reduce((sum, n) => sum + (n * (n - 1)) / 2, 0);
    const all = (total * (total - 1)) / 2;
    const sameBookPairs = config.cross?.sameBook !== false ? same : 0;
    const crossBookPairs = config.cross?.crossBook !== false ? all - same : 0;
    return { sameBookPairs, crossBookPairs, totalPairs: sameBookPairs + crossBookPairs };
  }

  async function previewRun({ cliOptions = {}, userConfig = {} } = {}) {
    return withDataDirEnvAsync(async () => {
      const validation = await validateConfig({ cliOptions, userConfig });
      const warnings = [...validation.warnings];
      const errors = [...validation.errors];
      const resolved = validation.resolved;
      let chunkEstimate = { known: false, books: [], totalChunks: null, error: "configuration invalid" };
      if (resolved) {
        chunkEstimate = await estimateChunksForInputs(resolved.inputFiles, resolved.config);
        if (!chunkEstimate.known) warnings.push(`Chunk count could not be estimated: ${chunkEstimate.error}`);
      }
      let pairs = { totalPairs: null, sameBookPairs: null, crossBookPairs: null };
      if (resolved && chunkEstimate.known) {
        pairs = computePairEstimate(chunkEstimate.books, resolved.config);
        const maxPairs = Number(resolved.config.pairing?.maxPairs) || 0;
        if (maxPairs > 0 && pairs.totalPairs > maxPairs) {
          errors.push(`Estimated pair count ${pairs.totalPairs} exceeds pairing.maxPairs=${maxPairs}.`);
        }
      }
      const assignments = validation.modelAssignments || {};
      const graph = getWorkflowGraph({ assignments });
      const crossEnabled = resolved ? resolved.config.cross?.enabled !== false : true;
      const titleScreen = resolved
        ? resolved.config.cross?.titleScreen !== false && resolved.config.pairing?.titleOnly !== false
        : true;
      const skipped = [];
      if (resolved) {
        if (!crossEnabled) skipped.push("pairScreen, pairRelation, crossSynthesis, crossQuestion (cross branch disabled)");
        else if (!titleScreen) skipped.push("pairScreen (title screening disabled; pairs go directly to pairRelation)");
        if (resolved.config.question?.basic === false) skipped.push("Basic question strategy");
        if (resolved.config.question?.single === false) skipped.push("Single knowledge-point question strategy");
        if (resolved.config.knowledge?.valueCheck === false) skipped.push("Knowledge value judgment");
        if (resolved.config.knowledge?.formatCheck === false) skipped.push("Knowledge format LLM check");
        if (resolved.config.question?.basicDedup === false) skipped.push("Basic-only deduplication LLM call");
        if (resolved.config.question?.valueCheck === false) skipped.push("Question value judgment");
        if (resolved.config.question?.formatCheck === false) skipped.push("Question format/independence LLM check");
        if (resolved.config.question?.leakageCheck === false) skipped.push("Question leakage check");
        if (resolved.config.cross?.knowledgeValueCheck === false) skipped.push("Cross knowledge value judgment");
        if (resolved.config.cross?.knowledgeFormatCheck === false) skipped.push("Cross knowledge format LLM check");
        if (resolved.config.cross?.questionValueCheck === false) skipped.push("Cross question value judgment");
        if (resolved.config.cross?.necessityCheck === false) skipped.push("Two-chunk necessity judgment");
        if (resolved.config.cross?.questionFormatCheck === false) skipped.push("Cross question format/independence LLM check");
        if (resolved.config.cross?.questionLeakageCheck === false) skipped.push("Cross question leakage check");
      }
      const chunkCount = chunkEstimate.known ? chunkEstimate.totalChunks : null;
      const pairCount = pairs.totalPairs;
      const taskTypes = {
        cleanBook: validation.books ? validation.books.length : null,
        chunkBook: validation.books ? validation.books.length : null,
        titleBook: validation.books ? validation.books.length : null,
        pairInit: 1,
        knowledgeChunk: chunkCount,
        questionChunk: chunkCount,
        basicDedupBook: validation.books ? validation.books.length : null,
        pairScreen: pairCount === null ? null : crossEnabled && titleScreen ? pairCount : 0,
        pairRelation: pairCount === null ? null : crossEnabled ? pairCount : 0,
        crossSynthesis: pairCount === null ? null : crossEnabled ? pairCount : 0,
        crossQuestion: pairCount === null ? null : crossEnabled ? pairCount : 0,
        classifyQuestion: "unknown (depends on accepted questions)",
        answerQuestion: "unknown (depends on accepted questions)",
        thinkingQuestion: "unknown (depends on accepted questions)",
        finalStatsQuestion: "unknown (depends on accepted questions)",
      };
      const workflow = [
        { id: "1-3", label: "Markdown cleaning, chunking, titles", enabled: true },
        { id: "4", label: "Single-chunk knowledge and questions", enabled: true },
        { id: "5", label: "Cross-chunk branch", enabled: crossEnabled },
        { id: "6", label: "Classification and basic statistics", enabled: true },
        { id: "7", label: "Answer generation", enabled: true },
        { id: "8-9", label: "Thinking generation and validation", enabled: true },
        { id: "10", label: "Final statistics", enabled: true },
      ];
      return {
        ok: errors.length === 0,
        ready: errors.length === 0,
        errors,
        warnings,
        runId: validation.runId,
        outputRoot: validation.outputRoot,
        inputFiles: validation.inputFiles,
        books: validation.books,
        chunkEstimate,
        pairs,
        taskTypes,
        skipped,
        concurrency: {
          global: resolved ? Number(resolved.config.run?.maxConcurrency) || 4 : null,
          cross: resolved
            ? Number(resolved.config.cross?.maxConcurrency) || Number(resolved.config.cross?.batchSize) || null
            : null,
        },
        externalDependencies: [],
        workflow,
        graph,
        modelAssignments: assignments,
        models: validation.models || [],
        taxonomy: validation.taxonomy,
        config: validation.config,
        chunkEstimateKnown: chunkEstimate.known,
      };
    });
  }

  function checkRunExists(outputRoot, runId) {
    const paths = runPaths(outputRoot, runId);
    if (!fs.existsSync(paths.manifestFile)) {
      throw new Error(`Run not found: ${runId} under ${outputRoot}`);
    }
    return paths;
  }

  async function startRun({ cliOptions = {}, userConfig = {}, wait = true, quiet = true } = {}) {
    return withDataDirEnvAsync(async () => {
      const mode = cliOptions.mode || userConfig.mode || "full";
      let runId = cliOptions.runId || userConfig.runId || (userConfig.run && userConfig.run.runId);
      let outputRoot = cliOptions.outputRoot || userConfig.outputRoot;
      if (mode === "full") {
        const validation = await validateConfig({ cliOptions, userConfig });
        if (!validation.ok) throw new Error(`Run configuration is not ready:\n${validation.errors.join("\n")}`);
        runId = runId || validation.runId;
        outputRoot = outputRoot || validation.outputRoot;
      } else {
        if (!runId) throw new Error(`${mode} mode requires a runId.`);
        if (!outputRoot) throw new Error(`${mode} mode requires an output root.`);
        // A fresh stage run from step 1 is useful for local chunk-by-chunk
        // debugging (e.g. clean/chunk/title only). Other stage/resume/task
        // invocations still require an existing manifest.
        const freshStage =
          mode === "stage" &&
          Number(cliOptions.fromStep || userConfig.fromStep || 1) === 1 &&
          (cliOptions.input !== undefined || userConfig.input !== undefined);
        if (!freshStage) checkRunExists(outputRoot, runId);
      }
      if (activeRuns.has(runId)) throw new Error(`Run ${runId} is already active in this server.`);
      const paths = runPaths(outputRoot, runId);
      if (lockIsActive(paths.runDir)) throw new Error(`Run ${runId} is locked by another process.`);
      const runCliOptions = { ...cliOptions, mode, runId, outputRoot };
      const promise = runWorkflow({ cliOptions: runCliOptions, userConfig, quiet });
      const record = { runId, outputRoot, mode, promise, startedAt: new Date().toISOString() };
      activeRuns.set(runId, record);
      promise
        .catch(() => null)
        .finally(() => {
          const current = activeRuns.get(runId);
          if (current && current.promise === promise) activeRuns.delete(runId);
        });
      if (wait) {
        const result = await promise;
        activeRuns.delete(runId);
        return result;
      }
      return { runId, outputRoot, mode, status: "running", started: true };
    });
  }

  async function resumeRun({ runId, outputRoot, wait = true } = {}) {
    return startRun({
      cliOptions: { mode: "resume", runId, outputRoot },
      userConfig: {},
      wait,
    });
  }

  async function runSelectedTasks({ runId, outputRoot, node, taskIds = [], wait = true } = {}) {
    return startRun({
      cliOptions: { mode: "task", runId, outputRoot, node, taskIds },
      userConfig: {},
      wait,
    });
  }

  async function runStage({ runId, outputRoot, fromStep, toStep, wait = true } = {}) {
    return startRun({
      cliOptions: { mode: "stage", runId, outputRoot, fromStep, toStep },
      userConfig: {},
      wait,
    });
  }

  async function pauseRun({ runId, outputRoot } = {}) {
    return withDataDirEnvAsync(async () => {
      const paths = checkRunExists(outputRoot, runId);
      const state = readJsonIfExists(paths.runStateFile) || {};
      const status = state.status || "unknown";
      if (["completed", "failed", "stopped"].includes(status)) {
        throw new Error(`Run ${runId} is already ${status}; cannot pause.`);
      }
      if (status === "paused") return { ok: true, runId, status: "paused", already: true };
      if (!activeRuns.has(runId) && !lockIsActive(paths.runDir) && !["running", "starting", "partial"].includes(status)) {
        throw new Error(`Run ${runId} is not active (status=${status}).`);
      }
      writeJson(paths.controlFile, { pause: true, requestedAt: new Date().toISOString() });
      return { ok: true, runId, status: "pausing" };
    });
  }

  async function stopRun({ runId, outputRoot } = {}) {
    return withDataDirEnvAsync(async () => {
      const paths = checkRunExists(outputRoot, runId);
      const state = readJsonIfExists(paths.runStateFile) || {};
      const status = state.status || "unknown";
      if (["completed", "failed", "stopped"].includes(status)) {
        throw new Error(`Run ${runId} is already ${status}; cannot stop.`);
      }
      writeJson(paths.controlFile, { stop: true, requestedAt: new Date().toISOString() });
      if (status === "paused" && !activeRuns.has(runId) && !lockIsActive(paths.runDir)) {
        const updated = { ...state, status: "stopped", updatedAt: new Date().toISOString() };
        writeJson(paths.runStateFile, updated);
        createEventSink(paths.runDir).emit({ type: "run.stopped", runId, status: "stopped" });
        return { ok: true, runId, status: "stopped" };
      }
      return { ok: true, runId, status: "stopping" };
    });
  }

  async function retryTasks({ runId, outputRoot, wait = true } = {}) {
    return resumeRun({ runId, outputRoot, wait });
  }

  async function inspectRun({ runId, outputRoot, cliOptions = {}, userConfig = {} } = {}) {
    return runWorkflow({
      cliOptions: { ...cliOptions, mode: "inspect", runId, outputRoot },
      userConfig,
      quiet: true,
    });
  }

  function getRunStatus({ runId, outputRoot } = {}) {
    const paths = runPaths(outputRoot, runId);
    const state = readJsonIfExists(paths.runStateFile);
    if (!state) throw new Error(`Run not found or not started: ${runId}`);
    const tasks = fs.existsSync(paths.tasksFile) ? readJson(paths.tasksFile, { tasks: [] }).tasks : [];
    return {
      state,
      tasksSummary: {
        total: tasks.length,
        byStatus: tasks.reduce((acc, t) => {
          acc[t.status] = (acc[t.status] || 0) + 1;
          return acc;
        }, {}),
      },
      active: activeRuns.has(runId),
    };
  }

  function getTaskDetails({ runId, outputRoot, status, type, bookId, step } = {}) {
    const paths = runPaths(outputRoot, runId);
    if (!fs.existsSync(paths.tasksFile)) return { tasks: [] };
    const tasks = readJson(paths.tasksFile, { tasks: [] }).tasks || [];
    const filtered = tasks.filter(
      (t) =>
        (!status || t.status === status) &&
        (!type || t.type === type) &&
        (!bookId || t.bookId === bookId) &&
        (step === undefined || step === null || Number(t.step) === Number(step))
    );
    return { tasks: filtered, total: filtered.length };
  }

  function getDependencyGraph({ runId, outputRoot, spaceId, bookId, step, type, status, includeContext } = {}) {
    const paths = runPaths(outputRoot, runId);
    if (!fs.existsSync(paths.tasksFile)) {
      return projectRuntimeDependencyGraph([], {
        runId,
        spaceId,
        bookId,
        step,
        type,
        status,
        includeContext,
      });
    }
    const tasks = readJson(paths.tasksFile, { tasks: [] }).tasks || [];
    return projectRuntimeDependencyGraph(tasks, {
      runId,
      spaceId,
      bookId,
      step,
      type,
      status,
      includeContext,
    });
  }

  function listRuns({ outputRoot } = {}) {
    const root = path.resolve(outputRoot || getDataDir());
    const runsDir = workspaceRunsDir(root);
    if (!fs.existsSync(runsDir)) return [];
    const out = [];
    for (const entry of fs.readdirSync(runsDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const stateFile = path.join(runsDir, entry.name, "run-state.json");
      const state = readJsonIfExists(stateFile);
      if (!state) continue;
      out.push({
        runId: entry.name,
        outputRoot: root,
        status: state.status,
        updatedAt: state.updatedAt,
        runDir: path.join(runsDir, entry.name),
        taskStatus: state.taskStatus || null,
        invocation: state.invocation || null,
      });
    }
    return out.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
  }

  function getRunLogs({ runId, outputRoot, tail = 500 } = {}) {
    const paths = runPaths(outputRoot, runId);
    if (!fs.existsSync(paths.logsDir)) return { files: [], lines: [] };
    const files = fs.readdirSync(paths.logsDir).filter((f) => f.endsWith(".log"));
    const lines = [];
    for (const file of files) {
      const text = fs.readFileSync(path.join(paths.logsDir, file), "utf8");
      for (const line of text.split(/\r?\n/).filter(Boolean)) lines.push({ file, line });
    }
    return { files, lines: lines.slice(-Number(tail) || -500) };
  }

  function getArtifacts({ runId, outputRoot, artifact, query = {}, security } = {}) {
    const manifest = runArtifacts.loadManifest(outputRoot, runId);
    if (artifact) return runArtifacts.getArtifactRows(manifest, runId, artifact, query, security);
    return runArtifacts.artifactSummary(manifest, runId, security);
  }

  function getOverview({ runId, outputRoot, bookId, cross = false, security } = {}) {
    const manifest = runArtifacts.loadManifest(outputRoot, runId);
    return runArtifacts.getOverview(manifest, runId, bookId, cross, security);
  }

  function getStatistics({ runId, outputRoot, security } = {}) {
    const manifest = runArtifacts.loadManifest(outputRoot, runId);
    return runArtifacts.getStatistics(manifest, runId, security);
  }

  return {
    validateConfig,
    previewRun,
    startRun,
    pauseRun,
    resumeRun,
    stopRun,
    retryTasks,
    runStage,
    runSelectedTasks,
    inspectRun,
    getRunStatus,
    getTaskDetails,
    getDependencyGraph,
    listRuns,
    getRunLogs,
    getArtifacts,
    getOverview,
    getStatistics,
    getWorkflowGraph: getCurrentGraph,
    getActiveRuns: () => [...activeRuns.values()].map((r) => ({ runId: r.runId, outputRoot: r.outputRoot, mode: r.mode, startedAt: r.startedAt })),
    paths: runPaths,
  };
}

module.exports = { createWorkflowService, runPaths, REQUIRED_ROLES, REQUIRED_PROMPTS };

#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const { parseArgv } = require("./utils/cli-args");
const { loadDotEnv } = require("./utils/env");
const {
  STAGES,
  ARTIFACTS,
  getStageById,
  getStageIds,
  getStageRange,
  getExternalInputs,
  getExternalRequirements,
} = require("../config/pipeline");
const { PIPELINE_ROOT, describeProjects, resolveProject } = require("../config/projects");
const {
  InputResolutionError,
  resolveExplicitInput,
  applyArtifactOverrides,
  checkExternalInputs,
  validateArtifactFiles,
  finalizeOutput,
} = require("./services/file-manager");
const { RunManager } = require("./services/run-manager");
const { Logger } = require("./services/logger");
const { createInitialWorkflowState } = require("./state/workflow-state");
const { buildFullPipeline } = require("./graphs/full-pipeline");
const {
  buildStageGraph,
  buildNodeGraph,
  describePipeline,
  mermaidFor,
} = require("./graphs/stage-graphs");
const { StageExecutionError } = require("./nodes/stage-node");
const pkg = require("../package.json");

const MODES = ["full", "stage", "node", "resume"];

function printHelp() {
  const stages = STAGES.map(
    (s) => `  ${String(s.order).padStart(2, "0")}  ${s.id.padEnd(20)} ${s.title}  (${s.project})`
  ).join("\n");
  const artifacts = Object.entries(ARTIFACTS)
    .map(([key, spec]) => `  ${key.padEnd(16)} ${spec.description}`)
    .join("\n");
  process.stdout.write(`earth-corpus-langraphy ${pkg.version} — LangGraph.js scientific QA workflow

Usage:
  node src/main.js --mode full   --input <raw.md> [options]
  node src/main.js --mode stage  (--stage <id> | --from <id> [--to <id>]) [--input <path>] [options]
  node src/main.js --mode node   --node <id> --input <path> [options]
  node src/main.js --mode resume --run-id <id> [--from <id>] [--to <id>] [options]

Stages:
${stages}

Common options:
  --run-id <id>                 Reuse or name a run directory (letters, digits, . _ -).
  --runs-dir <dir>              Root for run directories (default: <project>/runs).
  --output-dir <dir>            Final QA output directory (default: <run>/final).
  --input-artifact <role>=<file>  Override an upstream artifact (repeatable).
  --project <key>=<path>        Override an existing project path (repeatable).
  --config <file.json>          Merge a JSON run config; CLI flags take precedence.
  --force                       Ask adapters/stages to ignore their own caches.
  --json                        Print a machine-readable run summary to stdout;
                                human logs go to stderr.
  --workspace-root <dir>        Workspace containing the sibling projects.
  --list                        List stage definitions (with --json for JSON).
  --graph                       List stages and print a Mermaid diagram.
  --help, -h                    Show this help.
  --version                     Show versions.

Artifact roles:
${artifacts}

Stage input rules:
  - full mode requires a raw Markdown file and always starts at md-clean.
  - stage/node/resume may start mid-pipeline. Inputs not produced by an earlier
    stage in the selected range must exist in the run state or be supplied with
    --input / --input-artifact.
  - --input <dir> recursively discovers artifacts by the filenames above and
    fails if an external role is ambiguous.
  - A rerun invalidates the selected stage's outputs and all downstream outputs,
    so a failure never leaves later stages looking successful.

Examples:
  node src/main.js --mode full --input ./data/example.md
  node src/main.js --mode stage --stage qa-generation --input ./runs/example
  node src/main.js --mode stage --from knowledge-group --to qa-thinking --input ./runs/example
  node src/main.js --mode node --node answer-generation --input ./runs/example/04-qa-generation/Example-q.jsonl
  node src/main.js --mode resume --run-id example-run-001 --from qa-generation
  node src/main.js --mode stage --stage knowledge-group --input ./runs/example --input-artifact knowledge=./edited-knowledge.jsonl
`);
}

function printVersion() {
  let langgraphVersion = "unknown";
  try {
    langgraphVersion = require("@langchain/langgraph/package.json").version;
  } catch {
    // version is diagnostic only
  }
  process.stdout.write(
    JSON.stringify(
      {
        name: pkg.name,
        version: pkg.version,
        node: process.version,
        langgraph: langgraphVersion,
      },
      null,
      2
    ) + "\n"
  );
}

function loadConfigFile(configPath) {
  const absolute = path.resolve(configPath);
  if (!fs.existsSync(absolute)) throw new Error(`Config file not found: ${absolute}`);
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(absolute, "utf8"));
  } catch (error) {
    throw new Error(`Cannot parse config file ${absolute}: ${error.message}`);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`Config file must contain a JSON object: ${absolute}`);
  }
  return parsed;
}

function mergeRuntimeOptions(cli, file) {
  const fileProjects = file.projectPaths || file.projects || {};
  const fileInputObject =
    file.input && typeof file.input === "object" && !Array.isArray(file.input) ? file.input : {};
  const merged = {
    mode: cli.mode ?? file.mode,
    input: cli.input ?? (typeof file.input === "string" ? file.input : undefined),
    stage: cli.stage ?? file.stage,
    from: cli.from ?? file.from,
    to: cli.to ?? file.to,
    node: cli.node ?? file.node,
    runId: cli.runId ?? file.runId,
    runsDir: cli.runsDir ?? file.runsDir,
    outputDir: cli.outputDir ?? file.outputDir,
    force: cli.force === true ? true : file.force === true,
    json: cli.json === true ? true : file.json === true,
    inputArtifacts: {
      ...fileInputObject,
      ...(file.inputArtifacts || {}),
      ...(cli.inputArtifacts || {}),
    },
    projectPaths: { ...fileProjects, ...(cli.projectPaths || {}) },
    stageOptions: file.stageOptions || {},
    configFile: cli.config || null,
    workspaceRoot: cli.workspaceRoot ?? file.workspaceRoot,
  };
  if (!merged.mode) {
    if (merged.node) merged.mode = "node";
    else if (merged.stage || merged.from || merged.to) merged.mode = "stage";
    else merged.mode = "full";
  }
  return merged;
}

function generateRunId() {
  const now = new Date();
  const pad = (n, w = 2) => String(n).padStart(w, "0");
  const stamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-` +
    `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const suffix = Math.random().toString(36).slice(2, 6);
  return `run-${stamp}-${suffix}`;
}

function resolvePathCwd(value) {
  return path.resolve(process.cwd(), String(value));
}

function resolvePathMap(map) {
  return Object.fromEntries(
    Object.entries(map || {}).map(([key, value]) => [key, resolvePathCwd(value)])
  );
}

function validateModeOptions(options) {
  if (!MODES.includes(options.mode)) {
    throw new Error(`Unknown mode "${options.mode}". Use one of: ${MODES.join(", ")}.`);
  }
  if (options.mode === "full") {
    if (options.stage || options.from || options.to || options.node) {
      throw new Error("full mode cannot be combined with --stage/--from/--to/--node.");
    }
    if (Object.keys(options.inputArtifacts || {}).length) {
      throw new Error("--input-artifact is for stage/node/resume; full mode starts from --input <raw.md>.");
    }
    if (!options.input) throw new Error("full mode requires --input <raw.md>.");
  } else if (options.mode === "stage") {
    if (options.node) throw new Error("stage mode cannot be combined with --node.");
    if (options.stage && (options.from || options.to)) {
      throw new Error("Use either --stage <id> or --from/--to, not both.");
    }
    if (!options.stage && !options.from) {
      throw new Error("stage mode requires --stage <id> or --from <id> (optionally --to <id>).");
    }
  } else if (options.mode === "node") {
    if (!options.node) throw new Error("node mode requires --node <id>.");
    if (options.stage || options.from || options.to) {
      throw new Error("node mode cannot be combined with --stage/--from/--to.");
    }
    if (!options.input && !Object.keys(options.inputArtifacts || {}).length && !options.runId) {
      throw new Error(
        "node mode requires --input <path>, --input-artifact <role>=<file>, or --run-id <existing-run>."
      );
    }
  } else if (options.mode === "resume") {
    if (!options.runId) throw new Error("resume mode requires --run-id <id>.");
    if (options.stage || options.node) {
      throw new Error("resume mode uses --from/--to, not --stage/--node.");
    }
  }
}

function computeStageIds(options) {
  if (options.mode === "full") return getStageIds();
  if (options.mode === "stage") {
    if (options.stage) return [getStageById(options.stage).id];
    const from = options.from;
    const to = options.to || getStageIds().slice(-1)[0];
    return getStageRange(from, to);
  }
  if (options.mode === "node") return [getStageById(options.node).id];
  return null;
}

function findFirstNonSuccess(state) {
  for (const stage of STAGES) {
    if (state.stageStatus?.[stage.id]?.status !== "success") return stage.id;
  }
  return null;
}

function buildSummary(runManager) {
  const s = runManager.state;
  return {
    runId: s.runId,
    status: s.status,
    mode: s.mode,
    runStatePath: runManager.statePath,
    logFile: runManager.logFile,
    runDir: s.runDir,
    outputDir: s.outputDir,
    finalOutput: s.finalOutput,
    lastInvocation: s.lastInvocation,
    artifacts: s.artifacts,
    stageStatus: s.stageStatus,
    errors: s.errors,
  };
}

function printRunSummaryHuman(runManager) {
  const s = runManager.state;
  process.stdout.write(`\nRun: ${s.runId}\n`);
  process.stdout.write(`Status: ${s.status}\n`);
  process.stdout.write(`Run state: ${runManager.statePath}\n`);
  process.stdout.write(`Run directory: ${s.runDir}\n`);
  if (s.finalOutput?.target) {
    process.stdout.write(`Final QA: ${s.finalOutput.target}\n`);
  }
  process.stdout.write("Stages:\n");
  for (const stage of STAGES) {
    const record = s.stageStatus?.[stage.id];
    process.stdout.write(`  ${String(stage.order).padStart(2, "0")} ${stage.id.padEnd(20)} ${record?.status || "pending"}\n`);
  }
  if (s.errors?.length) {
    process.stdout.write("Errors:\n");
    for (const error of s.errors) {
      process.stdout.write(`  - ${error.stageId || "preflight"}: ${error.message}\n`);
    }
  }
}

function prepareCandidateArtifacts({
  manager,
  options,
  stageIds,
  mode,
  externalInputs,
  externalRequired,
}) {
  let artifacts = { ...(manager.state.artifacts || {}) };
  const overrides = {};
  const warnings = [];

  // Full mode: explicit raw Markdown only.
  if (mode === "full") {
    const input = resolvePathCwd(options.input);
    if (!fs.existsSync(input) || !fs.statSync(input).isFile()) {
      throw new InputResolutionError(`full mode input Markdown not found: ${input}`);
    }
    if (!/\.(md|markdown)$/i.test(input)) {
      throw new InputResolutionError(`full mode input must be a Markdown file: ${input}`);
    }
    artifacts = { inputMarkdown: input };
    return { artifacts, overrides, warnings, inputMarkdown: input };
  }

  // Apply discovery from --input for stage/node only. Resume and stage with an
  // existing run may omit --input and reuse saved artifacts.
  if (options.input) {
    const resolved = resolveExplicitInput({
      inputPath: resolvePathCwd(options.input),
      stageIds,
      mode,
    });
    warnings.push(...resolved.warnings);
    const externalSet = new Set(externalInputs);
    for (const [key, file] of Object.entries(resolved.artifacts)) {
      if (externalSet.has(key)) artifacts[key] = file;
    }
  }

  // Explicit overrides: resolve, validate, and only allow external inputs.
  const explicitOverrides = resolvePathMap(options.inputArtifacts);
  const externalSet = new Set(externalInputs);
  for (const key of Object.keys(explicitOverrides)) {
    if (!ARTIFACTS[key]) {
      throw new InputResolutionError(
        `Unknown artifact key "${key}". Known keys: ${Object.keys(ARTIFACTS).join(", ")}`
      );
    }
    if (!externalSet.has(key)) {
      throw new InputResolutionError(
        `Artifact override "${key}" is not an external input of the selected range ${stageIds.join(" -> ")}. ` +
          `External inputs: ${externalInputs.join(", ")}`
      );
    }
  }
  artifacts = applyArtifactOverrides(artifacts, explicitOverrides);
  Object.assign(overrides, explicitOverrides);

  return {
    artifacts,
    overrides,
    warnings,
    inputMarkdown: artifacts.inputMarkdown || manager.state.inputMarkdown || null,
  };
}

function removeStaleFinalCopy(manager) {
  const previous = manager.state.finalOutput;
  if (!previous?.target) return;
  const outputDir = path.resolve(manager.state.outputDir);
  const target = path.resolve(previous.target);
  if (path.dirname(target) === outputDir && fs.existsSync(target)) {
    try {
      fs.rmSync(target, { force: true });
    } catch {
      // best-effort cleanup; state still no longer points at this file
    }
  }
  manager.state.finalOutput = null;
}

function recordPreflightError(manager, error) {
  const last = manager.state.errors[manager.state.errors.length - 1];
  if (last && last.message === error.message && !last.stageId) return;
  manager.state.errors.push({
    stageId: null,
    message: error.message || String(error),
    code: error.code || "PIPELINE_ERROR",
    at: new Date().toISOString(),
  });
}

async function run(argv) {
  loadDotEnv(path.join(PIPELINE_ROOT, ".env"));
  let cliOptions;
  try {
    cliOptions = parseArgv(argv);
  } catch (error) {
    process.stderr.write(`Argument error: ${error.message}\n`);
    return 2;
  }
  if (cliOptions.help) {
    printHelp();
    return 0;
  }
  if (cliOptions.version) {
    printVersion();
    return 0;
  }
  if (cliOptions.list || cliOptions.graph) {
    const description = describePipeline(getStageIds());
    if (cliOptions.json) {
      process.stdout.write(JSON.stringify(description, null, 2) + "\n");
    } else {
      process.stdout.write(`LangGraph.js pipeline — ${description.stages.length} stages\n`);
      for (const stage of description.stages) {
        process.stdout.write(
          `  ${String(stage.order).padStart(2, "0")} ${stage.id.padEnd(20)} ${stage.title} -> ${stage.project}\n` +
            `     in:  ${stage.inputs.join(", ")}\n` +
            `     out: ${stage.outputs.join(", ")}\n`
        );
      }
      if (cliOptions.graph) {
        process.stdout.write(`\n${mermaidFor(getStageIds())}\n`);
      }
    }
    return 0;
  }

  let fileConfig = {};
  try {
    if (cliOptions.config) fileConfig = loadConfigFile(cliOptions.config);
  } catch (error) {
    process.stderr.write(`Config error: ${error.message}\n`);
    return 2;
  }
  const options = mergeRuntimeOptions(cliOptions, fileConfig);
  if (options.workspaceRoot) {
    process.env.OCEAN_WORKSPACE_ROOT = path.resolve(process.cwd(), options.workspaceRoot);
  }

  try {
    validateModeOptions(options);
  } catch (error) {
    process.stderr.write(`Configuration error: ${error.message}\n`);
    return 2;
  }

  // Validate project path overrides early (without requiring every project to exist).
  for (const key of Object.keys(options.projectPaths)) {
    try {
      resolveProject(key, { projectPaths: options.projectPaths });
    } catch (error) {
      process.stderr.write(`Project configuration error: ${error.message}\n`);
      return 2;
    }
  }

  const runsDir = options.runsDir
    ? resolvePathCwd(options.runsDir)
    : path.join(PIPELINE_ROOT, "runs");
  const runId = options.runId || generateRunId();
  const outputDirOpt = options.outputDir ? resolvePathCwd(options.outputDir) : undefined;

  if (options.mode === "resume") {
    const statePath = path.join(runsDir, runId, "run-state.json");
    if (!fs.existsSync(statePath)) {
      process.stderr.write(`Resume error: run state not found: ${statePath}\n`);
      return 2;
    }
  }

  let manager;
  try {
    manager = new RunManager({
      runId,
      runsDir,
      mode: options.mode,
      outputDir: outputDirOpt,
    });
  } catch (error) {
    process.stderr.write(`Run setup error: ${error.message}\n`);
    return 2;
  }
  manager.state.meta = {
    pipelineVersion: pkg.version,
    node: process.version,
    langgraph: (() => {
      try {
        return require("@langchain/langgraph/package.json").version;
      } catch {
        return null;
      }
    })(),
  };
  manager.save();

  const logger = new Logger({
    runId: manager.runId,
    logFile: manager.logFile,
    json: options.json === true,
  });

  try {
    let stageIds;
    if (options.mode === "resume") {
      let from = options.from;
      if (!from) from = findFirstNonSuccess(manager.state);
      if (!from) {
        logger.info("All six stages are already successful; nothing to resume.");
        if (options.json) process.stdout.write(JSON.stringify(buildSummary(manager), null, 2) + "\n");
        else printRunSummaryHuman(manager);
        return 0;
      }
      const to = options.to || getStageIds().slice(-1)[0];
      stageIds = getStageRange(from, to);
      options.from = from;
      options.to = to;
    } else {
      stageIds = computeStageIds(options);
    }

    const externalInputs = getExternalInputs(stageIds);
    const externalRequired = getExternalRequirements(stageIds);
    const from = stageIds[0];
    const to = stageIds[stageIds.length - 1];

    manager.beginInvocation({
      mode: options.mode,
      stageIds,
      from,
      to,
      force: options.force,
      stageOptions: options.stageOptions,
    });

    let candidate;
    try {
      candidate = prepareCandidateArtifacts({
        manager,
        options,
        stageIds,
        mode: options.mode,
        externalInputs,
        externalRequired,
      });
      // Validate all external files before destroying any downstream state.
      const externalArtifacts = Object.fromEntries(
        externalInputs
          .filter((key) => candidate.artifacts[key])
          .map((key) => [key, candidate.artifacts[key]])
      );
      validateArtifactFiles(externalArtifacts);
      checkExternalInputs(candidate.artifacts, stageIds);
    } catch (error) {
      recordPreflightError(manager, error);
      manager.finishInvocation({ status: "failed", error });
      logger.error(`Preflight failed: ${error.message}`);
      if (options.json) process.stdout.write(JSON.stringify(buildSummary(manager), null, 2) + "\n");
      else printRunSummaryHuman(manager);
      return 1;
    }

    for (const warning of candidate.warnings) logger.warn(warning);

    // A rerun invalidates selected and downstream outputs. Re-add only the
    // externally resolved artifacts, never stale outputs of the selected range.
    const previousOverrides = manager.state.overrides || {};
    const hadFinal = !!manager.state.artifacts.finalQA;
    manager.invalidateFrom(from, `${options.mode} rerun from ${from}`);
    for (const key of externalInputs) {
      if (candidate.artifacts[key]) manager.state.artifacts[key] = candidate.artifacts[key];
    }
    if (hadFinal || manager.state.finalOutput) removeStaleFinalCopy(manager);
    manager.state.inputMarkdown = options.mode === "full"
      ? candidate.inputMarkdown
      : candidate.inputMarkdown || manager.state.inputMarkdown || null;
    manager.state.overrides = options.mode === "full"
      ? {}
      : { ...previousOverrides, ...candidate.overrides };
    manager.save();

    const stateArtifacts = { ...manager.state.artifacts };
    const initialState = createInitialWorkflowState({
      runId: manager.runId,
      mode: options.mode,
      runDir: manager.runDir,
      outputDir: manager.state.outputDir,
      force: options.force === true,
      inputMarkdown: manager.state.inputMarkdown,
      artifacts: stateArtifacts,
      stageStatus: manager.state.stageStatus,
      overrides: manager.state.overrides,
      errors: [],
    });

    const context = {
      runManager: manager,
      logger,
      force: options.force === true,
      projectPaths: options.projectPaths,
      stageOptions: options.stageOptions,
    };

    let built;
    if (options.mode === "full") built = buildFullPipeline(context);
    else if (options.mode === "node") built = buildNodeGraph(context, { node: from });
    else built = buildStageGraph(context, { from, to });

    logger.info(
      `LangGraph invocation mode=${options.mode} stages=${stageIds.join(" -> ")} ` +
        `runId=${runId}${options.force ? " force=true" : ""}`
    );

    const threadId = `${runId}:${Date.now()}`;
    await built.graph.invoke(initialState, {
      configurable: { thread_id: threadId },
      recursionLimit: stageIds.length + 10,
    });

    if (stageIds.includes("qa-thinking") && manager.state.artifacts.finalQA) {
      const target = finalizeOutput({
        source: manager.state.artifacts.finalQA,
        outputDir: manager.state.outputDir,
      });
      manager.setFinalOutput({ source: manager.state.artifacts.finalQA, target });
      logger.info(`final QA copied to ${target}`);
    }

    manager.finishInvocation({});
    logger.success(`invocation finished with run status=${manager.state.status}`);
    if (options.json) process.stdout.write(JSON.stringify(buildSummary(manager), null, 2) + "\n");
    else printRunSummaryHuman(manager);
    return manager.state.status === "failed" ? 1 : 0;
  } catch (error) {
    let failedStage = error.stageId || null;
    if (!failedStage) {
      const current = manager.state.currentStage;
      if (current && manager.state.stageStatus?.[current]?.status === "running") {
        failedStage = current;
      }
    }
    if (failedStage) {
      const record = manager.state.stageStatus?.[failedStage];
      if (record && record.status !== "failed") {
        manager.markStageFailure(failedStage, {
          startedAt: record.startedAt,
          inputs: record.inputPaths || {},
          error,
        });
      }
    } else {
      recordPreflightError(manager, error);
    }
    manager.finishInvocation({ status: "failed", error });
    logger.error(
      `pipeline failed${error.stageId ? ` at stage ${error.stageId}` : ""}: ${error.message}` +
        (process.env.OCEAN_PIPELINE_DEBUG === "1" && error.stack ? `\n${error.stack}` : "")
    );
    if (options.json) process.stdout.write(JSON.stringify(buildSummary(manager), null, 2) + "\n");
    else printRunSummaryHuman(manager);
    return 1;
  }
}

if (require.main === module) {
  run(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      process.stderr.write(`Fatal error: ${error.stack || error.message}\n`);
      process.exitCode = 1;
    });
}

module.exports = { run };

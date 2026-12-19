#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const { parseArgv } = require("./workflow/cli-args");
const { runWorkflow } = require("./workflow/engine/engine");
const { TASK_TYPES } = require("./workflow/engine/task-types");
const { PIPELINE_ROOT, readJson, readJsonIfExists } = require("./workflow/config");
const pkg = require("../package.json");

const STEP_NAMES = [
  "1 Markdown cleaning",
  "2 Chapter-aware chunking",
  "3 Chunk title assignment",
  "4 Single-chunk knowledge + questions",
  "5 Cross-chunk pairing, knowledge + questions",
  "6 Question classification and basic statistics",
  "7 Answer generation",
  "8 Thinking generation",
  "9 Thinking format check",
  "10 Final QA length statistics",
];

function help() {
  const taskList = Object.keys(TASK_TYPES).map((t) => `  ${t}`).join("\n");
  process.stdout.write(`earth-corpus-langraphy ${pkg.version} — LangGraph.js scientific corpus workflow

Usage:
  node src/cli.js --mode full --input <markdown|folder> --output-root <dir> [options]
  node src/cli.js --mode stage --run-id <id> --input <markdown|folder> --output-root <dir> --from-step <n> [--to-step <n>]
  node src/cli.js --mode resume --run-id <id> --input <markdown|folder> --output-root <dir>
  node src/cli.js --mode task --run-id <id> --input <markdown|folder> --output-root <dir> --node <taskType> [--task-id <id>]
  node src/cli.js --mode inspect --run-id <id> --input <markdown|folder> --output-root <dir>
  node src/cli.js --list-models [--config <file>] [--workspace-root <dir>]

Workflow steps:
${STEP_NAMES.map((s) => `  ${s}`).join("\n")}

Task types:
${taskList}

Common options:
  --config <file.json>          Run config; CLI flags take precedence.
  --run-id <id>                 Required for stage/resume/task/inspect; optional for full.
  --output-root <dir>           User output root (contains <BookName>/ folders).
  --input <file-or-folder>      Repeatable. Markdown files or folders.
  --from-step <1..10>           First step for stage mode.
  --to-step <1..10>             Last step for stage mode (default 10).
  --stage <n|a-b>               Shorthand for --from-step/--to-step.
  --node <taskType>             Task type for task mode.
  --task-id <id>                Repeatable; restrict task mode to specific task ids.
  --override <kind>=<file>      Replace intermediate artifact records (chunks, knowledge, questions, answers).
  --project <key>=<path>        Project path override (repeatable).
  --model <role>=<model-key>    Model-role assignment (repeatable).
  --taxonomy <file>             Taxonomy JSON path.
  --prompts-dir <dir>           Prompt override directory.
  --chunk-size / --max-chunk-size / --min-chunk-size <n>
  --knowledge-point-interval <n>
  --concurrency <n>
  --temperature <n>
  --create-missing-book-dirs    Create missing <BookName>/ folders instead of erroring.
  --force                       Ignore caches and force task handlers to recompute.
  --json                        Print machine-readable summary to stdout; logs to stderr.
  --list-models                 List discovered models and assignments (redacted).
  --workspace-root <dir>        Workspace containing sibling projects.
  --help, -h                    Show help.
  --version                     Show versions.

Selected model roles:
  knowledgeGeneration, knowledgeValueJudge, knowledgeFormatJudge,
  questionGenerationBasic, questionGenerationSingle, questionValueJudge, questionFormatJudge,
  pairScreening, relationAnalysis, crossKnowledgeSynthesis, crossKnowledgeValueJudge,
  crossKnowledgeFormatJudge, crossQuestionGeneration, crossQuestionValueJudge, crossNecessityJudge,
  basicQuestionDedup, answerGeneration, answerValidation, thinkingGeneration, thinkingValidation,
  disciplineClassification

Examples:
  node src/cli.js --mode full --input "/data/Book_A.md" --input "/data/Book_B.md" --output-root "/d/try" --run-id run-001
  node src/cli.js --mode resume --run-id run-001 --input "/data/Book_A.md" --output-root "/d/try"
  node src/cli.js --mode stage --run-id run-001 --input "/data/Book_A.md" --output-root "/d/try" --from-step 7 --to-step 9
  node src/cli.js --mode task --run-id run-001 --input "/data/Book_A.md" --output-root "/d/try" --node answerQuestion --task-id "answer:Book_A::c1::w1::k1::q:single::a1"
  node src/cli.js --mode task --run-id run-001 --input "/data/Book_A.md" --output-root "/d/try" --node thinkingQuestion --task-id "thinking:..."
  node src/cli.js --mode resume --run-id run-001 --input "/data/Book_A.md" --output-root "/d/try" --override knowledge=edited-knowledge.jsonl
`);
}

function loadConfigFile(file) {
  const absolute = path.resolve(String(file));
  if (!fs.existsSync(absolute)) throw new Error(`Config file not found: ${absolute}`);
  const parsed = readJson(absolute, null);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(`Config file must contain a JSON object: ${absolute}`);
  return parsed;
}

function listModels(options, userConfig) {
  const defaults = readJsonIfExists(path.join(PIPELINE_ROOT, "config", "workflow-defaults.json")) || {};
  const modelsFile = readJsonIfExists(path.join(PIPELINE_ROOT, "config", "models.json")) || {};
  const assignmentsFile = readJsonIfExists(path.join(PIPELINE_ROOT, "config", "model-assignments.json")) || {};
  const models = {};
  for (const [key, m] of Object.entries({ ...(modelsFile.models || {}), ...((userConfig && userConfig.models && userConfig.models.models) || {}) })) {
    if (!m || typeof m !== "object") continue;
    models[key] = { ...m, key, source: "config" };
  }
  const stateFiles = [
    ...((userConfig && userConfig.models && userConfig.models.stateFiles) || []),
    ...((defaults.models && defaults.models.stateFiles) || []),
  ];
  for (const raw of [...new Set(stateFiles)]) {
    const file = path.isAbsolute(raw) ? raw : path.resolve(PIPELINE_ROOT, raw);
    if (!fs.existsSync(file)) continue;
    const state = readJsonIfExists(file);
    const settings = (state && (state.settings || state)) || {};
    const project = path.basename(path.dirname(path.dirname(file)));
    for (const [modelKey, m] of Object.entries(settings.models || {})) {
      if (!m || typeof m !== "object") continue;
      if (!m.endpoint && !m.modelId && !m.modelName) continue;
      const key = `${project}:${modelKey}`;
      if (models[key]) continue;
      models[key] = { ...m, key, source: "project-state", sourceProject: project };
    }
  }
  const assignments = {
    ...assignmentsFile,
    ...((userConfig && (userConfig.modelAssignments || userConfig.assignments)) || {}),
    ...(options.modelAssignments || {}),
  };
  const described = Object.values(models).map((m) => ({
    key: m.key,
    provider: m.provider || null,
    endpoint: m.endpoint || null,
    modelId: m.modelId || m.modelName || null,
    hasApiKey: !!m.apiKey,
    source: m.source || null,
    contextWindow: m.contextWindow || (defaults.models && defaults.models.contextWindow) || null,
  }));
  return { models: described, assignments };
}

function humanSummary(result) {
  const s = result.summary || result.snapshot || result;
  const lines = [];
  lines.push(`Run: ${s.runId || ""}`);
  lines.push(`Status: ${result.status || s.status || ""}`);
  if (result.invocation) lines.push(`Invocation: ${result.invocation.status} (active ${result.invocation.activeTasks || 0}, failed ${result.invocation.failedTasks || 0}, open ${result.invocation.openTasks || 0})`);
  const taskSummary = s.taskStatus || s.taskSummary;
  if (taskSummary) {
    lines.push(`Tasks: ${taskSummary.total} total · ${JSON.stringify(taskSummary.byStatus || {})}`);
  }
  if (s.books) {
    lines.push("Books:");
    for (const b of s.books) lines.push(`  - ${b.bookId}: ${b.inputPath} -> ${b.outputDir}`);
  }
  if (s.bookStatus) {
    lines.push("Book progress:");
    for (const [book, rec] of Object.entries(s.bookStatus)) {
      lines.push(`  - ${book}: ${rec.status} (${JSON.stringify(rec.byStatus || {})})`);
    }
  }
  const errors = s.errors || s.failedTasks || [];
  if (errors.length) {
    lines.push(`Errors / blocked tasks: ${errors.length}`);
    for (const e of errors.slice(0, 12)) lines.push(`  - ${e.type || "?"} ${e.taskId || ""}: ${e.message || e.status}`);
  }
  if (s.unresolvedPairs !== undefined && s.unresolvedPairs > 0) {
    lines.push(`Unresolved pairs: ${s.unresolvedPairs}`);
  }
  const artifactPaths = s.artifactPaths || (s.state && s.state.artifactPaths);
  if (artifactPaths) {
    lines.push(`Run state: ${artifactPaths.runStateFile}`);
    lines.push(`Run manifest: ${artifactPaths.manifestFile}`);
    lines.push(`Overall statistics: ${artifactPaths.overallStatistics}`);
  }
  if (s.fatalError) lines.push(`Fatal error: ${s.fatalError.message}`);
  if (s.statusMessage) lines.push(s.statusMessage);
  return lines.join("\n");
}

async function main() {
  let options;
  try {
    options = parseArgv(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`Argument error: ${error.message}\n`);
    return 2;
  }
  if (options.help) {
    help();
    return 0;
  }
  if (options.version) {
    let langgraph = null;
    try {
      langgraph = require("@langchain/langgraph/package.json").version;
    } catch {
      /* diagnostic only */
    }
    process.stdout.write(JSON.stringify({ name: pkg.name, version: pkg.version, node: process.version, langgraph }, null, 2) + "\n");
    return 0;
  }
  if (options.workspaceRoot) process.env.OCEAN_WORKSPACE_ROOT = path.resolve(process.cwd(), options.workspaceRoot);
  let userConfig = {};
  try {
    if (options.config) userConfig = loadConfigFile(options.config);
  } catch (error) {
    process.stderr.write(`Config error: ${error.message}\n`);
    return 2;
  }
  if (options.listModels) {
    const out = listModels(options, userConfig);
    if (options.json) process.stdout.write(JSON.stringify(out, null, 2) + "\n");
    else {
      process.stdout.write("Models (secrets redacted):\n");
      for (const m of out.models) {
        process.stdout.write(`  ${m.key}  endpoint=${m.endpoint || "—"}  model=${m.modelId || "—"}  key=${m.hasApiKey ? "yes" : "no"}  source=${m.source || "—"}\n`);
      }
      process.stdout.write("\nRole assignments:\n");
      for (const [role, value] of Object.entries(out.assignments)) process.stdout.write(`  ${role}: ${value}\n`);
    }
    return 0;
  }
  try {
    const result = await runWorkflow({ cliOptions: options, userConfig, quiet: false });
    if (options.json) process.stdout.write(JSON.stringify(result.summary || result, null, 2) + "\n");
    else process.stdout.write(humanSummary(result) + "\n");
    return result.exitCode;
  } catch (error) {
    if (options.json) process.stdout.write(JSON.stringify({ ok: false, error: error.message }, null, 2) + "\n");
    else process.stderr.write(`Workflow error: ${error.message}\n`);
    return 1;
  }
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error) => {
    process.stderr.write(`Fatal error: ${error.stack || error.message}\n`);
    process.exitCode = 1;
  });

module.exports = { main };

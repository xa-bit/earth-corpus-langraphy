"use strict";

const fs = require("fs");
const path = require("path");
const { StudioRequestSchema, normalizeStudioInput } = require("../workflow/engine/state");

const STUDIO_REQUEST_FILE = "studio-request.json";

function requestFromState(state) {
  const source = state || {};
  const request = {
    input: source.input,
    outputRoot: source.outputRoot,
    runId: source.runId,
    mode: source.mode || "full",
    selectedBooks: source.selectedBooks,
    fromStep: source.fromStep,
    toStep: source.toStep,
    taskTypes: source.taskTypes,
    taskIds: source.taskIds,
    concurrency: source.concurrency,
    modelAssignments: source.modelAssignments,
    promptsDir: source.promptsDir,
    promptOverrides: source.promptOverrides,
    taxonomy: source.taxonomy,
    chunk: source.chunk,
    knowledge: source.knowledge,
    retry: source.retry,
    force: source.force,
    createMissingBookDirs: source.createMissingBookDirs,
  };
  for (const key of Object.keys(request)) {
    if (request[key] === undefined) delete request[key];
  }
  return normalizeStudioInput(request);
}

function requestFromFile(runDir) {
  const file = path.join(runDir, STUDIO_REQUEST_FILE);
  if (!fs.existsSync(file)) return null;
  return normalizeStudioInput(JSON.parse(fs.readFileSync(file, "utf8")));
}

function writeRequestFile(runDir, request) {
  const file = path.join(runDir, STUDIO_REQUEST_FILE);
  fs.mkdirSync(runDir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(normalizeStudioInput(request), null, 2) + "\n", "utf8");
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    /* best effort on platforms without POSIX permissions */
  }
  return file;
}

/**
 * Convert a validated Studio request into the same (cliOptions, userConfig)
 * pair used by the CLI and Web service. No model credentials are included.
 */
function runOptionsFromRequest(request) {
  const parsed = normalizeStudioInput(request);
  const run = {};
  if (parsed.concurrency !== undefined) run.maxConcurrency = parsed.concurrency;
  if (parsed.force !== undefined) run.force = parsed.force;
  if (parsed.createMissingBookDirs !== undefined) run.createMissingBookDirs = parsed.createMissingBookDirs;
  if (parsed.retry?.maxTaskAttempts !== undefined) run.maxTaskAttempts = parsed.retry.maxTaskAttempts;
  if (parsed.retry?.maxValidationRetries !== undefined) {
    run.maxValidationRetries = parsed.retry.maxValidationRetries;
  }

  const knowledge = { ...(parsed.knowledge || {}) };
  if (parsed.retry?.knowledge !== undefined) knowledge.maxValidationRetries = parsed.retry.knowledge;
  const question = {};
  if (parsed.retry?.question !== undefined) question.maxValidationRetries = parsed.retry.question;
  const cross = {};
  if (parsed.retry?.cross !== undefined) cross.maxValidationRetries = parsed.retry.cross;
  const answer = {};
  if (parsed.retry?.answer !== undefined) answer.maxValidationRetries = parsed.retry.answer;
  const thinking = {};
  if (parsed.retry?.thinking !== undefined) thinking.maxValidationRetries = parsed.retry.thinking;

  const taxonomy =
    typeof parsed.taxonomy === "string"
      ? { path: parsed.taxonomy }
      : parsed.taxonomy
        ? { ...parsed.taxonomy }
        : undefined;
  if (taxonomy && taxonomy.contentTypes === undefined) delete taxonomy.contentTypes;

  const userConfig = {
    mode: parsed.mode,
    input: parsed.input,
    outputRoot: parsed.outputRoot,
    runId: parsed.runId,
    selectedBooks: parsed.selectedBooks,
    fromStep: parsed.fromStep,
    toStep: parsed.toStep,
    taskTypes: parsed.taskTypes,
    taskIds: parsed.taskIds,
    modelAssignments: parsed.modelAssignments,
    promptsDir: parsed.promptsDir,
    promptOverrides: parsed.promptOverrides,
    taxonomy,
    chunk: parsed.chunk,
    knowledge: Object.keys(knowledge).length ? knowledge : undefined,
    question: Object.keys(question).length ? question : undefined,
    cross: Object.keys(cross).length ? cross : undefined,
    answer: Object.keys(answer).length ? answer : undefined,
    thinking: Object.keys(thinking).length ? thinking : undefined,
    run: Object.keys(run).length ? run : undefined,
    force: parsed.force,
    createMissingBookDirs: parsed.createMissingBookDirs,
  };
  for (const key of Object.keys(userConfig)) {
    if (userConfig[key] === undefined) delete userConfig[key];
  }

  const cliOptions = {
    mode: parsed.mode,
    input: parsed.input,
    outputRoot: parsed.outputRoot,
    runId: parsed.runId,
    fromStep: parsed.fromStep,
    toStep: parsed.toStep,
    taskTypes: parsed.taskTypes,
    taskIds: parsed.taskIds,
    concurrency: parsed.concurrency,
    force: parsed.force,
    createMissingBookDirs: parsed.createMissingBookDirs,
    promptsDir: parsed.promptsDir,
    modelAssignments: parsed.modelAssignments,
  };
  for (const key of Object.keys(cliOptions)) {
    if (cliOptions[key] === undefined) delete cliOptions[key];
  }
  return { parsed, userConfig, cliOptions };
}

function assertValidInput(input) {
  return StudioRequestSchema.parse(input || {});
}

module.exports = {
  STUDIO_REQUEST_FILE,
  requestFromState,
  requestFromFile,
  writeRequestFile,
  runOptionsFromRequest,
  assertValidInput,
};

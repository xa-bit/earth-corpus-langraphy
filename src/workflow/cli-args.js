"use strict";

const VALUE_FLAGS = {
  "--mode": "mode",
  "--config": "config",
  "--output-root": "outputRoot",
  "--run-id": "runId",
  "--from-step": "fromStep",
  "--to-step": "toStep",
  "--stage": "stage",
  "--node": "node",
  "--task-id": "taskId",
  "--taxonomy": "taxonomy",
  "--prompts-dir": "promptsDir",
  "--chunk-size": "targetChunkSize",
  "--max-chunk-size": "maxChunkSize",
  "--min-chunk-size": "minChunkSize",
  "--chunk-size-unit": "chunkSizeUnit",
  "--knowledge-point-interval": "knowledgePointInterval",
  "--concurrency": "concurrency",
  "--temperature": "temperature",
  "--workspace-root": "workspaceRoot",
};

const MULTI_VALUE_FLAGS = {
  "--input": "input",
  "--model": "modelAssignments",
  "--project": "projectPaths",
  "--override": "artifactOverrides",
  "--task-id": "taskIds",
};

const BOOLEAN_FLAGS = {
  "--force": "force",
  "--json": "json",
  "--help": "help",
  "-h": "help",
  "--version": "version",
  "--list-models": "listModels",
  "--create-missing-book-dirs": "createMissingBookDirs",
};

function parseKeyValue(value, label) {
  const text = String(value ?? "");
  const idx = text.indexOf("=");
  if (idx <= 0) throw new Error(`${label} expects key=value, got: ${value}`);
  return [text.slice(0, idx).trim(), text.slice(idx + 1).trim()];
}

function parseArgv(argv) {
  const options = {
    input: [],
    modelAssignments: {},
    projectPaths: {},
    artifactOverrides: {},
    taskIds: [],
  };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("-")) {
      throw new Error(`Unexpected positional argument: ${token}. Use named flags; see --help.`);
    }
    const eq = token.indexOf("=");
    const flag = eq >= 0 ? token.slice(0, eq) : token;
    const inline = eq >= 0 ? token.slice(eq + 1) : undefined;

    if (BOOLEAN_FLAGS[flag]) {
      if (inline !== undefined) throw new Error(`Flag ${flag} does not take a value.`);
      options[BOOLEAN_FLAGS[flag]] = true;
      continue;
    }
    if (MULTI_VALUE_FLAGS[flag]) {
      const value = inline !== undefined ? inline : argv[++i];
      if (value === undefined) throw new Error(`Flag ${flag} requires a value.`);
      const target = MULTI_VALUE_FLAGS[flag];
      if (flag === "--input") options.input.push(value);
      else if (flag === "--task-id") options.taskIds.push(value);
      else {
        const [key, val] = parseKeyValue(value, flag);
        options[target][key] = val;
      }
      continue;
    }
    if (VALUE_FLAGS[flag]) {
      const value = inline !== undefined ? inline : argv[++i];
      if (value === undefined) throw new Error(`Flag ${flag} requires a value.`);
      options[VALUE_FLAGS[flag]] = value;
      continue;
    }
    throw new Error(`Unknown option: ${token}. See --help.`);
  }
  if (options.stage !== undefined) {
    const match = String(options.stage).trim().match(/^(\d+)(?:-(\d+))?$/);
    if (!match) throw new Error(`--stage expects a step number or range like 1-3, got: ${options.stage}`);
    options.fromStep = Number(match[1]);
    options.toStep = Number(match[2] || match[1]);
  }
  delete options.stage;
  if (!options.input.length) delete options.input;
  return options;
}

module.exports = { parseArgv };

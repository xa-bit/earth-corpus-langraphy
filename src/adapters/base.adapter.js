"use strict";

const fs = require("fs");
const path = require("path");
const { resolveProject, PIPELINE_ROOT } = require("../../config/projects");
const { runNodeScript, commandSummary, tail } = require("../utils/process-runner");
const { exists, countNonEmptyLines, ensureDir, discoverArtifacts, sanitizeFileStem } = require("../utils/files");

class AdapterError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = "AdapterError";
    this.code = options.code || "ADAPTER_ERROR";
    this.details = options.details || null;
  }
}

function requireInput(inputs, role) {
  const value = inputs?.[role];
  if (!value) {
    throw new AdapterError(`Missing required input artifact: ${role}`, {
      code: "MISSING_INPUT",
    });
  }
  if (!exists(value)) {
    throw new AdapterError(`Input artifact ${role} does not exist or is not a file: ${value}`, {
      code: "MISSING_INPUT",
    });
  }
  return path.resolve(value);
}

function optionalInput(inputs, role) {
  const value = inputs?.[role];
  if (!value) return null;
  if (!exists(value)) {
    throw new AdapterError(`Optional input artifact ${role} does not exist: ${value}`, {
      code: "MISSING_INPUT",
    });
  }
  return path.resolve(value);
}

function requireFile(file, label) {
  if (!exists(file)) {
    throw new AdapterError(`${label} was not produced: ${file}`, {
      code: "MISSING_OUTPUT",
      details: { file },
    });
  }
  return path.resolve(file);
}

function requireNonEmptyJsonl(file, label) {
  requireFile(file, label);
  const rows = countNonEmptyLines(file);
  if (rows === 0) {
    throw new AdapterError(`${label} is empty: ${file}`, {
      code: "EMPTY_OUTPUT",
      details: { file, rows },
    });
  }
  return { file: path.resolve(file), rows };
}

function requireJsonlFile(file, label) {
  return requireFile(file, label);
}

function projectFor(context, key) {
  const project = resolveProject(key, { projectPaths: context.projectPaths || {} });
  if (!project.exists) {
    throw new AdapterError(
      `Project "${project.logicalName}" not found at ${project.path}. ` +
        `Set projectPaths.${key} in a --config file or export ${project.envVar}.`,
      {
        code: "PROJECT_NOT_FOUND",
        details: { key, path: project.path, envVar: project.envVar },
      }
    );
  }
  return project;
}

function ensureScript(project, relativeScript) {
  const script = path.resolve(project.path, relativeScript);
  if (!exists(script)) {
    throw new AdapterError(
      `Project "${project.logicalName}" is missing entry script ${relativeScript}: ${script}`,
      {
        code: "ENTRYPOINT_NOT_FOUND",
        details: { project: project.logicalName, path: project.path, script },
      }
    );
  }
  return script;
}

function helperScript(relativeHelper) {
  return path.resolve(PIPELINE_ROOT, relativeHelper);
}

function findSingleArtifact(root, key, label) {
  const discovery = discoverArtifacts(root);
  const candidates = discovery.ambiguous[key] || (discovery.artifacts[key] ? [discovery.artifacts[key]] : []);
  if (candidates.length === 1) return candidates[0];
  if (candidates.length > 1) {
    throw new AdapterError(
      `Multiple candidates for ${label} (${key}) under ${root}:\n${candidates
        .map((f) => `  - ${f}`)
        .join("\n")}`,
      { code: "AMBIGUOUS_OUTPUT", details: { key, candidates } }
    );
  }
  return null;
}

function logCommand(context, project, script, args) {
  const rel = path.relative(project.path, script) || path.basename(script);
  context.logger.info(`calling ${project.logicalName}: node ${rel} ${args.join(" ")}`);
}

async function runProjectScript(context, project, script, args, options = {}) {
  if (!exists(script)) {
    throw new AdapterError(`Script not found: ${script}`, { code: "ENTRYPOINT_NOT_FOUND" });
  }
  if (!options.quiet) logCommand(context, project, script, args);
  const result = await runNodeScript({
    script,
    args,
    cwd: options.cwd || project.path,
    env: options.env,
    onStdout: (line) => {
      if (options.quiet) return;
      context.logger.info(`[${project.logicalName}] ${line}`);
    },
    onStderr: (line) => {
      if (options.quiet) return;
      context.logger.warn(`[${project.logicalName}] ${line}`);
    },
  });
  if (result.exitCode !== 0) {
    throw new AdapterError(
      `${project.logicalName} exited with code ${result.exitCode}${result.signal ? ` (signal ${result.signal})` : ""}. ` +
        `stderr: ${tail(result.stderr, 4000) || "(empty)"}`,
      {
        code: "PROCESS_FAILED",
        details: {
          project: project.logicalName,
          script,
          args,
          exitCode: result.exitCode,
          signal: result.signal,
          stdoutTail: tail(result.stdout),
          stderrTail: tail(result.stderr),
        },
      }
    );
  }
  return result;
}

function commandsOf(results) {
  return (results || []).filter(Boolean).map(commandSummary);
}

function makeResult({
  adapter,
  artifacts,
  outputs,
  relatedArtifacts,
  commands,
  notes,
  stats,
  durationMs,
}) {
  return {
    adapter,
    artifacts: artifacts || {},
    outputs: outputs || Object.values(artifacts || {}).filter(Boolean),
    relatedArtifacts: relatedArtifacts || {},
    commands: commands || [],
    notes: notes || [],
    stats: stats || null,
    durationMs: durationMs || null,
  };
}

module.exports = {
  AdapterError,
  requireInput,
  optionalInput,
  requireFile,
  requireNonEmptyJsonl,
  requireJsonlFile,
  projectFor,
  ensureScript,
  helperScript,
  findSingleArtifact,
  runProjectScript,
  commandsOf,
  makeResult,
  ensureDir,
  sanitizeFileStem,
};

"use strict";

/**
 * Legacy project registry.
 *
 * The standalone scheduler-v2 workflow and the Web Control Center do not
 * import this file. It remains only for the optional legacy six-stage entry
 * point (`npm run legacy`) and its external-adapter tests.
 *
 * The six project names in the original task do not all exist as directories in
 * this workspace. Defaults below point at the closest existing project that
 * shares the required file contract, and every path can be overridden through
 * a pipeline config file or an environment variable.
 */

const fs = require("fs");
const path = require("path");

const PIPELINE_ROOT = path.resolve(__dirname, "..");
const DEFAULT_WORKSPACE_ROOT = path.resolve(PIPELINE_ROOT, "..");

function getWorkspaceRoot() {
  return path.resolve(process.env.OCEAN_WORKSPACE_ROOT || DEFAULT_WORKSPACE_ROOT);
}

const PROJECTS = {
  mdClean: {
    key: "mdClean",
    logicalName: "md-clean",
    stageId: "md-clean",
    defaultRelativePath: "md-clean-factual",
    envVar: "OCEAN_PROJECT_MD_CLEAN",
    script: "scripts/run-file.js",
    status: "connected",
    note:
      "Workspace has md-clean (journal-paper cleaner) and md-clean-factual (textbook cleaner). " +
      "The factual pipeline uses md-clean-factual because its <stem>-processed.md output is the confirmed input to md-chunks-factual.",
  },
  mdChunks: {
    key: "mdChunks",
    logicalName: "md-chunks",
    stageId: "md-chunks",
    defaultRelativePath: "md-chunks-factual",
    envVar: "OCEAN_PROJECT_MD_CHUNKS",
    script: "scripts/run-files.js",
    knowledgeScript: "scripts/run-knowledge.js",
    status: "connected",
    note:
      "Workspace has md-chunks-factual only. Its CLI supports chunking (<stem>-chunks.jsonl) and, " +
      "when --knowledge is requested or run-knowledge.js is called, scientific knowledge extraction (<stem>-knowledge.jsonl).",
  },
  knowledgeGroup: {
    key: "knowledgeGroup",
    logicalName: "chunks-knowledge-group",
    stageId: "knowledge-group",
    defaultRelativePath: "chunks-knowledge-groups",
    envVar: "OCEAN_PROJECT_KNOWLEDGE_GROUP",
    script: "scripts/run-knowledge-groups.js",
    status: "connected-with-contract-gap",
    note:
      "The adapter uses the confirmed CLI that emits groups.jsonl/relations.jsonl, which is what chunks-q-factual currently consumes. " +
      "The project's newer main flow (chunk-pairing + cross-chunk-synthesis -> qualified-knowledge.jsonl) is exposed by separate CLIs " +
      "but is not yet wired because chunks-q-factual has no confirmed consumer for that new format.",
  },
  qFactual: {
    key: "qFactual",
    logicalName: "chunks-q-factual",
    stageId: "qa-generation",
    defaultRelativePath: "chunks-q-factual",
    envVar: "OCEAN_PROJECT_Q_FACTUAL",
    script: "scripts/run-questions.js",
    status: "connected",
    note: "Single-document mode (Mode A) is wired. Cross-document Mode B is not wired in this first version.",
  },
  qa: {
    key: "qa",
    logicalName: "q-a",
    stageId: "answer-generation",
    defaultRelativePath: "q-a-factual",
    envVar: "OCEAN_PROJECT_QA",
    script: "scripts/run-files.js",
    status: "connected",
    note: "Workspace has q-a-factual only; its CLI consumes <stem>-q.jsonl and emits <stem>-qa.jsonl.",
  },
  qaThinking: {
    key: "qaThinking",
    logicalName: "qa-thinking",
    stageId: "qa-thinking",
    defaultRelativePath: "qa-r",
    envVar: "OCEAN_PROJECT_QA_THINKING",
    helper: "src/adapters/helpers/qa-r-runner.js",
    status: "connected-through-node-api",
    note:
      "No qa-thinking directory exists in the workspace. qa-r is the existing project that generates <think>...</think> thinking and " +
      "emits <stem>-qa-r.jsonl, so it is used by default. Its pipeline has no CLI; this adapter invokes its exported processFile() " +
      "through a small child-process helper.",
  },
};

function projectKeys() {
  return Object.keys(PROJECTS);
}

/**
 * Resolve one project's path.
 * Precedence: project overrides (config/CLI) > environment variable > default.
 * Relative paths are resolved against cwd; defaults are relative to workspace root.
 */
function resolveProject(key, options = {}) {
  const meta = PROJECTS[key];
  if (!meta) throw new Error(`Unknown project key: ${key}. Known keys: ${projectKeys().join(", ")}`);

  const overrides = options.projectPaths || {};
  let projectPath;
  if (overrides[key]) {
    projectPath = path.resolve(String(overrides[key]));
  } else if (process.env[meta.envVar]) {
    projectPath = path.resolve(process.env[meta.envVar]);
  } else {
    projectPath = path.resolve(getWorkspaceRoot(), meta.defaultRelativePath);
  }

  return {
    ...meta,
    path: projectPath,
    exists: fs.existsSync(projectPath),
  };
}

function describeProjects(options = {}) {
  return projectKeys().map((key) => {
    const p = resolveProject(key, options);
    return {
      key,
      logicalName: p.logicalName,
      stageId: p.stageId,
      path: p.path,
      exists: p.exists,
      status: p.status,
      envVar: p.envVar,
      note: p.note,
    };
  });
}

module.exports = {
  PIPELINE_ROOT,
  PROJECTS,
  projectKeys,
  getWorkspaceRoot,
  resolveProject,
  describeProjects,
};

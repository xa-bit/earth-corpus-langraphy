"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { PIPELINE_ROOT, getWorkspaceRoot } = require("../../config/projects");
const { projectKeys, resolveProject } = require("../../config/projects");
const { createBookSpace, createCrossBookSpace, ensureDir } = require("./paths");

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function readJsonIfExists(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function isPlainObject(v) {
  return v && typeof v === "object" && !Array.isArray(v);
}

function deepMerge(...parts) {
  const out = {};
  for (const part of parts) {
    if (!isPlainObject(part)) continue;
    for (const [k, v] of Object.entries(part)) {
      if (isPlainObject(v) && isPlainObject(out[k])) out[k] = deepMerge(out[k], v);
      else if (Array.isArray(v)) out[k] = v.slice();
      else out[k] = v;
    }
  }
  return out;
}

function resolveFromCwd(value) {
  return path.resolve(process.cwd(), String(value));
}

function resolveFromPipelineRoot(value) {
  return path.resolve(PIPELINE_ROOT, String(value));
}

function sha256(text) {
  return crypto.createHash("sha256").update(String(text)).digest("hex");
}

function sha256File(file) {
  return sha256(fs.readFileSync(file));
}

function expandInputSpec(spec, opts = {}) {
  if (spec == null || spec === "") return [];
  const list = Array.isArray(spec) ? spec : [spec];
  const files = [];
  for (const raw of list) {
    if (raw == null || raw === "") continue;
    const absolute = path.resolve(String(raw));
    if (!fs.existsSync(absolute)) throw new Error(`Input path not found: ${absolute}`);
    const stat = fs.statSync(absolute);
    if (stat.isFile()) {
      if (!/\.md$/i.test(absolute)) throw new Error(`Input file is not Markdown: ${absolute}`);
      files.push(absolute);
      continue;
    }
    if (!stat.isDirectory()) throw new Error(`Input path is not a file or directory: ${absolute}`);
    const stack = [absolute];
    while (stack.length) {
      const dir = stack.pop();
      let entries;
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (entry.isSymbolicLink()) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name.startsWith(".")) continue;
          if (/^langgraphy output$/i.test(entry.name)) continue;
          if (entry.name === "node_modules") continue;
          stack.push(full);
        } else if (entry.isFile() && /\.md$/i.test(entry.name)) {
          files.push(full);
        }
      }
    }
  }
  return [...new Set(files)].sort();
}

function resolveTaxonomyPath(value, isDefault) {
  if (!value) return null;
  return isDefault ? resolveFromPipelineRoot(value) : resolveFromCwd(value);
}

function loadPromptOverrides(promptsDir) {
  if (!promptsDir || !fs.existsSync(promptsDir)) return {};
  const out = {};
  for (const entry of fs.readdirSync(promptsDir)) {
    if (!/\.md$/i.test(entry)) continue;
    const key = entry.replace(/\.md$/i, "");
    out[key] = fs.readFileSync(path.join(promptsDir, entry), "utf8");
  }
  return out;
}

function loadTaxonomySync({ taxonomyPath, contentTypesPath, validateFn }) {
  if (!taxonomyPath || !fs.existsSync(taxonomyPath)) {
    throw new Error(`Taxonomy file not found: ${taxonomyPath}`);
  }
  const taxonomy = readJson(taxonomyPath);
  if (validateFn) {
    const v = validateFn(taxonomy);
    if (!v.ok) {
      throw new Error(`Invalid taxonomy ${taxonomyPath}: ${v.errors.join("; ")}`);
    }
  }
  const contentTypes = contentTypesPath && fs.existsSync(contentTypesPath) ? readJson(contentTypesPath) : null;
  return { taxonomy, contentTypes };
}

function resolveProjectRoots(projectPaths) {
  const roots = {};
  const known = new Set(projectKeys());
  const defaults = {
    mdClean: "md-clean-factual",
    mdChunks: "md-chunks-factual",
    knowledgeGroup: "chunks-knowledge-groups",
    qFactual: "chunks-q-factual",
    qa: "q-a-factual",
    qaThinking: "qa-r",
    qaStats: "qa-stats",
    wikiQa: "wiki-qa",
  };
  const workspaceRoot = getWorkspaceRoot();
  for (const [key, def] of Object.entries(defaults)) {
    if (known.has(key)) {
      roots[key] = resolveProject(key, { projectPaths }).path;
    } else {
      roots[key] = projectPaths && projectPaths[key]
        ? path.resolve(projectPaths[key])
        : path.resolve(workspaceRoot, def);
    }
  }
  return roots;
}

function resolveBookSpaces({ inputFiles, outputRoot, runId, createMissingBookDirs }) {
  const seen = new Map();
  const spaces = [];
  for (const file of inputFiles) {
    const stem = path.basename(file).replace(/\.md$/i, "");
    if (!stem) throw new Error(`Cannot derive book name from input: ${file}`);
    if (seen.has(stem)) {
      throw new Error(`Duplicate book name "${stem}" from inputs:\n  - ${seen.get(stem)}\n  - ${file}`);
    }
    const bookDir = path.join(outputRoot, stem);
    const expected = path.join(bookDir, "langgraphy output");
    if (!fs.existsSync(bookDir)) {
      if (!createMissingBookDirs) {
        const candidates = fs.existsSync(outputRoot)
          ? fs
              .readdirSync(outputRoot, { withFileTypes: true })
              .filter((e) => e.isDirectory() && e.name.toLowerCase() === stem.toLowerCase())
              .map((e) => path.join(outputRoot, e.name))
          : [];
        throw new Error(
          `Book directory not found for "${stem}": expected ${bookDir}.` +
            (candidates.length ? ` Case-insensitive candidates: ${candidates.join(", ")}` : "") +
            ` Create it explicitly or set run.createMissingBookDirs=true.`
        );
      }
      ensureDir(bookDir);
    }
    if (!fs.statSync(bookDir).isDirectory()) {
      throw new Error(`Book path is not a directory: ${bookDir}`);
    }
    ensureDir(expected);
    const space = createBookSpace({ bookId: stem, inputPath: file, bookDir, outputDir: expected });
    space.runId = runId;
    spaces.push(space);
    seen.set(stem, file);
  }
  const crossBookDir = path.join(outputRoot, "cross-book");
  const crossOutput = path.join(crossBookDir, "langgraphy output");
  ensureDir(crossOutput);
  const crossSpace = createCrossBookSpace({ outputDir: crossOutput });
  crossSpace.runId = runId;
  return { spaces, crossSpace };
}

/**
 * Resolve the run configuration. `cliOptions` come from src/workflow/cli-args.js.
 */
function resolveWorkflowConfig({ cliOptions = {}, userConfig = {} } = {}) {
  const defaultsFile = path.join(PIPELINE_ROOT, "config", "workflow-defaults.json");
  const defaults = readJson(defaultsFile);
  const pipelineConfig = deepMerge(defaults, userConfig || {});

  // CLI overrides for scalar/high-value options.
  const cfg = deepMerge(pipelineConfig, {
    run: {
      ...(cliOptions.runId ? { runId: cliOptions.runId } : {}),
      ...(cliOptions.concurrency ? { maxConcurrency: Number(cliOptions.concurrency) } : {}),
      ...(cliOptions.force !== undefined ? { force: cliOptions.force === true } : {}),
      ...(cliOptions.createMissingBookDirs !== undefined
        ? { createMissingBookDirs: cliOptions.createMissingBookDirs === true }
        : {}),
    },
    chunk: {
      ...(cliOptions.targetChunkSize ? { targetChunkSize: Number(cliOptions.targetChunkSize) } : {}),
      ...(cliOptions.maxChunkSize ? { maxChunkSize: Number(cliOptions.maxChunkSize) } : {}),
      ...(cliOptions.minChunkSize ? { minChunkSize: Number(cliOptions.minChunkSize) } : {}),
      ...(cliOptions.chunkSizeUnit ? { chunkSizeUnit: cliOptions.chunkSizeUnit } : {}),
    },
    knowledge: {
      ...(cliOptions.knowledgePointInterval
        ? { knowledgePointInterval: Number(cliOptions.knowledgePointInterval) }
        : {}),
    },
    text: {
      ...(cliOptions.temperature !== undefined ? { temperature: Number(cliOptions.temperature) } : {}),
    },
  });

  // CLI option overrides for paths/inputs.
  const inputSpec =
    cliOptions.input !== undefined
      ? cliOptions.input
      : cfg.input !== undefined
        ? cfg.input
        : cfg.inputs;
  const outputRoot = path.resolve(
    String(cliOptions.outputRoot || cfg.outputRoot || "")
  );
  if (!cliOptions.outputRoot && !cfg.outputRoot) {
    throw new Error("An output root is required (--output-root or outputRoot in config).");
  }
  if (!inputSpec) throw new Error("At least one input Markdown file or folder is required (--input or input in config).");

  const runId = String(cliOptions.runId || userConfig.runId || cfg.run?.runId || makeRunId());
  if (!/^[A-Za-z0-9._-]+$/.test(runId)) {
    throw new Error(`Invalid runId "${runId}". Use letters, digits, dot, underscore or hyphen only.`);
  }
  const inputFiles = expandInputSpec(inputSpec);
  if (!inputFiles.length) throw new Error("No Markdown files found in the input specification.");
  ensureDir(outputRoot);

  const projectPaths = {
    ...(cfg.projectPaths || {}),
  };
  // CLI --project overrides.
  for (const [key, value] of Object.entries(cliOptions.projectPaths || {})) {
    projectPaths[key] = resolveFromCwd(value);
  }
  const projectRoots = resolveProjectRoots(projectPaths);

  const defaultModels = readJsonIfExists(path.join(PIPELINE_ROOT, "config", "models.json")) || {};
  const defaultAssignments =
    readJsonIfExists(path.join(PIPELINE_ROOT, "config", "model-assignments.json")) || {};

  const modelConfig = deepMerge(
    {
      discoverFromProjectState: cfg.models?.discoverFromProjectState !== false,
      stateFiles: cfg.models?.stateFiles || [],
      contextWindow: cfg.models?.contextWindow || cfg.text?.contextWindow || 128000,
      maxOutputTokens: cfg.models?.maxOutputTokens || cfg.text?.maxOutputTokens || 8192,
      models: {},
    },
    defaultModels,
    cfg.models && isPlainObject(cfg.models) ? cfg.models : {}
  );
  const models = {
    ...(modelConfig.models || {}),
  };

  // Auto-discover existing project model settings. Secrets remain in memory only.
  if (modelConfig.discoverFromProjectState !== false) {
    for (const raw of cfg.models?.stateFiles || defaultModels.stateFiles || []) {
      const statePath = path.isAbsolute(raw) ? raw : path.resolve(PIPELINE_ROOT, raw);
      if (!fs.existsSync(statePath)) continue;
      let state;
      try {
        state = readJson(statePath);
      } catch {
        continue;
      }
      const settings = state.settings || state || {};
      const projectName = path.basename(path.dirname(path.dirname(statePath))) || "project";
      for (const [modelKey, m] of Object.entries(settings.models || {})) {
        if (!isPlainObject(m)) continue;
        if (!m.endpoint && !m.modelId && !m.modelName) continue;
        const key = `${projectName}:${modelKey}`;
        if (models[key]) continue;
        models[key] = {
          ...m,
          key,
          source: "project-state",
          sourceProject: projectName,
          contextWindow: m.contextWindow || modelConfig.contextWindow,
          maxOutputTokens: m.maxOutputTokens || m.maxTokens || modelConfig.maxOutputTokens,
          supportsJson: m.supportsJson !== false,
        };
      }
    }
  }
  // Config models may use apiKeyEnv.
  for (const [key, m] of Object.entries(models)) {
    if (!isPlainObject(m)) continue;
    if (m.apiKeyEnv && !m.apiKey && process.env[m.apiKeyEnv]) m.apiKey = process.env[m.apiKeyEnv];
    m.key = key;
    if (m.contextWindow == null) m.contextWindow = modelConfig.contextWindow;
    if (m.maxOutputTokens == null) m.maxOutputTokens = m.maxTokens || modelConfig.maxOutputTokens;
    if (m.supportsJson == null) m.supportsJson = true;
    if (m.source == null) m.source = "config";
  }

  const assignments = deepMerge(defaultAssignments, cfg.modelAssignments || {});
  // CLI --model role=key
  for (const [role, value] of Object.entries(cliOptions.modelAssignments || {})) {
    assignments[role] = value;
  }

  const taxonomyDefault = pipelineConfig.taxonomy || {};
  const userTaxonomyPath = (userConfig.taxonomy && userConfig.taxonomy.path) || userConfig.taxonomyPath;
  const userContentTypesPath = userConfig.taxonomy && userConfig.taxonomy.contentTypes;
  const taxonomyPath = resolveTaxonomyPath(
    cliOptions.taxonomy || userTaxonomyPath || taxonomyDefault.path,
    !cliOptions.taxonomy && !userTaxonomyPath
  );
  const contentTypesPath = resolveTaxonomyPath(
    userContentTypesPath || taxonomyDefault.contentTypes,
    !userContentTypesPath
  );

  const defaultPromptsDir = path.join(PIPELINE_ROOT, "config", "prompts");
  const promptsDir = cliOptions.promptsDir
    ? resolveFromCwd(cliOptions.promptsDir)
    : cfg.promptsDir
      ? resolveFromCwd(cfg.promptsDir)
      : null;
  const promptOverrides = {
    ...loadPromptOverrides(defaultPromptsDir),
    ...(promptsDir ? loadPromptOverrides(promptsDir) : {}),
  };

  const { spaces, crossSpace } = resolveBookSpaces({
    inputFiles,
    outputRoot,
    runId,
    createMissingBookDirs: cfg.run?.createMissingBookDirs === true || cliOptions.createMissingBookDirs === true,
  });

  const runDir = ensureDir(path.join(outputRoot, ".langgraphy", "runs", runId));
  const selectedBooks = spaces.map((s) => s.id);

  return {
    pipelineRoot: PIPELINE_ROOT,
    workspaceRoot: getWorkspaceRoot(),
    projectRoots,
    projectPaths,
    config: cfg,
    runId,
    mode: cliOptions.mode || cfg.mode || "full",
    outputRoot,
    runDir,
    spaces,
    crossSpace,
    selectedBooks,
    inputFiles,
    models,
    assignments,
    modelRegistry: {
      models,
      assignments,
    },
    promptOverrides,
    promptsDir,
    taxonomy: {
      path: taxonomyPath,
      contentTypesPath,
      version: null,
    },
    paths: {
      runDir,
      tasksFile: path.join(runDir, "tasks.json"),
      manifestFile: path.join(runDir, "manifest.json"),
      runStateFile: path.join(runDir, "run-state.json"),
      lockFile: path.join(runDir, "run.lock"),
      overallStatistics: path.join(outputRoot, "overall-statistics.md"),
      overallStatisticsJson: path.join(outputRoot, "overall-statistics.json"),
      overallStatisticsSvg: path.join(outputRoot, "overall-statistics.svg"),
    },
  };
}

function makeRunId() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `run-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(
    d.getMinutes()
  )}${pad(d.getSeconds())}-${Math.random().toString(36).slice(2, 6)}`;
}

module.exports = {
  PIPELINE_ROOT,
  deepMerge,
  readJson,
  readJsonIfExists,
  sha256,
  sha256File,
  expandInputSpec,
  resolveWorkflowConfig,
  resolveFromCwd,
  resolveFromPipelineRoot,
  loadTaxonomySync,
};

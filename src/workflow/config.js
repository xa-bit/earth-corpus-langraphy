"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { createBookSpace, createCrossBookSpace, ensureDir } = require("./paths");
const {
  bookOutputDir,
  runsDir,
  crossBookOutputDir,
  overallStatisticsPath,
} = require("./workspace");

const PIPELINE_ROOT = path.resolve(__dirname, "..", "..");

function getDataDir() {
  return path.resolve(process.env.ECL_DATA_DIR || path.join(PIPELINE_ROOT, "data"));
}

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

    // Book-local input mode: the raw Markdown lives directly in each book
    // folder. Prefer <folder>/<folder>.md so sibling outputs and old previews
    // under the same tree can never become workflow inputs.
    const namedBookMd = path.join(absolute, `${path.basename(absolute)}.md`);
    if (fs.existsSync(namedBookMd) && fs.statSync(namedBookMd).isFile()) {
      files.push(namedBookMd);
      continue;
    }
    const rawChildren = [];
    for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name.startsWith(".") || entry.name === "node_modules") continue;
      const childDir = path.join(absolute, entry.name);
      const childRaw = path.join(childDir, `${entry.name}.md`);
      if (fs.existsSync(childRaw) && fs.statSync(childRaw).isFile()) rawChildren.push(childRaw);
    }
    if (rawChildren.length) {
      files.push(...rawChildren);
      continue;
    }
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
          if (/^(?:earth corpus graphy|langgraphy output)$/i.test(entry.name)) continue;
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

function resolveBookSpaces({ inputFiles, outputRoot, runId, createMissingBookDirs, dryRun = false }) {
  const seen = new Map();
  const spaces = [];
  for (const file of inputFiles) {
    const stem = path.basename(file).replace(/\.md$/i, "");
    if (!stem) throw new Error(`Cannot derive book name from input: ${file}`);
    if (seen.has(stem)) {
      throw new Error(`Duplicate book name "${stem}" from inputs:\n  - ${seen.get(stem)}\n  - ${file}`);
    }
    const bookDir = path.join(outputRoot, stem);
    const expected = bookOutputDir(bookDir);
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
      if (!dryRun) ensureDir(bookDir);
    }
    if (fs.existsSync(bookDir) && !fs.statSync(bookDir).isDirectory()) {
      throw new Error(`Book path is not a directory: ${bookDir}`);
    }
    if (!dryRun) ensureDir(expected);
    const space = createBookSpace({ bookId: stem, inputPath: file, bookDir, outputDir: expected });
    space.runId = runId;
    spaces.push(space);
    seen.set(stem, file);
  }
  const crossOutput = crossBookOutputDir(outputRoot);
  if (!dryRun) ensureDir(crossOutput);
  const crossSpace = createCrossBookSpace({ outputDir: crossOutput });
  crossSpace.runId = runId;
  return { spaces, crossSpace };
}

/**
 * Resolve the run configuration. `cliOptions` come from src/workflow/cli-args.js.
 */
function resolveWorkflowConfig({ cliOptions = {}, userConfig = {}, dryRun = false } = {}) {
  const defaultsFile = path.join(PIPELINE_ROOT, "config", "workflow-defaults.json");
  const defaults = readJson(defaultsFile);
  const dataDir = getDataDir();
  const localSettings = readJsonIfExists(path.join(dataDir, "settings.local.json")) || {};
  const pipelineConfig = deepMerge(defaults, localSettings, userConfig || {});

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
  let inputFiles = expandInputSpec(inputSpec);
  if (!inputFiles.length) throw new Error("No Markdown files found in the input specification.");
  const selectedBookSpec = cfg.selectedBooks;
  if (Array.isArray(selectedBookSpec) && selectedBookSpec.length) {
    const wanted = new Set(selectedBookSpec.map((bookId) => String(bookId)));
    const available = new Map(
      inputFiles.map((file) => [path.basename(file).replace(/\.md$/i, ""), file])
    );
    const missing = [...wanted].filter((bookId) => !available.has(bookId));
    if (missing.length) {
      throw new Error(
        `selectedBooks not found in input: ${missing.join(", ")}. Available: ${[...available.keys()].join(", ")}`
      );
    }
    inputFiles = inputFiles.filter((file) => wanted.has(path.basename(file).replace(/\.md$/i, "")));
  }
  if (!dryRun) ensureDir(outputRoot);

  const baseModels = readJsonIfExists(path.join(PIPELINE_ROOT, "config", "models.json")) || {};
  const localModels = readJsonIfExists(path.join(dataDir, "models.local.json")) || {};
  const defaultAssignments =
    readJsonIfExists(path.join(PIPELINE_ROOT, "config", "model-assignments.json")) || {};
  const localAssignments = readJsonIfExists(path.join(dataDir, "model-assignments.local.json")) || {};
  const modelConfig = deepMerge(
    {
      contextWindow: cfg.models?.contextWindow || cfg.text?.contextWindow || 128000,
      maxOutputTokens: cfg.models?.maxOutputTokens || cfg.text?.maxOutputTokens || 8192,
      models: {},
      default: null,
    },
    baseModels,
    localModels,
    cfg.models && isPlainObject(cfg.models) ? cfg.models : {}
  );
  const models = {
    ...(modelConfig.models || {}),
  };
  // Config models may use apiKeyEnv.
  for (const [key, m] of Object.entries(models)) {
    if (!isPlainObject(m)) continue;
    if (m.apiKeyEnv && !m.apiKey && process.env[m.apiKeyEnv]) m.apiKey = process.env[m.apiKeyEnv];
    m.key = key;
    if (m.source == null) m.source = localModels.models && localModels.models[key] ? "local" : "config";
    if (m.contextWindow == null) m.contextWindow = modelConfig.contextWindow;
    if (m.maxOutputTokens == null) m.maxOutputTokens = m.maxTokens || modelConfig.maxOutputTokens;
    if (m.supportsJson == null) m.supportsJson = true;
  }
  const defaultModel = modelConfig.default && models[modelConfig.default] ? modelConfig.default : null;

  const assignments = deepMerge(defaultAssignments, localAssignments, cfg.modelAssignments || {});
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
  const localPromptsDir = path.join(dataDir, "prompts");
  const promptsDir = cliOptions.promptsDir
    ? resolveFromCwd(cliOptions.promptsDir)
    : cfg.promptsDir
      ? resolveFromCwd(cfg.promptsDir)
      : null;
  const promptOverrides = {
    ...loadPromptOverrides(defaultPromptsDir),
    ...loadPromptOverrides(localPromptsDir),
    ...(promptsDir ? loadPromptOverrides(promptsDir) : {}),
    ...(isPlainObject(cfg.promptOverrides) ? cfg.promptOverrides : {}),
  };

  const { spaces, crossSpace } = resolveBookSpaces({
    inputFiles,
    outputRoot,
    runId,
    createMissingBookDirs: cfg.run?.createMissingBookDirs === true || cliOptions.createMissingBookDirs === true,
    dryRun,
  });

  const runDir = dryRun ? path.join(runsDir(outputRoot), runId) : ensureDir(path.join(runsDir(outputRoot), runId));
  const selectedBooks = spaces.map((s) => s.id);

  return {
    pipelineRoot: PIPELINE_ROOT,
    dataDir,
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
    defaultModel,
    modelRegistry: {
      models,
      assignments,
      defaultModel,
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
      overallStatistics: overallStatisticsPath(outputRoot, "md"),
      overallStatisticsJson: overallStatisticsPath(outputRoot, "json"),
      overallStatisticsSvg: overallStatisticsPath(outputRoot, "svg"),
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
  getDataDir,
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

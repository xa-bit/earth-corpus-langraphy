"use strict";

const path = require("path");
const fs = require("fs");
const {
  getStageById,
  getExternalRequirements,
  getExternalInputs,
  ARTIFACTS,
} = require("../../config/pipeline");
const {
  discoverArtifacts,
  inferArtifactKey,
  exists,
  isDir,
  ensureDir,
  copyFileEnsuringDir,
} = require("../utils/files");

class InputResolutionError extends Error {
  constructor(message) {
    super(message);
    this.name = "InputResolutionError";
    this.code = "INPUT_RESOLUTION_ERROR";
  }
}

function emptyDiscovery() {
  return { artifacts: {}, ambiguous: {}, scannedFiles: 0 };
}

/**
 * Resolve artifacts from an explicit file/directory input.
 *
 * - A recognized file is assigned to its inferred artifact role.
 * - A generic Markdown file is assigned to the entry stage's primary role
 *   (raw input for md-clean, cleaned Markdown for md-chunks).
 * - Sibling files in the same directory are scanned so a single file can
 *   bring alongside its required chunks/knowledge siblings.
 *
 * Only ambiguous keys that are actually external inputs of the selected stage
 * range are fatal; unrelated ambiguity is reported as warnings.
 */
function resolveExplicitInput({ inputPath, stageIds, mode }) {
  if (!inputPath) {
    return { artifacts: {}, ambiguous: {}, warnings: [], entryStageId: stageIds[0] };
  }
  const absolute = path.resolve(inputPath);
  if (!fs.existsSync(absolute)) {
    throw new InputResolutionError(`Input path does not exist: ${absolute}`);
  }

  const entryStageId = stageIds[0];
  const entryStage = getStageById(entryStageId);
  const stat = fs.statSync(absolute);
  let discovery;
  let explicitKey = null;
  if (stat.isFile()) {
    explicitKey = inferArtifactKey(absolute);
    // Scan the parent for sibling artifacts (chunks + knowledge, q + refs, ...).
    discovery = discoverArtifacts(path.dirname(absolute));
    if (explicitKey) {
      discovery.artifacts[explicitKey] = absolute;
      delete discovery.ambiguous[explicitKey];
    } else if (mode !== "full") {
      // A generic filename is assigned to the entry stage's primary input role.
      const role = entryStage.primaryInput;
      discovery.artifacts[role] = absolute;
      delete discovery.ambiguous[role];
    }
  } else if (stat.isDirectory()) {
    discovery = discoverArtifacts(absolute);
  } else {
    throw new InputResolutionError(`Input path is neither a file nor a directory: ${absolute}`);
  }

  if (mode === "full") {
    return { ...discovery, warnings: [], entryStageId };
  }

  // For the md-chunks entry stage, a raw generic Markdown file is treated as
  // already-clean input because the caller explicitly skipped md-clean.
  if (entryStageId === "md-chunks" && discovery.artifacts.inputMarkdown && !discovery.artifacts.cleanedMarkdown) {
    discovery.artifacts.cleanedMarkdown = discovery.artifacts.inputMarkdown;
  }

  const externalKeys = new Set(getExternalInputs(stageIds));
  const fatalAmbiguities = Object.entries(discovery.ambiguous).filter(([key]) =>
    externalKeys.has(key)
  );
  if (fatalAmbiguities.length) {
    const lines = fatalAmbiguities.map(
      ([key, files]) =>
        `  - ${key} (${ARTIFACTS[key]?.label || key}):\n${files
          .map((f) => `      ${f}`)
          .join("\n")}`
    );
    throw new InputResolutionError(
      `Ambiguous input artifacts for stage range ${stageIds.join(" -> ")}. ` +
        `Pass --input-artifact <role>=<file> to choose explicitly:\n${lines.join("\n")}`
    );
  }

  const warnings = Object.entries(discovery.ambiguous)
    .filter(([key]) => !externalKeys.has(key))
    .map(
      ([key, files]) =>
        `Ignored ambiguous ${key} candidates because the selected range does not consume it as an external input: ${files.join(", ")}`
    );

  const ignored = { ...discovery.ambiguous };
  for (const key of Object.keys(ignored)) delete ignored[key];
  return {
    artifacts: discovery.artifacts,
    ambiguous: {},
    warnings,
    entryStageId,
    scannedFiles: discovery.scannedFiles,
  };
}

/**
 * Apply explicit --input-artifact overrides. Values must be existing files.
 */
function applyArtifactOverrides(artifacts, overrides) {
  const next = { ...artifacts };
  for (const [rawKey, rawPath] of Object.entries(overrides || {})) {
    const key = String(rawKey || "").trim();
    if (!ARTIFACTS[key]) {
      throw new InputResolutionError(
        `Unknown artifact key "${key}". Known keys: ${Object.keys(ARTIFACTS).join(", ")}`
      );
    }
    const file = path.resolve(String(rawPath || ""));
    if (!exists(file)) {
      throw new InputResolutionError(`Artifact override ${key} does not exist or is not a file: ${file}`);
    }
    next[key] = file;
  }
  return next;
}

function missingExternalInputs(artifacts, stageIds) {
  return getExternalRequirements(stageIds).filter((key) => !artifacts[key]);
}

function checkExternalInputs(artifacts, stageIds) {
  const missing = missingExternalInputs(artifacts, stageIds);
  if (missing.length) {
    const lines = missing.map((key) => `  - ${key}: ${ARTIFACTS[key]?.description || ""}`);
    throw new InputResolutionError(
      `Missing required inputs for stage range ${stageIds.join(" -> ")}:\n${lines.join("\n")}\n` +
        `Provide them with --input <file-or-directory>, --input-artifact <role>=<file>, or --run-id <existing-run>.`
    );
  }
}

function validateArtifactFiles(artifacts) {
  for (const [key, file] of Object.entries(artifacts || {})) {
    if (!file) continue;
    if (!exists(file)) {
      throw new InputResolutionError(`Artifact ${key} points to a missing file: ${file}`);
    }
  }
}

function finalizeOutput({ source, outputDir }) {
  if (!source) throw new InputResolutionError("Cannot finalize: finalQA artifact is missing");
  if (!exists(source)) throw new InputResolutionError(`Cannot finalize: final QA file is missing: ${source}`);
  ensureDir(outputDir);
  const target = path.join(outputDir, path.basename(source));
  if (path.resolve(source) !== path.resolve(target)) {
    copyFileEnsuringDir(source, target);
  }
  return target;
}

module.exports = {
  InputResolutionError,
  emptyDiscovery,
  resolveExplicitInput,
  applyArtifactOverrides,
  missingExternalInputs,
  checkExternalInputs,
  validateArtifactFiles,
  finalizeOutput,
};

"use strict";

const fs = require("fs");
const path = require("path");
const {
  STAGES,
  getStageById,
  createInitialStageStatus,
  getStageIds,
} = require("../../config/pipeline");
const { ensureDir, readJson, writeJson, appendLine, fileInfo } = require("../utils/files");

function nowIso() {
  return new Date().toISOString();
}

function sanitizeRunId(runId) {
  const value = String(runId || "").trim();
  if (!value || !/^[A-Za-z0-9._-]+$/.test(value)) {
    throw new Error(
      `Invalid run id "${runId}". Use letters, digits, dot, underscore or hyphen only.`
    );
  }
  return value;
}

function createRunState({ runId, runDir, outputDir, mode }) {
  return {
    schemaVersion: 1,
    tool: "earth-corpus-langraphy",
    runId,
    status: "created",
    mode: mode || "full",
    createdAt: nowIso(),
    updatedAt: nowIso(),
    runDir,
    outputDir,
    inputMarkdown: null,
    artifacts: {},
    stageStatus: createInitialStageStatus(),
    overrides: {},
    errors: [],
    currentStage: null,
    invocations: [],
    lastInvocation: null,
    finalOutput: null,
  };
}

class RunManager {
  constructor({ runId, runsDir, mode, outputDir }) {
    this.runId = sanitizeRunId(runId);
    this.runsDir = path.resolve(runsDir);
    this.runDir = path.join(this.runsDir, this.runId);
    this.statePath = path.join(this.runDir, "run-state.json");
    this.logsDir = path.join(this.runDir, "logs");
    this.logFile = path.join(this.logsDir, "pipeline.log");
    ensureDir(this.runDir);
    ensureDir(this.logsDir);

    if (fs.existsSync(this.statePath)) {
      this.state = readJson(this.statePath);
      if (!this.state.stageStatus) this.state.stageStatus = createInitialStageStatus();
      if (!this.state.artifacts) this.state.artifacts = {};
      if (!this.state.errors) this.state.errors = [];
      if (!this.state.invocations) this.state.invocations = [];
      if (outputDir) this.state.outputDir = path.resolve(outputDir);
    } else {
      this.state = createRunState({
        runId: this.runId,
        runDir: this.runDir,
        outputDir: path.resolve(outputDir || path.join(this.runDir, "final")),
        mode,
      });
    }
    this.state.runDir = this.runDir;
    this.state.runId = this.runId;
    if (!this.state.outputDir) this.state.outputDir = path.join(this.runDir, "final");
    this.save();
  }

  save() {
    this.state.updatedAt = nowIso();
    writeJson(this.statePath, this.state);
  }

  log(message) {
    appendLine(this.logFile, `${nowIso()} ${message}`);
  }

  stageDir(stageId) {
    const stage = getStageById(stageId);
    return path.join(this.runDir, stage.dir);
  }

  relativeToRun(file) {
    const rel = path.relative(this.runDir, file);
    return rel && !rel.startsWith("..") ? rel.split(path.sep).join("/") : file;
  }

  beginInvocation({ mode, stageIds, from, to, force, stageOptions }) {
    const startedAt = nowIso();
    this.state.mode = mode;
    this.state.status = "running";
    this.state.errors = [];
    this.state.currentStage = null;
    this.state.lastInvocation = {
      mode,
      from: from || stageIds[0],
      to: to || stageIds[stageIds.length - 1],
      stageIds: [...stageIds],
      force: force === true,
      startedAt,
      finishedAt: null,
      status: "running",
      error: null,
      stageOptions: stageOptions || {},
    };
    this.save();
  }

  /**
   * Rerunning a stage invalidates that stage's outputs and everything
   * downstream. Earlier artifacts remain available as inputs.
   */
  invalidateFrom(stageId, reason) {
    const first = getStageById(stageId);
    const invalidated = [];
    for (const stage of STAGES) {
      if (stage.order < first.order) continue;
      const removed = [];
      for (const artifact of stage.outputs) {
        if (Object.prototype.hasOwnProperty.call(this.state.artifacts, artifact)) {
          delete this.state.artifacts[artifact];
          removed.push(artifact);
        }
      }
      this.state.stageStatus[stage.id] = {
        status: "pending",
        invalidatedAt: nowIso(),
        invalidatedReason: reason || `rerun from ${stageId}`,
      };
      invalidated.push({ stageId: stage.id, removedArtifacts: removed });
    }
    this.save();
    return invalidated;
  }

  writeStageInputManifest(stageId, { inputs, overrides, invocationStartedAt }) {
    const stage = getStageById(stageId);
    const dir = this.stageDir(stageId);
    ensureDir(dir);
    const manifest = {
      runId: this.runId,
      stageId,
      stageTitle: stage.title,
      startedAt: invocationStartedAt || nowIso(),
      inputs: Object.fromEntries(
        Object.entries(inputs).map(([role, file]) => [role, fileInfo(file)])
      ),
      overrides: overrides || {},
      note: "Large JSONL/Markdown data remains on disk; this manifest records input paths only.",
    };
    writeJson(path.join(dir, "input-manifest.json"), manifest);
    return manifest;
  }

  markStageRunning(stageId, { startedAt, inputs }) {
    const stage = getStageById(stageId);
    this.state.currentStage = stageId;
    this.state.stageStatus[stageId] = {
      status: "running",
      title: stage.title,
      startedAt: startedAt || nowIso(),
      inputRoles: Object.keys(inputs || {}),
      inputPaths: inputs || {},
    };
    this.save();
  }

  markStageSuccess(stageId, { startedAt, finishedAt, inputs, result }) {
    const stage = getStageById(stageId);
    const artifacts = result.artifacts || {};
    for (const [key, value] of Object.entries(artifacts)) {
      if (value) this.state.artifacts[key] = value;
    }
    const record = {
      status: "success",
      title: stage.title,
      startedAt,
      finishedAt: finishedAt || nowIso(),
      durationMs: result.durationMs || null,
      inputRoles: Object.keys(inputs || {}),
      inputPaths: inputs || {},
      artifactPaths: artifacts,
      outputs: result.outputs || Object.values(artifacts).filter(Boolean),
      relatedArtifacts: result.relatedArtifacts || {},
      commands: result.commands || [],
      notes: result.notes || [],
      stats: result.stats || null,
      error: null,
    };
    this.state.stageStatus[stageId] = record;
    this.state.currentStage = stageId;
    this.save();
    writeJson(path.join(this.stageDir(stageId), "stage-result.json"), record);
    return record;
  }

  markStageFailure(stageId, { startedAt, inputs, error }) {
    const stage = getStageById(stageId);
    const finishedAt = nowIso();
    const record = {
      status: "failed",
      title: stage.title,
      startedAt,
      finishedAt,
      durationMs: startedAt ? Math.max(0, Date.parse(finishedAt) - Date.parse(startedAt)) : null,
      inputRoles: Object.keys(inputs || {}),
      inputPaths: inputs || {},
      error: {
        message: error.message || String(error),
        code: error.code || null,
        details: error.details || null,
        stack: error.stack || null,
      },
    };
    this.state.stageStatus[stageId] = record;
    this.state.currentStage = stageId;
    this.state.errors.push({
      stageId,
      message: record.error.message,
      code: record.error.code || null,
      at: finishedAt,
    });
    this.save();
    writeJson(path.join(this.stageDir(stageId), "stage-result.json"), record);
    return record;
  }

  setFinalOutput({ source, target }) {
    this.state.finalOutput = {
      source,
      target,
      copiedAt: nowIso(),
    };
    this.save();
  }

  computeStatus() {
    const ids = getStageIds();
    const failed = ids.some((id) => this.state.stageStatus[id]?.status === "failed");
    if (failed) return "failed";
    const allSuccess = ids.every((id) => this.state.stageStatus[id]?.status === "success");
    return allSuccess ? "completed" : "partial";
  }

  finishInvocation({ status, error }) {
    const finishedAt = nowIso();
    const finalStatus = status || this.computeStatus();
    this.state.status = finalStatus;
    if (this.state.lastInvocation) {
      this.state.lastInvocation.finishedAt = finishedAt;
      this.state.lastInvocation.status = finalStatus;
      this.state.lastInvocation.error = error
        ? { message: error.message, stageId: error.stageId || null, code: error.code || null }
        : null;
      this.state.invocations.push({
        ...this.state.lastInvocation,
      });
    }
    this.save();
  }
}

module.exports = { RunManager, sanitizeRunId, createRunState };

"use strict";

const { getStageById } = require("../../config/pipeline");
const { AdapterError } = require("../adapters/base.adapter");
const { exists } = require("../utils/files");

class StageExecutionError extends Error {
  constructor(stageId, message, cause) {
    super(message);
    this.name = "StageExecutionError";
    this.stageId = stageId;
    this.code = cause?.code || "STAGE_FAILED";
    this.cause = cause;
    if (cause?.details) this.details = cause.details;
  }
}

/**
 * Build a LangGraph node from a stage definition and an adapter factory.
 * The node records execution in the file-based run state BEFORE returning to
 * the graph, and throws on failure so downstream nodes never execute.
 */
function createStageNode({ stageId, adapterFactory, context }) {
  const stage = getStageById(stageId);
  const stageLogger = context.logger.withStage(stageId);
  const adapter = adapterFactory({ ...context, logger: stageLogger });

  return async function stageNode(state) {
    const startedAt = new Date().toISOString();
    const inputs = {};
    for (const role of stage.inputs) {
      if (state.artifacts?.[role]) inputs[role] = state.artifacts[role];
      else if (role === "inputMarkdown" && state.inputMarkdown) inputs[role] = state.inputMarkdown;
    }

    const missing = stage.requiredInputs.filter((role) => !inputs[role]);
    if (missing.length) {
      const error = new AdapterError(
        `Stage ${stageId} is missing required input(s): ${missing.join(", ")}`,
        { code: "MISSING_INPUT", details: { stageId, missing } }
      );
      context.runManager.markStageFailure(stageId, { startedAt, inputs, error });
      stageLogger.error(error.message);
      throw new StageExecutionError(stageId, error.message, error);
    }

    const stageDir = context.runManager.stageDir(stageId);
    context.runManager.writeStageInputManifest(stageId, {
      inputs,
      overrides: state.overrides || {},
      invocationStartedAt: startedAt,
    });
    context.runManager.markStageRunning(stageId, { startedAt, inputs });
    stageLogger.info(
      `starting — inputs: ${Object.entries(inputs)
        .map(([role, file]) => `${role}=${file}`)
        .join(", ")}`
    );

    try {
      const result = await adapter.run({
        inputs,
        stageDir,
        runId: state.runId,
        stageOptions: context.stageOptions?.[stageId] || {},
      });
      for (const [key, file] of Object.entries(result.artifacts || {})) {
        if (!file || !exists(file)) {
          throw new AdapterError(
            `Stage ${stageId} reported success but artifact ${key} is missing: ${file}`,
            { code: "MISSING_OUTPUT", details: { stageId, key, file } }
          );
        }
      }
      const missingDeclared = (stage.outputs || []).filter(
        (key) => !result.artifacts?.[key]
      );
      if (missingDeclared.length) {
        result.notes = [
          ...(result.notes || []),
          `declared outputs not produced by this invocation: ${missingDeclared.join(", ")}`,
        ];
        result.stats = {
          ...(result.stats || {}),
          missingDeclaredOutputs: missingDeclared,
        };
        stageLogger.warn(
          `declared outputs not produced by this invocation: ${missingDeclared.join(", ")}`
        );
      }
      const finishedAt = new Date().toISOString();
      const record = context.runManager.markStageSuccess(stageId, {
        startedAt,
        finishedAt,
        inputs,
        result,
      });
      stageLogger.success(
        `success — ${Object.entries(result.artifacts || {})
          .map(([key, file]) => `${key}=${file}`)
          .join(", ")}`
      );
      return {
        currentStage: stageId,
        artifacts: result.artifacts || {},
        stageStatus: { [stageId]: record },
      };
    } catch (error) {
      context.runManager.markStageFailure(stageId, { startedAt, inputs, error });
      stageLogger.error(`failed — ${error.message}`);
      throw new StageExecutionError(stageId, `Stage ${stageId} failed: ${error.message}`, error);
    }
  };
}

module.exports = { createStageNode, StageExecutionError };

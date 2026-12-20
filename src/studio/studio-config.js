"use strict";

const fs = require("fs");
const path = require("path");
const { StudioInput } = require("../workflow/engine/state");
const { WorkflowState } = require("../workflow/engine/state");

const STUDIO_GRAPH_ID = "scheduler";
const STUDIO_GRAPH_DESCRIPTION =
  "Earth Corpus LangGraphy scheduler-v2: real Coordinator, prep/knowledge/question/cross/qa workers and Finalize, with dynamic Send task dispatch.";

function runStatePath(outputRoot, runId) {
  return path.join(path.resolve(outputRoot), ".langgraphy", "runs", String(runId), "run-state.json");
}

function readRunState(outputRoot, runId) {
  if (!outputRoot || !runId) return null;
  try {
    return JSON.parse(fs.readFileSync(runStatePath(outputRoot, runId), "utf8"));
  } catch {
    return null;
  }
}

function isInterruptedRunState(runState) {
  if (!runState) return false;
  if (runState.status === "running") return true;
  if (runState.status === "paused" && runState.phase === "running") return true;
  return false;
}

const studioGraphOptions = {
  stateSchema: WorkflowState,
  inputSchema: StudioInput,
  checkpointer: false,
  name: "earth-corpus-scheduler",
  description: STUDIO_GRAPH_DESCRIPTION,
};

module.exports = {
  STUDIO_GRAPH_ID,
  STUDIO_GRAPH_DESCRIPTION,
  studioGraphOptions,
  runStatePath,
  readRunState,
  isInterruptedRunState,
};

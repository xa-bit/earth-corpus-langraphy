"use strict";

const { Annotation } = require("@langchain/langgraph");
const { createInitialStageStatus } = require("../../config/pipeline");

function mergeObject(left, right) {
  return { ...(left || {}), ...(right || {}) };
}

function concat(left, right) {
  return [...(left || []), ...(right || [])];
}

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

/**
 * Shared LangGraph state. Large Markdown/JSONL payloads stay on disk; state
 * carries paths, stage status, and small metadata only.
 */
const WorkflowState = Annotation.Root({
  runId: Annotation,
  mode: Annotation,
  runDir: Annotation,
  outputDir: Annotation,
  force: Annotation,
  inputMarkdown: Annotation,
  currentStage: Annotation,
  artifacts: Annotation({
    reducer: mergeObject,
    default: () => ({}),
  }),
  stageStatus: Annotation({
    reducer: mergeObject,
    default: () => ({}),
  }),
  overrides: Annotation({
    reducer: mergeObject,
    default: () => ({}),
  }),
  errors: Annotation({
    reducer: concat,
    default: () => [],
  }),
});

function createInitialWorkflowState({
  runId,
  mode,
  runDir,
  outputDir,
  force = false,
  inputMarkdown = null,
  artifacts = {},
  stageStatus = null,
  overrides = {},
  errors = [],
}) {
  return {
    runId,
    mode,
    runDir,
    outputDir,
    force,
    inputMarkdown: inputMarkdown || artifacts.inputMarkdown || null,
    currentStage: null,
    artifacts: { ...artifacts },
    stageStatus: cloneJson(stageStatus || createInitialStageStatus()),
    overrides: { ...overrides },
    errors: [...errors],
  };
}

module.exports = { WorkflowState, createInitialWorkflowState };

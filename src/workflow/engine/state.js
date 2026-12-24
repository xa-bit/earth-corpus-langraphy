"use strict";

const { StateSchema, ReducedValue } = require("@langchain/langgraph");
const { z } = require("zod");

function mergeObject(left, right) {
  return { ...(left || {}), ...(right || {}) };
}

// Shared workflow-state channels. Every value must remain JSON-serializable
// and secret-free because state is persisted between graph steps.
const workflowFields = {
  runId: z.string().optional(),
  runConfig: z.any().optional(),
  selectedBooks: z.array(z.string()).optional(),
  inputFiles: z.array(z.string()).optional(),
  bookStatus: new ReducedValue(z.record(z.string(), z.any()).default({}), { reducer: mergeObject }),
  chunkIndex: z.any().optional(),
  pairIndex: z.any().optional(),
  knowledgeIndex: z.any().optional(),
  questionIndex: z.any().optional(),
  artifactPaths: z.any().optional(),
  taskStatus: z.any().optional(),
  stageStatus: z.any().optional(),
  retryState: z.any().optional(),
  modelAssignments: new ReducedValue(z.record(z.string(), z.any()).default({}), { reducer: mergeObject }),
  statistics: z.any().optional(),
  errors: new ReducedValue(z.array(z.any()).default([]), {
    reducer: (current, next) => next || current || [],
  }),
  phase: z.string().optional(),
  status: z.string().optional(),
  invocation: z.any().optional(),
  runtimeKey: z.string().optional(),
  lastTask: new ReducedValue(z.any().optional(), { reducer: (current, next) => next }),
  pendingSends: z
    .array(
      z.object({
        // New task-node graph uses `node` (a task type). `worker` remains
        // accepted only so old checkpoints do not fail schema parsing.
        node: z.string().optional(),
        worker: z.string().optional(),
        taskId: z.string(),
      })
    )
    .optional(),
  finalizeNext: z.boolean().optional(),
};

// Input channels shared by the local CLI and Web scheduler. They remain
// permissive because CLI/Web validation happens in the workflow options layer.
const inputStateFields = {
  input: z.union([z.string(), z.array(z.string())]).optional(),
  outputRoot: z.string().optional(),
  mode: z.string().optional(),
  selectedBooks: z.array(z.string()).optional(),
  fromStep: z.number().optional(),
  toStep: z.number().optional(),
  taskTypes: z.array(z.string()).optional(),
  taskIds: z.array(z.string()).optional(),
  concurrency: z.number().optional(),
  promptsDir: z.string().optional(),
  promptOverrides: z.record(z.string(), z.string()).optional(),
  taxonomy: z.any().optional(),
  chunk: z.any().optional(),
  knowledge: z.any().optional(),
  retry: z.any().optional(),
  force: z.boolean().optional(),
  createMissingBookDirs: z.boolean().optional(),
};

const WorkflowState = new StateSchema({
  ...workflowFields,
  ...inputStateFields,
});

module.exports = {
  WorkflowState,
  workflowFields,
};

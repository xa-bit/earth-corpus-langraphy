"use strict";

const fs = require("fs");
const path = require("path");
const { StateSchema, ReducedValue } = require("@langchain/langgraph");
const { z } = require("zod");
const { TASK_TYPES } = require("./task-types");

/**
 * Optional machine-local Studio input defaults.
 *
 * The hosted Studio input form initializes empty and does not render JSON
 * schema defaults. However, defaults on the graph's input schema are applied
 * when a run is submitted with omitted fields. That makes it possible to keep
 * previous-project paths/settings locally and submit the Studio form directly.
 * The file is under the gitignored data directory so it never becomes shared
 * repository configuration. Set ECL_STUDIO_DEFAULTS_FILE=0 to disable it.
 */
function loadStudioInputDefaults() {
  const explicit = process.env.ECL_STUDIO_DEFAULTS_FILE;
  if (explicit === "0" || explicit === "false") return {};
  const file = explicit
    ? path.resolve(explicit)
    : path.join(
        path.resolve(process.env.ECL_DATA_DIR || path.join(__dirname, "..", "..", "..", "data")),
        "studio-defaults.local.json"
      );
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed;
  } catch {
    return {};
  }
}

function mergeObject(left, right) {
  return { ...(left || {}), ...(right || {}) };
}

// Shared workflow-state channels. These are also the channels that Studio
// checkpoints, so every value must remain JSON-serializable and secret-free.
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

const modeSchema = z.enum(["full", "resume", "stage", "task"]);
const taskTypeSchema = z.enum(Object.keys(TASK_TYPES));

const chunkInputSchema = z
  .object({
    targetChunkSize: z.number().int().positive().optional(),
    maxChunkSize: z.number().int().positive().optional(),
    minChunkSize: z.number().int().positive().optional(),
    chunkSizeUnit: z.string().optional(),
    allowCrossSmallChapters: z.boolean().optional(),
    allowCrossLargeChapters: z.boolean().optional(),
    preserveChapterStructure: z.boolean().optional(),
  })
  .partial();

const knowledgeInputSchema = z
  .object({
    knowledgePointInterval: z.number().int().positive().optional(),
    windowOverlapParagraphs: z.number().int().min(0).optional(),
    maxWindowsPerChunk: z.number().int().min(0).optional(),
    valueCheck: z.boolean().optional(),
    formatCheck: z.boolean().optional(),
    strictCoverage: z.boolean().optional(),
    maxValidationRetries: z.number().int().min(0).max(10).nullable().optional(),
  })
  .partial();

const retryInputSchema = z
  .object({
    maxTaskAttempts: z.number().int().min(1).max(10).optional(),
    maxValidationRetries: z.number().int().min(0).max(10).nullable().optional(),
    knowledge: z.number().int().min(0).max(10).nullable().optional(),
    question: z.number().int().min(0).max(10).nullable().optional(),
    cross: z.number().int().min(0).max(10).nullable().optional(),
    answer: z.number().int().min(0).max(10).nullable().optional(),
    thinking: z.number().int().min(0).max(10).nullable().optional(),
  })
  .partial();

const taxonomyInputSchema = z.union([
  z.string().min(1),
  z.object({
    path: z.string().min(1),
    contentTypes: z.string().min(1).optional(),
  }),
]);

// Studio-facing input schema. It is deliberately flat so Studio can render and
// validate the required fields. Credentials and model API keys are not part of
// this schema; models are resolved from local registry/environment.
const studioInputFields = {
  input: z
    .union([z.string().min(1), z.array(z.string().min(1)).min(1)])
    .describe("Input Markdown file(s) or directories. A directory is scanned recursively for .md files."),
  outputRoot: z.string().min(1).describe("Writable output root. Each book uses <outputRoot>/<bookId>/."),
  runId: z
    .string()
    .regex(/^[A-Za-z0-9._-]+$/, "Use letters, digits, dot, underscore or hyphen only.")
    .optional()
    .describe("Run identifier. Reuse an existing run to inspect/resume; omit to generate one."),
  mode: modeSchema
    .default("full")
    .describe("full=new/continue run, resume=existing run, stage=step range, task=selected task types/IDs."),
  selectedBooks: z.array(z.string().min(1)).optional().describe("Optional book IDs to keep from the input expansion."),
  fromStep: z.number().int().min(1).max(10).optional().describe("First workflow step for stage mode (1-10)."),
  toStep: z.number().int().min(1).max(10).optional().describe("Last workflow step for stage mode (1-10)."),
  taskTypes: z.array(taskTypeSchema).optional().describe("Task types used by task mode."),
  taskIds: z.array(z.string().min(1)).optional().describe("Task IDs used by task mode."),
  concurrency: z.number().int().min(1).max(64).optional().describe("Maximum global task concurrency."),
  modelAssignments: z
    .record(z.string(), z.string())
    .optional()
    .describe("Role-to-model-key assignments. Model credentials are never part of the input."),
  promptsDir: z.string().optional().describe("Optional local directory containing prompt override Markdown files."),
  promptOverrides: z
    .record(z.string(), z.string())
    .optional()
    .describe("Optional inline prompt overrides keyed by prompt id. Do not put secrets in prompts."),
  taxonomy: taxonomyInputSchema
    .optional()
    .describe("Taxonomy JSON path, or {path, contentTypes}. Defaults to data/taxonomy."),
  chunk: chunkInputSchema.optional().describe("Chunking parameters for steps 1-3."),
  knowledge: knowledgeInputSchema.optional().describe("Knowledge extraction and validation parameters."),
  retry: retryInputSchema
    .optional()
    .describe("Retry settings. Section values map to per-step maxValidationRetries."),
  force: z.boolean().optional().describe("Bypass the per-run LLM cache (recompute expensive calls)."),
  createMissingBookDirs: z.boolean().optional().describe("Create missing <outputRoot>/<bookId>/ directories."),
};

const studioInputDefaults = loadStudioInputDefaults();
const appliedStudioDefaults = new Set();
for (const [key, value] of Object.entries(studioInputDefaults)) {
  if (!Object.prototype.hasOwnProperty.call(studioInputFields, key)) continue;
  const schema = studioInputFields[key];
  // Ignore malformed local defaults rather than breaking the Studio graph.
  if (schema.safeParse(value).success) {
    studioInputFields[key] = schema.default(value);
    appliedStudioDefaults.add(key);
  }
}
const studioRequiredFields = ["input", "outputRoot"].filter(
  (key) => !appliedStudioDefaults.has(key)
);

// State channels must be permissive: the CLI/Web scheduler does not require
// Studio-only input fields. The StudioInput schema above is used for validation
// and for Studio's input form.
const studioStateFields = {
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
  ...studioStateFields,
});

class StudioInputSchema extends StateSchema {
  getInputJsonSchema() {
    const schema = super.getInputJsonSchema();
    // StateSchema's update schema intentionally makes all fields optional.
    // Studio's input form is a new-run request. Keep input/outputRoot required
    // unless a local defaults file supplies both, in which case an empty form
    // submission is intentional and the defaults are applied by the schema.
    schema.required = [...studioRequiredFields];
    return schema;
  }
}

const StudioInput = new StudioInputSchema(studioInputFields);
const StudioRequestSchema = z.object(studioInputFields).strict();

function normalizeStudioInput(input) {
  const parsed = StudioRequestSchema.parse(input || {});
  const mode = parsed.mode || "full";
  if (mode === "stage") {
    if (parsed.fromStep === undefined) {
      throw new Error("Studio stage mode requires fromStep (and optionally toStep).");
    }
    const toStep = parsed.toStep ?? parsed.fromStep;
    if (toStep < parsed.fromStep) {
      throw new Error("Studio toStep must be greater than or equal to fromStep.");
    }
    parsed.toStep = toStep;
  }
  if (mode === "task" && !(parsed.taskTypes && parsed.taskTypes.length) && !(parsed.taskIds && parsed.taskIds.length)) {
    throw new Error("Studio task mode requires taskTypes and/or taskIds.");
  }
  if (mode !== "stage" && (parsed.fromStep !== undefined || parsed.toStep !== undefined)) {
    throw new Error("fromStep/toStep are only valid in stage mode.");
  }
  return parsed;
}

module.exports = {
  WorkflowState,
  StudioInput,
  StudioRequestSchema,
  normalizeStudioInput,
  workflowFields,
  studioInputFields,
  studioRequiredFields,
};

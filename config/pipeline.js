"use strict";

/**
 * Canonical stage list, artifact keys, and file-name conventions.
 *
 * Stage ids are the CLI-facing names. Node ids are kept identical so that
 * "--node answer-generation" is unambiguous.
 */

const STAGES = [
  {
    id: "md-clean",
    order: 1,
    title: "Markdown 清理",
    project: "mdClean",
    adapter: "mdClean",
    dir: "01-md-clean",
    node: "md-clean",
    inputs: ["inputMarkdown"],
    requiredInputs: ["inputMarkdown"],
    optionalInputs: [],
    outputs: ["cleanedMarkdown"],
    primaryInput: "inputMarkdown",
    description: "把原始 Converted Markdown 交给 md-clean，得到规范化 Markdown。",
  },
  {
    id: "md-chunks",
    order: 2,
    title: "切分与知识提取",
    project: "mdChunks",
    adapter: "mdChunks",
    dir: "02-md-chunks",
    node: "md-chunks",
    inputs: ["cleanedMarkdown"],
    requiredInputs: ["cleanedMarkdown"],
    optionalInputs: [],
    outputs: ["chunks", "knowledge"],
    primaryInput: "cleanedMarkdown",
    description: "调用 md-chunks 生成 chunks，并调用知识提取生成 knowledge 文件。",
  },
  {
    id: "knowledge-group",
    order: 3,
    title: "知识群构建",
    project: "knowledgeGroup",
    adapter: "knowledgeGroup",
    dir: "03-knowledge-group",
    node: "knowledge-group",
    inputs: ["knowledge"],
    requiredInputs: ["knowledge"],
    optionalInputs: [],
    outputs: ["knowledgeGroups", "relations"],
    primaryInput: "knowledge",
    description: "调用 chunks-knowledge-groups 的 groups.jsonl 兼容流程，生成知识群与关系。",
  },
  {
    id: "qa-generation",
    order: 4,
    title: "QA 问题生成",
    project: "qFactual",
    adapter: "qFactual",
    dir: "04-qa-generation",
    node: "qa-generation",
    inputs: ["chunks", "knowledge", "knowledgeGroups", "relations"],
    requiredInputs: ["chunks", "knowledge"],
    optionalInputs: ["knowledgeGroups", "relations"],
    outputs: ["questions"],
    primaryInput: "knowledge",
    description: "调用 chunks-q-factual 生成 Individual 与知识群问题。",
  },
  {
    id: "answer-generation",
    order: 5,
    title: "答案生成",
    project: "qa",
    adapter: "qa",
    dir: "05-qa-answer",
    node: "answer-generation",
    inputs: ["questions"],
    requiredInputs: ["questions"],
    optionalInputs: [],
    outputs: ["answers"],
    primaryInput: "questions",
    description: "调用 q-a 根据问题与原文块生成答案。",
  },
  {
    id: "qa-thinking",
    order: 6,
    title: "Thinking 生成",
    project: "qaThinking",
    adapter: "qaThinking",
    dir: "06-qa-thinking",
    node: "qa-thinking",
    inputs: ["answers", "questions"],
    requiredInputs: ["answers"],
    optionalInputs: ["questions"],
    outputs: ["finalQA"],
    primaryInput: "answers",
    description: "调用 QA-R 三阶段 thinking 流水线，输出带 <think> 标签的 QA。",
  },
];

const STAGE_BY_ID = new Map(STAGES.map((s) => [s.id, s]));

const ARTIFACT_ORDER = [
  "finalQA",
  "answers",
  "questions",
  "knowledgeGroups",
  "relations",
  "knowledge",
  "chunks",
  "cleanedMarkdown",
  "inputMarkdown",
];

/**
 * Filename patterns used by the file-based artifact discovery. These patterns
 * mirror the existing projects' established naming contracts.
 */
const ARTIFACTS = {
  inputMarkdown: {
    label: "原始 Markdown",
    description: "用户提供的 Converted Markdown；完整模式下必须显式给出。",
    include: [/\.md$/i],
    exclude: [/-chunks\.md$/i, /-processed\.md$/i],
  },
  cleanedMarkdown: {
    label: "清洗后 Markdown",
    description: "md-clean 产物，通常为 <stem>-processed.md。",
    include: [/-processed\.md$/i],
    exclude: [/-chunks\.md$/i],
  },
  chunks: {
    label: "Chunks JSONL",
    description: "md-chunks 产物，通常为 <stem>-chunks.jsonl。",
    include: [/-chunks\.jsonl$/i],
    exclude: [],
  },
  knowledge: {
    label: "Knowledge JSONL",
    description: "md-chunks 知识提取产物，通常为 <stem>-knowledge.jsonl。",
    include: [/-knowledge\.jsonl$/i],
    exclude: [/-chunk-knowledge\.jsonl$/i, /-q-knowledge\.jsonl$/i, /^qualified-knowledge\.jsonl$/i],
  },
  knowledgeGroups: {
    label: "知识群 JSONL",
    description: "chunks-knowledge-groups 的兼容模式产物 groups.jsonl。",
    include: [/^groups\.jsonl$/i, /-groups\.jsonl$/i],
    exclude: [],
  },
  relations: {
    label: "知识关系 JSONL",
    description: "chunks-knowledge-groups 的兼容模式产物 relations.jsonl。",
    include: [/^relations\.jsonl$/i, /-relations\.jsonl$/i],
    exclude: [],
  },
  questions: {
    label: "问题 JSONL",
    description: "chunks-q-factual 产物，通常为 <run>-q.jsonl（不含 -q-all / -q-plan 等辅助文件）。",
    include: [/-q\.jsonl$/i],
    exclude: [/-q-all\.jsonl$/i, /-q-plan\.jsonl$/i],
  },
  answers: {
    label: "答案 JSONL",
    description: "q-a-factual 产物，通常为 <stem>-qa.jsonl。",
    include: [/-qa\.jsonl$/i],
    exclude: [/-qa-r\.jsonl$/i, /-final-qa\.jsonl$/i, /-qa-compare\.jsonl$/i],
  },
  finalQA: {
    label: "最终 QA JSONL",
    description: "qa-thinking 产物；优先使用 -final-qa.jsonl，否则使用原始 -qa-r.jsonl。",
    include: [/-final-qa\.jsonl$/i, /-qa-r\.jsonl$/i],
    exclude: [],
  },
};

const ARTIFACT_DISCOVERY_ORDER = [
  "inputMarkdown",
  "cleanedMarkdown",
  "chunks",
  "knowledge",
  "knowledgeGroups",
  "relations",
  "questions",
  "answers",
  "finalQA",
];

function getStageById(id) {
  const stage = STAGE_BY_ID.get(id);
  if (!stage) {
    throw new Error(`Unknown stage: ${id}. Known stages: ${STAGES.map((s) => s.id).join(", ")}`);
  }
  return stage;
}

function getStageIds() {
  return STAGES.map((s) => s.id);
}

function getStageRange(fromId, toId) {
  const from = getStageById(fromId);
  const to = getStageById(toId);
  if (from.order > to.order) {
    throw new Error(`Invalid stage range: --from ${fromId} is after --to ${toId}`);
  }
  return STAGES.filter((s) => s.order >= from.order && s.order <= to.order).map((s) => s.id);
}

/**
 * Inputs that must already exist before the selected stage range can start.
 * An input is external when no earlier stage in the range produces it.
 */
function getExternalRequirements(stageIds) {
  const produced = new Set();
  const required = new Set();
  for (const id of stageIds) {
    const stage = getStageById(id);
    for (const key of stage.requiredInputs) {
      if (!produced.has(key)) required.add(key);
    }
    for (const key of stage.outputs) produced.add(key);
  }
  return [...required];
}

/**
 * All existing inputs (required and optional) that must come from outside the
 * selected range. Used for ambiguity detection during file discovery.
 */
function getExternalInputs(stageIds) {
  const produced = new Set();
  const external = new Set();
  for (const id of stageIds) {
    const stage = getStageById(id);
    for (const key of [...stage.requiredInputs, ...stage.optionalInputs]) {
      if (!produced.has(key)) external.add(key);
    }
    for (const key of stage.outputs) produced.add(key);
  }
  return [...external];
}

function stageOutputArtifacts(stage) {
  return [...stage.outputs];
}

function createInitialStageStatus() {
  const status = {};
  for (const stage of STAGES) {
    status[stage.id] = { status: "pending" };
  }
  return status;
}

function describeStages() {
  return STAGES.map((stage) => ({
    order: stage.order,
    id: stage.id,
    node: stage.node,
    title: stage.title,
    project: stage.project,
    adapter: stage.adapter,
    dir: stage.dir,
    inputs: stage.inputs,
    requiredInputs: stage.requiredInputs,
    outputs: stage.outputs,
    description: stage.description,
  }));
}

module.exports = {
  STAGES,
  STAGE_BY_ID,
  ARTIFACTS,
  ARTIFACT_ORDER,
  ARTIFACT_DISCOVERY_ORDER,
  getStageById,
  getStageIds,
  getStageRange,
  getExternalRequirements,
  getExternalInputs,
  stageOutputArtifacts,
  createInitialStageStatus,
  describeStages,
};

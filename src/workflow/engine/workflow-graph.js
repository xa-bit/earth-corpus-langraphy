"use strict";

const { TASK_TYPES, taskTypeInfo } = require("./task-types");

const NODE_SPECS = {
  cleanBook: {
    label: "Markdown cleaning",
    description: "Remove extraction artifacts and publisher packaging while preserving scientific content and equations.",
    inputs: ["input Markdown"],
    outputs: ["cleaned Markdown", "clean.json", "change report"],
    modelRoles: [],
    promptIds: [],
    toggles: [],
  },
  chunkBook: {
    label: "Chapter-aware chunking",
    description: "Deterministic chapter-boundary chunking with heading paths, paragraph offsets and coverage records.",
    inputs: ["cleaned Markdown"],
    outputs: ["chunks-raw.jsonl", "coverage.json"],
    modelRoles: [],
    promptIds: [],
    toggles: ["chunk.minChunkSize", "chunk.maxChunkSize", "chunk.preserveChapterStructure"],
  },
  titleBook: {
    label: "Deterministic title assignment",
    description: "Assign titles from chapter and section headings; no LLM.",
    inputs: ["raw chunks"],
    outputs: ["chunks.jsonl with chapterPath / headingPath"],
    modelRoles: [],
    promptIds: [],
    toggles: [],
  },
  pairInit: {
    label: "Exhaustive pair initialization",
    description: "Create every allowed unordered chunk pair across the same book and across books, without similarity pre-filtering.",
    inputs: ["all titled chunks"],
    outputs: ["pairs.jsonl", "pair tasks"],
    modelRoles: [],
    promptIds: [],
    toggles: ["cross.enabled", "cross.sameBook", "cross.crossBook", "pairing.maxPairs", "cross.titleScreen"],
  },
  knowledgeChunk: {
    label: "Windowed knowledge extraction",
    description: "Extract scientific knowledge points from complete-paragraph windows, judge value, validate format and source evidence.",
    inputs: ["titled chunk", "complete paragraphs"],
    outputs: ["knowledge.jsonl", "knowledge-windows.jsonl", "window-coverage"],
    modelRoles: ["knowledgeGeneration", "knowledgeValueJudge", "knowledgeFormatJudge"],
    promptIds: ["knowledge-extraction", "knowledge-value", "knowledge-format"],
    toggles: ["knowledge.knowledgePointInterval", "knowledge.windowOverlapParagraphs", "knowledge.valueCheck", "knowledge.formatCheck", "knowledge.strictCoverage"],
  },
  questionChunk: {
    label: "Basic + Single + counterexample question generation",
    description: "Generate Basic and Single questions plus optional normal-looking counterexample Single questions with one false premise, then run value/format/leakage checks. Basic questions wait for Basic-only dedup.",
    inputs: ["accepted knowledge"],
    outputs: ["question attempts", "question.jsonl"],
    modelRoles: ["questionGenerationBasic", "questionGenerationSingle", "questionValueJudge", "questionFormatJudge"],
    promptIds: ["question-basic", "question-single", "question-counterexample", "question-counterexample-check", "question-value", "question-format", "question-leakage"],
    toggles: ["question.basic", "question.single", "question.counterexample", "question.counterexampleMaxPlans", "question.counterexampleCheck", "question.valueCheck", "question.formatCheck", "question.leakageCheck"],
  },
  basicDedupBook: {
    label: "Basic-only deduplication",
    description: "Only Basic questions participate in within-chunk and whole-book dedup. Single questions bypass this task.",
    inputs: ["accepted Basic questions for a book"],
    outputs: ["updated Basic question statuses", "basic-dedup.json"],
    modelRoles: ["basicQuestionDedup"],
    promptIds: ["basic-dedup-within-chunk", "basic-dedup-whole-book"],
    toggles: ["question.basicDedup"],
  },
  pairScreen: {
    label: "Title-only pair screening",
    description: "Screen a pair using only chapter and section titles. No embedding or text-similarity pre-filter.",
    inputs: ["pair title A", "pair title B"],
    outputs: ["pairScreens"],
    modelRoles: ["pairScreening"],
    promptIds: ["pair-screening"],
    toggles: ["cross.titleScreen", "cross.enabled", "cross.sameBook", "cross.crossBook"],
  },
  pairRelation: {
    label: "Relation and variable analysis",
    description: "Wait for both chunks' accepted knowledge, then identify shared variables and relation hypotheses.",
    inputs: ["pair", "accepted knowledge from both chunks"],
    outputs: ["pair-relations.jsonl"],
    modelRoles: ["relationAnalysis"],
    promptIds: ["relation-variables"],
    toggles: ["cross.enabled"],
  },
  crossSynthesis: {
    label: "Cross-chunk knowledge synthesis",
    description: "Integrate both sides into traceable cross-chunk knowledge points and validate value/format.",
    inputs: ["pair relation", "both knowledge sets", "complete source paragraphs"],
    outputs: ["cross-knowledge.jsonl"],
    modelRoles: ["crossKnowledgeSynthesis", "crossKnowledgeValueJudge", "crossKnowledgeFormatJudge"],
    promptIds: ["cross-synthesis", "cross-knowledge-value", "cross-knowledge-format"],
    toggles: ["cross.enabled", "cross.knowledgeValueCheck", "cross.knowledgeFormatCheck"],
  },
  crossQuestion: {
    label: "Cross-chunk question generation",
    description: "Generate a question that requires both chunks, then run value, necessity and format/leakage checks.",
    inputs: ["accepted cross knowledge", "both chunk sources"],
    outputs: ["cross-questions.jsonl"],
    modelRoles: ["crossQuestionGeneration", "crossQuestionValueJudge", "crossNecessityJudge", "crossQuestionFormatJudge"],
    promptIds: ["question-cross", "question-value", "cross-necessity", "question-format", "question-leakage"],
    toggles: ["cross.enabled", "cross.questionValueCheck", "cross.necessityCheck", "cross.questionFormatCheck", "cross.questionLeakageCheck"],
  },
  classifyQuestion: {
    label: "Classification and basic statistics",
    description: "Classify each accepted question against the bundled taxonomy, with at most two L1 and two L2 labels.",
    inputs: ["accepted question", "taxonomy"],
    outputs: ["question classification", "questionStats"],
    modelRoles: ["disciplineClassification"],
    promptIds: ["classification"],
    toggles: ["taxonomy.maxTopLevelSubjects", "taxonomy.maxSecondLevelSubjects"],
  },
  answerQuestion: {
    label: "Answer generation",
    description: "Run the four-stage q-a pipeline, then a general answer format/source-leakage check and repair loop. Counterexample questions additionally receive a post-answer detection judgment; the answerer is not told the question is flawed.",
    inputs: ["accepted question", "source paragraphs"],
    outputs: ["answers.jsonl", "answer pipeline stages"],
    modelRoles: ["answerGeneration", "answerValidation"],
    promptIds: ["qa-answer-extract", "qa-answer-enhance", "qa-answer", "qa-answer-correct", "qa-answer-check", "answer-format", "answer-repair", "counterexample-answer-check"],
    toggles: ["run.maxValidationRetries"],
  },
  thinkingQuestion: {
    label: "Thinking generation",
    description: "Generate a structured thinking plan and draft with qa-r, then validate the outer <think> structure.",
    inputs: ["question", "accepted answer", "source"],
    outputs: ["thinking.jsonl", "thinking plan/draft/validation"],
    modelRoles: ["thinkingGeneration", "thinkingValidation"],
    promptIds: ["qa-thinking-prepare", "qa-thinking-generate", "qa-thinking-validate"],
    toggles: ["run.maxValidationRetries"],
  },
  finalStatsQuestion: {
    label: "Final QA statistics",
    description: "Wait for classification and final thinking, compute length statistics and emit final-qa.jsonl.",
    inputs: ["question", "answer", "thinking", "classification"],
    outputs: ["final-qa.jsonl", "lengthStats"],
    modelRoles: [],
    promptIds: [],
    toggles: [],
  },
};

const EDGE_SPECS = [
  { from: "cleanBook", to: "chunkBook", label: "cleaned Markdown", kind: "dependency" },
  { from: "chunkBook", to: "titleBook", label: "raw chunks", kind: "dependency" },
  { from: "titleBook", to: "knowledgeChunk", label: "titled chunk", kind: "fan-out" },
  { from: "titleBook", to: "pairInit", label: "all titles (all_terminal)", kind: "dependency" },
  { from: "knowledgeChunk", to: "questionChunk", label: "accepted knowledge", kind: "dependency" },
  { from: "questionChunk", to: "basicDedupBook", label: "all Basic questions (all_terminal)", kind: "dependency" },
  { from: "questionChunk", to: "classifyQuestion", label: "accepted Single", kind: "fan-out" },
  { from: "questionChunk", to: "answerQuestion", label: "accepted Single", kind: "fan-out" },
  { from: "basicDedupBook", to: "classifyQuestion", label: "kept Basic", kind: "fan-out" },
  { from: "basicDedupBook", to: "answerQuestion", label: "kept Basic", kind: "fan-out" },
  { from: "pairInit", to: "pairScreen", label: "all pairs", kind: "fan-out", condition: "cross.enabled and cross.titleScreen" },
  { from: "pairInit", to: "pairRelation", label: "all pairs", kind: "fan-out", condition: "cross.enabled and not cross.titleScreen" },
  { from: "pairScreen", to: "pairRelation", label: "related pair", kind: "conditional" },
  { from: "knowledgeChunk", to: "pairRelation", label: "both chunk sides (per-pair wait)", kind: "dependency" },
  { from: "pairRelation", to: "crossSynthesis", label: "relation record", kind: "dependency" },
  { from: "crossSynthesis", to: "crossQuestion", label: "accepted cross knowledge", kind: "fan-out" },
  { from: "crossQuestion", to: "classifyQuestion", label: "accepted Cross", kind: "fan-out" },
  { from: "crossQuestion", to: "answerQuestion", label: "accepted Cross", kind: "fan-out" },
  { from: "answerQuestion", to: "thinkingQuestion", label: "accepted answer", kind: "dependency" },
  { from: "classifyQuestion", to: "finalStatsQuestion", label: "classification", kind: "dependency" },
  { from: "thinkingQuestion", to: "finalStatsQuestion", label: "thinking and length check", kind: "dependency" },
];

function getWorkflowGraph({ assignments } = {}) {
  const nodes = Object.keys(TASK_TYPES).map((type) => {
    const info = taskTypeInfo(type);
    const spec = NODE_SPECS[type] || {};
    return {
      id: type,
      type,
      label: spec.label || type,
      step: info.step,
      worker: info.worker,
      description: spec.description || "",
      inputs: spec.inputs || [],
      outputs: spec.outputs || [],
      modelRoles: (spec.modelRoles || []).map((role) => ({
        role,
        model: assignments ? assignments[role] || null : null,
      })),
      promptIds: spec.promptIds || [],
      toggles: spec.toggles || [],
      retry: {
        taskAttempts: "run.maxTaskAttempts",
        validationRetries: "run.maxValidationRetries",
      },
    };
  });
  const edges = EDGE_SPECS.map((edge, index) => ({ id: `e${index + 1}`, ...edge }));
  return { nodes, edges };
}

function getWorkflowNode(type) {
  return getWorkflowGraph().nodes.find((node) => node.id === type) || null;
}

module.exports = { getWorkflowGraph, getWorkflowNode, NODE_SPECS, EDGE_SPECS };

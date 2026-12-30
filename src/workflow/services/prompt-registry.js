"use strict";

const fs = require("fs");
const path = require("path");
const { hashText } = require("./store");
const { getDataDir, loadLocalSettings } = require("./config-store");
const mdKnowledge = require("../../core/chunking/server/knowledge.js");
const qPrompts = require("../../core/questions/server/prompts.js");
const qDedup = require("../../core/questions/server/basic-dedup.js");
const qaPrompts = require("../../core/answers/server/prompts.js");
const qaThinkPrompts = require("../../core/thinking/server/prompts.js");

const PIPELINE_ROOT = path.resolve(__dirname, "..", "..", "..");
const BASE_PROMPT_DIR = path.join(PIPELINE_ROOT, "config", "prompts");

const EDITABLE_META = {
  "book-framework": { name: "Book-level teaching logic and chapter roles", step: "3-1a", role: "bookFramework" },
  "book-chunk-roles": { name: "Batched book chunk roles and main threads", step: "3-1b", role: "bookFramework" },
  "chunk-logic-map": { name: "Source-grounded chunk narrative logic", step: "4-1a", role: "chunkLogic" },
  "logic-question-family": { name: "Narrative four-type assessment writer (QA / TF / single / multi)", step: "4-2", role: "questionFamilyGeneration" },
  "logic-question-family-check": { name: "Narrative four-type assessment auditor", step: "4-3", role: "questionFamilyJudge" },
  "segment-logic-chain": { name: "Segment logic-chain extractor (primary artifact)", step: "4-1b", role: "chunkLogic" },
  "segment-logic-chain-check": { name: "Segment logic-chain grounding/format auditor", step: "4-1c", role: "questionFamilyJudge" },
  "segment-question": { name: "Segment normal QA writer", step: "4-2a", role: "questionFamilyGeneration" },
  "segment-question-check": { name: "Segment normal QA auditor", step: "4-2b", role: "questionFamilyJudge" },
  "segment-counterexample": { name: "Segment counterexample writer (hidden false premise)", step: "4-4a", role: "questionFamilyGeneration" },
  "segment-counterexample-check": { name: "Segment counterexample construction auditor", step: "4-4b", role: "questionFamilyJudge" },
  "segment-true-false": { name: "Segment true/false writer (key + rationale)", step: "4-3a", role: "questionFamilyGeneration" },
  "segment-single-choice": { name: "Segment single-choice writer (4 options)", step: "4-3b", role: "questionFamilyGeneration" },
  "segment-multi-choice": { name: "Segment multi-select writer (4-5 options)", step: "4-3c", role: "questionFamilyGeneration" },
  "segment-objective-check": { name: "Segment objective item + key auditor", step: "4-3d", role: "questionFamilyJudge" },
  "counterexample-answer-repair": { name: "Counterexample corrective answer writer", step: "7-3", role: "answerGeneration" },
  "thinking-format": { name: "Thinking format / source-leakage check", step: "8-2", role: "thinkingValidation" },
  "eval-judge": { name: "Model evaluation judge (score 0 / 0.5 / 1)", step: "eval", role: "answerValidation" },
  "lean-math-audit": { name: "Post-generation Lean math gate (textbook-lean kernel-verified records)", step: "lean-gate", role: "answerValidation" },
  "lean-equation-nl": { name: "Natural-language cards for Lean-verified equations (no Lean source)", step: "lean-gate", role: "leanReview" },
  "lean-small-chain-audit": { name: "Lean audit of a block small logic chain's mathematical components (natural-language review)", step: "lean-gate", role: "leanReview" },
  "wrong-answer-reason": { name: "Eval stage: neutral decision-process extraction (recorded only for answers graded wrong; the model is never told its verdict)", step: "eval", role: "answerValidation" },
  "knowledge-extraction": { name: "Knowledge extraction", step: "4-1", role: "knowledgeGeneration" },
  "knowledge-value": { name: "Knowledge value judgment", step: "4-2", role: "knowledgeValueJudge" },
  "knowledge-format": { name: "Knowledge format / source check", step: "4-3", role: "knowledgeFormatJudge" },
  "question-basic": { name: "Basic question generation", step: "4-4", role: "questionGenerationBasic" },
  "question-single": { name: "Single knowledge-point question generation", step: "4-4", role: "questionGenerationSingle" },
  "question-counterexample": { name: "Counterexample Single question generation", step: "4-4", role: "questionGenerationSingle" },
  "question-counterexample-check": { name: "Counterexample question construction check", step: "4-5", role: "questionValueJudge" },
  "question-value": { name: "Question value judgment", step: "4-5 / 5-7", role: "questionValueJudge" },
  "question-format": { name: "Question format / independence check", step: "4-6 / 5-9", role: "questionFormatJudge" },
  "question-leakage": { name: "Question leakage check", step: "4-6 / 5-9", role: "questionFormatJudge" },
  "pair-screening": { name: "Title-only pair screening", step: "5-2", role: "pairScreening" },
  "relation-variables": { name: "Cross-chunk relation / variable analysis", step: "5-3", role: "relationAnalysis" },
  "cross-synthesis": { name: "Cross-chunk knowledge synthesis", step: "5-4", role: "crossKnowledgeSynthesis" },
  "cross-knowledge-value": { name: "Cross knowledge value judgment", step: "5-5", role: "crossKnowledgeValueJudge" },
  "cross-knowledge-format": { name: "Cross knowledge format / traceability", step: "5-5", role: "crossKnowledgeFormatJudge" },
  "question-cross": { name: "Cross-chunk question generation", step: "5-6", role: "crossQuestionGeneration" },
  "cross-necessity": { name: "Two-chunk necessity judgment", step: "5-7", role: "crossNecessityJudge" },
  "answer-format": { name: "Answer format / source-leakage check", step: "7-2", role: "answerValidation" },
  "answer-repair": { name: "Answer repair", step: "7-2", role: "answerGeneration" },
  "counterexample-answer-check": { name: "Counterexample answer detection judgment", step: "7-2", role: "answerValidation" },
  classification: { name: "Discipline classification", step: "6", role: "disciplineClassification" },
};

const DEFAULT_TEXT = {
  "knowledge-extraction": mdKnowledge.KNOWLEDGE_ANALYSIS_PROMPT_EN,
  "knowledge-value": qPrompts.INDIVIDUAL_ASSESSMENT_PROMPT_EN,
  "question-basic": qPrompts.INDIVIDUAL_BASIC_GENERATION_PROMPT_EN,
  "question-single": qPrompts.INDIVIDUAL_GENERATION_PROMPT_EN,
  "question-counterexample": qPrompts.COUNTEREXAMPLE_GENERATION_PROMPT_EN,
  "question-counterexample-check": qPrompts.COUNTEREXAMPLE_CHECK_PROMPT,
  "question-cross": qPrompts.CROSS_DOCUMENT_GROUP_GENERATION_PROMPT_EN,
  "question-value": qPrompts.QCHECK_PROMPT,
  "question-format": qPrompts.FORMAT_CHECK_PROMPT,
  "counterexample-answer-check": qaPrompts.COUNTEREXAMPLE_ANSWER_CHECK_PROMPT,
};

const READONLY_PROMPTS = [
  { id: "qa-answer-extract", name: "Answer stage 1: source extraction", step: "7-1", role: "answerGeneration", getText: () => qaPrompts.getExtractTemplate() },
  { id: "qa-answer-enhance", name: "Answer stage 2: knowledge enhancement", step: "7-1", role: "answerGeneration", getText: () => qaPrompts.getEnhanceTemplate() },
  { id: "qa-answer", name: "Answer stage 3: answer generation", step: "7-1", role: "answerGeneration", getText: () => qaPrompts.getAnswerTemplate() },
  { id: "qa-answer-correct", name: "Answer stage 4: hard correction", step: "7-1", role: "answerGeneration", getText: () => qaPrompts.getCorrectTemplate() },
  { id: "qa-answer-check", name: "Answer quality check (ACHECK)", step: "7-2", role: "answerValidation", getText: () => qaPrompts.ACHECK_PROMPT },
  { id: "qa-thinking-prepare", name: "Thinking stage 1: prepare", step: "8", role: "thinkingGeneration", getText: () => qaThinkPrompts.getThinkingPrepareTemplate() },
  { id: "qa-thinking-generate", name: "Thinking stage 2: generate", step: "8", role: "thinkingGeneration", getText: () => qaThinkPrompts.getThinkingGenerateTemplate() },
  { id: "qa-thinking-validate", name: "Thinking stage 3: validate", step: "9", role: "thinkingValidation", getText: () => qaThinkPrompts.getThinkingValidateTemplate() },
  { id: "basic-dedup-within-chunk", name: "Basic dedup: within chunk", step: "4-7", role: "basicQuestionDedup", getText: () => qDedup.WITHIN_CHUNK_PROMPT_EN },
  { id: "basic-dedup-whole-book", name: "Basic dedup: whole book", step: "4-7", role: "basicQuestionDedup", getText: () => qDedup.WHOLE_BOOK_PROMPT_EN },
];

function readPromptDirs(dirs) {
  const out = {};
  for (const dir of dirs) {
    let entries = [];
    try {
      entries = fs.readdirSync(dir);
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!/\.md$/i.test(entry) || /^readme\.md$/i.test(entry)) continue;
      const id = entry.replace(/\.md$/i, "");
      out[id] = fs.readFileSync(path.join(dir, entry), "utf8");
    }
  }
  return out;
}

function localPromptDirs() {
  const dirs = [path.join(getDataDir(), "prompts")];
  const localSettings = loadLocalSettings();
  if (localSettings.promptsDir) dirs.push(path.resolve(process.cwd(), String(localSettings.promptsDir)));
  return dirs;
}

function loadPromptOverrides() {
  return readPromptDirs([BASE_PROMPT_DIR, ...localPromptDirs()]);
}

function loadLocalPromptOverrides() {
  return readPromptDirs(localPromptDirs());
}

function fileMtime(file) {
  try {
    return fs.statSync(file).mtime.toISOString();
  } catch {
    return null;
  }
}

function describeEditable(id, localOverrides) {
  const meta = EDITABLE_META[id] || { name: id, step: "", role: "" };
  const baseFile = path.join(BASE_PROMPT_DIR, `${id}.md`);
  const defaultText =
    DEFAULT_TEXT[id] ||
    (fs.existsSync(baseFile) ? fs.readFileSync(baseFile, "utf8") : localOverrides[id] || "");
  const currentText = Object.prototype.hasOwnProperty.call(localOverrides, id) ? localOverrides[id] : defaultText;
  const localFile = path.join(getDataDir(), "prompts", `${id}.md`);
  return {
    id,
    name: meta.name,
    step: meta.step,
    role: meta.role,
    editable: true,
    defaultText,
    currentText,
    version: hashText(currentText).slice(0, 12),
    defaultVersion: hashText(defaultText).slice(0, 12),
    isOverridden: Object.prototype.hasOwnProperty.call(localOverrides, id),
    modifiedAt: fileMtime(localFile) || fileMtime(baseFile),
  };
}

function listPrompts() {
  const overrides = loadLocalPromptOverrides();
  const editableIds = new Set(Object.keys(EDITABLE_META));
  let files = [];
  try {
    files = fs
      .readdirSync(BASE_PROMPT_DIR)
      .filter((f) => /\.md$/i.test(f) && !/^readme\.md$/i.test(f))
      .map((f) => f.replace(/\.md$/i, ""));
  } catch {
    files = [];
  }
  for (const id of files) editableIds.add(id);
  for (const id of Object.keys(overrides)) {
    if (!READONLY_PROMPTS.some((p) => p.id === id)) editableIds.add(id);
  }
  const editable = [...editableIds].sort().map((id) => describeEditable(id, overrides));
  const readonly = READONLY_PROMPTS.map((p) => {
    const currentText = p.getText();
    return {
      id: p.id,
      name: p.name,
      step: p.step,
      role: p.role,
      editable: false,
      defaultText: currentText,
      currentText,
      version: hashText(currentText).slice(0, 12),
      defaultVersion: hashText(currentText).slice(0, 12),
      isOverridden: false,
      modifiedAt: null,
    };
  });
  return { editable, readonly, all: [...editable, ...readonly] };
}

function getPrompt(id) {
  return listPrompts().all.find((p) => p.id === id) || null;
}

module.exports = { listPrompts, getPrompt, loadPromptOverrides, EDITABLE_META };

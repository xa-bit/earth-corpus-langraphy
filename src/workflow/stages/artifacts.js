"use strict";

const path = require("path");
const { stepFile, stepDir, statisticsDir, overviewPath } = require("../paths");
const { readJsonl, readJson, writeJson, appendJsonl, writeJsonlAtomic, latestBy, exists } = require("../services/store");

const FILES = {
  chunks: { step: "titles", file: "chunks.jsonl" },
  chunksRaw: { step: "chunking", file: "chunks-raw.jsonl" },
  knowledge: { step: "knowledgeQuestions", file: "knowledge.jsonl" },
  knowledgeWindows: { step: "knowledgeQuestions", file: "knowledge-windows.jsonl" },
  mathTarget: { step: "knowledgeQuestions", file: "math-targets.jsonl" },
  question: { step: "knowledgeQuestions", file: "questions.jsonl" },
  answer: { step: "answer", file: "answers.jsonl" },
  thinking: { step: "thinking", file: "thinking.jsonl" },
  thinkingValidation: { step: "thinkingValidation", file: "thinking-validation.jsonl" },
  finalQA: { step: "finalStatistics", file: "final-qa.jsonl" },
  pairScreen: { step: "crossChunks", file: "pair-screens.jsonl" },
  pairRelation: { step: "crossChunks", file: "pair-relations.jsonl" },
  crossKnowledge: { step: "crossChunks", file: "cross-knowledge.jsonl" },
  crossQuestion: { step: "crossChunks", file: "cross-questions.jsonl" },
  pairs: { step: "crossChunks", file: "pairs.jsonl" },
  bookFramework: { step: "titles", file: "book-framework.jsonl" },
  chunkLogic: { step: "knowledgeQuestions", file: "chunk-logic.jsonl" },
  segmentChains: { step: "knowledgeQuestions", file: "segment-chains.jsonl" },
  questionFamily: { step: "knowledgeQuestions", file: "logic-question-families.jsonl" },
  logicFamily: { step: "finalStatistics", file: "logic-families.jsonl" },
};

function fileFor(space, runId, kind) {
  const def = FILES[kind];
  if (!def) throw new Error(`Unknown artifact kind: ${kind}`);
  return stepFile(space, def.step, runId, def.file);
}

function readMerged(space, runId, kind, keyField = "id") {
  return latestBy(readJsonl(fileFor(space, runId, kind)), (r) => r[keyField]);
}

function readLatest(space, runId, kind, keyField = "id") {
  return readMerged(space, runId, kind, keyField);
}

function append(space, runId, kind, row) {
  appendJsonl(fileFor(space, runId, kind), row);
  return row;
}

function appendMany(space, runId, kind, rows) {
  for (const row of rows || []) appendJsonl(fileFor(space, runId, kind), row);
  return rows || [];
}

function rewriteMerged(space, runId, kind, rows, keyField = "id") {
  const file = fileFor(space, runId, kind);
  writeJsonlAtomic(file, rows);
  return rows;
}

function readChunks(space, runId) {
  return readMerged(space, runId, "chunks", "chunkId");
}

function readKnowledge(space, runId) {
  return readMerged(space, runId, "knowledge", "knowledgeId");
}

function readQuestions(space, runId, options = {}) {
  const rows = [
    ...readLatest(space, runId, "question", "questionId"),
    ...readLatest(space, runId, "crossQuestion", "questionId"),
  ];
  const merged = latestBy(rows, (r) => r.questionId);
  return options.type ? merged.filter((r) => r.questionType === options.type) : merged;
}

function readMathTargets(space, runId, options = {}) {
  const rows = readLatest(space, runId, "mathTarget", "mathTargetId");
  return options.includeInactive ? rows : rows.filter((row) => row.status !== "superseded");
}

function readAnswers(space, runId) {
  return readLatest(space, runId, "answer", "questionId");
}

function readThinking(space, runId) {
  return readLatest(space, runId, "thinking", "questionId");
}

function readFinalQA(space, runId) {
  return readLatest(space, runId, "finalQA", "questionId");
}

function readBookFramework(space, runId) {
  return readLatest(space, runId, "bookFramework", "frameworkId")
    .filter((row) => row.status === "accepted")
    .at(-1) || null;
}

function readChunkLogic(space, runId, chunkId) {
  const rows = readLatest(space, runId, "chunkLogic", "logicId")
    .filter((row) => row.status === "accepted" && (!chunkId || row.chunkId === chunkId));
  return chunkId ? rows.at(-1) || null : rows;
}

function readQuestionFamily(space, runId, familyId) {
  const rows = readLatest(space, runId, "questionFamily", "familyId")
    .filter((row) => !familyId || row.familyId === familyId);
  return familyId ? rows.at(-1) || null : rows;
}

function readLogicFamilies(space, runId) {
  return readLatest(space, runId, "logicFamily", "familyId");
}

function readCrossKnowledge(space, runId) {
  return readLatest(space, runId, "crossKnowledge", "crossKnowledgeId");
}

function readPairScreens(space, runId) {
  return readLatest(space, runId, "pairScreen", "pairId");
}

function readPairRelations(space, runId) {
  return readLatest(space, runId, "pairRelation", "pairId");
}

function readPairs(space, runId) {
  return readLatest(space, runId, "pairs", "pairId");
}

function writeSpaceJson(space, runId, stepKey, filename, value) {
  const file = stepFile(space, stepKey, runId, filename);
  writeJson(file, value);
  return file;
}

function writeSpaceOverview(space, text) {
  const file = overviewPath(space, "normal");
  writeTextFile(file, text);
  return file;
}

function writeSpaceCrossOverview(space, text) {
  const file = overviewPath(space, "cross");
  writeTextFile(file, text);
  return file;
}

function writeTextFile(file, text) {
  const fs = require("fs");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(temp, text, "utf8");
  fs.renameSync(temp, file);
  return file;
}

function statPath(space, filename) {
  return path.join(statisticsDir(space), filename);
}

module.exports = {
  FILES,
  fileFor,
  readMerged,
  readLatest,
  append,
  appendMany,
  rewriteMerged,
  readChunks,
  readKnowledge,
  readMathTargets,
  readQuestions,
  readAnswers,
  readThinking,
  readFinalQA,
  readBookFramework,
  readChunkLogic,
  readQuestionFamily,
  readLogicFamilies,
  readCrossKnowledge,
  readPairScreens,
  readPairRelations,
  readPairs,
  writeSpaceJson,
  writeSpaceOverview,
  writeSpaceCrossOverview,
  writeTextFile,
  statPath,
};

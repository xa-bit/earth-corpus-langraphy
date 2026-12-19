"use strict";

const fs = require("fs");
const path = require("path");

const STEP_DEFS = [
  { step: 1, key: "clean", name: "clean" },
  { step: 2, key: "chunking", name: "chunking" },
  { step: 3, key: "titles", name: "titles" },
  { step: 4, key: "knowledgeQuestions", name: "knowledge-questions" },
  { step: 5, key: "crossChunks", name: "cross-chunks" },
  { step: 6, key: "questionStatistics", name: "question-statistics" },
  { step: 7, key: "answer", name: "answer" },
  { step: 8, key: "thinking", name: "thinking" },
  { step: 9, key: "thinkingValidation", name: "thinking-validation" },
  { step: 10, key: "finalStatistics", name: "final-statistics" },
];

const STEP_BY_NUMBER = new Map(STEP_DEFS.map((d) => [d.step, d]));
const STEP_BY_KEY = new Map(STEP_DEFS.map((d) => [d.key, d]));

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function stepDef(stepOrKey) {
  const def = typeof stepOrKey === "number" ? STEP_BY_NUMBER.get(stepOrKey) : STEP_BY_KEY.get(stepOrKey);
  if (!def) throw new Error(`Unknown workflow step: ${stepOrKey}`);
  return def;
}

function stepDir(space, stepOrKey, runId) {
  const def = stepDef(stepOrKey);
  const base = space.outputDir;
  const dir = path.join(base, `step ${String(def.step).padStart(2, "0")}-${def.name}`, runId);
  ensureDir(dir);
  return dir;
}

function stepFile(space, stepOrKey, runId, filename) {
  return path.join(stepDir(space, stepOrKey, runId), filename);
}

function statisticsDir(space) {
  return ensureDir(path.join(space.outputDir, "statistics"));
}

function overviewPath(space, kind = "normal") {
  return path.join(space.outputDir, kind === "cross" ? "overview-cross-chunks.md" : "overview.md");
}

function createBookSpace({ bookId, inputPath, bookDir, outputDir }) {
  return {
    id: bookId,
    kind: "book",
    bookId,
    inputPath,
    bookDir,
    outputDir,
    overviewPath: overviewPath({ outputDir }, "normal"),
    overviewCrossPath: overviewPath({ outputDir }, "cross"),
  };
}

function createCrossBookSpace({ outputDir }) {
  return {
    id: "cross-book",
    kind: "cross",
    bookId: null,
    inputPath: null,
    bookDir: null,
    outputDir,
    overviewPath: null,
    overviewCrossPath: overviewPath({ outputDir }, "cross"),
  };
}

function overviewDirs(space) {
  return {
    normal: path.join(space.outputDir, "overview.md"),
    cross: path.join(space.outputDir, "overview-cross-chunks.md"),
  };
}

module.exports = {
  STEP_DEFS,
  STEP_BY_NUMBER,
  STEP_BY_KEY,
  ensureDir,
  stepDef,
  stepDir,
  stepFile,
  statisticsDir,
  overviewPath,
  overviewDirs,
  createBookSpace,
  createCrossBookSpace,
};

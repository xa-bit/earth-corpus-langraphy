#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const { runWorkflow } = require("../src/workflow/engine/engine");

const ROOT = path.resolve(__dirname, "..");
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const RUN_ID = process.argv.find((arg) => arg.startsWith("--run-id="))?.split("=")[1] || "logic-first-c47-c48";
const SOURCE = path.join(ROOT, "data", "regression-input", "intro-gfd-resources");
const REGRESSION_ROOT = path.join(ROOT, "data", "regression-output", RUN_ID);
const OUTPUT_ROOT = path.join(REGRESSION_ROOT, "output");
const INPUT = path.join(REGRESSION_ROOT, "input", `${BOOK}.md`);
const BOOK_OUT = path.join(OUTPUT_ROOT, BOOK, "earth corpus graphy");
const RUN_DIR = path.join(OUTPUT_ROOT, "earth corpus graphy", "runs", RUN_ID);

function readJsonl(file) {
  return fs.readFileSync(file, "utf8").split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line));
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n", "utf8");
}

function seed() {
  if (fs.existsSync(RUN_DIR)) throw new Error(`Regression run already exists: ${RUN_DIR}. Choose a new --run-id.`);
  fs.mkdirSync(path.dirname(INPUT), { recursive: true });
  fs.copyFileSync(path.join(SOURCE, "book.md"), INPUT);
  const allChunks = readJsonl(path.join(SOURCE, "chunks.jsonl"));
  const selected = allChunks.filter((chunk) => [47, 48].includes(Number(chunk.order)));
  if (selected.length !== 2) throw new Error("Expected chunks 47 and 48 in regression snapshot");
  const titlesDir = path.join(BOOK_OUT, "step 03-titles", RUN_ID);
  fs.mkdirSync(titlesDir, { recursive: true });
  fs.writeFileSync(path.join(titlesDir, "chunks.jsonl"), selected.map((row) => JSON.stringify(row)).join("\n") + "\n", "utf8");
  writeJson(path.join(titlesDir, "titles.json"), {
    bookId: BOOK,
    runId: RUN_ID,
    titles: allChunks.map((chunk) => ({
      chunkId: chunk.chunkId,
      order: chunk.order,
      title: chunk.title,
      titlePath: chunk.titlePath,
      chapterPath: chunk.chapterPath,
      titleBasis: chunk.titleBasis,
    })),
  });
  const now = new Date().toISOString();
  const titleId = `title:${BOOK}`;
  writeJson(path.join(RUN_DIR, "tasks.json"), {
    schemaVersion: 1,
    updatedAt: now,
    tasks: [
      {
        id: titleId,
        type: "titleBook",
        step: 3,
        worker: "prepWorker",
        bookId: BOOK,
        spaceId: BOOK,
        payload: { bookId: BOOK },
        deps: [],
        depPolicy: "all_success",
        status: "succeeded",
        attempts: 1,
        maxAttempts: 3,
        createdAt: now,
        updatedAt: now,
        result: { stats: { chunks: selected.length, seededFromSnapshot: true } },
      },
      {
        id: `framework:${BOOK}`,
        type: "frameworkBook",
        step: 3,
        worker: "knowledgeWorker",
        bookId: BOOK,
        spaceId: BOOK,
        payload: { bookId: BOOK },
        deps: [titleId],
        depPolicy: "all_success",
        status: "pending",
        attempts: 0,
        maxAttempts: 3,
        createdAt: now,
        updatedAt: now,
      },
    ],
  });
}

async function main() {
  seed();
  const roles = [
    "bookFramework", "chunkLogic", "questionFamilyGeneration", "questionFamilyJudge",
    "answerGeneration", "answerValidation", "thinkingGeneration", "thinkingValidation", "disciplineClassification",
  ];
  const modelAssignments = Object.fromEntries(roles.map((role) => [role, "deepseek-flash"]));
  const result = await runWorkflow({
    cliOptions: {},
    userConfig: {
      mode: "full",
      runId: RUN_ID,
      input: INPUT,
      outputRoot: OUTPUT_ROOT,
      logicFirst: { enabled: true, familiesPerChunk: 1 },
      question: { basic: false, single: true, counterexample: true },
      cross: { enabled: false },
      run: { maxConcurrency: 4, maxTaskAttempts: 3, maxValidationRetries: 2, createMissingBookDirs: true },
      text: { language: "English", timeoutMs: 600000, maxOutputTokens: 16384 },
      modelAssignments,
    },
    quiet: false,
  });
  const familyFile = path.join(BOOK_OUT, "step 10-final-statistics", RUN_ID, "logic-families.jsonl");
  const families = fs.existsSync(familyFile) ? readJsonl(familyFile) : [];
  const logicFile = path.join(BOOK_OUT, "step 04-knowledge-questions", RUN_ID, "chunk-logic.jsonl");
  const questionFile = path.join(BOOK_OUT, "step 04-knowledge-questions", RUN_ID, "questions.jsonl");
  const logicMaps = fs.existsSync(logicFile) ? readJsonl(logicFile) : [];
  const questions = fs.existsSync(questionFile) ? readJsonl(questionFile).filter((row) => row.status === "accepted") : [];
  const selectedChunks = readJsonl(path.join(BOOK_OUT, "step 03-titles", RUN_ID, "chunks.jsonl"));
  const fullParagraphCoverage = logicMaps.length === 2 && logicMaps.every((logic) => {
    const chunk = selectedChunks.find((row) => row.chunkId === logic.chunkId);
    const assigned = logic.paragraphMap.map((row) => row.paragraphId);
    return chunk && assigned.length === chunk.paragraphs.length && new Set(assigned).size === chunk.paragraphs.length;
  });
  const noBasic = questions.every((row) => row.questionType !== "basic");
  const fourVariantsPerFamily = families.every((family) =>
    ["normal", "counterexample", "trueFalse", "multipleChoice"].every((kind) =>
      questions.some((row) => row.questionId === `${family.familyId}::${kind}`)
    )
  );
  const summary = {
    runId: RUN_ID,
    status: result.status,
    exitCode: result.exitCode,
    invocation: result.invocation,
    chunks: [47, 48],
    families: families.length,
    fullParagraphCoverage,
    noBasic,
    fourVariantsPerFamily,
    eightFieldFamilies: families.filter((row) =>
      row.question && row.thinking && row.answer &&
      row.counterexampleQuestion && row.counterexampleThinking && row.counterexampleAnswer &&
      row.judgment?.question && row.judgment?.thinking && row.judgment?.answer &&
      typeof row.judgment?.expectedAnswer === "boolean" &&
      row.multipleChoice?.question && row.multipleChoice?.thinking && row.multipleChoice?.answer &&
      row.multipleChoice?.options?.length === 4 && row.multipleChoice?.correctOption
    ).length,
    outputRoot: OUTPUT_ROOT,
    familyMarkdown: path.join(BOOK_OUT, "logic-families.md"),
    completedAt: new Date().toISOString(),
  };
  writeJson(path.join(REGRESSION_ROOT, "regression-summary.json"), summary);
  if (result.exitCode === 0 && summary.families === 2 && summary.eightFieldFamilies === 2 && fullParagraphCoverage && noBasic && fourVariantsPerFamily) {
    fs.copyFileSync(summary.familyMarkdown, path.join(ROOT, "docs", "logic-first-regression-c47-c48.md"));
    console.log(`REGRESSION_OK ${JSON.stringify(summary)}`);
  } else {
    console.error(`REGRESSION_INCOMPLETE ${JSON.stringify(summary)}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});

#!/usr/bin/env node
"use strict";

/** Real-model regression: per-segment logic chains + nine products for c47/c48. */
const fs = require("fs");
const path = require("path");
const { runWorkflow } = require("../src/workflow/engine/engine");
const { TASK_IDS, taskTypeInfo } = require("../src/workflow/engine/task-types");
const { writeChunkPreviews, chunkPreviewFile } = require("../src/workflow/services/chunk-preview");
const artifacts = require("../src/workflow/stages/artifacts");

const ROOT = path.resolve(__dirname, "..");
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const arg = (name, fallback) => process.argv.find((item) => item.startsWith(`--${name}=`))?.split("=")[1] || fallback;
const RUN_ID = arg("run-id", "segments-c47-c48-v1");
const SOURCE_RUN = arg("source-run", "narrative-c48-v1");
const OUTPUT_ROOT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const MODEL = arg("model", "deepseek-v4.1-flash");
const ORDERS = arg("chunks", "47,48").split(",").map(Number).filter((n) => Number.isFinite(n) && n > 0);
const BOOK_OUT = path.join(OUTPUT_ROOT, BOOK, "earth corpus graphy");
const RUN_DIR = path.join(OUTPUT_ROOT, "earth corpus graphy", "runs", RUN_ID);
const SOURCE_DIR = path.join(OUTPUT_ROOT, "earth corpus graphy", "runs", SOURCE_RUN);
const TASKS_FILE = path.join(RUN_DIR, "tasks.json");
const REPORT = path.join(ROOT, "docs", `segment-nine-regression-c${ORDERS.join("-")}.md`);

function readJson(file, fallback = null) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; }
}
function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n", "utf8");
}
function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line));
}
function writeJsonl(file, rows) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, rows.map((row) => JSON.stringify(row)).join("\n") + (rows.length ? "\n" : ""), "utf8");
}
function cloneTask(task) {
  return JSON.parse(JSON.stringify(task));
}
function pendingTask(type, chunkId, deps) {
  const info = taskTypeInfo(type);
  const now = new Date().toISOString();
  return {
    id: TASK_IDS[type](chunkId), type, step: info.step, worker: info.worker, bookId: BOOK, spaceId: BOOK,
    payload: { bookId: BOOK, chunkId }, deps, depPolicy: "all_success", status: "pending", attempts: 0,
    maxAttempts: 3, createdAt: now, updatedAt: now, finishedAt: null, error: null, result: null, notes: null,
  };
}
function seedRun() {
  if (fs.existsSync(TASKS_FILE)) {
    if (arg("retry", "0") === "1") {
      const store = readJson(TASKS_FILE);
      for (const task of store.tasks || []) {
        if (["failed", "blocked"].includes(task.status)) {
          task.status = "pending"; task.attempts = 0; task.error = null; task.result = null; task.finishedAt = null; task.updatedAt = new Date().toISOString();
          if (task.type === "questionFamilyChunk") task.notes = { ...(task.notes || {}), resumeSegmentAssessments: true };
        }
      }
      writeJson(TASKS_FILE, store);
    }
    console.log(`Resuming existing regression run ${RUN_ID}; no artifacts are reseeded.`);
    return;
  }
  const sourceTasks = readJson(path.join(SOURCE_DIR, "tasks.json"));
  if (!sourceTasks) throw new Error(`Source tasks not found: ${SOURCE_DIR}`);
  const c48 = `${BOOK}::c48`;
  const tasks = (sourceTasks.tasks || []).filter((task) =>
    ["titleBook", "frameworkBook"].includes(task.type) || (task.type === "logicChunk" && task.payload?.chunkId === c48)
  ).map(cloneTask);
  for (const type of ["titleBook", "frameworkBook"]) {
    if (!tasks.some((task) => task.type === type && task.status === "succeeded")) throw new Error(`Source succeeded ${type} missing`);
  }
  if (!tasks.some((task) => task.type === "logicChunk" && task.payload?.chunkId === c48 && task.status === "succeeded")) {
    throw new Error("Source succeeded c48 logicChunk missing");
  }
  const frameworkId = TASK_IDS.frameworkBook(BOOK);
  if (ORDERS.includes(47)) tasks.push(pendingTask("logicChunk", `${BOOK}::c47`, [frameworkId]));
  if (ORDERS.includes(48)) tasks.push(pendingTask("segmentChainsChunk", c48, [TASK_IDS.logicChunk(c48)]));
  writeJson(TASKS_FILE, { schemaVersion: 1, updatedAt: new Date().toISOString(), tasks });

  const manifest = readJson(path.join(SOURCE_DIR, "manifest.json"));
  if (!manifest) throw new Error("Source manifest missing");
  manifest.runId = RUN_ID;
  manifest.runDir = RUN_DIR;
  manifest.createdAt = new Date().toISOString();
  manifest.mode = "resume";
  manifest.config = { ...(manifest.config || {}), mode: "resume", runId: RUN_ID };
  manifest.config.run = { ...(manifest.config.run || {}), runId: RUN_ID };
  writeJson(path.join(RUN_DIR, "manifest.json"), manifest);
  const now = new Date().toISOString();
  writeJson(path.join(RUN_DIR, "run-state.json"), {
    schemaVersion: 2, runId: RUN_ID, mode: "resume", status: "partial", createdAt: now, updatedAt: now,
    runConfig: manifest.config, taskStatus: { total: tasks.length }, errors: [],
  });

  const sourceTitles = path.join(BOOK_OUT, "step 03-titles", SOURCE_RUN);
  const targetTitles = path.join(BOOK_OUT, "step 03-titles", RUN_ID);
  fs.mkdirSync(path.dirname(targetTitles), { recursive: true });
  fs.cpSync(sourceTitles, targetTitles, { recursive: true });

  const sourceKnowledge = path.join(BOOK_OUT, "step 04-knowledge-questions", SOURCE_RUN);
  const targetKnowledge = path.join(BOOK_OUT, "step 04-knowledge-questions", RUN_ID);
  const logicRows = readJsonl(path.join(sourceKnowledge, "chunk-logic.jsonl"))
    .filter((row) => row.chunkId === c48).map((row) => ({ ...row, runId: RUN_ID }));
  if (!logicRows.length) throw new Error("Source c48 chunk-logic.jsonl row missing");
  writeJsonl(path.join(targetKnowledge, "chunk-logic.jsonl"), logicRows);
  const logicFile = path.join(sourceKnowledge, "chunk-logic");
  if (fs.existsSync(logicFile)) writeJson(path.join(targetKnowledge, "chunk-logic"), { ...readJson(logicFile), runId: RUN_ID });
  console.log(`Seeded ${RUN_ID}: framework + c48 logic reused; c47 logic and both segment pipelines pending.`);
}

function validateAndReport(result, selected, durationSec) {
  const space = { id: BOOK, bookId: BOOK, outputDir: BOOK_OUT };
  const questions = artifacts.readQuestions(space, RUN_ID);
  const answers = new Map(artifacts.readAnswers(space, RUN_ID).map((row) => [row.questionId, row]));
  const thinking = new Map(artifacts.readThinking(space, RUN_ID).map((row) => [row.questionId, row]));
  const finals = new Map(artifacts.readFinalQA(space, RUN_ID).map((row) => [row.questionId, row]));
  const chainSets = artifacts.readLatest(space, RUN_ID, "segmentChains", "chainSetId");
  const tasks = readJson(TASKS_FILE, { tasks: [] }).tasks || [];
  const errors = [];
  if (result.exitCode !== 0 || result.status !== "completed") errors.push(`workflow ${result.status}, exitCode=${result.exitCode}`);
  for (const task of tasks.filter((row) => ["failed", "blocked"].includes(row.status))) {
    errors.push(`${task.type} ${task.id}: ${task.error?.message || task.error || "failed"}`);
  }
  const reports = [];
  for (const chunk of selected) {
    const cid = chunk.chunkId;
    const logic = artifacts.readChunkLogic(space, RUN_ID, cid);
    const chainSet = chainSets.find((row) => row.chunkId === cid && row.status === "accepted");
    if (!logic) errors.push(`missing logic ${cid}`);
    if (!chainSet) errors.push(`missing segment chains ${cid}`);
    const segments = logic?.segmentMap || [];
    if (chainSet?.chains?.length !== segments.length) errors.push(`chain count mismatch ${cid}`);
    const qs = questions.filter((row) => row.chunkId === cid && row.generationType === "segment_assessment" && row.status === "accepted");
    if (qs.length !== segments.length * 5) errors.push(`${cid}: expected ${segments.length * 5} questions, got ${qs.length}`);
    for (const segment of segments) {
      const segmentQuestions = qs.filter((row) => row.segmentId === segment.segmentId);
      for (const kind of ["qa", "counterexample", "trueFalse", "singleChoice", "multiChoice"]) {
        if (!segmentQuestions.some((row) => row.assessmentKind === kind)) errors.push(`${cid} ${segment.segmentId}: missing ${kind}`);
      }
    }
    for (const question of qs) {
      const answer = answers.get(question.questionId);
      if (!answer || answer.status !== "accepted") errors.push(`missing accepted answer ${question.questionId}`);
      if (["qa", "counterexample"].includes(question.assessmentKind)) {
        if (!thinking.get(question.questionId) || thinking.get(question.questionId).status !== "accepted") errors.push(`missing thinking ${question.questionId}`);
        if (!finals.get(question.questionId)) errors.push(`missing finalQA ${question.questionId}`);
      } else {
        if (answer?.answerOrigin !== "objective-key") errors.push(`objective answer key missing ${question.questionId}`);
        if (thinking.get(question.questionId)) errors.push(`objective thinking should not exist ${question.questionId}`);
      }
      if (question.counterexample?.falsePremise && question.logicContext.includes(question.counterexample.falsePremise)) {
        errors.push(`counterexample annotation leaked ${question.questionId}`);
      }
    }
    writeChunkPreviews({ book: space, runId: RUN_ID, chunkId: cid });
    reports.push({ chunk, logic, chainSet, questions: qs, previewFile: chunkPreviewFile(space, cid) });
  }

  const lines = [
    `# Chunk ${ORDERS.join(" / ")} 分段逻辑链与九项产物真实回归`, "",
    `- Run：\`${RUN_ID}\``, `- 模型：\`${MODEL}\``, `- 状态：\`${result.status}\`，exitCode=${result.exitCode}，耗时 ${durationSec}s`,
    `- 输出：\`${OUTPUT_ROOT}\`（独立 run，未覆盖 ${SOURCE_RUN}）`, "",
  ];
  for (const report of reports) {
    lines.push(`## #${report.chunk.order} ${report.chunk.title}`, "",
      `- 起分段：${report.logic?.segmentMap?.length || 0}`,
      `- 分段逻辑链：${report.chainSet?.chains?.length || 0}`,
      `- 五类题：${report.questions.length}（每段 QA／反例／判断／单选／多选）`,
      `- 预览：\`${report.previewFile}\``, "");
    for (const chain of report.chainSet?.chains || []) {
      lines.push(`### ${chain.segmentId} · ${chain.title || "逻辑链"}`, "",
        `- 解决问题：${chain.problem}`, `- 推理步骤：${chain.steps.map((step, i) => `${i + 1}. ${step}`).join("；")}`,
        `- 结论：${chain.result}`, `- 快速自检：${chain.quickCheck}`, "");
      const segQs = report.questions.filter((q) => q.segmentId === chain.segmentId);
      for (const question of segQs) {
        const answer = answers.get(question.questionId);
        lines.push(`#### ${question.assessmentKind} · ${question.questionId}`, "", question.question, "",
          "**回答／答案**", "", answer?.answer || "（缺失）", "");
      }
    }
  }
  if (errors.length) lines.push("## 失败项", "", ...errors.map((error) => `- ${error}`));
  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  fs.writeFileSync(REPORT, lines.join("\n") + "\n", "utf8");
  const summary = {
    runId: RUN_ID, model: MODEL, status: result.status, exitCode: result.exitCode, durationSec,
    chunks: reports.map((report) => ({
      chunkId: report.chunk.chunkId, segments: report.logic?.segmentMap?.length || 0,
      chains: report.chainSet?.chains?.length || 0, questions: report.questions.length,
      answers: report.questions.filter((q) => answers.get(q.questionId)?.status === "accepted").length,
      thinking: report.questions.filter((q) => thinking.get(q.questionId)?.status === "accepted").length,
      previewFile: report.previewFile,
    })),
    report: REPORT, errors,
  };
  writeJson(path.join(RUN_DIR, "segment-regression-summary.json"), summary);
  console.log("SEGMENT_REGRESSION_SUMMARY " + JSON.stringify(summary, null, 2));
  return { summary, errors };
}

async function main() {
  seedRun();
  const chunkFile = path.join(BOOK_OUT, "step 03-titles", RUN_ID, "chunks.jsonl");
  let chunks = readJsonl(chunkFile);
  const missingOrders = ORDERS.filter((order) => !chunks.some((row) => Number(row.order) === order));
  if (missingOrders.length) {
    // narrative-c48-v1 intentionally contains only the c48 snapshot. Recover the
    // unchanged deterministic c47 chunk from the full resources run.
    const fallbackFile = path.join(BOOK_OUT, "step 03-titles", arg("chunk-source-run", "intro-gfd-resources"), "chunks.jsonl");
    const fallback = readJsonl(fallbackFile);
    const merged = new Map(fallback.map((row) => [row.chunkId, row]));
    for (const row of chunks) merged.set(row.chunkId, row);
    chunks = [...merged.values()].sort((a, b) => Number(a.order) - Number(b.order));
    writeJsonl(chunkFile, chunks);
    console.log(`Completed the chunk snapshot from ${fallbackFile}; recovered orders: ${missingOrders.join(", ")}`);
  }
  const selected = ORDERS.map((order) => {
    const chunk = chunks.find((row) => Number(row.order) === order);
    if (!chunk) throw new Error(`Chunk #${order} not found`);
    return chunk;
  });
  const manifest = readJson(path.join(RUN_DIR, "manifest.json"));
  const roles = [
    "bookFramework", "chunkLogic", "questionFamilyGeneration", "questionFamilyJudge", "answerGeneration", "answerValidation",
    "thinkingGeneration", "thinkingValidation", "disciplineClassification",
  ];
  const modelAssignments = Object.fromEntries(roles.map((role) => [role, MODEL]));
  const started = Date.now();
  const result = await runWorkflow({
    cliOptions: { mode: "resume", runId: RUN_ID, outputRoot: OUTPUT_ROOT },
    userConfig: {
      mode: "resume", runId: RUN_ID, input: manifest.inputFiles || manifest.books.map((book) => book.inputPath), outputRoot: OUTPUT_ROOT,
      logicFirst: { enabled: true, stopAfter: "finalQA", bookRoleBatchSize: 30, narrativeLanguage: "Chinese" },
      question: { basic: false, single: true, counterexample: false }, cross: { enabled: false },
      run: { maxConcurrency: 3, maxTaskAttempts: 3, maxValidationRetries: 2, createMissingBookDirs: true },
      text: { language: "English", timeoutMs: 600000, maxOutputTokens: 16384 }, modelAssignments,
    },
    quiet: false,
  });
  const { errors } = validateAndReport(result, selected, Math.round((Date.now() - started) / 1000));
  if (errors.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error("SEGMENT_REGRESSION_FATAL", error);
  process.exitCode = 1;
});

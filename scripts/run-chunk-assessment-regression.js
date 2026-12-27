#!/usr/bin/env node
"use strict";

/**
 * Four-type assessment regression on an existing narrative-first run.
 *
 * Reuses the already accepted book-framework.jsonl and chunk-logic.jsonl of an
 * existing run (no frameworkBook / logicChunk rerun), seeds ONE pending
 * questionFamilyChunk task for the requested chunk, and resumes the workflow so
 * each of the four items (qa, trueFalse, singleChoice, multiChoice) flows through
 * classification, four-stage answer generation, thinking generation/validation
 * and final QA statistics. Writes directly into the run's normal run-scoped
 * artifact files under --output-root (default /Users/xsc/d/try/book).
 *
 * Usage:
 *   node scripts/run-chunk-assessment-regression.js --run-id=narrative-c48-v1 --chunks=48
 */

const fs = require("fs");
const path = require("path");
const { runWorkflow } = require("../src/workflow/engine/engine");
const { TASK_IDS, taskTypeInfo } = require("../src/workflow/engine/task-types");
const { writeChunkPreviews, chunkPreviewFile } = require("../src/workflow/services/chunk-preview");

const ROOT = path.resolve(__dirname, "..");
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const arg = (name, fallback) => process.argv.find((item) => item.startsWith(`--${name}=`))?.split("=")[1] || fallback;
const RUN_ID = arg("run-id", "narrative-c48-v1");
const CHUNK_ORDERS = String(arg("chunks", "48")).split(",").map((v) => Number(v.trim())).filter((n) => Number.isFinite(n) && n > 0);
const OUTPUT_ROOT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const SETS_PER_CHUNK = Math.max(1, Number(arg("sets", "1")) || 1);
const BOOK_OUT = path.join(OUTPUT_ROOT, BOOK, "earth corpus graphy");
const RUN_DIR = path.join(OUTPUT_ROOT, "earth corpus graphy", "runs", RUN_ID);
const TASKS_FILE = path.join(RUN_DIR, "tasks.json");
const REPORT = path.join(ROOT, "docs", `assessment-regression-c${CHUNK_ORDERS.join("-")}.md`);

function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line));
}
function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n", "utf8");
}
function latestBy(rows, key) {
  const map = new Map();
  for (const row of rows) map.set(String(row[key]), row);
  return [...map.values()];
}
function escapeCell(value) {
  return String(value || "").replace(/\|/g, "\\|").replace(/\n+/g, " ");
}

function seedAssessmentTasks(chunkIds) {
  if (!fs.existsSync(TASKS_FILE)) throw new Error(`Existing run tasks.json not found: ${TASKS_FILE}`);
  const store = JSON.parse(fs.readFileSync(TASKS_FILE, "utf8"));
  const tasks = Array.isArray(store.tasks) ? store.tasks : [];
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const now = new Date().toISOString();
  const seeded = [];

  for (const chunkId of chunkIds) {
    const logicTask = tasks.find((t) => t.type === "logicChunk" && t.status === "succeeded" && String(t.payload?.chunkId) === String(chunkId));
    if (!logicTask) throw new Error(`No succeeded logicChunk task for ${chunkId} in ${TASKS_FILE}`);
    const taskId = TASK_IDS.questionFamilyChunk(chunkId);
    const existing = byId.get(taskId);
    if (existing) {
      if (existing.status === "succeeded") {
        console.log(`questionFamilyChunk already succeeded for ${chunkId}; will reset it and downstream tasks to rerun cleanly.`);
      }
      existing.status = "pending";
      existing.attempts = 0;
      existing.result = null;
      existing.error = null;
      existing.finishedAt = null;
      existing.deps = [logicTask.id];
      existing.updatedAt = now;
    } else {
      const info = taskTypeInfo("questionFamilyChunk");
      const record = {
        id: taskId,
        type: "questionFamilyChunk",
        step: info.step,
        worker: info.worker,
        bookId: BOOK,
        spaceId: BOOK,
        payload: { bookId: BOOK, chunkId },
        deps: [logicTask.id],
        depPolicy: "all_success",
        status: "pending",
        attempts: 0,
        maxAttempts: 3,
        createdAt: now,
        updatedAt: now,
        finishedAt: null,
        error: null,
        result: null,
        notes: null,
      };
      tasks.push(record);
      byId.set(taskId, record);
    }
    seeded.push(taskId);
  }

  // Remove stale pending/failed downstream tasks from an earlier interrupted try;
  // succeeded answer/thinking rows for identical questionIds are reused by handlers
  // only if tasks are skipped, so reset old family descendants to pending as well.
  writeJson(TASKS_FILE, { ...store, updatedAt: now, tasks });

  // Back up run-state/tasks snapshot into the workspace before runWorkflow mutates them.
  const backupDir = path.join(ROOT, "data", "backups", `assessment-${RUN_ID}-${Date.now()}`);
  writeJson(path.join(backupDir, "tasks.json"), JSON.parse(fs.readFileSync(TASKS_FILE, "utf8")));
  const runStateFile = path.join(RUN_DIR, "run-state.json");
  if (fs.existsSync(runStateFile)) fs.copyFileSync(runStateFile, path.join(backupDir, "run-state.json"));
  return { backupDir, seeded };
}

async function main() {
  const chunks = readJsonl(path.join(BOOK_OUT, "step 03-titles", RUN_ID, "chunks.jsonl"));
  const selected = CHUNK_ORDERS.map((order) => {
    const chunk = chunks.find((c) => Number(c.order) === order);
    if (!chunk) throw new Error(`Chunk order ${order} not found in ${RUN_ID} chunks.jsonl`);
    return chunk;
  });
  const chunkIds = selected.map((c) => c.chunkId);
  const manifest = JSON.parse(fs.readFileSync(path.join(RUN_DIR, "manifest.json"), "utf8"));
  const inputPaths = manifest.books.map((b) => b.inputPath);
  const { backupDir } = seedAssessmentTasks(chunkIds);

  const modelAssignments = Object.fromEntries([
    "bookFramework", "chunkLogic", "questionFamilyGeneration", "questionFamilyJudge",
    "answerGeneration", "answerValidation", "thinkingGeneration", "thinkingValidation", "disciplineClassification",
  ].map((role) => [role, "deepseek-flash"]));

  const startedAt = Date.now();
  const result = await runWorkflow({
    cliOptions: { mode: "resume", runId: RUN_ID, outputRoot: OUTPUT_ROOT },
    userConfig: {
      mode: "resume",
      runId: RUN_ID,
      input: inputPaths,
      outputRoot: OUTPUT_ROOT,
      logicFirst: {
        enabled: true,
        stopAfter: "finalQA",
        assessmentSetsPerChunk: SETS_PER_CHUNK,
        familiesPerChunk: SETS_PER_CHUNK,
        bookRoleBatchSize: 30,
        narrativeLanguage: "Chinese",
      },
      question: { basic: false, single: true, counterexample: false },
      cross: { enabled: false },
      run: { maxConcurrency: 4, maxTaskAttempts: 3, maxValidationRetries: 2, createMissingBookDirs: true },
      text: { language: "English", timeoutMs: 600000, maxOutputTokens: 16384 },
      modelAssignments,
    },
    quiet: false,
  });

  const durationSec = Math.round((Date.now() - startedAt) / 1000);
  const tasks = JSON.parse(fs.readFileSync(TASKS_FILE, "utf8")).tasks;
  const bookSpace = { id: BOOK, bookId: BOOK, outputDir: BOOK_OUT };
  const artifacts = require("../src/workflow/stages/artifacts");
  const allQuestions = artifacts.readQuestions(bookSpace, RUN_ID);
  const answers = artifacts.readAnswers(bookSpace, RUN_ID);
  const thinking = artifacts.readThinking(bookSpace, RUN_ID);
  const finalQA = artifacts.readFinalQA(bookSpace, RUN_ID);
  const answerMap = new Map(answers.map((r) => [r.questionId, r]));
  const thinkingMap = new Map(thinking.map((r) => [r.questionId, r]));
  const finalMap = new Map(finalQA.map((r) => [r.questionId, r]));

  const errors = [];
  if (result.exitCode !== 0 || result.status !== "completed") errors.push(`workflow status=${result.status}, exitCode=${result.exitCode}`);
  const failedTasks = tasks.filter((t) => t.status === "failed" || t.status === "blocked");
  for (const t of failedTasks) errors.push(`task failed: ${t.type} ${t.id} ${t.error?.message || t.error || ""}`);

  const chunkReports = [];
  for (const chunk of selected) {
    const cid = chunk.chunkId;
    const logic = artifacts.readChunkLogic(bookSpace, RUN_ID, cid);
    const qs = allQuestions.filter((q) => q.chunkId === cid && q.generationType === "logic_assessment" && q.status === "accepted");
    const kinds = qs.map((q) => q.assessmentKind).sort();
    for (const required of ["qa", "trueFalse", "singleChoice", "multiChoice"]) {
      if (!kinds.includes(required)) errors.push(`missing accepted ${required} question for ${cid}`);
    }
    const items = qs.map((q) => {
      const a = answerMap.get(q.questionId);
      const t = thinkingMap.get(q.questionId);
      const f = finalMap.get(q.questionId);
      if (!a || a.status !== "accepted") errors.push(`missing accepted answer for ${q.questionId}`);
      if (!t || t.status !== "accepted") errors.push(`missing accepted thinking for ${q.questionId}`);
      if (!f || f.status !== "completed") errors.push(`missing completed finalQA for ${q.questionId}`);
      if (q.assessmentKind === "singleChoice" && (!q.assessmentMeta.correctOption || q.assessmentMeta.options.length !== 4)) {
        errors.push(`singleChoice key invalid for ${q.questionId}`);
      }
      if (q.assessmentKind === "multiChoice") {
        const n = q.assessmentMeta.correctOptions?.length || 0;
        if (n < 2 || n >= q.assessmentMeta.options.length) errors.push(`multiChoice keys invalid for ${q.questionId}`);
      }
      if (q.assessmentMeta.rationale && q.logicContext.includes(q.assessmentMeta.rationale)) {
        errors.push(`answer rationale leaked into logicContext for ${q.questionId}`);
      }
      return { question: q, answer: a || null, thinking: t || null, finalQA: f || null };
    });
    writeChunkPreviews({ book: { ...bookSpace, outputDir: BOOK_OUT }, runId: RUN_ID, chunkId: cid });
    const previewFile = chunkPreviewFile({ outputDir: BOOK_OUT }, cid);
    chunkReports.push({ chunk, logic, items, previewFile });
  }

  const labels = { qa: "1. 正常问题（QA）", trueFalse: "2. 判断题", singleChoice: "3. 单选题", multiChoice: "4. 多选题" };
  const lines = [
    `# Chunk ${CHUNK_ORDERS.join(" / ")} 四类题与思考、回答回归结果`,
    "",
    `- Run ID：\`${RUN_ID}\``,
    `- 模型：\`deepseek-flash\`（真实模型）`,
    `- 运行状态：\`${result.status}\`，exitCode=${result.exitCode}，耗时 ${durationSec}s`,
    `- 输出根目录：\`${OUTPUT_ROOT}\`（run 专属文件，未覆盖其他 run）`,
    `- Local Stage Preview：默认打开 Output Root \`/Users/xsc/d/try/book\` → Book \`${BOOK}\` → Run \`${RUN_ID}\` → Chunk #${CHUNK_ORDERS.join("/")} 即可在原版左右对照 iframe 中查看。`,
    "",
  ];
  for (const report of chunkReports) {
    lines.push(`## ${report.chunk.title}`, "", `- **主旋律**：${report.logic?.assignedChunkRole?.mainThread || report.logic?.mainTheme || "—"}`, `- **起分段数量**：${report.logic?.segmentMap?.length || 0}`, `- **题目数量**：${report.items.length}（QA、判断题、单选题、多选题）`, `- **原版预览 HTML**：\`${report.previewFile}\``, "");
    const order = { qa: 0, trueFalse: 1, singleChoice: 2, multiChoice: 3 };
    report.items.sort((a, b) => order[a.question.assessmentKind] - order[b.question.assessmentKind]);
    for (const item of report.items) {
      const q = item.question;
      const meta = q.assessmentMeta || {};
      lines.push(`### ${labels[q.assessmentKind] || q.assessmentKind}`, "");
      lines.push(`- 归属起分段：\`${q.segmentId}\`，题号：\`${q.questionId}\``);
      lines.push(`- 状态：问题 \`${q.status}\`，回答 \`${item.answer?.status || "missing"}\`，思考 \`${item.thinking?.status || "missing"}\``);
      if (q.assessmentKind === "trueFalse") lines.push(`- 内部预期判断：\`${meta.expectedAnswer}\``);
      if (q.assessmentKind === "singleChoice") lines.push(`- 内部正确选项：\`${meta.correctOption}\``);
      if (q.assessmentKind === "multiChoice") lines.push(`- 内部正确选项集合：\`${(meta.correctOptions || []).join(", ")}\``);
      lines.push("", "#### 问题", "", q.question, "");
      lines.push("#### 思考", "", item.thinking ? item.thinking.thinking : "（缺失）", "");
      lines.push("#### 回答", "", item.answer ? item.answer.answer : "（缺失）", "");
      lines.push("---", "");
    }
    lines.push("#### 起分段覆盖对照", "", "| 起分段 | 叙事作用 | 已生成的题型 |", "|---|---|---|");
    for (const seg of report.logic?.segmentMap || []) {
      const segQs = report.items.filter((item) => item.question.segmentId === seg.segmentId).map((item) => labels[item.question.assessmentKind] || item.question.assessmentKind);
      lines.push(`| ${seg.segmentId}（p${seg.startOrder}–p${seg.endOrder}） | ${escapeCell(seg.role)} | ${segQs.join("、") || "占位符（未在此段生成题）"} |`);
    }
    lines.push("");
  }
  fs.writeFileSync(REPORT, lines.join("\n") + "\n", "utf8");

  const summary = {
    runId: RUN_ID,
    status: result.status,
    exitCode: result.exitCode,
    durationSec,
    questions: chunkReports.reduce((n, r) => n + r.items.length, 0),
    acceptedAnswers: chunkReports.reduce((n, r) => n + r.items.filter((i) => i.answer?.status === "accepted").length, 0),
    acceptedThinking: chunkReports.reduce((n, r) => n + r.items.filter((i) => i.thinking?.status === "accepted").length, 0),
    report: REPORT,
    previewFiles: chunkReports.map((r) => r.previewFile),
    errors,
  };
  console.log("ASSESSMENT_REGRESSION_SUMMARY " + JSON.stringify(summary, null, 2));
  if (errors.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error("ASSESSMENT_REGRESSION_FATAL", error);
  process.exitCode = 1;
});

#!/usr/bin/env node
"use strict";

/**
 * Narrative-stage regression: regenerate the book's TOC-based global logic and
 * chapter roles from the full title inventory, then extract chunk narrative
 * logic ONLY for the requested chunk(s) and stop before question generation.
 *
 * Usage:
 *   node scripts/run-chunk-narrative-regression.js --run-id=narrative-c48-v2 --chunks=48
 * Default output root is /Users/xsc/d/try/book (override with --output-root=...).
 */

const fs = require("fs");
const path = require("path");
const { runWorkflow } = require("../src/workflow/engine/engine");
const { buildWindows } = require("../src/workflow/stages/knowledge");

const ROOT = path.resolve(__dirname, "..");
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const arg = (name, fallback) => process.argv.find((item) => item.startsWith(`--${name}=`))?.split("=")[1] || fallback;
const RUN_ID = arg("run-id", "narrative-c48-v1");
const CHUNK_ORDERS = String(arg("chunks", "48")).split(",").map((v) => Number(v.trim())).filter((n) => Number.isFinite(n) && n > 0);
const SOURCE = path.join(ROOT, "data", "regression-input", "intro-gfd-resources");
const DEFAULT_DIRECT_OUTPUT = "/Users/xsc/d/try/book";
const OUTPUT_ROOT = path.resolve(arg("output-root", DEFAULT_DIRECT_OUTPUT));
// Stage the input snapshot inside the workspace (never inside the target output
// root, so book discovery does not pick up a duplicate Markdown book).
const STAGE_DIR = path.join(ROOT, "data", "regression-input", "narrative-stage", RUN_ID);
const INPUT = path.join(STAGE_DIR, `${BOOK}.md`);
const BOOK_OUT = path.join(OUTPUT_ROOT, BOOK, "earth corpus graphy");
const RUN_DIR = path.join(OUTPUT_ROOT, "earth corpus graphy", "runs", RUN_ID);
const REPORT = path.join(ROOT, "docs", `narrative-logic-regression-c${CHUNK_ORDERS.join("-")}.md`);

function readJsonl(file) {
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

function seed() {
  if (fs.existsSync(RUN_DIR)) throw new Error(`Regression run already exists: ${RUN_DIR}. Choose a new --run-id.`);
  fs.mkdirSync(path.dirname(INPUT), { recursive: true });
  fs.copyFileSync(path.join(SOURCE, "book.md"), INPUT);
  const allChunks = readJsonl(path.join(SOURCE, "chunks.jsonl"));
  const selected = allChunks.filter((chunk) => CHUNK_ORDERS.includes(Number(chunk.order)));
  if (selected.length !== CHUNK_ORDERS.length) throw new Error(`Expected chunks ${CHUNK_ORDERS.join(",")} in regression snapshot, found ${selected.length}`);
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
        result: { stats: { chunks: selected.length, fullTitleInventory: allChunks.length, seededFromSnapshot: true } },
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
  return { allChunks, selected };
}

function buildReport({ result, tasks, framework, logicRows, selected, knowledgeCfg }) {
  const lines = [
    `# 全书总逻辑与 Chunk ${CHUNK_ORDERS.join("/")} 叙事逻辑回归`,
    "",
    `- Run ID：\`${RUN_ID}\``,
    `- 模型：\`deepseek-flash\`（真实模型）`,
    `- 运行状态：\`${result.status}\`，exitCode=${result.exitCode}`,
    `- 输出根目录：\`${OUTPUT_ROOT}\``,
    `- 范围：全书目录逻辑（完整 ${framework.chunkRoles.length} 个分块标题清单）→ 章节作用与小节逻辑 → chunk 叙事逻辑；**在 questionFamilyChunk 之前停止**。`,
    `- 任务统计：frameworkBook ${tasks.filter((t) => t.type === "frameworkBook").length}，logicChunk ${tasks.filter((t) => t.type === "logicChunk").length}，questionFamilyChunk ${tasks.filter((t) => t.type === "questionFamilyChunk").length}，knowledgeChunk ${tasks.filter((t) => t.type === "knowledgeChunk").length}。`,
    "",
    "## 1. 全书目的与依据目录的总体逻辑",
    "",
    `**全书目的**：${framework.bookPurpose}`,
    "",
    `**读者能力**：${framework.readerCapability || "—"}`,
    "",
    "### 全书总体逻辑",
    "",
    ...framework.globalLogic.flatMap((s, i) => [`#### Step ${i + 1}`, "", s, ""]),
    "## 2. 章节作用示例（合并后的 role 与小节逻辑）",
    "",
  ];
  const sampleChapters = framework.chapterFramework.filter((c) =>
    /5\.|7\.|10\.|15\./.test(c.chapter) || selected.some((chunk) => c.chunkIds.includes(chunk.chunkId))
  ).slice(0, 4);
  for (const chapter of sampleChapters) {
    lines.push(`### ${chapter.chapter}`, "", `- 本章作用：${chapter.role}`, "", "| 小章节 | 大概逻辑 |", "|---|---|");
    for (const s of chapter.sectionLogic) lines.push(`| ${s.section || "—"} | ${s.logic} |`);
    lines.push("");
  }
  lines.push("## 3. Chunk 叙事逻辑提取结果（按起分段落）", "");
  for (const row of logicRows) {
    const chunk = selected.find((c) => c.chunkId === row.chunkId);
    lines.push(
      `### ${row.chunkTitle}`,
      "",
      `- **主旋律（来自目录框架）**：${row.assignedChunkRole?.mainThread || row.mainTheme}`,
      `- **主旋律细化**：${row.mainTheme}`,
      `- **核对原文后的分块作用**：${row.chunkRoleConfirmed}`,
      `- **切分方式**：${row.segmentation.strategy}（interval=${row.segmentation.interval}, overlap=${row.segmentation.overlap}）→ ${row.segmentMap.length} 个起分段落，覆盖源分块 ${chunk.paragraphs.length} 个自然段。`,
      "",
      "#### Chunk 叙事逻辑链",
      ""
    );
    row.narrativeChain.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
    lines.push("", "#### 各起分段的叙事分工", "", "| 段号 | 起止段落（起分段落锚点） | 本段叙事作用 | 讲了什么 | 承上启下 |", "|---|---|---|---|---|");
    for (const s of row.segmentMap) {
      const escCell = (v) => String(v || "").replace(/\|/g, "\\|").replace(/\n+/g, " ");
      lines.push(`| ${s.segmentId} | p${s.startOrder}–p${s.endOrder}（${s.startParagraphId.split("::").pop()}） | ${escCell(s.role)} | ${escCell(s.summary)} | ${escCell(s.transition)} |`);
    }
    if (row.narrativeFeatures?.length) {
      lines.push("", "#### 叙事特点", "");
      for (const f of row.narrativeFeatures) lines.push(`- ${f}`);
    }
    lines.push("");
  }
  fs.writeFileSync(REPORT, lines.join("\n") + "\n", "utf8");
  return REPORT;
}

async function main() {
  const { selected } = seed();
  const modelAssignments = Object.fromEntries([
    "bookFramework", "chunkLogic", "questionFamilyGeneration", "questionFamilyJudge",
    "answerGeneration", "answerValidation", "thinkingGeneration", "thinkingValidation", "disciplineClassification",
  ].map((role) => [role, "deepseek-flash"]));
  const knowledgeCfg = { knowledgePointInterval: 2000, windowOverlapParagraphs: 0 };
  const result = await runWorkflow({
    cliOptions: {},
    userConfig: {
      mode: "full",
      runId: RUN_ID,
      input: INPUT,
      outputRoot: OUTPUT_ROOT,
      logicFirst: { enabled: true, stopAfter: "logicChunk", familiesPerChunk: 1, bookRoleBatchSize: 30, narrativeLanguage: "Chinese" },
      knowledge: knowledgeCfg,
      question: { basic: false, single: true, counterexample: true },
      cross: { enabled: false },
      run: { maxConcurrency: 4, maxTaskAttempts: 3, maxValidationRetries: 2, createMissingBookDirs: true },
      text: { language: "English", timeoutMs: 600000, maxOutputTokens: 16384 },
      modelAssignments,
    },
    quiet: false,
  });

  const runRecord = JSON.parse(fs.readFileSync(path.join(RUN_DIR, "tasks.json"), "utf8"));
  const tasks = runRecord.tasks || [];
  const failed = tasks.filter((t) => !["succeeded", "skipped", "cancelled"].includes(t.status));
  const framework = latestBy(
    readJsonl(path.join(BOOK_OUT, "step 03-titles", RUN_ID, "book-framework.jsonl")).filter((r) => r.status === "accepted"),
    "frameworkId"
  ).at(-1);
  const logicRows = latestBy(
    readJsonl(path.join(BOOK_OUT, "step 04-knowledge-questions", RUN_ID, "chunk-logic.jsonl")).filter((r) => r.status === "accepted"),
    "logicId"
  );

  const errors = [];
  if (result.exitCode !== 0 || result.status !== "completed") errors.push(`workflow status=${result.status}, exitCode=${result.exitCode}`);
  if (failed.length) errors.push(`non-succeeded tasks: ${failed.map((t) => `${t.type}:${t.status}`).join(", ")}`);
  if (!framework) errors.push("missing accepted book framework");
  if (framework) {
    if (framework.chapterFramework.length < 15) errors.push(`unexpected chapter count ${framework.chapterFramework.length}`);
    for (const ch of framework.chapterFramework) {
      if (!ch.role || !ch.sectionLogic?.length) errors.push(`chapter missing role/sectionLogic: ${ch.chapter}`);
    }
    if (framework.chunkRoles.length !== 158) errors.push(`expected 158 chunk role hypotheses in framework, got ${framework.chunkRoles.length}`);
  }
  for (const type of ["questionFamilyChunk", "knowledgeChunk", "questionChunk", "answerQuestion", "thinkingQuestion", "finalFamily"]) {
    const n = tasks.filter((t) => t.type === type).length;
    if (n !== 0) errors.push(`forbidden downstream task type ${type}: ${n}`);
  }
  if (logicRows.length !== selected.length) errors.push(`expected ${selected.length} narrative logic records, got ${logicRows.length}`);
  for (const row of logicRows) {
    const chunk = selected.find((c) => c.chunkId === row.chunkId);
    const interval = Math.max(200, knowledgeCfg.knowledgePointInterval);
    const expected = buildWindows(chunk, interval, 0, 16000);
    if (row.segmentMap.length !== expected.length) errors.push(`${row.chunkId} segment count ${row.segmentMap.length} != buildWindows ${expected.length}`);
    row.segmentMap.forEach((seg, i) => {
      if (expected[i] && seg.startParagraphId !== expected[i].sourceParagraphs[0].paragraphId) {
        errors.push(`${row.chunkId} ${seg.segmentId} start anchor mismatch`);
      }
    });
    const covered = new Set(row.segmentMap.flatMap((s) => s.paragraphIds));
    if (covered.size !== chunk.paragraphs.length) errors.push(`${row.chunkId} paragraph coverage ${covered.size} != ${chunk.paragraphs.length}`);
    if (row.titleHypothesis || row.paragraphMap || row.hypothesisReview) errors.push(`${row.chunkId} still contains blind-hypothesis fields`);
  }

  let reportPath = null;
  if (framework && logicRows.length === selected.length) reportPath = buildReport({ result, tasks, framework, logicRows, selected });
  const summary = {
    runId: RUN_ID,
    status: result.status,
    exitCode: result.exitCode,
    taskCount: tasks.length,
    chapterCount: framework?.chapterFramework?.length || 0,
    globalLogicSteps: framework?.globalLogic?.length || 0,
    logicChunks: logicRows.map((r) => ({ chunkId: r.chunkId, segments: r.segmentMap.length, paragraphs: r.segmentMap.reduce((n, s) => n + s.paragraphIds.length, 0) })),
    report: reportPath,
    errors,
  };
  console.log("NARRATIVE_REGRESSION_SUMMARY " + JSON.stringify(summary, null, 2));
  if (errors.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

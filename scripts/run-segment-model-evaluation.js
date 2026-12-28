#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const { runEvaluation, getEvaluationRun } = require("../src/workflow/services/evaluation");
const { getRawModel } = require("../src/workflow/services/config-store");
const { testModel } = require("../src/core/answers/server/llm.js");

const ROOT = path.resolve(__dirname, "..");
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const arg = (name, fallback) => process.argv.find((item) => item.startsWith(`--${name}=`))?.split("=")[1] || fallback;
const OUTPUT_ROOT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const RUN_ID = arg("run-id", "segments-c47-c48-v1");
const EVAL_ID = arg("eval-id", `${RUN_ID}-three-model-score-v1`);
const MODELS = arg("models", "deepseek-v4.1-flash,qwen4,qwen3.5-9b-local").split(",").map((v) => v.trim()).filter(Boolean);
const JUDGE = arg("judge", "deepseek-v4.1-flash");
const TEMPERATURE = Number(arg("temperature", "0.2"));
const REPORT = path.resolve(arg("report", path.join(ROOT, "docs", `model-evaluation-${RUN_ID}.md`)));
const TITLE = arg("title", "Chunk 47 / 48 三模型测评");

async function main() {
  const preflight = [];
  const available = [];
  for (const key of MODELS) {
    const cfg = getRawModel(key);
    if (!cfg) {
      preflight.push({ model: key, ok: false, detail: "配置不存在，跳过" });
      continue;
    }
    console.log(`PREFLIGHT ${key} ${cfg.modelId || cfg.modelName}`);
    const result = await testModel(cfg);
    preflight.push({ model: key, modelId: cfg.modelId || cfg.modelName, ...result });
    if (result.ok) available.push(key);
    else console.log(`SKIP ${key}: ${result.detail}`);
  }
  if (!available.length) throw new Error("No evaluated model passed preflight.");
  if (!getRawModel(JUDGE)) throw new Error(`Judge model not configured: ${JUDGE}`);
  let judgeCheck = preflight.find((row) => row.model === JUDGE);
  if (!judgeCheck) {
    const cfg = getRawModel(JUDGE);
    console.log(`PREFLIGHT ${JUDGE} (judge) ${cfg.modelId || cfg.modelName}`);
    judgeCheck = { model: JUDGE, modelId: cfg.modelId || cfg.modelName, ...(await testModel(cfg)) };
    preflight.push(judgeCheck);
  }
  if (!judgeCheck.ok) throw new Error(`Judge model failed preflight: ${judgeCheck.detail}`);
  const result = await runEvaluation({
    outputRoot: OUTPUT_ROOT, bookId: BOOK, runId: RUN_ID, chunkIds: ["47", "48"], evalId: EVAL_ID,
    models: available, judgeModel: JUDGE, temperature: TEMPERATURE, answerMode: arg("mode", "source"),
    answerMaxTokens: Number(arg("max-tokens", "4096")), concurrency: Number(arg("concurrency", "3")), wait: true,
  });
  const full = getEvaluationRun({ outputRoot: OUTPUT_ROOT, bookId: BOOK, evalId: EVAL_ID });
  const lines = [
    `# ${TITLE}`, "",
    `- 源 run：\`${RUN_ID}\``, `- 测评 run：\`${EVAL_ID}\``, `- 作答温度：${TEMPERATURE}`,
    `- 作答模式：${result.config.answerMode}`, `- 评判模型：\`${JUDGE}\``, `- 每模型并发：${result.config.concurrency}`, `- 状态：\`${result.config.status}\``, "",
    "## 连接预检", "", "| 模型 | API modelId | 结果 | 说明 |", "|---|---|---|---|",
    ...preflight.map((row) => `| ${row.model} | ${row.modelId || "—"} | ${row.ok ? "通过" : "跳过"} | ${String(row.detail || "").replace(/\|/g, "\\|")} |`),
    "", "## 得分", "", "| 模型 | 已答 | 正确 | 部分正确 | 错误 | 异常 | 平均得分 |", "|---|---:|---:|---:|---:|---:|---:|",
    ...result.summary.byModel.map((row) => `| ${row.modelKey} | ${row.total} | ${row.correct} | ${row.partial} | ${row.wrong} | ${row.errors} | ${row.averageScore == null ? "—" : `${row.averageScore}%`} |`),
    "", "## 按题型得分", "", "| 模型 | 题型 | 数量 | 正确 | 部分 | 错误 | 平均得分 |", "|---|---|---:|---:|---:|---:|---:|",
    ...result.summary.byKind.map((row) => `| ${row.modelKey} | ${row.kind} | ${row.total} | ${row.correct} | ${row.partial} | ${row.wrong} | ${row.averageScore == null ? "—" : `${row.averageScore}%`} |`),
    "", "## 非满分作答", "",
  ];
  for (const row of full.results.filter((item) => item.verdict !== "correct")) {
    lines.push(`### ${row.modelKey} · ${row.kind} · ${row.questionId}`, "",
      `- 分数：${row.score}（${row.verdict}）`, `- 评判：${row.reason}`, "", "**题目**", "", row.question, "",
      "**模型回答**", "", row.modelAnswer || "（空调用失败）", "", "**参考答案**", "", row.referenceAnswer, "");
  }
  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  fs.writeFileSync(REPORT, lines.join("\n") + "\n", "utf8");
  const output = { evalId: EVAL_ID, status: result.config.status, preflight, summary: result.summary, report: REPORT };
  const runDir = path.join(OUTPUT_ROOT, BOOK, "earth corpus graphy", "evaluations", EVAL_ID);
  fs.writeFileSync(path.join(runDir, "cli-summary.json"), JSON.stringify(output, null, 2) + "\n", "utf8");
  console.log("MODEL_EVALUATION_SUMMARY " + JSON.stringify(output, null, 2));
  if (result.config.status !== "completed") process.exitCode = 1;
}

main().catch((error) => {
  console.error("MODEL_EVALUATION_FATAL", error);
  process.exitCode = 1;
});

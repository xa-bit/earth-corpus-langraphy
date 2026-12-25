"use strict";

/**
 * Resumable background orchestrator for run intro-gfd-resources.
 * Phases: finish chunk47 answers -> chunk47 thinking -> whole-book knowledge ->
 * whole-book questions -> basic dedup -> question classification/statistics.
 * It only retries tasks that are not succeeded and never resets the finished c47
 * knowledge/question tasks. Logs to data/logs/intro-gfd-pipeline.log.
 */
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const RUN_ID = "intro-gfd-resources";
const INPUT = "/Users/xsc/d/try/book/Introduction to Geophysical Fluid Dynamics/Introduction to Geophysical Fluid Dynamics.md";
const OUTPUT = "/Users/xsc/d/try/book";
const TASKS_FILE = path.join(OUTPUT, "earth corpus graphy", "runs", RUN_ID, "tasks.json");
const LOCK_FILE = path.join(OUTPUT, "earth corpus graphy", "runs", RUN_ID, "run.lock");
const LOG_FILE = path.join(ROOT, "data", "logs", "intro-gfd-pipeline.log");
const PID_FILE = path.join(ROOT, "data", "logs", "intro-gfd-pipeline.pid");
const C47 = "Introduction to Geophysical Fluid Dynamics::c47";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
fs.writeFileSync(PID_FILE, String(process.pid), "utf8");
function log(message) { const line = `${new Date().toISOString()} ${message}`; fs.appendFileSync(LOG_FILE, line + "\n", "utf8"); console.log(line); }
function tasks() { try { return JSON.parse(fs.readFileSync(TASKS_FILE, "utf8")).tasks || []; } catch { return []; } }
function pidAlive(pid) { try { process.kill(Number(pid), 0); return true; } catch { return false; } }
async function waitForUnlock() {
  for (;;) {
    if (!fs.existsSync(LOCK_FILE)) return;
    let info = null; try { info = JSON.parse(fs.readFileSync(LOCK_FILE, "utf8")); } catch {}
    if (!info || !info.pid || info.pid === process.pid || !pidAlive(info.pid)) return;
    await sleep(10000);
  }
}
async function runCli(args, label) {
  await waitForUnlock();
  log(`START ${label}`);
  const outFd = fs.openSync(LOG_FILE, "a");
  const child = spawn(process.execPath, [path.join(ROOT, "src", "cli.js"), ...args, "--mode", "task", "--run-id", RUN_ID, "--input", INPUT, "--output-root", OUTPUT], {
    cwd: ROOT, stdio: ["ignore", outFd, outFd], env: { ...process.env }
  });
  const code = await new Promise((resolve) => { child.on("error", (e) => { log(`spawn error ${label}: ${e.message}`); resolve(1); }); child.on("exit", (c, s) => resolve(c == null ? 1 : c)); });
  fs.closeSync(outFd);
  log(`END ${label} exit=${code}`);
  return code;
}
function taskArgs(type, ids) { return ["--node", type, ...ids.flatMap((id) => ["--task-id", id])]; }
async function runAndRetry(label, type, idsFn, opts = {}) {
  const maxRounds = opts.maxRounds || 3;
  for (let round = 1; round <= maxRounds; round++) {
    await waitForUnlock();
    const ids = idsFn(tasks());
    if (!ids.length) { log(`${label}: nothing pending at round ${round}`); return true; }
    log(`${label}: round ${round}/${maxRounds}, tasks=${ids.length}`);
    const args = [...taskArgs(type, ids), ...(opts.config ? ["--config", opts.config] : [])];
    const code = await runCli(args, `${label} round ${round}`);
    const remaining = idsFn(tasks());
    if (!remaining.length) { log(`${label}: complete`); return true; }
    log(`${label}: ${remaining.length} not succeeded after round ${round} (exit=${code})`);
    if (round < maxRounds) { await sleep(15000); }
  }
  return false;
}
const answerPending = (rows) => rows.filter((t) => t.type === "answerQuestion" && t.payload?.questionId?.includes("::c47::") && t.status !== "succeeded").map((t) => t.id);
const thinkingPending = (rows) => rows.filter((t) => t.type === "thinkingQuestion" && t.payload?.questionId?.includes("::c47::") && t.status !== "succeeded").map((t) => t.id);
const knowledgePending = (rows) => rows.filter((t) => t.type === "knowledgeChunk" && t.payload?.chunkId !== C47 && t.status !== "succeeded").map((t) => t.id);
const questionPending = (rows) => rows.filter((t) => t.type === "questionChunk" && t.payload?.chunkId !== C47 && t.status !== "succeeded").map((t) => t.id);
const classifyPending = (rows) => rows.filter((t) => t.type === "classifyQuestion" && t.status !== "succeeded").map((t) => t.id);
const dedupPending = (rows) => rows.filter((t) => t.type === "basicDedupBook" && t.status !== "succeeded").map((t) => t.id);
const finalStatsPending = (rows) => rows.filter((t) => t.type === "finalStatsQuestion" && t.status !== "succeeded").map((t) => t.id);

(async () => {
  log(`orchestrator started pid=${process.pid}`);
  const answersOk = await runAndRetry("chunk47 answers", "answerQuestion", answerPending, { maxRounds: 3 });
  if (!answersOk) { log("chunk47 answers incomplete; stopping before thinking"); return; }
  // Wait briefly for the CLI task process to release the lock and persist spawned thinking tasks.
  await sleep(3000);
  const thinkingOk = await runAndRetry("chunk47 thinking", "thinkingQuestion", thinkingPending, { maxRounds: 3 });
  if (!thinkingOk) { log("chunk47 thinking incomplete; continuing full-book generation but flagging chunk47 QA"); }
  const knowledgeOk = await runAndRetry("whole-book knowledge", "knowledgeChunk", knowledgePending, { maxRounds: 3, config: "config/knowledge-tolerant.json" });
  if (!knowledgeOk) { log("whole-book knowledge incomplete; cannot run basic dedup yet; stopping"); return; }
  const questionsOk = await runAndRetry("whole-book questions", "questionChunk", questionPending, { maxRounds: 3, config: "config/questions-all-knowledge.json" });
  if (!questionsOk) { log("whole-book questions incomplete; cannot run basic dedup yet; stopping"); return; }
  const dedupOk = await runAndRetry("basic question dedup", "basicDedupBook", dedupPending, { maxRounds: 2 });
  if (!dedupOk) { log("basic dedup incomplete; continuing to classify available questions"); }
  await sleep(2000);
  const classifyOk = await runAndRetry("question classification/statistics", "classifyQuestion", classifyPending, { maxRounds: 3 });
  const finalOk = await runAndRetry("chunk47 final QA statistics", "finalStatsQuestion", finalStatsPending, { maxRounds: 2 });
  log(classifyOk && finalOk ? "ALL PHASES COMPLETE" : "pipeline finished with incomplete classification/final-statistics tasks");
})().catch((e) => log(`FATAL ${e.stack || e.message}`));

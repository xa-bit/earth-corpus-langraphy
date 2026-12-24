"use strict";

/**
 * Lightweight background model-health watcher.
 * - Checks local Qwen4 (via ssh -N tethys-llm tunnel) with GET /health.
 * - Checks OpenCode Go gateway with an authenticated GET /models.
 * - Simple roles assigned to qwen4 fall back to OpenCode Go if Qwen is down,
 *   and to official DeepSeek Flash if OpenCode is also down/unstable.
 * - If any role still points at OpenCode while its gateway is failing, it is
 *   switched to official DeepSeek Flash immediately.
 * It only edits data/model-assignments.local.json and status/log files; it
 * never logs API keys.
 */
const fs = require("node:fs");
const path = require("node:path");
const { getRawModels, getAssignments, updateAssignments, setModelStatus } = require("../src/workflow/services/config-store");

const ROOT = path.resolve(__dirname, "..");
const LOG_DIR = path.join(ROOT, "data", "logs");
const LOG_FILE = path.join(LOG_DIR, "model-watch.log");
const PID_FILE = path.join(LOG_DIR, "model-watch.pid");
const INTERVAL_MS = Math.max(5000, Number(process.env.MODEL_WATCH_INTERVAL_MS) || 20000);
const QWEN_ROLES = ["knowledgeFormatJudge", "questionFormatJudge", "crossQuestionFormatJudge", "crossKnowledgeFormatJudge", "disciplineClassification"];
const OFFICIAL = "deepseek-flash";
const OPENCODE = "deepseek-v4.1-flash";
const QWEN = "qwen4";
let lastSummary = "";

fs.mkdirSync(LOG_DIR, { recursive: true });
fs.writeFileSync(PID_FILE, String(process.pid), "utf8");

function log(message) {
  const line = `${new Date().toISOString()} ${message}`;
  fs.appendFileSync(LOG_FILE, line + "\n", "utf8");
  console.log(line);
}

async function fetchOk(url, headers = {}, timeoutMs = 8000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method: "GET", headers, signal: ctrl.signal });
    if (!res.ok) return { ok: false, detail: `HTTP ${res.status}` };
    await res.text();
    return { ok: true, detail: "HTTP 200" };
  } catch (error) {
    return { ok: false, detail: error.name === "AbortError" ? "timeout" : error.message };
  } finally {
    clearTimeout(timer);
  }
}

async function checkQwen(models) {
  const m = models[QWEN];
  if (!m) return { ok: false, detail: "model missing" };
  const base = String(m.endpoint || "").replace(/\/v1\/?$/, "");
  const r = await fetchOk(`${base}/health`, {}, 5000);
  setModelStatus(QWEN, { status: r.ok ? "available" : "failed", detail: r.detail });
  return r;
}

async function checkOpenCode(models) {
  const m = models[OPENCODE];
  if (!m) return { ok: false, detail: "model missing" };
  const url = String(m.endpoint || "").replace(/\/$/, "") + "/models";
  const r = await fetchOk(url, m.apiKey ? { authorization: `Bearer ${m.apiKey}` } : {}, 8000);
  setModelStatus(OPENCODE, { status: r.ok ? "available" : "failed", detail: r.detail });
  return r;
}

async function tick() {
  const models = getRawModels();
  const [qwen, opencode] = await Promise.all([checkQwen(models), checkOpenCode(models)]);
  const assignments = getAssignments();
  const qwenSimpleRoles = QWEN_ROLES.filter((r) => assignments[r] === QWEN);
  if (!qwen.ok && qwenSimpleRoles.length) {
    const target = opencode.ok ? OPENCODE : OFFICIAL;
    updateAssignments(Object.fromEntries(qwenSimpleRoles.map((r) => [r, target])));
    log(`qwen4 unavailable (${qwen.detail}); simple roles ${qwenSimpleRoles.join(",")} -> ${target}`);
  } else if (qwen.ok) {
    const fallbackRoles = QWEN_ROLES.filter((r) => assignments[r] === OPENCODE || assignments[r] === OFFICIAL);
    // Restore Qwen only when it was previously switched by this watcher and is healthy again.
    if (fallbackRoles.length && fs.existsSync(path.join(ROOT, "data", "logs", "model-watch.qwen-down"))) {
      updateAssignments(Object.fromEntries(fallbackRoles.map((r) => [r, QWEN])));
      fs.rmSync(path.join(ROOT, "data", "logs", "model-watch.qwen-down"), { force: true });
      log(`qwen4 recovered; simple roles ${fallbackRoles.join(",")} -> qwen4`);
    }
  }
  if (!qwen.ok) fs.writeFileSync(path.join(ROOT, "data", "logs", "model-watch.qwen-down"), "1", "utf8");
  const opencodeRoles = Object.entries(assignments).filter(([, m]) => m === OPENCODE).map(([r]) => r);
  if (!opencode.ok && opencodeRoles.length) {
    updateAssignments(Object.fromEntries(opencodeRoles.map((r) => [r, OFFICIAL])));
    log(`opencode gateway unavailable (${opencode.detail}); roles ${opencodeRoles.join(",")} -> ${OFFICIAL}`);
  }
  const summary = `qwen=${qwen.ok ? "ok" : "down"} opencode=${opencode.ok ? "ok" : "down"} qwenRoles=${qwenSimpleRoles.length}`;
  if (summary !== lastSummary) { lastSummary = summary; log(summary); }
}

(async () => {
  log(`watcher started pid=${process.pid} intervalMs=${INTERVAL_MS}`);
  await tick().catch((e) => log(`tick error ${e.message}`));
  setInterval(() => { tick().catch((e) => log(`tick error ${e.message}`)); }, INTERVAL_MS);
})();

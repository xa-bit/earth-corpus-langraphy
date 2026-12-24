"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { startMockLlmServer, parseFirstJson } = require("./helpers/mock-llm-server");
const { createWorkspace, mockConfig } = require("./helpers/workspace");
const { runWorkflow } = require("../../src/workflow/engine/engine");

function jsonAfter(prompt, marker) {
  const idx = prompt.lastIndexOf(marker);
  if (idx < 0) return null;
  return parseFirstJson(prompt.slice(idx + marker.length));
}

function readJsonl(file) {
  return fs
    .readFileSync(file, "utf8")
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));
}

test("validation retries and value rejection are recovered within a run", async (t) => {
  const state = { formatFailed: false, valueRejected: false, counterexampleRejected: false };
  const customRespond = (prompt, system, baseRespond) => {
    if (
      !state.formatFailed &&
      prompt.includes("strict question-independence auditor") &&
      prompt.includes("plan:basic:1") &&
      prompt.includes("Book A::")
    ) {
      state.formatFailed = true;
      const base = JSON.parse(baseRespond(prompt, system));
      base[0].keep = false;
      base[0].reason = "mock first-attempt independence failure";
      return JSON.stringify(base);
    }
    if (
      !state.valueRejected &&
      prompt.includes("strict scientific QA quality reviewer") &&
      prompt.includes("plan:single") &&
      prompt.includes("Book A::")
    ) {
      const questions = jsonAfter(prompt, "Questions (JSON):");
      const target = Array.isArray(questions)
        ? questions.find((q) => String(q.question || "").includes("plan:single"))
        : null;
      if (target) {
        state.valueRejected = true;
        const base = JSON.parse(baseRespond(prompt, system));
        const item = base.find((r) => r.index === target.index);
        if (item) {
          item.keep = false;
          item.reason = "mock value rejection";
        }
        return JSON.stringify(base);
      }
    }
    if (
      !state.counterexampleRejected &&
      prompt.includes("Counterexample Question Quality Auditor") &&
      prompt.includes("Book A::")
    ) {
      const questions = jsonAfter(prompt, "Questions (JSON):");
      if (Array.isArray(questions) && questions.some((q) => String(q.question || "").includes("mock scientific process"))) {
        state.counterexampleRejected = true;
        const base = JSON.parse(baseRespond(prompt, system));
        for (const item of base) {
          item.keep = false;
          item.reason = "mock counterexample construction rejection";
        }
        return JSON.stringify(base);
      }
    }
    return baseRespond(prompt, system);
  };
  const mock = await startMockLlmServer({ customRespond });
  t.after(() => mock.close());
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-retry-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const ws = createWorkspace(root);
  const config = mockConfig({
    mockUrl: mock.url,
    outputRoot: ws.outputRoot,
    inputFiles: ws.inputFiles,
    runId: "retry-run",
    overrides: { run: { maxConcurrency: 4, maxValidationRetries: 2, maxTaskAttempts: 2 } },
  });
  const result = await runWorkflow({ cliOptions: {}, userConfig: config, quiet: true });
  assert.equal(result.exitCode, 0, JSON.stringify(result.summary.errors || [], null, 2));
  assert.equal(result.status, "completed");
  assert.ok(state.formatFailed, "the mock format failure must have been injected");
  assert.ok(state.valueRejected, "the mock value rejection must have been injected");
  assert.ok(state.counterexampleRejected, "the mock counterexample rejection must have been injected");

  const bookAQuestions = path.join(
    ws.outputRoot,
    "Book A",
    "earth corpus graphy",
    "step 04-knowledge-questions",
    "retry-run",
    "questions.jsonl"
  );
  const rows = readJsonl(bookAQuestions);
  const retried = rows.filter(
    (row) => row.status === "accepted" && row.questionType === "basic" && /::a2$/.test(row.questionId)
  );
  assert.ok(retried.length >= 1, "format failure must lead to a second accepted attempt");
  const rejected = rows.filter(
    (row) => row.status === "rejected" && /value-rejected/.test(row.businessStatus || "")
  );
  assert.ok(rejected.length >= 1, "value rejection must remain visible in the question ledger");
  const retriedCounterexamples = rows.filter(
    (row) => row.status === "accepted" && row.counterexample && /::a2$/.test(row.questionId)
  );
  assert.ok(retriedCounterexamples.length >= 1, "counterexample construction rejection must lead to a second accepted attempt");
  const rejectedIds = new Set(rejected.map((row) => row.questionId));
  const finalRows = readJsonl(
    path.join(ws.outputRoot, "Book A", "earth corpus graphy", "step 10-final-statistics", "retry-run", "final-qa.jsonl")
  );
  assert.ok(finalRows.every((row) => !rejectedIds.has(row.questionId)), "rejected questions must not get downstream QA");
});

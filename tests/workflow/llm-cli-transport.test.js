"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
  parseOpencodeCliOutput,
  chatCompletion,
  testModel,
  isCliTransport,
} = require("../../src/core/answers/server/llm.js");

function writeFixture(root, name, body) {
  const file = path.join(root, `${name}.js`);
  fs.writeFileSync(file, `#!/usr/bin/env node\n"use strict";\n${body}\n`, "utf8");
  fs.chmodSync(file, 0o755);
  return file;
}

test("parseOpencodeCliOutput joins text parts, ignores step events, and extracts usage", () => {
  const stdout = [
    JSON.stringify({ type: "step_start", part: { type: "step-start" } }),
    JSON.stringify({ type: "text", part: { text: "Hel" } }),
    JSON.stringify({ type: "step_finish", part: { reason: "stop", tokens: { input: 10 } } }),
    JSON.stringify({ type: "text", part: { text: "lo" } }),
    "not-json",
    JSON.stringify({ type: "step_finish", part: { reason: "stop", tokens: { input: 12, output: 3 } } }),
    "",
  ].join("\n");
  const parsed = parseOpencodeCliOutput(stdout);
  assert.equal(parsed.text, "Hello");
  assert.deepEqual(parsed.errors, []);
  assert.deepEqual(parsed.usage, { promptTokens: 12, completionTokens: 3, totalTokens: 15 });
  assert.equal(parsed.finishReason, "stop");
});

test("parseOpencodeCliOutput surfaces error events without returning partial text as success", () => {
  const stdout = [
    JSON.stringify({ type: "error", error: { type: "provider.no-route", message: "Model unavailable: opencode/nope" } }),
  ].join("\n");
  const parsed = parseOpencodeCliOutput(stdout);
  assert.equal(parsed.text, "");
  assert.deepEqual(parsed.errors, ["Model unavailable: opencode/nope"]);
});

test("CLI transport passes prompt on stdin, args as an array (no shell), and supports callbacks", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-cli-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const fixture = writeFixture(
    root,
    "echo-cli",
    `
const fs = require("node:fs");
const stdin = fs.readFileSync(0, "utf8");
console.log(JSON.stringify({ type: "step_start", part: {} }));
console.log(JSON.stringify({ type: "text", part: { text: JSON.stringify({ args: process.argv.slice(2), stdin }) } }));
console.log(JSON.stringify({ type: "step_finish", part: { reason: "stop", tokens: { input: 9, output: 4 } } }));
`
  );
  const cfg = {
    provider: "opencode-cli",
    transport: "opencode-cli",
    cliModel: "opencode/hy4-flash-free",
    cliPath: fixture,
  };
  assert.equal(isCliTransport(cfg), true);
  assert.equal(isCliTransport({ provider: "opencode-cli" }), true);
  assert.equal(isCliTransport({ provider: "opencode-go", endpoint: "https://example.test/v1" }), false);

  const prompt = "literal $HOME; `echo injected` $(id)";
  let usage = null;
  let finishReason = null;
  let reasoning = null;
  const out = await chatCompletion(cfg, prompt, {
    system: "You are a terse assistant.",
    timeoutMs: 20000,
    retries: 0,
    onUsage: (value) => {
      usage = value;
    },
    onFinishReason: (value) => {
      finishReason = value;
    },
    onReasoning: (value) => {
      reasoning = value;
    },
  });
  const payload = JSON.parse(out);
  assert.deepEqual(payload.args, ["run", "--format", "json", "-m", "opencode/hy4-flash-free"]);
  assert.equal(payload.stdin, `You are a terse assistant.\n\n${prompt}`);
  assert.deepEqual(usage, { promptTokens: 9, completionTokens: 4, totalTokens: 13 });
  assert.equal(finishReason, "stop");
  assert.equal(reasoning, "");
});

test("testModel uses the CLI transport and tolerates its normal latency budget", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-cli-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const fixture = writeFixture(
    root,
    "ok-cli",
    `
console.log(JSON.stringify({ type: "text", part: { text: "OK" } }));
console.log(JSON.stringify({ type: "step_finish", part: { reason: "stop", tokens: { input: 3, output: 1 } } }));
`
  );
  const result = await testModel({
    provider: "opencode-cli",
    transport: "opencode-cli",
    cliModel: "opencode/test-free",
    cliPath: fixture,
  });
  assert.equal(result.ok, true);
  assert.equal(result.detail, "OK");
});

test("CLI transport reports provider error events and non-zero exit codes", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-cli-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const fixture = writeFixture(
    root,
    "fail-cli",
    `
console.log(JSON.stringify({ type: "error", error: { type: "provider.no-route", message: "Model unavailable: opencode/nope" } }));
process.exit(1);
`
  );
  const cfg = {
    provider: "opencode-cli",
    transport: "opencode-cli",
    cliModel: "opencode/nope",
    cliPath: fixture,
  };
  await assert.rejects(
    () => chatCompletion(cfg, "hi", { timeoutMs: 20000, retries: 0 }),
    /Model unavailable: opencode\/nope/
  );
  const result = await testModel(cfg);
  assert.equal(result.ok, false);
  assert.match(result.detail, /Model unavailable: opencode\/nope/);
});

test("CLI transport kills a hung process after timeoutMs", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-cli-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const fixture = writeFixture(root, "hang-cli", `setTimeout(() => {}, 10000);`);
  const started = Date.now();
  await assert.rejects(
    () =>
      chatCompletion(
        { provider: "opencode-cli", cliModel: "opencode/slow", cliPath: fixture },
        "hi",
        { timeoutMs: 400, retries: 0 }
      ),
    /超时（400ms）/
  );
  assert.ok(Date.now() - started < 5000, "hung CLI process should be killed promptly");
});

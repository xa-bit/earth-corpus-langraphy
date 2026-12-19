"use strict";

const { spawn } = require("child_process");

/**
 * Run a Node script without a shell. Stdout/stderr are streamed line by line
 * to optional callbacks and retained in the result for diagnostics.
 */
function runNodeScript({ script, args = [], cwd, env, onStdout, onStderr }) {
  const started = Date.now();
  const child = spawn(process.execPath, [script, ...args], {
    cwd,
    env: { ...process.env, ...(env || {}) },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stdout = "";
  let stderr = "";
  let stdoutRemainder = "";
  let stderrRemainder = "";

  function consume(chunk, isErr) {
    const text = chunk.toString();
    if (isErr) stderr += text;
    else stdout += text;
    let remainderKey = isErr ? "err" : "out";
    let buffer = (isErr ? stderrRemainder : stdoutRemainder) + text;
    const lines = buffer.split(/\r?\n/);
    const remainder = lines.pop() || "";
    if (remainderKey === "err") stderrRemainder = remainder;
    else stdoutRemainder = remainder;
    for (const line of lines) {
      if (!line.trim()) continue;
      if (isErr) {
        if (onStderr) onStderr(line);
      } else if (onStdout) {
        onStdout(line);
      }
    }
  }

  child.stdout.on("data", (chunk) => consume(chunk, false));
  child.stderr.on("data", (chunk) => consume(chunk, true));

  return new Promise((resolve, reject) => {
    child.on("error", (error) => {
      reject(
        new Error(
          `Failed to start Node process: ${process.execPath} ${script}: ${error.message}`
        )
      );
    });
    child.on("close", (code, signal) => {
      if (stdoutRemainder.trim() && onStdout) onStdout(stdoutRemainder.trim());
      if (stderrRemainder.trim() && onStderr) onStderr(stderrRemainder.trim());
      resolve({
        exitCode: code,
        signal: signal || null,
        stdout,
        stderr,
        durationMs: Date.now() - started,
        command: process.execPath,
        script,
        args,
        cwd,
      });
    });
  });
}

function commandSummary(result) {
  return {
    command: result.command,
    script: result.script,
    args: result.args,
    cwd: result.cwd,
    exitCode: result.exitCode,
    signal: result.signal,
    durationMs: result.durationMs,
  };
}

function tail(value, max = 8000) {
  const text = String(value || "");
  return text.length <= max ? text : text.slice(text.length - max);
}

module.exports = { runNodeScript, commandSummary, tail };

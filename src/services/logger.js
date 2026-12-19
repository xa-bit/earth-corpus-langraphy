"use strict";

const fs = require("fs");
const path = require("path");

class Logger {
  constructor(options = {}) {
    this.runId = options.runId || null;
    this.stage = options.stage || null;
    this.logFile = options.logFile || null;
    this.json = options.json === true;
    this.silent = options.silent === true;
    if (this.logFile) fs.mkdirSync(path.dirname(this.logFile), { recursive: true });
  }

  withStage(stage) {
    return new Logger({
      runId: this.runId,
      stage,
      logFile: this.logFile,
      json: this.json,
      silent: this.silent,
    });
  }

  _line(level, message) {
    const ts = new Date().toISOString();
    const stage = this.stage ? ` [${this.stage}]` : "";
    return `${ts} ${level.toUpperCase()}${stage} ${String(message)}`;
  }

  _write(level, message) {
    const line = this._line(level, message);
    if (this.logFile) {
      try {
        fs.appendFileSync(this.logFile, line + "\n", "utf8");
      } catch {
        // Logging must never crash the pipeline.
      }
    }
    if (this.silent) return;
    const stream = this.json || level === "error" || level === "warn" ? process.stderr : process.stdout;
    stream.write(line + "\n");
  }

  debug(message) {
    if (process.env.OCEAN_PIPELINE_DEBUG === "1") this._write("debug", message);
  }

  info(message) {
    this._write("info", message);
  }

  success(message) {
    this._write("success", message);
  }

  warn(message) {
    this._write("warn", message);
  }

  error(message) {
    this._write("error", message);
  }
}

module.exports = { Logger };

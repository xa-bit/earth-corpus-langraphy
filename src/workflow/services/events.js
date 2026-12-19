"use strict";

const path = require("path");
const { appendJsonl, readJsonl } = require("./store");

/**
 * Append-only per-run event log. CLI and Web share the same file, so a Web
 * SSE listener can follow runs started by either entry point.
 */
function createEventSink(runDir) {
  const file = path.join(runDir, "events.jsonl");
  return {
    file,
    emit(event) {
      try {
        appendJsonl(file, {
          ...event,
          at: new Date().toISOString(),
        });
      } catch {
        /* event logging must not fail the workflow */
      }
    },
    read() {
      try {
        return readJsonl(file);
      } catch {
        return [];
      }
    },
  };
}

module.exports = { createEventSink };

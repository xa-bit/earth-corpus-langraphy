"use strict";

const fs = require("fs");

function writeEvent(res, event) {
  if (!event || !event.type) return;
  res.write(`event: ${event.type}\n`);
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

/**
 * Follow a run's append-only events.jsonl. The stream is intentionally
 * file-backed so it works for runs started by the CLI as well as the Web UI.
 */
function attachRunEvents(req, res, { eventsFile, runStateFile, initialEvents = 200 } = {}) {
  res.writeHead(200, {
    "content-type": "text/event-stream; charset=utf-8",
    "cache-control": "no-cache, no-transform",
    connection: "keep-alive",
    "x-accel-buffering": "no",
  });
  res.write(": connected\n\n");
  try {
    const state = fs.existsSync(runStateFile) ? JSON.parse(fs.readFileSync(runStateFile, "utf8")) : null;
    if (state) writeEvent(res, { type: "run.state", state });
  } catch {
    /* initial state is best effort */
  }
  let offset = 0;
  let buffer = "";
  function sendLines(lines) {
    for (const line of lines) {
      const text = line.trim();
      if (!text) continue;
      try {
        writeEvent(res, JSON.parse(text));
      } catch {
        /* ignore malformed historical line */
      }
    }
  }
  try {
    if (fs.existsSync(eventsFile)) {
      const text = fs.readFileSync(eventsFile, "utf8");
      offset = Buffer.byteLength(text, "utf8");
      const lines = text.split(/\r?\n/).filter(Boolean);
      sendLines(lines.slice(-Number(initialEvents) || -200));
    }
  } catch {
    /* follow from the beginning */
  }
  const timer = setInterval(() => {
    try {
      if (!fs.existsSync(eventsFile)) return;
      const stat = fs.statSync(eventsFile);
      if (stat.size <= offset) return;
      const fd = fs.openSync(eventsFile, "r");
      const length = stat.size - offset;
      const chunk = Buffer.alloc(length);
      fs.readSync(fd, chunk, 0, length, offset);
      fs.closeSync(fd);
      offset = stat.size;
      buffer += chunk.toString("utf8");
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || "";
      sendLines(lines);
    } catch {
      /* transient read error; keep the connection alive */
    }
  }, 500);
  const heartbeat = setInterval(() => {
    try {
      res.write(": heartbeat\n\n");
    } catch {
      /* closed */
    }
  }, 15000);
  const close = () => {
    clearInterval(timer);
    clearInterval(heartbeat);
  };
  req.on("close", close);
  req.on("error", close);
}

module.exports = { attachRunEvents };

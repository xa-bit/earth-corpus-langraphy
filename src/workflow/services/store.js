"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function exists(file) {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
}

function readJson(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  ensureDir(path.dirname(file));
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(value, null, 2) + "\n", "utf8");
  fs.renameSync(temp, file);
}

function writeText(file, text) {
  ensureDir(path.dirname(file));
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(temp, String(text), "utf8");
  fs.renameSync(temp, file);
}

function appendJsonl(file, row) {
  ensureDir(path.dirname(file));
  fs.appendFileSync(file, JSON.stringify(row) + "\n", "utf8");
}

function appendJsonlMany(file, rows) {
  if (!rows || !rows.length) return;
  ensureDir(path.dirname(file));
  fs.appendFileSync(file, rows.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");
}

function readJsonl(file) {
  if (!exists(file)) return [];
  const text = fs.readFileSync(file, "utf8");
  const rows = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      rows.push(JSON.parse(trimmed));
    } catch {
      // A torn final line can happen after an abrupt process kill; a later
      // invocation can regenerate it from the task outputs.
    }
  }
  return rows;
}

function writeJsonlAtomic(file, rows) {
  ensureDir(path.dirname(file));
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(temp, rows.map((r) => JSON.stringify(r)).join("\n") + (rows.length ? "\n" : ""), "utf8");
  fs.renameSync(temp, file);
}

/**
 * Latest record per key from an append-only JSONL log.
 */
function latestBy(rows, keyFn = (r) => r.id) {
  const map = new Map();
  for (const row of rows) {
    if (!row) continue;
    const key = keyFn(row);
    if (key == null) continue;
    map.set(String(key), row);
  }
  return [...map.values()];
}

function mergeById(rows, keyFn = (r) => r.id) {
  return latestBy(rows, keyFn);
}

function hashText(text) {
  return crypto.createHash("sha256").update(String(text)).digest("hex");
}

function hashFile(file) {
  return hashText(fs.readFileSync(file));
}

function shortHash(text, n = 10) {
  return hashText(text).slice(0, n);
}

function safeFilename(value) {
  return String(value || "unknown")
    .replace(/[\\/:*?"<>|\s]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 160) || "unknown";
}

function fileSize(file) {
  try {
    return fs.statSync(file).size;
  } catch {
    return 0;
  }
}

module.exports = {
  ensureDir,
  exists,
  readJson,
  writeJson,
  writeText,
  appendJsonl,
  appendJsonlMany,
  readJsonl,
  writeJsonlAtomic,
  latestBy,
  mergeById,
  hashText,
  hashFile,
  shortHash,
  safeFilename,
  fileSize,
};

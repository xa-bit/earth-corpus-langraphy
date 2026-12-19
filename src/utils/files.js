"use strict";

const fs = require("fs");
const path = require("path");
const { ARTIFACTS, ARTIFACT_DISCOVERY_ORDER } = require("../../config/pipeline");

const DEFAULT_IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  ".svn",
  ".hg",
  "logs",
  "cache",
  "parts",
  "__pycache__",
  ".DS_Store",
]);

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

function isDir(dir) {
  try {
    return fs.statSync(dir).isDirectory();
  } catch {
    return false;
  }
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function writeJson(file, value) {
  ensureDir(path.dirname(file));
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(value, null, 2) + "\n", "utf8");
  fs.renameSync(temp, file);
}

function writeText(file, value) {
  ensureDir(path.dirname(file));
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, value, "utf8");
  fs.renameSync(temp, file);
}

function appendLine(file, line) {
  ensureDir(path.dirname(file));
  fs.appendFileSync(file, line + "\n", "utf8");
}

function listFilesRecursive(root, options = {}) {
  const ignored = new Set([...DEFAULT_IGNORED_DIRS, ...(options.ignoreDirs || [])]);
  const out = [];
  const start = path.resolve(root);
  if (!fs.existsSync(start)) return out;
  const stat = fs.statSync(start);
  if (stat.isFile()) return [start];
  if (!stat.isDirectory()) return out;

  const stack = [start];
  const seen = new Set();
  while (stack.length) {
    const dir = stack.pop();
    let real;
    try {
      real = fs.realpathSync(dir);
    } catch {
      continue;
    }
    if (seen.has(real)) continue;
    seen.add(real);

    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name.startsWith(".")) continue;
        if (ignored.has(entry.name)) continue;
        stack.push(full);
      } else if (entry.isFile()) {
        out.push(full);
      }
    }
  }
  out.sort();
  return out;
}

function inferArtifactKey(filePath) {
  const base = path.basename(filePath);
  for (const key of ARTIFACT_DISCOVERY_ORDER) {
    const spec = ARTIFACTS[key];
    if (!spec) continue;
    if ((spec.exclude || []).some((re) => re.test(base))) continue;
    if ((spec.include || []).some((re) => re.test(base))) return key;
  }
  return null;
}

/**
 * Discover artifact candidates under an input file or directory.
 * Ambiguity is reported, never silently resolved.
 */
function discoverArtifacts(inputPath) {
  const absolute = path.resolve(String(inputPath));
  const files = listFilesRecursive(absolute);
  const found = new Map();
  for (const file of files) {
    const key = inferArtifactKey(file);
    if (!key) continue;
    if (!found.has(key)) found.set(key, []);
    found.get(key).push(file);
  }
  const artifacts = {};
  const ambiguous = {};
  for (const [key, candidates] of found) {
    const unique = [...new Set(candidates)];
    if (unique.length === 1) artifacts[key] = unique[0];
    else ambiguous[key] = unique;
  }
  return { artifacts, ambiguous, scannedFiles: files.length, inputPath: absolute };
}

function fileInfo(file) {
  try {
    const stat = fs.statSync(file);
    return {
      path: path.resolve(file),
      exists: stat.isFile(),
      sizeBytes: stat.isFile() ? stat.size : null,
      modifiedAt: stat.mtime.toISOString(),
    };
  } catch {
    return { path: path.resolve(file), exists: false, sizeBytes: null, modifiedAt: null };
  }
}

function countNonEmptyLines(file) {
  if (!exists(file)) return 0;
  const text = fs.readFileSync(file, "utf8");
  let count = 0;
  for (const line of text.split(/\r?\n/)) if (line.trim()) count++;
  return count;
}

function readJsonl(file) {
  if (!exists(file)) return [];
  const rows = [];
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const text = line.trim();
    if (!text) continue;
    rows.push(JSON.parse(text));
  }
  return rows;
}

function copyFileEnsuringDir(source, target) {
  ensureDir(path.dirname(target));
  fs.copyFileSync(source, target);
  return target;
}

function removeDirIfExists(dir) {
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
}

function sanitizeFileStem(stem) {
  return String(stem || "").replace(/[\\/:*?"<>|]/g, "_");
}

module.exports = {
  ensureDir,
  exists,
  isDir,
  readJson,
  writeJson,
  writeText,
  appendLine,
  listFilesRecursive,
  inferArtifactKey,
  discoverArtifacts,
  fileInfo,
  countNonEmptyLines,
  readJsonl,
  copyFileEnsuringDir,
  removeDirIfExists,
  sanitizeFileStem,
};

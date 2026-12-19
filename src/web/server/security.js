"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PIPELINE_ROOT = path.resolve(__dirname, "..", "..", "..");

function realPathForContainment(target) {
  let current = path.resolve(String(target));
  const tail = [];
  while (!fs.existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) break;
    tail.unshift(path.basename(current));
    current = parent;
  }
  let real;
  try {
    real = fs.realpathSync(current);
  } catch {
    real = current;
  }
  return path.join(real, ...tail);
}

function isWithinRoot(target, root) {
  const t = realPathForContainment(target);
  const r = realPathForContainment(root);
  return t === r || t.startsWith(r + path.sep);
}

function parseAllowedRoots(raw, baseDir = process.cwd()) {
  if (!raw) return [];
  const parts = Array.isArray(raw)
    ? raw
    : String(raw).includes(",")
      ? String(raw).split(",")
      : String(raw).split(path.delimiter);
  return parts
    .map((p) => String(p || "").trim())
    .filter(Boolean)
    .map((p) => path.resolve(baseDir, p));
}

function createSecurity({ repoRoot = PIPELINE_ROOT, allowedRoots = [], token = "" } = {}) {
  const roots = [...new Set([repoRoot, process.cwd(), ...allowedRoots].map((r) => path.resolve(r)))].filter((r) =>
    fs.existsSync(r)
  );
  function assertAllowed(target, label = "path") {
    if (!target) throw new Error(`${label} is required.`);
    if (!roots.some((root) => isWithinRoot(target, root))) {
      throw new Error(`${label} is outside the allowed file roots: ${target}`);
    }
    return path.resolve(String(target));
  }
  function assertAllowedAll(targets, label = "path") {
    const list = Array.isArray(targets) ? targets : [targets];
    return list.map((target) => assertAllowed(target, label));
  }
  function isTokenValid(req, queryToken = "") {
    if (!token) return true;
    const header = String(req.headers.authorization || "");
    const bearer = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    const direct = String(req.headers["x-web-token"] || "").trim();
    const provided = bearer || direct || String(queryToken || "");
    if (!provided) return false;
    const a = Buffer.from(provided);
    const b = Buffer.from(token);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  return {
    repoRoot,
    allowedRoots: roots,
    tokenRequired: !!token,
    assertAllowed,
    assertAllowedAll,
    isTokenValid,
  };
}

module.exports = { createSecurity, parseAllowedRoots, isWithinRoot, realPathForContainment };

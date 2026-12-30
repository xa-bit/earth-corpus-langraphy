"use strict";
/**
 * Textbook-error registry — objective correctness of generated items takes
 * priority over matching the textbook verbatim.
 *
 * When the pipeline (or a reviewer) determines that the SOURCE TEXT itself is
 * wrong, the affected source span is recorded here, the affected items are
 * repaired against the corrected fact, and the registry entry acts as a
 * standing marker so later answer/thinking generation for that source segment
 * avoids reproducing the error.
 *
 * Registry file: `<bookDir>/earth corpus graphy/textbook-errors.jsonl`
 * (bookDir = `<outputRoot>/<bookId>`; the same dir that holds `evaluations/`
 * and `lean-gate/`). Source text is never mutated — the textbook stays as
 * published; the registry + UI highlighting + generation guard carry the fix.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const FILENAME = "textbook-errors.jsonl";
const STATUSES = ["open", "repair_applied", "acknowledged", "dismissed"];

function registryFile(bookDir) {
  return path.join(bookDir, "earth corpus graphy", FILENAME);
}

function sha8(text) {
  return crypto.createHash("sha256").update(String(text)).digest("hex").slice(0, 8);
}

function normalizeWs(text) {
  return String(text || "").replace(/\s+/g, " ").trim();
}

/** Locate `quote` inside `text`, tolerating whitespace/latex-spacing differences.
 * Matching collapses ALL whitespace (latex spacing varies), and also tolerates
 * a missing/extra trailing "s" on the last word (longest wave vs longest waves).
 * Returns [start, end] over the ORIGINAL text, or null. */
function locateSpan(text, quote) {
  const t = String(text || "");
  if (!normalizeWs(quote)) return null;
  const exact = t.indexOf(quote);
  if (exact >= 0) return [exact, exact + quote.length];
  const squash = (s) => String(s).replace(/\s+/g, "");
  const q0 = squash(quote);
  const variants = [q0];
  // tolerate a single-word singular/plural difference (longest wave vs waves)
  const words = String(quote).split(/\s+/).filter(Boolean);
  for (let w = 0; w < words.length; w++) {
    const word = words[w].replace(/[^\w]/g, "");
    if (!/^[a-z]+s?$/i.test(word) || word.length < 3) continue;
    const toggled = word.endsWith("s") ? word.slice(0, -1) : word + "s";
    const variant = words.map((x, k) => (k === w ? x.replace(word, toggled) : x)).join("");
    variants.push(squash(variant));
  }
  let norm = "";
  const map = [];
  let i = 0;
  while (i < t.length) {
    if (!/\s/.test(t[i])) { norm += t[i]; map.push(i); }
    i++;
  }
  for (const qv of variants) {
    const at = norm.indexOf(qv);
    if (at < 0) continue;
    const start = map[at];
    const endIdx = Math.min(at + qv.length - 1, map.length - 1);
    const end = map[endIdx] + 1;
    if (end > start) return [start, end];
  }
  return null;
}

function loadTextbookErrors(bookDir) {
  const file = registryFile(bookDir);
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
}

function saveTextbookErrors(bookDir, rows) {
  const file = registryFile(bookDir);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
  return file;
}

/** Insert or update by errorId (keyed on chunkId + normalized wrong quote). */
function upsertError(bookDir, entry) {
  const rows = loadTextbookErrors(bookDir);
  const key = entry.errorId || `texerr-${sha8(entry.chunkId + "|" + normalizeWs(entry.wrongQuote))}`;
  const next = { ...entry, errorId: key };
  const at = rows.findIndex((r) => r.errorId === key);
  if (at >= 0) {
    const mergedRow = { ...rows[at], ...next };
    // never let an undefined field clobber a previously recorded value
    for (const k of Object.keys(mergedRow)) if (mergedRow[k] === undefined && rows[at][k] !== undefined) mergedRow[k] = rows[at][k];
    rows[at] = { ...mergedRow, updatedAt: new Date().toISOString() };
  }
  else rows.push({ ...next, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  saveTextbookErrors(bookDir, rows);
  return rows.find((r) => r.errorId === key);
}

function updateStatus(bookDir, errorId, status) {
  if (!STATUSES.includes(status)) throw new Error(`invalid status ${status}`);
  const rows = loadTextbookErrors(bookDir);
  const at = rows.findIndex((r) => r.errorId === errorId);
  if (at < 0) throw new Error(`unknown errorId ${errorId}`);
  rows[at].status = status;
  rows[at].updatedAt = new Date().toISOString();
  saveTextbookErrors(bookDir, rows);
  return rows[at];
}

/** Errors that still matter for generation (open or repaired-but-standing). */
function activeErrorsForChunk(rows, chunkId, sectionKey) {
  return rows.filter((r) => ["open", "repair_applied", "acknowledged"].includes(r.status)
    && (r.chunkId === chunkId || (sectionKey && r.sectionKey === sectionKey)));
}

/** Errors for a specific block, matched by blockIndex or segment text overlap. */
function activeErrorsForBlock(rows, chunkId, blockIndex) {
  return rows.filter((r) => ["open", "repair_applied", "acknowledged"].includes(r.status)
    && r.chunkId === chunkId
    && (r.blockIndex == null || Number(r.blockIndex) === Number(blockIndex)));
}

module.exports = {
  FILENAME, STATUSES, registryFile, sha8, normalizeWs, locateSpan,
  loadTextbookErrors, saveTextbookErrors, upsertError, updateStatus,
  activeErrorsForChunk, activeErrorsForBlock,
};
